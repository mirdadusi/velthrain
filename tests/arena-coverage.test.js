import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, loadWorld, resumeHero, roomSaveView, step } from '../src/core/sim.js'
import { persistArena } from '../src/core/arena.js'
import { canTarget } from '../src/core/open-combat.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { inArena } from '../src/world/arena.js'

const act = (w, p, action) => step(w, { [p.id]: { action } }, 0.02)
const position = ({ x, z, yaw }) => ({ x, z, yaw })
const shot = { cast: 0, auto: true }

function practice(ids) {
  const w = createWorld()
  w.enemies = []
  for (const id of ids) {
    const p = join(w, id, 'Mage' + id, { level: 10 })
    act(w, p, 'duel:enter')
    assert.ok(inArena(p))
  }
  return w
}

function accept(w, p, q) {
  act(w, p, 'duel:ask:' + q.id)
  assert.equal(q.duel?.phase, 'received')
  act(w, q, 'duel:accept:' + q.duel.id)
  assert.equal(p.duel?.phase, 'fight')
  assert.equal(p.duel.id, q.duel.id)
  return p.duel.id
}

test('Two practices sharing a floor isolate hits, spectators and cancellation of flying shots', () => {
  const w = practice('abcde')
  const { a, b, c, d, e } = w.players
  assert.ok(!canTarget(w, e, b))
  const first = accept(w, a, b)
  const second = accept(w, c, d)
  assert.notEqual(first, second)
  w.time = Math.max(a.duel.starts, c.duel.starts)
  // Force the worst case even if a future staging layout separates the pairs.
  Object.assign(c, position(a))
  Object.assign(d, position(b))
  Object.assign(e, position(b))
  step(w, { a: shot, c: { cast: 1, auto: true } }, 0.02)
  const hits = step(w, {}, 0.7)
    .filter(event => event.type === 'hit').map(event => event.source + '>' + event.id)
  assert.deepEqual(hits.sort(), ['a>b', 'c>d'])
  assert.equal(e.hp, e.maxHp)
  assert.ok(!canTarget(w, e, b))
  const hp = c.hp
  step(w, { b: shot, d: shot }, 0.02)
  assert.deepEqual(new Set(w.bolts.map(bolt => bolt.duel)), new Set([first, second]))
  act(w, a, 'duel:yield:' + first)
  assert.ok(!a.duel && !b.duel)
  assert.deepEqual(w.bolts.map(bolt => bolt.duel), [second])
  step(w, {}, 0.6)
  assert.ok(c.hp < hp)
  assert.equal(d.duel.id, second)
  assert.equal(a.hp, a.maxHp)
  assert.equal(e.hp, e.maxHp)
})

test('A checkpoint during practice and a live yield restore the same injured visitor', () => {
  const w = practice('ab')
  const { a, b } = w.players
  act(w, a, 'duel:ask:b')
  Object.assign(b, {
    hp: 34, mp: 19, cd: [0.5, 1, 1.5, 2, 2.5], safe: 1, hurt: 4, potionCd: 3,
    yaw: 0.7, markUntil: w.time + 100,
  })
  const before = structuredClone(b)
  act(w, b, 'duel:accept:' + b.duel.id)
  assert.equal(b.hp, b.maxHp)
  assert.equal(b.mp, b.maxMp)
  w.time = b.duel.starts
  step(w, { a: shot, b: shot }, 0.02)
  assert.equal(w.bolts.length, 2)
  const json = value => JSON.parse(JSON.stringify(value))
  const restored = loadWorld(json(roomSaveView(w)), { party: true })
  const visitor = resumeHero(restored, b.id, json(persistArena(b)))
  assert.deepEqual(restored.bolts, [])
  act(w, b, 'duel:yield:' + b.duel.id)
  for (const [world, p] of [[w, b], [restored, visitor]]) {
    assert.equal(p.duel, undefined)
    assert.deepEqual(position(p), position(before))
    for (const key of ['hp', 'mp', 'cd', 'safe', 'hurt', 'potionCd', 'markUntil', 'arenaReturn',
      'potions', 'gold', 'xp', 'kills']) assert.deepEqual(p[key], before[key], key)
    act(world, p, 'duel:leave')
    assert.deepEqual(position(p), before.arenaReturn)
    assert.equal(p.arenaReturn, undefined)
  }
})

test('Leaving before acceptance invalidates the invitation even after re-entry', () => {
  const w = practice('ab')
  const { a, b } = w.players
  act(w, a, 'duel:ask:b')
  const old = b.duel.id
  act(w, b, 'duel:leave')
  assert.ok(!a.duel && !b.duel && !inArena(b))
  act(w, b, 'duel:ask:a')
  assert.ok(!a.duel && !b.duel)
  assert.ok(!canTarget(w, b, a) && !canTarget(w, a, b))
  act(w, b, 'duel:enter')
  w.time += 9
  act(w, a, 'duel:ask:b')
  assert.equal(b.duel?.phase, 'received')
  assert.notEqual(b.duel.id, old)
  act(w, b, 'duel:accept:' + old)
  assert.equal(b.duel.phase, 'received')
  assert.equal(a.duel.phase, 'sent')
})

test('Simultaneous field and practice duels keep shots and opponents in their own public views', () => {
  const w = practice('ab')
  w.publicRealm = true
  const { a, b } = w.players
  const c = join(w, 'c', 'Magec', { level: 10 })
  const d = join(w, 'd', 'Maged', { level: 10 })
  Object.assign(d, { x: c.x, z: c.z + 7 })
  accept(w, a, b)
  accept(w, c, d)
  assert.equal(a.duel.mode, 'ring')
  assert.equal(c.duel.mode, 'field')
  w.time = Math.max(a.duel.starts, c.duel.starts)
  const send = realmBroadcast({ world: w }, step(w, { a: shot, c: shot }, 0.02))
  for (const [id, peer] of [['a', 'b'], ['c', 'd']]) {
    const packet = JSON.parse(send({ id, packed: id === 'a' }))
    const view = readState(undefined, packet, id)
    assert.deepEqual(Object.keys(view.players).sort(), [id, peer])
    assert.equal(view.players[peer].duel, undefined)
    assert.deepEqual(view.bolts.map(bolt => bolt.owner), [id])
    assert.equal(view.bolts[0].duel, undefined)
  }
  act(w, b, 'duel:yield:' + b.duel.id)
  step(w, {}, 0.4)
  assert.ok(d.hp < d.maxHp && c.duel && d.duel)
  assert.ok(!a.markUntil && !b.markUntil)
})

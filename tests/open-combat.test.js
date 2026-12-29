import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, leave, resumeHero, saveWorld, step } from '../src/core/sim.js'
import { canTarget } from '../src/core/open-combat.js'
import { arenaZone, ring } from '../src/world/arena.js'
import { ROOMS, entrance } from '../src/world/places.js'
import { clearShot, walkable } from '../src/world/land.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { publicBolt, realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { duelPanel, trackRivals } from '../src/client/arena-ui.js'

function match() {
  const w = createWorld()
  w.enemies = []
  const a = Object.assign(join(w, 'a', 'Alar', { level: 10 }), { x: 0, z: 0, safe: 0 })
  const b = Object.assign(join(w, 'b', 'Bran', { level: 10 }), { x: 0, z: 3, safe: 0 })
  return { w, a, b }
}
const attack = (w, cast = 0, dt = 0.24, rival = 'b') => step(w, { a: { cast, auto: true, rival } }, dt)

test('Vale and every walkable indoor and expedition entrance allow explicit PvP except practice', () => {
  const { w, a, b } = match()
  w.publicRealm = true
  const verify = name => {
    const events = attack(w)
    assert.ok(events.some(e => e.id === 'b' && e.source === 'a' && e.type === 'hit'), name)
    a.cd.fill(0)
    b.hp = b.maxHp
  }
  verify('Vale')
  for (const [i, room] of ROOMS.entries()) {
    if (arenaZone(room.cx)) continue
    const { x, z } = entrance(i)
    const n = [0, 1, -1, 2, -2].find(dx => walkable(x + dx, z) && walkable(x + dx, z - 1) &&
      clearShot({ x: x + dx, z }, { x: x + dx, z: z - 1 }))
    assert.ok(n != null, room.name)
    Object.assign(a, { x: x + n, z })
    Object.assign(b, { x: x + n, z: z - 1 })
    verify(room.name)
  }
})

test('All four offensive spells use normalized strength and only the selected mage, including relic shards', () => {
  for (const [spell, weapon] of [[0, 6], [1, 0], [2, 0], [4, 7]]) {
    const { w, a, b } = match()
    a.weapon = weapon
    const c = Object.assign(join(w, 'c', 'Else'), { x: 0, z: 2, safe: 0 })
    const events = attack(w, spell)
    const hits = events.filter(e => e.type === 'hit')
    assert.ok(hits.length && hits.every(e => e.id === b.id && e.source === a.id))
    assert.ok(b.hp < b.maxHp && b.hp > b.maxHp * 0.25)
    assert.equal(c.hp, c.maxHp)
    assert.ok(!c.frozen && !c.combat)
    if (spell === 2) assert.ok(b.frozen > 0)
  }
})

test('Invalid, distant, protected and reserved opponents spend no resources and never fall back to PvE', () => {
  for (const invalid of ['a', 'gone', '__proto__', 'constructor', {}, 'b:other', 'x'.repeat(49)]) {
    const { w, a } = match()
    attack(w, 1, 0.05, invalid)
    assert.ok(!w.bolts.length && !a.cd[1] && a.mp === a.maxMp)
  }
  const { w, a, b } = match()
  const check = () => {
    attack(w, 2, 0.05)
    assert.ok(!b.frozen && !a.cd[2] && a.mp === a.maxMp && b.hp === b.maxHp)
  }
  b.z = 6 // Frost Nova reaches 5.8 m, even though the target can be selected.
  check()
  b.z = 2
  b.safe = 1
  check()
  b.safe = 0
  b.gust = 1
  assert.ok(!canTarget(w, a, b))
  b.gust = 0
  for (const p of [a, b]) {
    p.duel = { phase: 'fight' }
    assert.ok(!canTarget(w, a, b))
    delete p.duel
    w.war = { phase: 'siege', roster: [p.id] }
    assert.ok(!canTarget(w, a, b))
    w.war = null
  }
  a.x = b.x = ring.x
  check()
})

test('An in-flight player shot cannot change targets across separation, death or disconnect', () => {
  for (const end of ['leave', 'travel', 'dead', 'ward']) {
    const { w, a, b } = match()
    b.z = 8
    attack(w, 1, 0.02)
    assert.equal(w.bolts[0].rival, b.id)
    assert.equal(publicBolt(w.bolts[0]).rival, undefined)
    assert.equal(saveWorld(w).world.bolts.length, 0)
    if (end === 'leave') leave(w, b.id)
    if (end === 'travel') Object.assign(a, entrance(2))
    if (end === 'dead') a.hp = 0
    if (end === 'ward') {
      w.publicRealm = true
      a.level = 1
    }
    const events = step(w, {}, 0.6)
    assert.ok(!events.some(e => e.type === 'hit' && e.source === a.id))
    assert.ok(!w.bolts.some(s => s.rival))
  }
})

test('In a crowd the victim sees the attacker even outside the twelve shared rows, until a door or timeout', () => {
  const w = createWorld()
  w.publicRealm = true
  w.enemies = []
  const byId = new Map(), room = { world: w, byId }
  for (let i = 0; i < 80; i++) {
    const p = join(w, 'p' + i, 'Crowd', { level: 8 })
    Object.assign(p, { x: 3, z: 3, safe: 0 })
    byId.set(p.id, { profile: { friends: [] } })
  }
  const peer = { id: 'p79', packed: true }
  let state
  const see = () => {
    state = readState(state, JSON.parse(realmBroadcast(room, [])(peer)), peer.id)
    return state.players.p78
  }
  const a = w.players.p78
  a.z = 5
  assert.ok(!see())
  step(w, { p78: { cast: 0, rival: 'p79' } }, 0.1)
  const observed = see()
  assert.equal(observed.id, a.id)
  assert.equal(observed.gold, undefined)
  Object.assign(a, entrance(2))
  assert.ok(!see())
  Object.assign(a, { x: 3, z: 5 })
  w.time += 5
  assert.ok(!see())
})

test('A field kill survives reconnect as a mark, never a siege kill or an automatic rescue by the killer', () => {
  const { w, a, b } = match()
  b.z = 1
  b.hp = 1
  attack(w)
  assert.equal(b.hp, 0)
  assert.ok(!b.respawn)
  for (let i = 0; i < 3; i++) step(w, {}, 1)
  assert.equal(b.hp, 0)
  const saved = saveWorld(w).world.players.a
  const winner = resumeHero(w, a.id, saved)
  assert.equal(winner.markUntil, a.markUntil)
  step(w, { b: { action: 'revive' } })
  assert.ok(b.safe > 4.9 && b.hp === b.maxHp)
  attack(w, 1)
  assert.ok(!winner.cd[1] && b.hp === b.maxHp)
  w.time = a.markUntil
  step(w)
  assert.ok(!winner.markUntil)
})

test('A movement release preserves one hostile tap, then a later normal tap has no target', () => {
  const peer = { input: {}, actions: [] }
  acceptInput(peer, { cast: 1, rival: 'mage-52' }, 100)
  acceptInput(peer, { x: 0, cast: -1 }, 110)
  const input = inputForStep(peer, 120)
  assert.equal(input.cast, 1)
  assert.equal(input.rival, 'mage-52')
  assert.equal(inputForStep(peer, 130).rival, undefined)
  acceptInput(peer, { cast: 1, rival: 'mage-52' }, 140)
  acceptInput(peer, { cast: 0 }, 141)
  assert.equal(inputForStep(peer, 150).rival, undefined)
  acceptInput(peer, { cast: 1, rival: ['mage-52'] }, 160)
  assert.equal(inputForStep(peer, 170).cast, -1)
})

test('The panel distinguishes direct targeting in a dungeon from a duel, clears separation and escapes names', () => {
  const { w, a, b } = match()
  Object.assign(a, entrance(2))
  Object.assign(b, entrance(2))
  b.name = '<bad>'
  const menu = blocked => duelPanel(w, a, true, (id, label) => id + label, s => s, null, blocked)
  assert.match(menu(), /rival:bTarget &lt;bad&gt;/)
  assert.doesNotMatch(menu(), /duel:ask/)
  assert.doesNotMatch(menu(() => true), /rival:b/)
  const state = { world: w, me: a.id, rival: b.id }
  trackRivals(state)
  assert.equal(state.rival, b.id)
  b.z += 16
  trackRivals(state)
  assert.equal(state.rival, null)
})

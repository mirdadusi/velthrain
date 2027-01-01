import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { districts } from '../src/world/boroughs.js'

export const crypts = districts.filter(r => r.crypt)
export const defenders = w => w.enemies.filter(e => e.hunting)
export const guardians = w => w.enemies.filter(e => e.tomb != null)

export function atRear(room, online = false) {
  const w = Object.assign(createWorld(), { publicRealm: online, lootSeed: 93 })
  for (const id of online ? ['me', 'two'] : ['me']) {
    const p = join(w, id, id, { level: 100 })
    Object.assign(p, { x: room.cx, z: -76, safe: 0 })
  }
  step(w, {}, 0.25)
  assert.equal(defenders(w).length, 5)
  assert.equal(guardians(w).length, 0)
  return w
}

// Stage HP and casting resources. A real Nova must credit each distinct
// slot through the combat path, even with multiple deaths on one tick.
export function breakSeals(w, count = 5) {
  const p = w.players.me
  Object.assign(p, { z: -94, mp: p.maxMp })
  p.cd[2] = 0
  for (const e of defenders(w).slice(0, count)) e.hp = 1
  const events = step(w, { me: { cast: 2 } }, 0.05)
  assert.equal(events.filter(e => e.type === 'death').length, count)
}

export const tombSteps = {
  'a solo traveller has broken four seals in the Catacombs of the Axis'(c) {
    c.w = atRear(crypts.at(-1))
    breakSeals(c.w, 4)
    assert.equal(guardians(c.w).length, 0)
  },
  'the last rear defender falls after the usual refill time'({ w }) {
    w.players.me.z = -76
    w.time += 36
    step(w, {}, 0.25)
    breakSeals(w, 1)
    step(w, {}, 0.25)
  },
  'one level one hundred tomb guardian appears and the pack stays down'({ w }) {
    assert.deepEqual(guardians(w).map(e => e.level), [100])
    assert.equal(defenders(w).length, 0)
  },
  'a pair sharing a newly cleared public rear tomb'(c) {
    c.w = atRear(crypts[0], true)
    breakSeals(c.w)
    step(c.w, {}, 0.25)
    assert.equal(guardians(c.w).length, 1)
    c.boss = guardians(c.w)[0]
    c.boss.hp--
    c.hp = c.boss.hp
  },
  'one leaves and the other waits on the pursuit boundary'({ w }) {
    w.players.me.z = 110
    w.players.two.z = -46
    step(w, {}, 0.25)
  },
  'the wounded guardian remains until the second visitor leaves and grants no victory'({ w, boss, hp }) {
    assert.deepEqual(guardians(w).map(e => [e.id, e.hp]), [[boss.id, hp]])
    w.players.two.z = -45.99
    const seed = w.lootSeed
    const events = step(w, {}, 0.25)
    assert.equal(guardians(w).length, 0)
    assert.equal(w.lootSeed, seed)
    assert.equal(w.completed, false)
    assert.equal(events.some(e => e.type === 'death' || e.type === 'xp'), false)
  },
}

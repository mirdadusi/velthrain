import assert from 'node:assert/strict'
import { advanceTime, createWorld, join, step } from '../src/core/sim.js'
import { schedule } from '../src/core/almanac.js'

export function dawn() {
  const w = { ...createWorld(), publicRealm: true }
  advanceTime(w, 37.5)
  const boss = w.enemies.find(e => e.hunt === 0)
  w.enemies = [boss]
  for (const id of ['one', 'two', 'three']) {
    const p = join(w, id, id, { level: 3 })
    Object.assign(p, { x: boss.x, z: boss.z + 2 })
  }
  return { w, boss }
}
export const raidSteps = {
  'three level three mages beside a weakened Ashwing'(c) {
    Object.assign(c, dawn())
    c.boss.hp = 1
  },
  'two attack while the third only watches'(c) {
    c.events = step(c.w, { one: { cast: 2, auto: true }, two: { cast: 2, auto: true } })
  },
  'the ward holds until the third mage strikes'({ w, boss, events }) {
    assert.equal(boss.hp, 1)
    assert.ok(events.some(e => e.messageId === 'notices.raidWard' && e.id === 'two'))
    assert.ok(!events.some(e => e.type === 'hunted'))
    assert.equal(step(w, { three: { cast: 2, auto: true } }).filter(e => e.type === 'hunted').length, 1)
  },
  'Ashwing has just fallen at the first public dawn hunt'(c) {
    c.w = dawn().w
    c.w.enemies = []
  },
  'two more world days pass'({ w }) {
    advanceTime(w, 1440)
  },
  'the journal shows one day left and the next arrival happens once'({ w }) {
    assert.deepEqual(schedule(w, 0), { active: false, seconds: 720 })
    const events = []
    advanceTime(w, 720, events)
    advanceTime(w, 0.01, events)
    assert.equal(events.filter(e => e.type === 'hunt' && e.hunt === 0).length, 1)
  },
}

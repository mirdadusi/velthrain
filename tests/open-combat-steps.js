import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { DUNGEONS } from '../src/world/places.js'

export const openCombatSteps = {
  'three mages inside the Ashen Crypt'(c) {
    const w = c.w = createWorld()
    w.enemies = []
    for (const [id, z] of [['a', 20], ['b', 23], ['c', 22]]) {
      c[id] = Object.assign(join(w, id, id, { level: 10 }), { x: DUNGEONS[0].cx, z, safe: 0 })
    }
    c.gold = c.a.gold
  },
  'the first selects the second and casts Fireball without an invitation'({ w }) {
    step(w, { a: { cast: 1, rival: 'b' } }, 0.3)
  },
  'only the selected mage loses real health'({ a, b, c }) {
    assert.ok(b.hp < b.maxHp && b.combat > 0 && !b.duel)
    assert.equal(a.hp, a.maxHp)
    assert.equal(c.hp, c.maxHp)
  },
  'the first casts Frost Nova without a selection'({ w }) {
    step(w, { a: { cast: 2 } }, 0.1)
  },
  'neither of the other mages takes damage or freezes'({ b, c }) {
    for (const q of [b, c]) assert.ok(q.hp === q.maxHp && !q.frozen)
  },
  'the first defeats the second with a targeted bolt'({ w, b }) {
    b.hp = 1
    step(w, { a: { cast: 0, rival: 'b' } }, 0.2)
  },
  'the winner gets a two minute Cinder mark and no spoils'({ w, a, b, gold }) {
    assert.equal(b.hp, 0)
    assert.ok(a.markUntil > w.time + 119 && a.markUntil <= w.time + 120)
    assert.equal(a.gold, gold)
    assert.equal(a.kills, 0)
    assert.equal(w.drops.length, 0)
  },
}

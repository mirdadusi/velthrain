import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'

function visit(w, name, x, z) {
  const index = WAYPOINTS.findIndex((s) => s.name === name)
  assert.ok(index >= 16, 'missing waystone ' + name)
  const together = (input) => Object.fromEntries(Object.keys(w.players).map((id) => [id, input]))
  step(w, together({ action: 'travel:' + index }))
  for (const p of Object.values(w.players))
    assert.ok(Math.hypot(p.x - WAYPOINTS[index].x, p.z - WAYPOINTS[index].z) < 4)
  step(w, {}, 1)
  assert.ok(!w.enemies.some((e) => e.hunting))
  for (let i = 0; i < 20; i++) step(w, together({ x, z }), 0.1)
}

export const huntingSteps = {
  'two mages at Sanctuary in the public Vale'(ctx) {
    ctx.w = createWorld()
    ctx.w.publicRealm = true
    join(ctx.w, 'a', 'Thorn')
    join(ctx.w, 'b', 'Flint')
  },
  'both take the Cindermead waystone and walk north'({ w }) {
    visit(w, 'Cindermead', 0, -1)
  },
  'they meet one shared pack covering levels one through five'({ w }) {
    assert.deepEqual(w.enemies.filter((e) => e.hunting).map((e) => e.level), [1, 2, 3, 4, 5])
  },
  'a solo mage at level one hundred on a later journey'(ctx) {
    ctx.w = createWorld()
    ctx.w.cycle = 4
    join(ctx.w, 'me', 'Thorn', { level: 100 })
  },
  'the mage walks west from Crown of Frost'({ w }) {
    visit(w, 'Crown of Frost', -1, 0)
  },
  'the last pack covers levels ninety six through one hundred without a boss'({ w }) {
    const pack = w.enemies.filter((e) => e.hunting)
    assert.deepEqual(pack.map((e) => e.level), [96, 97, 98, 99, 100])
    assert.ok(pack.every((e) => e.rank < 3 && e.kind !== 'warden'))
  },
}

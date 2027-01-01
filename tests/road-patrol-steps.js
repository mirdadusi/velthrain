import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { marches, marchPlan } from '../src/world/marches.js'

const scouts = w => w.enemies.filter(e => e.scout)
const positions = w => scouts(w).map(({ id, x, z }) => ({ id, x, z }))
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z)

export const roadPatrolSteps = {
  'two traders at the first junction towards Rowan End'(ctx) {
    const room = marches[0]
    const [fork, elbow, ...rest] = marchPlan(room).trails[0]
    assert.equal(rest.at(-1).name, 'Harrow Dell')
    const w = ctx.w = createWorld()
    w.publicRealm = true
    ctx.point = depth => ({
      x: room.cx + fork.x + depth * (elbow.x-fork.x) / distance(fork, elbow),
      z: room.cz + fork.z + depth * (elbow.z-fork.z) / distance(fork, elbow),
    })
    ctx.a = Object.assign(join(w, 'a', 'Alar', { level: 10 }), ctx.point(0))
    ctx.b = Object.assign(join(w, 'b', 'Bran', { level: 10 }), ctx.point(0))
    step(w, {}, 0.3)
    ctx.start = positions(w)
  },
  'they watch the trail to Harrow Dell for twenty seconds'(ctx) {
    for (let i=0; i<9; i++) step(ctx.w, {}, 1)
    ctx.turn = positions(ctx.w)
    for (let i=0; i<11; i++) step(ctx.w, {}, 1)
  },
  'one shared pair walks towards the traders and back without attacking'({ w, start, turn, a, b }) {
    assert.equal(start.length, 2)
    assert.deepEqual(scouts(w).map(e => e.kind), ['wraith', 'knight'])
    const end = positions(w)
    for (const [i, home] of start.entries()) {
      assert.equal(turn[i].id, home.id)
      assert.equal(end[i].id, home.id)
      assert.ok(distance(a, turn[i]) < distance(a, home) - 13)
      assert.ok(distance(home, end[i]) < 1)
    }
    assert.ok(scouts(w).every(e => !e.attacks && !e.aggro))
    assert.ok([a,b].every(p => p.hp === p.maxHp && !p.combat))
  },
  'one steps up the trail and draws the scouts into melee'({ w, point, a }) {
    Object.assign(a, point(28))
    for (let i=0; i<4; i++) step(w, {}, 1)
  },
  'the fighter takes damage and the trader on the road is unharmed'({ w, a, b }) {
    assert.ok(a.hp < a.maxHp)
    assert.equal(b.hp, b.maxHp)
    assert.ok(scouts(w).every(e => e.attacks > 0))
  },
}

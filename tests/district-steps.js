import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { huntingGrounds } from '../src/world/hunting.js'
import { ROOMS, interiorAt } from '../src/world/places.js'

function visit(ctx, x, z) {
  ctx.w = createWorld()
  ctx.p = Object.assign(join(ctx.w, 'me', 'Ilse'), { x, z })
}
export const districtSteps = {
  'a mage beside the Rookhaven outer gate'(ctx) { visit(ctx, -24, 17) },
  'the mage enters the ward'({ w }) { step(w, { me: { action: 'cross:0' } }) },
  'the south entrance of the new Rookhaven district is underfoot'({ p }) {
    const room = ROOMS[interiorAt(p.x)]
    assert.equal(room?.settlement, 'Rookhaven')
    assert.equal(p.z, room.entryZ)
  },
  'a mage approaching the north pack at Cindermead'(ctx) {
    visit(ctx, huntingGrounds[0].x, huntingGrounds[0].z - 7)
    step(ctx.w, {}, 0.3)
  },
  'the mage steps within striking distance without casting'({ w, p }) {
    p.z = huntingGrounds[0].z - 22
    step(w, {}, 0.25)
  },
  'the vanguard pursues and the second knight waits'({ w }) {
    assert.equal(w.enemies.find(e => e.hunting === 1).aggro, true)
    assert.equal(w.enemies.find(e => e.hunting === 2).aggro, false)
  },
}

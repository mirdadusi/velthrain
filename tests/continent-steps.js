import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { marches } from '../src/world/marches.js'

export const continentSteps = {
  'a mage facing the northern pass from the Vale'(ctx) {
    ctx.world = createWorld()
    ctx.mage = Object.assign(join(ctx.world,'me','Lyra'),{ x:marches[0].cx, z:-2276, safe:0 })
  },
  'the mage walks north for two seconds'(ctx) {
    ctx.events = []
    for (let i=0;i<40;i++) ctx.events.push(...step(ctx.world,{me:{z:-1}},0.05))
  },
  'the mage reaches Norrveil on foot without a travel event or protection'({mage,events}) {
    assert.ok(mage.z < -2287 && mage.z > -2288)
    assert.equal(mage.x,marches[3].cx)
    assert.equal(marches[3].cz,-4560)
    assert.equal(mage.safe,0)
    assert.ok(!events.some(e=>e.type === 'travel'))
  },
  async 'a traveller beside the Vale ferry to Eirn'(ctx) {
    const {frontiers} = await import('../src/world/marches.js')
    ctx.port = frontiers(marches[0]).find(f=>f.to === marches[1])
    ctx.world = createWorld()
    ctx.mage = Object.assign(join(ctx.world,'me','Marin'),{x:marches[0].cx+ctx.port.x+10,z:0})
  },
  'the traveller tries to board away from the pier and then at the pier'(ctx) {
    const board = () => step(ctx.world,{me:{action:ctx.port.action}}).some(e=>e.type==='travel')
    ctx.far = board()
    ctx.mage.x -= 10
    ctx.near = board()
  },
  'only the second request carries the traveller to the Eirn landing'({mage,far,near}) {
    assert.equal(far,false)
    assert.equal(near,true)
    assert.equal(mage.x,marches[1].cx+798)
  },
  async 'the traveller opens the continental route book'(ctx) {
    ctx.book = await import('../src/client/atlas/world-routes.js')
  },
  'the traveller plans all journeys from the Vale'(ctx) {
    ctx.routes = ctx.book.lands.slice(1).map(l=>ctx.book.marineItinerary('vale',l.key))
  },
  'seven other mainland lands are walkable and each overseas destination requires a ship'({routes}) {
    for (const route of routes) {
      assert.ok(route.length)
      assert.equal(route.some(edge=>edge.sea),['eirn','othrys'].includes(route.at(-1).to))
    }
  },
}

import assert from 'node:assert/strict'
import { continents, crossing, expedition } from '../src/client/atlas/horizon.js'
import { WAYPOINTS } from '../src/world/places.js'
import { createWorld, join } from '../src/core/sim.js'

export const atlasSteps = {
  'a level one mage in the Vale'(ctx) {
    ctx.mage = join(createWorld(), 'me', 'Mara')
    ctx.before = structuredClone(ctx.mage)
    assert.equal(ctx.mage.level, 1)
  },
  async 'the mage selects Othrys in the world atlas'(ctx) {
    const { destination } = await import('../src/client/atlas/world-atlas.js')
    ctx.page = destination(ctx.mage, 'othrys')
  },
  'the chart shows the five crossings and both Othrys districts without moving the mage'({ page, mage, before }) {
    const stops = ['Norrveil', 'Lethra', 'Avara', 'Mireth', 'Othrys']
    let start = page.indexOf('Stormglass Ridge')
    assert.ok(start >= 0)
    for (const name of stops) {
      start = page.indexOf(name, start + 1)
      assert.ok(start > 0, name)
    }
    for (const name of ['Chalkhaven', 'Redwatch', 'Ashlar Square', 'The Ember Ward', 'The Chalk Ossuary', 'Catacombs of the Axis'])
      assert.ok(page.includes(name))
    assert.doesNotMatch(page, /travel:|cross:|scroll:/)
    assert.deepEqual(mage, before)
  },
  'the mage reads all nine charted areas'(ctx) {
    ctx.pages = continents.flatMap((land, i) => land.areas.map((a, j) => ({ a, html: expedition(i, j) })))
  },
  'each area shows the correct availability and no travel command'({ pages, mage, before }) {
    assert.equal(pages.length, 9)
    for (const [i, { a, html }] of pages.entries()) {
      assert.match(html, i < 3 ? /Playable coast/ : i < 6 ? /Playable desert/ : /Playable fjords/)
      assert.ok(html.includes(a.name) && html.includes(a.task))
      assert.doesNotMatch(html, /data-do=|data-route=|travel:|scroll:/)
    }
    assert.deepEqual(mage, before)
  },
  'the mage looks up the first stop for Norrveil'(ctx) {
    ctx.start = crossing(continents.findIndex((c) => c.name === 'Norrveil'))
  },
  'the chart points to the existing Stormglass Ridge waystone without changing the mage'({
    start,
    mage,
    before,
  }) {
    assert.equal(WAYPOINTS[start].name, 'Stormglass Ridge')
    assert.deepEqual(mage, before)
  },
}

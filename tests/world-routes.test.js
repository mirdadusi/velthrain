import test from 'node:test'
import assert from 'node:assert/strict'
import { lands, links, landFor, itinerary } from '../src/client/atlas/world-routes.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { journeys } from '../src/expeditions/expedition-ui.js'
import { regionKeys } from '../src/expeditions/regions.js'
import { districts } from '../src/world/boroughs.js'
import { ROOMS, WAYPOINTS, entrance } from '../src/world/places.js'

test('The atlas locates all waystones, interiors, districts, crypts and expedition rooms', () => {
  assert.deepEqual(lands.map(land => land.key), ['vale', ...regionKeys])
  assert.equal(lands.length, 10)
  assert.equal(lands[0].name, 'Ashen Vale')
  assert.deepEqual(lands.flatMap(land => land.wards), districts.filter(d => !d.crypt))
  for (const land of lands) {
    assert.equal(land.wards.length, 2)
    for (const ward of land.wards) {
      assert.equal(landFor(ward), land.key)
      assert.equal(landFor({ x: ward.cx, z: ward.entryZ }), land.key)
    }
  }
  for (const point of WAYPOINTS) assert.equal(landFor(point), 'vale', point.name)
  for (const [i, room] of ROOMS.entries())
    assert.equal(landFor(entrance(i)), room.land?.toLowerCase() ?? room.key ?? 'vale', room.name)
})

test('All nine charted crossings work in both directions at their named campaign stations', () => {
  const crossings = {
    eirn: 'sail', orsava: 'barge', norrveil: 'ice',
    selka: 'river', dhoram: 'cage', lethra: 'skiff',
    avara: 'kite', mireth: 'rush', othrys: 'rail',
  }
  const station = (key, p) => key === 'vale'
    ? WAYPOINTS.find(a => a.x === p.x && a.z === p.z)?.name
    : journeys[key].region(p)
  assert.deepEqual(links.map(leg => leg.to), Object.keys(crossings))
  for (const outward of links) {
    const [back] = itinerary(outward.to, outward.from)
    const world = createWorld()
    const p = join(world, 'me', 'Ilse')
    Object.assign(p, { x: outward.x, z: outward.z })
    for (const [direction, leg] of [outward, back].entries()) {
      assert.equal(landFor(p), leg.from)
      assert.equal(station(leg.from, p), leg.name)
      assert.deepEqual([p.x, p.z], [leg.x, leg.z])
      step(world, { me: { action: crossings[outward.to] + ':' + direction } })
      assert.equal(landFor(p), leg.to)
      assert.equal(station(leg.to, p), leg.arrival)
    }
  }
})

test('Any pair of lands has a continuous, reversible route without detours or invented shortcuts', () => {
  for (const { key: from } of lands) for (const { key: to } of lands) {
    const route = itinerary(from, to)
    const visited = [from]
    for (const leg of route) {
      assert.equal(leg.from, visited.at(-1))
      assert.ok(links.some(link => link.from === leg.from && link.to === leg.to ||
        link.to === leg.from && link.from === leg.to))
      assert.ok(!visited.includes(leg.to))
      visited.push(leg.to)
    }
    assert.equal(visited.at(-1), to)
    assert.deepEqual(visited.reverse(), [to, ...itinerary(to, from).map(leg => leg.to)])
  }
  assert.deepEqual(itinerary('othrys', 'selka').map(leg => leg.name),
    ['Chalkhaven', 'Iverfen', 'Kestrel Rise', 'Stillglass', 'Hushwater', 'Fen of Bells', 'Gullwatch'])
  for (const key of [null, 0, 'constructor', '__proto__', 'Vale', '']) {
    assert.deepEqual(itinerary(key, 'othrys'), [])
    assert.deepEqual(itinerary('othrys', key), [])
  }
})

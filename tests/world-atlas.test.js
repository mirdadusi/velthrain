import test from 'node:test'
import assert from 'node:assert/strict'
import { lands, marineItinerary } from '../src/client/atlas/world-routes.js'
import { sheets, passages, width, height, coastlines } from '../src/client/atlas/world-plate.js'
import { aim, magnify } from '../src/client/atlas/map-window.js'
import { destination, folio, highlight } from '../src/client/atlas/world-atlas.js'
import { districts } from '../src/world/boroughs.js'
import { marches, marchPlan, frontiers } from '../src/world/marches.js'

test('The mainland covers 237.12 km² and only the island insets are enlarged fourfold', () => {
  const mainland = marches.filter(room => !room.island)
  const area = mainland.reduce((m2,room) => m2 + 4*room.halfWidth*room.halfDepth,0)
  assert.equal(area,237_120_000)
  const metres = sheet => sheet.project({ x:1,z:0 })[0] - sheet.centre[0]
  for (const sheet of Object.values(sheets)) {
    assert.equal(metres(sheet),metres(sheets.vale)*(sheet.room.island ? 4 : 1))
  }
  const html = folio({ x:0, z:0 })
  assert.match(html,/237[.,]12 km²/)
  assert.match(html,/×4/)
})

test('Settlements, villages, outposts and hunts retain the playable layout and scale', () => {
  assert.deepEqual(Object.keys(sheets).sort(), lands.map(l => l.key).sort())
  let count = 0
  for (const room of marches) {
    const plan = marchPlan(room)
    const sheet = sheets[room.land.toLowerCase()]
    const [u,v] = sheet.centre
    const scale = (sheet.stops[1][0] - sheet.stops[0][0]) / 1360
    assert.ok(scale > 0)
    const places = [...plan.villages, ...plan.camps, ...plan.outposts, ...plan.hunts]
    assert.equal(places.length,room.island ? 11 : 43)
    assert.deepEqual(sheet.stops, [...plan.gates, ...places]
      .map(p => [u + p.x * scale, v + p.z * scale]))
    count += sheet.stops.length
    for (const [x,y] of [sheet.label, ...sheet.stops]) assert.ok(x > 0 && x < width && y > 0 && y < height)
    for (const other of Object.values(sheets)) {
      if (other !== sheet) assert.ok(Math.abs(other.label[0] - sheet.label[0]) > 270 ||
        Math.abs(other.label[1] - sheet.label[1]) > 190)
    }
    const p = {x:room.cx, z:room.cz}
    const details = destination(p,room.land.toLowerCase())
    const road = plan.roads[0]
    const metres = road.slice(1).reduce((d, p, i) => d + Math.hypot(p.x-road[i].x,p.z-road[i].z), 0)
    assert.ok(details.includes(Math.round(metres) + ' m'), room.name + ' walking distance')
    for (const place of [room,...places]) assert.ok(details.includes(place.name),place.name)
    const buttons = [...details.matchAll(/data-site="(\d+)"/g)].map(m => Number(m[1]))
    assert.deepEqual(buttons.sort((a,b) => a-b),places.map((_,i) => i+2))
    assert.doesNotMatch(details,/(travel|cross|scroll|guide|sail|ferry):/)
    const groups = details.matchAll(/<div class="folioOutpost">([\s\S]*?)<\/div>/g)
    const neighborhoods = [...groups].map(([,html]) => html)
    assert.equal(neighborhoods.length,plan.outposts.length)
    for (const [i,group] of neighborhoods.entries()) {
      assert.ok(group.includes(plan.outposts[i].name))
      const local = plan.hunts.filter(hunt => hunt.outpost === i)
      assert.equal(local.length,3)
      for (const hunt of local) assert.ok(group.includes(hunt.name))
    }
  }
  assert.equal(count,386)
})

test('The atlas joins every border road and uses actual ports on each sea passage', () => {
  const edges = new Set()
  for (const room of marches) {
    for (const edge of frontiers(room)) {
      const { id, sea, to } = edge
      edges.add(id)
      const route = passages[id]
      const here = sheets[room.key].project(edge)
      const there = sheets[to.key].project(frontiers(to).find(e => e.id === id))
      const marker = p => route.some(([x,y]) => p[0] === x && p[1] === y)
      assert.ok(route && marker(here) && marker(there), id)
      const extension = marchPlan(room).extensions[frontiers(room).indexOf(edge)]
      for (const point of extension) assert.ok(marker(sheets[room.key].project(point)),id)
      if (sea) assert.notDeepEqual(here,there)
      else assert.deepEqual(here,there)
    }
  }
  assert.equal(edges.size,12)
  assert.deepEqual(new Set(Object.keys(passages)),edges)
})

test('Selection highlights exactly the frontier sequence in each itinerary', () => {
  for (const a of lands) for (const b of lands) {
    const lit = highlight(a.key,b.key)
    const legs = marineItinerary(a.key,b.key)
    assert.equal(lit.size, legs.length)
    for (const { id } of legs) assert.ok(lit.has(id) && passages[id])
  }
})

test('All forty rooms have the right origin and twenty settlement entries keep the correct tomb and levels', () => {
  for (const room of districts) {
    const p = Object.freeze({ x: room.cx, z: room.entryZ })
    const key = room.land.toLowerCase()
    const html = folio(p)
    assert.equal(html.match(/data-continent="/g).length, 10)
    assert.ok(html.includes('data-continent="' + key + '" aria-pressed="true"'))
    const details = destination(p,key)
    for (const word of [room.name,room.settlement,room.minLevel+'–'+(room.minLevel+4)]) assert.ok(details.includes(word), word)
    assert.doesNotMatch(html, /(travel|cross|scroll|guide):/)
    assert.equal(destination(p,'constructor'), '')
  }
})

test('Pointer zoom is anchored, bounded on every edge and fully reversible at overview', () => {
  const overview = { x:0, y:0, zoom:1 }
  const start = magnify(overview, 2, 0.37, 0.6)
  assert.deepEqual(start, { x:-0.37, y:-0.6, zoom:2 })
  assert.deepEqual(magnify(start,1,0.07,0.8), overview)
  assert.deepEqual(aim(2, 0, 1), { zoom:2, x:0, y:-1 })
  assert.deepEqual(aim(2, 1, 0), { zoom:2, x:-1, y:0 })
  for (const zoom of [-3,1,1.3,2,4,50]) {
    const view = magnify(start,zoom,-2,4)
    assert.ok(view.zoom >= 1 && view.zoom <= 4)
    for (const n of [view.x,view.y]) assert.ok(n <= 0 && n >= 1 - view.zoom)
  }
})

function inland([x, y], loop) {
  let inside = false
  for (let i=0, j=loop.length-1; i<loop.length; j=i++) {
    const [u,v] = loop[i], [a,b] = loop[j]
    if ((v > y) !== (b > y) && x < u + (a-u) * (y-v) / (b-v)) inside = !inside
  }
  return inside
}

test('Walking across a regional border has no gap on the world chart', () => {
  for (const [left, right] of [['vale','avara'], ['avara','mireth'], ['norrveil','lethra'],
    ['selka','orsava'], ['orsava','dhoram']]) {
    const edge = z => sheets[left].project({x:3250,z})
    for (const z of [-2279,0,2279]) assert.deepEqual(edge(z),sheets[right].project({x:-3250,z}),left)
  }
  for (const [north,south] of [['norrveil','vale'],['lethra','avara'],['vale','orsava'],['avara','dhoram']]) {
    const edge = x => sheets[north].project({x,z:2280})
    for (const x of [-3249,0,3249]) assert.deepEqual(edge(x),sheets[south].project({x,z:-2280}),south)
  }
})

test('All 386 stops belong to a continuous mainland or one of the two separate shores', () => {
  assert.deepEqual(Object.keys(coastlines).sort(), ['eirn','mainland','othrys'])
  for (const [shore, loop] of Object.entries(coastlines)) {
    assert.ok(loop.length > 100)
    for (const [x,y] of loop) assert.ok(x > 0 && x < width && y > 0 && y < height, shore)
    for (const [key, sheet] of Object.entries(sheets)) {
      const expected = key === 'eirn' || key === 'othrys' ? key : 'mainland'
      for (const point of sheet.stops) assert.equal(inland(point, loop), shore === expected, key + ' ' + point)
    }
  }
})

test('Each ferry crosses open water between two charted docks', () => {
  const seen = new Set()
  for (const room of marches) {
    for (const edge of frontiers(room)) {
      if (!edge.sea || seen.has(edge.id)) continue
      seen.add(edge.id)
      const route = passages[edge.id]
      const dock = (sheet, port) => {
        const [u,v] = sheet.project(port)
        const same = ([x,y]) => x === u && y === v
        assert.ok((coastlines[sheet.room.key] ?? coastlines.mainland).some(same), edge.id)
        return route.findIndex(same)
      }
      const start = dock(sheets[room.key], edge)
      const end = dock(sheets[edge.to.key], frontiers(edge.to).find(e => e.id === edge.id))
      assert.ok(start >= 0 && end > start, edge.id)
      for (let i=start; i<end; i++) {
        const [x,y] = route[i], [u,v] = route[i+1]
        for (const t of [0.1,0.5,0.9]) {
          const point = [x+(u-x)*t, y+(v-y)*t]
          for (const shore of Object.values(coastlines)) assert.ok(!inland(point,shore), edge.id + ' ' + point)
        }
      }
    }
  }
  assert.equal(seen.size,3)
})

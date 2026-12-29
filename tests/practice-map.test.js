import test from 'node:test'
import assert from 'node:assert/strict'
import { marchGoal, marchPoints, marchRoutes, outerPoints } from '../src/client/marches.js'
import { drawMap } from '../src/client/chart.js'
import { marches } from '../src/world/marches.js'
import { walkable } from '../src/world/land.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { createWorld, join, step } from '../src/core/sim.js'

test('Both local charts advertise the same walk, keeping earlier road and hunting identifiers intact', () => {
  const names = new Set()
  for (const room of marches) {
    const gates = marchPoints(room)
    assert.equal(gates.length, 13)
    assert.equal(outerPoints(room).length, room.island ? 0 : 32)
    const goal = marchGoal(gates[0], 'practice')
    assert.ok(goal?.name, room.land)
    assert.ok(walkable(goal.x, goal.z))
    assert.equal(goal.action, undefined, 'walking never issues a travel command')
    assert.equal(goal.x, gates[0].x)
    assert.equal(goal.z, gates[0].z + 60)
    names.add(goal.name)
    for (const province of room.island ? [false] : [false, true]) {
      const menu = marchRoutes(gates[0], room, province)
      assert.equal(menu.match(/data-do="guide:practice"/g)?.length, 1)
      assert.ok(menu.includes(goal.name))
      assert.ok(menu.includes('Practice arena · 60 m'))
      assert.match(marchRoutes({ ...gates[0], combat: 1 }, room, province), /data-do="guide:practice" disabled/)
      assert.match(marchRoutes(goal, room, province), /data-do="arena"/)
      assert.doesNotMatch(marchRoutes(goal, room, province), /data-do="guide:practice"/)
    }
    for (const start of [gates[1], ...outerPoints(room).filter(p => p.kind === 'village')]) {
      const path = pathTo(start, goal, goal.range)
      assert.ok(path?.length, room.land + ' from ' + start.name)
    }
  }
  assert.equal(names.size, marches.length)
  assert.equal(marchGoal({x:0,z:0}, 'practice'), undefined)
  assert.equal(marchGoal(marchPoints(marches[0])[0], 'practice:1'), undefined)
})

test('All ten west gates lead into a practice arena through ordinary movement without travelling', () => {
  for (const room of marches) {
    const w = createWorld()
    const p = join(w, 'me', 'Moss')
    const { x, z } = marchPoints(room)[0]
    Object.assign(p, { x, z })
    const goal = marchGoal(p, 'practice')
    assert.ok(goal, room.land)
    const guide = walkGuide(p, goal, goal.range, goal.name)
    assert.ok(guide)
    for (let frame = 0; frame < 140; frame++) {
      const move = followGuide(p, guide, frame * 100)
      if (!move) break
      const {x, z} = p
      const events = step(w, { me:move }, 0.1)
      assert.ok(!events.some(e => e.type === 'travel'))
      assert.ok(Math.hypot(p.x - x, p.z - z) <= 0.581)
    }
    assert.ok(!guide.retry && Math.hypot(p.x - goal.x, p.z - goal.z) <= goal.range, room.land)
    assert.match(marchRoutes(p, room), /data-do="arena"/)
  }
})

test('The local map labels each arena and radar shows its actual 17 m practice boundary', t => {
  const labels = new Map(), arcs = []
  const ctx = new Proxy({
    createImageData: (w,h) => ({ data:new Uint8ClampedArray(w*h*4) }),
    measureText: text => ({width:text.length * 5.6}),
    fillText: (name,x,y,width) => labels.set(name, {x,y,width}),
    arc: (x,y,r) => arcs.push([x,y,r]),
  }, {get:(target,key) => target[key] ?? (() => ctx)})
  const canvas = () => ({ getContext: () => ctx, width:400 })
  globalThis.document = { createElement:canvas }
  globalThis.matchMedia = () => ({ matches:false })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  for (const room of marches) {
    const gate = marchPoints(room)[0]
    const goal = marchGoal(gate, 'practice')
    assert.ok(goal, room.land)
    Object.assign(p, { x:goal.x, z:goal.z })
    arcs.length = 0
    drawMap(canvas(), w, 'me')
    assert.ok(arcs.some(([x,y,r]) => x === 200 && y === 200 && r === 17 * 200/32), room.land)
    for (const scale of room.island ? [-1] : [4,3]) {
      labels.clear()
      drawMap(canvas(), w, 'me', true, 0, scale)
      const marker = labels.get(goal.name)
      assert.ok(marker && marker.x > marker.width/2 && marker.x < 400 - marker.width/2)
      const arch = labels.get(gate.name)
      if (arch) assert.ok(Math.abs(arch.y - marker.y) > 13 ||
        Math.abs(arch.x - marker.x) > (arch.width + marker.width)/2 + 5, room.land)
    }
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import * as terrain from '../src/world/marches.js'
import { walkable, height, clearShot } from '../src/world/land.js'
import { interiorAt, ROOMS } from '../src/world/places.js'

const { marches } = terrain
test('Mainland shares nine walkable borders, final rows of vertices agree on both sides', () => {
  let count = 0
  for (const room of marches) {
    assert.equal(ROOMS[interiorAt(room.cx, room.cz)],room)
    for (const edge of terrain.frontiers(room)) {
      if (edge.sea) continue
      count++
      const {to,dx,dz} = edge
      assert.equal(to.cx - room.cx,6500*dx)
      assert.equal(to.cz - room.cz,4560*dz)
      for (let i=-(dx?2280:3250); i<=(dx?2280:3250); i+=5) {
        const x = dx*3250 + dz*i, z = dz*2280 + dx*i
        assert.equal(terrain.marchHeight(room,x,z),terrain.marchHeight(to,x-6500*dx,z-4560*dz))
      }
      const x = room.cx + edge.x, z = room.cz + edge.z
      assert.ok(walkable(x,z))
      assert.equal(height(x,z),0.1)
      assert.ok(clearShot({x:x-2*dx,z:z-2*dz},{x:x+2*dx,z:z+2*dz}))
    }
  }
  assert.equal(count,18)
})

import { climate, weatherAmount, skyNames } from '../src/world/climate.js'
import { marchGoal, marchRoutes } from '../src/client/marches.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { roadSign } from '../src/world/march-gates.js'

test('Local routes guide all 18 directions on foot and stop at all six quays', () => {
  for (const room of marches) {
    const start = {x:room.cx-680,z:room.cz,combat:0,hp:100}
    const menu = marchRoutes(start,room)
    for (const [i,edge] of terrain.frontiers(room).entries()) {
      const id = 'border'+i
      assert.ok(menu.includes('data-do="guide:'+id+'"') && menu.includes(edge.name))
      const goal = marchGoal(start,id)
      const guide = walkGuide(start,goal,goal.range,goal.name)
      assert.ok(guide && guide.steps.length,edge.name)
      let prev = start
      for (const point of guide.steps) {
        const n = Math.ceil(Math.hypot(point.x-prev.x,point.z-prev.z))
        for (let k=1;k<=n;k++)
          assert.ok(walkable(prev.x+(point.x-prev.x)*k/n,prev.z+(point.z-prev.z)*k/n), edge.name)
        prev = point
      }
      assert.equal(terrain.marchAt(prev.x,prev.z),edge.sea ? room : edge.to)
      if (edge.sea) {
        assert.equal(roadSign(prev).action,edge.action)
        assert.ok(marchRoutes(prev,room).includes('data-do="'+edge.action+'"'))
      } else {
        const across = {...start,x:room.cx+edge.x+2*edge.dx,z:room.cz+edge.z+2*edge.dz}
        const last = walkGuide({...start,x:across.x-4*edge.dx,z:across.z-4*edge.dz},goal,goal.range,goal.name)
        assert.ok(followGuide(across,last,0),edge.name)
      }
    }
  }
})

test('All mainland destinations are on the walking graph and no guide walks on water', () => {
  const town = room => ({x:room.cx+680,z:room.cz})
  for (const from of marches) for (const to of marches) {
    if (from === to) continue
    const path = pathTo(town(from),town(to))
    if (from.island || to.island) assert.equal(path,null)
    else assert.deepEqual(path.at(-1),town(to))
  }
})

test('Six ship departures check direction, distance and combat before returning safely', () => {
  let count = 0
  for (const room of marches) for (const edge of terrain.frontiers(room)) if (edge.sea) {
    count++
    assert.ok(room.halfWidth - Math.abs(edge.x) <= 3, 'Board beside the water')
    const world = createWorld()
    const p = Object.assign(join(world,'me','Mara'), {x:room.cx+edge.x,z:room.cz+edge.z})
    const trip = (action=edge.action) => step(world,{me:{action}}).some(e=>e.type==='travel')
    assert.ok(!trip('ferry:9:9'))
    p.combat = 2
    assert.ok(!trip())
    p.combat = 0
    p.z += 4
    assert.ok(!trip())
    p.z -= 4
    assert.ok(trip())
    assert.equal(terrain.marchAt(p.x,p.z),edge.to)
    assert.ok(trip(roadSign(p).action))
    assert.equal(terrain.marchAt(p.x,p.z),room)
  }
  assert.equal(count,6)
})

test('Snow builds through Hoarfrost Pass and precipitation is continuous across seams and junctions', () => {
  const snow = z=>weatherAmount(climate({time:20},{x:marches[0].cx,z}), 'snow')
  assert.deepEqual([snow(-2190),snow(-2280),snow(-2370)],[0,0.5,1])
  assert.ok(snow(-2240)>0 && snow(-2240)<0.5)
  for (const room of marches) for (const {sea,x,z,dx,dz,name} of terrain.frontiers(room)) {
    if (sea) continue
    for (const time of [20,85,110,400]) for (const offset of [0,0.97,-0.97]) {
      const at = delta => climate({time},{x:room.cx+x+dx*delta+dz*3250*offset,z:room.cz+z+dz*delta+dx*2280*offset})
      const a = at(-0.02), b = at(0.02)
      for (const k in skyNames) assert.ok(Math.abs(weatherAmount(a,k)-weatherAmount(b,k))<0.002,name+' '+k)
      for (const k of ['eclipse','flash','spores']) assert.ok(Math.abs((a[k]??0)-(b[k]??0))<0.002,name+' '+k)
    }
  }
})

test('A cached local radar tile continues onto adjacent roads but stops at a coastline', async t => {
  const { marchChart } = await import('../src/client/marches.js')
  const plates = []
  const ctx = new Proxy({
    createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
    rect: (...box) => plates.push(box),
  },{ get:(obj,k) => obj[k] ?? (()=>{}) })
  const before = globalThis.document
  t.after(() => { if (!before) delete globalThis.document; else globalThis.document=before })
  globalThis.document = { createElement:()=>({getContext:()=>ctx}) }
  const draw = (x,z) => marchChart(ctx,marches[0],100,1,false,x,z)
  draw(0,-2270)
  assert.equal(plates.length,2)
  draw(0,-2275)
  assert.equal(plates.length,2)
  draw(3249,-2278)
  assert.equal(plates.length,6)
  draw(-3233,0)
  assert.equal(plates.length,7)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import * as terrain from '../src/world/marches.js'
import { walkable, height } from '../src/world/land.js'
import { marchRoutes, marchGoal } from '../src/client/marches.js'

const { marches, marchAt, marchPlan, marchPath } = terrain
test('An independent 10 m survey counts no sea, shared edge or island twice', () => {
  let total=0
  for (const room of marches) {
    const {cx,cz,halfWidth:w,halfDepth:h}=room
    assert.deepEqual([2*w,2*h],room.island?[1600,1080]:[6500,4560])
    for (let x=cx-w;x<cx+w;x+=10) for (let z=cz-h;z<cz+h;z+=10) {
      if (marchAt(x,z)!==room) assert.fail(room.name+' '+x+','+z)
      if (!room.island) total+=100
    }
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      const x=cx+dx*(w-1),z=cz+dz*(h-1)
      assert.ok(walkable(x,z))
      assert.ok(Number.isFinite(height(x,z)))
    }
    if(room.island) for(const side of [-1,1]) assert.equal(marchAt(cx+side*(w+1),cz),undefined)
  }
  assert.equal(total,237120000)
})

test('All outer villages and hunt markers have distinct names and unobstructed paths from both gates', () => {
  const names=new Set()
  for (const room of marches) {
    const plan=marchPlan(room)
    assert.equal(plan.outposts.length,room.island?0:8)
    assert.equal(plan.hunts.length,room.island?0:24)
    const start={x:room.cx-680,z:room.cz}
    const routes=marchRoutes(start,room)
    for(const [i,t] of [...plan.outposts,...plan.hunts].entries()) {
      assert.ok(Math.abs(t.x)>800 || Math.abs(t.z)>540)
      assert.ok(!names.has(t.name),t.name)
      names.add(t.name)
      assert.ok(routes.includes(t.name))
      const marker=marchGoal(start,'outer'+i)
      assert.deepEqual([marker.x,marker.z],[room.cx+t.x, room.cz+t.z])
      for(const gate of plan.gates) {
        const route=marchPath(room,gate,t,1.5)
        assert.deepEqual(route.at(-1),{x:t.x,z:t.z})
        let a=gate
        for(const b of route) {
          const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z))
          for(let k=1;k<=n;k++) {
            const x=room.cx+a.x+(b.x-a.x)*k/n,z=room.cz+a.z+(b.z-a.z)*k/n
            if(!walkable(x,z)) assert.fail(t.name+' '+x+','+z)
          }
          a=b
        }
      }
    }
  }
  assert.equal(names.size,256)
})

test('Windowed features agree with the static collision catalogue, including distant cells', () => {
  for (const room of marches) {
    const plan=marchPlan(room)
    for(const v of [...plan.outposts,...plan.villages]) {
      const near=terrain.marchFeatures(room,v.x,v.z,310)
      for(const kind of ['trees','rocks','buildings']) {
        const all=plan[kind].filter(p=>Math.max(Math.abs(p.x-v.x),Math.abs(p.z-v.z))<=310)
        assert.deepEqual(new Set(near[kind]),new Set(all))
      }
    }
  }
})

test('Survey, terrain and obstacle order never alter a seeded road or grove', async () => {
  const atlas = await import('../src/world/marches.js?atlas-first')
  const travel = await import('../src/world/marches.js?travel-first')
  const charts = atlas.marches.map(atlas.marchPlan)
  assert.ok(charts.every(p => p.groves.length && !p.grading.size))
  for (const room of travel.marches.toReversed()) {
    const plan = travel.marchPlan(room), chart = charts[room.index]
    // Visit far enough to reuse both height pages and road cells, then
    // populate scenery. In the other agent, populate before any height read.
    const samples = []
    for (let x=-room.halfWidth+9;x<room.halfWidth;x+=128)
      for (let z=-room.halfDepth+4;z<room.halfDepth;z+=128)
        samples.push([x,z,travel.marchHeight(room,x,z)])
    for (const key of ['roads','groves','trees','rocks','buildings','walls','collision'])
      assert.deepEqual(plan[key],chart[key],room.land+' '+key)
    for (const [x,z,value] of samples.reverse())
      assert.equal(atlas.marchHeight(chart.room,x,z),value)
    assert.deepEqual(travel.marchPath(room,...plan.gates),atlas.marchPath(chart.room,...chart.gates))
    for (const p of [chart,plan]) assert.ok(p.grading.size > 0 && p.grading.size <= 1024)
  }
})

import { createWorld, join, step } from '../src/core/sim.js'
import { walkGuide, followGuide } from '../src/world/paths.js'
import { roadSign } from '../src/world/march-gates.js'

test('A mage can walk from Lantern Sound to The Chalk Passage via Avara at normal speed', t => {
  const w=createWorld()
  const dock = m => {
    const edge = terrain.frontiers(m).find(e=>e.sea)
    return {x:m.cx+edge.x,z:m.cz+edge.z}
  }
  const p=Object.assign(join(w,'me','Lyra'),dock(marches[0]),{safe:0})
  const goal=dock(marches[8])
  const guide=walkGuide(p,goal,1.5,'Mireth')
  const seen=new Set()
  let travelled=0, ticks=0
  for (;ticks<42000;ticks++) {
    const input=followGuide(p,guide,ticks*100)
    if (!input) break
    const {x,z}=p
    const events=step(w,{me:input},0.1)
    assert.ok(!events.some(e=>e.type==='travel'))
    const delta=Math.hypot(p.x-x,p.z-z)
    assert.ok(delta<=0.581)
    travelled+=delta
    seen.add(marchAt(p.x,p.z).land)
  }
  assert.deepEqual([...seen],['Vale','Avara','Mireth'])
  assert.ok(travelled>=19494 && travelled<23000,travelled)
  assert.equal(roadSign(p)?.action,'ferry:8:9')
  assert.ok(!guide.retry)
  t.diagnostic(Math.round(travelled)+' m in '+ticks+' simulation ticks of 100 ms')
})

test('Long exploration reuses at most 128 KiB of height samples per province without changing old heights', () => {
  for (const room of marches) {
    const plan=marchPlan(room)
    const points=[]
    for(let x=-room.halfWidth+15;x<room.halfWidth;x+=160)
      for(let z=-room.halfDepth+25;z<room.halfDepth;z+=160)
        points.push({x,z,value:terrain.marchHeight(room,x,z)})
    const bytes=ArrayBuffer.isView(plan.samples) ? plan.samples.byteLength :
      plan.samples.reduce((sum,page)=>sum+page.values.byteLength,0)
    assert.ok(bytes<=128*1024,room.name+' '+bytes)
    for(const {x,z,value} of points.reverse()) assert.equal(terrain.marchHeight(room,x,z),value)
  }
})

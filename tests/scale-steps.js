import assert from 'node:assert/strict'
import { marches, frontiers, marchPlan, marchAt } from '../src/world/marches.js'
import { marchShop } from '../src/world/march-gates.js'
import { pathTo } from '../src/world/paths.js'
import { createWorld, join, step } from '../src/core/sim.js'

const point = (r,p) => ({x:r.cx+p.x,z:r.cz+p.z})
export const scaleSteps = {
  'a surveyor on the Vale road'(ctx) {
    ctx.visited = new Set([marches[0]])
  },
  'the surveyor measures each province reachable entirely on foot'(ctx) {
    ctx.metres = 0
    for (const room of ctx.visited) {
      ctx.metres += 4*room.halfWidth*room.halfDepth
      for (const edge of frontiers(room)) if (!edge.sea) ctx.visited.add(edge.to)
    }
  },
  'the eight connected surfaces total 237.12 square kilometres without counting the islands'({visited,metres}) {
    assert.equal(visited.size,8)
    for (const room of visited) assert.equal(room.island,false)
    assert.equal(metres,237120000)
  },
  'a mage one kilometre east of the Vale centre'(ctx) {
    ctx.world=createWorld()
    ctx.x=marches[0].cx+1000
    ctx.p=Object.assign(join(ctx.world,'me','Lyra'),{x:ctx.x,z:0})
    assert.equal(marchAt(ctx.p.x,ctx.p.z),marches[0])
  },
  'the mage walks east for ten seconds'(ctx) {
    ctx.events=[]
    for(let i=0;i<200;i++) ctx.events.push(...step(ctx.world,{me:{x:1}},0.05))
  },
  'the mage travels 58 metres on the expanded mainland without a travel event'({p,events,x}) {
    assert.ok(Math.abs(p.x-x-58)<0.01,p.x-x)
    assert.equal(marchAt(p.x,p.z),marches[0])
    assert.ok(!events.some(e=>e.type==='travel'))
  },
  'a traveller in each mainland province'(ctx) {
    ctx.land=marches.filter(m=>!m.island)
  },
  'each traveller explores the new villages and follows the frontier hunting paths'(ctx) {
    ctx.traders=ctx.packs=0
    const w=createWorld()
    const p=join(w,'me','Lyra')
    for(const room of ctx.land) {
      const plan=marchPlan(room)
      for(const shop of plan.outposts ?? []) {
        const to=point(room,shop)
        assert.ok(pathTo(point(room,plan.gates[0]),to)?.length)
        assert.equal(marchShop(to),shop.stock)
        ctx.traders++
      }
      for(const camp of plan.hunts ?? []) {
        const goal=point(room,camp)
        assert.ok(pathTo(point(room,plan.outposts[camp.outpost]),goal)?.length)
        Object.assign(p,{...goal,z:goal.z+16,hp:120})
        step(w,{},0.3)
        const pack=w.enemies.filter(e=>e.hunting)
        assert.equal(pack.length,5)
        assert.deepEqual(pack.map(e=>e.level),[0,1,2,3,4].map(n=>n+camp.minLevel))
        ctx.packs++
      }
    }
  },
  'every trader is accessible and each frontier hunt can wake a local pack'({traders,packs}) {
    assert.equal(traders,64)
    assert.equal(packs,192)
  },
  async 'a fresh survey for the ten atlas sheets'(ctx) {
    // Earlier scenarios may already have populated every region in this agent.
    ctx.terrain = await import('../src/world/marches.js?atlas-survey')
  },
  'a reader inspects the roads and markers before walking in Mireth'(ctx) {
    const { marches, marchPlan, marchHeight, marchPath } = ctx.terrain
    const plans = marches.map(marchPlan)
    ctx.markers = plans.flatMap(p => [...p.gates,...p.villages,...p.camps,...p.outposts,...p.hunts])
    assert.ok(plans.every(p => p.groves.length && p.roads.length))
    ctx.before = plans.reduce((n,p) => n+p.grading.size,0)
    const { room, gates } = plans.find(p => p.room.key === 'mireth')
    assert.ok(marchPath(room,...gates)?.length)
    for (let x=-1500;x<1500;x+=32) for (let z=-1500;z<1500;z+=32)
      assert.ok(Number.isFinite(marchHeight(room,x,z)))
    ctx.used = plans.filter(p => p.grading.size).map(p => [p.room.key,p.grading.size])
  },
  'all 386 markers are available without cached terrain cells and only Mireth fills a bounded local index'(ctx) {
    assert.equal(ctx.markers.length,386)
    assert.equal(ctx.before,0)
    assert.deepEqual(ctx.used.map(([key]) => key),['mireth'])
    assert.ok(ctx.used[0][1] <= 1024)
  },
}

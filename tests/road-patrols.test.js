import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, roomSaveView, loadWorld, profileOf } from '../src/core/sim.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { roadPatrols } from '../src/world/road-patrols.js'
import { practiceSite } from '../src/world/practice-sites.js'
import { walkable, clearShot } from '../src/world/land.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

const scouts = w => w.enemies.filter(e => e.scout)
const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z)
const worldPoint = (room,p) => ({ x: room.cx+p.x, z: room.cz+p.z })
const place = (p,point,offset=0) => Object.assign(p, { x: point.x+offset, z: point.z })
const visit = w => step(w, {}, 0.3)

test('Only living visitors at 36 m wake the pair, two share it through 48 m, leaving pays nothing', () => {
  const room = marches[0]
  const [a,b] = marchPlan(room).trails[0]
  const origin = worldPoint(room, a)
  const site = { x: origin.x+31*(b.x-a.x)/dist(a,b), z: origin.z+31*(b.z-a.z)/dist(a,b) }
  const w = createWorld()
  w.publicRealm = true
  const p = join(w,'p','Pern'), q = join(w,'q','Quill')
  place(p,site,36.01)
  place(q,site,36)
  q.hp = 0
  visit(w)
  assert.equal(scouts(w).length,0)
  q.hp = q.maxHp
  visit(w)
  const pair = scouts(w)
  assert.deepEqual(pair.map(e=>e.scout),[5001,5002])
  pair[1].hp--
  place(p,site,48)
  place(q,site,48.01)
  visit(w)
  assert.deepEqual(scouts(w),pair)
  place(p,site,48.01)
  visit(w)
  assert.equal(scouts(w).length,0)
  assert.equal(p.kills+q.kills,0)
  assert.equal(w.hordeReturns,undefined)
  assert.equal(w.drops.length,0)
})

test('A patrol kill pays once, keeps its world-time wait and blocks a return at exactly nine metres', () => {
  for (const publicRealm of [false,true]) {
    let w = createWorld()
    w.publicRealm = publicRealm
    const fork = worldPoint(marches[0],marchPlan(marches[0]).trails[0][0])
    let p = place(join(w, 'me', 'Moss', { quests:[0,1,1,0] }),fork)
    const spectator = publicRealm && place(join(w,'s','Sorin'),fork)
    visit(w)
    const target = scouts(w)[0]
    assert.ok(target)
    place(p,target,-1.5)
    if (spectator) place(spectator,target,4)
    target.hp = 1
    for (let i=0; i<10 && !p.kills; i++) step(w, { me: { cast:0, auto:true } }, 0.1)
    assert.equal(p.kills,1)
    assert.ok(p.xp>0)
    assert.deepEqual(p.quests,[0,2,1,0])
    if (spectator) {
      assert.equal(spectator.kills,0)
      assert.equal(spectator.xp,0)
      place(spectator,fork)
    }
    const due = w.hordeReturns[5001]
    assert.ok(Math.abs(due-w.time-35)<0.11)
    place(p,{x:0,z:0})
    if (spectator) place(spectator,p)
    visit(w)
    assert.equal(scouts(w).length,0)
    w = publicRealm ? loadWorld(roomSaveView(w),{party:true}) : loadWorld(saveWorld(w))
    p = publicRealm ? join(w,'me','Moss') : w.players.me
    assert.equal(w.hordeReturns[5001],due)
    w.time = due-0.8
    place(p,fork)
    visit(w)
    assert.deepEqual(scouts(w).map(e=>e.scout),[5002])
    place(p,target.home,9)
    step(w,{},0.9)
    assert.deepEqual(scouts(w).map(e=>e.scout),[5002])
    place(p,target.home,9.01)
    visit(w)
    const fresh = scouts(w).find(e=>e.scout===5001)
    assert.ok(fresh && fresh.hp===fresh.maxHp && fresh.id!==target.id)
    assert.equal(w.hordeReturns[5001],undefined)
  }
})

// Project onto each complete segment. Sampling a few bends can miss a
// shorter distance to another section of highway or a crossing spoke.
function approach(room, site) {
  const { roads, extensions, circuit, hunts } = marchPlan(room)
  const trade = [roads[0], ...extensions, ...circuit.filter(r => !hunts.includes(r.at(-1)))]
  let best = { distance: Infinity }
  for (const route of trade) {
    for (let i=1; i<route.length; i++) {
      const a = worldPoint(room,route[i-1]), b = worldPoint(room,route[i])
      const dx = b.x-a.x, dz = b.z-a.z
      const t = Math.max(0, Math.min(1, ((site.x-a.x)*dx + (site.z-a.z)*dz)/(dx*dx + dz*dz)))
      const point = { x:a.x+t*dx, z:a.z+t*dz }
      const distance = dist(site,point)
      if (distance < best.distance) best = { ...point, distance }
    }
  }
  return best
}

test('All 104 patrols move in sight of a safe route, stream locally and survive one shared checkpoint', t => {
  const world = createWorld()
  world.publicRealm = true
  const room = {world, byId: new Map()}
  const sites = []
  for (const region of marches) {
    const { camps, hunts } = marchPlan(region)
    const patrols = roadPatrols(region)
    assert.equal(patrols.length,region.island ? 4 : 12)
    for (const [i, route] of patrols.entries()) {
      assert.equal(route.outer, i>=4)
      const choices = route.outer ? [hunts[(i-4)*3+1]] : camps.slice(2*i, Math.min(2*i+2,7))
      const trail = choices.find(c => c.name===route.name)
      assert.ok(trail && route.minLevel>=trail.minLevel && route.minLevel+1<=trail.minLevel+4)
      const point = approach(region,route)
      assert.ok(point.distance<=35 && walkable(point.x,point.z), route.name)
      sites.push({region,route,point,first:5001+region.index*24+2*i})
    }
  }
  assert.equal(sites.length,104)
  const peers = Array.from({length:200}, (_,i) => {
    const id = 'p'+i, site = sites[i%sites.length]
    room.byId.set(id,{profile:{friends:[]}})
    const p = place(join(world,id,'Trader'+i,{level:i<104 ? 100 : 1}),site.point)
    return {p,id,site,packed:!!(i%2)}
  })
  visit(world)
  const roster = scouts(world)
  assert.equal(roster.length,208)
  assert.equal(world.enemies.filter(e=>e.hunting).length,0)
  const slots = new Map(roster.map(e=>[e.scout,e]))
  assert.equal(slots.size,208)
  let minRoad=Infinity, maxRoad=0, minGate=Infinity, minCourt=Infinity, minCamp=Infinity
  for (const {region,route,point,first} of sites) {
    const {gates,camps,hunts} = marchPlan(region)
    const court = practiceSite(region)
    const pair = [slots.get(first),slots.get(first+1)]
    assert.deepEqual(pair.map(e=>e.kind),['wraith','knight'])
    assert.deepEqual(pair.map(e=>e.level),[route.minLevel,route.minLevel+1])
    for (const e of pair) {
      assert.ok(!e.peaceful && !e.aggro && e.post==null)
      const near = approach(region,e.home).distance
      minRoad = Math.min(minRoad,near)
      maxRoad = Math.max(maxRoad,near)
      minGate = Math.min(minGate,...gates.map(g=>dist(e.home,worldPoint(region,g))))
      minCourt = Math.min(minCourt,dist(e.home,worldPoint(region,court))-court.radius)
      minCamp = Math.min(minCamp,...[...camps,...hunts].map(c=>dist(e.home,worldPoint(region,c))))
      assert.ok(walkable(e.home.x,e.home.z) && walkable(e.patrol.x,e.patrol.z))
      assert.ok(clearShot(e.home,e.patrol) && clearShot(point,e.patrol), route.name)
      assert.ok(Math.abs(dist(e.home,e.patrol)-14)<0.002)
    }
  }
  t.diagnostic(JSON.stringify({minRoad,maxRoad,minGate,minCourt,minCamp}))
  assert.ok(minRoad>=30 && maxRoad<=33)
  assert.ok(minGate>48 && minCourt>48 && minCamp>96)
  for (let i=0; i<9; i++) step(world,{},1)
  for (const e of roster) assert.ok(!e.aggro && !e.attacks && dist(e,e.patrol)<0.13, e.scout)
  roster.at(-1).hp--
  const checkpoint = JSON.parse(JSON.stringify(roomSaveView(world)))
  assert.deepEqual(scouts(loadWorld(checkpoint,{party:true})),roster)
  const send = realmBroadcast(room,[])
  for (const peer of peers) {
    const {first} = peer.site
    peer.view = readState(null,JSON.parse(send(peer)),peer.id)
    assert.deepEqual(scouts(peer.view).map(e=>e.scout),[first,first+1])
    assert.ok(scouts(peer.view).every(e=>!e.home && !e.patrol))
    assert.ok(peer.p.hp === peer.p.maxHp && !peer.p.combat)
    place(peer.p,{x:0,z:0})
  }
  visit(world)
  assert.equal(scouts(world).length,0)
  const clear = realmBroadcast(room,[])
  for (const peer of peers)
    assert.equal(scouts(readState(peer.view,JSON.parse(clear(peer)),peer.id)).length,0)
})

test('A checkpoint cannot duplicate, reassign or redirect a moving patrol', () => {
  const w = createWorld()
  const fork = worldPoint(marches[0],marchPlan(marches[0]).trails[0][0])
  const p = place(join(w,'me','Moss'),fork)
  const old = loadWorld(saveWorld(w))
  assert.equal(scouts(old).length,0)
  visit(old)
  assert.equal(scouts(old).length,2)
  visit(w)
  const saved = saveWorld(w)
  for (const corrupt of [
    (s,e)=>s.enemies.push({...e}),
    (s,e)=>delete e.scout,
    (s,e)=>e.raid='road',
    (s,e)=>e.camp=0,
    (s,e)=>e.reinforcement=true,
    (s,e)=>e.hunting=e.scout,
    (s,e)=>e.post=5,
    (s,e)=>e.home.x++,
    (s,e)=>e.patrol.z++,
    (s,e)=>delete e.patrol,
    (s,e)=>e.level++,
    (s,e)=>e.kind='archer',
    (s,e)=>s.hordeReturns={[e.scout]:1},
    s=>s.hordeReturns={5033:1}, // No outer circuit in Eirn.
  ]) {
    const bad = structuredClone(saved)
    corrupt(bad.world,scouts(bad.world)[0])
    assert.equal(loadWorld(bad),null,String(corrupt))
  }
  w.hordeReturns={5003:2}
  w.won=true
  step(w,{me:{action:'restart'}})
  assert.equal(scouts(w).length,0)
  assert.equal(w.hordeReturns,undefined)
  place(p,fork)
  visit(w)
  assert.deepEqual(scouts(w).map(e=>e.level),[1,2])
})

test('A mage waiting at the turnaround sees the pair approach from home, then retreat after a pull', () => {
  const w = createWorld()
  w.publicRealm = true
  const region = marches[9]
  const site = roadPatrols(region)[3]
  const road = approach(region,site)
  const fighter = join(w,'p','Pern',{level:100})
  // Offset by a metre onto the knight's own turnaround.
  const turn = { x:site.x-14*site.dx-site.dz, z:site.z-14*site.dz+site.dx }
  place(fighter,turn)
  visit(w)
  const pair = scouts(w), knight = pair[1]
  assert.equal(knight.level,100)
  assert.ok(dist(knight.patrol,turn)<1e-6)
  assert.ok(pair.every(e=>dist(e,fighter)>13 && !e.attacks))
  assert.equal(fighter.hp,fighter.maxHp)
  for (let i=0; i<5; i++) step(w,{},1)
  assert.ok(knight.aggro)
  const bystander = place(join(w,'q','Quill',{level:100}),road)
  bystander.safe=0
  // Pull the knight to the edge of its legal target area, directly
  // towards the closest road point. No safety timer covers the observer.
  const closest = approach(region,knight.home)
  const towardRoad = depth => ({
    x: knight.home.x+(closest.x-knight.home.x)*depth/closest.distance,
    z: knight.home.z+(closest.z-knight.home.z)*depth/closest.distance,
  })
  place(bystander,towardRoad(closest.distance-3.5))
  fighter.safe=20
  place(fighter,towardRoad(21.99))
  const warnings = []
  for (let i=0; i<9; i++) warnings.push(...step(w,{},1))
  assert.ok(warnings.some(e=>e.type==='slam' && e.id===knight.id && dist(e, fighter)<0.01))
  assert.equal(bystander.hp,bystander.maxHp)
  place(fighter,road)
  for (let i=0; i<4; i++) step(w,{},1)
  assert.ok(pair.every(e=>!e.aggro))
  assert.equal(bystander.hp,bystander.maxHp)
  assert.ok(!w.bolts.some(b=>pair.some(e=>e.id===b.owner)))
})

test('Invitation companions share a patrol defeat and resume the surviving member on restart', () => {
  const w = createWorld()
  const fork = worldPoint(marches[0],marchPlan(marches[0]).trails[0][0])
  const p = place(join(w,'p','Pern'),fork)
  const q = place(join(w,'q','Quill'),fork)
  visit(w)
  const [target,survivor] = scouts(w)
  place(p,target,-1.5)
  place(q,target,4)
  target.hp = 1
  step(w, { p: { cast:0, auto:true } }, 0.1)
  assert.equal(p.kills,1)
  assert.equal(q.kills,1)
  const resumed = loadWorld(roomSaveView(w),{party:true})
  const returning = place(join(resumed,'q','Quill',profileOf(q)),fork)
  visit(resumed)
  assert.deepEqual(scouts(resumed).map(e=>e.id),[survivor.id])
  assert.equal(returning.kills,1)
  assert.equal(returning.xp,q.xp)
  assert.equal(resumed.hordeReturns[target.scout],w.hordeReturns[target.scout])
})

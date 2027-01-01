import assert from 'node:assert/strict'
import test from 'node:test'
import { Sprite } from 'three'
import { marches, marchPlan } from '../src/world/marches.js'
import { walkGuide, followGuide } from '../src/world/paths.js'
import { advanceWalking } from '../src/core/sim.js'
import { marchGoal, marchRoutes } from '../src/client/marches.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { marchArt } from '../src/render/world/marches.js'
import english from '../src/i18n/en/index.js'
import czech from '../src/i18n/cs/index.js'

const mainland = marches.filter(r=>!r.island)
const at = (room,p) => ({x:room.cx+p.x,z:room.cz+p.z,hp:1})
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
function go(p,goal,range) {
  const g = walkGuide(p,goal,range,'discovery')
  assert.ok(g)
  let step = 0
  for (;step<15000;step++) {
    const move = followGuide(p,g,step*100)
    if (!move) break
    advanceWalking(p,move,.1,step/10)
  }
  assert.ok(!g.retry && distance(p,goal)<=range,JSON.stringify([p,goal]))
  return step/10
}

test('Reach each landmark from the nearest outer village and return on foot', t => {
  const trips = []
  for (const room of mainland) {
    const p = {x:room.cx,z:room.cz,hp:1}
    for (let i=0;i<4;i++) {
      const goal = marchGoal(p,'discovery'+i)
      assert.ok(goal,room.land+' '+i)
      assert.equal(goal.range,5)
      assert.ok(Math.abs(goal.x-room.cx)<room.halfWidth-110 && Math.abs(goal.z-room.cz)<room.halfDepth-110)
      const village = marchPlan(room).outposts.map(o=>at(room,o)).sort((a,b)=>distance(a,goal)-distance(b,goal))[0]
      const walker = {...village}
      trips.push(go(walker,goal,goal.range))
      go(walker,village,1.5)
      assert.ok(distance(village,walker)<=1.5)
    }
    const blocked = marchRoutes({...p,combat:1},room,true)
    assert.equal(blocked.match(/data-do="guide:discovery\d" disabled/g)?.length,4)
  }
  t.diagnostic('32 outward walks '+Math.min(...trips)+'–'+Math.max(...trips)+' s')
})

test('A damaged record cannot invent visits, disclose stories or prevent later valid writes', async () => {
  const { discoveryBook, discoveryJournal, discoverNearby } = await import('../src/client/discoveries.js')
  let state = '{'
  const data = {getItem:()=>state,setItem:(_,v)=>{state=v}}
  const book = discoveryBook(data), p = marchGoal({x:marches[0].cx,z:0},'discovery0')
  const toast = []
  const visit = q => discoverNearby(q,(...args)=>toast.push(args),book)
  visit({...p,hp:0})
  visit({...p,hp:1,z:p.z-8.01})
  visit({...p,hp:1,x:marches[1].cx})
  assert.equal(book.found.size,0)
  assert.equal(toast.length,0)
  state = JSON.stringify(['vale1','vale1','bogus',null,7])
  assert.doesNotMatch(discoveryJournal(book),/data-story="vale0"/)
  visit({...p,hp:1})
  visit({...p,hp:1})
  assert.equal(toast.length,1)
  assert.deepEqual(JSON.parse(state).sort(),['vale0','vale1'])
  assert.match(discoveryJournal(book),/data-story="vale0"/)
  assert.equal(discoveryBook(data).found.size,2)
})

test('Every name and story is distinct in English and Czech', async () => {
  const { discoveries } = await import('../src/world/discoveries.js')
  const sites = marches.flatMap(discoveries)
  assert.equal(new Set(sites.map(p=>p.id)).size,32)
  for (const field of ['name','story']) {
    const keys = sites.map(p=>'world.discovery.'+p.id+'.'+field)
    for (const catalog of [english,czech]) {
      const lines = keys.map(key=>catalog.world[key])
      assert.equal(new Set(lines).size,32)
      assert.ok(lines.every(line=>line?.length >= (field==='story'?45:5)))
    }
    for (const key of keys) assert.notEqual(english.world[key],czech.world[key])
  }
})

test('Landmark details appear locally, remain bounded and dispose with the province', t => {
  const {region} = masonryKit(()=>null,()=>new Sprite())
  let peak = 0, maxBytes = 0
  for (const room of marches) {
    const work = stageMasonry(region,make=>marchArt(make,room))
    let pass = work.next()
    while(!pass.done) pass=work.next()
    const {group,dispose,update} = pass.value
    const sights = group.children.filter(g=>g.name.startsWith('waymark-'))
    assert.equal(sights.length,room.island?0:4)
    assert.ok(sights.every(g=>!g.visible))
    let count=0,released=0,bytes=0
    for(const [i,g] of sights.entries()) {
      const p = marchGoal({x:room.cx,z:room.cz},'discovery'+i)
      // Keep the top of the landmark in frame on the southern approach
      // and the story marker on the actual pin, even on sloping terrain.
      assert.ok(Math.abs(g.position.x-(p.x-room.cx))>=5)
      assert.ok(Math.abs(g.position.z-(p.z-room.cz))<=2)
      update(0,p)
      assert.deepEqual(sights.filter(s=>s.visible).map(s=>s.name),[g.name])
      let triangles=0
      assert.ok(g.children.length<=5)
      for (const mesh of g.children) {
        triangles+=mesh.geometry.index.count/3
        bytes+=mesh.geometry.index.array.byteLength
        for (const a of Object.values(mesh.geometry.attributes)) bytes+=a.array.byteLength
        count++
        mesh.geometry.addEventListener('dispose',()=>released++)
      }
      assert.ok(triangles>=80 && triangles<=600)
      peak=Math.max(peak,triangles)
      update(0,{x:room.cx,z:room.cz})
      assert.ok(!g.visible)
    }
    assert.ok(bytes<100*1024)
    maxBytes=Math.max(maxBytes,bytes)
    dispose()
    assert.equal(released,count)
  }
  t.diagnostic('Peak triangles per nearby waymark '+peak+', maximum attribute and index bytes per province '+maxBytes)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, loadWorld, roomSaveView, resumeHero, step } from '../src/core/sim.js'
import { persistArena } from '../src/core/arena.js'
import { marches } from '../src/world/marches.js'
import { localCourt, inArena } from '../src/world/arena.js'
import { canTarget } from '../src/core/open-combat.js'
import { atlas, objective } from '../src/client/expansion.js'
import { duelPanel } from '../src/client/arena-ui.js'

const act = (w,p,action) => step(w,{ [p.id]:{action} },.02)
function visit(w,id,room) {
  const p = join(w,id,'Mage'+id)
  if (room) Object.assign(p,{x:room.cx-680,z:room.cz+60})
  else act(w,p,'duel:enter')
  return p
}
function match(w,a,b) {
  act(w,a,'duel:ask:'+b.id)
  assert.equal(b.duel?.phase,'received')
  act(w,b,'duel:accept:'+b.duel.id)
  assert.equal(a.duel?.phase,'fight')
}
const pos = p => [p.x,p.z]

test('The original Cinder map, objective and practice control work before and during a duel',()=>{
  const w=createWorld(), a=visit(w,'a'), b=visit(w,'b')
  for(const phase of ['idle','sent','fight']) {
    if (phase==='sent') act(w,a,'duel:ask:b')
    if (phase==='fight') act(w,b,'duel:accept:'+b.duel.id)
    const panel=atlas(a,w)
    assert.match(panel,/id="chart"/)
    assert.match(panel,/data-do="arena"/)
    assert.doesNotMatch(panel,/data-do="exit"/)
    assert.equal(objective(w,a)[0],'The Cinder Ring')
  }
})

test('Parallel matches use distinct start positions and keep the same eleven metre separation',()=>{
  for(const room of [undefined,marches[0],marches.at(-1)]) {
    const w=createWorld(), starts = new Set()
    for(let i=0;i<5;i++) {
      const a=visit(w,'a'+i,room), b=visit(w,'b'+i,room)
      match(w,a,b)
      assert.equal(Math.hypot(a.x-b.x,a.z-b.z),11)
      for(const mage of [a,b]) {
        assert.ok(inArena(mage))
        starts.add(pos(mage).join(','))
      }
    }
    assert.equal(starts.size,10)
  }
})

test('An outdoor boundary blocks open attacks from either side and never offers a Vale return',()=>{
  for (const room of marches) {
    const w=createWorld(), a=visit(w,'a',room), b=visit(w,'b',room)
    const site=localCourt(a)
    a.x=site.x+17; b.x=a.x+1
    assert.ok(inArena(a) && !inArena(b))
    assert.ok(!canTarget(w,a,b) && !canTarget(w,b,a))
    act(w,a,'duel:ask:b')
    assert.ok(!a.duel)
    const before=pos(a)
    a.arenaReturn={x:0,z:0,yaw:0}
    act(w,a,'duel:leave')
    assert.deepEqual(pos(a),before)
    const panel=p=>duelPanel(w,p,true,id=>'['+id+']',s=>s)
    assert.doesNotMatch(panel(a),/duel:leave/)
    a.x+=.01
    assert.ok(canTarget(w,a,b))
    assert.match(panel(a),/guide:practice/)
  }
})

test('Crossing mid-fight restores the saved resources immediately and cancels that frame’s shot',()=>{
  const w=createWorld(), a=visit(w,'me',marches[4]), b=visit(w,'b',marches[4])
  a.x+=1; a.hurt=6; a.hp=30
  const origin=pos(a)
  match(w,a,b)
  const saved=loadWorld(JSON.parse(JSON.stringify(roomSaveView(w))),{party:true})
  resumeHero(saved,a.id,JSON.parse(JSON.stringify(persistArena(a))))
  assert.deepEqual(pos(saved.players.me),origin)
  assert.ok(!saved.players.me.duel && saved.players.me.hp===30)
  w.time=a.duel.starts+1
  a.z=localCourt(a).z-16.99
  step(w,{me:{z:-1,cast:0,auto:true}},.02)
  assert.deepEqual(pos(a),origin)
  assert.ok(!a.duel && !b.duel && a.hp===30)
  assert.ok(!w.bolts.some(s=>s.owner===a.id))
})

for (const phase of ['invitation', 'fight']) {
  for (const order of ['first', 'last']) {
    test(`Blink out cancels the ${phase} in the same step when the caster acts ${order}`, () => {
      const w = createWorld()
      for (const id of order === 'first' ? 'ba' : 'ab') visit(w, id, marches[0])
      const { a, b } = w.players
      a.x += 1
      b.hp = 31
      b.hurt = 6
      const origin = [pos(a), pos(b)]
      if (phase === 'fight') {
        match(w, a, b)
        w.time = b.duel.starts + 1
        step(w, { a: { cast: 0, auto: true } }, .02)
        assert.ok(w.bolts.some(s => s.duel === b.duel.id))
      } else {
        act(w, a, 'duel:ask:b')
        assert.equal(b.duel?.phase, 'received')
      }
      b.z = localCourt(b).z + 12
      const events = step(w, { b: { cast: 3, ax: b.x, az: b.z + 8 } }, .02)
      assert.ok(events.some(e => e.type === 'blink' && e.id === b.id && !inArena(e)))
      assert.ok(!a.duel && !b.duel)
      if (phase === 'fight') {
        assert.deepEqual([pos(a), pos(b)], origin)
        assert.equal(b.hp, 31)
        assert.equal(b.cd[3], 0)
        assert.ok(!w.bolts.some(s => s.duel != null))
      } else {
        assert.ok(!inArena(b) && b.cd[3] > 0)
      }
    })
  }
}

test('An aimed bolt cannot follow a mage over the line, but combat resumes outside',()=>{
  const w=createWorld(), a=visit(w,'a',marches[0]), b=visit(w,'b',marches[0])
  a.x+=28; b.x+=17.1
  a.safe=b.safe=0
  const fire={a:{cast:0,auto:true,rival:'b'}}
  step(w,fire,.02)
  assert.ok(w.bolts.some(s=>s.rival===b.id))
  step(w,{b:{x:-1}},.1)
  assert.ok(inArena(b))
  step(w,{},1)
  assert.equal(b.hp,b.maxHp)
  step(w,{b:{x:1}},.1)
  assert.ok(!inArena(b))
  a.cd[0]=0
  step(w,fire,.1)
  step(w,{},.7)
  assert.ok(b.hp<b.maxHp)
})

test('All ten outdoor rings resolve a full spell victory without a mark, loss or spoils',()=>{
  for (const room of marches) {
    const w=createWorld()
    w.publicRealm=true
    const a=visit(w,'a',room), b=visit(w,'b',room), c=visit(w,'c',room)
    const snapshot=p=>[...pos(p),p.hp,p.gold,p.kills,p.xp]
    const before=[a,b,c].map(snapshot)
    match(w,a,b)
    let hits=0
    for(let i=0;i<240 && a.duel;i++){
      const events=step(w,{a:{cast:0,auto:true}},.1)
      for(const e of events) if(e.type==='hit' && e.source===a.id) {
        assert.equal(e.id,b.id)
        hits++
      }
    }
    assert.ok(hits>0 && !a.duel && !b.duel && !a.markUntil,room.name)
    assert.deepEqual([a,b,c].map(snapshot),before)
  }
})

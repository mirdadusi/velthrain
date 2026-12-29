import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { marches } from '../src/world/marches.js'
import { inArena, arenaAt } from '../src/world/arena.js'

const act = (w,p,action) => step(w,{ [p.id]:{action} },0.02)

export const practiceSteps = {
  'a traveller at each western march gate'(ctx) {
    ctx.visits = marches.map(room => {
      const w=createWorld()
      const p=Object.assign(join(w,'me','Lyra'),{x:room.cx-680,z:room.cz})
      assert.ok(!inArena(p))
      return { w,p,room,events:[] }
    })
  },
  'each traveller walks south for sixty metres'({visits}) {
    for (const {w,events} of visits) {
      for (let i=0;i<100;i++) events.push(...step(w,{ me:{z:1} },0.1))
      for (let i=0;i<4;i++) events.push(...step(w,{ me:{z:1} },0.5/5.8))
    }
  },
  'each reaches a distinct practice circle without a travel event'({visits}) {
    const names=new Set()
    for (const {p,room,events} of visits) {
      assert.ok(!events.some(e=>e.type==='travel'))
      assert.ok(Math.abs(p.z-room.cz-60)<0.001 && inArena(p),room.name)
      names.add(arenaAt(p).name)
    }
    assert.equal(names.size,10)
  },
  'two pairs in different outdoor circles'(ctx) {
    const w=ctx.w=createWorld()
    ctx.pairs=[marches[0],marches[9]].map(room=>[-1,1].map((sign,i)=>{
      const id='p'+room.index+i
      return Object.assign(join(w,id,'Mage'+id),{x:room.cx-680+sign*3,z:room.cz+60,hp:31,hurt:9})
    }))
  },
  'both pairs accept a challenge and the first yields'({w,pairs}) {
    for(const [a,b] of pairs){
      act(w,a,'duel:ask:'+b.id)
      assert.equal(b.duel?.mode,'ring')
      act(w,b,'duel:accept:'+b.duel.id)
      assert.equal(a.duel.phase,'fight')
      assert.equal(arenaAt(a),arenaAt(b))
      assert.equal(Math.abs(a.z-b.z),11)
    }
    const p=pairs[0][0]
    act(w,p,'duel:yield:'+p.duel.id)
  },
  'the first pair is restored without a mark and the second match continues'({pairs}) {
    for(const p of pairs[0]) {
      assert.equal(p.hp,31)
      assert.equal(p.duel,undefined)
      assert.ok(!p.markUntil)
      assert.equal(Math.abs(p.x-marches[0].cx+680),3)
    }
    for(const p of pairs[1]) {
      assert.equal(p.duel?.phase,'fight')
      assert.ok(Math.abs(p.x-marches[9].cx+680)<0.001)
    }
  },
}

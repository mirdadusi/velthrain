import assert from 'node:assert/strict'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { marches } from '../src/world/marches.js'
import { marchGoal, marchRoutes } from '../src/client/marches.js'

export const discoverySteps = {
  'a reader in each of the ten marches'(c) {
    c.readers = marches.map(r => ({x:r.cx, z:r.cz, hp:50}))
  },
  'each reader inspects the wilderness guides'(c) {
    c.maps = c.readers.map((p,i) => marchRoutes(p,marches[i],true))
  },
  'each mainland offers four named routes and neither island offers one'({readers,maps}) {
    for (const [i,p] of readers.entries()) {
      const count = marches[i].island ? 0 : 4
      assert.equal(maps[i].match(/guide:discovery/g)?.length ?? 0,count,marches[i].land)
      for (let j=0;j<count;j++) assert.ok(maps[i].includes(marchGoal(p,'discovery'+j).name))
      assert.equal(marchGoal(p,'discovery'+count),undefined)
    }
  },
  async 'a living mage outside the ruined watchtower'(c) {
    const { discoveryBook } = await import('../src/client/discoveries.js')
    c.w = createWorld()
    c.p = Object.assign(join(c.w,'me','Moss'),{x:marches[0].cx-3125,z:-2150})
    c.data = new Map()
    c.open = () => discoveryBook({getItem:key=>c.data.get(key),setItem:(key,v)=>c.data.set(key,v)})
    c.book = c.open()
    assert.equal(c.book.visit(c.p),undefined)
  },
  'the mage approaches within eight metres and returns after a reload'(c) {
    c.p.z += 2
    c.before = saveWorld(c.w)
    c.site = c.book.visit(c.p)
    c.book = c.open()
    assert.equal(c.book.visit(c.p),undefined)
  },
  'the local journal remembers the story once without changing the saved mage'({w,before,site,book,data}) {
    assert.equal(site.id,'vale0')
    assert.deepEqual([...book.found],['vale0'])
    assert.equal(data.size,1)
    assert.deepEqual(saveWorld(w),before)
  },
  async 'an empty exploration journal on a device with storage blocked'(c) {
    const { discoveryBook } = await import('../src/client/discoveries.js')
    const blocked = () => { throw Error('unavailable') }
    c.book = discoveryBook({getItem:blocked,setItem:blocked})
  },
  'the explorer visits one place per province and then all thirty-two'(c) {
    c.badges = []
    for (let j=0;j<4;j++) for (const room of marches.filter(r=>!r.island)) {
      const p = {x:room.cx,z:room.cz,hp:1}
      const site = marchGoal(p,'discovery'+j)
      c.book.visit({...p,...site})
      c.badges.push(c.book.honours())
    }
  },
  'the three achievements unlock in order and last for this session'({book,badges}) {
    assert.equal(book.found.size,32)
    assert.equal(book.temporary,true)
    assert.deepEqual(badges,Array.from({length:32},(_,i)=>[true,i>=7,i===31]))
  },
}

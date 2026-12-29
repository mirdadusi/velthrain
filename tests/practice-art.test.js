import test from 'node:test'
import assert from 'node:assert/strict'
import { Sprite } from 'three'
import { marches, marchHeight } from '../src/world/marches.js'
import { practiceSite } from '../src/world/practice-sites.js'
import { marchArt } from '../src/render/world/marches.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'

test('On every road the practice boundary and both starting marks remain visible without scenery in the fighting space', () => {
  const { region } = masonryKit(() => null, () => new Sprite())
  for (const room of marches) {
    const site = practiceSite(room)
    const hero = { x: room.cx + site.x, z: room.cz + site.z }
    const work = stageMasonry(region, make => marchArt(make, room, null, null, hero))
    let pass = work.next()
    while (!pass.done) pass = work.next()
    const {group, update, dispose} = pass.value
    try {
      const compass = new Set(), marks = new Set()
      let points = 0
      for (const mesh of group.children) {
        if (!mesh.isMesh || mesh.name.startsWith('march-')) continue
        const { position: p, normal } = mesh.geometry.attributes
        for (let i=0; i<p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
          const u = x-site.x, v = z-site.z, d = Math.hypot(u,v)
          if (d > site.radius+2) continue
          assert.ok(['metal','dark','glow'].includes(mesh.name), site.name+' uses an existing inlay batch')
          const clearance = y - marchHeight(room,x,z)
          assert.ok(clearance > 0.01 && clearance < 0.10, site.name+' inlays should lie just above the paving')
          assert.ok(normal.getY(i) > .99, site.name+' needs upward faces')
          points++
          if (Math.abs(d-site.radius) < .3)
            compass.add(Math.round(Math.atan2(u,v)*16/Math.PI) & 31)
          if (Math.hypot(u,Math.abs(v)-5.5) < 1.6) marks.add(Math.sign(v))
        }
      }
      assert.equal(compass.size,32,site.name+' needs a continuous practice perimeter')
      assert.deepEqual(marks,new Set([-1,1]),site.name+' needs a mark for each participant')
      assert.ok(points <= 2400,site.name+' exceeds 800 inlay triangles')
      // A returning traveller must get the same clearing when tiles are reused.
      for (const p of [{x:room.cx,z:room.cz}, hero]) update(0,p,{position:{...p,y:3},far:235})
      for (const name of ['march-grass','march-trunks','march-rocks']) {
        const mesh = group.getObjectByName(name)
        const m = mesh.instanceMatrix.array
        for (let i=0; i<mesh.count*16; i+=16) {
          if (!m[i+15]) continue // unused grass slot
          assert.ok(Math.hypot(m[i+12]-site.x,m[i+14]-site.z) > site.radius, site.name+' contains '+name)
        }
      }
    } finally { dispose() }
  }
})

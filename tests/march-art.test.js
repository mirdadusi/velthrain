import test from 'node:test'
import assert from 'node:assert/strict'
import { Sprite, Texture, Vector3 } from 'three'
import { frontiers, marches, marchFeatures, marchPlan, marchHeight, monumentX } from '../src/world/marches.js'
import { marchArt } from '../src/render/world/marches.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'

function checkApproaches(group, plan) {
  const batches = group.children.filter(m => m.isMesh && !m.name.startsWith('march-'))
  assert.ok(batches.length <= 9)
  assert.ok(batches.reduce((n, m) => n + m.geometry.index.count / 3, 0) <= (plan.outposts.length ? 85000 : 36000))
  const glass = batches.find(m => m.name === 'glow').geometry.attributes.position
  const cloth = batches.find(m => m.name === 'cloth').geometry.attributes.position
  for (const village of plan.villages) for (const sign of [-1, 1]) {
    const lots = plan.buildings.filter(l => l.x === village.x + sign * 34 && Math.abs(l.z-village.z) < 64)
    assert.equal(lots.length, 2)
    for (const lot of lots) {
      // Only count vertices proud of the outward wall, away from the
      // existing street windows at its corners and flags above the roof.
      const side = lot.x + sign * lot.width / 2
      function visible(p, half) {
        for (let k = 0; k < p.count; k++) {
          const dx = (p.getX(k) - side) * sign
          const dz = p.getZ(k) - lot.z
          if (dx > 0.15 && dx < 0.55 && Math.abs(dz) < lot.depth / 2 - 0.6 &&
              (half ? half * dz > 1 : Math.abs(dz) < 1) && p.getY(k) < 10) return true
        }
        return false
      }
      assert.ok(visible(glass, -1) && visible(glass, 1), village.name + ' needs paired lancets')
      assert.ok(visible(cloth, 0), village.name + ' needs a roadside banner')
    }
  }
}

test('All ten marches share a continuous terrain surface with the simulation and retain no retired buffers', () => {
  const tile = new Texture()
  tile.addEventListener('dispose', () => assert.fail('keep shared tiles'))
  const surface = () => tile
  const { region } = masonryKit(surface, () => new Sprite())
  assert.equal(marches.length, 10)
  const palettes = new Set()
  const crossings = new Map()
  for (const room of marches) {
    const work = stageMasonry(region, make => marchArt(make, room, surface))
    let pass = work.next(), slices = 0
    while (!pass.done) {
      slices++
      pass = work.next()
    }
    assert.ok(slices > 50)
    const { group, dispose, lamps, update } = pass.value
    const plan = marchPlan(room)
    assert.equal(group.position.x, room.cx)
    assert.equal(group.position.z, room.cz)
    const {halfWidth, halfDepth} = room
    assert.ok(lamps.length <= 16 + plan.outposts.length * 2)
    checkApproaches(group, plan)
    const terrain = group.children.filter(m => m.name === 'march-ground')
    assert.ok(terrain.length > 1 && terrain.length <= 36)
    palettes.add(terrain[0].material.color.getHex())
    const geometry = new Set()
    let triangles = 0, released = 0
    const stone = group.children.find(mesh => mesh.name === 'stone').geometry.attributes.position
    for (const edge of frontiers(room)) {
      // The former ring of peaks must not cross a road or mask a departure.
      for (let k=0; k<stone.count; k++) {
        const x = stone.getX(k), z = stone.getZ(k)
        if (Math.abs(edge.dx*z + edge.dz*x) > 160) continue
        if (x*edge.dx < halfWidth && z*edge.dz < halfDepth) continue
        // Low offshore rocks flank the clear central berth.
        const limit = Math.abs(z) > 10 ? 1.5 : 0.11
        assert.ok(edge.sea && stone.getY(k) <= limit,
          edge.name + ' has a barrier')
      }
      if (edge.sea) {
        const facing = child => Math.sign(child.position.x) === edge.dx
        const ship = group.children.find(m => m.name === 'march-cutter' && facing(m))
        const sea = group.children.find(m => m.name === 'march-sea' && facing(m))
        assert.ok(ship && sea && ship.children.length && Math.abs(ship.position.x) > halfWidth)
        const hero = { x: room.cx + edge.x, z: room.cz }
        const camera = { position: { ...hero, y: 3 }, far: 235 }
        update(0, hero, camera)
        const y = ship.position.y
        update(2, hero, camera)
        assert.notEqual(ship.position.y, y)
        const grass = group.getObjectByName('march-grass').instanceMatrix.array
        for (let k=0; k<grass.length; k+=16)
          assert.ok(grass[k+12]*edge.dx < halfWidth-19 || Math.abs(grass[k+14]) > 2.55, edge.name + ' grass on deck')
        for (const mesh of ship.children) {
          if (!mesh.isMesh) continue
          geometry.add(mesh.geometry)
          mesh.geometry.addEventListener('dispose', () => released++)
        }
        continue
      }
      const samples = new Map()
      const extent = edge.dx ? halfDepth : halfWidth
      for (let d=-extent; d<=extent+400; d+=400) {
        const u = Math.min(d,extent)
        const hero = { x: room.cx + edge.x + (edge.dx ? 0 : u), z: room.cz + edge.z + (edge.dx ? u : 0) }
        update(0, hero, { position:{...hero, y:3}, far:235 })
        for (const mesh of terrain) if (mesh.visible) {
          const { position: p, normal: n, climate } = mesh.geometry.attributes
          for (let k=0; k<p.count; k++) {
            const x = p.getX(k), z = p.getZ(k)
            if (edge.dx ? x !== edge.x : z !== edge.z) continue
            const u = edge.dx ? z : x
            samples.set(u, [p.getY(k), n.getX(k), n.getY(k), n.getZ(k),
              climate.getX(k), climate.getY(k), climate.getZ(k), climate.getW(k)])
          }
        }
      }
      assert.equal(samples.size, extent*2/5+1, edge.name)
      if (crossings.has(edge.id)) assert.deepEqual(samples, crossings.get(edge.id), edge.name)
      else crossings.set(edge.id, samples)
    }
    for (const mesh of group.children) {
      if (!mesh.isMesh) continue
      const g = mesh.geometry
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      if (geometry.has(g)) continue
      geometry.add(g)
      g.addEventListener('dispose', () => released++)
      // The default camera and the hero both need clear space at arrival.
      // Test actual staged vertices, including trim and the overhead beam.
      if (mesh.name === 'stone' || mesh.name === 'metal') {
        const pos = g.attributes.position
        for (let k=0; k<pos.count; k++) {
          if (pos.getY(k) < 1.5) continue
          assert.ok(Math.hypot(Math.abs(pos.getX(k))-680, pos.getZ(k)) > 18,
            room.name + ' gate obstructs the camera')
        }
      }
      if (mesh.name !== 'march-ground' || !mesh.visible) continue
      assert.equal(mesh.material, terrain[0].material)
      assert.ok(g.boundingSphere.radius < 150)
      assert.ok(!mesh.castShadow && mesh.receiveShadow)
      triangles += g.index.count / 3
      const p = g.attributes.position
      for (let k = 0; k < g.index.count; k += 93) {
        const a = g.index.getX(k), b = g.index.getX(k+1), c = g.index.getX(k+2)
        const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3
        const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3
        const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3
        assert.ok(Math.abs(y - marchHeight(room, x, z)) < 0.0001)
      }
    }
    assert.ok(triangles > 0 && triangles <= 65000)
    for (const v of [...plan.villages, ...plan.outposts])
      assert.ok(lamps.some(l => Math.hypot(l.x - room.cx - v.x - (v.stallX ?? 0), l.z - room.cz - v.z + 7) < 4))
    for (const gate of plan.gates)
      assert.ok(lamps.some(l => Math.hypot(l.x - room.cx - monumentX(gate.x), l.z - room.cz - gate.z) < 16))
    dispose()
    dispose()
    assert.equal(released, geometry.size)
  }
  assert.equal(palettes.size, 10)
})

test('Interrupting a march preparation releases private terrain geometry', () => {
  const room = marches[0]
  const { region } = masonryKit(() => null, () => new Sprite())
  let owned = 0, retired = 0
  const work = stageMasonry(region, make => {
    const b = make(room.cx, room.cz, true)
    const own = b.own
    b.own = asset => {
      if (asset.isBufferGeometry) {
        owned++
        asset.addEventListener('dispose', () => retired++)
      }
      return own(asset)
    }
    return marchArt(() => b, room)
  })
  while (owned < 4) assert.ok(!work.next().done)
  work.return()
  assert.equal(owned, retired)
})


test('Long mainland travel recycles a bounded 5 m grid and tiny road masks, even after a distant teleport', () => {
  const room = marches[0]
  assert.equal(room.halfWidth, 3250)
  assert.equal(room.halfDepth, 2280)
  const { region } = masonryKit(() => null, () => new Sprite())
  const masks = []
  const work = stageMasonry(region, make => marchArt((...args) => {
    const b = make(...args), own = b.own
    b.own = asset => {
      if (asset.isTexture) masks.push(asset)
      return own(asset)
    }
    return b
  }, room))
  let step = work.next()
  while (!step.done) step = work.next()
  const { group, update, dispose } = step.value
  const tiles = group.children.filter(m => m.name === 'march-ground')
  assert.ok(tiles.length <= 36)
  const local = marchFeatures(room,10,10,300)
  assert.equal(group.getObjectByName('march-rocks').count,local.rocks.length*2)
  assert.equal(group.getObjectByName('march-trunks').count,local.trees.filter(t=>t.x*t.x+t.z*t.z<=263**2).length)
  const original = new Set(tiles.map(m => m.geometry))
  const buffers = new Set(tiles.map(m => m.geometry.attributes.position.array))
  const check = (dx,dz) => {
    const hero = { x:room.cx+dx,z:room.cz+dz }
    update(0,hero,{ position:{ ...hero,y:3 }, far:235 })
    assert.deepEqual(group.children.filter(m => m.name === 'march-ground'),tiles)
    const cells = new Set()
    for (const tile of tiles) {
      const g = tile.geometry
      assert.ok(original.has(g) && buffers.has(g.attributes.position.array))
      if (!tile.visible) continue
      const p = g.attributes.position
      for(let k=0; k<p.count; k++) {
        const x=p.getX(k), z=p.getZ(k)
        assert.ok(Math.abs(x)<=room.halfWidth && Math.abs(z)<=room.halfDepth)
        if(k%41===0) assert.ok(Math.abs(p.getY(k)-marchHeight(room,x,z))<1e-4)
        if(Math.abs(x-dx)<=230 && Math.abs(z-dz)<=230) cells.add(x*10000+z)
      }
    }
    for (let x=dx-230;x<=dx+230;x+=5) for(let z=dz-230;z<=dz+230;z+=5) {
      if(Math.abs(x)<=room.halfWidth && Math.abs(z)<=room.halfDepth)
        assert.ok(cells.has(x*10000+z), 'missing visible ground at '+x+','+z)
    }
  }
  const bed = masks.find(m=>m.isDataArrayTexture)
  assert.ok(bed && bed.image.depth===tiles.length)
  for (let x=0;x<600;x++) {
    bed.clearLayerUpdates()
    const hero = { x:room.cx+x, z:room.cz }
    update(0,hero,{ position:{ ...hero,y:3 }, far:235 })
    assert.ok(bed.layerUpdates.size<=1,'steady travel repainted more than one layer')
  }
  check(-3200,-2200)
  check(3200,2200)
  check(0,0)
  const {trees,rocks,outposts,hunts} = marchPlan(room)
  assert.ok(outposts.length && hunts.length)
  for(const [list,name] of [[trees,'march-trunks'],[rocks,'march-rocks']]){
    const target=list.find(p=>Math.abs(p.x)>1500 && Math.abs(p.z)>500)
    check(Math.round(target.x/5)*5, Math.round(target.z/5)*5)
    const instances=group.getObjectByName(name)
    assert.ok(instances.count > 0 && instances.instanceMatrix.count <= 512)
    const p = new Vector3()
    assert.ok(Array.from({length:instances.count},(_,i)=> {
      p.fromArray(instances.instanceMatrix.array,16*i+12)
      return Math.hypot(p.x-target.x,p.z-target.z)<.01
    }).some(Boolean))
  }
  for (const point of [outposts[0], hunts.at(-1), ...frontiers(room)]) {
    const x = Math.round(point.x/5)*5, z = Math.round(point.z/5)*5
    check(x,z)
    const {width:w, height:h, data} = bed.image
    const samples = []
    for (const tile of tiles) if (tile.visible) {
      const {position, road} = tile.geometry.attributes
      for (let i=0;i<position.count;i++) {
        if (position.getX(i)!==x || position.getZ(i)!==z) continue
        samples.push(data[(road.getZ(i)*h+road.getY(i))*w+road.getX(i)])
      }
    }
    assert.ok(samples.length && samples.every(value=>value>100),point.name+' missing road')
  }
  assert.ok(masks.length && masks.reduce((n,t)=>n+t.image.data.byteLength,0)<=600000)
  let retired=0
  for(const m of masks)m.addEventListener('dispose',()=>retired++)
  dispose()
  assert.equal(retired,masks.length)
})

test('A streamed boulder between the camera and hero keeps a readable footing at contact', () => {
  const room = marches[0]
  const { region } = masonryKit(() => null, () => new Sprite())
  const work = stageMasonry(region, make => marchArt(make, room))
  let step = work.next()
  while (!step.done) step = work.next()
  const {group,update,dispose} = step.value
  const {x,z,r} = marchPlan(room).rocks.find(p=>p.r>2 && Math.abs(p.x)>1000)
  const hero = {x:x+room.cx, z:z+room.cz+r+.31}
  const camera = {position:{x:hero.x,y:marchHeight(room,x,z)+1.2,z:hero.z-r-3},far:235}
  update(0,hero,camera)
  const stone = group.getObjectByName('march-rocks')
  const cover = stone.geometry.attributes.instanceCover
  assert.ok(cover)
  assert.ok(stone.children[0].visible && stone.children[0].count>0)
  camera.position.z = hero.z+6
  update(1,hero,camera)
  assert.ok(!stone.children[0].visible)
  dispose()
})

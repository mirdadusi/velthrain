import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, PerspectiveCamera, Scene, Sprite } from 'three'
import { necropolis, walkableCrypt, cryptPath } from '../src/world/necropolis.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { cryptArt } from '../src/render/world/necropolis.js'
import { depthFloors } from '../src/world/plan.js'
import { districts } from '../src/world/boroughs.js'
import { clearShot, walkable, height } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { createArchitecture } from '../src/render/world/architecture.js'
import { wardPoints } from '../src/client/boroughs.js'
import { finishNow } from '../src/render/slices.js'

const entrance = { x: 0, z: 110 }
const crypts = districts.filter(room => room.crypt)
const indices = crypts.map(room => room.index)

test('Every crypt has distinct, connected galleries and room for four packs clear of the entrance', () => {
  const layouts = new Set()
  const original = depthFloors.reduce((sum, [, , width, depth]) => sum + width * depth, 0)
  for (const index of indices) {
    const plan = necropolis(index)
    assert.equal(necropolis(index), plan)
    assert.equal(plan.entryZ, entrance.z)
    assert.equal(plan.camps.length, 4)
    assert.equal(plan.camps[0].x, 0)
    assert.ok(walkableCrypt(plan, 0, entrance.z))
    layouts.add(JSON.stringify(plan.rects))
    const tiles = new Set()
    for (const { x, z, halfX, halfZ } of plan.rects) {
      assert.ok(Math.abs(x) + halfX <= 119 && Math.abs(z) + halfZ <= 119)
      for (let u = x - halfX + 1; u < x + halfX; u += 2)
        for (let v = z - halfZ + 1; v < z + halfZ; v += 2) {
          const key = u * 1000 + v
          assert.ok(!tiles.has(key), 'floor strips must not overlap')
          assert.ok(walkableCrypt(plan, u, v))
          tiles.add(key)
        }
    }
    assert.ok(tiles.size * 4 > 6 * original)
    for (const p of plan.camps) {
      assert.ok(Math.hypot(p.x, p.z - entrance.z) >= 32)
      for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++)
        assert.ok(walkableCrypt(plan, p.x + u, p.z + v))
    }
    // Both flanks still reach the rear if the entire central nave is blocked.
    for (const sign of [0, -1, 1]) {
      const visited = new Set([1000 + 109])
      for (const key of visited) {
        for (const step of [-2, 2, -2000, 2000]) {
          const next = key + step
          if (!tiles.has(next)) continue
          const x = Math.round(next / 1000), z = next - x * 1000
          if (sign && Math.abs(z) < 30 && sign * x < 36) continue
          visited.add(next)
        }
      }
      if (!sign) assert.equal(visited.size, tiles.size, 'no unreachable chambers')
      assert.ok(visited.has(1000 + plan.camps[3].z + 1), 'flank ' + sign + ' in ' + index)
    }
  }
  assert.equal(layouts.size, indices.length)
})

test('The guide can cross every hall and return to the gate without walking through masonry', () => {
  for (const index of indices) {
    const plan = necropolis(index)
    let a = entrance
    for (const goal of [...plan.camps, entrance]) {
      const steps = cryptPath(plan, a, goal)
      assert.ok(steps?.length)
      assert.deepEqual(steps.at(-1), goal)
      for (const b of steps) {
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 8)
        for (let j = 1; j <= n; j++)
          assert.ok(walkableCrypt(plan, a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n))
        a = b
      }
    }
    for (const { x, z } of plan.walls) assert.ok(!walkableCrypt(plan, x, z))
    assert.equal(cryptPath(plan, a, plan.walls[0]), null)
    assert.equal(cryptPath(plan, a, { x: 0, z: 122 }), null)
  }
})

test('In every district bolts stop on walls and stone coffins, but pass through the south arch', () => {
  assert.equal(crypts.length, 20)
  for (const { index, cx, entryZ } of crypts) {
    const plan = necropolis(index)
    const start = { x: cx, z: entryZ }, end = { x: cx, z: plan.camps.at(-1).z }
    assert.ok(clearShot(start, { x: cx, z: plan.camps[0].z }))
    const path = pathTo(start, end)
    assert.ok(path?.length)
    assert.deepEqual(path.at(-1), end)
    let a = start
    for (const b of path) {
      assert.ok(walkable(b.x, b.z))
      assert.equal(height(b.x, b.z), 0.1)
      assert.ok(clearShot(a, b))
      a = b
    }
    for (const { x, z, halfX } of plan.walls)
      assert.ok(!clearShot({ x: cx + x - halfX - 1, z }, { x: cx + x + halfX + 1, z }))
  }
})

test('Crypt art yields during preparation, packs finite static batches and retires only owned geometry', () => {
  const { region } = masonryKit(() => null, () => new Sprite())
  const { cx, index, tint } = crypts[14]
  const work = stageMasonry(region, (make) => cryptArt(make(cx, 0, true), index, tint))
  let step = work.next(), count = 0
  while (!step.done) {
    count++
    step = work.next()
  }
  assert.ok(count > 20)
  const { group, lamps, dispose } = step.value
  const meshes = group.children.filter(p => p.isMesh)
  assert.ok(meshes.length >= 4 && meshes.length <= 6)
  assert.ok(lamps.length <= 10)
  assert.ok(meshes.reduce((sum, m) => sum + m.geometry.index.count / 3, 0) <= 60000)
  let released = 0
  for (const mesh of meshes) {
    assert.ok(mesh.geometry.boundingSphere.radius > 0)
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    mesh.geometry.addEventListener('dispose', () => released++)
    mesh.material.addEventListener('dispose', () => assert.fail('keep shared kit materials'))
  }
  dispose()
  assert.equal(released, meshes.length)
})

test('From each ward to its crypt only the current hall is mounted and the previous hall stays warm', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(39, 1.6, 0.25, 92)
  const update = createArchitecture(scene, () => null, () => new Sprite(), () => new Mesh(),
    camera, undefined, { quality: 0.75, mobile: true })
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  const retired = new Set()
  for (const [i, room] of districts.entries()) {
    finishNow(update.prime(room.cx, room.entryZ))
    for (const point of wardPoints(room)) {
      const { x, z } = point
      camera.position.set(x + 1.5, 14, z + 7)
      camera.lookAt(x, 1.18, z)
      camera.updateMatrixWorld()
      update(x, z, 0, world, point)
      const halls = scene.children.filter(g => g.children.some(o => o.geometry?.attributes.plot))
      assert.equal(halls.length, 1)
      assert.equal(halls[0].position.x, room.cx)
      if (point.action === 'exit') {
        const stone = halls[0].children.find(mesh => mesh.name === 'stone')
        stone.geometry.addEventListener('dispose', () => retired.add(i))
      }
    }
    assert.equal(retired.size, Math.max(0, i - 1))
    if (i >= 2) assert.ok(retired.has(i - 2))
  }
})

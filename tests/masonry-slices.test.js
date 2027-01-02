import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArchitecture } from '../src/render/world/architecture.js'
import { finishNow } from '../src/render/slices.js'
import { CASTLES, DUNGEONS } from '../src/world/places.js'
import { BUILDINGS } from '../src/world/houses.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { masonryKit } from '../src/render/world/masonry.js'

test('plain Crypt blocks skip rotation work even after an angled block in the same material', t => {
  const b = masonryKit(() => null, () => new T.Sprite()).region(0, 0, true)
  t.after(() => b.dispose())
  b.box('stone', 0xababab, 1, 2, 3, 2, 3, 4, .45)
  b.box('stone', 0xababab, -2, 5, 6, 2, 4, 8)
  const spy = t.mock.method(T.Matrix4.prototype, 'makeRotationFromQuaternion')
  const g = b.finish().group.getObjectByName('stone').geometry
  const rotations = spy.mock.callCount()
  spy.mock.restore()
  const cube = new T.BoxGeometry(2, 4, 8).translate(-2, 5, 6)
  assert.deepEqual(g.attributes.position.array.slice(72), cube.attributes.position.array)
  assert.deepEqual(g.attributes.normal.array.slice(72), Int16Array.from(cube.attributes.normal.array, n => n * 32767))
  assert.equal(rotations, 1)
})

function fixture(onReady) {
  return createArchitecture(
    new T.Scene(), () => null, () => new T.Sprite(), () => new T.Mesh(),
    new T.PerspectiveCamera(), onReady, { quality: 1 },
  )
}

test('Cold palace, crypt and Abyss plans yield before queuing all the masonry', (t) => {
  let clock = 0
  t.mock.method(performance, 'now', () => (clock += 2))
  for (const hall of [CASTLES[0], DUNGEONS[0], floors[0], BUILDINGS[0]]) {
    let calls = 0
    const step = createArchitecture(
      new T.Scene(), () => null,
      () => {
        calls++
        return new T.Sprite()
      },
      () => new T.Mesh(), new T.PerspectiveCamera(),
    )
    const job = step.prime(hall.cx, 0)
    let slicesWithLights = 0
    while (true) {
      const before = calls
      if (job.next().done) break
      if (before !== calls) slicesWithLights++
    }
    assert.ok(slicesWithLights >= 4, hall.name + ' placed all lights in ' + slicesWithLights + ' slices')
  }
})

test('The largest static batches yield during bounds calculation and keep exact Three.js spheres', (t) => {
  let clock = 0
  t.mock.method(performance, 'now', () => (clock += 2))
  const lamps = []
  const step = createArchitecture(
    new T.Scene(), () => null, () => {
      const lamp = new T.Sprite()
      lamps.push(lamp)
      return lamp
    }, () => new T.Mesh(), new T.PerspectiveCamera(),
  )
  const job = step.prime(DUNGEONS[0].cx, 0)
  let pending = 0
  while (!job.next().done) {
    const stone = lamps[0]?.parent.getObjectByName('stone')?.geometry
    if (!stone?.attributes.plot) continue
    if (stone.boundingSphere) break
    pending++
  }
  finishNow(job)
  const stone = lamps[0].parent.getObjectByName('stone').geometry
  assert.ok(stone.attributes.position.count > 100000)
  assert.ok(pending > 1)
  const staged = stone.boundingSphere.clone()
  stone.computeBoundingSphere()
  assert.deepEqual(staged, stone.boundingSphere)
})

test('Crossing mid-build preserves packed vertices, full-detail indices and the original triangle counts', (t) => {
  let clock = 0
  t.mock.method(performance, 'now', () => (clock += 2))
  for (const [hall, triangles] of [[CASTLES[0], 75514], [DUNGEONS[0], 119780], [floors[3], 82660]]) {
    let ready
    const staged = fixture((group) => { ready = group })
    finishNow(staged.prime(hall.cx, 0))
    const scene = new T.Scene()
    const direct = createArchitecture(
      scene, () => null, () => new T.Sprite(), () => new T.Mesh(),
      new T.PerspectiveCamera(), () => assert.fail('Late warmup'), { quality: 1 },
    )
    const job = direct.prime(hall.cx, 0)
    assert.equal(job.next().done, false)
    direct(hall.cx, 0, 0, { time: 0, abyss: [], enemies: [], dungeons: [] }, { x: hall.cx, z: 0 })
    assert.equal(job.next().done, true)
    const attached = scene.children.find((g) => g.position.x === hall.cx)
    assert.equal(attached.children.length, ready.children.length)
    let indices = 0
    for (const mesh of ready.children.filter((m) => m.geometry?.attributes.plot)) {
      const expected = mesh.geometry
      const actual = attached.getObjectByName(mesh.name).geometry
      assert.deepEqual(actual.index.array, expected.index.array)
      for (const [name, attr] of Object.entries(expected.attributes))
        assert.deepEqual(actual.attributes[name].array, attr.array)
      const bounds = actual.boundingSphere.clone()
      actual.computeBoundingSphere()
      assert.deepEqual(bounds, actual.boundingSphere)
      indices += actual.index.count
    }
    assert.equal(indices / 3, triangles)
  }
})

test('static bounds yield on both passes and match Three for odd, flat and empty batches', async () => {
  const { stageBounds } = await import('../src/render/packed-bounds.js')
  for (const n of [0, 1, 4096, 4097, 8193]) {
    const xyz = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) xyz.set([Math.sin(i), -3, i / 7], i * 3)
    const native = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(xyz, 3))
    native.computeBoundingSphere()
    const work = stageBounds(xyz, 4096)
    for (let i = 0; i < 2 * Math.ceil(n / 4096); i++) assert.equal(work.next().done, false)
    const result = work.next()
    assert.equal(result.done, true)
    assert.deepEqual(result.value, native.boundingSphere)
  }
})

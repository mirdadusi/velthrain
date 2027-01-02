import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { finishNow } from '../src/render/slices.js'
import { buildingFrustum, stageVisibility } from '../src/render/world/visibility.js'

function street(owned = false) {
  const offset = new T.Vector3(500, 0, 0)
  const camera = new T.PerspectiveCamera(54, 1.6, 0.1, 60)
  camera.position.copy(offset)
  const shadow = new T.OrthographicCamera(-2, 2, 2, -2, .5, 40)
  shadow.position.set(500, 0, 18)
  shadow.updateMatrixWorld()
  const light = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(shadow.projectionMatrix, shadow.matrixWorldInverse))
  const settings = { mobile: false, quality: 2 }
  const sample = buildingFrustum(camera, settings)
  const g = new T.BufferGeometry()
  const points = [], indices = [], low = []
  for (const [x, z] of [[80, -12], [0, -12], [0, 12], [0, -9]]) {
    const v = points.length / 3
    points.push(x - 1, 0, z, x, 1, z, x + 1, 0, z)
    for (let t = 0; t < 192; t++) {
      indices.push(v, v + 1, v + 2)
      if (t % 2 === 0) low.push(v, v + 1, v + 2)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('plot', new T.Uint8BufferAttribute(new Uint8Array(points.length / 3), 1))
  g.setIndex(indices)
  const mesh = new T.Mesh(g)
  mesh.castShadow = true
  if (owned === 'hooks') mesh.onBeforeShadow = () => { mesh.userData.called = true }
  const cull = finishNow(stageVisibility(g, offset, Uint16Array.from(low), owned && mesh))
  const gpu = g.index.array.slice()
  function turn(z, frustum, compact = false) {
    camera.lookAt(500, 0, z)
    camera.updateMatrixWorld()
    cull(sample(frustum), compact)
  }
  function draw(rows, compact = false) {
    const { start, count } = g.drawRange
    const n = (compact ? 96 : 192) * 3
    const src = compact ? low : indices
    for (const { start, count } of g.index.updateRanges)
      gpu.set(g.index.array.subarray(start, start + count), start)
    g.index.clearUpdateRanges()
    assert.equal(count, rows.length * n)
    assert.deepEqual(Array.from(gpu.slice(start, start + count)), rows.flatMap(i => src.slice(i * n, (i + 1) * n)))
  }
  return { g, settings, light, turn, draw, mesh, cull }
}

test('Full building indices follow the camera and offscreen moon casters on the same frame', () => {
  const { g, settings, light, turn, draw } = street()
  turn(-1, light)
  draw([1, 2, 3])
  const version = g.index.version
  turn(-1, light)
  assert.equal(g.index.version, version)
  turn(-1, null)
  draw([0, 1, 2, 3])
  settings.shadow = 0
  turn(-1, null)
  draw([1, 2, 3]) // Keep the gap to avoid rewriting the full buffer.
  turn(1, null)
  draw([2])
})

test('Unsubmitted frames and quality changes preserve pending building uploads and restore both topologies', () => {
  const { settings, light, turn, draw } = street()
  turn(-1, light)
  settings.quality = .75
  settings.mobile = true
  turn(1, null, true)
  turn(-1, null, true)
  draw([1, 3], true)
  settings.shadow = 1024
  turn(-1, light, true)
  draw([1, 2, 3], true)
  turn(1, null, true)
  draw([0, 1, 2, 3], true)
  turn(1, light)
  draw([1, 2, 3])
  turn(-1, null)
  draw([0, 1, 2, 3])
})

test('The full shadow pass restores all casters, then returns the eye window to the blended facade', () => {
  const { g, settings, light, turn, draw, mesh } = street(true)
  turn(1, light)
  draw([2])
  mesh.onBeforeShadow()
  draw([0, 1, 2, 3])
  mesh.onAfterShadow()
  draw([2])
  assert.equal(g.index.version, 0)
  settings.shadow = 1024
  turn(1, light, true)
  mesh.onBeforeShadow()
  draw([1, 2, 3], true)
  mesh.onAfterShadow()
  draw([1, 2, 3], true)
})

test('a stationary camera reuses its selection until the projection, topology or shadow view changes', () => {
  const { cull, settings, draw, light } = street()
  const camera = new T.PerspectiveCamera(54, 1.6, .1, 60)
  camera.position.x = 500
  camera.updateMatrixWorld()
  const view = buildingFrustum(camera, settings)
  settings.shadow = 0
  const lens = view()
  const testBox = lens.intersectsBox.bind(lens)
  let tests = 0
  lens.intersectsBox = box => { tests++; return testBox(box) }
  cull(lens, true)
  draw([1, 3], true)
  tests = 0
  cull(view(), true)
  assert.equal(tests, 0)
  cull(view(), false)
  draw([1, 2, 3])
  camera.far = 10
  camera.updateProjectionMatrix()
  cull(view(), false)
  draw([3])
  settings.shadow = 1024
  cull(view(light), true)
  draw([1, 2, 3], true)
  cull(view({ intersectsBox: () => false }), true)
  draw([3], true)
})

test('An empty compact union never reopens a previous full topology for the shadow pass', () => {
  const { mesh, cull, draw } = street(true)
  cull({ intersectsBox: () => false }, true)
  mesh.onBeforeShadow()
  draw([], true)
  mesh.onAfterShadow()
  cull({ intersectsBox: () => true }, true)
  draw([0, 1, 2, 3], true)
})

test('An empty eye still permits a complete shadow pass, and custom hooks stay untouched', () => {
  const { mesh, cull, draw } = street(true)
  cull({ intersectsBox: () => false }, false)
  draw([])
  mesh.onBeforeShadow()
  draw([0, 1, 2, 3])
  mesh.onAfterShadow()
  draw([])
  const custom = street('hooks')
  custom.turn(1, custom.light)
  custom.mesh.onBeforeShadow()
  custom.draw([1, 2, 3])
  assert.equal(custom.mesh.userData.called, true)
})

test('rapid cuts and hidden frames leave the same GPU indices as a fresh visibility selection', () => {
  const { g, cull, mesh, draw } = street(true)
  let seed = 193
  for (let frame = 0; frame < 512; frame++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const compact = !!(seed & 128)
    const mask = (seed >>> 16) & 15
    const rows = [0, 1, 2, 3].filter(i => mask & (1 << i))
    cull({ intersectsBox(box) {
      const i = box.min.x > 560 ? 0 : box.min.z > 0 ? 2 : box.min.z < -10 ? 1 : 3
      return !!(mask & (1 << i))
    } }, compact)
    assert.ok(g.index.updateRanges.length <= 1)
    // The following frame can arrive before Three consumes the transfer.
    if (frame % 3 !== 2 && frame !== 511) continue
    mesh.onBeforeShadow()
    if (compact) draw(rows, true)
    else draw([0, 1, 2, 3])
    mesh.onAfterShadow()
    if (compact || !rows.length) draw(rows, compact)
    else draw([0, 1, 2, 3].slice(rows[0], rows.at(-1) + 1))
  }
})

test('turns keep a stable middle row and never draw stale indices after a short final run', () => {
  const stride = 72
  for (const alternate of [false, true]) {
    const g = new T.BufferGeometry()
    const points = [], indices = []
    for (let i = 0; i < 9; i++) {
      points.push(i, 0, 0, i, 1, 0, i, 0, 1)
      for (let j = 0; j < (i === 8 ? 3 : stride); j++) indices.push(3 * i + j % 3)
    }
    const original = Uint16Array.from(indices)
    const low = alternate ? Uint16Array.from(original, i => 3 * Math.floor(i / 3) + (i + 1) % 3) : null
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('plot', new T.Uint8BufferAttribute(new Uint8Array(points.length / 3), 1))
    g.setIndex(indices)
    const select = finishNow(stageVisibility(g, new T.Vector3(), low))
    const gpu = original.slice()
    function verify(rows, submit = true) {
      select(rows && { intersectsBox: box => rows.includes(Math.round(box.min.x)) }, !!rows)
      if (!submit) return
      for (const { start, count } of g.index.updateRanges)
        gpu.set(g.index.array.subarray(start, start + count), start)
      g.index.clearUpdateRanges()
      const { start, count } = g.drawRange
      const source = low ?? original
      const expected = rows ? rows.flatMap(i => Array.from(source.subarray(i * stride, (i + 1) * stride))) : [...original]
      assert.deepEqual([...gpu.slice(start, start + count)], expected)
    }
    verify([2, 4, 6, 8])
    const offset = g.drawRange.start
    verify([0, 2, 4, 6, 8])
    assert.equal(g.drawRange.start, offset - stride)
    verify([0, 1, 2, 6, 7], false)
    verify([], false)
    verify([4, 6, 8])
    verify([7, 8])
    verify([1, 3, 5, 6, 8], false)
    verify(null)
  }
})

test('static visibility keeps padded boxes for both index orders without per-index point expansion', t => {
  const offset = new T.Vector3(-180, 7, 211)
  const g = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(
    Array.from({ length: 243 }, (_, k) => Math.sin(k / 3) * k), 3)
  const full = Array.from({ length: 81 }, (_, i) => i)
  const low = Uint16Array.from(full.slice(3).reverse())
  g.setAttribute('position', points)
  g.setAttribute('plot', new T.Uint8BufferAttribute(new Uint8Array(81), 1))
  g.setIndex(full)
  const spy = t.mock.method(T.Box3.prototype, 'expandByPoint')
  const select = finishNow(stageVisibility(g, offset, low))
  const expanded = spy.mock.callCount()
  spy.mock.restore()
  assert.equal(expanded, 0)
  for (const [source, compact] of [[full, false], [low, true]]) {
    const actual = [], expected = []
    select({ intersectsBox(box) { actual.push(box.clone()); return false } }, compact)
    for (let start = 0; start < source.length; start += 72) {
      const box = new T.Box3()
      for (const i of source.slice(start, start + 72))
        box.expandByPoint(new T.Vector3().fromBufferAttribute(points, i))
      expected.push(box.translate(offset).expandByScalar(0.1))
    }
    assert.deepEqual(actual, expected)
  }
})

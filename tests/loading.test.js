import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { film } from '../src/render/motion/film.js'
import { prepareShadows } from '../src/render/shadow-programs.js'
import { groundTiles } from '../src/render/ground-tiles.js'
import { riftArt } from '../src/expeditions/rifts/rift-art.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'
import { watchAssets, textureJobs, finishUploads, stagePrograms } from '../src/render/loading.js'
test('stage each rift at the existing boundary, publish once and preserve live wave warnings', () => {
  for (const [i, site] of rifts.entries()) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera()
    const gate = riftArt(scene, camera, { quality: 1 }, { surface: () => null, glowMap: null })
    const at = distance => ({ x: site.x + distance, z: site.z })
    assert.equal(gate.prepare(at(44.01)).next().done, true)
    const first = gate.prepare(at(44))
    for (let j = 0; j < 8; j++) assert.equal(first.next().done, false)
    first.return()
    assert.equal(scene.children.length, 0)
    for (const _ of gate.prepare(at(44))) assert.equal(scene.children.length, 0)
    assert.equal(scene.children.length, 2)
    const [arch, seal] = scene.children
    const world = { time: 12, rifts: [] }
    const draw = d => gate(at(d), world, 1, .016, () => {})
    draw(44)
    assert.equal(seal.visible, false)
    draw(2)
    assert.equal(arch.visible, true)
    assert.equal(seal.visible, true)
    world.rifts[i] = { phase: 'wave', hazards: [{ ...at(1), radius: 2, start: 12, end: 13 }] }
    draw(2)
    assert.equal(arch.visible, false)
    assert.equal(scene.children.length, 3)
    assert.equal(scene.children[2].visible, true)
    world.time = 13
    draw(2)
    assert.equal(scene.children[2].visible, false)
    assert.equal(gate.prepare(at(2)).next().done, true)
  }
})

test('a fresh renderer after failed initialization must select its own ground tier', () => {
  const requests = []
  const loader = { load(url, accept) { requests.push({ url, accept }) } }
  const library = groundTiles(loader, { 'wood_planks_diff_512.webp': 'small' })
  library.start({ mobile: true, quality: .75 }, true)
  const low = library.surface('wood_planks')
  library.start({ mobile: true, quality: 1 }, true)
  const high = library.surface('wood_planks')
  assert.notEqual(low, high)
  assert.deepEqual(requests.map(r => r.url), ['./assets/wood_planks_diff_512.webp?tile=small', './assets/wood_planks_diff_1k.jpg'])
  requests[1].accept({ width: 1024, height: 1024 })
  requests[0].accept({ width: 512, height: 512 })
  assert.equal(library.surface('wood_planks').image.width, 1024)
  assert.equal(low.image.width, 512)
})

test('mobile Low preloads small ground tiles and preserves faces, unsupported decoders and live textures', async t => {
  const original = globalThis.createImageBitmap
  t.after(() => {
    if (original) globalThis.createImageBitmap = original
    else delete globalThis.createImageBitmap
  })
  let calls = 0, options
  globalThis.createImageBitmap = async (image, params) => {
    calls++
    if (image.fail) throw new Error('unsupported')
    options = params
    return { width: 512, height: 512 }
  }
  const make = (tile, fail = false) => ({
    image: { width: 1024, height: 1024, fail }, userData: { landscapeTile: tile },
    isTexture: true, flipY: true, anisotropy: 4,
  })
  const sent = []
  const renderer = { initTexture: t => sent.push(t.image.width) }
  const jobs = textureJobs(renderer, true)
  const soil = make(true)
  for (const map of [soil, soil, make(false), make(true, true)]) jobs.initTexture(map)
  await jobs.drain()
  jobs.initTexture(make(true))
  await jobs.drain()
  const normal = textureJobs(renderer)
  normal.initTexture(make(true))
  await normal.drain()
  assert.equal(options.imageOrientation, 'flipY')
  assert.equal(soil.flipY, false)
  assert.equal(calls, 2)
  assert.deepEqual(sent, [512, 1024, 1024, 1024, 1024])
})
test('wait for the last image batch and restore existing three.js callbacks', async () => {
  const events = []
  const manager = { onStart: (v) => events.push(v), onLoad: () => events.push('end') }
  const original = { ...manager }
  const watch = watchAssets(manager)
  await watch.settled()
  manager.onStart('sky')
  manager.onLoad()
  manager.onStart('face')
  let done = false
  const latest = watch.settled().then(() => {
    done = true
  })
  await Promise.resolve()
  assert.equal(done, false)
  manager.onLoad()
  await latest
  assert.ok(done)
  watch.release()
  assert.deepEqual(manager, original)
  assert.deepEqual(events, ['sky', 'end', 'face', 'end'])
})
test('deduplicate identical maps, skip render targets, and retry images that were incomplete at first visit', async () => {
  const sent = []
  const map = { isTexture: true, image: { width: 64, height: 64, decode: () => Promise.resolve() } }
  const normalMap = { ...map, image: { ...map.image, complete: false } }
  const emissiveMap = { ...map, isRenderTargetTexture: true }
  const group = {
    traverseVisible: (cb) =>
      cb({
        material: [
          { map, normalMap },
          { map, emissiveMap },
        ],
      }),
  }
  const jobs = textureJobs({ initTexture: (t) => sent.push(t) })
  jobs.stage(group)
  assert.deepEqual(sent, [])
  await jobs.drain()
  assert.deepEqual(sent, [map])
  normalMap.image.complete = true
  jobs.stage(group)
  await jobs.drain()
  assert.deepEqual(sent, [map, normalMap])
})
test('a preview scans shared maps once per material and rechecks late images on a later pass', async () => {
  const sent = []
  const map = { isTexture: true, image: { width: 0, height: 0 } }
  let reads = 0
  const material = { get map() { reads++; return map } }
  const scene = { traverseVisible: visit => { for (let n = 0; n < 180; n++) visit({ material }) } }
  const jobs = textureJobs({ initTexture: t => sent.push(t) })
  jobs.stage(scene)
  assert.equal(reads, 1)
  map.image = { width: 64, height: 64 }
  jobs.stage(scene)
  await jobs.drain()
  assert.equal(reads, 2)
  assert.deepEqual(sent, [map])
})
test('shader binding warmup yields between small batches even on a coarse timer', async () => {
  const { runSlices } = await import('../src/render/slices.js')
  let live = true
  const reads = []
  const programs = Array.from({ length: 10 }, (_, i) => ({
    program: {}, isReady: () => true,
    getUniforms() {
      reads.push(i)
      queueMicrotask(() => { live = false })
    },
  }))
  await runSlices(stagePrograms({}, programs), Infinity, () => live, 2)
  assert.deepEqual(reads, [0, 1])
})
test('GPU fences yield to the event loop, are released on error, and stop on context loss', async () => {
  let polls = 0,
    waits = 0,
    freed = 0
  const gl = {
    fenceSync: () => 1,
    flush() {},
    isContextLost: () => false,
    TIMEOUT_EXPIRED: 9,
    clientWaitSync(fence, flags, timeout) {
      assert.deepEqual([fence, flags, timeout], [1, 0, 0])
      return ++polls === 1 ? 9 : 1
    },
    deleteSync: () => freed++,
  }
  await finishUploads(gl, async () => waits++)
  assert.deepEqual([polls, waits, freed], [2, 1, 1])
  gl.isContextLost = () => true
  await finishUploads(gl)
  assert.deepEqual([polls, freed], [2, 2])
  gl.isContextLost = () => false
  gl.flush = () => {
    throw new Error('device lost')
  }
  await assert.rejects(finishUploads(gl), /device lost/)
  assert.equal(freed, 3)
})

test('one rejected upload reports its batch, releases the failed texture and keeps the queue moving', async () => {
  const calls = []
  const texture = (name) => ({ name, isTexture: true, image: { width: 4, height: 4 } })
  const a = texture('A'), b = texture('B'), c = texture('C')
  const jobs = textureJobs({
    initTexture(t) {
      calls.push(t.name)
      if (calls.length === 1) throw Error('A failed')
    },
  })
  jobs.initTexture(a)
  jobs.initTexture(a)
  jobs.initTexture(b)
  const first = jobs.drain()
  jobs.initTexture(c)
  const next = jobs.drain()
  await assert.rejects(first, /A failed/)
  await next
  assert.deepEqual(calls, ['A', 'B', 'C'])
  for (const t of [a, b, c]) jobs.initTexture(t)
  await jobs.drain()
  assert.deepEqual(calls, ['A', 'B', 'C', 'A'])
})

test('warm PBR channels, retry a transient failure once, and surface persistent failure', async () => {
  const tex = () => ({ isTexture: true, image: { width: 4, height: 4 } })
  const packed = tex(), ao = tex(), broken = tex()
  const calls = []
  const jobs = textureJobs({
    async initTexture(t) {
      calls.push(t)
      if (calls.length === 1 || t === broken) throw Error('driver error')
    },
  })
  jobs.stage({ traverseVisible: visit => visit({
    material: { roughnessMap: packed, metalnessMap: packed, aoMap: ao },
  }) })
  await jobs.drain({ retry: true })
  assert.deepEqual(calls, [packed, ao, packed])
  jobs.initTexture(broken)
  await assert.rejects(jobs.drain({ retry: true }), /driver error/)
  await jobs.drain()
  assert.deepEqual(calls, [packed, ao, packed, broken, broken])
})

test('a replaced arrival closes its nested preparation without mounting a stale actor', async () => {
  const { runSlices } = await import('../src/render/slices.js')
  const events = []
  let current = true
  function* wardrobe() {
    try {
      events.push('stage')
      queueMicrotask(() => { current = false })
      yield
      events.push('bind')
    } finally {
      events.push('release')
    }
  }
  function* scene() {
    yield* wardrobe()
    events.push('mount')
  }
  await runSlices(scene(), 0, () => current)
  assert.deepEqual(events, ['stage', 'release'])
})

test('warm ready program bindings in slices and skip pending or released programs', () => {
  const warmed = []
  const program = id => ({ program: {}, isReady: () => true, getUniforms: () => warmed.push(id) })
  const pending = { ...program(1), isReady: () => false }
  const removed = program(2)
  const work = stagePrograms({ info: { programs: [program(0), pending, removed, {}, program(3)] } })
  work.next()
  assert.deepEqual(warmed, [0])
  removed.program = undefined
  Array.from(work)
  assert.deepEqual(warmed, [0, 3])
  assert.deepEqual(Array.from(stagePrograms({})), [])
})

test('a late caster reuses its warmed depth shader without retaining a model or a texture', async () => {
  const scene = new T.Scene(), light = new T.DirectionalLight()
  light.castShadow = true
  const geometry = new T.BoxGeometry()
  for (const material of [
    new T.MeshStandardMaterial(), new T.MeshStandardMaterial({ side: T.DoubleSide }),
    new T.MeshStandardMaterial({ map: new T.Texture(), alphaTest: .5 }),
  ]) {
    const caster = new T.SkinnedMesh(geometry, material)
    caster.castShadow = true
    scene.add(caster)
  }
  const released = []
  const renderer = {
    shadowMap: { enabled: true },
    getRenderTarget() { return null },
    setRenderTarget() {},
    async compileAsync(group) {
      for (const { material } of group.children)
        material.addEventListener('dispose', () => released.push(material))
    },
  }
  const held = new Map()
  async function load(keep) {
    const batch = prepareShadows(renderer, scene, light)
    await batch.ready
    batch.release(keep)
  }
  await load(held)
  assert.equal(held.size, 2)
  assert.equal(released.length, 1)
  for (const material of held.values()) {
    assert.ok(material.isMeshDepthMaterial)
    assert.equal(material.map, null)
    assert.equal(material.alphaMap, null)
  }
  const initial = [...held.values()]
  await load(held)
  assert.equal(held.size, 2)
  assert.equal(released.length, 4)
  assert.ok(initial.every(material => released.includes(material)))
  await load() // cancelled before drawing
  assert.equal(released.length, 7)
  assert.ok([...held.values()].every(material => !released.includes(material)))
})

test('warm each visible depth variant once, restore state before awaiting and release only samples', async () => {
  const scene = new T.Scene()
  const fog = scene.fog = new T.Fog(0)
  const light = new T.DirectionalLight()
  light.castShadow = true
  const caster = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  caster.castShadow = true
  const skin = new T.SkinnedMesh(caster.geometry, caster.material)
  skin.castShadow = true
  const hidden = caster.clone()
  hidden.visible = false
  hidden.material = new T.MeshStandardMaterial({ side: T.DoubleSide })
  scene.add(caster, caster.clone(), skin, hidden, light)
  const original = {}
  let target = original
  let disposed = 0
  caster.material.addEventListener('dispose', () => assert.fail('disposed live material'))
  caster.geometry.addEventListener('dispose', () => assert.fail('disposed shared geometry'))
  const renderer = {
    shadowMap: { enabled: true },
    getRenderTarget: () => target,
    setRenderTarget(value) { target = value },
    compileAsync(samples, camera, environment) {
      assert.equal(camera, light.shadow.camera)
      assert.equal(environment, scene)
      assert.equal(scene.fog, null)
      assert.equal(target.width, 1)
      assert.equal(samples.children.length, 2)
      assert.ok(samples.children[1].isSkinnedMesh)
      for (const mesh of samples.children) {
        assert.equal(mesh.geometry, caster.geometry)
        assert.equal(mesh.material.side, T.BackSide)
        mesh.material.addEventListener('dispose', () => disposed++)
      }
      return Promise.resolve()
    },
  }
  const work = prepareShadows(renderer, scene, light)
  assert.equal(scene.fog, fog)
  assert.equal(target, original)
  await work.ready
  assert.equal(disposed, 0)
  work.release()
  assert.equal(disposed, 2)
  renderer.compileAsync = () => { throw Error('compile failed') }
  assert.throws(() => prepareShadows(renderer, scene, light), /compile failed/)
  assert.equal(scene.fog, fog)
  assert.equal(target, original)
  light.shadow.map = {}
  assert.equal(prepareShadows(renderer, scene, light), undefined)
})

test('entry skips the reflection sample on Low or without float support', async () => {
  for (const [quality, floating] of [[0.75, true], [2, false]]) {
    const scene = {}, camera = {}, calls = []
    const lens = film({
      extensions: { has: () => floating },
      getRenderTarget: () => null,
      setRenderTarget() {},
      async compileAsync(...args) { calls.push(args) },
    }, { quality, mobile: true })
    await lens.prepareReflections(scene, camera, {})
    await lens.prepare(scene, camera)
    assert.deepEqual(calls, [[scene, camera, scene]])
  }
})

test('reflection submission and full preparation use the same HDR target and restore it before waiting', async t => {
  const media = globalThis.matchMedia
  t.after(() => {
    if (media === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = media
  })
  globalThis.matchMedia = () => ({ matches: false })
  const prior = {}, scene = new T.Scene(), camera = {}, actor = new T.Group(), calls = []
  let target = prior, finish
  const ready = new Promise(resolve => { finish = resolve })
  const lens = film({
    extensions: { has: () => true },
    getDrawingBufferSize: size => size.set(800, 600),
    getRenderTarget: () => target,
    setRenderTarget: next => { target = next },
    compile(root, eye, world) { calls.push([root, eye, world, target]) },
    compileAsync(root, eye, world) {
      calls.push([root, eye, world, target])
      return ready
    },
  }, { quality: 1.5, mobile: false })
  lens.resize()
  await lens.prepareReflections(scene, camera, actor)
  assert.equal(target, prior)
  assert.equal(calls.length, 1)
  const hdr = calls[0][3], sky = scene.environment
  assert.equal(hdr.texture.type, T.HalfFloatType)
  assert.equal(sky.image.width, 256)
  assert.deepEqual(calls[0], [actor, camera, scene, hdr])
  scene.add(actor)
  const completed = lens.prepare(scene, camera)
  assert.equal(target, prior)
  assert.equal(scene.environment, sky)
  assert.equal(calls.length, 4)
  assert.deepEqual(calls[1], [scene, camera, scene, hdr])
  assert.equal(calls[2][3].width, 400)
  assert.equal(calls[3][3], null)
  finish()
  await completed
  await lens.prepare(scene, camera)
  assert.equal(calls.length, 5)
  assert.equal(target, prior)
})

test('failed reflection preparation restores the target and skips the full compile', async () => {
  const prior = {}, actor = {}
  let target = prior
  const lens = film({
    extensions: { has: () => true },
    getRenderTarget: () => target,
    setRenderTarget: next => { target = next },
    compile(root) {
      assert.equal(root, actor)
      throw new Error('lost context')
    },
  }, { quality: 1, mobile: true })
  await assert.rejects(lens.prepareReflections({}, {}, actor), /lost context/)
  assert.equal(target, prior)
})

test('only full landscape transfers count and a rejected link cannot strand a retry', async () => {
  const events = []
  const clock = { scheduler: { yield: () => Promise.resolve() } }
  const jobs = textureJobs({
    initTexture(t) {
      events.push(t.id)
      if (events.length === 5) throw Error('retry')
    },
  }, false, clock)
  let reject
  const linked = new Promise((_, fail) => { reject = fail })
  jobs.pace(linked)
  function tile(id, size = 1024, landscapeTile = true) {
    return { id, isTexture: true, image: { width: size, height: size }, userData: { landscapeTile } }
  }
  const first = tile(1)
  for (const map of [first, first, tile(2, 512), tile(3, 1024, false), tile(4), tile(5)])
    jobs.initTexture(map)
  const drained = jobs.drain({ retry: true })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(events, [1, 2, 3, 4])
  reject(Error('link failed'))
  await assert.rejects(linked, /link failed/)
  await drained
  jobs.initTexture(tile(6))
  await jobs.drain()
  assert.deepEqual(events, [1, 2, 3, 4, 5, 5, 6])
})

test('first ground callbacks belonging to a replaced view cannot enqueue uploads', () => {
  const calls = [], sent = []
  const tiles = groundTiles({ load: (_, ready) => calls.push(ready) }, {})
  for (let i = 0; i < 2; i++) {
    tiles.start({ mobile: false })
    tiles.warmGround({ initTexture: map => sent.push(map) })
  }
  calls[0]({ width: 1024, height: 1024 })
  calls[8]({ width: 1024, height: 1024 })
  assert.deepEqual(sent, [tiles.surface('forest_ground_04')])
})

test('ready atlas keeps its bitmap for portraits and uses the ordinary loader without a decoder', async () => {
  const { faceTexture } = await import('../src/render/actors/visages.js')
  const bitmap = { width: 1774, height: 887 }
  const image = {}
  let requests = 0
  const original = { async loadAsync() { requests++; return image } }
  const face = await faceTexture('dwarf-faces', { loadAsync: async () => bitmap }, original)
  assert.equal(requests, 0)
  assert.equal(face.image, bitmap)
  assert.equal(face.flipY, false)
  assert.equal(face.colorSpace, T.SRGBColorSpace)
  assert.equal(face.anisotropy, 4)
  assert.equal(face.version, 1)
  assert.equal((await faceTexture('visages', null, original)).image, image)
  assert.equal(requests, 1)
  await assert.rejects(faceTexture('visages', null, { async loadAsync() { throw Error('missing') } }), /missing/)
})

test('entry cover yields to a frame but does not wait forever in a suspended tab', async () => {
  const { entryFrame } = await import('../src/render/loading.js')
  let frame, cancelled, ready = false
  const clock = {
    requestAnimationFrame: callback => { frame = callback; return 7 },
    cancelAnimationFrame: id => { cancelled = id },
  }
  const cover = entryFrame(clock).then(() => { ready = true })
  await Promise.resolve()
  assert.equal(ready, false)
  frame()
  await cover
  assert.equal(ready, true)
  cancelled = null
  await entryFrame(clock, 1)
  assert.equal(cancelled, 7)
})

test('initial binding discovery never forces a pending program or continues after cancellation', async () => {
  const { primeBindings } = await import('../src/render/loading.js')
  const seen = []
  let current = true
  const programs = Array.from({ length: 10 }, (_, i) => ({
    program: {}, isReady: () => i !== 0, getUniforms() { seen.push(i); current = false },
  }))
  const work = primeBindings({ info: { programs } }, () => current)
  assert.equal(seen.length, 0)
  await work
  assert.ok(seen.length >= 1 && seen.length <= 3)
  assert.equal(seen[0], 1)
  seen.length = 0
  await primeBindings({ info: { programs } }, () => false)
  assert.deepEqual(seen, [])
})

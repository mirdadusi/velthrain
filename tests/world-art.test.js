import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { guides, validateWorld } from '../tools/world-review.mjs'
import { validateArt } from '../tools/art-review.mjs'
import { finishNow } from '../src/render/slices.js'
import { terrainHeight } from '../src/world/terrain.js'
import source from '../src/render/art-edits.json' with { type: 'json' }

// The test runner isolates this module's import cache. No source file writes.
const key = (x, y) => [x, y, x, y, x, y, 'LINEAR']
const keys = [key(0, 0), key(50, .1), key(100, 0)]
const tile = { uv: [2, 0, 0, 1, .125, 0], pixels: Buffer.alloc(8192, Buffer.from([0, 248])).toString('base64') }
const beam = ['wood', 0x772211, 1, 4, 0, 2, .4, .4, .1]
const lamp = ['light', 0xffcc88, 1, 3, 0, 12, 1, 0, 0]
const art = { meshes: {}, curves: {}, shaders: {}, layouts: { hall1: [beam, lamp] },
  grounds: { p0z0: [[220, .02, .35, 1, .25]] }, tiles: { wood: tile },
  timelines: { day: { mist: keys, sun: keys, sky: keys, dust: keys }, boss: { lift: keys } } }
validateArt(art)
Object.assign(source, structuredClone(art))

test('all six halls and forty wards expose local guides and reject unsafe decor', () => {
  for (const [prefix, count] of [['hall', 6], ['ward', 40]]) {
    for (let i = 0; i < count; i++) {
      const { walls, markers } = guides(prefix + i)
      assert.ok(walls.length && markers.length)
      assert.ok(walls.every(w => [w.x, w.z, w.r].every(Number.isFinite)))
    }
    assert.throws(() => guides(prefix + count), /Unknown layout/)
  }
  const check = parts => validateWorld({ layouts: { hall1: parts } })
  assert.throws(() => check(Array(49).fill(beam)), /modules/)
  assert.throws(() => check(Array(4).fill(lamp)), /lamp/)
  assert.throws(() => check([beam.with(3, 1)]), /walkways/)
  assert.throws(() => check([beam.with(4, 12)]), /markers/)
  assert.throws(() => check([beam.with(0, 'door')]), /part/)
})

test('apply one tile to a shared material and append decor to the original batch', async () => {
  const { masonryKit } = await import('../src/render/world/masonry.js')
  const kit = masonryKit(() => null, () => new T.Sprite())
  const build = pattern => {
    const b = kit.region(1030, 0, true)
    b.box(...beam)
    b.finish.pattern = pattern
    return b.finish()
  }
  const a = build('hall0'), b = build('hall1')
  const first = a.group.getObjectByName('wood'), second = b.group.getObjectByName('wood')
  assert.equal(first.material, second.material)
  assert.equal(second.geometry.attributes.position.count, 2 * first.geometry.attributes.position.count)
  assert.equal(b.lamps.length, 1)
  assert.equal(b.lamps[0].x, 1031)
  const map = first.material.map
  assert.deepEqual([...map.image.data.slice(0, 4)], [255, 0, 0, 255])
  assert.equal(map.colorSpace, T.SRGBColorSpace)
  const { tiles } = await import('../src/render/world/world-art.js')
  const original = tiles.wood
  delete tiles.wood
  const base = build('hall0').group.getObjectByName('wood').geometry.attributes.uv
  tiles.wood = original
  const edited = first.geometry.attributes.uv
  for (let i = 0; i < base.count; i++) {
    assert.equal(edited.getX(i), Math.fround(2 * base.getX(i) + .125))
    assert.equal(edited.getY(i), base.getY(i))
  }
  for (const change of [{ pixels: 'not an image' }, { uv: [1, 2, 1, 2, 0, 0] }, { path: 'image.png' }])
    assert.throws(() => validateWorld({ tiles: { wood: { ...tile, ...change } } }))
})

test('patch both terrain detail modes with unchanged authority and sparse cover and water masks', async () => {
  const { terrainData } = await import('../src/render/terrain-data.js')
  const { groundMask } = await import('../src/render/world/ground-art.js')
  const k = 220
  for (const detail of [false, true]) {
    const { position, terrain } = finishNow(terrainData(0, 0, detail))
    const x = position[k * 3], z = position[k * 3 + 2]
    assert.ok(Math.abs(position[k * 3 + 1] - terrainHeight(x, z) - .02) < 1e-6)
    assert.equal(terrain[k * 4 + 3], position[k * 3 + 1])
    assert.equal(groundMask(x, z, 3), 1)
    assert.equal(groundMask(x, z, 4), .25)
    assert.equal(groundMask(x + 24, z, 4), 0)
  }
  const row = art.grounds.p0z0[0]
  for (const rows of [[row, row], [row.with(0, 1)], [row.with(1, .026)], [row.with(3, 3)], [row.with(4, NaN)]])
    assert.throws(() => validateWorld({ grounds: { p0z0: rows } }))
  assert.throws(() => validateWorld({ grounds: { 'p-19z0': [row] } }))
})

test('camera gain respects release and reduced motion, malformed handles and clocks fail review', async () => {
  const { directBoss } = await import('../src/expeditions/abyss/abyss-film.js')
  const pose = { eyeX: 0, eyeY: 0, eyeZ: 0, fx: 0, fy: 0, fz: 0 }
  const boss = { x: 0, z: 0, intro: 2 }
  directBoss(pose, boss, 0, 1)
  assert.ok(Math.abs(pose.eyeY - (1.24 + .64 + .1)) < 1e-6)
  const snapshot = { ...pose }
  directBoss(pose, { ...boss, intro: .1 }, 0, 1)
  assert.deepEqual(pose, snapshot)
  globalThis.matchMedia = () => ({ matches: true })
  try {
    directBoss(pose, boss, 10, 1)
    assert.deepEqual(pose, snapshot)
  } finally {
    delete globalThis.matchMedia
  }
  for (const curve of [keys.with(1, key(50, 1)), keys.with(0, key(1, 0)), keys.with(2, key(100, .1)),
    keys.with(0, [0, 0, 0, 0, 51, 0, 'BEZIER'])])
    assert.throws(() => validateWorld({ timelines: { boss: { lift: curve } } }))
  assert.throws(() => validateWorld({ timelines: { boss: { duration: keys } } }))
})

test('noon adjusts the real outdoor light and dust without changing the weather input', async t => {
  const { climate } = await import('../src/world/climate.js')
  const { atmosphere } = await import('../src/render/weather.js')
  const { timelines } = await import('../src/render/world/world-art.js')
  const ctx = { fillRect() {}, stroke() {}, createRadialGradient: () => ({ addColorStop() {} }) }
  Object.assign(globalThis, { innerHeight: 659, devicePixelRatio: 1.75,
    document: { createElement: () => ({ getContext: () => ctx }) },
    Path2D: class { moveTo() {} lineTo() {} } })
  t.after(() => {
    for (const name of ['innerHeight', 'devicePixelRatio', 'document', 'Path2D']) delete globalThis[name]
  })
  const scene = new T.Scene(), sun = new T.DirectionalLight(), sky = new T.HemisphereLight(), dust = new T.Points()
  scene.background = new T.Color()
  const draw = atmosphere(scene, sun, sky, dust, { weather: 'full', quality: 1 })
  function sample(time) {
    const world = Object.freeze({ time })
    const air = Object.freeze(climate(world, { x: 0, z: 0 }))
    scene.fog = new T.Fog(0x445566, 10, 35)
    draw(0, 0, world.time, world, 0, 1, 0, air)
    return [sun.intensity, sky.intensity, dust.material.opacity]
  }
  // First noon is stormy, the second is clear. A gain cannot resurrect hidden dust.
  assert.equal(sample(157.5)[2], 0)
  const enabled = sample(877.5), day = timelines.day
  delete timelines.day
  const base = sample(877.5)
  timelines.day = day
  for (const [i, v] of base.entries()) assert.ok(v > 0 && Math.abs(enabled[i] / v - 1.1) < 1e-6)
})

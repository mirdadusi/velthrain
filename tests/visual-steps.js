import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { Sprite } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prismSource } from '../src/expeditions/dhoram/prism.js'
import { BUILDINGS } from '../src/world/houses.js'
import { furnishSteps } from '../src/render/world/interiors.js'
import { masonryKit } from '../src/render/world/masonry.js'

export const visualSteps = {
  async 'the capture callback is 250 milliseconds late and a later frame takes 260 milliseconds'(c) {
    const { sampleFrames } = await import('../tools/art-browser.mjs')
    let time = 0, frames = 0
    c.stats = await sampleFrames(() => { time += ++frames === 2 ? 260 : 16 }, async () => time - 250, () => time)
    assert.equal(frames, 20)
  },
  'report the capture delay separately and retain the complete live stall'({ stats }) {
    assert.equal(stats.initialAge, 250)
    assert.deepEqual(stats.intervals, [16, 16, 260])
  },
  'the accepted visual values for Meridian and Dhoram'(c) {
    c.values = JSON.parse(readFileSync(new URL('../src/render/visual-values.json', import.meta.url)))
  },
  async 'an artist keys a head rotation on a reusable action'(c) {
    const { bakeActions } = await import('../src/render/actors/character-art.js')
    const rows = [0, 50, 100].map(t => [t, t === 50 ? 0.25 : 0, t, 0, t, 0, 'LINEAR'])
    c.samples = bakeActions({ 'mage-Idle': { tracks: [['head', 1, rows]] } }).mage.Idle[0][2]
  },
  'its midpoint follows the key and both endpoints return to rest'({ samples }) {
    assert.equal(samples[32], 0.25)
    assert.equal(samples[0], 0)
    assert.equal(samples[64], 0)
  },
  async 'an artist removes a triangle from a socket mesh'(c) {
    const { validateSurface } = await import('../tools/character-review.mjs')
    const points = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]
    const triangles = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]
    validateSurface(points, triangles)
    c.reviewOpen = () => validateSurface(points, triangles.slice(3))
  },
  'the open equipment surface cannot enter a build'({ reviewOpen }) {
    assert.throws(reviewOpen, /open|edge/i)
  },
  async 'the artist adjusts stone roughness under a linked roughness graph'(c) {
    const { checkOverrides } = await import('../tools/visual-impact.mjs')
    c.reviewStone = graph => checkOverrides(['stoneRoughness'], { stone: graph })
  },
  'review identifies the override and allows a tint-only graph with the same slider'({ reviewStone }) {
    assert.throws(() => reviewStone({ roughness: ['MULTIPLY', 'FACING', 0.6] }), /stoneRoughness is overridden/)
    assert.doesNotThrow(() => reviewStone({ tint: [0.8, 0.9, 1] }))
  },
  'the observatory builder lays the floor'(c) {
    const kit = masonryKit(() => null, () => new Sprite())
    c.marks = []
    const region = (...args) => {
      const b = kit.region(...args)
      const box = b.box
      b.box = (type, color, x, y, z, ...size) => {
        if (Math.abs(Math.hypot(x, z) - 7.83) < 1e-6) c.marks.push([type, color, x, y, z, ...size])
        return box(type, color, x, y, z, ...size)
      }
      return b
    }
    // Stop at the first preparation boundary, before lights or a live camera.
    furnishSteps(region, BUILDINGS[1], 1).next()
  },
  'twelve square inlays use the accepted size inside the original bronze surrounds'({ values, marks }) {
    const size = values.meridianInlayMetres
    assert.ok(Number.isFinite(size) && size >= 0.1 && size <= 0.8)
    assert.equal(marks.length, 24)
    for (let i = 0; i < 12; i++) {
      const a = i * 8 * (2 * Math.PI) / 96
      const x = Math.sin(a) * 7.83, z = Math.cos(a) * 7.83, yaw = a + Math.PI / 4
      assert.deepEqual(marks[i * 2], ['metal', 0xac7340, x, 0.14, z, 0.87, 0.065, 0.87, yaw])
      assert.deepEqual(marks[i * 2 + 1], ['glow', 0x89faff, x, 0.19, z, size, 0.015, size, yaw])
    }
  },
  async 'the reviewed collar is loaded through the game mount'(c) {
    const bytes = readFileSync(new URL('../src/expeditions/dhoram/prism-collar.glb', import.meta.url))
    const source = prismSource(() => new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, ''))
    await source.prepare()
    c.model = source.get()
  },
  'the brass matches the accepted roughness and the tilt lasts four seconds'({ values, model }) {
    const expected = values.prismBrassRoughness
    assert.ok(Number.isFinite(expected) && expected >= 0 && expected <= 1)
    assert.equal(model.duration, 4)
    const brass = model.collar.children.filter(o => o.material?.name === 'Hammered brass')
    assert.equal(brass.length, 1)
    assert.ok(Math.abs(brass[0].material.roughness - expected) < 1e-6, 'Bake and review the collar again')
  },
  'the masonry kit finishes a stone and metal prop'(c) {
    const b = masonryKit(() => null, () => new Sprite()).region(0, 0, true)
    for (const type of ['stone', 'metal']) {
      for (let i = 0; i < 2; i++) b.box(type, 0xffffff, i, 0, 0, 1, 1, 1)
    }
    c.batches = b.finish().group.children
  },
  'each finish uses its accepted roughness in a single batch'({ values, batches }) {
    for (const type of ['stone', 'metal']) {
      const matches = batches.filter(mesh => mesh.name === type)
      assert.equal(matches.length, 1)
      assert.equal(matches[0].material.roughness, values[type + 'Roughness'])
    }
  },
  'the artist samples the five gestures at three frame rates'(c) {
    const sampler = fileURLToPath(new URL('./visual-poses.mjs', import.meta.url))
    const sample = roll => JSON.parse(execFileSync(process.execPath, [sampler, String(roll)]))
    const roll = c.values.fireballRoll
    c.motion = sample(roll)
    c.edited = sample(roll === 0.126 ? 0.21 : 0.126)
  },
  'an adjusted Fireball wrist changes recovery alone and keeps the early cast and gesture clock'({ motion, edited }) {
    assert.equal(motion.length, 15)
    for (const [i, sample] of motion.entries()) {
      const next = edited[i]
      assert.equal(next.duration, [0.328, 0.451, 0.611, 0.299, 0.741][sample.spell])
      if (sample.spell !== 1) assert.deepEqual(next, sample)
      else {
        assert.deepEqual(next.poses[0], sample.poses[0])
        assert.notDeepEqual(next.poses[1].wrist, sample.poses[1].wrist)
        assert.deepEqual(next.poses[2], sample.poses[2])
      }
    }
  },
  async 'the artist moves a vertex and paints three joints on a shared suit'(c) {
    const { shapes, sculpt } = await import('../src/render/authored.js')
    const suit = { xyz: new Float32Array(6), joints: new Uint8Array(8), weights: new Float32Array(8) }
    const key = 'sample-suit'
    shapes[key] = { rows: [[1, [0.01, 0.02, -0.01], [[3, 0.5], [2, 0.25], [1, 0.25]]]] }
    try {
      sculpt(suit, key)
      c.suit = suit
    } finally {
      delete shapes[key]
    }
  },
  'its bind mesh keeps the identity and the shader receives only three weights'({ suit }) {
    assert.equal(suit.artKey, 'sample-suit')
    assert.deepEqual(suit.xyz, new Float32Array([0, 0, 0, 0.01, 0.02, -0.01]))
    assert.deepEqual([...suit.joints], [0, 0, 0, 0, 3, 2, 1, 0])
    assert.deepEqual([...suit.weights], [0, 0, 0, 0, 0.5, 0.25, 0.25, 0])
  },
  async 'the artist shapes a recovery and adds a facing term to stone'(c) {
    const { envelope, compileCurves, compileFinishes, shade } = await import('../src/render/authored.js')
    const keys = [[49, 0, 49, 0, 54, 0, 'BEZIER'], [72.5, 1.1, 66, 1.1, 76, 1.1, 'LINEAR'],
      [96, 0, 90, 0, 96, 0, 'LINEAR']]
    const table = compileCurves({ 1: keys })[1]
    c.roll = t => envelope(table, t)
    c.shader = { fragmentShader: '#include <lights_physical_fragment>' }
    shade(c.shader, compileFinishes({ stone: { roughness: ['MULTIPLY', 0.8, 'FACING'] } }).stone)
  },
  'the recovery stays within its window and the shader uses a bounded expression'({ roll, shader }) {
    for (const t of [0, 0.4, 0.49, 0.96, 1]) assert.equal(roll(t), 0)
    assert.ok(Math.abs(roll(0.725) - 1.1) < 1e-6)
    assert.match(shader.fragmentShader, /roughnessFactor = clamp\(.*dot\(normal,normalize\(vViewPosition\)\).*0.055,1.0\)/)
    assert.ok(shader.fragmentShader.endsWith('#include <lights_physical_fragment>'))
  },
  async 'an artist sculpts a tile seam and then an interior point'(c) {
    const { validateWorld } = await import('../tools/world-review.mjs')
    const { applyGround } = await import('../src/render/world/ground-art.js')
    const row = [43, 0.02, 0, 0, 0]
    const art = { grounds: { p0z0: [row] } }
    assert.throws(() => validateWorld(art), /border/)
    row[0] = 220
    validateWorld(art)
    c.surface = new Float32Array(43 * 43 * 3)
    applyGround([row], c.surface, new Float32Array(43 * 43 * 4))
  },
  'only the interior relief can enter the terrain buffer'({ surface }) {
    assert.equal(surface[43 * 3 + 1], 0)
    assert.equal(surface[220 * 3 + 1], Math.fround(0.02))
  },
  async 'an artist keys a daylight gain at noon'(c) {
    const { bakeTimelines, gain } = await import('../src/render/world/world-art.js')
    const key = (x, y) => [x, y, x, y, x, y, 'LINEAR']
    const table = bakeTimelines({ day: { sun: [key(0, 0), key(50, 0.2), key(100, 0)] } })
    c.light = t => gain(table.day.sun, t)
  },
  'daylight samples the gain and returns to neutral at midnight'({ light }) {
    assert.ok(Math.abs(light(0.5) - 0.2) < 1e-6)
    assert.equal(light(0), 0)
    assert.equal(light(1), 0)
  },
  async 'the artist changes only a daylight key between two builds'(c) {
    const { compileArt } = await import('../tools/art-compiler.mjs')
    const keys = [0, 50, 100].map(x => [x, x === 50 ? .1 : 0, x, 0, x, 0, 'LINEAR'])
    const art = { timelines: { day: { sky: keys } }, actions: { 'mage-Run': { tracks: [['head', 0, structuredClone(keys)]] } } }
    const first = compileArt(art)
    keys[1][1] = .15
    c.compiled = compileArt(art, first.cache)
  },
  async 'only daylight is repacked and the reused gesture returns to rest'({ compiled }) {
    const { unpackActions } = await import('../src/render/art-buffers.js')
    assert.deepEqual(compiled.changed, ['timelines/day'])
    const samples = unpackActions(compiled.data.actions).mage.Run[0][2]
    assert.equal(samples[0], 0)
    assert.equal(samples.at(-1), 0)
    assert.ok(Math.abs(samples[32] - .1) < 1e-6)
  },
  async 'the artist repeats an aligned row of uncorrected plaster details'(c) {
    const { repeatedBoxes } = await import('../src/render/world/repeated-boxes.js')
    const rows = Array.from({ length: 5 }, (_, i) => ['plaster', 0xffffff, i * 2.35, 3, 0, 1, .2, .4, 0])
    c.boxes = repeatedBoxes(rows, 2.35, new Set(), false)
  },
  'the details share one box and preserve their individual positions'({ boxes }) {
    assert.ok(boxes.isInstancedMesh)
    assert.equal(boxes.count, 5)
    assert.equal(boxes.geometry.attributes.position.count, 24)
    assert.ok(Math.abs(boxes.instanceMatrix.array[4 * 16 + 12] - 9.4) < 1e-5)
    boxes.dispose()
    boxes.geometry.dispose()
  },
}

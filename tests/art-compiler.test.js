import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Group, MeshStandardMaterial } from 'three'
import { artCosts, compileArt, compileLocal, defines } from '../tools/art-compiler.mjs'
import { validateArt } from '../tools/art-review.mjs'
import { comparePixels, checkPixels } from '../tools/art-compare.mjs'
import { unpackShapes, unpackGear, unpackTables, unpackTimelines, unpackFaces, unpackActions } from '../src/render/art-buffers.js'
import { instanceLayout } from '../src/render/world/repeated-boxes.js'
import { sampleKeys } from '../src/render/art-sampling.js'

const curve = [[0, 0, 0, 0, 15, .12, 'BEZIER'], [50, .14, 30, .11, 70, .12, 'LINEAR'],
  [100, 0, 85, 0, 100, 0, 'LINEAR']]
const source = { actions: { 'mage-Run': { rig: 'a'.repeat(64), tracks: [['head', 1, curve]] } },
  timelines: { day: { sky: curve } }, curves: { 1: [[49, 0, 49, 0, 50, 0, 'LINEAR'],
    [75, .85, 65, .5, 85, .4, 'LINEAR'], [96, 0, 90, 0, 96, 0, 'LINEAR']] } }

test('a local cache reuses independent subjects, drops removed slots and repairs broken data', t => {
  const root = mkdtempSync(join(tmpdir(), 'vt-compiler-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  for (const dir of ['tools', 'src/render']) mkdirSync(join(root, dir), { recursive: true })
  for (const file of ['tools/art-compiler.mjs', 'src/render/art-sampling.js', 'src/render/art-buffers.js'])
    copyFileSync(file, join(root, file))
  const cold = compileLocal(source, root)
  const file = join(root, '.velthrain/art-compiler/subjects.json')
  assert.equal(cold.changed.length, 3)
  if (process.env.CI) {
    assert.throws(() => readFileSync(file), /ENOENT/)
    return
  }
  assert.deepEqual(compileLocal(source, root).changed, [])
  const corrupt = JSON.parse(readFileSync(file))
  corrupt['actions/mage-Run'].value[0][2] = 'broken'
  writeFileSync(file, JSON.stringify(corrupt))
  const repaired = compileLocal(source, root)
  assert.deepEqual(repaired.changed, ['actions/mage-Run'])
  assert.deepEqual(repaired.data, cold.data)
  const next = structuredClone(source)
  delete next.curves
  next.actions['mage-Run'].tracks[0][1] = 2
  const result = compileLocal(next, root)
  assert.deepEqual(result.changed, ['actions/mage-Run'])
  assert.equal(defines(result.data).__VT_CURVES__, 'null')
  assert.ok(!readFileSync(file, 'utf8').includes('curves/1'))
  writeFileSync(join(root, 'src/render/art-sampling.js'), '// new compiler')
  assert.equal(compileLocal(source, root).changed.length, 3)
  writeFileSync(file, '{')
  assert.deepEqual(compileLocal(source, root).data, cold.data)
})

test('packed numeric tables reproduce the source sampler and keep metadata offline', () => {
  const { data } = compileArt(source)
  assert.equal(Buffer.from(data.actions.mage.Run[0][2], 'base64').length, 65 * 3)
  const gesture = unpackActions(data.actions).mage.Run[0][2]
  const daylight = unpackTimelines(data.timelines).day.sky
  const wrist = unpackTables(data.curves)[1]
  assert.ok(!JSON.stringify(data).includes(source.actions['mage-Run'].rig))
  for (const [table, raw] of [[gesture, sampleKeys(curve, 0, 100, 64)], [daylight, sampleKeys(curve, 0, 100, 100)],
    [wrist, sampleKeys(source.curves[1], 49, 47, 128)]]) {
    assert.ok(table instanceof Float32Array)
    assert.equal(table.length, raw.length)
    for (const [i, v] of raw.entries()) assert.ok(Math.abs(table[i] - v) < 6e-7)
    assert.equal(table[0], 0)
    assert.equal(table.at(-1), 0)
  }
})

test('signed sample differences preserve full swings and do not accumulate drift', () => {
  const swing = Array.from({ length: 11 }, (_, i) => {
    const x = i * 10, y = !i || i === 10 ? 0 : i % 2 ? -.65 : .65
    return [x, y, x, y, x, y, 'LINEAR']
  })
  const { data } = compileArt({ actions: { 'mage-Run': { tracks: [['head', 0, swing]] } } })
  const samples = unpackActions(data.actions).mage.Run[0][2]
  const original = sampleKeys(swing, 0, 100, 64)
  for (let i = 0; i < samples.length; i++) assert.ok(Math.abs(samples[i] - original[i]) < 6e-7)
  assert.equal(samples.at(-1), 0)
})

test('binary geometry retains large IDs, sparse joints, both index lists and reusable face data', () => {
  const points = [[0, 0, 0], [1, .5, -1], [1, .25, 0], [1, 0, 1]]
  const rows = [[0, null, [[2, .5], [1, .25], [0, .25]]], [100100, points[1], [[0, 1]]], [111111, points[2], null]]
  const { data } = compileArt({
    equipment: { staff0: { points, indices: [1, 2, 0, 0, 3, 1], low: [0, 3, 1], tint: [1, 0, 0], metal: 0 } },
    expressions: { head: { keys: { Blink: [[100000, 0, .015625, 0]] } } },
    meshes: { suit: { rows } },
  })
  const { staff0 } = unpackGear(data.equipment)
  assert.deepEqual(staff0.points.map(p => [...p]), points)
  assert.ok(staff0.indices instanceof Uint16Array)
  assert.deepEqual([...staff0.indices], [1, 2, 0, 0, 3, 1])
  assert.deepEqual([...staff0.low], [0, 3, 1])
  const patch = unpackShapes(data.meshes).suit
  const face = unpackFaces(data.expressions).head
  for (let i = 0; i < 2; i++) {
    assert.deepEqual([...patch.rows].map(([id, p, w]) => [id, p && [...p], w]), rows)
    assert.deepEqual([...face.keys.Blink].map(a => [...a]), [[100000, 0, .015625, 0]])
  }
})

test('a single oversized subject fails review within the overall record cap', () => {
  const rows = Array.from({ length: 3300 }, (_, i) => [i, [0, 0, 0], [[0, .5], [1, .25], [2, .25]]])
  const patch = { base: 'a'.repeat(64), subject: { target: 'mage', weapon: 0, armor: 0, form: 'HumanWoman', portrait: false }, rows }
  const art = { meshes: { mage: patch }, curves: {}, shaders: {} }
  assert.ok(JSON.stringify(art).length < 512 * 1024)
  assert.throws(() => validateArt(art), /meshes\/mage exceeds asset budget/)
  patch.rows.length = 100
  validateArt(art)
  assert.equal(artCosts(art)['meshes/mage'].size, 4400)
})

test('instancing preserves one batch or falls back for conflicting UVs, plots, corrections and materials', () => {
  const parts = Array.from({ length: 7 }, (_, i) => ['plaster', 0x112233, i * 2, 3, 1, 1, .3, .2, 0])
  for (const reason of ['eligible', 'scale', 'material', 'correction', 'tile', 'floor', 'yaw', 'different']) {
    const rows = structuredClone(parts)
    const group = new Group(), boxes = [], owned = [], material = new MeshStandardMaterial()
    if (reason === 'floor') rows[0][3] = 0
    if (reason === 'yaw') rows[0][8] = .2
    if (reason === 'different') rows[1][5] = .4
    instanceLayout(rows, 'hall1', new Set(reason === 'material' ? ['plaster'] : []),
      { plaster: [null, reason === 'scale' ? 2.2 : 2] }, reason === 'correction' ? { 'hall1-plaster': {} } : {},
      reason === 'tile' ? { plaster: {} } : {}, () => material, x => owned.push(x), group, (...row) => boxes.push(row))
    if (reason === 'eligible') {
      assert.equal(group.children.length, 1)
      assert.equal(group.children[0].count, 7)
      assert.equal(group.children[0].material, material)
      assert.ok(group.children[0].boundingSphere.radius >= 6)
      assert.equal(owned.length, 2)
      for (const x of owned) x.dispose()
      assert.equal(boxes.length, 0)
    } else {
      assert.deepEqual(boxes, rows)
      assert.equal(group.children.length, 0)
    }
    material.dispose()
  }
})

test('pixel comparison rejects blank frames and a changed region, and tolerates isolated edge noise', () => {
  const a = Buffer.alloc(256 * 144 * 3, 150)
  const b = Buffer.from(a)
  const frame = data => data.toString('base64')
  assert.throws(() => comparePixels(frame(a), frame(b)), /Blank/)
  a[0] = 0
  checkPixels('edge', comparePixels(frame(a), frame(b)))
  b.fill(0, 0, 4000)
  assert.throws(() => checkPixels('region', comparePixels(frame(a), frame(b))), /differs/)
})

test('200 independent pose layers share a full 192-channel library without changing the source pose', async () => {
  const { actionLayer, bakeActions } = await import('../src/render/actors/character-art.js')
  const joints = ['hips', 'spine', 'head', ...['leg', 'knee', 'foot', 'arm', 'elbow', 'hand'].flatMap(n => [n + '1', n + '-1'])]
  const tracks = joints.flatMap(joint => [0, 1, 2].map(axis => [joint, axis, curve]))
  const art = { meshes: {}, curves: {}, shaders: {}, actions: {} }
  for (const slot of ['Run', 'Idle', 'Hit', 'Jump', 'Bolt'])
    art.actions['mage-' + slot] = { rig: 'a'.repeat(64), tracks: slot === 'Bolt' ? tracks.slice(0, 12) : tracks }
  validateArt(art)
  const { data } = compileArt(art)
  const clips = unpackActions(data.actions).mage
  const native = bakeActions(art.actions).mage
  function pose(library) {
    const bones = Object.fromEntries(joints.map(name => [name, new Group()]))
    const layer = actionLayer(library, bones, true)
    const all = Object.values(bones)
    return (t, params) => {
      for (const bone of all) bone.quaternion.identity()
      layer(t, t * 7, .8, params, 0, true)
      layer(t, t * 7, .8, params, 0)
      return all
    }
  }
  const reference = pose(native)
  const crowd = Array.from({ length: 200 }, () => pose(clips))
  const states = [{}, { hit: .4 }, { jump: .7 }, { cast: .2, spell: 0 }, { frozen: true }]
  for (let frame = 0; frame < 60; frame++) {
    for (let i = 0; i < crowd.length; i++) {
      const t = frame / 30 + i * .013, state = states[(frame + i) % states.length]
      const a = reference(t, state), b = crowd[i](t, state)
      for (let k = 0; k < a.length; k++)
        assert.ok(a[k].quaternion.angleTo(b[k].quaternion) < 1e-6)
    }
  }
  art.actions['mage-Bolt'].tracks = tracks.slice(0, 13)
  assert.throws(() => validateArt(art), /192 active channels/)
})

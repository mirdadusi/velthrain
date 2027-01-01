import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry } from 'three'
import { validateArt, reviewArt } from '../tools/art-review.mjs'
import { compileCurves, compileFinishes, envelope, shapeBatch, shapes } from '../src/render/authored.js'
import { finishNow } from '../src/render/slices.js'

const empty = { meshes: {}, curves: {}, shaders: {} }
const linear = [[49, 0, 49, 0, 50, 0, 'LINEAR'], [72.5, 1, 60, 1, 75, 1, 'LINEAR'], [96, 0, 80, 0, 96, 0, 'LINEAR']]
const patch = { base: 'a'.repeat(64), subject: { target: 'mage', weapon: 0, armor: 0, form: 'ElfWoman', portrait: false },
  rows: [[20, null, [[0, 0.6], [3, 0.4]]]] }

test('a direct proposal fails closed on unknown targets, stale revisions and unsafe weights', () => {
  const mesh = rows => validateArt({ ...empty, meshes: { mage: { ...patch, rows } } })
  mesh(patch.rows)
  for (const bad of [[], [...patch.rows, ...patch.rows], [[0, [0, NaN, 0], null]], [[-1, null, [[1, 1]]]],
    [[0, null, [[1, 0.4], [1, 0.6]]]], [[1, null, [[0, 0.2]]]], [[0, null, [[0, 0.25], [1, 0.25], [2, 0.25], [3, 0.25]]]]])
    assert.throws(() => mesh(bad))
  assert.throws(() => validateArt({ ...empty, collision: {} }))
  assert.throws(() => reviewArt({ format: 'velthrain.direct/1', base: 'old', changes: {} }), /Stale/)
})

test('baked recovery samples protect release, finish and normalized phase', () => {
  validateArt({ ...empty, curves: { 4: linear } })
  const table = compileCurves({ 4: linear })[4]
  assert.equal(table.length, 129)
  for (const t of [0, 0.48, 0.49, 0.96, 1]) assert.equal(envelope(table, t), 0)
  assert.ok(Math.abs(envelope(table, 0.725) - 1) < 1e-6)
  for (const [i, field, value] of [[0, 0, 12], [0, 1, 1], [1, 1, 1.3], [1, 6, 'CONSTANT'], [2, 0, 105]]) {
    const bad = structuredClone(linear)
    bad[i][field] = value
    assert.throws(() => validateArt({ ...empty, curves: { 4: bad } }))
  }
  assert.throws(() => validateArt({ ...empty, curves: { 5: linear } }))
})

test('material nodes are bounded and cannot introduce shader source or additional samplers', () => {
  const graph = { actorCloth: { roughness: ['ADD', 0.35, ['MULTIPLY', 'FACING', 0.5]], tint: [0.8, 0.9, 1] } }
  validateArt({ ...empty, shaders: graph })
  assert.match(compileFinishes(graph).actorCloth, /if \(cloth > 0.5\)/)
  let deep = 1
  for (let i = 0; i < 6; i++) deep = ['ADD', deep, 1]
  for (const bad of [deep, 'uniform sampler2D x', ['DIVIDE', 1, 0], ['ADD', 'time', 1], NaN, -10])
    assert.throws(() => validateArt({ ...empty, shaders: { stone: { metallic: bad } } }))
  assert.throws(() => validateArt({ ...empty, shaders: { stone: { tint: [1, 0, 2] } } }))
})

test('a room correction preserves topology, normals format and unchanged surfaces', () => {
  const geo = new BoxGeometry()
  const { position, normal, uv } = geo.attributes
  const indices = geo.index, unchanged = normal.array.slice(12)
  const key = 'sample-room'
  const original = position.getX(0)
  shapes[key] = { rows: [[0, [original + 0.01, position.getY(0), position.getZ(0)], null]] }
  try {
    finishNow(shapeBatch(geo, key))
    assert.ok(position.getX(0) > original)
    assert.equal(geo.index, indices)
    assert.equal(geo.attributes.uv, uv)
    assert.equal(geo.attributes.normal, normal)
    assert.deepEqual(normal.array.slice(12), unchanged)
    assert.ok(normal.array.every(Number.isFinite))
  } finally { delete shapes[key] }
})

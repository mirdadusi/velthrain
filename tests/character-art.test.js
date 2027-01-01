import test from 'node:test'
import assert from 'node:assert/strict'
import { Bone, Quaternion } from 'three'
import { actionLayer, bakeActions } from '../src/render/actors/character-art.js'
import { validateAction, validateFace, validateGear, validateSurface } from '../tools/character-review.mjs'
import { checkSource } from '../tools/art-review.mjs'

const rig = 'a'.repeat(64)
const keys = [[0, 0, 0, 0, 25, 0, 'BEZIER'], [50, 0.3, 25, 0.3, 75, 0.3, 'BEZIER'],
  [100, 0, 75, 0, 100, 0, 'LINEAR']]
const action = { rig, tracks: [['head', 0, keys]] }
const identity = new Quaternion()

test('a spell keeps its early pose and the game can interrupt a keyed recovery', () => {
  const b = { head: new Bone() }
  const slots = bakeActions({ 'mage-Fireball': action })
  const apply = actionLayer(slots.mage, b, true)
  for (const extra of [{ frozen: true }, { dead: true }, { cast: 0.65 }, { spell: 0 }, { hit: 1 }]) {
    apply(1, 0, 0, { cast: 0.225, spell: 1, ...extra }, 0)
    assert.ok(b.head.quaternion.equals(identity))
  }
  for (const hz of [30, 60, 120]) {
    b.head.quaternion.identity()
    apply(hz / hz, 0, 0, { cast: 0.225, spell: 1 }, 0)
    assert.ok(Math.abs(b.head.rotation.x - 0.3) < 1e-6)
  }
})

test('pelvis is sampled before the foot solver and planted legs receive no rotation', () => {
  const b = { hips: new Bone(), leg1: new Bone(), 'leg-1': new Bone() }
  const clip = { tracks: Object.keys(b).map(k => [k, 0, keys]) }
  const apply = actionLayer(bakeActions({ 'mage-Run': clip }).mage, b, true)
  apply(1, Math.PI / 2, 1, {}, 0, true)
  assert.ok(b.hips.rotation.x > 0)
  assert.ok(b['leg-1'].quaternion.equals(identity))
  const hips = b.hips.quaternion.clone()
  apply(1, Math.PI / 2, 1, {}, 0)
  assert.ok(b.hips.quaternion.equals(hips))
  assert.ok(b.leg1.quaternion.equals(identity))
  assert.ok(b['leg-1'].rotation.x > 0)
})

test('reject unknown slots, joints, duplicate axes, incompatible rigs and invalid handles', () => {
  validateAction('mage-Run', action)
  assert.throws(() => validateAction('mage-Attack', action))
  for (const tracks of [[['root', 1, keys]], [['head', 3, keys]], [...action.tracks, ...action.tracks]])
    assert.throws(() => validateAction('mage-Run', { rig, tracks }))
  for (const [i, j, value] of [[0, 1, 0.1], [1, 1, 0.7], [0, 4, 42], [1, 3, 4], [1, 6, 'CONSTANT']]) {
    const changed = structuredClone(action)
    changed.tracks[0][2][i][j] = value
    assert.throws(() => validateAction('mage-Run', changed))
  }
  assert.throws(() => checkSource({ meshes: {}, curves: {}, shaders: {}, actions: { 'mage-Run': action } }), /Rig changed/)
})

test('shape keys are sparse, local and bounded', () => {
  const face = rows => validateFace('mageHead-1-0', { subject: { target: 'mage' }, base: rig, keys: { Blink: rows } })
  const row = [0, 0.01, 0, 0]
  face([row])
  for (const rows of [[row, row], [[0, NaN, 0, 0]], [[0, 0.024, 0.024, 0]], [[-1, 0, 0, 0]]])
    assert.throws(() => face(rows))
})

test('reject bad indices, invalid winding, missing grips and broken reduced meshes', () => {
  const points = [[0, 0.37, 0.25], [0.05, 0.37, 0.25], [0, 0.42, 0.25], [0, 0.37, 0.3]]
  const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]
  const item = { rig, points, indices, low: [...indices], tint: [1, 1, 1], metal: 0.5 }
  validateGear('badge0', item)
  assert.throws(() => validateGear('staff0', item), /shaft/)
  assert.throws(() => validateGear('badge0', { ...item, low: indices.slice(3) }))
  for (const bad of [[...indices].reverse(), [9, ...indices.slice(1)], [...indices, 0, 2, 1]])
    assert.throws(() => validateSurface(points, bad))
})

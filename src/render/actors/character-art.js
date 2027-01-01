// Named action curves are compiled in Vite. Native builders share the compiler
// with Blender studies. Only active data and sampling survive the build.
import { BufferAttribute, Euler, Quaternion } from 'three'
import source from '../art-edits.json' with { type: 'json' }
import { bakeActions } from '../art-sampling.js'
import { unpackActions, unpackGear, unpackFaces } from '../art-buffers.js'
export { bakeActions } from '../art-sampling.js'

export const library = typeof __VT_ACTIONS__ === 'undefined'
  ? source.actions && bakeActions(source.actions) : __VT_ACTIONS__ && unpackActions(__VT_ACTIONS__)
export const expressions = typeof __VT_FACE__ === 'undefined' ? source.expressions : __VT_FACE__ && unpackFaces(__VT_FACE__)
export const gear = typeof __VT_GEAR__ === 'undefined' ? source.equipment : __VT_GEAR__ && unpackGear(__VT_GEAR__)

const spells = ['Bolt', 'Fireball', 'Frost', 'Blink', 'Tempest']
const cycle = n => n - Math.floor(n)

// Resolve channels once. Blender XYZ local rotation corresponds to intrinsic
// ZYX in Three. Multiply a single delta per joint onto the procedural pose.
export function actionLayer(clips, bones, mage) {
  if (!clips) return
  const slots = {}
  let hips = false
  for (const [slot, tracks] of Object.entries(clips)) {
    const groups = new Map()
    for (const [name, axis, table] of tracks) {
      if (name === 'hips') hips = true
      if (!groups.has(name)) groups.set(name, {
        bone: bones[name], axes: [], lower: /^(leg|knee|foot)/.test(name), left: name.endsWith('-1'),
      })
      groups.get(name).axes[axis] = table
    }
    slots[slot] = [...groups.values()]
  }
  const angle = new Euler(0, 0, 0, 'ZYX'), q = new Quaternion()
  let u, i
  function read(table) {
    return table ? table[i] + (table[i + 1] - table[i]) * (u - i) : 0
  }
  function layer(time, stride, speed, params, fall, pelvis = false) {
    if (params.dead || params.frozen || fall > 0) return
    const run = cycle(stride / (Math.PI * 2))
    let clip, t, weight = 1
    if (params.hit > 0) {
      clip = slots.Hit
      t = 1 - params.hit
    } else if (params.cast > 0) {
      clip = mage ? slots[spells[params.spell]] : slots.Attack
      // The mage only authors follow-through, after the release pose.
      t = mage ? 1 - params.cast / 0.45 : 1 - params.cast
    } else if (params.jump > 0) {
      clip = slots.Jump
      t = params.jump
    } else if (params.talking) {
      clip = slots.Talk
      t = cycle(time / 4.87)
    } else if (speed > 0.01 && slots.Run) {
      clip = slots.Run
      t = run
      weight = speed
    } else {
      clip = slots.Idle
      t = cycle(time / 2)
      weight = 1 - speed
    }
    if (!clip || !(t > 0 && t < 1)) return
    u = t * 64
    i = u | 0
    for (let j = 0; j < clip.length; j++) {
      const { bone, axes, lower, left } = clip[j]
      if ((bone === bones.hips) !== pelvis) continue
      let gain = weight
      if (lower && !params.jump) {
        // Leave the entire support interval under the foot solver.
        const step = cycle(run + (left ? 0.5 : 0))
        if (step <= 0.5) continue
        gain *= speed * Math.sin((step - 0.5) * 2 * Math.PI)
      }
      angle.set(read(axes[0]) * gain, read(axes[1]) * gain, read(axes[2]) * gain)
      bone.quaternion.multiply(q.setFromEuler(angle))
    }
  }
  layer.hips = hips
  return layer
}

export function addExpressions(geometry, face) {
  if (!face) return
  geometry.morphTargetsRelative = true
  const targets = geometry.morphAttributes.position = []
  for (const [name, rows] of Object.entries(face.keys)) {
    const delta = new Float32Array(geometry.attributes.position.count * 3)
    for (const [id, x, y, z] of rows) delta.set([x, y, z], id * 3)
    const attr = new BufferAttribute(delta, 3)
    attr.name = name
    targets.push(attr)
  }
}

export function facePose(mesh, jaw, blink, attack) {
  const dict = mesh.morphTargetDictionary, weights = mesh.morphTargetInfluences
  if (!weights?.length) return
  if (dict.Speech != null) weights[dict.Speech] = Math.min(1, Math.max(0, jaw))
  if (dict.Blink != null) weights[dict.Blink] = blink
  if (dict.Cast != null) weights[dict.Cast] = attack
}

// Append a rigid surface to the one existing suit draw. Positions are local
// to the actual right hand or spine. The original effect marker never moves.
export function socketMesh(g, item, staff, distant = false) {
  const { points, indices, low, tint, metal } = item
  const joint = g.ids[staff ? 'hand1' : 'spine']
  const small = g.reduced || distant
  let faces = small ? low : indices
  let vertices = points
  if (small && low.length < indices.length) {
    // Drop unused high-detail points from independently built crowd suits.
    const remap = new Int32Array(points.length).fill(-1)
    vertices = []
    faces = low.map(i => {
      if (remap[i] < 0) remap[i] = vertices.push(points[i]) - 1
      return remap[i]
    })
  }
  const start = g.vertexCount
  g.reserve(Math.max(vertices.length, Math.ceil((g.indexCount + faces.length) / 6) - start))
  for (const [x, y, z] of vertices) {
    const v = g.vertexCount++, k = v * 4
    g.xyz.set([x + (staff ? 0.346 : 0), y + (staff ? 1.009 : 1.22), z + (staff ? 0.078 : 0)], v * 3)
    g.paint.set(tint, v * 3)
    g.finish.set([metal, 0, -1, -1], k)
    g.joints.set([joint, 0, 0, 0], k)
    g.weights.set([1, 0, 0, 0], k)
  }
  for (const index of faces) g.indices[g.indexCount++] = start + index
  // Compact indices reference the same vertex attributes as the full suit.
  const shape = staff ? 5 : 6
  g.patches.push(vertices.length, faces.length, shape)
  g.socketIndices ??= {}
  g.socketIndices[shape] = small ? faces : low
}

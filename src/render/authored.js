import { compileCurves, compileFinishes } from './art-sampling.js'
import { unpackShapes, unpackTables } from './art-buffers.js'
export { compileCurves, compileFinishes, sampleKeys } from './art-sampling.js'

// Native Node builders use the editable record. Vite supplies only the packed
// corrections, sampled curves and shader expressions needed by the build.
import source from './art-edits.json' with { type: 'json' }

export const shapes = typeof __VT_SHAPES__ === 'undefined' ? source.meshes : __VT_SHAPES__ && unpackShapes(__VT_SHAPES__)
export const curves = typeof __VT_CURVES__ === 'undefined' ? compileCurves(source.curves) : __VT_CURVES__ && unpackTables(__VT_CURVES__)
export const finishes = typeof __VT_FINISHES__ === 'undefined' ? compileFinishes(source.shaders) : __VT_FINISHES__

export function sculpt(suit, key) {
  if (typeof __VT_SHAPES__ === 'undefined') suit.artKey = key
  const patch = shapes[key]
  if (!patch) return
  // The cache owns one geometry per pattern. Correct the private scratch
  // arrays once, before normals, contact shelter and compact indices.
  for (const [i, position, weights] of patch.rows) {
    if (position) suit.xyz.set(position, i * 3)
    if (!weights) continue
    for (let j = 0; j < 4; j++) {
      suit.joints[i * 4 + j] = weights[j]?.[0] ?? 0
      suit.weights[i * 4 + j] = weights[j]?.[1] ?? 0
    }
  }
}

export function envelope(table, t) {
  if (t <= 0.49 || t >= 0.96) return 0
  const u = (t - 0.49) * (128 / 0.47)
  const i = Math.min(127, Math.floor(u))
  return table[i] + (table[i + 1] - table[i]) * (u - i)
}

export function shade(shader, code) {
  const anchor = '#include <lights_physical_fragment>'
  shader.fragmentShader = shader.fragmentShader.replace(anchor, code + anchor)
}

// A static correction touches only the selected vertices and their one-ring
// neighbours. Preserve authored template normals elsewhere and the packed
// Int16 layout. Spread scans over the existing region preparation slices.
export function* shapeBatch(g, key) {
  if (typeof __VT_SHAPES__ === 'undefined') g.userData.pattern = key
  const patch = shapes[key]
  if (!patch) return
  const p = g.attributes.position.array, index = g.index.array
  const moved = new Set(), sums = new Map()
  for (const [i, xyz] of patch.rows) {
    moved.add(i)
    p.set(xyz, i * 3)
  }
  for (let i = 0; i < index.length; i += 3) {
    if (i && i % 12288 === 0) yield
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (moved.has(a) || moved.has(b) || moved.has(c)) {
      for (let j = i; j < i + 3; j++) sums.set(index[j], [0, 0, 0])
    }
  }
  for (let i = 0; i < index.length; i += 3) {
    if (i && i % 12288 === 0) yield
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3
    if (!sums.has(index[i]) && !sums.has(index[i + 1]) && !sums.has(index[i + 2])) continue
    const x = p[c] - p[b], y = p[c + 1] - p[b + 1], z = p[c + 2] - p[b + 2]
    const u = p[a] - p[b], v = p[a + 1] - p[b + 1], w = p[a + 2] - p[b + 2]
    for (let j = i; j < i + 3; j++) {
      const n = sums.get(index[j])
      if (n) {
        n[0] += y * w - z * v
        n[1] += z * u - x * w
        n[2] += x * v - y * u
      }
    }
  }
  for (const [id, [x, y, z]] of sums) {
    const length = Math.hypot(x, y, z)
    if (length) g.attributes.normal.setXYZ(id, x / length, y / length, z / length)
  }
}

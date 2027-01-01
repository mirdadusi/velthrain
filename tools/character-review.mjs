// Validation and simplification stay in the local tools. Never ship this module.
import { readFileSync } from 'node:fs'

const need = (condition, message) => { if (!condition) throw Error(message) }
const range = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi
const list = (a, lo, hi = lo) => Array.isArray(a) && range(a.length, lo, hi)
const vector = (a, lo, hi) => list(a, 3) && a.every(v => range(v, lo, hi))
const hash = h => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h)
const exact = (a, keys) => a && Object.keys(a).sort().join() === keys
const body = /^(hips|spine|head|(leg|knee|foot|arm|elbow|hand)-?1)$/

export function validateAction(key, action) {
  const match = /^(mage|knight|warden|archer|resident)-(Idle|Run|Talk|Hit|Jump|Attack|Bolt|Fireball|Frost|Blink|Tempest)$/.exec(key)
  need(match && exact(action, 'rig,tracks') && hash(action.rig) && list(action.tracks, 1, 45), 'Unknown action or rig')
  const [, role, slot] = match
  need(['Idle', 'Run', 'Hit'].includes(slot) || (role === 'mage' ? slot !== 'Attack'
    : role === 'resident' ? slot === 'Talk' : slot === 'Attack'), 'Unsupported action slot')
  const seen = new Set()
  for (const track of action.tracks) {
    need(list(track, 3), 'Malformed joint track')
    const [bone, axis, keys] = track
    need(typeof bone === 'string' && body.test(bone) && [0, 1, 2].includes(axis) &&
      !seen.has(bone + ':' + axis) && list(keys, 2, 48), 'Unknown or duplicate bone channel')
    seen.add(bone + ':' + axis)
    for (const [i, k] of keys.entries()) {
      need(list(k, 7) && k.slice(0, 6).every(Number.isFinite) && range(k[1], -0.65, 0.65) &&
        ['BEZIER', 'LINEAR'].includes(k[6]), 'Use linear or Bézier rotations up to 0.65 radians')
      if (!i) continue
      const a = keys[i - 1]
      need(k[0] - a[0] >= 1, 'Separate action keys by at least one frame')
      if (a[6] === 'BEZIER') need(range(a[4], a[0], k[2]) && k[2] <= k[0] &&
        range(a[5], -0.65, 0.65) && range(k[3], -0.65, 0.65), 'Keep action handles ordered and bounded')
    }
    need(keys[0][0] === 0 && keys.at(-1)[0] === 100 && !keys[0][1] && !keys.at(-1)[1],
      'Return every rotation to zero at frames 0 and 100')
  }
}

export function validateFace(name, face) {
  need(/^mageHead-[01]-[01](-elf|-dwarf)?$/.test(name) && exact(face, 'base,keys,subject') &&
    hash(face.base) && face.subject.target === 'mage' && Object.keys(face.keys).length, 'Unknown face')
  for (const [key, rows] of Object.entries(face.keys)) {
    need(['Blink', 'Speech', 'Cast'].includes(key) && list(rows, 1, 2048), 'Unknown or oversized facial key')
    let last = -1
    for (const row of rows) {
      need(list(row, 4) && Number.isInteger(row[0]) && row[0] > last &&
        row.slice(1).every(Number.isFinite) && Math.hypot(...row.slice(1)) <= 0.025, 'Invalid face delta or vertex ID')
      last = row[0]
    }
  }
}

// Check both LODs. A consistently wound, closed two-manifold has one
// reverse edge for each half edge and one circular fan at each used vertex.
export function validateSurface(points, indices, sparse = false) {
  need(list(indices, 12, 12288) && indices.length % 3 === 0, 'Open surface or invalid equipment triangle count')
  const fans = new Map()
  function link(a, b, c) {
    if (!fans.has(a)) fans.set(a, new Map())
    const fan = fans.get(a)
    need(!fan.has(b), 'Repeated edge or inconsistent winding')
    fan.set(b, c)
  }
  let volume = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    need([a, b, c].every(v => Number.isInteger(v) && v >= 0 && v < points.length), 'Unknown equipment vertex')
    const p = points[a], q = points[b], r = points[c]
    const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2]
    const u = r[0] - p[0], v = r[1] - p[1], w = r[2] - p[2]
    const n = [y * w - z * v, z * u - x * w, x * v - y * u]
    need(Math.hypot(...n) > 1e-9, 'Degenerate equipment triangle')
    volume += p[0] * n[0] + p[1] * n[1] + p[2] * n[2]
    link(a, b, c)
    link(b, c, a)
    link(c, a, b)
  }
  need(sparse || fans.size === points.length, 'Remove unused equipment vertices')
  for (const fan of fans.values()) {
    const first = fan.keys().next().value
    let at = first
    do {
      const next = fan.get(at)
      need(fan.delete(at), 'Open or invalid equipment edge')
      at = next
    } while (at !== first)
    need(!fan.size, 'Non-manifold equipment vertex')
  }
  need(volume > 1e-9, 'Recalculate equipment normals outside')
  return [...fans.keys()].map(id => points[id])
}

function fit(points, staff, mesh, indices) {
  if (staff) {
    // At least one edge must cross the grip plane near the palm, even
    // after simplification. Merely having points above and below is unsafe.
    let grip = false
    for (let i = 0; i < indices.length; i++) {
      const a = mesh[indices[i]], b = mesh[indices[i % 3 === 2 ? i - 2 : i + 1]]
      if (a[1] > 0 || b[1] <= 0) continue
      const t = -a[1] / (b[1] - a[1])
      if (Math.hypot(a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2]) - 0.022) <= 0.08) grip = true
    }
    need(grip && points.every(([x, y, z]) => range(y, -1.13, 1.36) && Math.hypot(x, z - 0.022) <= 0.38) &&
      points.some(p => p[1] < -0.45) && points.some(([x, y, z]) => Math.hypot(x, y - 1.095, z - 0.022) < 0.16),
    'Keep the shaft and crown aligned to the hand and spell origin')
  } else need(points.every(([x, y, z]) => Math.hypot(x, y - 0.37, z - 0.25) < 0.24), 'Keep the badge near the chest')
}

export function validateGear(name, item) {
  need(/^(staff|badge)[0-7]$/.test(name) && exact(item, 'indices,low,metal,points,rig,tint') &&
    hash(item.rig) && vector(item.tint, 0, 1) && range(item.metal, 0, 1) && list(item.points, 4, 2048) &&
    item.points.every(p => vector(p, -2, 2)) && item.low.length <= item.indices.length, 'Invalid equipment record')
  for (const indices of [item.indices, item.low])
    fit(validateSurface(item.points, indices, indices === item.low), name.startsWith('staff'), item.points, indices)
}

if (import.meta.main) {
  const { points, indices, staff } = JSON.parse(readFileSync(0))
  fit(validateSurface(points, indices), staff, points, indices)
  const { MeshoptSimplifier } = await import('three/addons/libs/meshopt_simplifier.module.js')
  await MeshoptSimplifier.ready
  let low = indices
  for (const ratio of [0.35, 0.6, 0.8]) {
    const [candidate] = MeshoptSimplifier.simplify(new Uint32Array(indices), new Float32Array(points.flat()),
      3, Math.max(12, Math.floor(indices.length * ratio / 3) * 3), 0.025)
    try {
      fit(validateSurface(points, [...candidate], true), staff, points, candidate)
      low = [...candidate]
      break
    } catch { /* Retry more conservatively or keep the validated full surface. */ }
  }
  console.log(JSON.stringify(low))
}

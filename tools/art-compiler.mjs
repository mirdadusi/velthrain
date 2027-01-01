// Inputs are validated by art-review before every build, including cache hits.
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, mkdirSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { bakeActions, bakeTimelines, compileCurves, compileFinishes } from '../src/render/art-sampling.js'

const names = { actions: 'ACTIONS', equipment: 'GEAR', expressions: 'FACE', meshes: 'SHAPES',
  curves: 'CURVES', shaders: 'FINISHES', layouts: 'LAYOUTS', tiles: 'TILES', grounds: 'GROUNDS', timelines: 'TIMELINES' }
const digest = value => createHash('sha256').update(value).digest('hex')
const bytes = value => Buffer.byteLength(JSON.stringify(value))
const rowSize = ([, xyz, weights]) => 2 + (xyz ? 3 : 0) + 2 * (weights?.length ?? 0)
const count = item => Object.keys(item).length

// Peak single-subject numeric payload or conservative static geometry estimate.
// Runtime allocations belonging to the original model are measured in the browser.
const costs = {
  actions: a => [260 * a.tracks.length, 12288, a.tracks.length, 45, 'axes'],
  timelines: a => [404 * count(a), 1616, count(a), 4, 'channels'],
  curves: () => [516, 516, 1, 1, 'channel'],
  expressions: a => {
    const n = Object.values(a.keys).reduce((n, rows) => n + rows.length, 0)
    return [16 * n, 98304, n, 6144, 'deltas']
  },
  meshes: a => [4 * a.rows.reduce((n, r) => n + rowSize(r), 0), 131072, a.rows.length, 4096, 'vertices'],
  equipment: a => [12 * a.points.length + 2 * (a.indices.length + a.low.length), 65536, a.indices.length / 3, 4096, 'triangles'],
  grounds: a => [bytes(a), 81920, a.length, 1521, 'points'],
  tiles: a => [a.pixels ? 21844 : 0, 21844, a.pixels ? 1 : 0, 1, 'new map'],
  shaders: a => [bytes(a), 2048, count(a), 3, 'outputs'],
  layouts: a => {
    const lamps = a.filter(r => r[0] === 'light').length
    // A merged box uses 24 vertices × 30 bytes and up to 36 Uint32 indices.
    return [(a.length - lamps) * 864, 41472, a.length, 48, 'modules']
  },
}

export function artCosts(art) {
  const report = {}
  for (const [family, entries] of Object.entries(art)) {
    for (const [key, item] of Object.entries(entries)) {
      const [size, limit, work, maximum, unit] = costs[family](item)
      const id = family + '/' + key
      if (size > limit || work > maximum) throw Error(id + ' exceeds asset budget · ' +
        size + '/' + limit + ' bytes · ' + work + '/' + maximum + ' ' + unit)
      report[id] = { size, limit, work, maximum, unit }
    }
  }
  return report
}

function binary(values, index = false) {
  const n = index ? 2 : 4
  const buffer = Buffer.alloc(values.length * n)
  for (let i = 0; i < values.length; i++) {
    if (index) buffer.writeUInt16LE(values[i], i * n)
    else buffer.writeFloatLE(values[i], i * n)
  }
  return buffer.toString('base64')
}
// The action compiler already rounds to millionths. Three signed bytes per
// difference cover even a full-range jump. Decode to random-access Float32.
function deltas(values) {
  const buffer = Buffer.alloc(values.length * 3)
  let last = 0
  for (let i = 0; i < values.length; i++) {
    const next = Math.round(values[i] * 1e6)
    buffer.writeIntLE(next - last, i * 3, 3)
    last = next
  }
  return buffer.toString('base64')
}
const tables = group => Object.fromEntries(Object.entries(group).map(([k, a]) => [k, deltas(a)]))

function pack(family, key, item) {
  switch (family) {
    case 'actions': {
      const [role, slot] = key.split('-')
      return bakeActions({ [key]: item })[role][slot].map(([name, axis, table]) => [name, axis, deltas(table)])
    }
    case 'curves': return deltas(compileCurves({ [key]: item })[key])
    case 'timelines': return tables(bakeTimelines({ [key]: item })[key])
    case 'shaders': return compileFinishes({ [key]: item })[key]
    case 'equipment': return { points: binary(item.points.flat()), indices: binary(item.indices, true),
      low: binary(item.low, true), tint: item.tint, metal: item.metal }
    case 'expressions': return { keys: Object.fromEntries(Object.entries(item.keys).map(([name, rows]) =>
      [name, binary(rows.flat())])) }
    case 'meshes': {
      const data = []
      for (const [id, point, weights] of item.rows) {
        data.push(id, (point ? 4 : 0) + (weights?.length ?? 0))
        if (point) data.push(...point)
        if (weights) for (const [joint, weight] of weights) data.push(joint, weight)
      }
      return binary(data)
    }
    default: return item
  }
}

export function compileArt(art, previous = {}, revision = 'memory') {
  const data = {}, cache = {}, changed = []
  for (const [family, entries] of Object.entries(art)) {
    for (const [key, item] of Object.entries(entries)) {
      const id = family + '/' + key
      const hash = digest(JSON.stringify([revision, id, item]))
      const old = previous?.[id]
      let value
      if (old?.hash === hash && old.check === digest(hash + JSON.stringify(old.value))) value = old.value
      else {
        changed.push(id)
        value = pack(family, key, item)
      }
      cache[id] = { hash, value, check: digest(hash + JSON.stringify(value)) }
      const target = data[family] ??= {}
      if (family === 'actions') {
        const [role, slot] = key.split('-')
        const clips = target[role] ??= {}
        clips[slot] = value
      } else target[key] = value
    }
  }
  return { data, cache, changed }
}

export function compileLocal(art, root) {
  if (!Object.values(art).some(count) || process.env.CI) return compileArt(art)
  const dir = join(root, '.velthrain', 'art-compiler')
  const file = join(dir, 'subjects.json')
  const revision = ['tools/art-compiler.mjs', 'src/render/art-sampling.js', 'src/render/art-buffers.js']
    .map(name => digest(readFileSync(join(root, name)))).join('')
  let previous
  try { previous = JSON.parse(readFileSync(file, 'utf8')) } catch { /* cold, interrupted or unavailable */ }
  const result = compileArt(art, previous, revision)
  if (result.changed.length || count(previous ?? {}) !== count(result.cache)) {
    const temp = join(dir, randomUUID() + '.tmp')
    try {
      mkdirSync(dir, { recursive: true })
      writeFileSync(temp, JSON.stringify(result.cache), { flag: 'wx', mode: 0o600 })
      renameSync(temp, file)
    } catch {
      // Read-only builds must still work. Leave the last complete cache alone.
      try { rmSync(temp, { force: true }) } catch { /* directory unavailable */ }
    }
  }
  return result
}

export function defines(data) {
  return Object.fromEntries(Object.entries(names).map(([family, name]) =>
    ['__VT_' + name + '__', JSON.stringify(data[family] ?? null)]))
}

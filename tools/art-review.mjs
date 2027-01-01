import { artCosts } from './art-compiler.mjs'
import { validateWorld } from './world-review.mjs'
import { validateAction, validateFace, validateGear } from './character-review.mjs'
// Offline only. One transaction across the pattern, curve and material records.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, lstatSync, writeFileSync, renameSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('../src/render/art-edits.json', import.meta.url))
const preview = fileURLToPath(new URL('./visual-preview.mjs', import.meta.url))
const numbers = fileURLToPath(new URL('../src/render/visual-values.json', import.meta.url))
const surfaces = ['stone', 'wood', 'roof', 'plaster', 'tile', 'cobble', 'cloth', 'banner', 'metal', 'dark', 'actorCloth']
const categories = ['meshes', 'curves', 'shaders', 'actions', 'expressions', 'equipment', 'tiles', 'layouts', 'grounds', 'timelines']
const record = v => v && typeof v === 'object' && !Array.isArray(v)
const exact = (v, keys) => record(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k))
const inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
const tuple = (v, n) => Array.isArray(v) && v.length === n
function requireArt(test, message) {
  if (!test) throw Error(message)
}

function validateCurve(keys) {
  requireArt(Array.isArray(keys) && inRange(keys.length, 3, 24), 'Use 3 to 24 recovery keys')
  for (const [i, k] of keys.entries()) {
    requireArt(tuple(k, 7) && k.slice(0, 6).every(Number.isFinite) &&
      ['BEZIER', 'LINEAR'].includes(k[6]) && inRange(k[1], 0, 1.25), 'Invalid recovery key')
    if (!i) continue
    const a = keys[i - 1]
    requireArt(k[0] - a[0] >= 1, 'Keep keys at least 1% apart')
    if (a[6] === 'BEZIER') {
      requireArt(inRange(a[4], a[0], k[2]) && k[2] <= k[0] && inRange(a[5], 0, 1.25) &&
        inRange(k[3], 0, 1.25), 'Keep Bézier handles ordered within the interval and amplitude limits')
    }
  }
  requireArt(keys[0][0] === 49 && keys.at(-1)[0] === 96 && keys[0][1] === 0 && keys.at(-1)[1] === 0,
    'Recovery must start and finish at zero on frames 49 and 96')
}

function validateGraph(graph) {
  const keys = Object.keys(graph)
  requireArt(record(graph) && keys.length && keys.every(k => ['roughness', 'metallic', 'tint'].includes(k)),
    'Expected roughness, metallic or tint')
  let operations = 0
  function visit(n, depth) {
    if (n === 'FACING' || inRange(n, depth ? -2 : 0, depth ? 2 : 1)) return
    if (tuple(n, 2) && n[0] === 'VALUE' && inRange(n[1], -2, 2)) return
    requireArt(tuple(n, 3) && ['MULTIPLY', 'ADD', 'SUBTRACT', 'MINIMUM', 'MAXIMUM'].includes(n[0])
      && depth < 5 && ++operations <= 12, 'Unsupported or oversized shader graph')
    visit(n[1], depth + 1)
    visit(n[2], depth + 1)
  }
  for (const key of keys) {
    if (key === 'tint') requireArt(tuple(graph.tint, 3) && graph.tint.every(c => inRange(c, 0, 1)), 'Invalid linear RGB tint')
    else visit(graph[key], 0)
  }
}

function validateSubject(s) {
  requireArt(exact(s, ['target', 'form', 'weapon', 'armor', 'portrait']) && typeof s.form === 'string' &&
    /^(Human|Elf|Dwarf)(Woman|Man)$/.test(s.form) && typeof s.portrait === 'boolean' &&
    typeof s.target === 'string' && /^[a-zA-Z0-9]{1,60}$/.test(s.target) &&
    [s.weapon, s.armor].every(v => Number.isInteger(v) && inRange(v, 0, 7)), 'Invalid pattern selection')
}

function validatePattern(name, patch) {
  requireArt(/^[a-zA-Z0-9-]{1,100}$/.test(name) && exact(patch, ['base', 'subject', 'rows']) &&
    typeof patch.base === 'string' && /^[a-f0-9]{64}$/.test(patch.base), 'Invalid pattern revision')
  validateSubject(patch.subject)
  requireArt(Array.isArray(patch.rows) && inRange(patch.rows.length, 1, 4096), 'Use 1 to 4096 corrected vertices per pattern')
  let last = -1
  for (const row of patch.rows) {
    requireArt(tuple(row, 3) && Number.isInteger(row[0]) && row[0] > last && (row[1] || row[2]), 'Unordered or duplicate vertex')
    const [index, position, weights] = row
    last = index
    if (position !== null) requireArt(tuple(position, 3) && position.every(Number.isFinite), 'Invalid bind position')
    if (weights === null) continue
    requireArt(Array.isArray(weights) && inRange(weights.length, 1, 3) &&
      weights.every(w => tuple(w, 2) && Number.isInteger(w[0]) && w[0] >= 0 && inRange(w[1], 1e-8, 1)) &&
      new Set(weights.map(w => w[0])).size === weights.length &&
      Math.abs(weights.reduce((sum, w) => sum + w[1], 0) - 1) < 0.000001, 'Use one to three distinct, normalized weights')
  }
}

export function validateArt(art) {
  requireArt(record(art) && categories.slice(0, 3).every(k => record(art[k])) &&
    Object.keys(art).every(k => categories.includes(k) && record(art[k])), 'Invalid art record')
  validateWorld(art)
  for (const [k, item] of Object.entries(art.actions ?? {})) validateAction(k, item)
  requireArt(Object.values(art.actions ?? {}).reduce((n, a) => n + a.tracks.length, 0) <= 192,
    'Action library exceeds 192 active channels')
  for (const [k, item] of Object.entries(art.equipment ?? {})) validateGear(k, item)
  for (const [k, item] of Object.entries(art.expressions ?? {})) {
    validateFace(k, item)
    validateSubject(item.subject)
  }
  for (const [spell, keys] of Object.entries(art.curves)) {
    requireArt(/^[0-4]$/.test(spell), 'Unknown spell')
    validateCurve(keys)
  }
  for (const [material, graph] of Object.entries(art.shaders)) {
    requireArt(surfaces.includes(material), 'Unknown material')
    validateGraph(graph)
  }
  requireArt(Object.keys(art.meshes).length <= 32 && JSON.stringify(art).length <= 512 * 1024, 'Art record exceeds budget')
  for (const [key, patch] of Object.entries(art.meshes)) validatePattern(key, patch)
  artCosts(art)
}

export function checkSource(art) {
  validateArt(art)
  const rigs = {}
  for (const [k, item] of [...Object.entries(art.actions ?? {}), ...Object.entries(art.equipment ?? {})]) {
    const role = k.includes('-') ? k.split('-')[0] : 'mage'
    rigs[role] ??= execFileSync(process.execPath, [preview, '--rig', role], { timeout: 30000 }).toString().trim()
    requireArt(item.rig === rigs[role], 'Rig changed. Reopen ' + k)
  }
  for (const [pattern, patch] of [...Object.entries(art.meshes), ...Object.entries(art.expressions ?? {})]) {
    const result = execFileSync(process.execPath, [preview, '--verify'], {
      input: JSON.stringify({ pattern, patch, layouts: art.layouts ?? {}, equipment: art.equipment ?? {} }), timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'],
    })
    requireArt(result.toString().trim() === 'ok', 'Source pattern check failed')
  }
}

function state() {
  const text = readFileSync(file, 'utf8')
  const values = readFileSync(numbers, 'utf8')
  return { base: createHash('sha256').update(text).update(values).digest('hex'),
    art: JSON.parse(text), values: JSON.parse(values) }
}

export function reviewArt(request, write = false) {
  const current = state()
  requireArt(exact(request, ['format', 'base', 'changes']) && request.format === 'velthrain.direct/1' &&
    request.base === current.base, 'Stale or unknown proposal. Open a fresh editing scene.')
  const art = current.art
  requireArt(record(request.changes), 'Invalid changes')
  const summary = []
  for (const [family, entries] of Object.entries(request.changes)) {
    requireArt(categories.includes(family) && record(entries), 'Unknown art family')
    art[family] ??= {}
    for (const [name, value] of Object.entries(entries)) {
      requireArt(/^[a-zA-Z0-9-]+$/.test(name), 'Invalid target')
      if (value === null) {
        requireArt(Object.hasOwn(art[family], name), 'Unknown reset target')
        delete art[family][name]
      } else art[family][name] = value
      summary.push([family, name, value === null ? 'reset' : family === 'meshes'
        ? { vertices: value.rows?.length, example: value.rows?.[0] } : value])
    }
  }
  requireArt(summary.length, 'Empty proposal')
  checkSource(art)
  if (write) {
    const staged = file + '.review'
    const text = JSON.stringify(art, null, 2) + '\n'
    writeFileSync(staged, text, { flag: 'wx' })
    try {
      requireArt(!lstatSync(file).isSymbolicLink() && state().base === current.base, 'Changed during review')
      renameSync(staged, file)
    } catch (error) {
      unlinkSync(staged)
      throw error
    }
  }
  return summary
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  try {
    if (args.length === 1 && args[0] === '--check') checkSource(state().art)
    else if (args.length === 1 && args[0] === '--costs') {
      const { art } = state()
      validateArt(art)
      console.log(JSON.stringify(artCosts(art)))
    }
    else if (args.length === 1 && args[0] === '--state') console.log(JSON.stringify(state()))
    else {
      const write = args.at(-1) === '--apply'
      if (write) args.pop()
      requireArt(args.length && (!args.includes('--stdin') || (!write && args.length === 1)), 'Choose proposal files')
      const requests = args.map(name => JSON.parse(readFileSync(name === '--stdin' ? 0 : name, 'utf8')))
      const first = requests.shift()
      for (const other of requests) {
        requireArt(exact(other, ['format', 'base', 'changes']) && other.format === first.format &&
          other.base === first.base && record(other.changes), 'Proposals must share a revision')
        for (const [family, entries] of Object.entries(other.changes)) {
          requireArt(categories.includes(family) && record(entries), 'Unknown art family')
          const group = first.changes[family] ??= {}
          for (const [name, value] of Object.entries(entries)) {
            requireArt(/^[a-zA-Z0-9-]+$/.test(name) && !Object.hasOwn(group, name), 'Overlapping proposals')
            group[name] = value
          }
        }
      }
      const summary = reviewArt(first, write)
      console.log(write ? 'Applied' : 'Review only', JSON.stringify(summary))
    }
  } catch (error) {
    console.error('Error:', error.stderr?.toString() || error.message)
    process.exitCode = 1
  }
}

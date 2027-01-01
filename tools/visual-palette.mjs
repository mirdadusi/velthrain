// The literal in the drawing routine stays authoritative. A proposal addresses
// one revision of one local file. No source text or paths are accepted as edits.
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseAst } from 'vite'
import { walk } from './visual-bindings.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const digest = text => createHash('sha256').update(text).digest('hex')
const hex = /^[0-9a-f]{6}$/i

function sources() {
  return ['render', 'expeditions', 'client'].flatMap(dir => {
    const prefix = 'src/' + dir + '/'
    return readdirSync(resolve(root, prefix), { recursive: true, withFileTypes: true })
      .filter(f => f.isFile() && (/\.css$/.test(f.name) || (dir !== 'client' && /\.js$/.test(f.name))
        || /(?:chart|map|plate|ink-marks)\.js$/.test(f.name)))
      .map(f => relative(root, resolve(f.parentPath, f.name)).split(sep).join('/'))
  }).filter(file => !['src/expeditions/abyss/abyss-plan.js', 'src/expeditions/rifts/rifts.js'].includes(file)).sort()
}

export function swatches(text, css = false) {
  const result = []
  function add(at, label) {
    const color = text.slice(at, at + 6)
    if (!hex.test(color)) throw Error('Unexpected colour token')
    const line = text.slice(0, at).split('\n').length
    result.push({ at, line, label, color })
  }
  if (css) {
    // Limit this to six-digit values in declarations, outside comments and strings.
    const tokens = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)|([\w-]+)\s*:|[;{}]|#([\da-f]{6})(?![\w-])/gi
    let property
    for (const match of text.matchAll(tokens)) {
      const [token, name, color] = match
      if (name) property = name
      if (';{}'.includes(token)) property = undefined
      if (property && color) add(match.index + 1, property)
    }
  } else {
    const tree = parseAst(text)
    let scope
    walk(tree, (n, parent) => {
      if (parent === tree) {
        const statement = n.declaration ?? n
        scope = statement.id?.name ?? statement.declarations?.[0]?.id?.name ?? 'Module'
      }
      if (n.type !== 'Literal') return
      const token = text.slice(n.start, n.end)
      if (!/^(?:0x[\da-f]{6}|['"]#[\da-f]{6}['"])$/i.test(token)) return
      if (['BinaryExpression', 'SwitchCase'].includes(parent.type) || parent.key === n) return
      const label = parent.key?.name ?? parent.id?.name ?? parent.callee?.property?.name ?? scope
      add(n.start + 2, label)
    })
  }
  return result
}

export function palette(name) {
  const files = sources()
  if (name !== undefined && !files.includes(name)) throw Error('Unknown palette file')
  const result = {}
  for (const file of name ? [name] : files) {
    const path = resolve(root, file)
    if (realpathSync(path) !== resolve(realpathSync(root), file)) throw Error('Unexpected palette path')
    const text = readFileSync(path, 'utf8')
    if (!/(0x|#)[\da-f]{6}/i.test(text)) continue
    const colors = swatches(text, file.endsWith('.css'))
    if (colors.length) result[file] = { base: digest(text), colors }
  }
  return result
}

export function recolor(text, request) {
  if (Object.keys(request).sort().join() !== 'base,changes,file,format' ||
      typeof request.file !== 'string' || request.format !== 'velthrain.palette/1' || digest(text) !== request.base)
    throw Error('Palette changed. Reload this file and reapply the intended colour.')
  const tokens = new Map(swatches(text, request.file.endsWith('.css')).map(c => [c.at, c.color]))
  if (!Array.isArray(request.changes) || !request.changes.length) throw Error('Expected colour changes')
  for (const change of request.changes) {
    if (Object.keys(change).sort().join() !== 'at,from,to') throw Error('Unsupported colour field')
    const { at, from, to } = change
    if (!Number.isInteger(at) || !tokens.has(at) || tokens.get(at) !== from ||
        typeof to !== 'string' || !hex.test(to)) throw Error('Invalid or duplicate colour change')
    tokens.delete(at)
    text = text.slice(0, at) + to + text.slice(at + 6)
  }
  return text
}

export function reviewPalette(request, write = false) {
  if (typeof request?.file !== 'string') throw Error('Missing palette file')
  const entry = palette(request.file)[request.file]
  if (!entry || entry.base !== request.base) throw Error('Stale palette. Reload the file first.')
  const path = resolve(root, request.file)
  const original = readFileSync(path, 'utf8')
  const next = recolor(original, request)
  const rows = request.changes.map(c => {
    const { line, label } = entry.colors.find(row => row.at === c.at)
    return { line, label, from: c.from, to: c.to }
  })
  if (write && original !== next) {
    const temp = path + '.visual-review'
    writeFileSync(temp, next, { flag: 'wx', mode: lstatSync(path).mode })
    try {
      if (lstatSync(path).isSymbolicLink() || readFileSync(path, 'utf8') !== original)
        throw Error('Source changed during review')
      renameSync(temp, path)
    } catch (error) {
      unlinkSync(temp)
      throw error
    }
  }
  return { path, next, rows }
}

if (import.meta.main) {
  const [file, option] = process.argv.slice(2)
  if (file === '--catalog') console.log(JSON.stringify(palette()))
  else {
    const request = JSON.parse(readFileSync(file, 'utf8'))
    const { rows } = reviewPalette(request, option === '--apply')
    console.log(option === '--apply' ? 'Applied' : 'Review only', request.file)
    console.table(rows)
  }
}

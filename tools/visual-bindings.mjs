// Build and authoring tools only. Node fixtures read the source record natively.
import { parseAst } from 'vite'
import limits from './visual-ranges.json' with { type: 'json' }

export function validateVisuals(values) {
  if (Object.keys(values).length !== Object.keys(limits).length)
    throw Error('Visual fields and ranges differ')
  for (const [key, [, , low, high]] of Object.entries(limits)) {
    const v = values[key]
    if (!Number.isFinite(v) || v < low || v > high || Math.round(v * 1000) / 1000 !== v)
      throw Error(`Invalid ${key}: expected ${low} through ${high} with at most three decimals`)
  }
  return values
}

export function walk(node, visit, parent) {
  if (!node?.type || visit(node, parent) === false) return
  for (const child of Object.values(node)) {
    if (Array.isArray(child)) {
      for (const item of child) walk(item, visit, node)
    } else if (child?.type) walk(child, visit, node)
  }
}

// Only replace direct, named reads of the local visual record. Avoid rewriting
// strings, comments, other objects, computed expressions or shadowed bindings.
export function inlineVisuals(code, values, fields = new Set()) {
  if (!code.includes('visual-values.json')) return
  const tree = parseAst(code)
  const source = tree.body.find(n => n.type === 'ImportDeclaration' && n.source.value.endsWith('/visual-values.json'))
  if (!source) return
  if (source.specifiers.length !== 1 || source.specifiers[0].local.name !== 'artValues')
    throw Error('Use the artValues default import for visual settings')
  const edits = []
  walk(tree, (n, parent) => {
    if (n === source) {
      edits.push([n.start, n.end, ''])
      return false
    }
    if (n.type === 'Identifier' && n.name === 'artValues') throw Error('Use a static artValues.field')
    if (n.type !== 'MemberExpression' || n.object.name !== 'artValues') return
    const key = n.property.name
    if (n.computed || !Object.hasOwn(limits, key) || (parent.type === 'AssignmentExpression' && parent.left === n) || parent.type === 'UpdateExpression')
      throw Error('Invalid visual field: ' + key)
    fields.add(key)
    edits.push([n.start, n.end, '(' + values[key] + ')'])
    return false
  })
  for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0]))
    code = code.slice(0, start) + replacement + code.slice(end)
  return code
}

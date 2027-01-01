// Pure authoring transforms for the offline compiler and native studies.
function cubic(a, b, c, d, t) {
  const u = 1 - t
  return u * u * u * a + 3 * t * u * (u * b + t * c) + t * t * t * d
}

// Blender keys store frame, value, left x/y, right x/y, interpolation.
// Time is monotone. Invert x at build time, outside the animation loop.
export function compileCurves(input) {
  const tables = {}
  for (const [name, keys] of Object.entries(input)) {
    tables[name] = sampleKeys(keys, 49, 47, 128)
  }
  return tables
}

export function sampleKeys(keys, start, span, count) {
  const table = []
  let j = 1
  for (let i = 0; i <= count; i++) {
    const x = start + span * i / count
    while (j < keys.length - 1 && x > keys[j][0]) j++
    const a = keys[j - 1], b = keys[j]
    if (a[6] === 'LINEAR') table.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))
    else {
      let low = 0, high = 1
      for (let s = 0; s < 22; s++) {
        const t = (low + high) / 2
        if (cubic(a[0], a[4], b[2], b[0], t) < x) low = t
        else high = t
      }
      table.push(+cubic(a[1], a[5], b[3], b[1], (low + high) / 2).toFixed(6))
    }
  }
  table[0] = table[count] = 0
  return table
}

function expression(node) {
  if (typeof node === 'number' && Number.isFinite(node)) return node.toFixed(5)
  if (node === 'FACING') return '(1.0-abs(dot(normal,normalize(vViewPosition))))'
  const [op, left, right] = node
  if (op === 'VALUE') return expression(left)
  const a = expression(left), b = expression(right)
  switch (op) {
    case 'ADD': return '(' + a + '+' + b + ')'
    case 'SUBTRACT': return '(' + a + '-(' + b + '))'
    case 'MULTIPLY': return '(' + a + '*' + b + ')'
    case 'MINIMUM': return 'min(' + a + ',' + b + ')'
    case 'MAXIMUM': return 'max(' + a + ',' + b + ')'
    default: throw Error('Unsupported material node')
  }
}

export function compileFinishes(graphs) {
  const result = {}
  for (const [key, graph] of Object.entries(graphs)) {
    let code = ''
    if (graph.tint) code += 'diffuseColor.rgb *= vec3(' + graph.tint.map(expression).join(',') + ');\n'
    if (graph.roughness != null) code += 'roughnessFactor = clamp(' + expression(graph.roughness) + ',0.055,1.0);\n'
    if (graph.metallic != null) code += 'metalnessFactor = clamp(' + expression(graph.metallic) + ',0.0,1.0);\n'
    result[key] = key === 'actorCloth' ? 'if (cloth > 0.5) {\n' + code + '}\n' : code
  }
  return result
}

export function bakeActions(input = {}) {
  const roles = {}
  for (const [key, { tracks }] of Object.entries(input)) {
    const [role, slot] = key.split('-')
    const clips = roles[role] ??= {}
    clips[slot] = tracks.map(([name, axis, keys]) =>
      [name, axis, sampleKeys(keys, 0, 100, 64).map(n => +n.toFixed(6))])
  }
  return roles
}

export function bakeTimelines(groups = {}) {
  const result = {}
  for (const [name, curves] of Object.entries(groups)) {
    result[name] = {}
    for (const [key, keys] of Object.entries(curves)) result[name][key] = sampleKeys(keys, 0, 100, 100)
  }
  return result
}

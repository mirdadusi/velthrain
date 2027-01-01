import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { reachable, sourceGraph } from '../tools/code-atlas.mjs'
import { inlineVisuals, validateVisuals } from '../tools/visual-bindings.mjs'
import { palette, recolor, reviewPalette, swatches } from '../tools/visual-palette.mjs'
import values from '../src/render/visual-values.json' with { type: 'json' }

test('every game control has a literal binding, outside the host and simulation', () => {
  const graph = sourceGraph()
  const browser = reachable(graph, 'src/main.js')
  const host = reachable(graph, 'server.js')
  const sim = reachable(graph, 'src/core/sim.js')
  const bound = new Set()
  for (const file of browser) {
    if (!file.endsWith('.js')) continue
    const code = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    const result = inlineVisuals(code, validateVisuals(values), bound)
    if (result === undefined) continue
    assert.match(file, /^src\/(render|expeditions)\//)
    assert.doesNotMatch(result, /artValues|visual-values\.json/)
    assert.ok(!host.has(file) && !sim.has(file))
  }
  assert.deepEqual(bound, new Set(Object.keys(values).filter(key => key !== 'prismBrassRoughness')))
  for (const file of Object.keys(palette())) {
    assert.ok(!host.has(file) && !sim.has(file), file)
    assert.match(file, /^src\/(render|expeditions|client)\//)
  }
})

test('inlining preserves comments and strings and fails on ambiguous reads', () => {
  const prefix = "import artValues from './visual-values.json' with { type: 'json' }\n"
  const suffix = "// artValues.test\nconst name = 'artValues.fireballRoll'\n"
  assert.equal(inlineVisuals(prefix + suffix + 'use(artValues.fireballRoll)', values),
    '\n' + suffix + 'use((' + values.fireballRoll + '))')
  for (const code of ['artValues.foo', 'artValues[k]', 'artValues.fireballRoll++', 'use(artValues)',
    'function f(artValues) { return artValues.fireballRoll }']) {
    assert.throws(() => inlineVisuals(prefix + code, values))
  }
  for (const v of ['0.2', null, NaN, 0.2105, 800]) assert.throws(() => validateVisuals({ ...values, fireballRoll: v }))
})

test('palette edits target only original RGB digits, with stale and duplicate protection', () => {
  const text = "// 0xff00ff 🌳\nconst wood = [0xAAbb33, '#995522', '#face', '#ffaabb00', '0x123456']"
  const matches = swatches(text)
  assert.deepEqual(matches.map(c => c.color), ['AAbb33', '995522'])
  const css = "/* #fff000 */ #abcdef { background: url(#abcdef) #ddee99; content: '#112233'; color: #334455ff }"
  assert.deepEqual(swatches(css, true).map(c => c.color), ['ddee99'])
  const change = { at: matches[0].at, from: 'AAbb33', to: '998877' }
  const request = { file: 'wood.js', base: createHash('sha256').update(text).digest('hex'),
    format: 'velthrain.palette/1', changes: [change] }
  assert.equal(recolor(text, request), text.replace('AAbb33', '998877'))
  assert.throws(() => recolor(text + ' ', request))
  assert.throws(() => reviewPalette({ ...request, file: '../wood.js' }))
  assert.throws(() => recolor(text, { ...request, changes: [change, change] }))
  for (const invalid of [{ at: 5 }, { from: 'aabb33' }, { to: 'x+1' }, { damage: 5 }]) {
    assert.throws(() => recolor(text, { ...request, changes: [{ ...change, ...invalid }] }))
  }
})

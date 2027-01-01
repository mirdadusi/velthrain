// Optional local sweep. Use a fresh process for every game module cache.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import values from '../src/render/visual-values.json' with { type: 'json' }

const preview = fileURLToPath(new URL('../tools/visual-preview.mjs', import.meta.url))
const run = (arg, input) => JSON.parse(execFileSync(process.execPath, [preview, arg], { input: JSON.stringify(input) }))
const { targets, spells, combatants, residents } = run('--catalog')
const temp = mkdtempSync(join(tmpdir(), 'vt-studies-'))
const path = join(temp, 'sample.glb')
let animated = 0
function sample(target, motion, edits = {}) {
  const result = run(path, { values: { ...values, ...edits }, target, motion, form: 'ElfWoman', armor: 5, weapon: 5 })
  const raw = readFileSync(path)
  unlinkSync(path)
  assert.equal(raw.toString('ascii', 0, 4), 'glTF', target)
  assert.equal(raw.readUInt32LE(8), raw.length)
  const model = JSON.parse(raw.toString('utf8', 20, 20 + raw.readUInt32LE(12)))
  assert.ok(model.meshes?.length, target)
  assert.equal(!!model.animations?.length, result.animated, target)
  if (result.animated) animated++
  if (combatants.includes(target) || residents.includes(target) || target === 'mage')
    assert.ok(model.skins?.length && result.animated, target)
  return result.trace
}

try {
  const original = sample('mage', 'Fireball')
  const changed = sample('mage', 'Fireball', { fireballRoll: values.fireballRoll === 0.126 ? 0.21 : 0.126 })
  assert.deepEqual(original[5], changed[5])
  assert.notDeepEqual(original[9], changed[9])
  for (const motion of [...spells, 'Idle', 'Run', 'Talk', 'Jump', 'Hit', 'Fall'])
    assert.ok(sample('mage', motion).length >= 61)
  animated = 0
  for (const target of Object.keys(targets)) {
    const motion = target === 'mage' ? 'Fireball' : combatants.includes(target) ? 'Attack'
      : residents.includes(target) ? 'Talk' : 'Run'
    sample(target, motion)
  }
  console.log(Object.keys(targets).length, 'studies with geometry,', animated, 'with animation')
} finally {
  rmSync(temp, { recursive: true, force: true })
}

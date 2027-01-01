// Exercise all ten families without replacing any art in the working checkout.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { compare } from '../tools/art-compare.mjs'

const root = mkdtempSync(join(tmpdir(), 'vt-art-trial-'))
try {
  for (const path of ['src', 'tools', 'public', 'vite.config.js', 'package.json'])
    cpSync(path, join(root, path), { recursive: true })
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  const file = join(root, 'src/render/art-edits.json')
  const write = data => writeFileSync(file, JSON.stringify(data))
  const preview = (arg, input) => execFileSync(process.execPath, ['tools/visual-preview.mjs', ...arg],
    { cwd: root, input: JSON.stringify(input), encoding: 'utf8', maxBuffer: 8 << 20 })
  const art = { meshes: {}, curves: {}, shaders: {} }
  write(art)
  const rig = preview(['--rig', 'mage']).trim()
  const key = (x, y) => [x, y, x, y, x, y, 'LINEAR']
  const curve = [key(0, 0), key(50, .1), key(100, 0)]
  const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]
  const values = JSON.parse(readFileSync(join(root, 'src/render/visual-values.json')))
  Object.assign(art, {
    equipment: { badge0: { rig, points: [[0, .37, .25], [.05, .37, .25], [0, .42, .25], [0, .37, .3]],
      indices, low: indices, tint: [1, .2, .5], metal: .5 } },
    actions: { 'mage-Idle': { rig, tracks: [['head', 1, curve], ['spine', 0, curve]] } },
    curves: { 1: [key(49, 0), key(72, 1), key(96, 0)] },
    timelines: { day: { sky: curve, sun: curve, mist: curve, dust: curve }, boss: { lift: curve } },
    shaders: { wood: { roughness: ['MULTIPLY', .8, 'FACING'] } },
    tiles: { stone: { uv: [1, 0, 0, 1, .125, 0], pixels: Buffer.alloc(8192, 215).toString('base64') } },
    grounds: { p0z0: [[220, .02, .35, 1, .25]] },
    layouts: { hall1: Array.from({ length: 7 }, (_, i) =>
      ['plaster', 0x844022 + i * 0x101010, (i - 3) * values.plasterTiling, 3, 0, 1, .6, .35, 0]) },
  })
  write(art)
  const subject = { target: 'mage', weapon: 0, armor: 0, form: 'HumanWoman', portrait: false }
  const { bindings } = JSON.parse(preview([join(root, 'study.glb')], { ...subject, values, direct: true, motion: 'Idle' }))
  const [head, face] = Object.entries(bindings).find(([name]) => name.startsWith('mageHead'))
  const [suit, body] = Object.entries(bindings).find(([, model]) => model.bones.length)
  art.expressions = { [head]: { subject, base: face.base, keys: { Blink: [[face.firstId, 0, .001, 0]] } } }
  art.meshes[suit] = { subject, base: body.base, rows: [[body.firstId, body.first, [[0, .6], [1, .4]]]] }
  write(art)
  const results = await compare(root)
  console.log(JSON.stringify(results))
  for (const profile of Object.values(results)) {
    assert.ok(profile.extraBoxDrawsInstanced > 0, 'No instanced decoration drawn')
    assert.ok(profile.views.meridian.savedBytes > 0, 'Expected smaller geometry buffers')
  }
} finally {
  rmSync(root, { force: true, recursive: true })
}

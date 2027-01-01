// Run in the disposable candidate checkout, after applying every proposal.
import { readFileSync, readdirSync } from 'node:fs'
import { inlineVisuals, validateVisuals } from './visual-bindings.mjs'
import { checkSource } from './art-review.mjs'

export function checkOverrides(keys, shaders) {
  for (const [name, graph] of Object.entries(shaders)) {
    const hidden = []
    if (graph.roughness != null) hidden.push(name + 'Roughness')
    if (name === 'metal' && graph.metallic != null) hidden.push('metalReflectance')
    for (const key of hidden) {
      if (keys.includes(key)) throw Error(key + ' is overridden by ' + name + '. Reset the shader input or undo the slider.')
    }
  }
}

if (import.meta.main) {
  const values = validateVisuals(JSON.parse(readFileSync('src/render/visual-values.json')))
  const art = JSON.parse(readFileSync('src/render/art-edits.json'))
  const keys = JSON.parse(readFileSync(0))
  checkOverrides(keys, art.shaders)
  checkSource(art)
  const uses = Object.fromEntries(keys.map(k => [k, []]))
  for (const dir of ['src/render', 'src/expeditions']) {
    for (const path of readdirSync(dir, { recursive: true }).sort()) {
      if (!path.endsWith('.js')) continue
      const file = dir + '/' + path
      const fields = new Set()
      inlineVisuals(readFileSync(file, 'utf8'), values, fields)
      for (const field of fields) uses[field]?.push(file)
    }
  }
  if (uses.prismBrassRoughness) uses.prismBrassRoughness.push('src/expeditions/dhoram/prism-collar.glb')
  for (const [key, files] of Object.entries(uses)) if (!files.length) throw Error('Unbound control: ' + key)
  console.log(JSON.stringify(uses))
}

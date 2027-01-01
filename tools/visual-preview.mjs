// One short-lived Node process per request. No preview module enters the game.
import { readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { palette, reviewPalette } from './visual-palette.mjs'
import { validateVisuals } from './visual-bindings.mjs'
import edits from '../src/render/art-edits.json' with { type: 'json' }
import { createHash } from 'node:crypto'
import source from '../src/render/visual-values.json' with { type: 'json' }
import { BUILDINGS } from '../src/world/houses.js'
import { districts } from '../src/world/boroughs.js'
import { castDuration } from '../src/core/spell-duration.js'
import { hunts } from '../src/core/almanac.js'
import { BESTIARY } from '../src/core/sim.js'

const variants = {
  hound: 'wraith', hadrun: 'warden', kiln: 'warden', azra: 'warden', cantor: 'warden',
  frost: 'knight', sailor: 'archer', vessa: 'warden',
}
const residents = ['brewer', 'scribe', 'mara', 'orin', 'ysra', 'tovan']
const spells = ['Bolt', 'Fireball', 'Frost nova', 'Blink', 'Tempest']

// Keep positional arguments to the game builder in one place. These are
// examples of the existing costume families, independent of spawn logic.
const costumes = {}
for (const kind of ['knight', 'archer', 'wraith']) {
  for (const rank of [1, 2]) costumes[kind + rank] = { kind, rank, title: kind + ' · rank ' + rank }
}
for (const cave of [0, 1]) {
  const title = cave ? 'Cinder' : 'Glass'
  for (const kind of ['knight', 'archer', 'wraith', 'warden'])
    costumes[title + kind] = { kind, cave, title: title + ' court · ' + kind }
  for (const wing of [undefined, 0, 1]) {
    const role = wing == null ? 'Regent' : 'Wing ' + (wing + 1)
    costumes['regent' + cave + (wing ?? 'main')] = { dungeon: cave, wing, title: 'Dungeon ' + (cave + 1) + ' · ' + role }
  }
}
hunts.forEach(({ name, color }, hunt) => { costumes['hunt' + hunt] = { hunt, accent: color, title: name } })
for (const rift of [0, 1, 2]) costumes['rift' + rift] = { rift, title: 'Rift mantle · ' + (rift + 1) }

async function catalog(withPalette = true) {
  const { people } = await import('../src/render/actors/people.js')
  const targets = { mage: 'Mage', knight: 'Knight', archer: 'Archer', wraith: 'Wraith', warden: 'Warden' }
  for (const id of Object.keys(variants)) targets[id] = 'Encounter · ' + id
  for (let i = 0; i < 6; i++) targets['abyss' + i] = 'Under-court · ' + (i + 1)
  for (const [id, costume] of Object.entries(costumes)) targets[id] = costume.title
  const combatants = Object.keys(targets).slice(1)
  for (const id of [...residents, ...Object.keys(people)]) targets[id] = 'Resident · ' + id
  BUILDINGS.forEach((b, i) => { targets['hall' + i] = 'Interior · ' + b.name })
  districts.forEach((r, i) => { targets['ward' + i] = r.land + ' · ' + r.name })
  targets.stag = 'Wildlife · stag'
  targets.doe = 'Wildlife · doe'
  targets.white = 'Wildlife · white stag'
  targets.rooks = 'Wildlife · ravens'
  targets.wagon = 'Caravan · wagon and horse'
  targets.props = 'Village · lantern and barrel'
  targets.beacon = 'Waystone · rotating crystal'
  return { targets, spells, combatants, residents: [...residents, ...Object.keys(people)], files: withPalette ? Object.keys(palette()) : [] }
}

function pose(time, motion, kind) {
  const spell = spells.indexOf(motion)
  const duration = spell >= 0 ? castDuration(spell) : BESTIARY[kind]?.delay ?? 0.8
  const casting = spell >= 0 || motion === 'Attack'
  return {
    spell: Math.max(0, spell), cast: casting && time >= 0 ? Math.max(0, 1 - time / duration) : 0,
    alert: casting, talking: motion === 'Talk', moving: motion === 'Run', velocity: motion === 'Run' ? 4 : 0,
    hit: motion === 'Hit' && time >= 0 ? Math.max(0, 1 - 4 * time) : 0,
    dead: motion === 'Fall' && time >= 0,
    jump: motion === 'Jump' ? Math.max(0, Math.sin(Math.PI * T.MathUtils.clamp(time, 0, 1))) : 0,
  }
}

async function subject({ target, motion, weapon, armor, form, portrait }) {
  const { masonryKit } = await import('../src/render/world/masonry.js')
  const { finishNow } = await import('../src/render/slices.js')
  const { region } = masonryKit(() => null, () => new T.Sprite())
  const root = new T.Group()
  if (/^hall\d+$/.test(target)) {
    const { furnish } = await import('../src/render/world/interiors.js')
    const index = Number(target.slice(4))
    const data = furnish(region, BUILDINGS[index], index, () => new T.Group())
    const camera = new T.PerspectiveCamera()
    data.group.position.x = 0
    return { root: data.group, frame: t => data.update(t, { stories: [] }, camera, { time: t }) }
  }
  if (/^ward\d+$/.test(target)) {
    const { wardArt } = await import('../src/render/world/boroughs.js')
    const { cryptArt } = await import('../src/render/world/necropolis.js')
    const room = districts[Number(target.slice(4))]
    const b = region(0, 0, true)
    return { root: finishNow(room.crypt ? cryptArt(b, room.index, room.tint) : wardArt(b, room)).group }
  }
  if (target === 'props') {
    const { lantern, barrel } = await import('../src/render/world/village.js')
    const b = region(0, 0, true)
    lantern(b, -0.5, 1, 0, true)
    barrel(b, 0.5, 0)
    return { root: b.finish().group }
  }
  if (target === 'beacon') {
    const { waystones } = await import('../src/render/world/waystones.js')
    const { beacons } = await import('../src/world/ranges.js')
    const turn = finishNow(waystones(root, () => null, () => new T.Group(), () => new T.Sprite()))
    const { x, z } = beacons[0]
    const group = root.children[0]
    group.position.set(0, 0, 0)
    return { root: group, frame: t => turn(x, z, t) }
  }
  if (['stag', 'doe', 'white', 'rooks'].includes(target)) {
    const { fauna, deerRuns, rookPass } = await import('../src/render/world/fauna.js')
    const birds = target === 'rooks'
    const i = { stag: 0, doe: 2, white: 3 }[target] ?? 0
    const [x, z, endX, endZ] = deerRuns[i]
    const observer = birds ? rookPass(-1, -2, 0)[0] : { x, z }
    const tick = fauna(root)
    const span = Math.hypot(endX - x, endZ - z) / 0.83
    const start = birds ? 0 : (span + 4.97) * 4 - 2.25 - i * 7.137 + (motion === 'Run' ? 1 : span + 0.4)
    const frame = t => tick(observer, { time: start + t, players: {} }, t, -1, { kind: birds ? 'clear' : 'storm' })
    frame(0)
    // Select one animal from the real herd or flock, then centre the study.
    const u = motion === 'Run' ? 1 / span : 1
    const px = birds ? observer.x : x + (endX - x) * u
    const pz = birds ? observer.z : z + (endZ - z) * u
    const selected = root.children.find(o => o.visible && o.isSkinnedMesh &&
      Math.hypot(o.position.x - px, o.position.z - pz) < 0.01)
    if (!selected) throw Error('Missing wildlife study')
    const group = new T.Group()
    group.position.copy(selected.position).negate()
    group.add(selected)
    return { root: group, frame }
  }
  if (target === 'wagon') {
    const { createWagon } = await import('../src/render/world/wagon.js')
    const wagon = createWagon(root)
    return { root, frame: t => wagon(0, 0, 0, 0, t, motion === 'Run' ? 1 : 0, true) }
  }
  const { createActor } = await import('../src/render/actors/actors.js')
  const abyss = /^abyss[0-5]$/.test(target) ? Number(target.at(-1)) : undefined
  const { hunt, accent, dungeon, wing, cave, rift, rank, kind = 'warden' } = costumes[target] ??
    { kind: abyss != null ? 'warden' : variants[target] ?? target }
  const actor = createActor(kind, hunt, accent, dungeon, wing, cave, rift, abyss, rank, variants[target] ? target : undefined)
  if (kind === 'mage' && actor.tip.parent.name !== 'hand1') throw Error('Unknown staff socket')
  actor.tip.name = 'SpellOrigin'
  const params = { weapon, armor, portrait, appearance: form.endsWith('Woman') ? 'woman' : 'man',
    darkElf: form.startsWith('Elf'), dwarf: form.startsWith('Dwarf') }
  return { root: actor.root, frame: t => actor.animate(t + 1, 1 / 60, { ...params, ...pose(t, motion, kind) }) }
}

// Preserve the actual bind matrices, joint hierarchy and vertex colours.
// Strip renderer-only channels and effects that have no glTF equivalent.
function rigId(o) {
  return createHash('sha256').update(JSON.stringify(o.skeleton.bones.map((b, i) =>
    [b.name, b.parent?.isBone ? b.parent.name : null, o.skeleton.boneInverses[i].elements]))).digest('hex')
}

function patterns(root) {
  const result = {}
  root.traverse(o => {
    const g = o.geometry
    const key = g?.userData.pattern
    if (!key || !o.isMesh) return
    const bones = o.skeleton?.bones.map((b, i) => {
      // The four hooves share a gameplay label. Give the preview distinct
      // vertex groups without renaming any bone in a running world.
      if (!b.name || b.name === 'Hoof') b.name = (b.name || 'joint') + i
      return b.name
    }) ?? []
    const hash = createHash('sha256').update(JSON.stringify(bones))
    if (bones.length) hash.update(JSON.stringify(o.skeleton.boneInverses.map(m => m.elements)))
    for (const attr of [g.index, g.attributes.position, g.attributes.skinWeight, g.attributes.skinIndex])
      if (attr) hash.update(attr.array)
    result[key] = { base: hash.digest('hex'), count: g.attributes.position.count, bones, rig: bones.length ? rigId(o) : null }
    o.userData.pattern = key
    const n = g.attributes.position.count
    const used = new Uint8Array(n)
    for (const id of g.index.array) used[id] = 1
    const unused = result[key].unused = []
    for (let i = 0; i < n; i++) if (!used[i]) unused.push(i)
    const first = result[key].firstId = g.index.array[0]
    result[key].first = Array.from(g.attributes.position.array.slice(first * 3, first * 3 + 3))
    g.setAttribute('_VT_PATTERN', new T.Float32BufferAttribute(new Float32Array(n).fill(Object.keys(result).length), 1))
    g.setAttribute('_VT_INDEX', new T.Float32BufferAttribute(
      Float32Array.from({ length: g.attributes.position.count }, (_, i) => i), 1))
  })
  return result
}

async function exportStudy(subject, seconds, direct) {
  const { root, frame } = subject
  if (frame) for (let i = -60; i <= 0; i++) frame(i / 60)
  const bindings = direct ? patterns(root) : undefined
  const samples = []
  root.traverse(o => {
    if (o.isSprite || o.isPoints || o.isLine || o.material?.isShaderMaterial) o.visible = false
    if (!o.visible) return
    if (o.isMesh) {
      const g = o.geometry
      for (const key of Object.keys(g.attributes))
        if (!['position', 'color', 'normal', 'skinIndex', 'skinWeight', '_VT_INDEX', '_VT_PATTERN'].includes(key)) g.deleteAttribute(key)
      o.material = new T.MeshStandardMaterial({ color: o.material.color, vertexColors: !!g.attributes.color,
        side: T.DoubleSide, roughness: o.material.roughness ?? 0.8, metalness: o.material.metalness ?? 0 })
    }
    if (frame) samples.push({ o, position: [], quaternion: [], scale: [], morph: [] })
  })
  const times = [], tip = root.getObjectByName('SpellOrigin'), trace = []
  for (let i = 0; frame && i <= seconds * 60; i++) {
    if (i) frame(i / 60)
    if (i % 2) continue
    times.push(i / 60)
    if (tip) trace.push(tip.getWorldPosition(new T.Vector3()).toArray())
    for (const track of samples) {
      if (track.o.morphTargetInfluences) track.morph.push(...track.o.morphTargetInfluences)
      for (const key of ['position', 'quaternion', 'scale']) track[key].push(...track.o[key].toArray())
    }
  }
  const tracks = []
  for (const sample of samples) {
    if (sample.morph.length) tracks.push(new T.NumberKeyframeTrack(
      sample.o.uuid + '.morphTargetInfluences', times, sample.morph))
    for (const key of ['position', 'quaternion', 'scale']) {
      const data = sample[key], width = key === 'quaternion' ? 4 : 3
      if (!data.every(Number.isFinite)) throw Error('Non-finite pose for ' + sample.o.name)
      if (!data.some((v, i) => v !== data[i % width])) continue
      const Track = key === 'quaternion' ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
      tracks.push(new Track(sample.o.uuid + '.' + key, times, data))
    }
  }
  console.log(JSON.stringify({ bindings, trace, frames: times.length, animated: tracks.length > 0 }))
  const animations = tracks.length ? [new T.AnimationClip('Velthrain study', seconds, tracks)] : []
  globalThis.FileReader ??= class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend()
    }
  }
  return new GLTFExporter().parseAsync(root, { binary: true, animations })
}

if (process.argv[2] === '--rig') {
  const role = process.argv[3]
  const { root } = await subject({ target: role === 'resident' ? 'brewer' : role, form: 'HumanWoman' })
  console.log(rigId(root.children[0]))
} else if (process.argv[2] === '--palette') {
  const file = process.argv[3]
  console.log(JSON.stringify(palette(file)[file]))
} else if (process.argv[2] === '--catalog') {
  console.log(JSON.stringify(await catalog()))
} else {
  const request = JSON.parse(readFileSync(0, 'utf8'))
  const verifying = process.argv[2] === '--verify'
  // Direct editing always starts from the original mesh. The panel layers
  // accepted edits onto this reference, so removing a correction is reversible.
  if (request.layout || verifying) {
    edits.layouts = verifying ? request.layouts : {}
    edits.meshes = {}
  }
  if (request.direct || verifying) {
    edits.meshes = {}
    edits.expressions = {}
    edits.actions = {}
    if (verifying) edits.equipment = request.equipment
  }
  if (!verifying) Object.assign(source, validateVisuals(request.values))
  if (request.palette) {
    const { path, next } = reviewPalette(request.palette)
    const target = pathToFileURL(path).href
    registerHooks({ load: (url, ctx, load) => url === target
      ? { format: 'module', source: next, shortCircuit: true } : load(url, ctx) })
  }
  // Rehearsals use the same starting phase across editors.
  let seed = 937
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  if (verifying) {
    const { pattern, patch } = request
    if (!Object.hasOwn((await catalog(false)).targets, patch.subject.target))
      throw Error('Unknown study target')
    const { root, frame } = await subject({ ...patch.subject, motion: 'Idle' })
    if (frame) for (let i = -60; i <= 0; i++) frame(i / 60)
    const binding = patterns(root)[pattern]
    if (!binding || binding.base !== patch.base) throw Error('Stale pattern or rig: ' + pattern)
    let positions
    root.traverse(o => {
      if (o.geometry?.userData.pattern === pattern) positions = o.geometry.attributes.position
    })
    const v = new T.Vector3()
    const unused = new Set(binding.unused)
    if (patch.keys) {
      if (binding.count * Object.keys(patch.keys).length > 262144) throw Error('Morph memory budget exceeded')
      for (const [id] of Object.values(patch.keys).flat())
        if (id >= binding.count || unused.has(id)) throw Error('Unknown expression vertex')
    }
    for (const [id, point, weights] of patch.rows ?? []) {
      if (id >= binding.count || unused.has(id) || weights?.some(([joint]) => joint >= binding.bones.length))
        throw Error('Unknown vertex or joint in ' + pattern)
      if (point && v.fromBufferAttribute(positions, id).distanceTo(new T.Vector3(...point)) > 0.08)
        throw Error('Displacement exceeds 8 cm in ' + pattern)
    }
    console.log('ok')
  } else {
    const result = await exportStudy(await subject(request), request.motion === 'Talk' ? 5 : 2, request.direct)
    writeFileSync(process.argv[2], new Uint8Array(result), { flag: 'wx' })
  }
}

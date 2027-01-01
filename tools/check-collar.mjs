// This pilot permits exactly one changed material factor in a local recipe bake.
// Reject changes to animation samples, geometry, resources or other GLB fields.
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prismMount, prismSource, stationOffset } from '../src/expeditions/dhoram/prism.js'
import values from '../src/render/visual-values.json' with { type: 'json' }

function collar(path) {
  assert.ok(statSync(path).size <= 1024 * 1024, 'Expected a small local collar bake')
  const bytes = readFileSync(path)
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  const offset = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8', 20, offset))
  const pbr = json.materials.find(m => m.name === 'Hammered brass').pbrMetallicRoughness
  const roughness = pbr.roughnessFactor ?? 1
  delete pbr.roughnessFactor
  return { bytes, json, roughness, binary: bytes.subarray(offset) }
}

const reference = collar(new URL('../src/expeditions/dhoram/prism-collar.glb', import.meta.url))
const candidate = collar(process.argv[2])
assert.ok(candidate.binary.equals(reference.binary), 'Geometry or animation samples changed')
assert.deepEqual(candidate.json, reference.json, 'Unexpected GLB metadata. Use the same Blender recipe and version')
assert.ok(Math.abs(candidate.roughness - values.prismBrassRoughness) < 1e-6, 'Stale brass roughness')
const file = await new GLTFLoader().parseAsync(Uint8Array.from(candidate.bytes).buffer, '')
const model = prismSource(async () => file)
await model.prepare()
assert.equal(model.get()?.duration, 4)
const station = prismMount(model, 1, stationOffset()), staff = prismMount(model, 0.17)
const root = new Group(), tip = new Group()
for (let frame = 0; frame <= 96; frame++) {
  const part = station.update(root, frame / 24)
  const mounted = staff.update(tip, frame / 24)
  assert.ok(mounted.quaternion.equals(part.quaternion))
}
console.log('Collar matches the source roughness, reviewed geometry and motion at both mounts.')

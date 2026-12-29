import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { marches, marchPlan } from '../src/world/marches.js'
import { marchGates } from '../src/world/march-gates.js'
import { createArchitecture } from '../src/render/world/architecture.js'
import { finishNow } from '../src/render/slices.js'

function route() {
  const scene = new T.Scene()
  const warmed = []
  const camera = new T.PerspectiveCamera(54, 1.4, 0.1, 235)
  const draw = createArchitecture(scene, () => null, () => new T.Sprite(), () => new T.Mesh(),
    camera, group => warmed.push(group))
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  function visit(room, dx=0, dz=0) {
    const x = room.cx + dx, z = room.cz + dz
    camera.position.set(x, 6, z+7)
    camera.updateMatrixWorld()
    draw(x, z, 0, world, { x, z })
  }
  const matches = room => g => g.position.x === room.cx && g.position.z === room.cz &&
    g.getObjectByName('march-ground')
  const visible = room => scene.children.find(matches(room))
  const staged = room => warmed.find(matches(room))
  return { visit, visible, staged, draw }
}

test('Walking north prewarms the neighbour, keeps both sides across the seam and retires the distant one', () => {
  const { visit, visible, staged } = route()
  const vale = marches[0], north = marches[3]
  visit(vale)
  const initial = visible(vale)
  assert.ok(initial)
  for (let k=0; k<500 && !staged(north); k++) visit(vale, 0, -vale.halfDepth+305)
  assert.ok(staged(north))
  assert.ok(!visible(north))
  visit(vale, 0, -vale.halfDepth+145)
  assert.equal(visible(north), staged(north))
  visit(north, 0, north.halfDepth-31)
  assert.equal(visible(vale), initial)
  assert.equal(visible(north), staged(north))
  const { x, z } = marchPlan(north).trees[0]
  visit(north, x, z)
  assert.ok(visible(north).getObjectByName('march-trunks').count > 0)
  assert.ok(visible(north).getObjectByName('march-grass').instanceMatrix.array.some(v => v !== 0))
  visit(north)
  assert.ok(!visible(vale))
})

test('A four-way corner keeps all four neighbours until the hero moves away and never warms an island by walking', () => {
  const { visit, visible, staged, draw } = route()
  const corner = [marches[0], marches[3], marches[6], marches[7]]
  const vale = marches[0], island = marches[1]
  finishNow(draw.prepare(vale.cx+vale.halfWidth-3, vale.cz-vale.halfDepth+3, true))
  const start = corner.map(visible)
  assert.ok(start.every(Boolean))
  let released = 0
  for (const group of start) group.getObjectByName('march-ground').geometry.addEventListener('dispose', () => released++)
  visit(marches[6], -vale.halfWidth+3, vale.halfDepth-3)
  assert.deepEqual(corner.map(visible), start)
  assert.equal(released, 0)
  visit(vale)
  assert.ok(!visible(marches[6]))
  assert.ok(released >= 2, 'normal two-hall budget restored away from borders')
  for (let k=0; k<200; k++) visit(vale, -vale.halfWidth+2, 0)
  assert.ok(!staged(island) && !visible(island))
})

test('The original city gate now prewarms only its own inland arrival, including the terrain underfoot', () => {
  const { visit, visible, staged, draw } = route()
  const origin = marches[0], adjoining = marches[7]
  const [gate] = marchGates[1]
  const ward = { cx: gate.x, cz: gate.z }
  for (let k=0; k<500 && !staged(origin); k++) visit(ward, 0, 14)
  assert.ok(staged(origin) && !staged(adjoining))
  const ready = staged(origin).children.filter(m=>m.visible && m.name==='march-ground')
  assert.ok(ready.some(m => m.geometry.boundingSphere.center.distanceTo(new T.Vector3(680,0,0)) < 110))
  const versions = ready.map(m=>m.geometry.attributes.position.version)
  assert.ok(!visible(origin) && !visible(adjoining))
  visit(origin, 680, 0)
  assert.equal(visible(origin), staged(origin))
  assert.ok(!visible(adjoining))
  assert.deepEqual(ready.map(m=>m.geometry.attributes.position.version), versions)
  finishNow(draw.prime(gate.x, gate.z))
  assert.equal(visible(origin), staged(origin))
  assert.ok(!visible(adjoining))
  assert.deepEqual(ready.map(m=>m.geometry.attributes.position.version), versions)
})

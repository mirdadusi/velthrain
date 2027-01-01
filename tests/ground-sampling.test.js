import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, PlaneGeometry, Vector3 } from 'three'
import { actorDestination, cameraGround } from '../src/render/ground-sampling.js'
import { cameraRig } from '../src/render/camera.js'
import { SELKA, waterLevel } from '../src/expeditions/selka/selka-plan.js'
import { surfaceCurrent } from '../src/render/world/cascade.js'
import { height, river } from '../src/world/terrain.js'
import { CASTLES, interiorAt } from '../src/world/places.js'
import { airLift } from '../src/expeditions/avara/avara-plan.js'

test('camera slots are per view, exact on both axes and bounded even with extra probes', () => {
  let calls = 0
  const sample = (x, z) => { calls++; return x - z }
  const a = cameraGround(sample), b = cameraGround(sample)
  const frame = (view, x, z) => {
    assert.equal(view.center(x, z), x - z)
    for (let i = 1; i <= 12; i++) assert.equal(view.probe(i, i), 0)
  }
  frame(a, 0, 0)
  assert.equal(calls, 13)
  frame(a, 0, 0)
  assert.equal(calls, 14)
  frame(a, Number.EPSILON, 0)
  frame(a, Number.EPSILON, Number.EPSILON)
  assert.equal(calls, 18)
  frame(b, 0, 0)
  assert.equal(calls, 31)
})

test('exact ground reuse preserves camera poses across cuts, stairs, wall damping, lift and tides', () => {
  let room = 1, rays = 0
  const prior = cameraRig(() => room)
  const current = cameraRig(() => { rays++; return room })
  const floor = cameraGround()
  for (const [x, z, indoor] of [[0, 0, false], [-125.25, .02, false], [CASTLES[0].cx, -6.5, true],
    [SELKA, 42, false], [74509, -108, false]]) {
    for (let i = 0; i < 120; i++) {
      room = i >= 60 && i < 90 ? .52 : 1
      if (i === 30) for (const rig of [prior, current]) rig.orbit(.23, -.15, true)
      const mode = i === 100 ? 0 : i === 101 ? .5 : 1
      const args = [z, i < 45 ? 1 : .82, 1.5, mode, .3, -.2]
      const rest = [indoor, 1 / 60, i === 0, x === SELKA ? waterLevel(i) : undefined]
      const lift = .7 * Math.sin(i / 30)
      const before = rays
      assert.deepEqual(current.pose(x, floor.center(x, z) + lift, ...args, floor.probe, ...rest),
        prior.pose(x, height(x, z) + lift, ...args, height, ...rest))
      assert.equal(rays - before, mode ? 2 : 0)
    }
  }
})

test('only an exact match to the camera target reuses its ground height', () => {
  const out = new Vector3()
  const samples = []
  const sample = (x, z) => {
    samples.push([x, z])
    return 2
  }
  for (const [x, z, y] of [[1, 0, 0], [1 + Number.EPSILON, 0, 2], [1, 0.00001, 2], [1, 0, 0]]) {
    const position = Object.freeze({ x, z })
    assert.equal(actorDestination(out, position, {}, 1, 0, 0, sample), out)
    assert.deepEqual(out.toArray(), [x, y, z])
  }
  assert.deepEqual(samples, [[1 + Number.EPSILON, 0], [1, 0.00001]])
})

test('water floors, underground actors and wind lift stay independent of the camera', () => {
  const out = new Vector3()
  for (const [actor, x, y] of [
    [{}, 0, -0.73],
    [{ kind: 'wraith' }, 0, -0.43],
    [{}, CASTLES[0].cx, -2],
    [{ kind: 'knight' }, CASTLES[0].cx, -2],
    [{ gust: -3 }, 0, -0.73 + 22],
    [{ gust: 3 }, 0, -0.73 + 22],
    [{ leap: 5, hp: 100 }, 0, -0.73],
  ]) {
    actorDestination(out, { x, z: 5 }, actor, x, 5, -2)
    assert.deepEqual(out.toArray(), [x, y, 5])
  }
})

test('actual terrain and smoothed actor transforms match the original placement calculation', () => {
  const out = new Vector3()
  const here = new Vector3(), expected = new Vector3()
  for (const [x, z] of [[0, 0], [river(32), 32], [-24.2, 9.35], [CASTLES[0].cx, -8]]) {
    for (const actor of [{}, { kind: 'knight' }, { gust: 2 }]) {
      const base = height(x, z)
      const floor = interiorAt(x) < 0 ? Math.max(actor.kind ? -0.43 : -0.73, base) : base
      const prior = new Vector3(x, floor + airLift(actor), z)
      for (const cx of [x, x - 0.025]) {
        actorDestination(out, { x, z }, actor, cx, z, height(cx, z))
        assert.deepEqual(out, prior)
        const weight = 1 - Math.exp(-21 / 60)
        here.lerp(out, weight)
        expected.lerp(prior, weight)
        assert.deepEqual(here, expected)
      }
    }
  }
})

test('foot ripples use raw ground depth and keep the original pulse interval and spacing', () => {
  const floor = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2).translate(0, -1, 0))
  const current = surfaceCurrent(null, { value: 0 }, { value: null }, {})
  current.mesh(floor)
  const water = floor.children[0]
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  water.material.onBeforeCompile(shader)
  const steps = shader.uniforms.wake.value
  const x = river(32)
  assert.ok(height(x, 32) < -0.4)
  current.disturb(x, 32, 1, 0)
  assert.ok(steps.every(v => v.z < 0))
  current.disturb(x, 32, 1, -0.4)
  current.disturb(x + 1, 32, 1.1, -1)
  current.disturb(x + 0.1, 32, 1.3, -1)
  assert.deepEqual(steps[1].toArray(), [x, 32, 1])
  assert.equal(steps[2].z, -10)
  current.disturb(x + 1, 32, 1.4, -1)
  assert.deepEqual(steps[2].toArray(), [x + 1, 32, 1.4])
  current.disturb(x, 32, 2)
  assert.deepEqual(steps[3].toArray(), [x, 32, 2])
  for (const mesh of [water, floor]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})

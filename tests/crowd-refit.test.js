import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor, prepareActor } from '../src/render/actors/actors.js'
import { outfitChanges } from '../src/render/actors/approach.js'
import { finishNow } from '../src/render/slices.js'
import { sampleFrames } from '../tools/art-browser.mjs'

test('the first live frame stays in the maximum even after a late capture callback', async () => {
  let clock = 300, draws = 0
  const result = await sampleFrames(() => { clock += draws++ ? 16 : 270 }, async () => 0, () => clock)
  assert.deepEqual(result, { initialAge: 300, intervals: [16, 16, 270] })
})

test('one shared refit stops on a coarse clock and releases abandoned jobs on reversal and teardown', () => {
  const changes = outfitChanges(3, () => 0)
  let steps = 0, released = 0
  function* cold() {
    try {
      while (true) { steps++; yield }
    } finally { released++ }
  }
  changes.begin()
  for (let i = 0; i < 24; i++) changes.prepare('same recipe', cold)
  changes.end()
  assert.equal(steps, 64)
  assert.equal(released, 0)
  changes.begin()
  changes.prepare('new recipe', cold)
  changes.end()
  assert.equal(released, 1)
  changes.begin()
  changes.prepare('new recipe', cold)
  changes.clear()
  assert.equal(released, 2)
  assert.equal(steps, 128)
})

test('reverse a distant swap and replace it with a different near suit on the same living skeleton', t => {
  let time = 0
  const changes = outfitChanges(1, () => time++)
  const actor = createActor('mage')
  const body = actor.root.children[0]
  const original = body.geometry, bones = body.skeleton, face = actor.root.getObjectByName('mageHead')
  t.after(() => { changes.clear(); actor.dispose() })
  function step(options) {
    changes.begin()
    actor.animate(time / 60, 1 / 60, { ...options, changes, remote: true })
    changes.end()
  }
  const far = { distant: true, armor: 7, weapon: 3, appearance: 'woman', darkElf: true }
  step(far)
  step({})
  assert.equal(body.geometry, original)
  const near = { ...far, distant: false, armor: 5, starMantle: true }
  for (let i = 0; i < 1000 && body.geometry === original; i++) {
    step(near)
    assert.ok(face.visible)
  }
  const expected = finishNow(prepareActor('mage', { ...near, remote: true }))
  t.after(() => expected.dispose())
  assert.equal(body.geometry, expected.root.children[0].geometry)
  assert.equal(face.geometry, expected.root.getObjectByName('mageHead').geometry)
  const detail = actor.root.getObjectByName('forgeInlay')
  assert.ok(detail.visible)
  for (let i = 0; i < 1000 && face.visible; i++) {
    step(far)
    assert.equal(detail.visible, face.visible)
  }
  assert.ok(!face.visible)
  assert.equal(body.skeleton, bones)
  step(near)
  assert.equal(body.geometry, expected.root.children[0].geometry)
  assert.ok(detail.visible && face.visible)
})

test('the local player and a portrait never queue behind remote costumes', t => {
  const changes = { prepare() { assert.fail('unexpected queue request') } }
  const actor = createActor('mage')
  t.after(() => actor.dispose())
  const original = actor.root.children[0].geometry
  actor.animate(1, 1 / 60, { changes, armor: 3 })
  assert.notEqual(actor.root.children[0].geometry, original)
  const head = actor.root.getObjectByName('mageHead')
  const ordinary = head.geometry
  actor.animate(2, 1 / 60, { changes, remote: true, distant: true, portrait: true, dwarf: true })
  assert.ok(head.visible)
  assert.notEqual(head.geometry, ordinary)
})

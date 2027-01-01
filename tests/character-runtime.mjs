// Run from the Blender integration against its private accepted character set.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const base = pathToFileURL(process.argv[2] + '/src/render/')
const { prepareActor } = await import(new URL('actors/actors.js', base))
const { finishNow } = await import(new URL('slices.js', base))
const { gear, library } = await import(new URL('actors/character-art.js', base))
assert.equal(library.mage.Run.length, 3)
assert.equal(library.knight.Attack.length, 3)
for (const reduced of [false, true]) {
  let small = false
  const params = { weapon: 0, armor: 0, appearance: 'woman', reduced, pressure: () => small }
  const actor = finishNow(prepareActor('mage', params))
  const body = actor.root.children[0], face = actor.root.getObjectByName('mageHead')
  for (small of [false, true, false]) {
    actor.animate(1, 0.02, { ...params, cast: 0.5, spell: 1 })
    assert.equal(actor.tip.parent.name, 'hand1')
    assert.deepEqual(actor.tip.position.toArray(), [0, 1.095, 0.022])
    const g = body.geometry, count = g.userData.garmentIndices
    const staff = gear.staff0
    assert.equal(g.index.count - count, (reduced || small ? staff.low : staff.indices).length)
    for (const id of g.index.array.subarray(count)) {
      assert.equal(body.skeleton.bones[g.attributes.skinIndex.getX(id)].name, 'hand1')
      assert.equal(g.attributes.skinWeight.getX(id), 1)
    }
    assert.ok(g.index.array.every(i => i < g.attributes.position.count))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.equal(face.geometry.morphAttributes.position.length, 3)
    assert.ok(face.morphTargetInfluences[face.morphTargetDictionary.Cast] > 0)
  }
  actor.animate(2, 0.02, { ...params, remote: true, distant: true })
  assert.equal(face.visible, false)
  assert.equal(body.geometry.attributes.position.count > gear.staff0.points.length, true)
  actor.animate(3, 0.02, { ...params, portrait: true })
  assert.equal(face.morphTargetInfluences?.length ?? 0, 0)
  actor.dispose()
}
console.log('PASS: full, reduced, compact and distant suits, face drivers, grip and origin')

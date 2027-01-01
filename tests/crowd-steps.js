import assert from 'node:assert/strict'
import { approachingActor } from '../src/render/actors/approach.js'

export const crowdSteps = {
  async 'a remote mage with a complete outfit and a cold replacement'(c) {
    const { createActor } = await import('../src/render/actors/actors.js')
    const { outfitChanges } = await import('../src/render/actors/approach.js')
    c.mage = createActor('mage')
    c.body = c.mage.root.children[0]
    c.face = c.mage.root.getObjectByName('mageHead')
    c.original = [c.body.geometry, c.face.geometry]
    let now = 0
    c.queue = outfitChanges(1, () => now++)
    c.look = { remote: true, changes: c.queue, armor: 6, weapon: 4, dwarf: true, starMantle: true, moving: true, velocity: 4 }
  },
  'the first fitting step consumes the shared frame allowance'(c) {
    c.fit = i => {
      c.queue.begin()
      c.mage.animate(i / 60, 1 / 60, c.look)
      c.queue.end()
    }
    c.fit(1)
  },
  'keep the previous outfit moving until the new face body and inlay are ready together'(c) {
    try {
      const leg = c.body.skeleton.getBoneByName('leg-1')
      const first = leg.rotation.x
      for (let i = 2; i < 1000; i++) {
        assert.equal(c.body.geometry, c.original[0])
        assert.equal(c.face.geometry, c.original[1])
        assert.ok(!c.mage.root.getObjectByName('forgeInlay'))
        c.fit(i)
        if (i === 2) assert.notEqual(leg.rotation.x, first)
        if (c.body.geometry !== c.original[0]) break
      }
      assert.notEqual(c.body.geometry, c.original[0])
      assert.notEqual(c.face.geometry, c.original[1])
      assert.ok(c.mage.root.getObjectByName('forgeInlay').visible)
    } finally { c.queue.clear(); c.mage.dispose() }
  },
  'an unfinished distant outfit and two cold attackers'(c) {
    c.time = 0
    c.queue = approachingActor(1, () => c.time)
    c.work = []
    c.prepare = (id, urgent = true) => c.queue.prepare(id, function* () {
      c.work.push(id)
      c.time += 1
      yield
      return id
    }, urgent)
  },
  'their first construction steps consume the frame allowance'(c) {
    c.queue.begin()
    c.ready = [c.prepare('scout', false), c.prepare('archer'), c.prepare('knight')]
    c.queue.end()
  },
  'continue the same work next frame without draining either queue'(c) {
    assert.deepEqual(c.ready, [undefined, undefined, undefined])
    assert.deepEqual(c.work, ['scout', 'archer'])
    c.queue.begin()
    assert.equal(c.prepare('scout', false), 'scout')
    assert.equal(c.prepare('archer'), 'archer')
    assert.equal(c.prepare('knight'), undefined)
    c.queue.end()
    c.queue.begin()
    assert.equal(c.prepare('knight'), 'knight')
    c.queue.end()
    assert.deepEqual(c.work, ['scout', 'archer', 'knight'])
  },
  'six distant arrivals with ready outfits and a nearby attacker'(c) {
    c.time = 0
    c.queue = approachingActor(1, () => c.time)
    c.prepare = (id, urgent = false) => c.queue.prepare(id, function* () {
      c.time += 0.1
      return id
    }, urgent)
  },
  'the renderer prepares the crowd during one frame'(c) {
    c.queue.begin()
    c.ready = [1, 2, 3, 4, 5, 6].map(id => c.prepare(id)).filter(Boolean)
    c.attacker = c.prepare(7, true)
    c.queue.end()
  },
  'four distant rigs and the attacker appear and the other two can follow next frame'(c) {
    assert.deepEqual(c.ready, [1, 2, 3, 4])
    assert.equal(c.attacker, 7)
    c.queue.begin()
    assert.equal(c.prepare(5), 5)
    assert.equal(c.prepare(6), 6)
    c.queue.end()
  },
}

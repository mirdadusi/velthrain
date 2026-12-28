import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { prepareActor } from '../src/render/actors/actors.js'
import { approachingActor } from '../src/render/actors/approach.js'
import { finishNow } from '../src/render/slices.js'

test('a distant rig yields over frames, urgent combat reuses its work and a session change cancels it', () => {
  let time = 0, builds = 0, releases = 0
  const queue = approachingActor(1, () => time++)
  function* build() {
    try {
      builds++
      yield
      yield
      return 'ready'
    } finally {
      releases++
    }
  }
  queue.begin()
  assert.equal(queue.prepare('a', build, false), undefined)
  assert.equal(queue.prepare('b', build, false), undefined)
  queue.end()
  queue.begin()
  assert.equal(queue.prepare('b', build, false), undefined)
  assert.equal(queue.prepare('a', build, true), undefined)
  queue.end()
  queue.begin()
  assert.equal(queue.prepare('a', build, true), 'ready')
  assert.equal(builds, 1)
  assert.equal(queue.prepare('b', build, false), undefined)
  queue.end()
  queue.begin()
  queue.prepare('b', build, false)
  queue.end()
  queue.begin()
  queue.end()
  assert.equal(releases, 2)
  queue.begin()
  queue.prepare('c', build, false)
  queue.clear()
  assert.equal(releases, 3)
})

test('a coarse timer cannot drain a cold urgent build or pin one after its owner leaves', () => {
  const queue = approachingActor(1, () => 0)
  let steps = 0, closed = 0
  function* build() {
    try { for (let i = 0; i < 80; i++) { steps++; yield } }
    finally { closed++ }
    return 'ready'
  }
  for (let i = 1; i <= 2; i++) {
    queue.begin()
    assert.equal(queue.prepare('archer', build, true), undefined)
    assert.equal(queue.prepare('knight', build, true), undefined)
    queue.end()
    assert.equal(steps, i * 12)
    assert.equal(closed, 0)
  }
  queue.begin()
  queue.end()
  assert.equal(closed, 1)
  queue.begin()
  queue.prepare('knight', build, true)
  queue.clear()
  assert.equal(closed, 2)
})

test('a fresh queue dresses six attackers with real costumes under a coarse timer', async t => {
  const { arrivalFigure, dressFigure, figureSamples } = await import('../src/render/actors/arrival-figure.js')
  const { Group } = await import('three')
  const samples = new Group()
  finishNow(figureSamples(samples))
  const bytes = samples.children.reduce((sum, { geometry }) =>
    sum + geometry.index.array.byteLength + Object.values(geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0), 0)
  assert.ok(bytes < 300 * 1024)
  const mage = finishNow(prepareActor('mage'))
  const queue = approachingActor(1, () => 0)
  const kinds = ['knight', 'wraith', 'archer', 'warden', 'knight', 'archer']
  const actors = kinds.map(kind => arrivalFigure(kind))
  let calls = 0, peak = 0, frames = 0
  t.after(() => {
    queue.clear()
    for (const actor of [mage, ...actors]) actor.dispose()
  })
  while (actors.some(actor => actor.pending) && frames < 60) {
    frames++
    const before = calls
    queue.begin()
    for (const [i, actor] of actors.entries()) {
      if (!actor.pending) continue
      const ready = queue.prepare(i, function* () {
        const job = prepareActor(kinds[i])
        try {
          while (true) {
            calls++
            const step = job.next()
            if (step.done) return step.value
            yield
          }
        } finally { job.return() }
      }, true)
      if (ready) dressFigure(actor, ready)
    }
    queue.end()
    peak = Math.max(peak, calls - before)
  }
  t.diagnostic(JSON.stringify({ bytes, calls, peak, frames }))
  assert.ok(peak <= 12)
  assert.ok(actors.every(a => !a.pending && a.root.children.some(m => m.isSkinnedMesh)))
})

test('a cold figure keeps world pose, attack effects and socket when its rig takes over', async () => {
  const { arrivalFigure, dressFigure } = await import('../src/render/actors/arrival-figure.js')
  const { Group } = await import('three')
  const scene = new Group()
  for (const [kind, variant] of [['mage'], ['archer'], ['warden'], ['warden','hadrun'], ['wraith','hound'], ['mara']]) {
    const a = arrivalFigure(kind, { variant })
    const another = arrivalFigure(kind, { variant })
    assert.ok(a.root.children[0].isMesh && a.root.children[0].geometry.index.count)
    assert.equal(a.root.children[0].geometry, another.root.children[0].geometry)
    scene.add(a.root)
    a.root.position.set(1, 2, 3)
    a.root.rotation.y = 1
    a.warning = new Group()
    scene.add(a.warning)
    a.cast = 3
    a.track = { x: 2 }
    const ring = new Group(), flare = new Group()
    a.root.add(ring)
    a.tip.add(flare)
    a.animate(1, .02, { cast: .6, moving: true })
    const old = a.root
    const ready = finishNow(prepareActor(kind, { variant }))
    dressFigure(a, ready)
    assert.equal(a.pending, false)
    assert.equal(a.root, ready.root)
    assert.equal(old.parent, null)
    assert.equal(a.root.parent, scene)
    assert.deepEqual(a.root.position.toArray(), [1,2,3])
    assert.equal(a.root.rotation.y, 1)
    assert.equal(a.warning.parent, scene)
    assert.equal(ring.parent, a.root)
    assert.equal(flare.parent, ready.tip)
    assert.equal(a.cast, 3)
    assert.deepEqual(a.track, { x: 2 })
    a.dispose()
    another.dispose()
  }
})

test('mobile outfits reduce triangles while preserving rig, weapon, face and full-detail cache', () => {
  for (const kind of ['mage', 'knight', 'wraith', 'archer', 'warden', 'mara']) {
    const make = reduced => finishNow(prepareActor(kind, { reduced, armor: 4, weapon: 3, darkElf: true }))
    const full = make(false), low = make(true), repeated = make(false)
    const body = actor => actor.root.children.find(n => n.isSkinnedMesh)
    try {
      const a = body(full), b = body(low)
      assert.equal(a.geometry, body(repeated).geometry)
      assert.ok(b.geometry.index.count < a.geometry.index.count, kind)
      assert.deepEqual(b.skeleton.bones.map(b => b.name), a.skeleton.bones.map(b => b.name))
      for (const attr of Object.values(b.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
      const n = b.geometry.attributes.position.count
      assert.ok(b.geometry.index.array.every(i => i < n))
      assert.equal(low.tip.parent.name, full.tip.parent.name)
      if (kind === 'mage') {
        assert.equal(a.getObjectByName('mageHead').geometry, b.getObjectByName('mageHead').geometry)
        const geometry = b.geometry
        low.animate(1, 0.02, { armor: 1, weapon: 1 })
        low.animate(2, 0.02, { armor: 4, weapon: 3, darkElf: true })
        assert.equal(b.geometry, geometry)
      }
    } finally {
      for (const actor of [full, low, repeated]) actor.dispose()
    }
  }
})

test('all distant arrivals share a deadline including time between calls', () => {
  let clock = 0, builds = 0
  const queue = approachingActor(1, () => clock)
  function* build() { return ++builds }
  queue.begin()
  assert.equal(queue.prepare('a', build), 1)
  clock = .7
  assert.equal(queue.prepare('b', build), 2)
  clock = 1
  assert.equal(queue.prepare('c', build), undefined)
  assert.equal(queue.prepare('danger', build, true), 3)
  queue.end()
  queue.begin()
  assert.equal(queue.prepare('c', build), 4)
  queue.end()
})

test('one moving mage writes each solved leg and finger rotation just once', () => {
  const actor = finishNow(prepareActor('mage'))
  const bones = actor.root.children[0].skeleton.bones
  const counts = {}
  function track(name, object, key) {
    const target = bones.find(b => b.name === name)[object]
    const original = target[key]
    counts[name] = 0
    target[key] = function (...args) {
      counts[name]++
      return original.apply(this, args)
    }
  }
  try {
    // Finish the interrupted-pose blend before counting solver writes.
    actor.animate(.9, .1, { moving: true, velocity: 3, spell: 4, cast: .7 })
    track('leg1', 'rotation', 'setFromQuaternion')
    track('knee1', 'rotation', 'setFromQuaternion')
    track('forefinger', 'quaternion', 'setFromEuler')
    track('thumb', 'quaternion', 'setFromEuler')
    actor.animate(1, 1 / 30, { moving: true, velocity: 3, spell: 4, cast: .55 })
    assert.deepEqual(counts, { leg1: 1, knee1: 1, forefinger: 1, thumb: 1 })
  } finally { actor.dispose() }
})

test('the actor skin shader reads all three possible joint influences and skips the padding', async () => {
  const { actorSkinBase } = await import('../src/render/actors/surface-detail.js')
  const sources = [...actorSkinBase.matchAll(/getBoneMatrix\( skinIndex\.(\w) \)/g)].map(m => m[1])
  assert.deepEqual(sources, ['x', 'y', 'z'])
  for (const [kind, opts] of [['mage', { weapon: 4, armor: 4 }], ['archer'], ['warden', { variant: 'hadrun' }]]) {
    const actor = finishNow(prepareActor(kind, opts))
    try {
      actor.root.traverse(node => {
        if (!node.isSkinnedMesh) return
        const weights = node.geometry.getAttribute('skinWeight')
        for (let i = 0; i < weights.count; i++) assert.equal(weights.getW(i), 0)
      })
    } finally { actor.dispose() }
  }
})

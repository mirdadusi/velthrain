import test from 'node:test'
import assert from 'node:assert/strict'
import { localProfile } from '../src/client/local-profile.js'
import { gpuProfile } from '../src/render/gpu-profile.js'

function context() {
  const calls = []
  const query = {}
  const gl = {
    QUERY_RESULT_AVAILABLE: 0, QUERY_RESULT: 1,
    isContextLost: () => false,
    getExtension: () => ({ TIME_ELAPSED_EXT: 2, GPU_DISJOINT_EXT: 3 }),
    createQuery() { calls.push('create'); return query },
    deleteQuery(item) { assert.equal(item, query); calls.push('delete') },
    beginQuery(type, item) { assert.equal(type, 2); assert.equal(item, query); calls.push('begin') },
    endQuery(type) { assert.equal(type, 2); calls.push('end') },
    getParameter(type) { assert.equal(type, 3); calls.push('disjoint'); return gl.disjoint },
    getQueryParameter(item, type) {
      assert.equal(item, query)
      calls.push(type ? 'result' : 'available')
      return type ? 23500000 : gl.ready
    },
  }
  return { gl, calls }
}

test('GPU timer reuses one query, polls sparingly and never reads unavailable or disjoint results', () => {
  const { gl, calls } = context()
  const results = []
  const gpu = gpuProfile(gl, n => results.push(n))
  const tick = t => { gpu.begin(t); gpu.end() }
  tick(0)
  tick(16)
  tick(48)
  assert.deepEqual(calls, ['create', 'begin', 'end', 'available'])
  gl.ready = gl.disjoint = true
  tick(150)
  assert.equal(calls.at(-1), 'disjoint')
  assert.ok(!calls.includes('result'))
  gl.disjoint = false
  tick(530)
  tick(550)
  gpu.dispose()
  assert.deepEqual(results, [23.5])
  assert.equal(calls.filter(s => s === 'create').length, 1)
  assert.equal(calls.at(-1), 'delete')
})

test('the profiler snapshots live renderer counters, preserves overflow peaks and resets without tracking resources', () => {
  let t = 0
  const p = localProfile(() => t)
  const info = { render: { calls: 10, triangles: 900 }, memory: { geometries: 300, textures: 10 } }
  function draw() {
    const sample = p.frame(t, t)
    sample.scene()
    sample.actors()
    sample.effects()
    sample.transforms()
    sample.beginDraw(null)
    sample.endDraw(info)
    sample.finish(t)
  }
  p.start()
  draw()
  t = 2400
  info.render.calls = 12
  info.render.triangles = 700
  info.memory.geometries = 275
  info.memory.textures = 15
  draw()
  info.memory.textures = 400
  assert.equal(p.read().frame.max, 2400)
  assert.equal(p.read().frame.p99, '≥1023')
  assert.deepEqual(p.read().resources, { calls: 11, triangles: 800, geometries: 300, textures: 15 })
  p.start()
  assert.equal(p.read().resources, null)
  assert.equal(p.read().actors, null)
  p.reset()
})

test('A restricted timer or lost context leaves the local CPU breakdown usable', () => {
  for (const gl of [null, { getExtension() { throw new Error('restricted') } },
    { ...context().gl, isContextLost: () => true }]) {
    const profile = localProfile(() => 5)
    profile.start()
    const sample = profile.frame(0, 0)
    sample.scene()
    sample.beginDraw(gl)
    sample.endDraw()
    sample.finish(6)
    profile.stop()
    assert.equal(profile.read().client.mean, 6)
    assert.equal(profile.read().gpu, null)
  }
})

test('The test is idle by default, stops after a minute of play and forgets the sample on reset', () => {
  const { gl, calls } = context()
  let time = 0
  const profile = localProfile(() => time)
  assert.equal(profile.read(), null)
  assert.equal(profile.frame(0, 0), undefined)
  profile.start()
  for (time = 0; time <= 60000; time += 50) {
    const sample = profile.frame(time, time)
    if (!sample) break
    sample.scene()
    sample.beginDraw(gl)
    sample.endDraw()
    sample.finish(time)
  }
  assert.equal(time, 60000)
  assert.equal(profile.running, false)
  assert.equal(calls.at(-1), 'delete')
  const sample = profile.read()
  assert.equal(sample.hitches50, 1200)
  assert.equal(sample.hitches250, 0)
  assert.equal(sample.frame.p95, 50)
  profile.received(61000)
  profile.frame(61000, 61000)
  assert.deepEqual(profile.read(), sample)
  profile.start()
  assert.equal(profile.read().frame, null)
  profile.reset()
  assert.equal(profile.read(), null)
})

function loop(gl) {
  let time
  const p = localProfile(() => time)
  p.start()
  return {
    p,
    draw(entry, work = 5, scheduled = entry) {
      const sample = p.frame(scheduled, entry)
      if (!sample) return
      time = entry + 1
      sample.scene()
      time++
      sample.beginDraw(gl)
      time = entry + work - 1
      sample.endDraw()
      sample.finish(entry + work)
    },
  }
}

test('ordinary callback wait and timestamp age exclude menu time and unfinished work', () => {
  const { p, draw } = loop(null)
  draw(0)
  draw(50, 5, 47)
  p.pause()
  draw(15000)
  draw(15040, 5, 15030)
  p.frame(15090, 15090)
  p.frame(15140, 15140)
  const result = p.read()
  assert.equal(result.after?.count, 3)
  assert.equal(result.after.mean, 41.7)
  assert.equal(result.age.p95, 10)
  assert.equal(result.gpu, null)
})

test('a late GPU result belongs only to the loop that issued it', () => {
  for (const replace of [false, true]) {
    const { gl, calls } = context()
    const { p, draw } = loop(gl)
    draw(10)
    draw(300, 12, 280)
    const previous = p.read()
    assert.deepEqual(previous.worst, { work: 5, draw: 2, after: 285, age: 20, gpu: null })
    gl.ready = true
    draw(replace ? 630 : 510)
    assert.equal(p.read().gpu.count, 1)
    assert.equal(p.read().worst.gpu, replace ? null : 23.5)
    assert.equal(p.read().worst.work, replace ? 12 : 5)
    assert.equal(previous.worst.gpu, null)
    p.stop()
    assert.equal(calls.at(-1), 'delete')
  }
})

test('a paused or unfinished loop cannot claim a later callback and the last full gap survives automatic stop', () => {
  const { p, draw } = loop(null)
  draw(0, 5)
  p.pause()
  draw(120000, 6)
  assert.equal(p.read().worst, null)
  draw(120020)
  assert.equal(p.read().worst.after, 14)
  p.frame(120040, 120040)
  draw(120300)
  assert.equal(p.read().worst, null)
  draw(180000)
  assert.equal(p.running, false)
  assert.deepEqual(p.read().worst, { work: 5, draw: 2, after: 59695, age: 0, gpu: null })
  p.start()
  assert.equal(p.read().worst, null)
})

test('an old first timestamp and a backwards ending timestamp cannot manufacture a freeze', () => {
  const { p, draw } = loop(null)
  draw(400, 6, 12)
  draw(416, 5, 433)
  assert.deepEqual(p.read().worst, { work: 6, draw: 3, after: 10, age: 0, gpu: null })
  assert.equal(p.read().frame.max, 16)
  assert.equal(p.read().hitches250, 0)
})

test('a disjoint GPU sample stays unavailable even when its draw owns the longest interval', () => {
  const { gl, calls } = context()
  const { p, draw } = loop(gl)
  draw(0)
  gl.ready = gl.disjoint = true
  draw(300)
  assert.equal(p.read().worst.gpu, null)
  assert.equal(p.read().gpu, null)
  assert.ok(!calls.includes('result'))
  p.stop()
})

test('the first interval wins a tie and a second measurement cannot inherit its query', () => {
  const { gl, calls } = context()
  const { p, draw } = loop(gl)
  draw(10, 5)
  gl.ready = true
  draw(40, 15)
  draw(70)
  assert.deepEqual(p.read().worst, { work: 5, draw: 2, after: 25, age: 0, gpu: 23.5 })
  p.start()
  draw(80)
  assert.equal(p.read().worst, null)
  assert.equal(p.read().gpu, null)
  p.stop()
  assert.equal(calls.filter(c => c === 'delete').length, 2)
})

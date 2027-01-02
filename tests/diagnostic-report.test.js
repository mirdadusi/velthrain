import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diagnosticIssues, validReport, reportText } from '../src/net/diagnostics.js'
import { snapshot, diagnosticTiming } from '../src/client/diagnostic-report.js'
import { frameReport } from '../src/client/frame-report.js'
import { exampleReport } from './fixtures/diagnostics.js'

test('Diagnostic snapshots contain only technical values and never pass through settings or the browser string', () => {
  const frames = frameReport()
  frames.sample(0, true)
  frames.sample(1420, true)
  frames.submitted(35.1, { calls: 93, triangles: 159001, name: 'private' }, 658, 395, 'minimal')
  const timing = diagnosticTiming()
  timing.ready(125)
  timing.prepared(800)
  const settings = { ...exampleReport().graphics, name: 'private', mobile: true, party: { token: 'private' } }
  const input = {
    frames, timing, mode: 'online', settings, revision: 'CsOYr1v1',
    canvas: { width: 658, height: 395, id: 'private' }, userAgent: 'private VelthrainAndroid/0.32.0 private',
  }
  const data = snapshot(input)
  assert.ok(validReport(data))
  assert.equal(data.session.p99, 1023)
  assert.equal(data.session.longest, 1420)
  assert.equal(data.session.stalls, 1)
  assert.equal(data.shell, 'Android 0.32.0')
  assert.ok(!JSON.stringify(data).includes('private'))
  settings.preset = 1
  frames.reset()
  assert.equal(data.graphics.preset, 0.75)
  assert.equal(data.timeline.length, 1)
  const menu = snapshot({ ...input, mode: 'menu' })
  assert.ok(validReport(menu))
  assert.equal(menu.graphics.width, 0)
  assert.deepEqual(menu.timeline, [])
  assert.equal(menu.session, null)
})

test('Message timing measures only active world intervals and resets on session changes', () => {
  const timing = diagnosticTiming()
  timing.ready(150)
  timing.prepared(330)
  timing.received(700)
  timing.received(950)
  timing.pause()
  timing.received(8200)
  timing.received(8300)
  const first = timing.snapshot()
  timing.received(8551)
  assert.deepEqual(first, { startupMs: 150, rendererMs: 330, longestGapMs: 250, gaps: 1 })
  assert.equal(timing.snapshot().gaps, 2)
  assert.equal(timing.snapshot().longestGapMs, 251)
  timing.reset()
  timing.received(44822)
  assert.deepEqual(timing.snapshot(), { startupMs: 150, rendererMs: 330, longestGapMs: 0, gaps: 0 })
})

test('update gap details require online play, survive sparse snapshots and exclude paused time', () => {
  const timing = diagnosticTiming()
  timing.received(0, 10)
  for (let now = 50; now < 300; now += 50) timing.rendered(now)
  timing.received(300, 10.1)
  timing.pause()
  timing.rendered(350)
  timing.received(3000, 12)
  timing.received(3320, 12.32)
  const report = { ...exampleReport(), mode: 'online', timing: timing.snapshot() }
  assert.equal(report.timing.gaps, 2)
  assert.deepEqual(report.timing.gapDetail, { over300: 1, framesKeptUp: 1, smallStep: 1 })
  assert.ok(validReport(report))
  assert.equal(validReport({ ...report, mode: 'solo' }), false)
  for (const bad of [{ over300: -1 }, { smallStep: 3 }, { framesKeptUp: 1.5 }, { x: 2 }]) {
    const gapDetail = { ...report.timing.gapDetail, ...bad }
    assert.equal(validReport({ ...report, timing: { ...report.timing, gapDetail } }), false)
  }
  timing.received(3700, 12.4)
  assert.equal(report.timing.gapDetail.over300, 1)
  timing.reset()
  assert.equal(timing.snapshot().gapDetail, undefined)
})

test('paired delivery timing distinguishes a slow host, a delayed burst and a busy browser', () => {
  const timing = diagnosticTiming()
  const state = [50, 1, 0, 2, 0, 0]
  timing.received(0, 0)
  timing.received(300, .3, [300, 11, 235, 8, 2, 1], 3.8)
  const before = timing.snapshot()
  assert.deepEqual(before.delivery.peak, {
    gapMs: 300, spacingMs: 300, simulationMs: 11, publicationMs: 235, preparationMs: 8,
    queuedKiB: 2, skipped: true, decodeMs: 4, framesKeptUp: false, burst: false, held: false,
  })
  timing.received(301, .35, state)
  timing.received(350, .4, state)
  assert.equal(before.delivery.peak.burst, false)
  assert.equal(timing.snapshot().delivery.peak.burst, true)
  timing.received(600, .45, state)
  timing.received(602, .5, state)
  timing.received(651, .55, state)
  timing.received(901, .6, state)
  timing.received(902, .65, [1, 0, 0, 0, 0, 0])
  timing.received(903, .7, state)
  const data = timing.snapshot()
  assert.equal(data.delivery.gaps, 3)
  assert.equal(data.delivery.hostGaps, 1)
  assert.equal(data.delivery.burstGaps, 1)
  assert.equal(data.delivery.heldGaps, 0)
  assert.equal(data.delivery.maxDecodeMs, 4)
  const report = { ...exampleReport(), timing: data }
  assert.ok(validReport(report))
  assert.equal(validReport({ ...report, mode: 'solo' }), false)
  for (const change of [{ samples: 1 }, { gaps: 4 }, { hostGaps: 0 }, { heldGaps: 4 },
    { burstGaps: 0 }, { peak: null }, { peak: { ...data.delivery.peak, at: 'private' } },
    { peak: { ...data.delivery.peak, gapMs: 301 } }, { maxDecodeMs: 3 }]) {
    assert.equal(validReport({ ...report, timing: { ...data, delivery: { ...data.delivery, ...change } } }), false)
  }
  timing.reset()
  assert.equal(timing.snapshot().delivery, undefined)
})

test('browser event age belongs only to the peak paired gap and never exposes a timestamp', () => {
  const state = [50, 1, 0, 0, 0, 0]
  for (const [stamp, expected] of [[undefined], [NaN], [Infinity], [0], [-1], [1e12], ['user'], [70500, 0],
      [70499.4, 1], [1, 60000]]) {
    const clock = diagnosticTiming()
    clock.received(70000, 0)
    clock.received(70500, .05, state, 0, stamp)
    clock.received(70800, .1, state, 0, 70730)
    const timing = clock.snapshot()
    assert.equal(timing.delivery.peak.eventAgeMs, expected)
    assert.equal(Object.hasOwn(timing.delivery.peak, 'eventAgeMs'), expected !== undefined)
    const data = { ...exampleReport(), timing }
    assert.ok(validReport(data))
    for (const bad of [60001, -1, 1.5, 'private', null]) {
      timing.delivery.peak.eventAgeMs = bad
      assert.equal(validReport(data), false)
    }
    clock.received(71800, .15, state, 1)
    assert.equal(clock.snapshot().delivery.peak.eventAgeMs, undefined)
  }
})

test('a pause, a missing sample or an invalid field breaks burst correlation', () => {
  const state = [50, 1, 0, 0, 0, 0]
  for (const bad of [null, [], [...state, 5], ['private', 0, 0, 0, 0, 0],
    [1, -1, 0, 0, 0, 0], [1, 0, 0, 0, 0, 2], [60001, 0, 0, 0, 0, 0]]) {
    const timing = diagnosticTiming()
    timing.received(0, 0)
    timing.received(1, .05, bad)
    assert.equal(timing.snapshot().delivery, undefined)
    timing.received(253, .10, state)
    timing.received(254, .15, bad)
    timing.received(255, .20, state)
    timing.received(511, .25, state)
    timing.received(512, .30, state)
    timing.pause()
    timing.received(513, .35, state)
    assert.equal(timing.snapshot().delivery.burstGaps, 0)
    assert.equal(timing.snapshot().delivery.samples, 4)
  }
})

test('a packet does not split a slow render into two apparently quick intervals', () => {
  const timing = diagnosticTiming()
  timing.received(0, 0)
  timing.rendered(10)
  timing.received(100, .1)
  for (const now of [190, 260, 335]) timing.rendered(now)
  timing.received(360, .1)
  assert.deepEqual(timing.snapshot().gapDetail, { over300: 0, framesKeptUp: 0, smallStep: 1 })
})

test('Only bounded menu aggregates may accompany an in-game session and older reports still validate', () => {
  const frames = frameReport(callback => callback(562))
  frames.sample(10, false, true)
  frames.sample(520, false, true)
  frames.menuClick(80)
  const input = {
    frames, timing: diagnosticTiming(), settings: exampleReport().graphics,
    canvas: { width: 658, height: 395 }, userAgent: 'Web',
  }
  const data = snapshot({ ...input, mode: 'solo' })
  const menu = data.session.menu
  assert.deepEqual(menu, {
    stalls: 1, longestFrameMs: 510, responses: 1, slowResponses: 1, longestResponseMs: 482,
  })
  assert.ok(validReport(data))
  assert.ok(validReport(exampleReport()))
  assert.equal(snapshot({ ...input, mode: 'menu' }).session, null)
  for (const bad of [null, [], {}, { ...menu, input: 'unexpected' }, { ...menu, stalls: -1 },
    { ...menu, responses: 1.5 }, { ...menu, slowResponses: 2 }, { ...menu, longestFrameMs: 60001 },
    { ...menu, longestResponseMs: 60001 }, { ...menu, responses: 0, slowResponses: 0 },
  ]) {
    assert.equal(validReport({ ...data, session: { ...data.session, menu: bad } }), false)
  }
})

test('render timings are optional, self-consistent and restricted to numeric evidence', () => {
  const frames = frameReport()
  frames.sample(0, true)
  frames.transition(1, .75, 55)
  frames.shader(39)
  frames.shaderReady(84)
  frames.submitted(233, { calls: 49, triangles: 420100, name: 'private' }, 1000, 670, 'light', 210)
  frames.sample(301, true)
  const input = {
    frames, timing: diagnosticTiming(), settings: exampleReport().graphics,
    canvas: { width: 658, height: 395 }, userAgent: 'Web',
  }
  const data = snapshot({ ...input, mode: 'online' })
  assert.ok(validReport(data))
  assert.equal(snapshot({ ...input, mode: 'menu' }).session, null)
  assert.ok(!JSON.stringify(data).includes('private'))
  const rendering = data.session.rendering
  assert.equal(rendering.freezes[0].changeMs, 55)
  const check = changes => validReport({ ...data, session: { ...data.session, rendering: { ...rendering, ...changes } } })
  for (const bad of [{ unexpected: 123 }, { shaderCalls: -1 }, { readyCalls: 2.5 }, { changes: 0 }, { readyMaxMs: 60001 },
    { freezes: null }, { freezes: [null] }, { freezes: Array(9).fill(rendering.freezes[0]) },
    { freezes: [rendering.freezes[0], rendering.freezes[0]] }]) assert.equal(check(bad), false)
  for (const change of [{ url: 'private' }, { ms: 249 }, { ms: 302 }, { ms: 1.5 }, { from: 3 }, { from: .75 },
    { from: null }, { changeMs: null }, { changePhase: 'private' }, { changePhase: null }, { to: 'private' },
    { shaderMs: -1 }, { shaderMs: 40 }, { readyMs: 85 },
    { renderMs: 240 }, { loopMs: null }, { changeMs: 56 }, { readyMs: 60001 }])
    assert.equal(check({ freezes: [{ ...rendering.freezes[0], ...change }] }), false, JSON.stringify(change))
  frames.reset()
  assert.equal(rendering.freezes[0].ms, 301)
  assert.ok(validReport(exampleReport()))
})

test('Nested extra fields, invalid counters and arbitrary text are refused', () => {
  for (const issue of diagnosticIssues) assert.ok(validReport({ ...exampleReport(), issue }))
  for (const edit of [
    d => d.issue = 'contact me',
    d => d.revision = 'custom build',
    d => d.shell = 'Web private',
    d => d.timing.private = 'chat',
    d => d.timing.gaps = -1,
    d => d.graphics.name = 'mage',
    d => d.graphics.weather = 'snow',
    d => d.graphics.priority = ['auto'],
    d => d.session.account = 1,
    d => d.session.p95 = 1040,
    d => d.timeline.push(null),
    d => d.timeline[0].url = 'https://example.com',
    d => d.timeline[0].loop = 123.12,
    d => d.timeline[0].frames = Infinity,
    d => d.timeline[0].worst = 2500,
    d => d.timeline = Array(61).fill(d.timeline[0]),
    d => d.mode = 'menu',
  ]) {
    const data = exampleReport()
    edit(data)
    assert.equal(validReport(data), false)
  }
  const full = exampleReport()
  full.session.menu = {
    stalls: 126144000, longestFrameMs: 60000, responses: 126144000, slowResponses: 126144000, longestResponseMs: 60000,
  }
  full.timeline = Array(60).fill({
    ms: 60000, frames: 1000, worst: 60000, stalls: 1000, loop: 59999.9, draws: 1000000,
    triangles: 1000000000, width: 32768, height: 32768, effects: 'minimal',
  })
  Object.assign(full.session, { stalls: 126144000, longest: 86400000, rendering: {
    shaderCalls: 126144000, shaderMaxMs: 60000, readyCalls: 126144000, readyMaxMs: 60000,
    changes: 126144000, changeMaxMs: 60000,
    freezes: Array(8).fill({ ms: 60000, loopMs: 60000, renderMs: 60000, shaderMs: 60000,
      phases: { worldMs: 60000, actorsMs: 60000, effectsMs: 60000, transformsMs: 60000, drawMs: 60000, shadowMs: 60000,
        draws: 1000000, triangles: 1000000000, textures: 1000000, geometries: 1000000, programs: 1000000,
        textureDelta: 1000000, geometryDelta: 1000000, programDelta: 1000000 },
      readyMs: 60000, from: .75, to: 1.25, changeMs: 60000, changePhase: 'firstDraw' }),
  } })
  full.timing = { startupMs: 86400000, rendererMs: 86400000, longestGapMs: 86400000, gaps: 126144000,
    gapDetail: { over300: 126144000, framesKeptUp: 126144000, smallStep: 126144000 },
    delivery: { samples: 126144000, gaps: 126144000, hostGaps: 126144000, burstGaps: 0,
      heldGaps: 126144000, renderGaps: 126144000, maxDecodeMs: 60000, peak: { renderMaxMs: 60000, eventAgeMs: 60000, gapMs: 86400000, spacingMs: 60000, simulationMs: 60000,
        preparationMs: 60000, publicationMs: 60000, decodeMs: 60000, queuedKiB: 60000,
        skipped: false, held: true, framesKeptUp: true, burst: false } } }
  assert.ok(validReport(full))
  assert.ok(Buffer.byteLength(reportText(full)) <= 24 * 1024)
})

test('Freeze detail is detached, bounded and starts a fresh comparison after a menu', () => {
  let now = 0
  const frames = frameReport(undefined, () => now)
  const map = { render(delay) { assert.equal(this, map); now += delay; return 42 } }
  frames.watchShadows(map)
  assert.equal(map.render(100), 42)
  function draw(n) {
    const s = frames.capture()
    s.scene()
    s.actors()
    s.effects()
    s.transforms()
    s.beginDraw()
    assert.equal(map.render(12), 42)
    now += 20
    const render = { calls: 1, triangles: 12 }
    s.endDraw({ render, memory: { textures: n, geometries: n }, programs: [] })
    s.finish(now)
    frames.submitted(34, render, 1, 1, 'full', 32)
  }
  frames.sample(0, true)
  draw(18)
  frames.sample(40, true)
  draw(15)
  frames.sample(440, true)
  frames.sample(450, false)
  frames.sample(900, true)
  draw(90)
  frames.sample(1200, true)
  const data = exampleReport()
  data.session.rendering = frames.rendering()
  data.session.longest = 400
  const [a, b] = data.session.rendering.freezes
  assert.equal(a.phases.textureDelta, -3)
  assert.equal(a.phases.shadowMs, 12)
  assert.equal(b.phases.textureDelta, undefined)
  assert.ok(validReport(data))
  for (const change of [{ private: 'name' }, { shadowMs: 33 }, { drawMs: 55 }, { drawMs: null }, { triangles: 1e9 + 1 },
    { programs: 1.5 }, { programDelta: 1 }, { geometryDelta: -1e6 }, { textures: -1 }]) {
    a.phases = { ...frames.rendering().freezes[0].phases, ...change }
    assert.equal(validReport(data), false, JSON.stringify(change))
  }
  data.session.rendering = frames.rendering()
  assert.ok(validReport(data))
})

test('Paired render timing expires on a pause, missing extension or next message', () => {
  const d = diagnosticTiming(), dt = [50, 0, 0, 1, 0, 0]
  d.received(0, 0)
  d.rendered(310, false, 300)
  d.received(320, .05)
  d.rendered(650, false, 330)
  d.pause()
  d.received(800, .10, dt)
  d.rendered(1050, false, 249.98)
  d.received(1100, .15, dt)
  d.rendered(1400, false, 300)
  d.received(1450, .20, dt)
  d.received(1900, .25, dt)
  const data = { ...exampleReport(), timing: d.snapshot() }
  const delivery = data.timing.delivery
  assert.equal(delivery.renderGaps, 1)
  assert.equal(delivery.peak.renderMaxMs, undefined)
  assert.ok(validReport(data))
  delivery.renderGaps = 3
  assert.equal(validReport(data), false)
  delivery.renderGaps = 0
  delivery.peak.renderMaxMs = 310
  assert.equal(validReport(data), false)
})

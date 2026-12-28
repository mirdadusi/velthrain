import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameReport } from '../src/client/frame-report.js'

function frame(report, now, ms = 23.1, calls = 89, triangles = 135000, effects = 'minimal') {
  report.sample(now, true)
  report.submitted(ms, { calls, triangles }, 658, 395, effects)
}

test('a freeze uses the prior loop and graphics work, excluding recovery, menu and hidden frames', () => {
  const report = frameReport()
  report.shader(4000)
  assert.equal(report.rendering(), undefined)
  report.sample(10, true)
  report.shader(28.7)
  report.shader(7)
  report.transition(1, .75, 15.6)
  report.submitted(4030, { calls: 49, triangles: 510010 }, 1000, 670, 'light', 4001.9)
  report.sample(4159, true)
  report.shaderReady(4100)
  report.submitted(460, { calls: 45, triangles: 230900 }, 1000, 670, 'light', 450)
  report.sample(4620, true)
  const copy = report.rendering()
  assert.deepEqual(copy, {
    shaderCalls: 2, shaderMaxMs: 29, readyCalls: 1, readyMaxMs: 4100, changes: 1, changeMaxMs: 16,
    freezes: [
      { ms: 4149, loopMs: 4030, renderMs: 4002, shaderMs: 29, readyMs: null, from: 1, to: .75, changeMs: 16, changePhase: 'switch' },
      { ms: 461, loopMs: 460, renderMs: 450, shaderMs: null, readyMs: 4100, from: null, to: null, changeMs: null, changePhase: null },
    ],
  })
  frame(report, 4636)
  report.sample(4700, false, true)
  report.shader(3000)
  report.transition(.75, 1, 1500)
  report.sample(0, false)
  report.shaderReady(6000)
  report.sample(9000, true)
  assert.deepEqual(report.rendering(), copy)
  report.sample(9250, true)
  assert.deepEqual(report.rendering().freezes.at(-1), {
    ms: 250, loopMs: null, renderMs: null, shaderMs: null, readyMs: null, from: null, to: null, changeMs: null, changePhase: null,
  })
  assert.equal(copy.freezes.length, 2)
  copy.freezes[0].ms = 0
  assert.equal(report.rendering().freezes[0].ms, 4149)
  report.reset()
  assert.equal(report.rendering(), undefined)
})

test('a deferred change can affect its own interval and the first subsequent draw only', () => {
  const report = frameReport()
  frame(report, 0)
  report.transition(1, .75, 4)
  frame(report, 16, 280)
  frame(report, 315, 310)
  frame(report, 650, 6)
  const { freezes, changes } = report.rendering()
  assert.equal(changes, 1)
  assert.deepEqual(freezes.map(f => [f.ms, f.loopMs, f.changeMs, f.changePhase]), [
    [299, 280, 4, 'firstDraw'], [335, 310, null, null],
  ])
  report.transition(.75, 1, 299)
  frame(report, 965, 352)
  frame(report, 1330)
  assert.deepEqual(report.rendering().freezes.slice(-2).map(f => f.changePhase), ['switch', 'firstDraw'])
  report.transition(1, .75, 7)
  report.sample(1500, false)
  frame(report, 1800)
  frame(report, 2050)
  assert.equal(report.rendering().freezes.at(-1).changePhase, null)
})

test('only eight recent stalls survive and malformed measurements never enter a snapshot', () => {
  const report = frameReport()
  report.sample(0, true)
  report.shader(-1)
  report.shaderReady(Infinity)
  report.transition(1, 'private', 5)
  report.transition(.75, .75, 5)
  report.transition(.75, 1, NaN)
  assert.equal(report.rendering(), undefined)
  let t = 0
  for (let i = 0; i < 10; i++) report.sample(t += 250 + i, true)
  assert.deepEqual(report.rendering().freezes.map(f => f.ms), [252, 253, 254, 255, 256, 257, 258, 259])
  report.shader(200000)
  report.shaderReady(500000)
  report.transition(.75, 1, 180000)
  report.submitted(190000, { calls: 1, triangles: 15 }, 320, 300, 'light', 182000)
  report.sample(t + 300000, true)
  assert.deepEqual(report.rendering().freezes.at(-1), {
    ms: 60000, loopMs: 60000, renderMs: 60000, shaderMs: 60000, readyMs: 60000, from: .75, to: 1, changeMs: 60000, changePhase: 'switch',
  })
})

test('A minute of 15 fps play keeps exact intervals and raw rendering costs, including a partial second', () => {
  const report = frameReport()
  report.sample(0, true)
  assert.deepEqual(report.history(), [])
  for (let i = 1; i <= 59 * 15 + 3; i++) frame(report, i * 1000 / 15)
  const rows = report.history()
  assert.equal(rows.length, 60)
  const second = {
    ms: 1000, frames: 15, worst: 67, stalls: 0, loop: 23.1,
    draws: 89, triangles: 135000, width: 658, height: 395, effects: 'minimal',
  }
  for (const row of rows.slice(0, -1)) assert.deepEqual(row, second)
  assert.deepEqual(rows.at(-1), { ...second, ms: 200, frames: 3 })
  assert.deepEqual(report.read(), { fps: 15, worst: 67 })
  assert.deepEqual(report.work(), { ms: 23.1, calls: 89, triangles: 135 })
})

test('Ten minutes of frames keep the last 60 summaries in order and snapshots remain independent', () => {
  const report = frameReport()
  report.sample(0, true)
  for (let s = 1; s <= 600; s++) {
    for (let i = 1; i <= 10; i++) frame(report, (s - 1) * 1000 + i * 100, 4, s)
  }
  const rows = report.history()
  assert.deepEqual(rows.map(row => row.draws), Array.from({ length: 60 }, (_, i) => 541 + i))
  rows[0].draws = -1
  assert.equal(report.history()[0].draws, 541)
  frame(report, 600100, 3, 601)
  assert.equal(report.history()[0].draws, 542)
  assert.equal(rows.at(-1).draws, 600)
  report.reset()
  assert.deepEqual(report.history(), [])
  assert.equal(report.work(), undefined)
  assert.deepEqual(report.tails(), { seconds: 0, p95: 0, p99: 0 })
  report.sample(500, true)
  frame(report, 550, 4, 33)
  assert.equal(report.history()[0].draws, 33)
})

test('Missing submissions keep their real frame durations without diluting the measured rendering costs', () => {
  const report = frameReport()
  report.sample(0, true)
  frame(report, 249.1)
  report.sample(500, true)
  report.sample(1000, true)
  report.sample(1250, true)
  assert.deepEqual(report.history(), [
    { ms: 1000, frames: 3, worst: 500, stalls: 2, loop: 23.1,
      draws: 89, triangles: 135000, width: 658, height: 395, effects: 'minimal' },
    { ms: 250, frames: 1, worst: 250, stalls: 1, loop: 0,
      draws: 0, triangles: 0, width: 0, height: 0, effects: 'full' },
  ])
})

test('Pauses exclude hidden time and preserve every measured frame, including the final submission at a boundary', () => {
  const report = frameReport()
  report.sample(0, true)
  frame(report, 250, 12, 4, 231)
  frame(report, 500, 18, 8, 201)
  report.sample(700, false)
  report.sample(30000, false)
  report.sample(90000, true)
  report.sample(90500, true)
  report.submitted(30, { calls: 18, triangles: 168 }, 822, 494, 'light')
  report.sample(90501, false)
  const first = {
    ms: 1000, frames: 3, worst: 500, stalls: 3, loop: 20,
    draws: 10, triangles: 200, width: 822, height: 494, effects: 'light',
  }
  assert.deepEqual(report.history(), [first])
  report.sample(150000, true)
  frame(report, 150100)
  const [a, b] = report.history()
  assert.deepEqual(a, first)
  assert.equal(b.ms, 100)
  assert.equal(b.stalls, 0)
  assert.deepEqual(report.session(), { stalls: 3, longest: 500 })
})

test('History bounds large gaps and only exposes known fields and weather tiers', () => {
  const report = frameReport()
  report.sample(0, true)
  report.sample(180000, true)
  report.submitted(190000, { calls: 200, triangles: 455000, private: 'never expose' }, 299, 320, 'hidden text')
  report.sample(180025, true)
  report.submitted(4, { calls: 20, triangles: 12000 })
  assert.deepEqual(report.history(), [
    { ms: 60000, frames: 1, worst: 60000, stalls: 1, loop: 60000,
      draws: 200, triangles: 455000, width: 299, height: 320, effects: 'full' },
    { ms: 25, frames: 1, worst: 25, stalls: 0, loop: 4,
      draws: 20, triangles: 12000, width: 0, height: 0, effects: 'full' },
  ])
  assert.deepEqual(report.session(), { stalls: 1, longest: 180000 })
})

test('Menu stalls and delayed clicks stay separate from gameplay and omit hidden time', () => {
  const callbacks = []
  const report = frameReport(callback => callbacks.push(callback))
  frame(report, 0)
  frame(report, 20)
  assert.equal(report.menu(), undefined)
  report.sample(400, false, true)
  report.menuClick(410)
  report.menuClick(415)
  assert.equal(callbacks.length, 1)
  report.sample(650, false, true)
  callbacks.shift()(682)
  report.menuClick(692)
  report.sample(710, false, true)
  callbacks.shift()(718)
  const first = report.menu()
  assert.deepEqual(first, {
    stalls: 1, longestFrameMs: 250, responses: 2, slowResponses: 1, longestResponseMs: 272,
  })
  report.menuClick(720)
  report.sample(0, false)
  report.sample(90000, false, true)
  callbacks.shift()(90001)
  report.menuClick(90002)
  frame(report, 90004)
  callbacks.shift()(90502)
  frame(report, 90024)
  assert.deepEqual(report.menu(), first)
  assert.deepEqual(report.session(), { stalls: 0, longest: 20 })
  assert.deepEqual(report.history().map(({ ms }) => ms), [40])
  report.sample(99000, false, true)
  report.sample(99400, false, true)
  assert.equal(first.stalls, 1)
  assert.equal(report.menu().stalls, 2)
})

test('Menu timing drops old callbacks across resets, rejects bad clocks and bounds long waits', () => {
  const callbacks = []
  const report = frameReport(callback => callbacks.push(callback))
  report.menuClick(50)
  report.reset()
  report.menuClick(50)
  callbacks.shift()(500)
  assert.equal(report.menu(), undefined)
  callbacks.shift()(60)
  assert.equal(report.menu().longestResponseMs, 10)
  report.menuClick(NaN)
  report.menuClick(-1)
  assert.equal(callbacks.length, 0)
  report.menuClick(1742394000000)
  callbacks.shift()(200)
  assert.equal(report.menu().responses, 1)
  report.sample(500, false, true)
  report.menuClick(510)
  report.sample(180500, false, true)
  callbacks.shift()(180510)
  assert.deepEqual(report.menu(), {
    stalls: 1, longestFrameMs: 60000, responses: 2, slowResponses: 1, longestResponseMs: 60000,
  })
  report.reset()
  assert.equal(report.menu(), undefined)
})

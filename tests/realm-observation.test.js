import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { independentStage } from './survey-fixture.js'
import { pulse } from './observation-steps.js'
import { healthRollup, memoryTrend, siegeReport } from '../tools/realm-endurance.mjs'
import { spareMiB, resourceIssue, stopStatus } from './observe-realm.mjs'
import {
  checkPulse, createJournal, inspectObservation, journalLimit, observe, observedClock, observedMetrics, readObservation,
  requireDuration,
} from '../tools/realm-observation.mjs'
import { realmMetrics } from '../src/server/realm-ops.js'

test('external termination identifies an interruption and never stores arbitrary errors', () => {
  for (const reason of ['SIGINT', 'SIGTERM', 'SIGHUP'])
    assert.deepEqual(stopStatus(reason), { state: 'interrupted', reason })
  for (const reason of ['off-ac-power', 'disk-reserve', 'Missing heartbeat'])
    assert.deepEqual(stopStatus(reason), { state: 'failed', reason })
  assert.deepEqual(stopStatus('other error including a private address'), { state: 'failed' })
})

test('a calendar correction cannot shorten a private heartbeat interval', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 10000 })
  const start = observedClock()
  t.mock.timers.setTime(9829)
  assert.equal(Date.now(), 9829)
  assert.ok(Number.isSafeInteger(start) && observedClock() >= start)
})

test('a winning second file separates its delayed start from actual write time', () => {
  const ops = observedMetrics(realmMetrics('vale', () => 0))
  ops.sample({})
  ops.save('vale', 'progress', 83, true,
    { start: 10, captured: 12, spareStarted: 87, written: 88, flushed: 92, extraWrite: true })
  const timings = { ...ops.sample({}).timings, hostLoopMs: 21, generatorLoopMs: 20, deliveryMs: 100, deliveryAtMs: 105 }
  assert.deepEqual(timings.progressPhases, { captureMs: 2, spareWaitMs: 75, writeMs: 1, flushMs: 4, publishMs: 1 })
  checkPulse({ ...pulse(5000), saveMs: 83, timings }, 0, 11)
  timings.progressPhases.spareWaitMs = -1
  assert.throws(() => checkPulse({ ...pulse(5000), saveMs: 83, timings }, 0, 11))
})

test('one private pulse lines up transport, generator, scheduler, publication and the actual slowest save', t => {
  const dir = mkdtempSync(join(tmpdir(), 'observe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'watch.jsonl')
  let now = 100
  const ops = observedMetrics(realmMetrics('vale', () => now), () => now)
  ops.sample({})
  ops.tick(1, 84.9, 35)
  now += 900
  ops.save('vale', 'progress', 766, true, { start: 100, captured: 105, written: 110, flushed: 864, secret: 'private' })
  ops.publication(782)
  now += 80
  ops.save('vale', 'progress', 45, true, { start: 1000, captured: 1020, written: 1030, flushed: 1040 })
  ops.publication(45)
  ops.save('vale', 'barrier', 60, true)
  ops.save('vale', 'background', 26, true)
  const watch = observe(file, 'session', 120, 11, 0)
  try {
    watch.receive(0, 100, 0)
    watch.receive(0, 977.6, 100)
    watch.receive(0, 1077.6, 977.6)
    watch.pulse({ ...pulse(5000), writes: 4, saveMs: 766, timings: { ...ops.sample({}).timings, hostLoopMs: 22 } })
    watch.pulse({ ...pulse(10000), writes: 0, saveMs: 0, timings: { ...ops.sample({}).timings, hostLoopMs: 21 } })
  } finally { watch.close() }
  const text = readFileSync(file, 'utf8')
  const cli = fileURLToPath(new URL('../tools/day-report.mjs', import.meta.url))
  const partial = JSON.parse(execFileSync(process.execPath, [cli, file, '--inspect'], { encoding: 'utf8' }))
  assert.equal(partial.status, 'unqualified')
  assert.equal(partial.targetSeconds, 120)
  assert.equal(partial.lastHeartbeatMs, 10000)
  assert.equal(partial.completedSeconds, 0)
  assert.equal(partial.timingPeaks.progressMs, 766)
  assert.equal(partial.slowWindows[0].hostAtMs, 5000)
  assert.equal(partial.slowWindows[0].deliveryMs, 877.6)
  assert.equal('restored' in partial || 'pass' in partial, false)
  assert.equal(readFileSync(file, 'utf8'), text)
  assert.ok(!text.includes('private'))
  const [head, first, next] = text.trim().split('\n').map(line => JSON.parse(line))
  assert.equal(head.timingVersion, 1)
  assert.ok(first.timings.generatorLoopMs >= 0)
  assert.deepEqual(first.timings, {
    tickMs: 84.9, lateMs: 35, publicationMs: 782, publicationAtMs: 900,
    progressMs: 766, backgroundMs: 26, barrierMs: 60, hostLoopMs: 22,
    progressPhases: { captureMs: 5, writeMs: 5, flushMs: 754, publishMs: 2 },
    generatorLoopMs: first.timings.generatorLoopMs, deliveryMs: 877.6, deliveryAtMs: 977.6,
  })
  assert.equal(next.timings.deliveryMs, 0)
  assert.equal(next.timings.progressPhases, undefined)
  for (const change of [{ hostLoopMs: -1 }, { account: 'private' }, { barrierMs: 800 },
    { generatorLoopMs: NaN }, { progressPhases: { ...first.timings.progressPhases, captureMs: 800 } }])
    assert.throws(() => checkPulse({ ...first, timings: { ...first.timings, ...change } }, 0, 11))
})

test('the observer accepts 190 arrivals and stops at 189 even during a successful defence', t => {
  const dir = mkdtempSync(join(tmpdir(), 'observe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'watch.jsonl')
  const watch = observe(file, 'arrival', 7200, 11, 30)
  const counts = { moved: 200, cast: 200, positioned: 190, combat: 10, siege: 'Alderwick', defended: true }
  const missed = { ...counts, positioned: 189, combat: 11 }
  try {
    watch.advance(10000, 40, [counts])
    assert.throws(() => watch.advance(20000, 50, [counts, missed]), /Missed activity at second 20/)
  } finally { watch.close() }
  const last = JSON.parse(readFileSync(file, 'utf8').trim().split('\n').at(-1))
  assert.deepEqual(last, { runId: 'arrival', type: 'failure', reason: 'activity', second: 20, counts: missed })
  const records = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  assert.throws(() => inspectObservation(records), /Missed activity at second 20/)
})

test('day 120 is observed and a missing late siege fails the entire day', () => {
  const row = { seconds: 86400, mode: 'mixed', route: 'vigil', worldStart: 30, worldEnd: 86430, activity: [] }
  for (let day = 1; day <= 120; day++) {
    const town = day % 2 ? 'Rookhaven' : 'Alderwick'
    row.activity[(day - 1) * 72 + 39] = { mode: 'crowd', attacked: true, siegeDay: day, siege: town, rally: town }
  }
  assert.equal(siegeReport(row).seen.length, 120)
  row.activity[119 * 72 + 39].attacked = false
  assert.deepEqual(siegeReport(row).missing, [120])
})

test('interruption, restart, low disk, lost client or missing memory fail observation', () => {
  for (const change of [{ ms: 10000 }, { host: 12 }, { freeMiB: 2048 }, { skipped: 1 }, { critical: ['stale'] },
    { online: 199 }, { failures: 1 }, { reconnects: 1 }, { client: null }, { server: [100, 40, NaN] }])
    assert.throws(() => checkPulse({ ...pulse(5000), ...change }, 0, 11))
  assert.throws(() => requireDuration(86400, 143, 86400))
  requireDuration(86400, 144, 86400)
})

test('a bounded journal refuses overwrite and fails closed at its byte limit', t => {
  const dir = mkdtempSync(join(tmpdir(), 'observe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'watch.jsonl')
  const writer = createJournal(file, 64)
  try {
    writer.write({ test: true })
    assert.throws(() => writer.write({ junk: 'x'.repeat(100) }), /limit/)
    assert.throws(() => createJournal(file), /EEXIST/)
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { test: true })
  } finally { writer.close() }
})

test('reserve accounts for projected growth and two independent world copies', () => {
  const mib = 1048576
  assert.equal(spareMiB(20 * mib, 2 * mib), 2048 + 240 + 28)
  assert.equal(spareMiB(100, 200), 2144)
  assert.throws(() => spareMiB(500, 0), /storage/)
})

test('power loss and disk pressure have distinct stop reasons including on a full battery', () => {
  assert.equal(resourceIssue(false, 9033, 2144), 'off-ac-power')
  assert.equal(resourceIssue(true, 2143, 2144), 'disk-reserve')
  assert.equal(resourceIssue(true, 2240, 2241), 'disk-reserve')
  assert.equal(resourceIssue(true, 2144, 2144), undefined)
  assert.equal(resourceIssue(true, NaN, 2144), 'disk-reserve')
})

test('the final partial server sample stays in its own run, including ten milliseconds of drift', () => {
  const memory = process.memoryUsage()
  for (const intervals of [12, 144]) {
    const stream = healthRollup(intervals)
    const sample = { elapsedMs: 5000, tick: { p95: 8 }, background: { count: 1, max: 1 },
      barrier: { count: 0, max: 0 }, steps: 100, failures: 0, skipped: 0, attempts: 10000, peakBytes: 0,
      lateMs: 0, unsavedMs: 0, loopPeakMs: 20, loopP99Ms: 20 }
    for (let i = 0; i < intervals * 120; i++) stream.add(sample, [], [], memory)
    stream.add({ ...sample, elapsedMs: 10, steps: 0 }, [], [], memory)
    const report = stream.report()
    assert.equal(report.memoryMiB.length, intervals)
    assert.equal(report.memoryMiB.at(-1).samples, 121)
    if (intervals === 12) assert.ok(memoryTrend(report))
  }
})

test('independent replay rejects an incomplete journal, a hidden slow player and one wrong save', () => {
  const { measurement: row, restart } = independentStage(200)
  Object.assign(row, { mode: 'mixed', route: 'vigil', transport: 'direct WS', worldStart: 30, worldEnd: 90 })
  for (const window of row.activity.slice(3)) window.mode = 'crowd'
  const half = structuredClone(row.delivery)
  for (const r of half.receivers) r.frames = 300
  row.crowd = row.distributed = half
  const head = { type: 'start', runId: row.runId, host: 11, seconds: 60 }
  const span = { type: 'interval', runId: row.runId, start: 0, seconds: 60, worldSeconds: 60, delivery: structuredClone(row.delivery) }
  const rows = [head, ...Array.from({ length: 12 }, (_, i) =>
    ({ ...pulse((i + 1) * 5000), type: 'pulse', runId: row.runId })), span]
  row.serverHealth.saves = 12
  const check = () => readObservation(rows, row, restart, 60)
  assert.equal(check().intervals, 1)
  const inspected = inspectObservation(rows)
  assert.equal(inspected.status, 'unqualified')
  assert.equal(inspected.completedSeconds, 60)
  assert.equal(inspected.clockPercent, 100)
  assert.equal(inspected.saves, 12)
  assert.equal(inspected.worstP95Ms, 120)
  assert.equal(inspected.worstGapMs, 155)
  assert.equal(inspected.timingPeaks, undefined)
  assert.throws(() => readObservation(rows.slice(0, -1), row, restart, 60))
  assert.throws(() => readObservation(rows, row, { ...restart, matchingProgress: 199 }, 60))
  rows[4].runId = 'another-run'
  assert.throws(check)
  assert.throws(() => inspectObservation(rows), /Mixed runs/)
  rows[4].runId = row.runId
  span.delivery.receivers[19].worstMs = 1001
  assert.throws(check)
  assert.throws(() => inspectObservation(rows), /Missed per-receiver/)
})

test('a synthetic continuous day reconciles all 144 intervals, 120 attacks and 17,280 pulses', t => {
  const { measurement: row, restart } = independentStage(200)
  const { runId } = row
  const seconds = 86400
  const frames = duration => {
    const report = structuredClone(row.delivery)
    for (const r of report.receivers) r.frames = duration * 10
    return report
  }
  const interval = frames(600)
  Object.assign(row, {
    mode: 'mixed', route: 'vigil', transport: 'direct WS', seconds, elapsed: seconds, worldStart: 30,
    worldEnd: seconds + 30, delivery: frames(seconds), crowd: frames(seconds / 2), distributed: frames(seconds / 2),
    activity: Array.from({ length: 8640 }, (_, i) =>
      ({ ...row.activity[0], mode: i % 6 < 3 ? 'distributed' : 'crowd' })),
  })
  for (let day = 1; day <= 120; day++) {
    const town = day % 2 ? 'Rookhaven' : 'Alderwick'
    Object.assign(row.activity[(day - 1) * 72 + 39], { siegeDay: day, attacked: true, siege: town, rally: town })
  }
  Object.assign(row.serverHealth, { windows: 17280, elapsedMs: seconds * 1000, steps: seconds * 20,
    deliveries: seconds * 2000, saves: 17280 })
  const records = [{ type: 'start', runId, host: 11, seconds }]
  for (let i = 1; i <= 17280; i++) {
    records.push({ type: 'pulse', runId, ...pulse(i * 5000) })
    if (i % 120 === 0)
      records.push({ type: 'interval', runId, seconds: 600, start: i * 5 - 600, worldSeconds: 600, delivery: interval })
  }
  const result = readObservation(records, row, restart, seconds)
  assert.equal(result.intervals, 144)
  assert.equal(result.hourlyMinima.length, 24)
  assert.equal(result.timingPeaks, undefined)
  records[0].timingVersion = 1
  assert.throws(() => readObservation(records, row, restart, seconds), /timing/i)
  const timing = {
    hostLoopMs: 27, generatorLoopMs: 22, lateMs: 10, tickMs: 33, publicationMs: 2, publicationAtMs: 50,
    progressMs: 2, backgroundMs: 0, barrierMs: 0, deliveryMs: 121.5, deliveryAtMs: 250,
    progressPhases: { captureMs: .2, writeMs: .5, flushMs: 1, publishMs: .3 },
  }
  for (const entry of records) if (entry.type === 'pulse') entry.timings = timing
  for (let i = 1; i <= 5; i++) records[i].timings = { ...timing, deliveryMs: 250 + i, generatorLoopMs: 22 + i }
  assert.throws(() => readObservation(records, row, restart, seconds), /timing/i)
  Object.assign(row.serverHealth, { longestProgressMs: 2, longestBarrierMs: 0, longestBackgroundMs: 0,
    loopPeakMs: 27, worstLateMs: 10 })
  const timed = readObservation(records, row, restart, seconds)
  assert.equal(timed.timingPeaks.generatorLoopMs, 27)
  assert.deepEqual(timed.slowWindows.map(w => w.deliveryMs), [255, 254, 253])
  const dayBytes = records.reduce((n, r) => n + Buffer.byteLength(JSON.stringify(r)) + 1, 0)
  t.diagnostic('Synthetic timing journal size in bytes ' + dayBytes)
  assert.ok(dayBytes < journalLimit)
  records.splice(121, 1)
  assert.throws(() => readObservation(records, row, restart, seconds), /interval/)
})

test('waiting for external power cannot launch after the deadline, cancellation or a code change', async () => {
  const { waitForPower } = await import('./observe-realm.mjs')
  const controller = new AbortController()
  let now = 0, plugged = false, unchanged = true
  const options = { signal: controller.signal, power: () => plugged, clock: () => now,
    pause: async () => { now += 60_000 }, unchanged: () => unchanged }
  await assert.rejects(waitForPower(options), /expired/)
  assert.equal(now, 86400000)
  unchanged = false
  plugged = true
  await assert.rejects(waitForPower(options), /Source changed/)
  unchanged = true
  await waitForPower(options)
  plugged = false
  await waitForPower({ ...options, pause: async () => { plugged = true } })
  controller.abort()
  await assert.rejects(waitForPower(options), /aborted/i)
})

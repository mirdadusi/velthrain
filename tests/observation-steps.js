import { stallSummary } from './simulation-trace.js'
import { localScenario } from './realm-scenarios.mjs'
import assert from 'node:assert/strict'
import { checkPulse, inspectObservation, requireDuration, observedMetrics } from '../tools/realm-observation.mjs'
import { realmMetrics } from '../src/server/realm-ops.js'
import { approach } from '../tools/realm-endurance.mjs'
import { WAYPOINTS } from '../src/world/places.js'
import { defend, readDefender } from './realm-route.mjs'

export function pulse(ms) {
  return {
    ms, host: 11, online: 200, freeMiB: 8192, steps: ms / 50, writes: 1,
    server: [220, 60, 25], client: [150, 40, 20], queue: 1200, saveMs: 2,
    disconnects: 0, reconnects: 0, skipped: 0, failures: 0, critical: [], warnings: [],
  }
}

export const observationSteps = {
  'a long simulation and a longer broadcast on separate cycles'(c) {
    c.cycles = [
      { cycle: 9, begin: 0, sim: 112, end: 116, cpu: 11, simCpu: 8, switches: 1 },
      { cycle: 10, begin: 116, sim: 123, end: 626, cpu: 8.5, simCpu: 3, switches: 18 },
    ]
  },
  'the replay splits the longest cycle at the end of simulation'(c) {
    c.result = stallSummary(c.cycles, [], true)
  },
  'its own phase times, uncharged time and process context switches stay together'(c) {
    assert.deepEqual(c.result.longest, { cycle: 10, elapsedMs: 510, cpuMs: 8.5, collections: 0,
      simulationMs: 7, simulationCpuMs: 3, projectionMs: 503, projectionCpuMs: 5.5,
      outsideThreadMs: 501.5, processInvoluntarySwitches: 18 })
    assert.equal(stallSummary(c.cycles, [], false).longest.outsideThreadMs, undefined)
    assert.equal(stallSummary([{ ...c.cycles[0], cpu: 117 }], [], true).longest.outsideThreadMs, 0)
  },
  'one slow elapsed cycle with little CPU work and one exactly at the threshold'(c) {
    c.cycles = [{ begin: 0, end: 50, cpu: 7 }, { begin: 64, end: 180, cpu: 10 }]
  },
  'the profiler checks for concurrent collection intervals'(c) {
    const gc = [{ startTime: 50, duration: 14 }, { startTime: 100, duration: 9 }, { startTime: 180, duration: 3 }]
    c.result = stallSummary(c.cycles, gc)
  },
  'only the slow cycle is flagged and only overlapping collections count'(c) {
    assert.deepEqual(c.result, { count: 1, withGC: 1, longest: { elapsedMs: 116, cpuMs: 10, collections: 1 } })
  },
  'a local defender already at the mill'(c) {
    c.mage = { index: 0 }
    c.test = localScenario('boss', 6, 60)
    c.test.message(c.mage, { type: 'state', patch: { world: { selka: { mill: { phase: 'gate' } } } }, hero: {} })
  },
  'the battle update changes just the mill clock'(c) {
    const encounterDelta = ['selka', 'mill', { phase: 'strike', remaining: 5.3 }]
    c.test.message(c.mage, { type: 'state', patch: { world: { encounterDelta } }, hero: {} })
  },
  'the defender sees the active phase and the next remaining time'(c) {
    assert.deepEqual(c.mage.fight, { phase: 'strike', remaining: 5.3 })
  },
  'an interrupted day with two saved pulses'(c) {
    c.records = [{ type: 'start', runId: 'day', seconds: 86400, host: 11 },
      ...[5000, 10000].map(ms => ({ type: 'pulse', runId: 'day', ...pulse(ms) }))]
  },
  'an operator inspects the journal without a shutdown measurement'(c) {
    c.report = inspectObservation(c.records)
  },
  'the inspection shows elapsed time and saves without certifying a day'({ report }) {
    assert.equal(report.status, 'unqualified')
    assert.equal(report.lastHeartbeatMs, 10000)
    assert.equal(report.saves, 2)
    assert.equal('pass' in report || 'restored' in report, false)
  },
  'a slow progress flush while a longer background save completes'(c) {
    c.metrics = observedMetrics(realmMetrics('vale'))
    c.metrics.sample({})
    c.metrics.save('vale', 'progress', 766, true, { start: 0, captured: 5, written: 10, flushed: 764 })
    c.metrics.save('vale', 'background', 800, true)
    c.metrics.publication(782)
  },
  'the observer takes two consecutive samples'(c) {
    c.windows = [c.metrics.sample({}).timings, c.metrics.sample({}).timings]
  },
  'each save class and the wait to publish appear only in the first sample'({ windows }) {
    const [first, next] = windows
    assert.deepEqual(windows.map(w => [w.progressMs, w.backgroundMs, w.publicationMs]), [[766, 800, 782], [0, 0, 0]])
    assert.equal(first.progressPhases.flushMs, 754)
    assert.equal(next.progressPhases, undefined)
  },
  'a monitored realm with two complete heartbeats'(c) {
    checkPulse(pulse(5000), 0, 11)
    checkPulse(pulse(10000), 5000, 11)
    c.last = 10000
  },
  'the next heartbeat omits a minute'(c) {
    c.next = pulse(c.last + 65000)
  },
  'continuous observation fails even if the game is healthy again'(c) {
    assert.throws(() => checkPulse(c.next, c.last, 11), /heartbeat/)
  },
  'a matching restart after a full local two-hour run'(c) {
    c.seconds = 7200
    requireDuration(c.seconds, 12, 7200)
  },
  'an operator requests a full day of evidence'(c) {
    c.requested = 86400
  },
  'the short run cannot certify a day'(c) {
    assert.throws(() => requireDuration(c.seconds, 12, c.requested), /duration/)
  },
  'a departing mage outside a visible knight warning'(c) {
    const stone = WAYPOINTS[2]
    const mage = { hp: 120, z: stone.z }
    c.sample = (time, offset, combat, events) => {
      Object.assign(mage, { time, x: stone.x + offset, combat })
      readDefender(mage, { hero: mage, events, patch: { world: { time } } })
      const input = { x: -1, z: 0, cast: 0 }
      approach(input, mage, WAYPOINTS, 0, false, false, time * 1000)
      defend(input, mage, 0)
      return input
    }
    const warning = { type: 'attack', tx: stone.x - 2, tz: stone.z, radius: 2.4, delay: .8 }
    assert.equal(c.sample(5490, 2.5, 1, [warning]).jump, undefined)
  },
  'a later position crosses into danger before impact'(c) {
    c.inputs = [c.sample(5490.4, .3, .6), c.sample(5490.5, 0, .5)]
  },
  'the mage requests one jump and waits for combat to clear before travel'(c) {
    assert.deepEqual(c.inputs.map(i => i.jump), [true, undefined])
    assert.ok(c.inputs.every(i => !i.action && i.cast === -1))
    assert.equal(c.sample(5491, 0, 0).action, 'travel:0')
  },
}

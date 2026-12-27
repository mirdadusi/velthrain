import assert from 'node:assert/strict'
import { checkPulse, requireDuration } from '../tools/realm-observation.mjs'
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

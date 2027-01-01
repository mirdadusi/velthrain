import { test } from 'node:test'
import assert from 'node:assert/strict'
import { peakGaps, resourceHistory } from './sustained-profile.mjs'

test('a late callback is distinct from a slow draw and retains work across the arrival boundary', () => {
  const before = { at: 90, callback: { start: 85, end: 97 }, links: 1, created: 5, deleted: 2,
    messages: { count: 3, first: 100, last: 300 } }
  const after = { at: 350, callback: { start: 335, end: 355, stamp: 315 }, links: 2, created: 9, deleted: 3 }
  const sample = { start: 100, framePeak: [80, 330], drawPeak: { before, after },
    tasks: [[10, 80], [25, 100], [140, 80], [350, 60]] }
  const result = peakGaps(sample)
  assert.deepEqual(result.framePeakMs, [-20, 230])
  assert.deepEqual(result.drawPeak, { fromMs: -10, toMs: 250, tailMs: 7, betweenMs: 238, leadMs: 15,
    timestampAgeMs: 20, socketEvents: 3, firstEventAfterMs: 3, lastEventBeforeMs: 35,
    links: 1, created: 4, deleted: 1, longTasks: 2 })
  delete before.messages
  assert.equal(peakGaps(sample).drawPeak.socketEvents, 0)
  assert.equal(peakGaps(sample).drawPeak.lastEventBeforeMs, null)
  assert.equal(peakGaps({ ...sample, tasks: null }).drawPeak.longTasks, null)
  before.callback = undefined
  assert.equal(peakGaps(sample).drawPeak.socketEvents, null)
  assert.equal(peakGaps(sample).drawPeak.betweenMs, null)
  assert.equal(peakGaps(sample).drawPeak.tailMs, null)
})

test('resource comparisons use the same warm destination and retain peaks across later releases', () => {
  const history = resourceHistory()
  const counts = { Texture: 12, buffers: 15 }
  history.add('Vale', counts)
  history.add('Crypt', { Texture: 300, buffers: 900 })
  counts.buffers = 25
  history.add('Vale', counts)
  assert.equal(history.read().Vale.delta, null)
  history.add('Vale', { Texture: 13, buffers: 22 })
  const { Vale, Crypt } = history.read()
  assert.equal(Crypt.delta, null)
  assert.equal(Vale.first.buffers, 15)
  assert.deepEqual(Vale.peak, { Texture: 13, buffers: 25 })
  assert.deepEqual(Vale.delta, { Texture: 1, buffers: -3 })
})

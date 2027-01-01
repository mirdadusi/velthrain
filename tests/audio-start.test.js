import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audio, hallResponse, openOutput } from '../src/audio/sound.js'

test('muted menus skip audio, and a refused WebView audio device cannot block later taps', t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'AudioContext', prior)
    else delete globalThis.AudioContext
  })
  let starts = 0
  globalThis.AudioContext = class {
    constructor() {
      starts++
      throw new Error('device unavailable')
    }
  }
  const warn = t.mock.method(console, 'warn', () => {})
  audio.volume(0)
  audio.start()
  assert.equal(starts, 0)
  audio.volume(0.5)
  for (let i = 0; i < 6; i++) {
    audio.start()
    audio.ui()
  }
  assert.equal(starts, 1)
  assert.equal(warn.mock.callCount(), 1)
})

test('a refused switch closes the silent device and tries ordinary sound once', async () => {
  const events = []
  class Device {
    constructor(options) {
      this.sinkId = options?.sinkId ?? ''
      events.push(this.sinkId.type || 'ordinary')
    }
    async suspend() {}
    async setSinkId() { throw new Error('switch unavailable') }
    async close() { events.push('closed') }
  }
  assert.equal((await openOutput(Device)).sinkId, '')
  assert.deepEqual(events, ['none', 'closed', 'ordinary'])
})

test('the 44.1 kHz impulse preserves every sample and the early cutoff', () => {
  const rate = 44100
  let seed = 7
  const next = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const original = Math.random
  const channels = []
  try {
    Math.random = next
    hallResponse({
      sampleRate: rate,
      createBuffer(count, length) {
        for (let i = 0; i < count; i++) channels.push(new Float32Array(length))
        return { getChannelData: index => channels[index] }
      },
    })
  } finally {
    Math.random = original
  }
  seed = 7
  for (const data of channels) {
    let last = 0
    const expected = new Float32Array(Math.floor(rate * 2.7))
    for (let i = 0; i < expected.length; i++) {
      const t = i / rate
      last = last * 0.78 + (-0.22 + next() * 0.44)
      if (t > 0.027) expected[i] = last * Math.exp(-2.44 * t)
    }
    assert.deepEqual(data, expected)
  }
})

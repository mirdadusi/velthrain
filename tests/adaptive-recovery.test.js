import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveGraphics } from '../src/client/mobile-runtime.js'
import { adaptiveBuffer, lightingQuality, shadowSize, worldShadowSize } from '../src/render/frame-budget.js'
import { qualityTask } from '../src/render/adaptation.js'

test('a queued graphics change runs between frames once and a manual reset cancels any older request', () => {
  const jobs = [], seen = []
  const queue = qualityTask(q => seen.push(q), fn => jobs.push(fn))
  queue.schedule(1)
  queue.schedule(.75)
  assert.deepEqual(seen, [])
  assert.equal(jobs.length, 1)
  jobs.shift()()
  assert.deepEqual(seen, [.75])
  queue.schedule(.6)
  queue.cancel()
  queue.schedule(1.25)
  jobs.shift()()
  assert.deepEqual(seen, [.75])
  jobs.shift()()
  assert.deepEqual(seen, [.75, 1.25])
})

test('a pair of isolated interruptions and a brief cluster preserve both Balanced and Ultra on a fast screen', () => {
  for (const ceiling of [1, 2]) for (const hz of [60, 120]) {
    const scene = adaptiveGraphics()
    scene.reset(ceiling)
    for (let i = 0; i < hz * 40; i++) {
      const dt = i === hz * 3 ? .54 : i === hz * 28 ? 4.15 : i === hz * 29 ? .46 :
        i === 6 * hz || i === 7 * hz ? .35 : i >= 10 * hz && i < 10 * hz + 6 ? .1 : 1 / hz
      assert.equal(scene.sample(dt), undefined)
    }
  }
})

test('manual presets and explicit shadow overrides remain authoritative during adaptation', () => {
  for (const preset of [.75, 1, 1.25, 2]) for (const shadow of [-1, 0, 2048]) {
    const s = { mobile: true, adaptive: true, quality: .6, preset, shadow }
    assert.equal(worldShadowSize(s), shadowSize(preset, true, shadow))
    assert.equal(lightingQuality(s), preset)
    assert.equal(lightingQuality({ ...s, adaptive: false, quality: .75 }), .75)
  }
})

const settings = { mobile: true, adaptive: true, priority: 'auto', quality: .6, preset: .75 }

test('a single long frame cannot blur a capped tablet, repeated long frames still count', () => {
  for (const gap of [.25, .8, 2]) {
    const pixels = adaptiveBuffer()
    for (let i = 0; i < 300; i++) {
      assert.equal(pixels.sample(i === 25 ? gap : 1 / 30, settings), false)
    }
    for (let i = 0; i < 450; i++) pixels.sample(i % 15 ? 1 / 60 : .8, settings)
    assert.equal(pixels.quality(settings), .6)
  }
})

test('steady 30 Hz restores Low without climbing to Balanced or mistaking 28 fps for the cap', () => {
  const governor = adaptiveGraphics()
  governor.reset(1)
  for (let i = 0; i < 210; i++) governor.sample(1 / 15)
  for (let i = 0; i < 600; i++) assert.equal(governor.sample(1 / 28), undefined)
  const changes = []
  for (let i = 0; i < 1800; i++) {
    const next = governor.sample(i % 3 === 0 ? .033 : .0335)
    if (next !== undefined) changes.push(next)
  }
  assert.deepEqual(changes, [.75])
})

test('a scene promotion waits for the automatic image to recover and excludes the menu', () => {
  const governor = adaptiveGraphics()
  governor.reset(.75)
  for (let i = 0; i < 90; i++) governor.sample(1 / 15)
  for (let i = 0; i < 1000; i++) assert.equal(governor.sample(1 / 60, false), undefined)
  for (let i = 0; i < 360; i++) assert.equal(governor.sample(1 / 60), undefined)
  governor.sample(0)
  for (let i = 0; i < 300; i++) assert.equal(governor.sample(1 / 60), undefined)
  const changes = []
  for (let i = 0; i < 360; i++) {
    const next = governor.sample(1 / 60)
    if (next !== undefined) changes.push(next)
  }
  assert.deepEqual(changes, [.75])
})

test('repeated failed promotions back off on both controllers, and still retry when work clears', () => {
  const scene = adaptiveGraphics()
  let quality = scene.reset(1.25)
  let raises = 0
  for (let elapsed = 0; elapsed < 180;) {
    const delta = 1 / (quality === 1.25 ? 35 : 60)
    const next = scene.sample(delta)
    if (next > quality) raises++
    quality = next ?? quality
    elapsed += delta
  }
  assert.ok(raises >= 2 && raises <= 6, 'scene retries ' + raises)
  for (let i = 0; i < 3000; i++) quality = scene.sample(1 / 60) ?? quality
  assert.equal(quality, 1.25)

  const pixels = adaptiveBuffer()
  raises = 0
  for (let elapsed = 0; elapsed < 180;) {
    const q = pixels.quality(settings)
    const delta = 1 / (q === .75 ? 23 : 40)
    if (pixels.sample(delta, settings) && pixels.quality(settings) > q) raises++
    elapsed += delta
  }
  assert.ok(raises >= 2 && raises <= 12, 'pixel retries ' + raises)
  for (let i = 0; i < 1800; i++) pixels.sample(1 / 60, settings)
  assert.equal(pixels.quality(settings), .75)
})

test('interrupted recovery cannot jump from emergency to sharp with one short burst', () => {
  const pixels = adaptiveBuffer()
  for (let i = 0; i < 60; i++) pixels.sample(1 / 15, settings)
  assert.equal(pixels.quality(settings), .6)
  for (const gap of [0, NaN, 3, .8]) {
    pixels.sample(0, settings)
    for (let i = 0; i < 155; i++) pixels.sample(1 / 60, settings)
    pixels.sample(gap, settings)
    for (let i = 0; i < 155; i++) pixels.sample(1 / 60, settings)
    assert.equal(pixels.quality(settings), .6)
  }
})

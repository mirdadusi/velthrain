// node tests/delivery-browser.mjs (or set WEBKIT_BIN to Playwright's pw_run.sh)
// A real local public realm, a temporary account and the shipped client.
// The only injected delay is between socket receipt and the game handler.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'
import { validReport } from '../src/net/diagnostics.js'

const viewport = { width: 1376, height: 900 }
const delays = [95, 160, 80, 370, 1104]
const safari = process.env.WEBKIT_BIN

function inject({ quality, delays }) {
  localStorage.setItem('dd.settings', JSON.stringify({ quality, adaptive: false, resolution: 100 }))
  const probe = window.probe = { batches: [], ack: 0, welcomes: 0, ordered: true }
  let firstMove, previous, batch
  function frame() {
    if (batch) batch.frames++
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.WebSocket = class extends window.WebSocket {
    send(data) {
      const m = JSON.parse(data)
      if (m.type === 'input' && m.seq) {
        if (m.x || m.z) {
          firstMove ??= m.seq
          if (batch) batch.renewals++
        } else if (firstMove) probe.stop = m.seq
      }
      return super.send(data)
    }
    set onmessage(handler) {
      if (!handler) { super.onmessage = handler; return }
      const queue = []
      const deliver = event => {
        const m = JSON.parse(event.data)
        if (m.type === 'welcome') probe.welcomes++
        if (m.type === 'state') {
          previous = m.hero.id ? m.hero : { ...previous, ...m.hero }
          if (m.ack != null) {
            if (m.ack < probe.ack) probe.ordered = false
            probe.ack = m.ack
          }
          if (probe.stop && probe.ack >= probe.stop) {
            probe.rest ??= { x: previous.x, z: previous.z, updates: 0 }
            if (probe.rest.x !== previous.x || probe.rest.z !== previous.z) probe.sliding = true
            probe.rest.updates++
          }
        }
        handler.call(this, event)
        return m.type === 'state'
      }
      super.onmessage = event => {
        if (batch) { queue.push(event); return }
        // Start each hold on a fresh acknowledged state. Even non-state
        // packets must stay in order as the game drains a delayed burst.
        if (!deliver(event) || !firstMove || probe.ack < firstMove || !delays.length) return
        const { x, z } = previous
        const start = performance.now()
        batch = { targetMs: delays.shift(), updates: 0, frames: 0, renewals: 0 }
        setTimeout(() => {
          batch.actualMs = Math.round(performance.now() - start)
          for (const queued of queue) if (deliver(queued)) batch.updates++
          queue.length = 0
          batch.distance = +Math.hypot(previous.x - x, previous.z - z).toFixed(2)
          probe.batches.push(batch)
          batch = undefined
        }, batch.targetMs)
      }
    }
    get onmessage() { return super.onmessage }
  }
}

async function trial(browser, quality) {
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-delivery-'))
  const assets = staticSite(resolve('dist'))
  const http = createServer((req, res) => {
    if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
    return assets(req, res)
  })
  const stop = attachRooms(http, { dataDir })
  const errors = []
  let page
  try {
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
    const origin = 'http://127.0.0.1:' + http.address().port
    page = await browser.newPage({ viewport, locale: 'en-US', hasTouch: true, isMobile: true })
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (r.method() === 'POST') errors.push('Unexpected upload') })
    await page.addInitScript(inject, { quality, delays })
    await page.goto(origin)
    await page.waitForSelector('.census.ready')
    const password = randomUUID()
    await page.fill('#accountName', 'Willow')
    await page.fill('#pass', password)
    await page.fill('#passAgain', password)
    await page.check('#conduct')
    await page.click('#accountForm button')
    await page.waitForSelector('.scenic #heroName:has-text("Willow")')
    await page.waitForSelector('#loading', { state: 'hidden' })
    await page.waitForTimeout(1500)
    await page.keyboard.down('d')
    await page.waitForFunction(count => window.probe.batches.length === count, delays.length)
    await page.keyboard.up('d')
    await page.waitForFunction(() => window.probe.rest?.updates >= 5)
    const probe = await page.evaluate(() => window.probe)
    await page.click('[data-do=pause]')
    await page.click('#panel [data-do=settings]')
    await page.click('#panel [data-do=diagnostics]')
    const report = JSON.parse(await page.textContent('#diagnosticPayload'))
    const { game, revision, graphics, session, timing, timeline } = report
    const ms = timeline.reduce((n, r) => n + r.ms, 0)
    const fps = timeline.reduce((n, r) => n + r.frames, 0) * 1000 / ms
    console.log(JSON.stringify({ engine: safari ? 'WebKit' : 'Chrome', game, revision,
      quality: quality === 2 ? 'Ultra' : 'High', batches: probe.batches, fps: +fps.toFixed(1),
      longest: session.longest, stalls: session.stalls, timing }))
    assert.ok(validReport(report))
    assert.equal(report.mode, 'online')
    assert.equal(graphics.adaptive, false)
    assert.equal(graphics.quality, quality)
    assert.deepEqual([graphics.width, graphics.height], [viewport.width, viewport.height])
    assert.deepEqual(probe.batches.map(b => b.targetMs), delays)
    const outage = probe.batches.at(-1)
    assert.ok(outage.frames >= 3 && outage.renewals >= 2, 'The client stopped animating or renewing movement')
    assert.ok(outage.distance > 0 && outage.updates >= 3, 'No authoritative motion during the outage')
    assert.ok(probe.ordered && !probe.sliding && probe.ack >= probe.stop)
    assert.equal(probe.welcomes, 1)
    assert.ok(timing.longestGapMs >= 1000 && timing.gapDetail.over300 >= 2)
    assert.equal(http.realmStatus().online, 1)
    assert.deepEqual(errors, [])
    return timing.delivery
  } finally {
    await page?.close()
    stop()
    http.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
}

const browser = safari ? await webkit.launch({ executablePath: safari }) : await chromium.launch({ channel: 'chrome' })
try {
  const high = await trial(browser, 1.25)
  const ultra = await trial(browser, 2)
  for (const delivery of [high, ultra]) {
    assert.ok(delivery?.samples > 0 && delivery.gaps >= 2, 'Missing paired delivery observations')
    assert.ok(delivery.burstGaps >= 1, 'No ordered burst detected')
    assert.ok(delivery.peak.gapMs >= 1000 && delivery.peak.spacingMs < 250, 'Delayed receipt should exceed send spacing')
    assert.ok(delivery.heldGaps >= 1 && delivery.peak.held, 'No bounded walk observed during the outage')
  }
} finally {
  await browser.close()
}

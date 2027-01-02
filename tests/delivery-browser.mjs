// node tests/delivery-browser.mjs (or set WEBKIT_BIN to Playwright's pw_run.sh)
// A real local public realm, a temporary account and the shipped client.
// Default delay is after socket receipt. DELIVERY_PHASES=1 also isolates
// the TCP relay and the browser thread in fresh, independent sessions.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { connect, createServer as tcpServer } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'
import { validReport } from '../src/net/diagnostics.js'

// DELIVERY_STICK=1 releases the on-screen stick during a timer and downlink interruption.
const stickTrial = process.env.DELIVERY_STICK === '1'
const viewport = stickTrial || process.env.DELIVERY_PHONE === '1' ? { width: 390, height: 844 } : { width: 1376, height: 900 }
const sequence = [95, 160, 80, 370, 1104, 1300]
const safari = process.env.WEBKIT_BIN

// Pass the original HTTP upgrade and WebSocket bytes through unchanged.
// Measure TCP chunks, not frames. Only the test pauses one direction at a time.
async function relay(http) {
  const sockets = new Set()
  let gamePort, lastIn, lastOut, gated = false
  let flush, gameClient
  const stats = { inMax: 0, outMax: 0, bufferedBytes: 0 }
  http.on('upgrade', req => { gamePort = req.socket.remotePort })
  const listener = tcpServer(client => {
    const upstream = connect(http.address().port, '127.0.0.1')
    client.setNoDelay()
    upstream.setNoDelay()
    for (const s of [client, upstream]) {
      sockets.add(s)
      s.on('error', () => s.destroy())
      s.on('close', () => {
        sockets.delete(s)
        client.destroy()
        upstream.destroy()
      })
    }
    client.pipe(upstream)
    const send = chunk => {
      if (upstream.localPort === gamePort && lastOut !== undefined) {
        const now = performance.now()
        stats.outMax = Math.max(stats.outMax, Math.round(now - lastOut))
        lastOut = now
      }
      if (!client.write(chunk)) upstream.pause()
    }
    client.on('drain', () => upstream.resume())
    const queue = []
    upstream.on('data', chunk => {
      if (upstream.localPort === gamePort) gameClient = client
      if (upstream.localPort === gamePort && lastIn !== undefined) {
        const now = performance.now()
        stats.inMax = Math.max(stats.inMax, Math.round(now - lastIn))
        lastIn = now
        if (gated) {
          stats.bufferedBytes += chunk.length
          assert.ok(stats.bufferedBytes < 1024 * 1024)
          queue.push(chunk)
          flush ??= () => { for (const item of queue) send(item); queue.length = 0 }
          return
        }
      }
      send(chunk)
    })
    upstream.on('end', () => client.end())
  })
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  return {
    port: listener.address().port, stats,
    start(phase) {
      assert.ok(gamePort)
      lastIn = lastOut = performance.now()
      gated = phase === 'transport'
      if (phase === 'uplink') gameClient.pause()
    },
    release() { gated = false; gameClient?.resume(); flush?.() },
    close() {
      listener.close()
      for (const s of sockets) s.destroy()
    },
  }
}

function inject({ quality, delays, timer }) {
  localStorage.setItem('dd.settings', JSON.stringify({ quality, adaptive: false, resolution: 100 }))
  const probe = window.probe = { batches: [], ack: 0, welcomes: 0, ordered: true }
  if (timer) {
    // Defer only the 30 Hz control timer. Frames and socket dispatch continue.
    const interval = window.setInterval.bind(window)
    window.setInterval = (fn, delay, ...args) => interval(
      delay === 1000 / 30 ? (...params) => {
        if (probe.defer) probe.skipped = (probe.skipped ?? 0) + 1
        else fn(...params)
      } : fn, delay, ...args)
  }
  let firstMove, previous, batch, lastEntry, lastStamp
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
          if (probe.lift != null) probe.staleMove = true
          firstMove ??= m.seq
          if (timer) {
            const now = performance.now()
            if (probe.lastMove) probe.renewalMax = Math.max(probe.renewalMax ?? 0, Math.round(now - probe.lastMove))
            probe.lastMove = now
            if (probe.defer) probe.renewals = (probe.renewals ?? 0) + 1
          }
          if (batch) batch.renewals++
        } else if (firstMove) {
          if (probe.lift != null) probe.stopMs ??= Math.round(performance.now() - probe.lift)
          probe.stop = m.seq
        }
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
          const hero = m.hero.id ? m.hero : { ...previous, ...m.hero }
          if (previous && firstMove && !probe.stop) {
            if (hero.x === previous.x && hero.z === previous.z) {
              probe.stationary = (probe.stationary ?? 0) + 1
              probe.maxStationary = Math.max(probe.maxStationary ?? 0, probe.stationary)
            } else probe.stationary = 0
          }
          previous = hero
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
        if (firstMove && !probe.stop) {
          const now = performance.now()
          if (lastEntry !== undefined) {
            probe.maxEntry = Math.max(probe.maxEntry ?? 0, Math.round(now - lastEntry))
            probe.maxStamp = Math.max(probe.maxStamp ?? 0, Math.round(event.timeStamp - lastStamp))
          }
          lastEntry = now
          lastStamp = event.timeStamp
          probe.moving = (probe.moving ?? 0) + 1
        }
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

async function holdStick(page) {
  const stick = page.locator('#walk')
  await stick.waitFor({ state: 'visible' })
  const box = await stick.boundingBox()
  const x = box.x + box.width * .84, y = box.y + box.height * .5
  await stick.evaluate(el => el.addEventListener('pointerup', event => {
    window.probe.pointer = event.pointerType
    window.probe.lift = performance.now()
  }, { once: true }))
  if (safari) {
    // Playwright WebKit supports taps but no sustained touch injection.
    await page.mouse.move(x, y)
    await page.mouse.down()
    return () => page.mouse.up()
  }
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y }] })
  return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

async function trial(browser, quality, phase = 'sequence') {
  const hold = 1168
  const throttled = phase === 'timer' || phase === 'stick'
  const delays = phase === 'sequence' ? sequence : phase === 'handler' ? [hold] : []
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-delivery-'))
  const assets = staticSite(resolve('dist'))
  const http = createServer((req, res) => {
    if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
    return assets(req, res)
  })
  const stop = attachRooms(http, { dataDir })
  const errors = []
  let page, proxy
  try {
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
    if (phase !== 'direct' && phase !== 'sequence') proxy = await relay(http)
    const origin = 'http://127.0.0.1:' + (proxy?.port ?? http.address().port)
    page = await browser.newPage({ viewport, locale: 'en-US', hasTouch: true, isMobile: true })
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (r.method() === 'POST') errors.push('Unexpected upload') })
    await page.addInitScript(inject, { quality, delays, timer: throttled })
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
    const lift = phase === 'stick' ? await holdStick(page) : undefined
    if (!lift) await page.keyboard.down('d')
    if (phase !== 'sequence') {
      await page.waitForFunction(() => window.probe.moving >= 3)
      if (throttled) await page.evaluate(() => { window.probe.defer = true })
      proxy?.start(lift ? 'transport' : phase)
      if (lift) {
        const start = performance.now()
        await wait(700)
        await lift()
        await wait(Math.max(0, hold - (performance.now() - start)))
        assert.ok(await page.evaluate(() => window.probe.stop), 'No stop sent before the downlink reopened')
      } else if (phase === 'busy') {
        // Block only this disposable page. The loopback server and relay
        // continue to run on the Node event loop.
        await page.evaluate(ms => {
          const end = performance.now() + ms
          while (performance.now() < end) { /* intentional long task */ }
        }, hold)
      } else await wait(hold)
      proxy?.release()
      if (throttled) await page.evaluate(() => { window.probe.defer = false })
      await page.waitForTimeout(500)
    }
    await page.waitForFunction(count => window.probe.batches.length === count, delays.length)
    if (!lift) await page.keyboard.up('d')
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
      phase, viewport, quality, relay: proxy?.stats, maxEntry: probe.maxEntry, maxStamp: probe.maxStamp,
      pointer: probe.pointer, stopMs: probe.stopMs,
      maxStationary: probe.maxStationary, renewals: probe.renewals, renewalMax: probe.renewalMax, skipped: probe.skipped, batches: probe.batches, fps: +fps.toFixed(1),
      longest: session.longest, stalls: session.stalls, timing }))
    assert.ok(validReport(report))
    assert.equal(report.mode, 'online')
    assert.equal(graphics.adaptive, false)
    assert.equal(graphics.quality, quality)
    assert.deepEqual([graphics.width, graphics.height], [viewport.width, viewport.height])
    assert.deepEqual(probe.batches.map(b => b.targetMs), delays)
    if (delays.length) {
      const outage = probe.batches.at(-1)
      assert.ok(outage.frames >= 3 && outage.renewals >= 2, 'The client stopped animating or renewing movement')
      assert.ok(outage.distance > 0 && outage.updates >= 3, 'No authoritative motion during the outage')
    }
    if (phase === 'timer') {
      assert.ok(probe.skipped > 5 && probe.renewals >= 4 && probe.renewals <= 8 && probe.renewalMax < 300,
        'Movement lost its lease or flooded the socket during a throttled timer')
    }
    if (phase === 'uplink') {
      assert.ok(probe.maxEntry < 250 && probe.maxStationary >= 8,
        'Expected fresh host updates with a stationary mage after the lease expired')
    }
    if (lift) {
      assert.equal(probe.pointer, safari ? 'mouse' : 'touch')
      assert.ok(probe.skipped > 5 && probe.renewals >= 2 && probe.renewalMax < 300)
      assert.ok(probe.stopMs >= 0 && probe.stopMs < 300 && !probe.staleMove)
    }
    if (phase === 'transport' || lift) assert.ok(proxy.stats.bufferedBytes && proxy.stats.outMax >= 1000)
    if (phase === 'busy') assert.ok(session.longest >= 1000)
    if (['handler', 'transport', 'busy'].includes(phase)) {
      assert.ok(timing.delivery.peak.gapMs >= 1000)
      assert.ok(timing.delivery.burstGaps >= 1)
    }
    assert.ok(probe.ordered && !probe.sliding && probe.ack >= probe.stop)
    assert.equal(probe.welcomes, 1)
    if (phase === 'sequence') assert.ok(timing.longestGapMs >= 1000 && timing.gapDetail.over300 >= 2)
    assert.equal(http.realmStatus().online, 1)
    assert.deepEqual(errors, [])
    return timing.delivery
  } finally {
    await page?.close()
    proxy?.close()
    stop()
    http.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
}

const browser = safari ? await webkit.launch({ executablePath: safari }) : await chromium.launch({ channel: 'chrome' })
try {
  if (stickTrial) {
    await trial(browser, 1, 'stick')
  } else if (process.env.DELIVERY_PHASES === '1') {
    for (const phase of ['timer', 'direct', 'relay', 'uplink', 'transport', 'handler', 'busy']) await trial(browser, 1, phase)
  } else {
    const high = await trial(browser, 1.25)
    const ultra = await trial(browser, 2)
    for (const delivery of [high, ultra]) {
      assert.ok(delivery?.samples > 0 && delivery.gaps >= 2, 'Missing paired delivery observations')
      assert.ok(delivery.burstGaps >= 1, 'No ordered burst detected')
      assert.ok(delivery.peak.gapMs >= 1000 && delivery.peak.spacingMs < 250, 'Delayed receipt should exceed send spacing')
      assert.ok(delivery.heldGaps >= 1 && delivery.peak.held, 'No bounded walk observed during the outage')
    }
  }
} finally {
  await browser.close()
}

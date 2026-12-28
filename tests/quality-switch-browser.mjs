// node tests/quality-switch-browser.mjs [path/to/dist]
// A fixed walk on a disposable online realm. Only rAF arguments are
// synthetic. No sleeps, busy loops, driver queries or GPU synchronization.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { WebSocketServer } from 'ws'
import { createWorld, join, step } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { staticSite } from '../src/server/static-site.js'

const viewport = { width: 1376, height: 900 }
const balanced = [1376, 900], low = [1032, 675]
const profiles = ['fixed Balanced', 'adaptive Balanced', 'fixed Low']
const first = 120, count = first + 40
const drive = [460, 460, 460]

function watch({ quality, adaptive, first, drive, count }) {
  localStorage.setItem('dd.settings', JSON.stringify({ quality, adaptive, resolution: 100, shadow: -1 }))
  const gl = WebGL2RenderingContext.prototype
  const request = window.requestAnimationFrame.bind(window)
  const totals = { compiles: 0, links: 0 }
  let frame, stamp, clock, active = false, measuring = false, pressure
  const frames = []
  for (const [method, key] of [['compileShader', 'compiles'], ['linkProgram', 'links']]) {
    const original = gl[method]
    gl[method] = function (...args) {
      if (this.canvas.id === 'realm') totals[key]++
      return original.apply(this, args)
    }
  }
  for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const original = gl[method]
    gl[method] = function () {
      if (frame && !frame.draw && this.canvas.id === 'realm') {
        frame.draw = performance.now()
        frame.buffer = [this.canvas.width, this.canvas.height]
      }
      return original.apply(this, arguments)
    }
  }

  window.requestAnimationFrame = fn => request(function (now) {
    // All callbacks in one browser refresh must see the same synthetic
    // timestamp. Keep the pre-game loading and browser clocks untouched.
    if (now !== stamp) {
      stamp = now
      if (!active && document.querySelector('#loading')?.hidden && document.querySelector('.scenic #heroName'))
        active = true
      pressure = measuring && drive[frames.length - first]
      clock = active && clock != null ? clock + (pressure || 1000 / 60) : now
    }
    if (!measuring || frames.length === count) return fn.call(this, clock)
    const start = performance.now()
    const before = { ...totals }
    frame = { start, pressure }
    try {
      return fn.call(this, clock)
    } finally {
      if (frame.draw) {
        frame.callback = performance.now() - start
        frame.links = totals.links - before.links
        frame.compiles = totals.compiles - before.compiles
        frame.cumulative = { ...totals }
        frames.push(frame)
      }
      frame = undefined
    }
  })
  window.probe = {
    begin() { measuring = true },
    ready() { return frames.length === count },
    read() {
      const canvas = document.querySelector('#realm')
      if (document.hidden || !document.querySelector('#loading').hidden || canvas.getContext('webgl2').isContextLost())
        throw Error('Interrupted render')
      return { frames, viewport: [innerWidth, innerHeight, devicePixelRatio], zone: document.querySelector('#zone').textContent,
        bundle: document.querySelector('script[type=module]').src.split('/').pop() }
    },
  }
}

const round = value => +value.toFixed(1)
function summarize(profile, { frames, bundle, zone, viewport: windowSize }) {
  assert.deepEqual(windowSize, [viewport.width, viewport.height, 1])
  assert.deepEqual(frames.filter(f => f.pressure).map(f => f.pressure), drive)
  assert.equal(zone, 'Sanctuary')
  assert.equal(frames.length, count)
  assert.ok(frames[0].cumulative.links && frames[0].cumulative.compiles)
  const start = profile === 'fixed Low' ? low : balanced
  const target = profile === 'fixed Balanced' ? balanced : low
  assert.deepEqual(frames[0].buffer, start)
  assert.deepEqual(frames.at(-1).buffer, target)
  const changed = frames.findIndex(f => f.buffer[0] !== start[0])
  if (profile === 'adaptive Balanced') assert.ok(changed >= first, 'Missing adaptive transition')
  else assert.equal(changed, -1)
  // Follow the observed change on adaptive builds, and use the frame
  // after the last pressure sample for the two fixed controls.
  const anchor = changed < 0 ? first + drive.length : changed
  assert.ok(anchor + 1 < count, 'Missing the first frame after the switch')
  const focus = frames[anchor]
  const draws = frames.slice(first).map((f, i) => f.draw - frames[first + i - 1].draw)
  const gaps = frames.slice(first).map((f, i) => f.start - frames[first + i - 1].start)
  const delta = k => frames.at(-1).cumulative[k] - frames[first - 1].cumulative[k]
  return { bundle, profile, zone, from: start, to: target, syntheticIntervalsMs: drive, measuredFrames: gaps.length,
    compiles: delta('compiles'), links: delta('links'), firstTarget: {
      index: anchor, compiles: focus.compiles, links: focus.links, callbackMs: round(focus.callback),
      firstDrawMs: round(focus.draw - focus.start), nextFrameMs: round(frames[anchor + 1].start - focus.start),
    }, maxDrawGapMs: round(Math.max(...draws)), maxFrameMs: round(Math.max(...gaps)),
    stalls250: gaps.filter(ms => ms >= 250).length }
}

async function trial(browser, profile) {
  const room = { world: createWorld() }
  room.world.publicRealm = true
  const hero = join(room.world, 'test', 'Rowan')
  const peer = { id: hero.id, packed: true }
  const assets = staticSite(resolve(process.argv[2] || 'dist'))
  const server = createServer((req, res) => {
    if (req.url === '/realm-status') return res.end(JSON.stringify({ available: true, online: 0, capacity: 1 }))
    return assets(req, res)
  })
  const sockets = new WebSocketServer({ server, path: '/party' })
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: 'en-US' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  let timer
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    await page.addInitScript(watch, { quality: profile === 'fixed Low' ? .75 : 1,
      adaptive: profile === 'adaptive Balanced', first, drive, count })
    await page.goto('http://127.0.0.1:' + server.address().port + '/')
    await page.waitForSelector('.census.ready')
    const password = randomUUID()
    await page.fill('#accountName', hero.name)
    await page.fill('#pass', password)
    await page.fill('#passAgain', password)
    await page.check('#conduct')
    const signal = AbortSignal.timeout(30000)
    const pending = once(sockets, 'connection', { signal }).then(async ([socket]) => {
      const [request] = await once(socket, 'message', { signal })
      assert.equal(JSON.parse(request).type, 'account')
      const { world } = JSON.parse(realmBroadcast(room, [])(peer, true))
      world.players[hero.id] = hero
      socket.send(JSON.stringify({ type: 'welcome', code: 'ashen-vale', id: hero.id, world, capacity: 1 }))
      return socket
    })
    const [socket] = await Promise.all([pending, page.click('#accountForm .primary')])
    await page.waitForSelector('.scenic #heroName:has-text("Rowan")')
    await page.waitForSelector('#loading', { state: 'hidden' })
    let ticks = 0, distance = 0
    timer = setInterval(() => {
      const x = Math.floor(ticks++ / 10) % 2 ? -1 : 1
      const before = hero.x
      const events = step(room.world, { [hero.id]: { x, z: 0, cast: -1 } }, .05)
      distance += Math.abs(hero.x - before)
      socket.send(realmBroadcast(room, events)(peer))
    }, 50)
    await page.evaluate(() => window.probe.begin())
    await page.waitForFunction(() => window.probe.ready(), null, { timeout: 30000 })
    assert.equal(socket.readyState, 1)
    assert.ok(distance > 0, 'No movement during trial')
    assert.deepEqual(errors, [])
    return summarize(profile, await page.evaluate(() => window.probe.read()))
  } finally {
    clearInterval(timer)
    await page.close()
    for (const socket of sockets.clients) socket.terminate()
    sockets.close()
    server.close()
  }
}

const browser = process.env.WEBKIT_BIN
  ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
  : await chromium.launch({ channel: 'chrome',
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] })
try {
  const rows = []
  for (const profile of profiles) {
    const row = await trial(browser, profile)
    rows.push(row)
    console.log(JSON.stringify(row))
  }
  // Include all three rows when comparing against a failing reference.
  const transition = rows[1].firstTarget
  assert.equal(transition.links, 0, 'First adaptive Low frame linked new programs')
  assert.equal(transition.compiles, 0, 'First adaptive Low frame compiled new shaders')
  assert.ok(transition.index >= first + drive.length, 'Changed before the third interruption finished')
} finally {
  await browser.close()
}

// One real draw per browser callback. Only the optional fence trial probes the command queue.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { fixtures } from '../tools/art-browser.mjs'

async function exercise({ mobile, trace, minute, probe }) {
  await import('/@vite/env')
  let seed = 937
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const { createView, observeImages } = await import('/src/render/view.js')
  const { createWorld, join } = await import('/src/core/sim.js')
  const world = createWorld()
  world.time = 35
  const hero = join(world, 'me', 'Rune')
  Object.assign(hero, { x: 0, z: 0 })
  const peers = Array.from({ length: 12 }, (_, i) => {
    const p = join(world, 'ally' + i, 'Ally' + i)
    return Object.assign(p, { armor: 0, weapon: 0, appearance: i % 2 ? 'woman' : 'man' })
  })
  const enemy = world.enemies[0]
  Object.assign(enemy, { x: 0, z: 6, yaw: Math.PI, aggro: true, radius: 2.6, tx: 0, tz: 0 })
  function move(frame, change = -1) {
    world.time = 35 + frame / 60
    enemy.windup = 1 - frame % 60 / 60
    peers.forEach((p, i) => {
      const angle = i * Math.PI / 6 + frame * .007
      const r = i % 2 ? 4 : 15
      Object.assign(p, { x: r * Math.cos(angle), z: r * Math.sin(angle), yaw: -angle })
      if (change >= 0) Object.assign(p, {
        armor: 1 + (i + change) % 7, weapon: 1 + (Math.floor(i / 7) + change * 2) % 7, sunMantle: true,
      })
    })
  }
  move(0)
  const canvas = document.querySelector('#realm')
  const quality = mobile ? .75 : 2
  const images = observeImages()
  const view = await createView(canvas, document.querySelector('#labels'), {
    mobile, quality, preset: quality, resolution: 100, adaptive: false, shadow: -1,
  })
  try { await view.prepare(hero, images) } finally { images.release() }
  // Use actual callback entry for durations. Record the browser timestamp
  // separately so a stale frame can be distinguished from a new one.
  let stamp
  const tick = () => new Promise(resolve => requestAnimationFrame(time => {
    stamp = time
    resolve(performance.now())
  }))
  const report = rows => {
    const sorted = rows.slice().sort((a, b) => a - b)
    const at = p => +sorted[Math.ceil(p * rows.length) - 1].toFixed(2)
    return { median: at(.5), p95: at(.95), max: at(1), over50: rows.filter(t => t > 50).length,
      over100: rows.filter(t => t > 100).length, atLeast250: rows.filter(t => t >= 250).length,
      worstFrame: rows.indexOf(sorted.at(-1)) + 1 }
  }
  // Test-only. Sample one independent task after submission and inspect
  // its fence just once, without forcing a flush or waiting for the GPU.
  const channel = probe === '1' && new MessageChannel()
  const gl = canvas.getContext('webgl2')
  let pending, alarm, taskMs, status, submitted, ticket = 0
  function discard() {
    if (pending) gl.deleteSync(pending)
    pending = null
  }
  function inspect(id) {
    if (id !== ticket) return
    taskMs = performance.now() - submitted
    status = 'unavailable'
    if (!pending) return
    const state = gl.clientWaitSync(pending, 0, 0)
    if (state === gl.ALREADY_SIGNALED || state === gl.CONDITION_SATISFIED) status = 'complete'
    else if (state === gl.TIMEOUT_EXPIRED) status = 'pending'
    discard()
  }
  if (channel) channel.port1.onmessage = ({ data }) => inspect(data)
  try {
    view.resize()
    view.center()
    view.vista(true, true)
    await view.arrive(world, 'me', false)
    // Optional CPU boundaries use the existing profiler callbacks. Never
    // request a GPU result or retain the actor graph in the report.
    let actors, effects, transforms, begin, end, worst
    const sample = trace ? {
      actors() { actors = performance.now() },
      effects() { effects = performance.now() },
      transforms() { transforms = performance.now() },
      beginDraw() { begin = performance.now() },
      endDraw() { end = performance.now() },
    } : undefined
    const draw = () => view.render(world, 'me', 1 / 60, [], undefined, false, undefined, undefined, sample)
    const start = await tick()
    draw()
    const first = await tick() - start
    for (let i = 0; i < 24; i++) { draw(); await tick() }
    const gaps = [], draws = []
    const dressed = new Set()
    let lastFit = 0
    window.onFit = rig => {
      if (!dressed.has(rig)) lastFit = gaps.length + 1
      dressed.add(rig)
    }
    const windows = []
    const probes = { complete: 0, pending: 0, unavailable: 0, late: 0 }
    let previous = await tick()
    const startTime = previous
    const frames = minute ? 14400 : trace ? 480 : 180
    let wave = -1
    for (let i = 1; i <= frames; i++) {
      const elapsed = previous - startTime
      if (minute && elapsed >= 60000) break
      const section = minute ? Math.floor(elapsed / 15000) : 0
      const change = wave !== section
      if (document.hidden) throw Error('A hidden page interrupted the crowd route')
      if (change) {
        if (section !== windows.length) throw Error('A stall skipped a complete 15-second crowd period')
        wave = section
        dressed.clear()
        windows.push({ start: gaps.length, fitted: 0 })
      }
      move(i, change ? section : -1)
      view.orbit(.025, 0)
      draw()
      submitted = performance.now()
      draws.push(submitted - previous)
      if (probe) {
        taskMs = null
        status = 'late'
        pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (channel) channel.port2.postMessage(++ticket)
        else alarm = setTimeout(inspect, 8, ++ticket)
      }
      const previousStamp = stamp
      const now = await tick()
      if (probe) {
        if (!channel) clearTimeout(alarm)
        ticket++
        discard()
        probes[status]++
      }
      const gap = now - previous
      const current = windows[section]
      if (current.fitted !== dressed.size) {
        current.fitted = dressed.size
        current.fitMs = Math.round(now - startTime - section * 15000)
      }
      if (trace && (!worst || gap > worst.gap)) {
        const { calls, triangles } = view.renderInfo
        worst = { frame: i, gap, stampGap: stamp - previousStamp,
          entryAge: now - stamp, previousAge: previous - previousStamp, world: actors - previous, actors: effects - actors, effects: transforms - effects,
          transforms: begin - transforms, draw: end - begin, afterDraw: now - end, calls, triangles, taskMs, status }
      }
      gaps.push(gap)
      previous = now
    }
    const periods = windows.map(({ start, fitted, fitMs }, i) => {
      const to = windows[i + 1]?.start ?? gaps.length
      return { fitted, fitMs, frames: to - start, ...report(gaps.slice(start, to)) }
    })
    const { calls, triangles } = view.renderInfo
    if (gl.isContextLost()) throw Error('Lost WebGL context')
    return { buffer: [canvas.width, canvas.height], peers: Object.keys(world.players).length - 1,
      fitted: dressed.size, ...(minute ? { periods } : { lastFit, fitMs: periods[0].fitMs }),
      frames: gaps.length, duration: previous - startTime, probes: probe ? { mode: probe, counts: probes } : undefined, first, worst, worstGapWork: draws[gaps.indexOf(Math.max(...gaps))],
      gaps: report(gaps), work: report(draws), swap: [gaps[0], draws[0]], calls, triangles }
  } finally {
    if (channel) {
      channel.port1.close()
      channel.port2.close()
    }
    clearTimeout(alarm)
    discard()
    view.clearActors()
  }
}

const cacheDir = mkdtempSync(join(tmpdir(), 'vt-crowd-'))
let server, browser
try {
  // Test-only observation of completed swaps, including off-camera peers.
  const fits = {
    name: 'crowd-fittings',
    transform(code, id) {
      if (!id.endsWith('/src/render/actors/actors.js')) return
      const mark = 'equipped = next'
      assert.equal(code.split(mark).length, 2)
      return code.replace(mark, mark + '\n          if (remote && armor > 0) window.onFit?.(root)')
    },
  }
  server = await createServer({ plugins: [fits], root: resolve(process.argv[2] || '.'), cacheDir, logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
  await server.listen()
  browser = process.env.WEBKIT_BIN ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN }) : await chromium.launch({
    ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  })
  const minute = process.env.CROWD_MINUTE === '1'
  const probe = process.env.CROWD_FENCE === '0' ? undefined : process.env.CROWD_FENCE
  assert.ok(!probe || probe === '1' || probe === 'delayed', 'Use CROWD_FENCE=1 or CROWD_FENCE=delayed')
  const openings = Number(process.env.CROWD_OPENINGS ?? 0)
  assert.ok(Number.isInteger(openings) && openings >= 0 && openings <= 30 && !(minute && openings),
    'Use CROWD_OPENINGS=1..30 separately from CROWD_MINUTE')
  const routes = openings ? Array(openings).fill(['low', fixtures.low]) : Object.entries(fixtures)
  for (const [profile, { width, height, dpr, buffer }] of routes) {
    const mobile = profile === 'low'
    if (minute && !mobile) continue
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await page.route('**/crowd.html', r => r.fulfill({ contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh}</style><link rel="icon" href="data:,"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>' }))
    await page.goto(server.resolvedUrls.local[0] + 'crowd.html')
    const result = await page.evaluate(exercise, { mobile, minute, probe, trace: openings || minute || probe || process.env.CROWD_TRACE === '1' })
    assert.deepEqual(errors, [])
    assert.deepEqual(result.buffer, buffer)
    assert.equal(result.peers, 12)
    assert.ok(result.calls && result.triangles)
    console.log(JSON.stringify({ browser: browser.version(), profile, ...result },
      (_, v) => typeof v === 'number' ? +v.toFixed(2) : v))
    assert.equal(result.fitted, result.peers)
    if (result.worst) {
      const { gap, stampGap, entryAge, previousAge } = result.worst
      assert.equal(+gap.toFixed(2), result.gaps.max)
      assert.ok(Math.abs(gap - (stampGap + entryAge - previousAge)) < .001)
    }
    if (probe) assert.equal(Object.values(result.probes.counts).reduce((a, b) => a + b), result.frames)
    if (minute) {
      assert.ok(result.duration >= 60000)
      assert.equal(result.periods.length, 4)
      for (const row of result.periods) assert.equal(row.fitted, result.peers)
    }
    await page.close()
  }
} finally {
  await browser?.close()
  await server?.close()
  rmSync(cacheDir, { recursive: true, force: true })
}

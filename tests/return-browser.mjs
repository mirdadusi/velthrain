// Exercise the real renderer through several sign-ins. No saved game,
// credentials, multiplayer host, production build or persistent captures.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  const mobile = process.env.MOBILE_RETURN === '1'
  const rounds = Number(process.env.RETURN_ROUNDS ?? 1)
  assert.ok(Number.isInteger(rounds) && rounds >= 1 && rounds <= 50)
  const trace = process.env.RETURN_TRACE === '1'
  const light = mobile && process.env.RETURN_LIGHT === '1'
  browser = process.env.WEBKIT_BIN
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await page.route('**/returns.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<link rel="icon" href="/crest.svg"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'returns.html')
  const { rows, info } = await page.evaluate(async ({ mobile, rounds, trace, light }) => {
    const { createView, observeImages } = await import('/src/render/view.js')
    const { createWorld, join } = await import('/src/core/sim.js')
    const { prepareActor } = await import('/src/render/actors/actors.js')
    const { finishNow } = await import('/src/render/slices.js')
    const { DUNGEONS } = await import('/src/world/places.js')
    const { BUILDINGS } = await import('/src/world/houses.js')
    const canvas = document.getElementById('realm')
    const started = performance.now()
    const images = observeImages()
    const view = await createView(canvas, document.getElementById('labels'),
      mobile ? { mobile, quality: .75, characters: light ? 'light' : 'full' } : { quality: 2 })
    try {
      await view.prepare(undefined, images)
    } finally {
      images.release()
    }
    const gl = canvas.getContext('webgl2')
    let deleted = 0
    const drop = gl.deleteBuffer.bind(gl)
    gl.deleteBuffer = buffer => {
      if (buffer) deleted++
      return drop(buffer)
    }
    // Observe the two existing upload fences and driver calls only on request.
    // Never add a fence, query its status or retain a graphics handle.
    let span
    if (trace) {
      for (const name of ['fenceSync', 'deleteSync', 'clientWaitSync', 'bufferData', 'linkProgram',
        'getProgramParameter', 'texImage2D', 'texSubImage2D', 'useProgram', 'drawElements',
        'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const run = gl[name]
        gl[name] = function () {
          if (!span) return run.apply(this, arguments)
          const at = performance.now()
          const result = run.apply(this, arguments)
          const ms = performance.now() - at
          if (ms > span.maxMs) {
            span.maxMs = ms
            span.call = name
            span.atMs = Math.round(at - span.start)
          }
          if (name === 'fenceSync' && result) span.fences.push([Math.round(at - span.start)])
          if (name === 'deleteSync') span.fences.at(-1)?.push(Math.round(at + ms - span.start))
          if (name === 'bufferData') span.uploads++
          return result
        }
      }
    }
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const info = {
      prepareMs: Math.round(performance.now() - started),
      renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    }
    const reference = finishNow(prepareActor('mage', { reduced: light, pressure: () => light }))
    const head = actor => actor.root.getObjectByName('mageHead')
    const proto = Object.getPrototypeOf(head(reference))
    const before = proto.onBeforeRender
    const drawn = new Set()
    proto.onBeforeRender = function (...args) {
      if (this.name === 'mageHead') drawn.add(this)
      return before.apply(this, args)
    }

    const slot = (x, z, gear) => {
      const w = createWorld()
      Object.assign(join(w, 'me', 'Rune'), { x, z }, gear)
      return w
    }
    const outdoor = slot(0, 0)
    const elf = slot(DUNGEONS[0].cx, 14, {
      darkElf: true, appearance: 'woman', armor: 7, weapon: 7, forged: { armor: { 7: 3 } },
    })
    const dwarf = slot(BUILDINGS[0].cx, 5, { dwarf: true, armor: 6, weapon: 6 })
    const results = []
    // Store IDs alone. Holding the geometry here would defeat collection.
    const seen = new Map()
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    async function enter(place, world, interrupt) {
      // Separate ordinary reconnect cleanup from the extra title-only trim.
      view.clearActors()
      const startDeletes = deleted
      const cleanupStart = performance.now()
      view.clearActors({ title: true })
      const cleanupMs = performance.now() - cleanupStart
      const released = deleted - startDeletes
      view.clearActors({ title: true })
      if (deleted !== startDeletes + released) throw Error('Repeated title cleanup released more buffers')
      drawn.clear()
      view.vista(true, true)
      await frame()
      const start = performance.now()
      if (trace) span = { start, fences: [], maxMs: 0, uploads: 0 }
      const times = [start]
      let raf
      const record = () => {
        times.push(performance.now())
        raf = requestAnimationFrame(record)
      }
      raf = requestAnimationFrame(record)
      const stale = interrupt && view.arrive(interrupt, 'me', true)
      if (stale) view.clearActors()
      await Promise.all([stale, view.arrive(world, 'me', true)])
      const ready = performance.now() - start
      const timing = span
      span = undefined
      await frame()
      cancelAnimationFrame(raf)
      const durations = times.slice(1).map((t, i) => t - times[i])
      const peak = durations.indexOf(Math.max(...durations))
      durations.sort((a, b) => a - b)
      const [mage] = drawn
      if (!mage || gl.isContextLost()) throw Error('Missing draw or lost context in ' + place)
      const id = mage.geometry.id + '/' + mage.parent.geometry.id
      const reused = seen.has(world) ? seen.get(world) === id : null
      seen.set(world, id)
      reference.animate(0, 0, world.players.me)
      const actor = head(reference)
      results.push({
        place, released, reused, cleanupMs: Math.round(cleanupMs * 10) / 10,
        ...(timing && { timing: { fences: timing.fences, uploads: timing.uploads,
          peakFromMs: Math.round(times[peak] - start), call: timing.call, atMs: timing.atMs,
          maxMs: Math.round(timing.maxMs * 10) / 10 } }),
        readyMs: Math.round(ready), frames: durations.length,
        p95Ms: Math.round(durations[Math.ceil(durations.length * .95) - 1]),
        worstMs: Math.round(durations.at(-1)), mages: drawn.size,
        correct: mage?.geometry === actor.geometry && mage.parent.geometry === actor.parent.geometry &&
          !!mage.parent.getObjectByName('forgeInlay')?.visible === !!actor.parent.getObjectByName('forgeInlay')?.visible,
        error: gl.getError(),
      })
      // Let the test oracle relinquish the same outfit as the real player.
      reference.animate(0, 0, { armor: 2, weapon: 2 })
    }
    try {
      await enter('Vale', outdoor)
      await enter('Cold crypt', elf)
      for (let i = 0; i < rounds; i++) {
        await enter('Cathedral', dwarf, outdoor)
        await enter('Warm crypt', elf)
      }
      return { rows: results, info }
    } finally {
      view.clearActors()
      proto.onBeforeRender = before
      reference.dispose()
    }
  }, { mobile, rounds, trace, light })
  console.log(browser.version(), info)
  if (trace || rounds > 1) for (const row of rows) console.log(JSON.stringify(row))
  else console.table(rows)
  assert.deepEqual(errors, [])
  for (const row of rows.slice(1)) assert.equal(row.released > 0, mobile, row.place)
  for (const row of rows) {
    assert.equal(row.mages, 1, row.place)
    assert.equal(row.correct, true, row.place)
    assert.equal(row.error, 0, row.place)
  }
} finally {
  await browser?.close()
  await server.close()
}

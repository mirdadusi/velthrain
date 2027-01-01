// VELTHRAIN_BASELINE=/absolute/tree node tests/patrol-frames.mjs
// Each trusted local tree needs src/ and its matching production dist/.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

const baseline = process.env.VELTHRAIN_BASELINE
const candidate = process.env.VELTHRAIN_CANDIDATE ?? fileURLToPath(new URL('../', import.meta.url))
for (const root of [baseline, candidate]) {
  assert.ok(root && isAbsolute(root), 'Set VELTHRAIN_BASELINE and any VELTHRAIN_CANDIDATE to absolute paths')
  for (const file of ['src/core/sim.js', 'dist/index.html']) assert.ok(existsSync(join(root, file)), file)
}
const sim = await import(pathToFileURL(join(baseline, 'src/core/sim.js')))
const world = sim.createWorld()
Object.assign(sim.join(world, 'me', 'Moss', { kills: 3 }), { x: 74509, z: -108 })
const seed = JSON.stringify(sim.saveWorld(world))
const viewport = { width: 1097, height: 659 }, deviceScaleFactor = 1.75

// Same realm-only draw counters and frame boundary as frame-profile.mjs.
function instrument(save) {
  localStorage.setItem('dd.solo', save)
  localStorage.setItem('dd.settings', JSON.stringify({ quality: .75, adaptive: false }))
  const gl = WebGL2RenderingContext.prototype
  let calls = 0, tris = 0
  for (const name of ['drawElements', 'drawArrays', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = gl[name]
    gl[name] = function (...args) {
      if (this.canvas.id === 'realm') {
        calls++
        if (args[0] === 4)
          tris += args[name.includes('Elements') ? 1 : 2] * (name.includes('Instanced') ? args.at(-1) : 1) / 3
      }
      return draw.apply(this, args)
    }
  }
  window.framesLog = []
  function tick(time) {
    if (calls && !document.getElementById('play')?.hidden && document.getElementById('loading')?.hidden) {
      const el = document.getElementById('realm')
      window.framesLog.push([time, calls, tris, el.width + 'x' + el.height])
    }
    calls = tris = 0
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function summary(frames) {
  assert.ok(frames.length > 2)
  const span = frames.at(-1)[0] - frames[0][0]
  const ms = frames.slice(1).map(([time], i) => time - frames[i][0])
  const range = a => {
    a.sort((x, y) => x - y)
    return [.5, .95, 1].map(q => +a[Math.ceil(q * a.length) - 1].toFixed(1))
  }
  const mean = col => Math.round(frames.reduce((sum, f) => sum + f[col], 0) / frames.length)
  return {
    seconds: +(span / 1000).toFixed(2), fps: +(ms.length * 1000 / span).toFixed(1),
    frameMs: range(ms), over50ms: ms.filter(t => t > 50.5).length, over100ms: ms.filter(t => t > 100.5).length,
    meanCalls: mean(1), meanTriangles: mean(2), calls: range(frames.map(f => f[1])),
    triangles: range(frames.map(f => f[2])), buffers: [...new Set(frames.map(f => f[3]))],
  }
}

async function trial(name, root) {
  const host = createServer(staticSite(join(root, 'dist')))
  let page
  try {
    host.listen(0, '127.0.0.1')
    await once(host, 'listening')
    const origin = 'http://127.0.0.1:' + host.address().port
    page = await browser.newPage({ viewport, deviceScaleFactor, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    await page.addInitScript(instrument, seed)
    await page.goto(origin + '/?menu=1')
    await page.tap('#enter')
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await page.locator('#heroName').waitFor()
    await page.waitForTimeout(6000)
    await page.evaluate(() => { window.framesLog.length = 0 })
    await page.waitForTimeout(22000)
    const { entry, frames, actors, scouts, hp, x, z, time } = await page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const { players, enemies, time } = JSON.parse(localStorage.getItem('dd.solo')).world
      const { x, z, hp } = players.me
      const actors = enemies.filter(e => Math.hypot(e.x - x, e.z - z) <= 48).length
      const scouts = enemies.filter(e => e.scout).length
      const entry = document.querySelector('script[type=module]').getAttribute('src')
      return { entry, frames: window.framesLog, actors, scouts, hp, x, z, time }
    })
    const stats = summary(frames)
    console.log(JSON.stringify({ name, entry, time, x, z, hp, actors, scouts, ...stats }))
    assert.deepEqual(errors, [])
    assert.deepEqual([x, z, hp], [74509, -108, 120])
    assert.equal(scouts, existsSync(join(root, 'src/world/road-patrols.js')) ? 2 : 0)
    assert.deepEqual(stats.buffers, ['822x494'])
  } finally {
    await page?.close()
    host.close()
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  console.log(JSON.stringify({ chrome: browser.version(), viewport, deviceScaleFactor, range: ['median', 'p95', 'max'] }))
  await trial('baseline', baseline)
  await trial('candidate', candidate)
} finally {
  await browser.close()
}

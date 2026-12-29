// Exercise a built game with a disposable solo save. Only the starting
// positions are seeded. Each crossing, guide and purchase uses the real UI.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { districts } from '../src/world/boroughs.js'
import { marches, marchPlan, frontiers } from '../src/world/marches.js'
import { VILLAGES } from '../src/world/places.js'

const safari = process.env.WEBKIT_BIN
const touch = !!safari
const profile = touch ? 'webkit' : 'desktop'
const march = touch ? marches.at(-1) : marches[0]
const [west, east] = districts.filter(d => d.market && d.land === march.land)
const { gates, villages, camps } = marchPlan(march)
const village = villages[0]
const world = createWorld()
const hero = join(world, 'me', 'Moss', { kills: 3 })
Object.assign(hero, { x: west.cx, z: -42, gold: 25, potions: 1 })
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({
    locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    viewport: touch ? { width: 1097, height: 659 } : { width: 1340, height: 820 },
  })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const press = locator => touch ? locator.tap() : locator.click()
  const interact = page.locator('#interact')
  const capture = async view => {
    if (process.env.CAPTURE !== '1') return
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'test-results/march-' + profile + '-' + view + '.jpg', quality: 90 })
  }
  const prompt = async name => {
    await page.locator('#interact:not(.walking)').filter({ hasText: name }).waitFor({ timeout: 5000 })
  }
  const zone = async name => {
    await page.waitForFunction(text => document.querySelector('#zone').textContent.includes(text), name)
  }
  // Inspect the world or chart canvas itself, so a black frame behind a
  // functioning HUD cannot pass. Sample in the same frame as the GL draw.
  async function rendered(selector) {
    await page.waitForFunction(id => {
      const canvas = document.querySelector(id)
      if (!canvas || canvas.width < 200 || canvas.height < 120) return false
      const sample = document.createElement('canvas')
      sample.width = 48
      sample.height = 32
      const ctx = sample.getContext('2d')
      ctx.drawImage(canvas, 0, 0, 48, 32)
      const pixels = new Uint32Array(ctx.getImageData(0, 0, 48, 32).data.buffer)
      return new Set(pixels).size > 32
    }, selector)
  }
  async function enter() {
    await press(page.locator('#enter'))
    await page.waitForFunction(() => document.querySelector('#heroName').textContent.length > 0)
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await page.locator('#veil').waitFor({ state: 'hidden' })
  }
  const savedHero = () => page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
  async function resumeAt(point) {
    await page.evaluate(position => sessionStorage.setItem('testArrival', JSON.stringify(position)),
      { x: march.cx + point.x, z: march.cz + point.z })
    await page.reload()
    await enter()
  }
  try {
    await page.addInitScript(seed => {
      const pos = sessionStorage.getItem('testArrival')
      if (pos) {
        seed = JSON.parse(localStorage.getItem('dd.solo'))
        Object.assign(seed.world.players.me, JSON.parse(pos))
        sessionStorage.removeItem('testArrival')
      }
      localStorage.setItem('dd.solo', JSON.stringify(seed))
    }, saveWorld(world))
    await page.goto(host.resolvedUrls.local[0] + '?menu=1')
    await enter()
    await zone(west.name)
    await prompt(march.name)
    await capture('arch')
    await press(interact)
    await zone(march.name)
    await prompt(west.name)
    await rendered('#realm')
    const start = await savedHero()
    assert.deepEqual([start.x, start.z], [march.cx + gates[0].x, march.cz + gates[0].z])
    await capture('road')

    if (touch) await press(page.locator('#radar'))
    else await page.keyboard.press('m')
    await page.locator('#chart').waitFor()
    await rendered('#chart')
    const routes = page.locator('.routes button.wayRoute:visible')
    assert.equal(await routes.count(), 13 + frontiers(march).length + marchPlan(march).outposts.length)
    for (const { name } of [west, east, ...villages, ...camps])
      assert.equal(await routes.filter({ hasText: name }).count(), 1, name)
    await capture('chart')
    await press(routes.filter({ hasText: village.name }))
    await page.locator('#interact.walking').filter({ hasText: village.name }).waitFor()
    // Poll the regular checkpoint. A pagehide event would cancel the guide.
    await page.waitForFunction(x => JSON.parse(localStorage.getItem('dd.solo')).world.players.me.x > x + 5,
      start.x, { polling: 500 })
    await capture('guide')
    await press(interact)
    await page.locator('#interact.walking').waitFor({ state: 'hidden' })
    const moved = await savedHero()
    assert.ok(moved.x < march.cx + village.x, 'guide must walk instead of teleporting to the village')

    // Stand beside the trader. Standing on the same spot deliberately
    // fades the merchant mesh to keep the hero visible.
    await resumeAt({ x: village.x - 3, z: village.z + 1 })
    await zone(village.name)
    await prompt(VILLAGES[village.stock].trader)
    await rendered('#realm')
    await capture('village')
    await press(interact)
    const potion = page.locator('#panel [data-do="buy:0"]')
    await page.locator('#panel').filter({ hasText: village.name }).waitFor()
    await press(potion)
    const bought = await savedHero()
    assert.deepEqual([bought.gold, bought.potions], [13, 2])
    await capture('trade')
    await press(page.locator('#panel .close'))

    await resumeAt(gates[1])
    await prompt(east.name)
    await press(interact)
    await zone(east.name)
    await prompt(march.name)
    await rendered('#realm')
    const arrived = await savedHero()
    assert.deepEqual([arrived.x, arrived.z, arrived.gold, arrived.potions], [east.cx, -42, 13, 2])
    await capture('return')
    assert.deepEqual(errors, [])
    console.log(profile, march.name, 'passed both crossings, all routes, guided movement, village trade and reload')
  } catch (error) {
    console.error(errors, (await page.locator('body').innerText()).slice(-900))
    await capture('failure')
    throw error
  }
} finally {
  await browser?.close()
  await host.close()
}

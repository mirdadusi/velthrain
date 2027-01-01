// Use an existing local production bundle and disposable solo saves.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { marches, marchPlan } from '../src/world/marches.js'

const vale = marches[0], plan = marchPlan(vale)
const safari = process.env.WEBKIT_BIN
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = host.resolvedUrls.local[0] + '?menu=1'
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) : await chromium.launch({ channel: 'chrome' })
  for (const touch of [false, true]) {
    const profile = (safari ? 'webkit' : 'chrome') + (touch ? '-cs-touch' : '-en-desktop')
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1340, height: 820 },
      locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin ?
      route.continue() : route.abort())
    await page.addInitScript(() => {
      const fixture = sessionStorage.getItem('stage')
      if (fixture) {
        localStorage.setItem('dd.solo', fixture)
        sessionStorage.removeItem('stage')
      }
    })
    const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click()
    const walk = page.locator('#interact.walking'), turn = walk.locator('small')
    const capture = async view => {
      if (process.env.CAPTURE !== '1') return
      await page.screenshot({ path: 'test-results/forks-' + profile + '-' + view + '.jpg', quality: 90 })
    }
    const nearTurn = () => page.waitForFunction(() => /· [1-8] m$/.test(document.querySelector('#interact small')?.textContent))
    const fits = () => walk.evaluate(button => {
      const r = button.getBoundingClientRect()
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
        button.scrollWidth <= button.clientWidth + 1 &&
        document.elementFromPoint(r.left + r.width/2, r.top + r.height/2)?.closest('button') === button
    })
    // Load the last 21 m of the approach. Take the real local route to
    // the next village and watch the guide consume the junction.
    async function approach(road, index, goal) {
      const a = road[index-1], b = road[index]
      const t = 21 / Math.hypot(a.x - b.x, a.z - b.z)
      const world = createWorld()
      Object.assign(join(world, 'me', 'Moss', { kills: 3 }), {
        x: vale.cx + b.x + t*(a.x-b.x), z: vale.cz + b.z + t*(a.z-b.z),
      })
      await page.evaluate(seed => sessionStorage.setItem('stage', JSON.stringify(seed)), saveWorld(world))
      await page.reload()
      await press('#enter')
      await page.locator('#loading').waitFor({ state: 'hidden' })
      await page.locator('#veil').waitFor({ state: 'hidden' })
      if (touch) await press('#radar')
      else await page.keyboard.press('m')
      await press('.routes [data-do="guide:' + goal + '"]')
      await turn.waitFor()
      assert.ok(await fits(), profile)
    }
    const stop = async () => {
      await press('#interact.walking')
      await walk.waitFor({ state: 'hidden' })
      assert.equal(await page.locator('#interact small').count(), 0)
    }
    try {
      await page.goto(url)
      await approach(plan.circuit[3], 2, 'outer1')
      const first = await turn.textContent()
      assert.ok(first.includes(touch ? 'Stezka k lovišti' : 'Hunting trail'), first)
      assert.match(first, /Briarwatch Barrows · \d+ m$/)
      await nearTurn()
      await capture('cart')
      await turn.filter({ hasText: 'Briarwatch Thornwood' }).waitFor()
      const next = await turn.textContent()
      assert.ok(next.includes(touch ? 'Odbočka k hlídce' : 'Patrol turn'), next)
      assert.match(next, /· 6\d\d m$/)
      assert.match(await walk.locator('span').textContent(), /Millcross/)
      assert.equal(await page.locator('#zone').textContent(), 'Briarwatch Barrows')
      if (touch) await page.setViewportSize({ width: 390, height: 844 })
      assert.ok(await fits(), profile)
      await capture('next')
      await stop()
      if (touch) await page.setViewportSize({ width: 844, height: 390 })

      await approach(plan.roads[0], 2, 'march2')
      assert.match(await turn.textContent(), /Harrow Dell · \d+ m$/)
      await nearTurn()
      await capture('patrol')
      await turn.waitFor({ state: 'detached' })
      assert.equal(await page.locator('#zone').textContent(), 'Harrow Dell')
      assert.match(await walk.locator('span').textContent(), /Rowan End/)
      await stop()
      const world = await page.evaluate(() => {
        window.dispatchEvent(new Event('pagehide'))
        return JSON.parse(localStorage.getItem('dd.solo')).world
      })
      assert.equal(world.players.me.hp, 120)
      assert.equal(world.enemies.filter(e => e.scout).length, 2)
      assert.deepEqual(errors, [])
      console.log(profile, 'outer and central turns, distances, stop action and safe passage passed')
    } finally { await page.close() }
  }
} finally {
  await browser?.close()
  await host.close()
}

// Start at the western arch of the Vale. Follow the real map route in a
// disposable browser-only world, without a multiplayer account or a teleport.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { marches } from '../src/world/marches.js'
import { practiceSite } from '../src/world/practice-sites.js'
import { marchGates } from '../src/world/march-gates.js'

const room = marches[0], site = practiceSite(room)
const { x, z } = marchGates[0][1]
const world = createWorld()
Object.assign(join(world, 'me', 'Moss', { kills: 3 }), { x, z })
const safari = process.env.WEBKIT_BIN
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const touch = !!safari
  const page = await browser.newPage({
    locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    viewport: touch ? { width: 844, height: 390 } : { width: 1340, height: 820 },
  })
  page.setDefaultTimeout(25000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click()
  const capture = async view => {
    if (process.env.CAPTURE !== '1') return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path:'test-results/practice-' + (touch ? 'webkit-' : 'desktop-') + view + '.jpg',quality:90})
  }
  await page.addInitScript(seed => localStorage.setItem('dd.solo', JSON.stringify(seed)), saveWorld(world))
  await page.goto(host.resolvedUrls.local[0] + '?menu=1')
  await press('#enter')
  await page.locator('#loading').waitFor({ state:'hidden' })
  await page.locator('#veil').waitFor({ state:'hidden' })
  await press('#radar')
  const guide = '.routes [data-do="guide:practice"]'
  for (const [tab,view] of [[4,'central'], [3,'province']]) {
    if (tab === 3) await press('[data-do="atlas:3"]')
    await page.locator('[data-do="atlas:' + tab + '"][aria-pressed=true]').waitFor()
    const label = await page.locator(guide).textContent()
    assert.ok(label.includes(site.name), label)
    assert.ok(label.includes(touch ? 'Tréninková aréna' : 'Practice arena'), label)
    assert.ok(label.includes('60 m'), label)
    assert.ok(await page.locator('#panel').evaluate(p => p.scrollWidth <= p.clientWidth + 1))
    await capture(view)
  }
  await press(guide)
  await page.locator('#interact.walking').waitFor()
  await page.locator('#interact.walking').waitFor({ state:'hidden', timeout:45000 })
  const hero = await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
  assert.ok(Math.hypot(hero.x - (room.cx + site.x), hero.z - (room.cz + site.z)) <= 1.5)
  await capture('arrival')
  await press('#radar')
  await press('.routes [data-do="arena"]')
  await page.locator('#chart').waitFor({ state:'hidden' })
  await page.locator('#panel').filter({ hasText:site.name }).waitFor()
  assert.equal(await page.locator('#panel [data-do="duel:leave"]').count(), 0)
  assert.deepEqual(errors, [])
  console.log(touch ? 'WebKit' : 'Chromium', 'passed both practice charts, guided walk and local PvP panel')
} finally {
  await browser?.close()
  await host.close()
}

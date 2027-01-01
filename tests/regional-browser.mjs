// Build once with npm run build. A fresh solo journal precedes the staged
// approaches. Only the test profile ever sees these disposable saves.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { advanceTime, createWorld, join, saveWorld } from '../src/core/sim.js'
import { regionalSite } from '../src/core/regional-hunts.js'
import { marches } from '../src/world/marches.js'
import { roadPatrols } from '../src/world/road-patrols.js'
import { atRear, breakSeals, crypts, defenders } from './tomb-steps.js'
import { forkSave } from './regional-steps.js'

const safari = process.env.WEBKIT_BIN
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = host.resolvedUrls.local[0] + '?menu=1'
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const touch of [false, true]) {
    const viewport = touch ? { width: 844, height: 390 } : { width: 1340, height: 820 }
    const profile = (safari ? 'webkit' : 'chromium') + (touch ? '-cs-touch' : '-en-desktop')
    const page = await browser.newPage({
      locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch,
      viewport, serviceWorkers: 'block',
    })
    page.setDefaultTimeout(25000)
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
    const menu = async (id, key) => {
      if (touch) await press(key === 'h' ? '#sundial' : '#radar')
      else await page.keyboard.press(key)
      await page.locator(id).waitFor()
    }
    const close = async () => {
      await press('#panel .close')
      await page.locator('#veil').waitFor({ state: 'hidden' })
    }
    const snapshot = () => page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world
    })
    const inspect = async name => {
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1), name)
      if (process.env.CAPTURE === '1') {
        await page.waitForTimeout(250) // Let the menu fade in before saving a screenshot.
        await page.screenshot({path:'test-results/regional-' + profile + '-' + name + '.jpg',quality:90})
      }
    }
    async function enter(world) {
      if (world) await page.evaluate(seed => sessionStorage.setItem('stage', JSON.stringify(seed)), saveWorld(world))
      if (page.url() === 'about:blank') await page.goto(url)
      else await page.reload()
      await press('#enter')
      await page.locator('#loading').waitFor({ state: 'hidden' })
      await page.locator('#veil').waitFor({ state: 'hidden' })
      await page.waitForFunction(() => document.querySelector('#heroName').textContent.length > 0)
    }
    async function walk(id) {
      await press('.routes [data-do="guide:' + id + '"]')
      const walking = page.locator('#interact.walking')
      await walking.waitFor()
      await walking.waitFor({ state: 'hidden' })
    }
    try {
      await enter()
      await menu('#regionalLead', 'h')
      assert.match(await page.locator('#regionalLead').innerText(), /Eirn · Mire Queen.*17/i)
      assert.match(await page.locator('#regionalTime').innerText(), touch ? /Začátek za/ : /Opens in/)
      await press('.regionalBook summary')
      assert.equal(await page.locator('#regionalTimes li').count(), 9)
      const gates = touch ? /Západ ≈ 2:31 · Východ ≈ 2:30/ : /West ≈ 2:31 · East ≈ 2:30/
      assert.match(await page.locator('#regionalTrip').textContent(), gates)
      assert.match(await page.locator('#regionalTimes li').first().textContent(), gates)
      assert.equal(await page.locator('[data-do^="scroll:2:"]').count(), 3)
      await inspect('calendar')
      if (touch) {
        await page.setViewportSize({ width:390, height:844 })
        await inspect('portrait')
        await page.setViewportSize(viewport)
      }
      const fresh = await snapshot()
      await press('.regionalBook [data-do="worldAtlas"]')
      await press('[data-continent="eirn"]')
      await page.locator('.folioDetails').filter({ hasText: 'Saltwind Strand' }).waitFor()
      assert.deepEqual((await snapshot()).players.me, fresh.players.me)
      await enter()
      assert.deepEqual((await snapshot()).players.me.scrolls, fresh.players.me.scrolls)

      const gate = createWorld()
      Object.assign(join(gate, 'me', 'Moss', { level:17, kills:3 }),
        { x:marches[1].cx - 680, z:marches[1].cz })
      await enter(gate)
      const walkTime = touch ? 'Pěšky ≈ 2:31' : 'Walk ≈ 2:31'
      await page.locator('#toast').filter({ hasText:walkTime }).waitFor()
      assert.ok((await page.locator('#toast').textContent()).includes('Eirn'))
      advanceTime(gate, 337.5)
      await enter(gate)
      await menu('#regionalLocal', 'm')
      const returnTime = touch ? 'Den 4 · 12:00' : 'Day 4 · 12:00'
      const estimate = await page.locator('#regionalEstimate').textContent()
      assert.ok(estimate.includes(walkTime) && estimate.includes(returnTime), estimate)
      await inspect('deadline')
      await close()
      await menu('#regionalLead', 'h')
      assert.equal((await page.locator('#regionalTrip').textContent()).endsWith(estimate), true)
      await enter(forkSave().world)
      await menu('#regionalLocal', 'm')
      assert.match(await page.locator('#regionalPlace').textContent(), touch ? /Poslední odbočka/ : /Last southern fork/)
      assert.equal((await snapshot()).regionalFork, 1)

      // An active window with no visitor starts empty. Walk in from 36 m.
      const w = createWorld()
      advanceTime(w, 165)
      const site = regionalSite(marches[1])
      Object.assign(join(w, 'me', 'Moss', { level:17, kills:3 }), { x:site.x, z:site.z - 36 })
      await enter(w)
      await menu('#regionalLocal', 'm')
      assert.match(await page.locator('#regionalLocal').innerText(), touch ? /Konec za/ : /Closes in/)
      assert.match(await page.locator('#regionalEstimate').textContent(), touch ? /Pěšky ≈ 0:04/ : /Walk ≈ 0:04/)
      assert.ok((await page.locator('.regionalWalk').innerText()).includes(site.place))
      await inspect('road')
      await walk('regional')
      await page.locator('#zone').filter({ hasText:'Mire Queen' }).waitFor()
      assert.match(await page.locator('#goal').textContent(), touch ? /Konec za/ : /Closes in/)
      await menu('#regionalLead', 'h')
      const active = await snapshot()
      const bossIds = world => world.enemies.filter(e => e.regional === 1).map(e => e.id)
      assert.equal(bossIds(active).length, 1)
      assert.deepEqual(active.players.me.scrolls, w.players.me.scrolls)
      await enter()
      await menu('#regionalLead','h')
      const after = await snapshot()
      assert.deepEqual(bossIds(after), bossIds(active))
      assert.ok(after.time >= active.time)
      assert.match(await page.locator('#regionalTime').innerText(), touch ? /Konec za/ : /Closes in/)

      // The first Vale patrol starts beside the route to Harrow Dell.
      const patrol = createWorld(), mark = roadPatrols(marches[0])[0]
      Object.assign(join(patrol, 'me', 'Moss', { kills:3 }), {
        x:mark.x - 31*mark.dx, z:mark.z - 31*mark.dz,
      })
      await enter(patrol)
      await menu('.patrolRoutes', 'm')
      await press('.patrolRoutes summary')
      assert.match(await page.locator('.patrolRoutes').innerText(), touch ? /Hlídky u cest/ : /Road patrols/)
      assert.equal(await page.locator('.patrolRoutes button').count(), 4)
      await inspect('patrol')
      await walk('patrol0')
      const pair = (await snapshot()).enemies.filter(e => e.scout)
      assert.deepEqual(pair.map(e => e.level).sort(), [1,2])

      // Four staged Nova kills and a weakened final defender. Finish the
      // rear formation using the actual spell control and check the new boss.
      const crypt = atRear(crypts.at(-1))
      breakSeals(crypt, 4)
      defenders(crypt)[0].hp = 1
      crypt.players.me.cd[2] = 0
      crypt.players.me.mp = crypt.players.me.maxMp
      await enter(crypt)
      await menu('#tombProgress', 'm')
      assert.match(await page.locator('#tombProgress').innerText(), /4\/5/)
      await inspect('tomb')
      await close()
      if (touch) await page.locator('#actions .skill').nth(2).tap()
      else await page.keyboard.press('3')
      await page.locator('#zone').filter({ hasText:'The Warden' }).waitFor()
      await menu('#tombProgress', 'm')
      assert.match(await page.locator('#tombProgress').innerText(), touch ? /Strážce se probudil/ : /Guardian awake/)
      assert.deepEqual((await snapshot()).enemies.filter(e => e.tomb === 19).map(e => e.level), [100])
      assert.deepEqual(errors, [])
      console.log(profile, 'fresh journal, atlas, reminder, gate estimate, old fork, guided hunt, saved boss, patrol and last tomb seal passed')
    } catch (error) {
      console.error(errors.slice(0, 3), (await page.locator('body').innerText()).slice(-900))
      throw error
    } finally {
      await page.close()
    }
  }
} finally {
  await browser?.close()
  await host.close()
}

// Build once with npm run build. Preview the actual bundle in an isolated
// browser. Only the two starting checkpoints are seeded, all input uses UI.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { huntingGrounds } from '../src/world/hunting.js'

const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = host.resolvedUrls.local[0] + '?menu=1'
const safari = process.env.WEBKIT_BIN
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const touch of [false, true]) {
    const errors = []
    const page = await browser.newPage({
      locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch,
      viewport: touch ? { width: 1097, height: 659 } : { width: 1440, height: 900 },
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', e => errors.push(e.stack || e.message))
    const tap = selector => touch ? page.tap(selector) : page.click(selector)
    const snapshot = () => page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world
    })
    async function start(world) {
      await page.goto(url)
      await page.locator('#enter').waitFor()
      await page.evaluate(save => localStorage.setItem('dd.solo', JSON.stringify(save)), saveWorld(world))
      await page.reload()
      await tap('#enter')
      await page.waitForFunction(() => document.querySelector('#heroName').textContent.length > 0)
      await page.locator('#veil').waitFor({ state: 'hidden' })
    }
    try {
      const field = createWorld()
      join(field, 'me', 'Arin', { dwarf: true, kills: 2 })
      await start(field)
      await tap('#sundial')
      const route = page.locator('.huntRoute')
      assert.match(await route.innerText(), touch ? /Cindermead · Sever · úr. 1–5/i : /Cindermead · North · Lv. 1–5/i)
      const size = page.viewportSize()
      for (const viewport of touch ? [{ width: 390, height: 844 }, size] : [size]) {
        await page.setViewportSize(viewport)
        const cards = await page.locator('.bounty').evaluateAll(nodes => nodes.map(card => {
          const art = card.querySelector('.huntArt')
          const box = art.getBoundingClientRect()
          const time = art.nextElementSibling.getBoundingClientRect()
          const title = card.querySelector('h3').getBoundingClientRect()
          return box.width >= 64 && (time.bottom <= title.top || time.right <= title.left)
        }))
        assert.deepEqual(cards, [true, true, true], 'each boss needs a portrait and a readable spawn time')
      }
      await tap('.chronicle details.odds:last-child summary')
      assert.match(await page.locator('.chronicle details.odds:last-child').innerText(), /Sweep/)
      assert.ok(await page.locator('#panel').evaluate(p => p.scrollWidth <= p.clientWidth + 1))
      await tap('.huntRoute')
      await page.locator('#chart').waitFor()
      for (const [i, g] of huntingGrounds.entries()) {
        const label = await page.locator('.route[data-do="travel:' + (i + 16) + '"]').innerText()
        assert.ok(label.includes(g.name) && label.includes(g.minLevel + '–' + g.maxLevel), label)
        assert.match(label, touch ? /Hordy/ : /Hordes/)
      }
      await tap('.route[data-do="travel:16"]')
      await page.waitForFunction(() => document.querySelector('#zone').textContent.includes('Cindermead'))
      const before = await snapshot()
      assert.equal(before.players.me.z, huntingGrounds[0].z)
      assert.ok(!before.enemies.some(e => e.hunting))
      // Saving by pagehide also releases held keys. Walk before inspecting.
      if (touch) {
        const pad = await page.locator('#walk').boundingBox()
        assert.ok(pad, 'the thumb stick must be visible')
        const x = pad.x + pad.width * .5, y = pad.y + pad.height * .12
        // Chrome supports a held touch. WebKit exposes taps and a pointer.
        if (safari) {
          await page.mouse.move(x, y)
          await page.mouse.down()
          await page.waitForTimeout(1950)
          await page.mouse.up()
        } else {
          const cdp = await page.context().newCDPSession(page)
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
          await page.waitForTimeout(1950)
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await cdp.detach()
        }
      } else await page.keyboard.press('w', { delay: 1950 })
      const group = (await snapshot()).enemies.filter(e => e.hunting)
      assert.deepEqual(group.map(e => e.level).sort((a, b) => a - b), [1, 2, 3, 4, 5])

      const world = createWorld()
      const p = join(world, 'me', 'Arin', { dwarf: true, kills: 2, potions: 5 })
      const e = world.enemies[0]
      world.enemies = [e]
      e.hp = 1
      world.lootSeed = 1
      Object.assign(p, { x: e.x, z: e.z + 3 })
      await start(world)
      const use = async text => {
        await page.waitForFunction(word => {
          const el = document.getElementById('interact')
          return !el.hidden && el.textContent.includes(word)
        }, text)
        const box = await page.locator('#interact').boundingBox()
        if (touch) assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= 1097)
        if (touch) await tap('#interact')
        else await page.keyboard.press('t')
      }
      await use('Spoil')
      assert.equal((await snapshot()).players.me.spoil.id, e.id)
      await tap('#hero')
      await tap('.mirrorLink')
      assert.match(await page.locator('.mirrorControls p').innerText(), /Spoil.*Sweep/)
      await tap('#keepAppearance')
      await page.keyboard.press('Escape')
      await page.locator('#veil').waitFor({ state: 'hidden' })
      assert.equal((await snapshot()).players.me.spoil.id, e.id)
      if (touch) await page.locator('#actions .skill').first().tap()
      else await page.keyboard.press('1')
      await use('Sweep')
      const end = await snapshot()
      assert.equal(end.players.me.spoil, null)
      assert.ok(end.players.me.gold >= p.gold + 8)
      assert.ok(end.drops.some(d => d.slot === 'potion'))
      assert.deepEqual(errors, [])
      console.log(touch ? 'cs touch' : 'en keyboard', 'atlas and five-foe approach, Spoil, normal drop and Sweep passed')
    } catch (error) {
      console.error(errors.slice(0, 3), await page.locator('body').innerText().then(s => s.slice(-420)))
      throw error
    } finally {
      await page.close()
    }
  }
} finally {
  await browser?.close()
  await host.close()
}

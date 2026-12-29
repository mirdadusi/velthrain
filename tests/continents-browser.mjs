// Built client, real guide worker and map buttons. Seed only the short
// approaches so the test need not walk kilometres between the three roads.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { marchGates, roadSign } from '../src/world/march-gates.js'
import { frontiers, marchAt, marches, marchPlan } from '../src/world/marches.js'

const [vale, eirn, , north] = marches
const pass = frontiers(vale).find(edge => edge.to === north)
const pier = frontiers(vale).find(edge => edge.to === eirn)
const back = frontiers(eirn).find(edge => edge.to === vale)
const westArch = marchGates[north.index * 2][1]
const point = (room, edge, inset = 0) => ({
  x: room.cx + edge.x - inset * edge.dx,
  z: room.cz + edge.z - inset * edge.dz,
})
const world = createWorld()
const mage = join(world, 'me', 'Moss', { kills: 3 })
Object.assign(mage, { x: westArch.x + 12, z: westArch.z })

const safari = process.env.WEBKIT_BIN
const touch = !!safari
const profile = touch ? 'webkit' : 'desktop'
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({
    locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    viewport: touch ? { width: 1097, height: 659 } : { width: 1340, height: 820 },
  })
  page.setDefaultTimeout(20000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const press = button => touch ? button.tap() : button.click()
  const zone = room => page.waitForFunction(name => document.querySelector('#zone').textContent.includes(name), room.name)
  const savedHero = () => page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
  const capture = async view => {
    if (process.env.CAPTURE !== '1') return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'test-results/continents-' + profile + '-' + view + '.jpg', quality: 90 })
  }
  async function enter(room, position) {
    if (position) {
      await page.evaluate(pos => sessionStorage.setItem('testArrival', JSON.stringify(pos)), position)
      await page.reload()
    }
    await press(page.locator('#enter'))
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await page.locator('#veil').waitFor({ state: 'hidden' })
    await zone(room)
  }
  async function choose(action) {
    if (touch) await press(page.locator('#radar'))
    else await page.keyboard.press('m')
    await page.locator('#chart').waitFor()
    const hint = await page.locator('#mapGoal').innerText()
    assert.ok(touch ? hint.includes('Klepni') : hint.includes('Use T'), hint)
    const button = page.locator('.routes button[data-do="' + action + '"]')
    await button.scrollIntoViewIfNeeded()
    await capture(action.replaceAll(':', '-'))
    await press(button)
    await page.locator('#chart').waitFor({ state: 'hidden' })
  }
  async function walk(id) {
    await choose('guide:' + id)
    const guide = page.locator('#interact.walking')
    await guide.waitFor()
    await guide.waitFor({ state: 'hidden' })
    return savedHero()
  }
  async function sail(edge, landing) {
    assert.ok(edge.action.startsWith('ferry:'))
    await choose(edge.action)
    await zone(edge.to)
    const { x, z } = await savedHero()
    assert.deepEqual({ x, z }, point(edge.to, landing))
    await capture(edge.to.key)
  }
  try {
    await page.addInitScript(seed => {
      const position = sessionStorage.getItem('testArrival')
      if (position) {
        seed = JSON.parse(localStorage.getItem('dd.solo'))
        Object.assign(seed.world.players.me, JSON.parse(position))
        sessionStorage.removeItem('testArrival')
      }
      localStorage.setItem('dd.solo', JSON.stringify(seed))
    }, saveWorld(world))
    await page.goto(host.resolvedUrls.local[0] + '?menu=1')

    // The local guide must use the northern row, even though its X
    // coordinates are shared with the Vale and the Copper Waste.
    await enter(north)
    const arch = await walk('march0')
    assert.equal(roadSign(arch)?.action, westArch.action)
    await enter(vale, point(vale, pass, 12))
    const crossed = await walk('border' + frontiers(vale).indexOf(pass))
    assert.equal(marchAt(crossed.x, crossed.z), north)
    const destination = point(vale, pass, -16)
    assert.ok(Math.hypot(crossed.x - destination.x, crossed.z - destination.z) <= 1.5,
      'The guide should finish the walk beyond the pass, even after the province changes')
    await zone(north)
    await capture('pass')

    // Start on the approach to a new trading village. Check both map
    // scales, all eight outer villages and the three local trails.
    const village = marchPlan(vale).outposts[0]
    await enter(village, {x:vale.cx+village.x,z:vale.cz+village.z+17})
    await press(page.locator('#radar'))
    await page.locator('#chart').waitFor()
    await page.locator('[data-do="atlas:3"][aria-pressed=true]').waitFor()
    await press(page.locator('[data-do="atlas:4"]'))
    await page.locator('[data-do="atlas:4"][aria-pressed=true]').waitFor()
    await press(page.locator('[data-do="atlas:3"]'))
    const hunts = page.locator('.routes details[data-post="0"]')
    assert.equal(await page.locator('.routes .huntGroup').count(),8)
    await press(hunts.locator('summary'))
    await page.locator('#chart[data-post="0"]').waitFor()
    assert.equal(await hunts.locator('button:visible').count(),3)
    await page.waitForTimeout(300)
    await capture('province')
    await press(page.locator('.routes [data-do="guide:outer0"]'))
    await page.locator('#interact.walking').waitFor()
    await page.locator('#interact.walking').waitFor({state:'hidden'})
    const arrival = await savedHero()
    assert.ok(Math.hypot(arrival.x-vale.cx-village.x,arrival.z-vale.cz-village.z)<=1.5)
    await capture('outpost')
    await press(page.locator('#interact'))
    await page.locator('#panel').filter({hasText:village.name}).locator('[data-do="buy:0"]').waitFor()
    await press(page.locator('#panel .close'))

    // A guide to the port stops on this shore. Only explicit boarding
    // moves the character across the sound, in either direction.
    await enter(vale, point(vale, pier, 12))
    const waiting = await walk('border' + frontiers(vale).indexOf(pier))
    assert.equal(marchAt(waiting.x, waiting.z), vale)
    assert.equal(roadSign(waiting)?.action, pier.action)
    await sail(pier, back)
    await sail(back, pier)
    assert.deepEqual(errors, [])
    console.log(profile, 'passed Norrveil local guide, Hoarfrost Pass and both Lantern Sound sailings')
  } catch (error) {
    console.error(errors, (await page.locator('body').innerText()).slice(-900))
    await capture('failure')
    throw error
  }
} finally {
  await browser?.close()
  await host.close()
}

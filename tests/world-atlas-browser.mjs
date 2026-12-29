// Use a built game and an isolated campaign. Set WEBKIT_BIN for a local
// WebKit run, or CAPTURE=1 to keep the viewed maps under test-results.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { districts } from '../src/world/boroughs.js'
import { sheets, width, height } from '../src/client/atlas/world-plate.js'

const safari = process.env.WEBKIT_BIN
const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = host.resolvedUrls.local[0] + '?menu=1'
const continents = [...new Set(districts.map(d => d.land.toLowerCase()))]
assert.equal(continents.length, 10)

async function tour(browser, touch) {
  const profile = safari ? 'webkit' : touch ? 'phone' : 'desktop'
  const page = await browser.newPage({
    locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch,
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const press = selector => touch ? page.tap(selector) : page.click(selector)
  const capture = async view => {
    if (process.env.CAPTURE !== '1') return
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'test-results/folio-' + profile + '-' + view + '.jpg', quality: 90 })
  }
  const fits = async () => {
    const [width, content] = await page.locator('#panel').evaluate(p => [p.clientWidth, p.scrollWidth])
    assert.ok(content <= width + 1, profile + ' panel is ' + width + ' px wide with ' + content + ' px of content')
  }
  const hero = () => page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
  async function select(key) {
    const selector = 'button[data-continent="' + key + '"]'
    await press(selector)
    await page.locator(selector + '[aria-pressed=true]').waitFor()
    assert.equal(await page.locator('button[data-continent][aria-pressed=true]').count(), 1)
    assert.equal(await page.locator('.folioDetails button[data-site]').count(),['eirn','othrys'].includes(key) ? 11 : 43)
    assert.equal(await page.locator('.folioBeacon').isVisible(),false)
    await fits()
  }
  async function inspect(id) {
    const selector = '.folioDetails button[data-site="' + id + '"]'
    await press(selector)
    await page.locator(selector + '[aria-pressed=true]').waitFor()
    await page.locator('.folioMap[data-zoom="4"] .folioBeacon').waitFor()
    const { point, place } = sheets.vale.sites[id]
    assert.equal(await page.locator('.folioLocation').textContent(),place.name)
    const spot = await page.locator('.folioBeacon').boundingBox()
    const chart = await page.locator('.folioMap').boundingBox()
    const paper = await page.locator('.folioPaper').boundingBox()
    assert.ok(Math.abs((spot.x + spot.width/2) - (paper.x + paper.width*point[0]/width)) < 1)
    assert.ok(Math.abs((spot.y + spot.height/2) - (paper.y + paper.height*point[1]/height)) < 1)
    assert.ok(spot.x >= chart.x && spot.x+spot.width <= chart.x+chart.width)
    assert.ok(spot.y >= chart.y && spot.y+spot.height <= chart.y+chart.height)
    await capture('location-' + id)
    await press('[data-magnify=fit]')
    await page.locator('.folioMap[data-zoom="1"]').waitFor()
    assert.equal(await page.locator('.folioBeacon').isVisible(),false)
    assert.equal(await page.locator('.folioDetails button[data-site][aria-pressed=true]').count(),0)
    await fits()
  }
  async function zoom() {
    await press('[data-magnify=in]')
    await page.waitForFunction(() => Number(document.querySelector('.folioMap').dataset.zoom) > 1)
    await fits()
    await capture('detail')
    if (!touch) {
      const area = page.locator('.folioMap')
      const box = await area.boundingBox()
      const left = async () => area.locator('.folioPaper').evaluate(el => el.getBoundingClientRect().left)
      const before = await left()
      await page.mouse.move(box.x + 23, box.y + 22)
      await page.mouse.down()
      await page.mouse.move(box.x + 128, box.y + 47, { steps:4 })
      await page.mouse.up()
      assert.ok(await left() > before + 85, 'drag the zoomed map')
    }
    await press('[data-magnify=fit]')
    await page.waitForFunction(() => Number(document.querySelector('.folioMap').dataset.zoom) === 1)
    await fits()
  }
  try {
    const world = createWorld()
    join(world, 'me', 'Moss', { kills: 3, scrolls: [2, 1, 1] })
    await page.addInitScript(save => localStorage.setItem('dd.solo', JSON.stringify(save)), saveWorld(world))
    await page.goto(url)
    await press('#enter')
    await page.waitForFunction(() => document.querySelector('#heroName').textContent.length > 0)
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await page.locator('#veil').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('html').getAttribute('lang'), touch ? 'cs' : 'en')
    if (touch) await press('#radar')
    else await page.keyboard.press('m')
    await page.locator('#chart').waitFor()
    const before = await hero()
    assert.equal(before.kills, 3)
    await page.locator('[data-do=worldAtlas]').waitFor({ timeout: 3000 })
    await press('[data-do=worldAtlas]')
    await page.locator('#panel.worldAtlas .folioMap[data-ready=true]').waitFor()
    assert.equal(await page.locator('button[data-continent]').count(), 10)
    assert.equal(await page.locator('button[data-continent=vale]').getAttribute('aria-pressed'), 'true')
    const scale = await page.locator('.folioMeasures').innerText()
    assert.ok(scale.includes(touch ? '237,12 km²' : '237.12 km²'))
    assert.ok(scale.includes('×4'))
    await fits()
    await capture('overview')
    await inspect(13)
    await inspect(44)
    for (const key of continents) await select(key)
    const details = await page.locator('.folioDetails').innerText()
    for (const name of ['Norrveil', 'Lethra', 'Avara', 'Mireth', 'Ashlar Square', 'The Ember Ward'])
      assert.ok(details.toLowerCase().includes(name.toLowerCase()), profile + ' missing ' + name)
    for (const name of ['The Lantern Way','Willow Causeway','The Chalk Passage',
      touch ? 'Pěšky' : 'On foot',touch ? 'Přívozem' : 'By ferry'])
      assert.ok(details.includes(name),profile+' missing road or sea leg '+name)
    await capture('route')
    if (touch) {
      await page.setViewportSize({ width: 844, height: 390 })
      await select('eirn')
      await select('othrys')
      await capture('landscape')
    }
    await zoom()
    if (touch) await press('#panel .close')
    else await page.keyboard.press('Escape')
    await page.locator('#chart').waitFor()
    assert.deepEqual(await hero(), before, 'reading the chart must leave the saved mage unchanged')
    assert.deepEqual(errors, [])
    console.log(profile, 'passed all ten lands, area, outpost and hunt focus, Othrys route and wards, zoom, return and saved character')
  } finally {
    await page.close()
  }
}

let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  if (!safari) await tour(browser, false)
  await tour(browser, true)
} finally {
  await browser?.close()
  await host.close()
}

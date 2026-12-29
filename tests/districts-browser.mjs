// Use a disposable solo campaign. Only the starting menu is prepared by the test.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { districts } from '../src/world/boroughs.js'

const host = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const safari = process.env.WEBKIT_BIN
const url = host.resolvedUrls.local[0] + '?menu=1'
let browser
try {
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const touch = !!safari
  const page = await browser.newPage({ locale: touch ? 'cs-CZ' : 'en-US',
    hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    viewport: touch ? { width: 1097, height: 659 } : { width: 1340, height: 820 } })
  page.setDefaultTimeout(13000)
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message) })
  page.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0,200)) })
  const tap = selector => touch ? page.tap(selector) : page.click(selector)
  const capture = async name => {
    await page.waitForTimeout(430)
    if (process.env.CAPTURE) await page.screenshot({path: 'test-results/390-' + name + '.jpg',quality:85})
  }
  const trip = async action => {
    await tap('#radar')
    await page.locator('#chart').waitFor()
    await tap('[data-do="' + action + '"]')
  }
  const arrive = async name => {
    await page.waitForFunction(text => {
      const button = document.querySelector('#interact')
      return !button.hidden && !button.classList.contains('walking') && button.innerText.includes(text)
    }, name, { timeout: 50000 })
    console.log('Interaction', await page.locator('#interact').innerText())
  }
  const zone = async name => {
    await page.waitForFunction(text => document.querySelector('#zone').textContent.includes(text), name)
    console.log('Arrived', name)
  }
  try {
    const w = createWorld()
    join(w, 'me', 'Ilse', { kills: 3 })
    await page.goto(url)
    await page.evaluate(save => localStorage.setItem('dd.solo', JSON.stringify(save)), saveWorld(w))
    await page.reload()
    await tap('#enter')
    await page.locator('#veil').waitFor({ state: 'hidden' })
    await trip('guide:gate0')
    await arrive(districts[0].name)
    await tap('#interact')
    await zone(districts[0].name)
    await capture('town')
    await tap('#radar')
    await page.locator('[data-do="guide:ward2"]').waitFor()
    await capture('town-map')
    await tap('[data-do="guide:ward1"]')
    await arrive('Mara')
    await capture('market')
    await tap('#interact')
    await page.locator('#panel [data-do^="buy:"]').first().waitFor()
    await tap('#panel .close')
    await trip('guide:ward2')
    await arrive(districts[1].name)
    await tap('#interact')
    await zone(districts[1].name)
    await capture('tomb')
    await tap('#radar')
    await page.locator('[data-do="guide:ward4"]').waitFor()
    await capture('tomb-map')
    await tap('#panel [data-do="exit"]')
    await zone(districts[0].name)
    assert.deepEqual(errors, [])
    console.log('Passed old gate, market, crypt, map and return.')
  } catch (e) {
    console.log((await page.locator('body').innerText()).slice(-900))
    await capture('failure')
    throw e
  }
} finally {
  await browser?.close()
  await host.close()
}

// Run against the current web build and a disposable loopback realm.
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-roster-web-'))
const serve = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify(http.realmStatus()))
  }
  return serve(req, res)
})
const stop = attachRooms(http, { dataDir })
const password = randomUUID()
const errors = []
let browser
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = process.env.WEBKIT_BIN
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (err) => errors.push(err.message))
  const see = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor()
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((panel) => panel.scrollWidth <= panel.clientWidth + 1))
  async function switchMage() {
    await page.tap('[data-do=pause]')
    await page.tap('[data-do=switchMage]')
    await page.waitForSelector('.census.ready')
    assert.equal(await page.inputValue('#username'), 'Juniper')
    await page.fill('#current-password', password)
    await page.tap('#chooseCharacters')
    await page.waitForSelector('[data-mage-slot="0"]')
    await fits()
    assert.equal(http.realmStatus().online, 0)
  }
  await page.goto('http://127.0.0.1:' + http.address().port + '/')
  await page.waitForSelector('.census.ready')
  await page.tap('.gateway [data-do=enter]')
  await see('#heroName', 'Vael')
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.tap('[data-do=pause]')
  await page.tap('#panel [data-do=home]')
  await see('#enter', 'Continue solo')
  await see('#enter small', 'Vael')
  await see('#home [data-do=realmGate]', 'Online')
  await page.tap('#home [data-do=realmGate]')
  await page.waitForSelector('.census.ready')
  await see('.gateway [data-do=enter]', 'Vael')
  await see('#accountForm small', 'separate')
  await page.fill('#accountName', 'Juniper')
  await page.fill('#pass', password)
  await page.fill('#passAgain', password)
  await page.check('#conduct')
  await page.tap('#accountForm .primary')
  await see('#heroName', 'Juniper')
  await switchMage()
  await page.tap('#addCharacter')
  await page.tap('[data-lineage=elf]')
  await page.tap('[data-appearance=woman]')
  await fits()
  await page.fill('#characterName', 'juniper')
  await page.tap('#newCharacter .primary')
  await see('.notice', 'taken')
  assert.equal(await page.inputValue('#characterName'), 'juniper')
  await page.fill('#characterName', 'SilverAsh')
  await page.tap('#newCharacter .primary')
  await see('#heroName', 'SilverAsh')
  await page.waitForSelector('#hero .portrait [data-appearance="elf-woman"]')
  await switchMage()
  await see('[data-mage-slot="1"][aria-current=true]', 'SilverAsh')
  await page.setViewportSize({ width: 844, height: 390 })
  await fits()
  await page.tap('.gateway [data-do=login]')
  await page.waitForSelector('.census.ready')
  assert.equal(await page.inputValue('#username'), 'Juniper')
  assert.equal(await page.inputValue('#current-password'), '')
  await page.fill('#current-password', password)
  await page.tap('#chooseCharacters')
  await page.tap('[data-mage-slot="0"]')
  await see('#heroName', 'Juniper')
  // A local journey must never be replaced by the account or vice versa.
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.tap('[data-do=pause]')
  await page.tap('#panel [data-do=home]')
  const solo = await page.evaluate(() => localStorage.getItem('dd.solo'))
  assert.equal(JSON.parse(solo).world.players.me.name, 'Vael')
  await page.tap('#enter')
  await see('#heroName', 'Vael')
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.tap('[data-do=pause]')
  await page.tap('#panel [data-do=home]')
  await page.tap('#home [data-do=realmGate]')
  await page.waitForSelector('.census.ready')
  await see('#loginForm small', 'separate')
  await see('.gateway [data-do=enter]', 'Vael')
  assert.equal(await page.inputValue('#username'), 'Juniper')
  await page.fill('#current-password', password)
  await page.tap('#loginForm .primary')
  await see('#heroName', 'Juniper')
  // Simulate a returning player on a desktop with no local account name.
  const desktop = await browser.newPage({ locale: 'en-US' })
  desktop.on('pageerror', err => errors.push(err.message))
  await page.close()
  await desktop.goto('http://127.0.0.1:' + http.address().port + '/')
  await desktop.click('[data-do=login]')
  await desktop.waitForSelector('#loginForm:not([hidden])')
  await desktop.fill('#username', 'Juniper')
  await desktop.check('#conduct')
  await desktop.fill('#current-password', randomUUID())
  await desktop.press('#current-password', 'Enter')
  await desktop.locator('#loginForm .notice').filter({ hasText: 'Check your account name and password.' }).waitFor()
  assert.equal(await desktop.inputValue('#username'), 'Juniper')
  assert.equal(await desktop.inputValue('#current-password'), '')
  await desktop.fill('#current-password', password)
  await desktop.press('#current-password', 'Enter')
  await desktop.locator('#heroName').filter({ hasText: 'Juniper' }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Passed mobile roster, sign-out, original character restore and desktop sign-in retry with Enter.',
  )
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}

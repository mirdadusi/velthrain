// Run from the checkout. Two isolated browsers, real server clock, no external traffic.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-pvp-browser-'))
let browser, server, closeRooms, vite, devSocket
try {
  let serve = staticSite(resolve('dist'))
  if (process.env.PVP_DEV) {
    const { createServer: createVite } = await import('vite')
    devSocket = createServer()
    devSocket.listen(0, '127.0.0.1')
    await once(devSocket, 'listening')
    const ws = { server: devSocket, clientPort: devSocket.address().port }
    vite = await createVite({ server: { middlewareMode: true, hmr: false, watch: null, ws }, logLevel: 'error' })
    serve = vite.middlewares
  }
  server = createServer((req, res) => {
    if (req.url !== '/realm-status') return serve(req, res)
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(server.realmStatus()))
  })
  closeRooms = attachRooms(server, { dataDir })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const errors = []
  async function enter(name, touch) {
    const page = await browser.newPage({
      locale: touch ? 'cs-CZ' : 'en-US',
      viewport: touch ? { width: 844, height: 390 } : { width: 1440, height: 900 },
      hasTouch: touch, isMobile: touch,
    })
    page.setDefaultTimeout(18000)
    page.on('pageerror', err => errors.push(err.message))
    await page.goto('http://127.0.0.1:' + server.address().port + '/')
    await page.waitForSelector('.census.ready')
    const password = randomUUID()
    await page.fill('#accountName', name)
    await page.fill('#pass', password)
    await page.fill('#passAgain', password)
    await page.check('#conduct')
    await page.click('#accountForm .primary')
    await page.waitForSelector('#heroName:has-text("' + name + '")')
    await page.waitForSelector('#veil', { state: 'hidden' })
    return page
  }
  const a = await enter('Shadowfen', false)
  const b = await enter('Silverbar', true)
  await Promise.all([a, b].map(p => p.keyboard.press('a', { delay: 1500 })))
  await a.keyboard.press('F2')
  await a.click('[data-do^="rival:"]:has-text("Silverbar")')
  await a.waitForSelector('#quest[data-do=clearRival]')
  await a.keyboard.press('2')
  await b.waitForSelector('#quest[data-do=arena]:has-text("Shadowfen")')
  await b.tap('[data-do=pause]')
  await b.tap('#panel [data-do=arena]')
  await b.tap('[data-do^="rival:"]:has-text("Zaměřit Shadowfen")')
  await b.waitForSelector('#quest[data-do=clearRival]')
  await b.locator('.skill').first().tap()
  await a.waitForFunction(() => {
    const [health, max] = document.querySelector('#hp').textContent.split('/').map(Number)
    return health < max
  })
  await b.tap('#quest')
  await a.click('#quest')
  for (const p of [a, b]) await p.waitForSelector('#quest[data-do=clearRival]', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Passed F2 selection, Fireball, Czech touch targeting, Arc Bolt and both releases.')
} finally {
  await browser?.close()
  closeRooms?.()
  server?.close()
  await vite?.close()
  devSocket?.close()
  rmSync(dataDir, { recursive: true, force: true })
}

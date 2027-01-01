// From this checkout run node tests/asset-budget-browser.mjs [path/to/previous-checkout].
// Both checkouts need the same installed dependencies. Only local Vite and
// Chromium are used. No account, realm, external resources or saved reports.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { fixtures, sample, checkBudget } from '../tools/art-browser.mjs'

const browser = await chromium.launch({
  ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
})
try {
  const samples = []
  for (const profile of Object.keys(fixtures)) {
    const before = process.argv[2] && await sample(browser, resolve(process.argv[2]), profile, 'reference')
    const current = await sample(browser, resolve('.'), profile, 'current')
    if (before) console.log(JSON.stringify({ profile, savedTextureBytes: before.textureBytes - current.textureBytes,
      savedGeometryBytes: before.geometryBytes - current.geometryBytes,
      savedNetworkBytes: before.network.encodedBytes - current.network.encodedBytes }))
    samples.push({ profile, current, before })
  }
  for (const { profile, current, before } of samples) checkBudget(profile, current, before)
} finally { await browser.close() }

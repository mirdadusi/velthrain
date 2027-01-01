import assert from 'node:assert/strict'
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { fixtures, sample, checkBudget } from './art-browser.mjs'

export function comparePixels(a, b) {
  const source = Buffer.from(a, 'base64'), compiled = Buffer.from(b, 'base64')
  assert.equal(source.length, 256 * 144 * 3)
  assert.equal(compiled.length, source.length)
  let changed = 0, total = 0, min = 255, max = 0
  for (let i = 0; i < source.length; i += 3) {
    let peak = 0
    for (let j = i; j < i + 3; j++) {
      const delta = Math.abs(source[j] - compiled[j])
      peak = Math.max(peak, delta)
      total += delta
      min = Math.min(min, source[j])
      max = Math.max(max, source[j])
    }
    if (peak > 12) changed++
  }
  assert.ok(max - min > 32, 'Blank reference frame')
  return { mean: +(total / source.length).toFixed(4), changed, pixels: source.length / 3 }
}

export function checkPixels(label, diff) {
  assert.ok(diff.mean <= .5 && diff.changed <= diff.pixels * .01,
    label + ' differs from source · ' + JSON.stringify(diff))
}

const stops = ['street', 'sanctuary', 'meridian']

function baselines(root, mode, label) {
  if (!mode) return
  assert.ok(['--record', '--against'].includes(mode) && /^[a-zA-Z0-9_-]{1,48}$/.test(label ?? ''),
    'Choose --record NAME or --against NAME')
  const dir = join(root, 'test-results')
  if (mode === '--record') mkdirSync(dir, { recursive: true })
  assert.ok(lstatSync(dir).isDirectory(), 'Expected a local test-results directory')
  const files = {}
  for (const profile of Object.keys(fixtures)) {
    for (const view of stops) {
      const file = join(dir, 'art-' + label + '-' + profile + '-' + view + '.png')
      if (mode === '--record') assert.ok(!existsSync(file), 'Choose a new baseline name')
      else {
        const stat = lstatSync(file)
        assert.ok(stat.isFile() && stat.size <= 256 * 1024, 'Invalid baseline file')
      }
      files[profile + '/' + view] = file
    }
  }
  return files
}

async function reference(browser, file) {
  const page = await browser.newPage()
  try {
    return await page.evaluate(async data => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      if (img.width !== 256 || img.height !== 144) throw Error('Wrong baseline resolution')
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const bytes = ctx.getImageData(0, 0, img.width, img.height).data
      let text = ''
      for (let i = 0; i < bytes.length; i += 4) text += String.fromCharCode(bytes[i], bytes[i+1], bytes[i+2])
      return btoa(text)
    }, readFileSync(file, 'base64'))
  } finally { await page.close() }
}

export async function compare(root, mode, label) {
  const files = baselines(root, mode, label), pictures = {}
  const browser = await chromium.launch({
    ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  })
  const results = {}
  try {
    for (const profile of Object.keys(fixtures)) {
      const source = await sample(browser, root, profile, 'source', true)
      const packed = await sample(browser, root, profile, 'packed', true)
      checkBudget(profile, packed, source)
      const views = {}
      for (const name of stops) {
        const label = profile + ' ' + name
        const delta = comparePixels(source.shots[name], packed.shots[name])
        checkPixels(label, delta)
        const id = profile + '/' + name
        if (mode === '--against') {
          delta.baseline = comparePixels(await reference(browser, files[id]), packed.shots[name])
          checkPixels(label + ' saved baseline', delta.baseline)
        }
        if (mode === '--record') pictures[id] = packed.pictures[name]
        const a = source[name], b = packed[name]
        assert.ok(b.calls <= a.calls && b.triangles <= a.triangles, label + ' grew in draw calls or triangles')
        assert.ok(b.geometryBytes <= a.geometryBytes && b.textureBytes <= a.textureBytes, label + ' grew in WebGL storage')
        views[name] = { ...delta, calls: b.calls, triangles: b.triangles, savedBytes: a.geometryBytes - b.geometryBytes,
          sourceMs: source.timings[name].intervals, packedMs: packed.timings[name].intervals,
          sourceCaptureMs: source.timings[name].captureMs, packedCaptureMs: packed.timings[name].captureMs,
          sourceInitialAgeMs: source.timings[name].initialAge, packedInitialAgeMs: packed.timings[name].initialAge }
      }
      results[profile] = { views, sourceReadyMs: source.timings.streetReady, packedReadyMs: packed.timings.streetReady,
        extraBoxDrawsInstanced: packed.draws - source.draws }
    }
    for (const [id, picture] of Object.entries(pictures))
      writeFileSync(files[id], Buffer.from(picture, 'base64'), { flag: 'wx' })
    return results
  } finally { await browser.close() }
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(await compare(process.cwd(), ...process.argv.slice(2))))
  } catch (error) {
    console.error('Error: ' + error.message)
    process.exitCode = 1
  }
}

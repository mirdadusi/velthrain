import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clientBuild } from '../src/client/mobile-runtime.js'
import pkg from '../package.json' with { type: 'json' }

test('native pressure readings stay outside preference storage and the settings bridge', () => {
  const read = path => readFileSync('mobile/' + path, 'utf8')
  const android = read('android/DeviceSettings.java')
  const ios = read('ios/DeviceSettings.swift').split('struct DeviceSheet')[0]
  const sheet = read('ios/Velthrain.swift').match(/"detail":\s*\[([^\]]+)\]/)[1]
  const json = android.match(/String asJson\(\)\s*\{([\s\S]*?)\n\s*\}/)[1]
  const keys = (text, pattern) => [...text.matchAll(pattern)].map(m => m[1]).sort()
  const allowed = ['haptics', 'quality', 'volume']
  assert.deepEqual(keys(json, /\\"(\w+)\\":/g), allowed)
  assert.deepEqual(keys(sheet, /"(\w+)"\s*:/g), allowed)
  assert.deepEqual(keys(ios, /^\s*var (\w+)\s*=/gm), allowed)
  assert.deepEqual(keys(android, /\.put\w+\("(\w+)"/g), ['graphics', 'haptics', 'volume'])
})

test('version diagnostics report the downloaded build and the actual host independently', () => {
  for (const [ua, shell] of [
    ['WebKit mobile', 'Web'],
    ['mobile VelthrainiOS/0.31.0', 'iOS 0.31.0'],
    ['VelthrainAndroid/0.31.0', 'Android 0.31.0'],
    ['mobile VelthrainiOS/0.32.0', 'iOS 0.32.0'],
    ['VelthrainAndroid/0.32.0', 'Android 0.32.0'],
    ['VelthrainAndroid/0.42.0', 'Android 0.42.0'],
    ['VelthrainAndroid/1.5.2', 'Android 1.5.2'],
    ['VelthrainiOS/1.12', 'iOS 1.12'],
    ['VelthrainiOS/0.31.0<script>', 'Web'],
  ]) assert.deepEqual(clientBuild(ua), { game: pkg.version, shell })
  assert.ok(readFileSync('index.html', 'utf8').includes('Version ' + pkg.version))
})

test('Android follows the package release while iOS reports its independent build', () => {
  const ios = readFileSync('mobile/ios/Info.plist', 'utf8')
  const android = readFileSync('mobile/android/AndroidManifest.xml', 'utf8')
  assert.match(ios, /<key>CFBundleShortVersionString<\/key>\s*<string>0\.32\.0<\/string>/)
  assert.match(ios, /<key>CFBundleVersion<\/key>\s*<string>3200<\/string>/)
  const [major, minor, patch] = pkg.version.split('.').map(Number)
  assert.ok(android.includes('android:versionName="' + pkg.version + '"'))
  assert.ok(android.includes('android:versionCode="' + (major * 100000 + minor * 100 + patch) + '"'))
  for (const manifest of [ios, android]) assert.ok(manifest.includes('Velthrain'))
  assert.ok(readFileSync('mobile/ios/Velthrain.swift', 'utf8').includes('VelthrainiOS/0.32.0'))
  assert.ok(readFileSync('mobile/android/GameActivity.java', 'utf8').includes('VelthrainAndroid/' + pkg.version + '"'))
})

test('both native projects keep the same app identity, realm and privacy links', () => {
  const read = path => readFileSync(path, 'utf8')
  const id = 'tech.inspaired.velthrain'
  const host = 'relax.inspaired.tech'
  const manifest = read('mobile/android/AndroidManifest.xml')
  const xcode = read('mobile/ios/Velthrain.xcodeproj/project.pbxproj')
  assert.ok(manifest.includes(`package="${id}"`))
  assert.deepEqual([...xcode.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = (.+);/g)].map(m => m[1]), [id, id])
  assert.deepEqual([...manifest.matchAll(/<uses-permission\b[^>]+android:name="([^"]+)"/g)].map(m => m[1]),
    ['android.permission.INTERNET'])
  assert.ok(manifest.includes('android:usesCleartextTraffic="false"'))
  assert.ok(manifest.includes('android:allowBackup="false"'))
  assert.match(read('mobile/ios/Info.plist'),
    /<key>WKAppBoundDomains<\/key>\s*<array>\s*<string>relax\.inspaired\.tech<\/string>\s*<\/array>/)
  const privacy = read('mobile/ios/PrivacyInfo.xcprivacy')
  assert.ok(privacy.includes('NSPrivacyAccessedAPICategoryUserDefaults'))
  assert.ok(privacy.includes('<string>CA92.1</string>'))
  const java = read('mobile/android/GameActivity.java')
  const swift = read('mobile/ios/Velthrain.swift')
  assert.ok(java.includes(`ORIGIN = "https://${host}"`) && java.includes('GAME = ORIGIN + "/velthrain/"'))
  assert.ok(swift.includes(`https://${host}/velthrain/`))
  for (const source of [java, swift]) {
    assert.ok(source.includes('"privacy.html"'))
    assert.ok(source.includes('"mailto:mirda.dusi@gmail.com"'))
  }
})

test('Android release sync is idempotent and rejects regressions or ambiguous metadata', async () => {
  const { prepare, playVersion } = await import('../mobile/android/version.mjs')
  const manifest = '<manifest android:versionCode="3200" android:versionName="0.32.0">'
  const java = 'agent + " VelthrainAndroid/0.32.0"'
  const first = prepare('0.42.0', manifest, java)
  assert.deepEqual(first, {
    manifest: '<manifest android:versionCode="4200" android:versionName="0.42.0">',
    java: 'agent + " VelthrainAndroid/0.42.0"',
  })
  assert.deepEqual(prepare('0.42.0', first.manifest, first.java), first)
  assert.equal(playVersion('0.42.1').code, 4201)
  assert.equal(playVersion('0.43.0').code, 4300)
  assert.equal(playVersion('0.44.0').code, 4400)
  assert.equal(playVersion('0.45.0').code, 4500)
  assert.equal(playVersion('1.0.0').code, 100000)
  for (const invalid of ['0.42.100', '0.1000.0', '0.42.0-beta', '0.0.0', '0.01.1'])
    assert.throws(() => playVersion(invalid))
  assert.throws(() => prepare('0.31.0', manifest, java), /decreasing/)
  assert.throws(() => prepare('0.42.0', manifest, java + java), /Expected one/)
})

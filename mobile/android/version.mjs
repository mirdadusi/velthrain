// Keep installed client identity explicit. Never infer it from the hosted page at runtime.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import pkg from '../../package.json' with { type: 'json' }

export function playVersion(version) {
  if (!/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d?)$/.test(version))
    throw Error('Expected major.minor.patch with at most 4, 3 and 2 digits respectively.')
  const [major, minor, patch] = version.split('.').map(Number)
  const code = major * 100000 + minor * 100 + patch
  if (code < 1) throw Error('Android needs a positive version code.')
  return { version, code }
}

export function prepare(version, manifest, java) {
  const { code } = playVersion(version)
  const previous = manifest.match(/android:versionCode="(\d+)"/)
  if (!previous || code < Number(previous[1])) throw Error('Missing or decreasing Android build number.')
  const replace = (text, pattern, value) => {
    if (text.match(pattern)?.length !== 1) throw Error('Expected one Android version field: ' + pattern)
    return text.replace(pattern, value)
  }
  const numbered = replace(manifest, /android:versionCode="\d+"/g, 'android:versionCode="' + code + '"')
  return {
    manifest: replace(numbered, /android:versionName="[\d.]+"/g, 'android:versionName="' + version + '"'),
    java: replace(java, /VelthrainAndroid\/[\d.]+(?=")/g, 'VelthrainAndroid/' + version),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.length && args.join(' ') !== '--write') throw Error('Usage: node mobile/android/version.mjs [--write]')
  const manifest = new URL('./AndroidManifest.xml', import.meta.url)
  const java = new URL('./GameActivity.java', import.meta.url)
  const xml = readFileSync(manifest, 'utf8')
  const activity = readFileSync(java, 'utf8')
  const next = prepare(pkg.version, xml, activity)
  if (xml !== next.manifest || activity !== next.java) {
    if (!args.length) throw Error('Android version drift. Run node mobile/android/version.mjs --write')
    writeFileSync(manifest, next.manifest)
    writeFileSync(java, next.java)
  }
  console.log('Android', pkg.version, 'build', playVersion(pkg.version).code)
}

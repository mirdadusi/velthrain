import { recoveryGate, steadyThirty } from '../render/adaptation.js'
import pkg from '../../package.json' with { type: 'json' }

// Node tools read the manifest directly. The browser build replaces the
// constant so that development scripts cannot invalidate client bundles.
const game = typeof __GAME_VERSION__ === 'undefined' ? pkg.version : __GAME_VERSION__

const shellVersion = /(?:^|\s)Velthrain(Android|iOS)\/(\d{1,4}\.\d{1,4}(?:\.\d{1,4})?)(?=\s|$)/

// The installed shell can run a newer web build. Each reports its own version.
export function clientBuild(userAgent) {
  const match = shellVersion.exec(userAgent)
  return { game, shell: match ? match[1] + ' ' + match[2] : 'Web' }
}

// Device settings are carried over a small, first-party bridge. Never send
// world state, chat, identity, or credentials to a native callback.
export const qualities = [0.75, 1, 1.25, 2]

export function mobileDevice(win) {
  const version = shellVersion.exec(win.navigator.userAgent)?.[2]
  const [major, minor] = version?.split('.').map(Number) ?? []
  const native = !!version && (major > 0 || minor >= 31)
  return {
    native,
    mobile:
      !!version ||
      win.matchMedia('(pointer:coarse)').matches ||
      (win.navigator.maxTouchPoints > 1 && /Macintosh/.test(win.navigator.userAgent)),
  }
}

export function nativeBridge(win, apply) {
  const { native } = mobileDevice(win)
  let haptics = true,
    last = -Infinity
  function send(command) {
    if (!native || typeof win.VelthrainNative !== 'function') return false
    try {
      win.VelthrainNative(command)
      return true
    } catch {
      return false
    }
  }
  if (native) {
    win.addEventListener('dd-native-settings', ({ detail: d }) => {
      if (
        !d ||
        !qualities.includes(d.quality) ||
        !Number.isFinite(d.volume) ||
        d.volume < 0 ||
        d.volume > 1 ||
        typeof d.haptics !== 'boolean'
      )
        return
      haptics = d.haptics
      apply(d)
    })
    send('sync')
  }
  return {
    settings: () => send('settings'),
    save: ({ quality, volume }) => send('prefs:' + quality + ':' + volume),
    feedback(events, id, now) {
      if (!native || !haptics || win.document.hidden || !events.length) return
      let rank = 0
      for (const e of events) {
        if (e.id === id && e.type === 'level') rank = 4
        if (e.id === id && e.type === 'hit') rank = Math.max(rank, 3)
        if (e.id === id && e.type === 'cast') rank = Math.max(rank, 2)
        if (e.source === id && e.type === 'hit') rank = Math.max(rank, 1)
      }
      if (!rank || (rank < 4 && now - last < 115)) return
      if (send(['', 'hit', 'cast', 'hurt', 'level'][rank])) last = now
    },
  }
}

// Lower one step at a time. Recover much more slowly to prevent oscillation.
// A long interruption (e.g. backgrounding) is never treated as GPU pressure.
export function adaptiveGraphics() {
  const levels = [0.6, ...qualities]
  const recovery = recoveryGate()
  let ceiling, index, elapsed, frames, cooldown, capped, stalls, firstStall, lastStall, slow, freezes
  let recent, older
  function clearWindow() {
    elapsed = frames = capped = stalls = slow = 0
    firstStall = lastStall = 0
  }
  function interrupt() {
    clearWindow()
    freezes = 0
    older = recent = Infinity
  }
  function reset(quality) {
    ceiling = index = levels.indexOf(quality)
    if (index < 0) ceiling = index = 2
    interrupt()
    recovery.reset()
    cooldown = 1.5
    return levels[index]
  }
  function lower() {
    interrupt()
    recovery.drop(levels[index])
    cooldown = 3
    if (index > 0) return levels[--index]
  }
  function sample(delta, allowRecovery = true) {
    if (!Number.isFinite(delta) || delta <= 0 || delta > 2) {
      recovery.interrupt()
      interrupt()
      cooldown = 1
      return
    }
    // A cold resource can hold more than one frame. Preserve the tier on
    // a pair of interruptions and continue to detect repeated freezes.
    older += delta
    recent += delta
    if (delta >= 0.25) {
      const recurring = older <= 4 && cooldown <= 0
      older = recent
      recent = 0
      if (++freezes >= 3 || recurring) return lower()
      recovery.interrupt()
      cooldown = Math.max(0, cooldown - Math.min(delta, 0.25))
      return
    }
    freezes = 0
    if (cooldown > 0) {
      cooldown -= delta
      return
    }
    elapsed += delta
    frames++
    if (delta >= 0.031 && delta <= 0.036) capped++
    const target = index >= 2 ? 43 : 32
    if (delta > 1 / target) slow++
    if (delta > 0.05) {
      if (stalls === 0) firstStall = elapsed
      stalls++
      lastStall = elapsed
    }
    if (elapsed < 2) return
    const fps = frames / elapsed
    // A stable 30 Hz display or power-saving mode gains nothing by
    // descending to a blurry emergency scale. Uneven delivery still counts.
    const limited = capped >= 0.94 * frames && index <= 2
    const restoreLow = index === 0 && steadyThirty(fps, capped, frames)
    // A short burst can drag the average below target on an otherwise
    // smooth 60/120 Hz display. Require broad pressure or recurring jank.
    const uneven = stalls >= 5 && lastStall - firstStall >= 1
    const loaded = fps < target && slow * 5 >= frames
    clearWindow()
    if (!limited && (uneven || loaded) && index > 0) return lower()
    // A settled 30 Hz cap can restore Low, never promote above it.
    // Wait for the mobile image to recover before adding scene cost.
    const canRaise = allowRecovery && !uneven && index < ceiling
    const windows = fps >= 54 ? 4 : restoreLow ? 5 : 0
    if (recovery.ready(levels[index], levels[index + 1], canRaise ? windows : 0)) {
      cooldown = 3
      return levels[++index]
    }
  }
  return { reset, sample }
}

export function renderScale(quality, width, height, dpr, mobile, percent = 100) {
  // CSS size and mouse/touch coordinates stay independent of these limits.
  // Even the lowest tiers need distinct budgets on a large Retina display.
  const budget = mobile
    ? quality >= 2
      ? 3000000
      : quality >= 1.25
      ? 2100000
      : quality >= 1
      ? 1350000
      : quality >= 0.75
      ? 810000
      : 340000
    : quality >= 2
    ? 6000000
    : quality >= 1.25
    ? 3200000
    : quality >= 1
    ? 2000000
    : quality >= 0.75
    ? 1180000
    : 760000
  const scale = percent === 125 ? 1.25 : percent === 75 ? 0.75 : 1
  const pixels = Math.min(mobile ? 3000000 : 6000000, budget * scale ** 2)
  return Math.min(quality * scale, dpr, Math.sqrt(pixels / Math.max(1, width * height)))
}

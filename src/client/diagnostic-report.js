import { clientBuild } from './mobile-runtime.js'
import { weatherQuality } from '../render/frame-budget.js'
import { deliveryReport } from './delivery-report.js'

const duration = value => Math.min(86400000, Math.max(0, Math.round(value)))
const percentile = value => value === '≥1023' ? 1023 : value

// Aggregate receipt times only. The game loop can delay dispatch, so these
// gaps describe what the client saw and are never presented as network RTT.
export function diagnosticTiming() {
  const delivery = deliveryReport()
  let startupMs = 0, rendererMs = 0, last, longestGapMs = 0, gaps = 0
  let world, lastFrame, slowFrame, gapDetail
  return {
    ready(ms) { startupMs = duration(ms) },
    prepared(ms) { rendererMs = duration(ms) },
    pause() {
      last = lastFrame = undefined
      delivery.pause()
    },
    reset() {
      last = lastFrame = undefined
      gapDetail = undefined
      delivery.reset()
      longestGapMs = gaps = 0
    },
    rendered(now, atLimit, renderMs) {
      if (last === undefined) return
      delivery.rendered(atLimit, renderMs)
      if (now - lastFrame > 100) slowFrame = true
      lastFrame = now
    },
    received(now, stamp, dt, decodeMs, eventStamp) {
      if (last !== undefined) {
        const gap = now - last
        const keptUp = !slowFrame && now - lastFrame <= 100
        delivery.receive(now, gap, dt, decodeMs, keptUp, eventStamp)
        longestGapMs = Math.max(longestGapMs, duration(gap))
        if (gap >= 250) {
          gaps++
          // The two clocks have different origins. Compare intervals only.
          if (Number.isFinite(stamp) && Number.isFinite(world)) {
            gapDetail ??= { over300: 0, framesKeptUp: 0, smallStep: 0 }
            if (gap > 300) gapDetail.over300++
            if (keptUp) gapDetail.framesKeptUp++
            if (stamp >= world && stamp - world <= .100001) gapDetail.smallStep++
          }
        }
      }
      last = now
      lastFrame ??= now
      slowFrame = false
      world = stamp
    },
    snapshot() {
      const result = { startupMs, rendererMs, longestGapMs, gaps }
      if (gapDetail) result.gapDetail = { ...gapDetail }
      const paired = delivery.snapshot()
      if (paired) result.delivery = paired
      return result
    },
  }
}

// Take a detached snapshot only on request. The input objects also contain
// game preferences that must never appear in a diagnostic report.
export function snapshot({ frames, timing, mode, settings, canvas, userAgent, revision }) {
  const { preset, quality, resolution, adaptive, priority, shadow, weather, scenery, characters } = settings
  const { seconds, p95, p99 } = frames.tails()
  const { stalls, longest } = frames.session()
  const playing = mode !== 'menu'
  const menu = playing && frames.menu()
  const rendering = playing && frames.rendering()
  return {
    version: 1, issue: 'performance', ...clientBuild(userAgent), revision: revision ?? 'dev', mode,
    timing: timing.snapshot(),
    graphics: {
      preset, quality, resolution, adaptive, priority, shadow, weather, effects: weatherQuality(settings),
      scenery, characters, width: playing ? canvas.width : 0, height: playing ? canvas.height : 0,
    },
    session: playing ? {
      seconds, p95: percentile(p95), p99: percentile(p99), stalls, longest: duration(longest),
      ...(menu && { menu }),
      ...(rendering && { rendering }),
    } : null,
    timeline: playing ? frames.history() : [],
  }
}

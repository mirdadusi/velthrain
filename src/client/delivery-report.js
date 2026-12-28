// Compare elapsed times, never subtract timestamps from different clocks.
// Each state describes the interval ending at this send, even if the
// previous state came from a host without a timing extension.
const validMetric = n => Number.isSafeInteger(n) && n >= 0 && n <= 60000
function measured(dt) {
  return Array.isArray(dt) && dt.length === 6 && dt[5] <= 1 && dt.every(validMetric)
}

export function deliveryReport() {
  let totals, pending, held = false
  function pause() {
    pending = undefined
    held = false
  }
  function reset() {
    pause()
    totals = undefined
  }
  function rendered(atLimit) {
    if (atLimit) held = true
  }
  function receive(now, elapsed, dt, decode, framesKeptUp) {
    if (!measured(dt) || !(elapsed >= 0)) return pause()
    totals ??= { samples: 0, gaps: 0, hostGaps: 0, burstGaps: 0, heldGaps: 0, maxDecodeMs: 0, peak: null }
    const [spacingMs, simulationMs, publicationMs, preparationMs, queuedKiB, skip] = dt
    const decodeMs = Math.max(0, Math.min(60000, Math.round(decode) || 0))
    totals.samples = Math.min(totals.samples + 1, 126144000)
    totals.maxDecodeMs = Math.max(totals.maxDecodeMs, decodeMs)
    // Two follow-ups spanning at least 75 ms on the host but at most
    // 50 ms here. A single close pair can be ordinary scheduling jitter.
    if (pending) {
      if (now > pending.until) pending = undefined
      else if (pending.spacing === undefined) pending.spacing = spacingMs
      else {
        if (pending.spacing + spacingMs >= 75) {
          totals.burstGaps++
          pending.row.burst = true
        }
        pending = undefined
      }
    }
    if (elapsed >= 250) {
      totals.gaps++
      if (spacingMs >= 250) totals.hostGaps++
      if (held) totals.heldGaps++
      const gapMs = Math.min(86400000, Math.round(elapsed))
      const row = { gapMs, spacingMs, simulationMs, publicationMs, preparationMs, queuedKiB,
        skipped: skip === 1, decodeMs, framesKeptUp, held, burst: false }
      if (!totals.peak || gapMs > totals.peak.gapMs) totals.peak = row
      pending = { row, until: now + 50 }
    }
    held = false
  }
  function snapshot() {
    if (totals) return { ...totals, peak: totals.peak && { ...totals.peak } }
  }
  return { receive, rendered, pause, reset, snapshot }
}

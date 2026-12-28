import { sceneTiming } from './scene-timing.js'

// Keep the last five seconds of timings, up to 60 one-second summaries
// and session totals in memory. Rendering never writes to disk or the network.
export function frameReport(afterRender = afterMenuRender, clock) {
  const timeline = frameHistory()
  const panel = menuTiming(afterRender)
  const scene = sceneTiming(clock)
  const graphics = graphicsTiming(scene)
  const durations = new Float32Array(1200)
  // Four KiB, independent of session length. The final bucket is overflow.
  const histogram = new Uint32Array(1024)
  // Recent game-loop wall time includes driver waits during submission.
  // Never query GPU state synchronously or block on a fence for diagnostics.
  const costs = new Float32Array(60 * 3)
  let completed = 0
  function submitted(ms, info, width, height, effects, renderMs) {
    if (!info || !(ms >= 0) || !Number.isFinite(ms)) return
    graphics.submitted(ms, renderMs)
    const base = (completed++ % 60) * 3
    costs[base] = ms
    costs[base + 1] = info.triangles
    costs[base + 2] = info.calls
    timeline.addWork(ms, info, width, height, effects)
  }
  function work() {
    const n = Math.min(60, completed)
    if (!n) return
    let ms = 0, triangles = 0, calls = 0
    for (let i = 0; i < n * 3; i += 3) {
      ms += costs[i]
      triangles += costs[i + 1]
      calls += costs[i + 2]
    }
    return { ms: Math.round(ms * 10 / n) / 10, triangles: Math.round(triangles / n / 1000), calls: Math.round(calls / n) }
  }
  let samples = 0, active = 0
  let cursor = 0,
    count = 0,
    previous,
    stalls = 0,
    longest = 0
  function reset() {
    previous = undefined
    cursor = count = stalls = longest = 0
    completed = samples = active = 0
    histogram.fill(0)
    timeline.reset()
    panel.reset()
    graphics.reset()
  }
  function sample(now, playing, inMenu = false) {
    panel.sample(inMenu && !playing ? now : undefined)
    const elapsed = now - previous
    previous = playing && Number.isFinite(now) ? now : undefined
    graphics.sample(previous !== undefined, elapsed)
    if (previous === undefined || !(elapsed > 0)) {
      timeline.pause()
      return
    }
    timeline.advance(elapsed)
    histogram[Math.min(Math.round(elapsed), histogram.length - 1)]++
    samples++
    active += elapsed
    if (elapsed >= 250) stalls++
    longest = Math.max(longest, elapsed)
    durations[cursor] = elapsed
    count = Math.min(count + 1, durations.length)
    cursor = (cursor + 1) % durations.length
  }
  function read() {
    let span = 0,
      n = 0,
      worst = 0
    while (span < 5000 && n < count) {
      const value = durations[(cursor + durations.length - 1 - n) % durations.length]
      span += value
      worst = Math.max(worst, value)
      n++
    }
    return span >= 500 ? { fps: Math.round((n * 1000) / span), worst: Math.round(worst) } : null
  }
  function percentile(p) {
    let remaining = Math.ceil(samples * p)
    for (let ms = 0; ms < histogram.length - 1; ms++) {
      remaining -= histogram[ms]
      if (remaining <= 0) return ms
    }
    return '≥1023'
  }
  const tails = () => ({ seconds: Math.round(active / 1000), p95: percentile(.95), p99: percentile(.99) })
  const session = () => ({ stalls, longest: Math.round(longest) })
  return {
    reset, sample, read, tails, submitted, work, history: timeline.history, session,
    menuClick: panel.click, menu: panel.snapshot,
    capture: scene.capture, watchShadows: scene.watchShadows,
    shader: graphics.shader, shaderReady: graphics.shaderReady,
    transition: graphics.transition, rendering: graphics.snapshot,
  }
}

// A frame callback first learns about the previous interval and only then
// submits its own work. Snapshot the previous submission before replacing
// it. During normal play only scalars change, even on a high refresh display.
function graphicsTiming(scene) {
  const valid = value => Number.isFinite(value) && value >= 0
  const duration = value => Math.min(60000, Math.round(value))
  const increment = value => Math.min(126144000, value + 1)
  const levels = [.6, .75, 1, 1.25, 2]
  const freezes = []
  let playing, loopMs, renderMs, shaderMs, readyMs, changeMs, from, to, changePhase, awaitingDraw
  let shaderCalls, shaderMaxMs, readyCalls, readyMaxMs, changes, changeMaxMs
  function sample(active, elapsed) {
    if (playing && active && elapsed >= 250) {
      if (freezes.length === 8) freezes.shift()
      const row = { ms: duration(elapsed), loopMs, renderMs, shaderMs, readyMs, from, to, changeMs, changePhase }
      const phases = renderMs !== null && scene.snapshot()
      if (phases) row.phases = phases
      freezes.push(row)
    }
    scene.next(active)
    // A deferred task can change tiers after the previous submission. The
    // first draw on the new tier then belongs to the following interval.
    if (active && awaitingDraw) changePhase = 'firstDraw'
    else changePhase = changeMs = from = to = null
    awaitingDraw = false
    playing = active
    loopMs = renderMs = shaderMs = readyMs = null
  }
  function reset() {
    sample(false)
    freezes.length = shaderCalls = shaderMaxMs = readyCalls = readyMaxMs = changes = changeMaxMs = 0
  }
  function submitted(ms, render) {
    if (!playing) return
    awaitingDraw = false
    loopMs = duration(ms)
    renderMs = valid(render) && render <= ms ? duration(render) : null
  }
  function shader(ms) {
    if (!playing || !valid(ms)) return
    shaderCalls = increment(shaderCalls)
    shaderMs = Math.max(shaderMs ?? 0, duration(ms))
    shaderMaxMs = Math.max(shaderMaxMs, shaderMs)
  }
  function shaderReady(ms) {
    if (!playing || !valid(ms)) return
    // Completion can be several frames after submission. Never add this
    // wall time to the loop cost or impute it to a blocking GPU operation.
    readyCalls = increment(readyCalls)
    readyMs = Math.max(readyMs ?? 0, duration(ms))
    readyMaxMs = Math.max(readyMaxMs, readyMs)
  }
  function transition(before, after, ms) {
    if (!playing || !valid(ms) || before === after || !levels.includes(before) || !levels.includes(after)) return
    changes = increment(changes)
    const time = duration(ms)
    if (changePhase === 'switch' && time < changeMs) return
    from = before
    to = after
    changePhase = 'switch'
    awaitingDraw = true
    changeMs = time
    changeMaxMs = Math.max(changeMaxMs, time)
  }
  function snapshot() {
    if (!shaderCalls && !readyCalls && !changes && !freezes.length) return
    return { shaderCalls, shaderMaxMs, readyCalls, readyMaxMs, changes, changeMaxMs,
      freezes: freezes.map(entry => entry.phases ? { ...entry, phases: { ...entry.phases } } : { ...entry }) }
  }
  reset()
  return { sample, reset, submitted, shader, shaderReady, transition, snapshot }
}

// A task following the next animation frame estimates when the browser
// could have painted. The GPU and server can still be working at that point.
function afterMenuRender(callback) {
  requestAnimationFrame(() => setTimeout(() => callback(document.hidden ? undefined : performance.now()), 0))
}

function menuTiming(afterRender) {
  const increment = n => Math.min(n + 1, 126144000)
  const milliseconds = value => Math.min(60000, Math.round(value))
  let previous, pending, stalls, longestFrameMs, responses, slowResponses, longestResponseMs
  function reset() {
    previous = pending = undefined
    stalls = longestFrameMs = responses = slowResponses = longestResponseMs = 0
  }
  function sample(now) {
    if (!Number.isFinite(now)) {
      previous = pending = undefined
      return
    }
    const gap = now - previous
    previous = now
    if (gap >= 250) stalls = increment(stalls)
    if (gap > longestFrameMs) longestFrameMs = milliseconds(gap)
  }
  // Keep the earliest click per render opportunity. A single token prevents
  // an old callback from crossing a visibility, gameplay or session boundary.
  function click(start) {
    if (pending || !Number.isFinite(start) || start < 0) return
    const token = pending = {}
    afterRender(now => {
      if (token !== pending) return
      pending = undefined
      const delay = now - start
      if (!Number.isFinite(delay) || delay < 0) return
      responses = increment(responses)
      if (delay >= 250) slowResponses = increment(slowResponses)
      longestResponseMs = Math.max(longestResponseMs, milliseconds(delay))
    })
  }
  function snapshot() {
    if (!longestFrameMs && !responses) return
    return { stalls, longestFrameMs, responses, slowResponses, longestResponseMs }
  }
  reset()
  return { sample, click, reset, snapshot }
}

// Each valid frame interval owns the submission that follows its sample.
// Advance on the next sample so a boundary frame keeps its rendering cost.
// The initial timestamp after a pause establishes the new clock only.
function frameHistory() {
  const rows = Array.from({ length: 60 }, () => ({}))
  let head = -1, size = 0, current
  function clear(row) {
    row.ms = row.frames = row.worst = row.stalls = row.submissions = 0
    row.loop = row.draws = row.triangles = row.width = row.height = 0
    row.effects = 'full'
  }
  function pause() {
    current = undefined
  }
  function reset() {
    head = -1
    size = 0
    pause()
    for (const row of rows) clear(row)
  }
  function advance(elapsed) {
    // Allow for floating point error on a 15, 30 or 60 Hz boundary.
    if (!size || rows[head].ms >= 1000 - 1e-6 || rows[head].frames >= 1000) {
      head = (head + 1) % rows.length
      size = Math.min(rows.length, size + 1)
      clear(rows[head])
    }
    current = rows[head]
    current.ms += elapsed
    current.frames++
    current.worst = Math.max(current.worst, elapsed)
    if (elapsed >= 250) current.stalls++
  }
  function addWork(ms, info, width = 0, height = 0, effects = 'full') {
    if (!current) return
    current.submissions++
    current.loop += ms
    current.draws += info.calls
    current.triangles += info.triangles
    current.width = width
    current.height = height
    current.effects = effects === 'minimal' || effects === 'light' ? effects : 'full'
  }
  function bounded(n, max, min = 0) {
    return Math.max(min, Math.min(max, Math.round(n) || 0))
  }
  function history() {
    const snapshot = []
    for (let i = size - 1; i >= 0; i--) {
      const row = rows[(head - i + rows.length) % rows.length]
      const n = row.submissions || 1
      snapshot.push({
        ms: bounded(row.ms, 60000, 1),
        frames: row.frames,
        worst: bounded(row.worst, 60000, 1),
        stalls: row.stalls,
        loop: bounded(row.loop * 10 / n, 600000) / 10,
        draws: bounded(row.draws / n, 1000000),
        triangles: bounded(row.triangles / n, 1000000000),
        width: bounded(row.width, 32768),
        height: bounded(row.height, 32768),
        effects: row.effects,
      })
    }
    return snapshot
  }
  reset()
  return { reset, advance, pause, addWork, history }
}

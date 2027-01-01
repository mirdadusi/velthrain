// Only the disposable local host constructs this collector. It never receives
// a world, player or action. Read the monotonic clock once per phase, outside
// actor loops. Multi-step catch-up and successive rooms share one accumulator.
const round = ms => Math.round(ms * 10) / 10
export function simulationTrace(clock = () => performance.now()) {
  const elapsed = Object.seal({
    inputsMs: 0, worldMs: 0, playersMs: 0, dropsMs: 0, enemiesMs: 0,
    projectilesMs: 0, encountersMs: 0, eventsMs: 0,
  })
  const names = Object.keys(elapsed)
  let previous, slowest, peakMs = 0, steps = 0
  function snapshot(ms) {
    if (!steps) return
    const result = { steps }
    let measured = 0
    for (const key of names) {
      measured += elapsed[key]
      result[key] = round(elapsed[key])
    }
    result.otherMs = round(Math.max(0, ms - measured))
    return result
  }
  return {
    reset() {
      slowest = undefined
      peakMs = 0
    },
    beginTick() {
      steps = 0
      for (const key of names) elapsed[key] = 0
    },
    beginRoom(start) { previous = start },
    phase(key) {
      const end = clock()
      elapsed[key] += end - previous
      previous = end
      if (key === 'eventsMs') steps++
    },
    record(ms, now) {
      if (steps && (!slowest || ms > peakMs)) {
        peakMs = ms
        slowest = { at: now(), simulationMs: round(ms), phases: snapshot(ms) }
      }
    },
    snapshot,
    get slowest() { return slowest },
  }
}

// Replay only. Node reports GC intervals asynchronously after the synchronous
// trial. Report overlap, never assign all elapsed time to the collector.
export function stallSummary(cycles, collections, threadCpu = false) {
  let count = 0, withGC = 0, longest, peak = 50
  for (const { begin, end, cpu, cycle, sim, simCpu, switches } of cycles) {
    const elapsed = end - begin
    if (elapsed <= 50) continue
    count++
    const overlaps = collections.filter(e => e.startTime < end && e.startTime + e.duration > begin).length
    if (overlaps) withGC++
    if (elapsed > peak) {
      peak = elapsed
      longest = { elapsedMs: round(elapsed), cpuMs: round(cpu), collections: overlaps }
      if (sim != null) {
        Object.assign(longest, {
          cycle, simulationMs: round(sim - begin), simulationCpuMs: round(simCpu),
          projectionMs: round(end - sim), projectionCpuMs: round(cpu - simCpu),
          processInvoluntarySwitches: switches,
        })
        if (threadCpu) longest.outsideThreadMs = round(Math.max(0, elapsed - cpu))
      }
    }
  }
  return { count, withGC, longest }
}

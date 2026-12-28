// Private, local load-test evidence. Neither the host's public dashboard nor
// gameplay packets include the probe or its output.
import { closeSync, openSync, statfsSync, writeSync } from 'node:fs'
import { dirname } from 'node:path'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { delivered, deliveryMeter, restoredRun, workloadIssues } from './realm-endurance.mjs'

const MiB = 1048576
export const journalLimit = 32 * MiB
const required = (ok, message) => { if (!ok) throw Error(message) }
const nonnegative = n => Number.isFinite(n) && n >= 0
const resource = a => Array.isArray(a) && a.length === 3 && a.every(nonnegative)
const round = ms => Math.round(ms * 10) / 10
const peaks = ['tickMs', 'lateMs', 'hostLoopMs', 'generatorLoopMs', 'progressMs', 'barrierMs', 'backgroundMs',
  'publicationMs', 'deliveryMs']
const fields = [...peaks, 'publicationAtMs', 'deliveryAtMs']
const phases = ['captureMs', 'writeMs', 'flushMs', 'publishMs']

// Compare the simulated steps with elapsed time on the same clock as the
// scheduler. The generator independently checks for wall-clock divergence.
export const observedClock = () => Math.floor(performance.timeOrigin + performance.now())

// Wrap only the disposable host. Rolling dashboard peaks can belong to
// an earlier pulse, so keep the winning trace of this exact window.
export function observedMetrics(ops, now = () => performance.now()) {
  let origin, publicationMs = 0, publicationAtMs = 0, longest = 0, progressPhases
  return {
    ...ops,
    publication(ms) {
      if (origin !== undefined && ms > publicationMs) {
        publicationMs = ms
        publicationAtMs = now() - origin
      }
    },
    save(code, kind, ms, ok, trace) {
      ops.save(code, kind, ms, ok, trace)
      if (kind !== 'progress' || ms < longest) return
      longest = ms
      progressPhases = undefined
      if (ok && trace?.flushed !== undefined) {
        const { start, captured, spareStarted = captured, written, flushed } = trace
        progressPhases = {
          captureMs: round(captured - start),
          ...(trace.spareStarted !== undefined && { spareWaitMs: round(spareStarted - captured) }),
          writeMs: round(written - spareStarted),
          flushMs: round(flushed - written), publishMs: round(start + ms - flushed),
        }
      }
    },
    sample(...args) {
      origin ??= now()
      const sample = ops.sample(...args)
      sample.timings = {
        tickMs: sample.tick.max, lateMs: sample.lateMs,
        publicationMs: round(publicationMs), publicationAtMs: round(publicationAtMs),
        progressMs: sample.progress.max, barrierMs: sample.barrier.max, backgroundMs: sample.background.max,
      }
      if (progressPhases) sample.timings.progressPhases = progressPhases
      publicationMs = publicationAtMs = longest = 0
      progressPhases = undefined
      return sample
    },
  }
}

function checkTimings(t, saveMs) {
  const detailed = t?.progressPhases !== undefined
  required(t && fields.every(k => nonnegative(t[k])) && Object.keys(t).length === fields.length + Number(detailed) &&
    Math.max(t.progressMs, t.backgroundMs, t.barrierMs) === saveMs, 'Invalid heartbeat timings')
  if (!detailed) return
  const p = t.progressPhases
  // The components and their total are independently rounded to tenths.
  const names = p?.spareWaitMs === undefined ? phases : [...phases, 'spareWaitMs']
  required(p && Object.keys(p).length === names.length && names.every(k => nonnegative(p[k])) &&
    Math.abs(names.reduce((sum, k) => sum + p[k], 0) - t.progressMs) <= (names.length + 1) * .05 + .001,
    'Invalid progress timings')
}

export function freeSpace(path) {
  const fs = statfsSync(path)
  return Math.floor(fs.bsize * fs.bavail / MiB)
}

export function createJournal(file, limit = journalLimit) {
  const fd = openSync(file, 'wx', 0o600)
  let written = 0
  return {
    write(row) {
      const data = Buffer.from(JSON.stringify(row) + '\n')
      required(written + data.length <= limit, 'Observation journal byte limit exceeded')
      required(writeSync(fd, data) === data.length, 'Incomplete journal write')
      written += data.length
    },
    close() { closeSync(fd) },
  }
}

export function checkPulse(p, previous, host) {
  required(Number.isSafeInteger(p.ms) && p.ms > previous && p.ms - previous < 6000, 'Missing server heartbeat')
  required(p.host === host && Number.isSafeInteger(host) && host > 0, 'Server changed during observation')
  required(p.online === 200 && ![p.disconnects, p.reconnects, p.failures, p.skipped].some(n => n !== 0),
    'Connection, delivery or save failure')
  required(resource(p.server) && resource(p.client) && [p.queue, p.saveMs, p.steps, p.writes].every(nonnegative),
    'Missing resource measurement')
  required(nonnegative(p.freeMiB) && p.freeMiB >= 2144, 'Insufficient disk reserve')
  required(Array.isArray(p.warnings) && Array.isArray(p.critical) && !p.critical.length, 'Missing or critical health')
  if (p.timings !== undefined) checkTimings(p.timings, p.saveMs)
}

const duration = seconds => Number.isInteger(seconds) && seconds >= 60 && seconds % 60 === 0 &&
  (seconds <= 7200 || seconds === 86400)

export function requireDuration(seconds, intervals, requested) {
  required(seconds === requested && duration(seconds) && intervals === Math.ceil(seconds / 600), 'Incomplete observation duration')
}

function checkInterval(row, start, duration) {
  const length = Math.min(duration - start, 600)
  required(length > 0 && row.start === start && row.seconds === length, 'Non-contiguous interval')
  required(nonnegative(row.worldSeconds) && Math.abs(row.worldSeconds - length) <= .01 * length, 'Clock outside 99–101%')
  required(delivered(row.delivery, 200, length), 'Missed per-receiver delivery')
  return start + length
}

export function processSample(cpu, memory = process.memoryUsage()) {
  return [memory.rss / MiB, memory.heapUsed / MiB, cpu].map(v => Math.round(v * 10) / 10)
}

// Preserve the previous arrival when changing meters. This catches a stall
// that starts just before a boundary and finishes just after it.
export function observe(file, runId, seconds, host, initialWorld) {
  const journal = createJournal(file)
  let meter = deliveryMeter(200), start = 0, world = initialWorld, previous = 0, lastCpu = process.cpuUsage()
  let checked = 0, deliveryMs = 0, deliveryAtMs = 0
  const emit = row => journal.write({ runId, ...row })
  try { emit({ type: 'start', host, seconds, timingVersion: 1 }) }
  catch (error) { journal.close(); throw error }
  const lag = monitorEventLoopDelay({ resolution: 20 })
  lag.enable()
  function advance(ms, now, activity) {
    const end = Math.min(seconds, start + 600)
    while ((checked + 1) * 10000 <= Math.min(seconds * 1000, ms)) {
      const w = activity[checked++]
      if (!w || !(Math.min(w.moved, w.cast, w.positioned) >= 190)) {
        emit({ type: 'failure', reason: 'activity', second: checked * 10, counts: w })
        throw Error('Missed activity at second ' + checked * 10)
      }
    }
    if (start >= seconds || ms < end * 1000) return
    const row = { type: 'interval', start, seconds: end - start, worldSeconds: now - world,
      delivery: meter.finish((end - start) * 1000) }
    emit(row)
    start = checkInterval(row, start, seconds)
    world = now
    meter = start < seconds ? deliveryMeter(200) : null
  }
  return {
    advance,
    receive(index, ms, last) {
      if (ms >= seconds * 1000) return
      meter.receive(index, ms - start * 1000, last - start * 1000)
      if (ms - last > deliveryMs) {
        deliveryMs = ms - last
        deliveryAtMs = ms
      }
    },
    pulse(p) {
      const spent = process.cpuUsage(lastCpu)
      lastCpu = process.cpuUsage()
      p.client = processSample((spent.user + spent.system) / (10 * Math.max(1, p.ms - previous)))
      p.freeMiB = Math.min(p.freeMiB ?? 0, freeSpace(dirname(file)))
      p.timings = { ...p.timings, generatorLoopMs: round(lag.max / 1e6),
        deliveryMs: round(deliveryMs), deliveryAtMs: round(deliveryAtMs) }
      lag.reset()
      deliveryMs = deliveryAtMs = 0
      emit({ type: 'pulse', ...p })
      checkPulse(p, previous, host)
      previous = p.ms
    },
    close() {
      lag.disable()
      journal.close()
    },
  }
}

// Inspection and certification share the same record checks. Only the
// certification path can reconcile the complete workload and restored world.
function scan(records) {
  const [header] = records
  required(header?.type === 'start' && duration(header.seconds) && Number.isSafeInteger(header.host) && header.host > 0 &&
    typeof header.runId === 'string' && header.runId.length, 'Invalid observation header')
  const requested = header.seconds
  required(header.timingVersion === undefined || header.timingVersion === 1, 'Unknown timing version')
  const timed = header.timingVersion === 1
  const timingPeaks = Object.fromEntries(peaks.map(key => [key, 0])), slowWindows = []
  let previous = 0, intervals = 0, start = 0, samples = 0, saves = 0, freeMiB = Infinity, steps = 0, worldBytes = 0
  let worldSeconds = 0, worstP95Ms = 0, worstP99Ms = 0, worstGapMs = 0, maxSaveMs = 0
  const hours = [], warnings = new Set(), frames = new Float64Array(200)
  for (const entry of records.slice(1)) {
    required(entry.runId === header.runId, 'Mixed runs')
    if (entry.type === 'pulse') {
      checkPulse(entry, previous, header.host)
      required(timed === (entry.timings !== undefined), 'Inconsistent heartbeat timings')
      if (timed) {
        const t = entry.timings
        for (const k of peaks) timingPeaks[k] = Math.max(timingPeaks[k], t[k])
        if (t.deliveryMs >= 250) {
          slowWindows.push({ hostAtMs: entry.ms, ...t })
          slowWindows.sort((a, b) => b.deliveryMs - a.deliveryMs)
          if (slowWindows.length > 3) slowWindows.pop()
        }
      }
      previous = entry.ms
      samples++
      saves += entry.writes
      maxSaveMs = Math.max(maxSaveMs, entry.saveMs)
      steps = entry.steps
      freeMiB = Math.min(freeMiB, entry.freeMiB)
      if (entry.worldBytes !== undefined) {
        required(nonnegative(entry.worldBytes), 'Invalid world size')
        worldBytes = Math.max(worldBytes, entry.worldBytes)
      }
      for (const warning of entry.warnings) warnings.add(warning)
      const hour = Math.min(Math.ceil(requested / 3600), Math.ceil(previous / 3600000)) - 1
      const minima = hours[hour] ??= [Infinity, Infinity, Infinity, Infinity]
      const usage = [entry.server[0], entry.server[1], entry.client[0], entry.client[1]]
      for (let i = 0; i < minima.length; i++) minima[i] = Math.min(minima[i], usage[i])
    } else if (entry.type === 'failure' && entry.reason === 'activity' && Number.isSafeInteger(entry.second)) {
      throw Error('Missed activity at second ' + entry.second)
    } else {
      required(entry.type === 'interval', 'Unknown journal record')
      start = checkInterval(entry, start, requested)
      worldSeconds += entry.worldSeconds
      worstP95Ms = Math.max(worstP95Ms, entry.delivery.worstClientP95Ms)
      worstP99Ms = Math.max(worstP99Ms, entry.delivery.worstClientP99Ms)
      worstGapMs = Math.max(worstGapMs, entry.delivery.worstGapMs)
      for (const r of entry.delivery.receivers) frames[r.index] += r.frames
      intervals++
    }
  }
  const summary = { intervals, samples, freeMiB: samples ? freeMiB : null, worldBytes,
    warnings: [...warnings], hourlyMinima: hours, ...(timed && { timingPeaks, slowWindows }) }
  const progress = { lastHeartbeatMs: previous, steps, saves, maxSaveMs, completedSeconds: start,
    ...(intervals && { clockPercent: 100 * worldSeconds / start, worstP95Ms, worstP99Ms, worstGapMs }) }
  return { summary, progress, frames }
}

export function inspectObservation(records) {
  const { summary, progress } = scan(records)
  return { status: 'unqualified', targetSeconds: records[0].seconds, ...progress, ...summary }
}

export function readObservation(records, row, restart, requested) {
  const [header] = records
  required(header?.type === 'start' && header.seconds === requested && row?.seconds === requested &&
    header.runId === row.runId && row.mode === 'mixed' && row.route === 'vigil' &&
    row.transport === 'direct WS' && row.count === 200 && restart?.capacity === 200, 'Wrong observation or fixture')
  const issues = workloadIssues(row, false, true)
  required(!issues.length && row.pass === true, 'Failed workload ' + issues.join(', '))
  required(restoredRun(row, restart), 'Final progress did not match')
  const { summary, progress, frames } = scan(records)
  const { timingPeaks } = summary
  requireDuration(row.seconds, summary.intervals, requested)
  const health = row.serverHealth
  if (timingPeaks) required(timingPeaks.hostLoopMs === health.loopPeakMs && timingPeaks.lateMs === health.worstLateMs &&
    timingPeaks.progressMs === health.longestProgressMs && timingPeaks.backgroundMs === health.longestBackgroundMs &&
    timingPeaks.barrierMs === health.longestBarrierMs, 'Inconsistent server timing peaks')
  required(progress.steps === health.steps && progress.saves === health.saves && summary.samples === health.windows &&
    progress.lastHeartbeatMs === health.elapsedMs && progress.completedSeconds === requested, 'Incomplete server record')
  required(frames.every((n, i) => n === row.delivery.receivers[i].frames), 'Incomplete receiver record')
  return { seconds: requested, ...summary }
}

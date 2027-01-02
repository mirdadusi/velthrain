// Shared by the preview, the write-only HTTP endpoint and the private review tool.
// Reject extra keys at every level. Never spread a settings object or game state
// into the wire format, even when the recipient is the first-party game server.
export const diagnosticIssues = ['performance', 'graphics', 'controls', 'network', 'loading', 'other']
const oneOf = (...choices) => value => choices.includes(value)
const int = (min, max) => value => Number.isSafeInteger(value) && value >= min && value <= max
const text = pattern => value => typeof value === 'string' && pattern.test(value)
function exact(schema, optional = {}) {
  const keys = Object.keys(schema)
  const allowed = Object.keys(optional)
  return value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length + allowed.filter(key => Object.hasOwn(value, key)).length &&
    allowed.every(key => !Object.hasOwn(value, key) || optional[key](value[key])) &&
    keys.every(key => Object.hasOwn(value, key) && schema[key](value[key]))
}

const size = int(0, 32768)
const duration = int(0, 86400000)
const effects = oneOf('full', 'light', 'minimal')
const detail = oneOf('auto', 'light', 'full')
const quality = oneOf(0.6, 0.75, 1, 1.25, 2)
const graphics = exact({
  preset: quality, quality,
  resolution: oneOf(75, 100, 125), adaptive: oneOf(true, false),
  priority: oneOf('auto', 'sharp', 'speed'), shadow: oneOf(-1, 0, 1024, 1536, 2048),
  weather: oneOf('auto', 'minimal', 'light', 'full'), effects,
  scenery: detail, characters: detail, width: size, height: size,
})
const sessionFields = {
  seconds: int(0, 31536000), p95: int(0, 1023), p99: int(0, 1023),
  stalls: int(0, 126144000), longest: int(0, 86400000),
}
const menuFields = exact({
  stalls: int(0, 126144000), longestFrameMs: int(0, 60000),
  responses: int(0, 126144000), slowResponses: int(0, 126144000), longestResponseMs: int(0, 60000),
})
const count = int(0, 126144000)
const ms = int(0, 60000)
const nullable = validate => value => value === null || validate(value)
const observedMs = nullable(ms)
const resource = int(0, 1000000)
const delta = int(-1000000, 1000000)
const phases = exact({
  worldMs: ms, actorsMs: ms, effectsMs: ms, transformsMs: ms, drawMs: ms, shadowMs: ms,
  draws: resource, triangles: int(0, 1000000000), textures: resource, geometries: resource, programs: resource,
}, { textureDelta: delta, geometryDelta: delta, programDelta: delta })
function consistentPhases(p, renderMs) {
  if (!p) return true
  if (renderMs === null || p.shadowMs > p.drawMs) return false
  // Five phases and the outer duration are rounded independently.
  if (renderMs < 60000 && p.worldMs + p.actorsMs + p.effectsMs + p.transformsMs + p.drawMs > renderMs + 3) return false
  if (p.textureDelta === undefined) return p.geometryDelta === undefined && p.programDelta === undefined
  return resource(p.textures - p.textureDelta) && resource(p.geometries - p.geometryDelta) &&
    resource(p.programs - p.programDelta)
}
const freeze = exact({
  ms: int(250, 60000), loopMs: observedMs, renderMs: observedMs, shaderMs: observedMs, readyMs: observedMs,
  from: nullable(quality), to: nullable(quality), changeMs: observedMs, changePhase: oneOf(null, 'switch', 'firstDraw'),
}, { phases })
const graphicsTiming = exact({
  shaderCalls: count, shaderMaxMs: ms, readyCalls: count, readyMaxMs: ms, changes: count, changeMaxMs: ms,
  freezes: rows => Array.isArray(rows) && rows.length <= 8 && rows.every(freeze),
})
const measured = (value, n, max) => value === null || (n > 0 && value <= max)
function rendering(r) {
  if (!graphicsTiming(r) || (!r.shaderCalls && r.shaderMaxMs) ||
      (!r.readyCalls && r.readyMaxMs) || (!r.changes && r.changeMaxMs)) return false
  return r.freezes.every(f =>
    consistentPhases(f.phases, f.renderMs) &&
    (f.renderMs === null || (f.loopMs !== null && f.renderMs <= f.loopMs)) &&
    measured(f.shaderMs, r.shaderCalls, r.shaderMaxMs) && measured(f.readyMs, r.readyCalls, r.readyMaxMs) &&
    measured(f.changeMs, r.changes, r.changeMaxMs) &&
    (f.changeMs === null ? f.from === null && f.to === null && f.changePhase === null :
      f.from !== null && f.to !== null && f.from !== f.to && f.changePhase !== null))
}
// Older clients may omit either group. Unknown keys still invalidate a report.
const session = exact(sessionFields, {
  menu: m => menuFields(m) && m.slowResponses <= m.responses && (m.responses > 0 || !m.longestResponseMs) &&
    (!m.stalls || m.longestFrameMs >= 250) && (!m.slowResponses || m.longestResponseMs >= 250),
  rendering,
})
const interval = exact({
  ms: int(1, 60000), frames: int(1, 1000), worst: int(1, 60000), stalls: int(0, 1000),
  loop: value => typeof value === 'number' && value >= 0 && value <= 60000 && Number.isInteger(value * 10),
  draws: int(0, 1000000), triangles: int(0, 1000000000), width: size, height: size, effects,
})
const flag = oneOf(true, false)
const pairedInterval = exact({
  gapMs: int(250, 86400000), spacingMs: ms, simulationMs: ms, publicationMs: ms, preparationMs: ms,
  queuedKiB: ms, skipped: flag, decodeMs: ms, framesKeptUp: flag, held: flag, burst: flag,
}, { renderMaxMs: ms, eventAgeMs: ms })
const delivery = exact({
  samples: int(1, 126144000), gaps: count, hostGaps: count, burstGaps: count, heldGaps: count,
  maxDecodeMs: ms, peak: nullable(pairedInterval),
}, { renderGaps: count })
function consistentDelivery(d, timing) {
  if (d.gaps > Math.min(timing.gaps, d.samples) || !!d.gaps !== !!d.peak) return false
  if (d.burstGaps * 2 + d.gaps > d.samples) return false
  if (d.peak && (d.peak.gapMs > timing.longestGapMs || d.peak.decodeMs > d.maxDecodeMs)) return false
  // Subsets may overlap. The peak itself must contribute to every
  // applicable subset, and cannot be counted in an inapplicable one.
  const subset = (n, includesPeak) => n >= Number(!!includesPeak) && n <= d.gaps - Number(!!d.peak && !includesPeak)
  if (d.renderGaps === undefined ? d.peak?.renderMaxMs !== undefined :
    !d.peak || !subset(d.renderGaps, d.peak.renderMaxMs >= 250)) return false
  return subset(d.hostGaps, d.peak?.spacingMs >= 250) && subset(d.burstGaps, d.peak?.burst) &&
    subset(d.heldGaps, d.peak?.held)
}
const timing = exact({ startupMs: duration, rendererMs: duration, longestGapMs: duration, gaps: count }, {
  gapDetail: exact({ over300: count, framesKeptUp: count, smallStep: count }),
  delivery,
})
const schema = exact({
  version: oneOf(1), issue: oneOf(...diagnosticIssues),
  game: text(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/),
  shell: text(/^(Web|(Android|iOS) \d{1,4}\.\d{1,4}(\.\d{1,4})?)$/),
  revision: text(/^(dev|[\w-]{8})$/), mode: oneOf('menu', 'solo', 'online'),
  timing, graphics, session: data => data === null || (session(data) && data.p95 <= data.p99),
  timeline: data => Array.isArray(data) && data.length <= 60 &&
    data.every(row => interval(row) && row.worst <= row.ms && row.stalls <= row.frames),
})

export function validReport(data) {
  if (!schema(data)) return false
  const records = data.session?.rendering?.freezes
  if (records && (records.length !== Math.min(8, data.session.stalls) ||
      records.some(record => record.ms > data.session.longest))) return false
  const { gaps, gapDetail } = data.timing
  if (data.timing.delivery && (data.mode !== 'online' || !consistentDelivery(data.timing.delivery, data.timing))) return false
  if (gapDetail && (data.mode !== 'online' || !gaps || Object.values(gapDetail).some(n => n > gaps))) return false
  return data.mode === 'menu'
    ? data.session === null && data.timeline.length === 0
    : data.session !== null
}

// The allowlist only admits ASCII. Preserve the exact preview bytes even
// when eight detailed freezes and a full minute need less indentation.
export function reportText(data) {
  const text = JSON.stringify(data, null, 2)
  return text.length <= 24 * 1024 ? text : JSON.stringify(data, null, 1)
}

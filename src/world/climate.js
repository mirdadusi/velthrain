import { marchAt } from './marches.js'
import { districts, districtAtX } from './boroughs.js'
import { othrysZone, starfallAt } from '../expeditions/othrys/othrys-plan.js'
import { mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { mirethAir } from '../expeditions/mireth/mireth-air.js'
import { avaraZone, windAt } from '../expeditions/avara/avara-plan.js'
import { lethraZone, eclipseAt } from '../expeditions/lethra/lethra-plan.js'
import { dhoramZone, flashTimes, STORM_SECONDS } from '../expeditions/dhoram/dhoram-plan.js'
import { selkaZone, SURGE_SECONDS, waterPhase } from '../expeditions/selka/selka-plan.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { inOrsava } from '../expeditions/orsava/orsava-plan.js'
import { solarHour, worldDay } from '../core/almanac.js'

// One row per front, with an optional alternate sky for even realm days.
// Each realm hour lasts 30 seconds. Keep the 21:00 blood moon on its own clock.
const fronts = [
  [0, 'fog'],
  [3, 'snow'],
  [6, 'clear', 'rain'],
  [9, 'rain', 'storm'],
  [12, 'storm', 'clear'],
  [15, 'clear', 'rain'],
  [21, 'blood'],
]
const FADE = 20
const ease = t => t * t * (3 - 2 * t)

function localFront(index, even, dry, river, bridge) {
  const [, base, alternate] = fronts[index]
  const sky = even && alternate ? alternate : base
  if (sky === 'blood') return sky
  if (dry) return 'clear'
  if (river && sky === 'snow') return 'rain'
  if (bridge && (sky === 'storm' || sky === 'snow')) return 'fog'
  return sky
}
export const skyNames = {
  clear: 'Fair skies',
  rain: 'Rain',
  storm: 'Thunderstorm',
  fog: 'Fog',
  blood: 'Blood moon',
  snow: 'Snowfall',
}
export const bloodMoon = (w) => solarHour(w) >= 21

// Labels choose one front. The landscape, precipitation and audio can
// contain two at once. Keep ordinary samples and regional forecasts cheap.
export function weatherAmount(air, kind) {
  if (air?.mix) return air.mix[kind] ?? 0
  return air?.kind === kind ? air.intensity ?? 0 : 0
}

// Walk either road into the snowy quadrant. A position-based fade gives
// travellers, cameras and reconnects the same result without frame history.
function snowLine(p) {
  if (!p) return 0
  if (northZone(p.x) === 0) return 1
  const u = Math.min(1, Math.max(0, .5 + Math.min(6 - p.x, -98 - p.z) / 16))
  return u * u * (3 - 2 * u)
}

// Interpolate the four neighbouring skies over the final 80 metres of
// each province. Renormalise at a headland with one or more missing cells.
// Sampling the ward, rather than a second road position, ends the lookup.
function borderWeather(w, room, dx, dz) {
  const east = ease(Math.max(0,(Math.abs(dx)-room.halfWidth+80)/160))
  const south = ease(Math.max(0,(Math.abs(dz)-room.halfDepth+80)/160))
  let total = 0, dominant = 0, primary
  const mix = {}, sky = { intensity:0, flash:0, eclipse:0, spores:0 }
  for (let i=0;i<4;i++) {
    const share = (i&1 ? east : 1-east)*(i&2 ? south : 1-south)
    if (!share) continue
    const here = marchAt(room.cx+(i&1 ? Math.sign(dx)*room.halfWidth*2 : 0),room.cz+(i&2 ? Math.sign(dz)*room.halfDepth*2 : 0))
    if (!here || here.island) continue
    const air = climate(w,districts[here.index*4])
    if (share > dominant) { dominant = share; primary = air }
    for (const key in sky) sky[key] += (air[key] ?? 0)*share
    for (const k in skyNames) mix[k] = (mix[k] ?? 0) + weatherAmount(air,k)*share
    total += share
  }
  if (dominant === total) return primary
  for (const key in sky) sky[key] /= total
  for (const k in mix) mix[k] /= total
  return { ...primary, ...sky, mix }
}

export function climate(w, p) {
  // A market uses its home town's sky. Rendering owns the indoor override.
  const road = p && marchAt(p.x, p.z)
  if (road && !road.island) {
    const dx = p.x - road.cx, dz = p.z - road.cz
    if (Math.abs(dx) > road.halfWidth-80 || Math.abs(dz) > road.halfDepth-80) return borderWeather(w,road,dx,dz)
  }
  const ward = road ? districts[road.index * 4] : p && districtAtX(p.x)
  if (ward && !ward.crypt) p = ward
  const h = solarHour(w)
  const k = fronts.findLastIndex(([hour]) => h >= hour)
  const from = fronts[k][0]
  const until = fronts[k + 1]?.[0] ?? 24
  const even = worldDay(w) % 2 === 0
  const dry = p && inOrsava(p.x), river = p && selkaZone(p.x) === 0, bridge = p && dhoramZone(p.x) === 0
  let kind = localFront(k, even, dry, river, bridge)
  if (p && othrysZone(p.x) === 0) {
    const { t } = starfallAt(w.time)
    const glow = Math.max(0, Math.min(1, (t - 132) / 12, (180 - t) / 5))
    const starGlow = glow * glow * (3 - 2 * glow)
    return { kind: 'clear', intensity: 0, near: 54 - starGlow * 10, far: 204 - starGlow * 32,
      starGlow, until, strike: 0, flash: 0 }
  }
  if (p && mirethZone(p.x) === 0) return { ...mirethAir(w.time,p.x,p.z),until }
  if (p && avaraZone(p.x) === 0 && kind !== 'blood') {
    // The gust raises a fast cloud bank during the white pennant warning.
    // The 120 s period also divides the day, so stars remain on the sky clock.
    const { t } = windAt(w.time)
    const front = Math.max(0, Math.min(1, (t - 69) / 17, (120 - t) / 12))
    return { kind: front ? 'rain' : 'clear', intensity: front * 0.74, until, strike: 0, flash: 0 }
  }
  if (p && lethraZone(p.x) === 0) {
    // The local eclipse dims light but leaves the realm's solar hour alone.
    const { progress } = eclipseAt(w.time)
    const phase = Math.min(1, progress * 8, (1 - progress) * 8)
    return { kind: 'clear', intensity: 0, until, strike: 0, flash: 0, eclipse: phase * phase * (3 - 2 * phase) }
  }
  if (bridge) {
    // Bridge lamps and lightning strikes use the same timeline as damage.
    // Avoid a false flash from the generic 13-second weather cycle.
    const t = w.time % STORM_SECONDS
    const first = flashTimes[0], last = flashTimes.at(-1)
    if (t >= first - 8 && t < last + 6) {
      const strike = t - (flashTimes.findLast((s) => t >= s) ?? last - STORM_SECONDS)
      const intensity = Math.min(1, (t - first + 8) / 5, (last + 6 - t) / 4)
      return { kind: 'storm', intensity, until, strike, flash: Math.exp(-strike * 5.2) }
    }
  }
  const age = (h - from) * 30, left = (until - h) * 30
  const edge = Math.min(age, left)
  let intensity = kind === 'clear' ? 0 : 1
  let mix
  if (edge < FADE && intensity) {
    const adjacent = (k + (age < left ? -1 : 1) + fronts.length) % fronts.length
    const other = localFront(adjacent, even, dry, river, bridge)
    if (kind === 'blood' || other === 'blood' || other === 'clear') {
      // Never show ashes outside the moon or carry rain into a clear interval.
      intensity = ease(edge / FADE)
    } else if (kind !== other) {
      // A shared 40-second handover, including rain turning into thunder.
      const share = ease(.5 + .5 * edge / FADE)
      mix = { [kind]: share, [other]: 1 - share }
    }
  }
  if (river && kind !== 'blood' && waterPhase(w.time) !== 'low') {
    // Let Selka's local shower follow the rise and retreat of the water.
    const tide = w.time % SURGE_SECONDS
    const surge = ease(Math.min(1, (tide - 75) / 15, (SURGE_SECONDS - tide) / 15))
    const rain = surge * ease(Math.min(1, h * 30 / FADE, (21 - h) * 30 / FADE))
    mix ??= { [kind]: intensity }
    for (const sky in mix) mix[sky] *= 1 - rain
    mix.rain = (mix.rain ?? 0) + rain
    intensity += (1 - intensity) * rain
    if (rain > .5) kind = 'rain'
  }
  const cold = kind === 'blood' ? 0 : snowLine(p)
  if (cold > 0) {
    // The local snowfall continues through lowland front changes. Only
    // the blood moon displaces it, with a five-second fade at either end.
    const snow = cold * Math.min(1, h * 6, (21 - h) * 6)
    if (cold === 1) mix = undefined
    else {
      mix ??= { [kind]: intensity }
      for (const sky in mix) mix[sky] *= 1 - cold
      mix.snow = (mix.snow ?? 0) + snow
    }
    intensity = intensity * (1 - cold) + snow
    if (cold > .5) kind = 'snow'
  }
  const strike = (w.time + 3) % 13
  const thunder = mix ? mix.storm ?? 0 : kind === 'storm' ? intensity : 0
  return {
    kind,
    intensity,
    mix,
    until,
    strike,
    flash: thunder ? thunder * (Math.exp(-strike * 6) + 0.45 * Math.exp(-Math.abs(strike - 0.34) * 16)) : 0,
  }
}

import { FORMER_LIMIT } from './geography.js'

// Waystone order and the clockwise level bands are part of the travel and
// checkpoint formats. Only the original five grounds use level as slot ID.
const edge = 384
export const huntingGrounds = [
  ['Cindermead', -182, edge, '#f4c679'],
  ['Bracken Run', -edge, 92, '#a7df9d'],
  ['Redwind Steppe', edge, 135, '#ef9476'],
  ['Pale Fells', 174, -edge, '#d8d6ff'],
  ['Crown of Frost', -174, -edge, '#83d7fd'],
].map(([name, x, z, color], i) => ({
  name, x, z, color, icon: 'Skull', minLevel: i * 20 + 1, maxLevel: (i + 1) * 20,
  detail: `Hordes · Lv. ${i * 20 + 1}–${(i + 1) * 20}`,
}))

// Follow the old roads out of the Vale. Each spur ends at the painted
// circle, with four paths extending to the outskirts of the hunting ground.
const approaches = [
  [[-119, 279], [-135, 308], [-162, 322], [-182, 351]],
  [[-246, 92], [-277, 102], [-305, 83], [-337, 92]],
  [[242, 135], [278, 143], [303, 123], [349, 135]],
  [[177, -217], [199, -253], [186, -292], [159, -322], [174, -349]],
  [[-174, -254], [-198, -282], [-157, -321], [-174, -349]],
]
export const huntingTrails = huntingGrounds.flatMap(({ x, z }, i) => [
  [...approaches[i], [x, z]],
  [[x - 30, z], [x + 30, z]],
  [[x, z - 30], [x, z + 30]],
])

// Terrain and place labels keep their open edges. A pack in pursuit can
// still be occupied exactly on the outer tangent of a lane.
export function huntingGroundAt(x, z, radius = 42, inclusive = false) {
  if (Math.abs(Math.max(Math.abs(x), Math.abs(z)) - edge) > radius) return
  const limit = radius * radius
  for (const s of huntingGrounds) {
    const d = (x - s.x) ** 2 + (z - s.z) ** 2
    if (inclusive ? d <= limit : d < limit) return s
  }
}

// Leave irregular stands of trees and stone beyond the old rim. The chart,
// server collision cells and rendered groves use the same contours.
export function meadow(x, z, radius = 0) {
  const edgeDistance = Math.max(Math.abs(x), Math.abs(z)) - FORMER_LIMIT
  if (edgeDistance <= 0) return false
  if (huntingGroundAt(x, z, 35 + radius)) return true
  const waves = Math.sin(x * 0.167 + Math.cos(z * 0.13)) + Math.cos(z * 0.119 - Math.sin(x * 0.21))
  return waves < Math.min(0.45, edgeDistance * 0.2 - 2)
}

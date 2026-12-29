import { marches, marchAt } from './marches.js'
import { practiceSite } from './practice-sites.js'

export const ring = {
  x: 10000,
  z: 0,
  cx: 10000,
  entryZ: 10,
  halfWidth: 24,
  name: 'The Cinder Ring',
  color: '#ffc080',
  radius: 17,
}
export const arenaZone = (x) => Math.abs(x - ring.cx) < ring.halfWidth
// The Cinder Ring occupies its own room. Outdoor circles share the road
// scene. A lookup returns the same object throughout a given duel.
const courts = marches.map(room => {
  const site = practiceSite(room)
  return { ...site, x:room.cx + site.x, z:room.cz + site.z }
})
export function localCourt(p) {
  const room = marchAt(p.x,p.z)
  return room && courts[room.index]
}
export function arenaAt(p) {
  const site = arenaZone(p.x) ? ring : localCourt(p)
  if (site && (p.x-site.x)**2 + (p.z-site.z)**2 <= site.radius**2) return site
}
export const inArena = p => !!arenaAt(p)

import { arenaZone } from '../world/arena.js'
import { areaId } from '../world/places.js'
import { dueling } from './arena.js'
import { isFighter } from './siege.js'

// Keep the novice Sanctuary ward symmetric. A public spectator sees a
// protected flag instead of the other player's kill count.
export const noviceWard = p =>
  p?.level === 1 && !p.kind && (p.kills === 0 || p.novice) && p.x * p.x + p.z * p.z <= 36
export const sheltered = (w, p) => w.publicRealm && noviceWard(p)

export const rivalId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(id)

const available = (w, p) =>
  p?.hp > 0 && !p.gust && !arenaZone(p.x) && !dueling(p) && !isFighter(w, p) && !sheltered(w, p)

// The client uses this for discovery. The host checks real positions,
// sight lines, protection and the spell's own range again on every cast.
export function canTarget(w, p, q, reach = 15) {
  return !w.won && p !== q && available(w, p) && available(w, q) &&
    areaId(p.x, p.z) === areaId(q.x, q.z) &&
    (p.x - q.x) ** 2 + (p.z - q.z) ** 2 <= reach * reach
}

// In a crowd, a mage can see an opponent who cannot see them. Reserve at
// most one extra public row each way, and never carry a target into a save.
const recent = new WeakMap()
export function trackAttack(w, p, q) {
  const until = w.time + 5
  recent.set(p, { other: q.id, until })
  recent.set(q, { other: p.id, until })
}
export function recentRival(w, p) {
  const fight = recent.get(p)
  if (fight && fight.until > w.time && canTarget(w, p, w.players[fight.other], 24))
    return fight.other
}

// A killer standing on the body must not repeatedly rescue their victim.
// Forget the association on revival. Never persist another player's ID.
const downedBy = new WeakMap()
export function openDefeat(w, p, q) {
  p.markUntil = w.time + 120
  q.frozen = 0
  downedBy.set(q, p.id)
}
export const killedBy = (p, q) => downedBy.get(p) === q.id
export function guardRevival(p) {
  if (downedBy.delete(p)) p.safe = 5
}

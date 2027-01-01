import { marches, marchPlan } from '../world/marches.js'
import { hunts, dismissHunt } from './almanac.js'

// Alternate the early and late bands. Clock lookups must not survey a march
// or allocate its scenery. The gate walks and site clearances are tested.
const order = [1, 6, 2, 7, 3, 8, 4, 9, 5]
const locate = (point, i) => point && ({ x: marches[i].cx + point[0], z: marches[i].cz + point[1] })
const sites = [
  null, [81, 254], [0, -62], [0, -57], [-63, -196], [-36, 129],
  [-9, -32], [0, 65], [-54, -27], [90, -257],
].map(locate)
const forks = [
  null, [547, 294], [549, 277], [554, 273], [460, 254], [453, 231],
  [470, 349], [473, 331], [513, 318], [520, 301],
].map(locate)

export function regionalSite(room, w) {
  const fork = w?.regionalFork === room.index
  const site = (fork ? forks : sites)[room.index]
  if (site) return { ...site, place: fork ? marchPlan(room).camps[7].name : marchPlan(room).villages[1].name }
}

export const regionalWindow = 240
const noon = 157.5, epsilon = 1e-7
const slotAt = time => Math.floor((time + epsilon - noon) / regionalWindow)
const landAt = slot => order[slot % order.length]
const levelAt = slot => 10 * landAt(slot) + 1 + (6 + 3 * Math.floor(slot / order.length)) % 10

function entry(w, slot) {
  const index = landAt(slot)
  const start = noon + slot * regionalWindow
  const open = w.time + epsilon >= start
  return {
    slot, index, land: marches[index].land, name: hunts[index % 3].name, level: levelAt(slot),
    open, slain: w.regionalWin === slot,
    day: 1 + Math.floor((12 + slot * 8) / 24), hour: (12 + slot * 8) % 24,
    seconds: Math.ceil(start + (open ? regionalWindow : 0) - w.time - epsilon),
  }
}

export const regionalCurrent = w => entry(w, Math.max(0, slotAt(w.time)))
export function regionalLocal(w, index) {
  const position = order.indexOf(index)
  if (position < 0) return
  const first = Math.max(0, slotAt(w.time))
  const offset = (position + order.length - first % order.length) % order.length
  return entry(w, first + offset)
}
export const regionalReturn = (w, hunt) => entry(w, hunt.slot + order.length)
export function regionalSchedule(w) {
  const first = Math.max(0, slotAt(w.time))
  return order.map((_, i) => entry(w, first + i))
}

function release(w) {
  const boss = w.enemies.find(e => e.regional != null)
  dismissHunt(w, boss)
  w.enemies = w.enemies.filter(e => e !== boss && e.huntOwner !== boss.id)
  delete w.regionalLive
  delete w.regionalFork
}

// Clock jumps (rest and offline catch-up) skip missed windows. Crossing the
// deadline must cancel hostile shots before the next projectile pass.
export function expireRegional(w) {
  if (w.regionalLive != null && slotAt(w.time) !== w.regionalLive) release(w)
}

export function winRegional(w) {
  w.regionalWin = w.regionalLive
  delete w.regionalLive
  delete w.regionalFork
}

export function tickRegional(w, players, previous, spawnFixed) {
  if (w.won || Math.floor((w.time + epsilon) * 4) === Math.floor((previous + epsilon) * 4)) return
  const slot = slotAt(w.time)
  if (slot < 0 || w.regionalWin === slot) return
  const index = landAt(slot), site = (w.regionalFork === index ? forks : sites)[index]
  let nearest = Infinity
  for (const p of players) {
    if (p.hp <= 0 || Math.abs(p.x - site.x) > 48) continue
    nearest = Math.min(nearest, (p.x - site.x) ** 2 + (p.z - site.z) ** 2)
  }
  if (w.regionalLive != null) {
    if (nearest > 48 ** 2) release(w)
    return
  }
  if (nearest <= 5 ** 2 || nearest > 32 ** 2) return
  const boss = spawnFixed(w, 'warden', site.x, site.z, levelAt(slot))
  boss.regional = index
  boss.name = hunts[index % 3].name
  boss.yaw = Math.PI
  w.regionalLive = slot
}

const atFork = e => e.home.x === forks[e.regional]?.x && e.home.z === forks[e.regional]?.z

// Derive the calendar exception only from a validated, still-active 0.43
// boss. A stale UI field alone must never redirect another attempt.
export function restoreRegional(w) {
  delete w.regionalFork
  if (w.regionalLive == null) return
  const boss = w.enemies.find(e => e.regional != null)
  if (atFork(boss)) w.regionalFork = boss.regional
}

export function validRegional(w) {
  const slot = slotAt(w.time)
  if (w.regionalWin != null && (!Number.isSafeInteger(w.regionalWin) ||
      w.regionalWin < 0 || w.regionalWin > slot)) return false
  let found = false
  for (const e of w.enemies) {
    if (e.regional == null) continue
    if (e.regional !== landAt(slot)) return false
    const site = (atFork(e) ? forks : sites)[e.regional]
    if (found || slot < 0 || w.regionalLive !== slot || w.regionalWin === slot ||
        e.level !== levelAt(slot) || e.hp <= 0 ||
        e.name !== hunts[e.regional % 3].name || e.home.x !== site.x || e.home.z !== site.z ||
        Math.hypot(e.x - site.x, e.z - site.z) > 32) return false
    found = true
  }
  return found === (w.regionalLive != null)
}

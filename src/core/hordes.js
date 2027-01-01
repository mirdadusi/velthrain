import { huntingGroundAt, huntingGrounds } from '../world/hunting.js'
import { districtAtX, districts, wardPlan, districtBase, districtSize } from '../world/boroughs.js'
import { breakSeal, tickTombs, tombs } from './tombs.js'
import { marchAt, marches, marchPlan } from '../world/marches.js'
import { roadPatrols } from '../world/road-patrols.js'
import { necropolis } from '../world/necropolis.js'
import { fieldHealth } from './almanac.js'

// Offset the front and rear ranks so a lone caster can pull the vanguard.
// Positions are relative to the outward normal of each lane.
const formation = [
  [-4, 0, 'wraith'],
  [-1, -3, 'knight'],
  [0, 3, 'wraith'],
  [3, -2, 'archer'],
  [4, 2, 'knight'],
]
const scouts = [[0, -1, 'wraith'], [0, 1, 'knight']]
const laneOffset = 24, pursuit = 48
const bearings = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const distance2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2
const byGround = new Map(), homes = new Map()

// The original Vale owns 1–100. Keep the later ranges disjoint even
// when a district or island has unused slots.
const marchBase = 2001, marchSize = 40
const outerBase = 3001, outerSize = 120
const scoutBase = 5001, scoutSize = 24
const slotOf = e => e.hunting ?? e.scout
const catchments = new Map()
const cellWidth = 2 * pursuit
const catchment = (x,z) => Math.floor(x/cellWidth)*256 + Math.floor(z/cellWidth)
function packAt(x, z, first, min, [dx, dz], roaming = false) {
  const pack = { x, z, yaw: Math.atan2(-dx, -dz), wake: roaming ? 36 : 18 }
  pack.slots = (roaming ? scouts : formation).map(([depth, side, kind], i) => {
    const slot = {
      x: x + dx * depth - dz * side, z: z + dz * depth + dx * side,
      id: first + i, level: min + i, kind, pack,
    }
    if (roaming) slot.patrol = { x: slot.x - dx * 14, z: slot.z - dz * 14 }
    homes.set(slot.id, slot)
    return slot
  })
  return pack
}
for (const ground of huntingGrounds) {
  byGround.set(ground, bearings.map(([dx, dz], lane) => {
    const first = ground.minLevel + lane * formation.length
    return packAt(ground.x + dx * laneOffset, ground.z + dz * laneOffset, first, first, [dx, dz])
  }))
}
function packsFor(ground) {
  if (byGround.has(ground)) return byGround.get(ground)
  const plan = ground.march ? marchPlan(ground) : ground.crypt ? necropolis(ground.index) : wardPlan(ground)
  const base = ground.march ? marchBase + marchSize * ground.index : districtBase + districtSize * ground.id
  const packs = plan.camps.map(({ x, z, minLevel }, i) => {
    // Both banks put the aggressive vanguard closest to the main road.
    const side = ground.march ? (z < 0 ? 0 : 2) : ground.crypt ? 0 : i === 0 ? 3 : 1
    return packAt(ground.cx + x, z + (ground.cz ?? 0), base + i * formation.length, minLevel ?? ground.minLevel, bearings[side])
  })
  if (ground.crypt) packs[3].tomb = tombs[ground.index]
  if (ground.march) {
    for (const [i,camp] of plan.hunts.entries()) {
      const first=outerBase+outerSize*ground.index+i*formation.length
      packs.push(packAt(ground.cx+camp.x,ground.cz+camp.z,first,camp.minLevel,bearings[camp.z<0?0:2]))
    }
    for (const [i, route] of roadPatrols(ground).entries()) {
      const first = scoutBase + scoutSize * ground.index + i * scouts.length
      packs.push(packAt(route.x, route.z, first, route.minLevel, [route.dx, route.dz], true))
    }
    // Register the 48 m pursuit circle in every overlapping 96 m cell.
    // The precise range check still runs before a pack can wake.
    for (const pack of packs) for(const dx of [-pursuit,pursuit]) for(const dz of [-pursuit,pursuit]) {
      const key=catchment(pack.x+dx,pack.z+dz)
      if(!catchments.has(key)) catchments.set(key,[])
      catchments.get(key).push(pack)
    }
  }
  byGround.set(ground, packs)
  return packs
}
function homeFor(id) {
  if (!Number.isSafeInteger(id)) return
  const room = id >= scoutBase
    ? marches[Math.floor((id-scoutBase)/scoutSize)]
    : id >= outerBase
    ? marches[Math.floor((id-outerBase)/outerSize)]
    : id >= marchBase
    ? marches[Math.floor((id - marchBase) / marchSize)]
    : districts[Math.floor((id - districtBase) / districtSize)]
  if (room && !byGround.has(room)) packsFor(room)
  return homes.get(id)
}

export function fallenHunter(w, slot) {
  w.hordeReturns ??= {}
  w.hordeReturns[slot] = w.time + 35
  const tomb = homes.get(slot)?.pack.tomb
  if (tomb) breakSeal(w, tomb, slot)
}

export function validHordes(w) {
  const seen = new Set()
  for (const e of w.enemies) {
    const id = slotOf(e)
    if (id == null) {
      // Only the original Vale patrols can lack a shared slot. Otherwise a
      // damaged save could register a second copy as a legacy Vale post.
      if (e.patrol && marchAt(e.home.x, e.home.z)) return false
      continue
    }
    const home = homeFor(id)
    if (!home || seen.has(id) || e.level !== home.level ||
        e.kind !== home.kind || e.home.x !== home.x || e.home.z !== home.z) return false
    if (home.patrol) {
      if (e.scout !== id || e.hunting != null || e.post != null || e.site !== -1 ||
          e.camp != null || e.raid || e.reinforcement || e.dungeon != null || e.castle != null ||
          e.patrol?.x !== home.patrol.x || e.patrol.z !== home.patrol.z) return false
    } else if (e.scout != null || e.patrol != null) return false
    seen.add(id)
  }
  if (w.hordeReturns == null) return true
  return typeof w.hordeReturns === 'object' && !Array.isArray(w.hordeReturns) &&
    Object.entries(w.hordeReturns).every(([key, due]) =>
      homeFor(Number(key))?.id.toString() === key && !seen.has(Number(key)) &&
      Number.isFinite(due) && due >= 0 && due <= w.time + 35)
}

export function tickHordes(w, players, previous, spawnFixed) {
  // Subtracting delta can round the previous sample into the new bucket.
  if (w.won || Math.floor(w.time * 4) === Math.floor(previous * 4)) return
  // A march only examines the visitor's local catchment.
  // Never create host entities for unopened rooms or inactive districts.
  let nearest, blocked
  for (const p of players) {
    if (p.hp <= 0) continue
    const ground = marchAt(p.x, p.z) ?? districtAtX(p.x) ??
      huntingGroundAt(p.x, p.z, laneOffset + pursuit, true)
    if (!ground) continue
    const all = packsFor(ground)
    const nearby = ground.march ? catchments.get(catchment(p.x,p.z)) : all
    if (!nearby) continue
    for (const pack of nearby) {
      const d = distance2(p, pack)
      if (d > pursuit ** 2) continue
      nearest ??= new Map()
      blocked ??= new Set()
      nearest.set(pack, Math.min(nearest.get(pack) ?? Infinity, d))
      if (pack.tomb && distance2(p, pack.tomb) <= 5 ** 2) blocked.add(pack.tomb)
      if (d <= 14 ** 2)
        for (const slot of pack.slots)
          if (distance2(p, slot) <= 9 ** 2) blocked.add(slot.id)
    }
  }
  tickTombs(w, nearest, blocked, spawnFixed, packsFor)
  if (!nearest) {
    if (w.enemies.some(slotOf)) w.enemies = w.enemies.filter(e => !slotOf(e))
    return
  }
  // Release only abandoned packs beyond pursuit and projectile range.
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    const slot = slotOf(w.enemies[i])
    if (!slot) continue
    if ((nearest.get(homes.get(slot).pack) ?? Infinity) > pursuit ** 2) w.enemies.splice(i, 1)
    else blocked.add(slot)
  }
  for (const [pack, d] of nearest) {
    if (d > pack.wake ** 2) continue
    for (const { id, level, x, z, kind, patrol } of pack.slots) {
      if (blocked.has(id) || w.hordeReturns?.[id] > w.time) continue
      if (w.hordeReturns) delete w.hordeReturns[id]
      const e = spawnFixed(w, kind, x, z, level)
      if (patrol) {
        e.scout = id
        e.patrol = { ...patrol }
      } else {
        e.hunting = id
        if (id % 5 === 2 || id % 5 === 3) e.peaceful = true
      }
      e.yaw = pack.yaw
      fieldHealth(e)
    }
  }
}

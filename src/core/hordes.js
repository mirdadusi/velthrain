import { huntingGroundAt, huntingGrounds } from '../world/hunting.js'
import { districtAtX, districts, wardPlan } from '../world/boroughs.js'
import { marchAt, marches, marchPlan } from '../world/marches.js'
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
const laneOffset = 24, pursuit = 48
const bearings = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const distance2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2
const byGround = new Map(), homes = new Map()

// The original Vale owns 1–100. Keep the two later ranges disjoint even
// when a district uses only two of its four reserved formations.
const districtBase = 1001, districtSize = 20
const marchBase = 2001, marchSize = 40
const outerBase = 3001, outerSize = 120
const catchments = new Map()
const cellWidth = 2 * pursuit
const catchment = (x,z) => Math.floor(x/cellWidth)*256 + Math.floor(z/cellWidth)
function packAt(x, z, first, min, [dx, dz]) {
  const pack = { x, z, yaw: Math.atan2(-dx, -dz) }
  pack.slots = formation.map(([depth, side, kind], i) => {
    const slot = {
      x: x + dx * depth - dz * side, z: z + dz * depth + dx * side,
      id: first + i, level: min + i, kind, pack,
    }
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
  if (ground.march) {
    for (const [i,camp] of plan.hunts.entries()) {
      const first=outerBase+outerSize*ground.index+i*formation.length
      packs.push(packAt(ground.cx+camp.x,ground.cz+camp.z,first,camp.minLevel,bearings[camp.z<0?0:2]))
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
  const room = id >= outerBase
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
}

export function validHordes(w) {
  const seen = new Set()
  for (const e of w.enemies) {
    if (e.hunting == null) continue
    const home = homeFor(e.hunting)
    if (!home || seen.has(e.hunting) || e.level !== home.level ||
        e.kind !== home.kind || e.home.x !== home.x || e.home.z !== home.z) return false
    seen.add(e.hunting)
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
      if (d <= 14 ** 2)
        for (const slot of pack.slots)
          if (distance2(p, slot) <= 9 ** 2) blocked.add(slot.id)
    }
  }
  if (!nearest) {
    if (w.enemies.some(e => e.hunting)) w.enemies = w.enemies.filter(e => !e.hunting)
    return
  }
  // Release only abandoned packs beyond pursuit and projectile range.
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    const slot = w.enemies[i].hunting
    if (!slot) continue
    if ((nearest.get(homes.get(slot).pack) ?? Infinity) > pursuit ** 2) w.enemies.splice(i, 1)
    else blocked.add(slot)
  }
  for (const [pack, d] of nearest) {
    if (d > 18 ** 2) continue
    for (const { id, level, x, z, kind } of pack.slots) {
      if (blocked.has(id) || w.hordeReturns?.[id] > w.time) continue
      if (w.hordeReturns) delete w.hordeReturns[id]
      const e = spawnFixed(w, kind, x, z, level)
      e.hunting = id
      if (id % 5 === 2 || id % 5 === 3) e.peaceful = true
      e.yaw = pack.yaw
      fieldHealth(e)
    }
  }
}

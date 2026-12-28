import { huntingGroundAt, huntingGrounds } from '../world/hunting.js'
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
const bearings = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const packs = huntingGrounds.flatMap((ground) =>
  bearings.map(([dx, dz], lane) => {
    const x = ground.x + dx * 24, z = ground.z + dz * 24
    const slots = formation.map(([depth, side, kind], i) => ({
      x: x + dx * depth - dz * side,
      z: z + dz * depth + dx * side,
      level: ground.minLevel + lane * formation.length + i,
      kind,
    }))
    return { x, z, slots, ground }
  }),
)
const homes = packs.flatMap((pack) => pack.slots)
const packIndex = (slot) => Math.floor((slot - 1) / formation.length)
const distance2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2

export function fallenHunter(w, slot) {
  w.hordeReturns ??= {}
  w.hordeReturns[slot] = w.time + 35
}

export function validHordes(w) {
  const seen = new Set()
  for (const e of w.enemies) {
    if (e.hunting == null) continue
    const home = homes[e.hunting - 1]
    if (!Number.isInteger(e.hunting) || !home || seen.has(e.hunting) || e.level !== home.level ||
        e.kind !== home.kind || e.home.x !== home.x || e.home.z !== home.z) return false
    seen.add(e.hunting)
  }
  if (w.hordeReturns == null) return true
  return typeof w.hordeReturns === 'object' && !Array.isArray(w.hordeReturns) &&
    Object.entries(w.hordeReturns).every(([key, due]) =>
      homes[Number(key) - 1]?.level.toString() === key && !seen.has(Number(key)) &&
      Number.isFinite(due) && due >= 0 && due <= w.time + 35)
}

export function tickHordes(w, players, delta, spawnFixed) {
  // The host and local campaign share the same 4 Hz check. Never rescan
  // every player for each enemy or allocate a pack for each visiting mage.
  if (w.won || Math.floor(w.time * 4) === Math.floor((w.time - delta) * 4)) return
  let nearest, blocked
  for (const p of players) {
    if (p.hp <= 0) continue
    const ground = huntingGroundAt(p.x, p.z, 72)
    if (!ground) continue
    nearest ??= new Array(packs.length).fill(Infinity)
    blocked ??= new Set()
    const start = packIndex(ground.minLevel)
    for (let i = start; i < start + bearings.length; i++) {
      const d = distance2(p, packs[i])
      nearest[i] = Math.min(nearest[i], d)
      // Slots lie within five steps of their pack centre. At most one
      // lane can overlap this visitor's nine-step exclusion circle.
      if (d <= 14 ** 2)
        for (const slot of packs[i].slots)
          if (distance2(p, slot) <= 9 ** 2) blocked.add(slot.level)
    }
  }
  if (!nearest) {
    if (w.enemies.some((e) => e.hunting)) w.enemies = w.enemies.filter((e) => !e.hunting)
    return
  }
  // Release only abandoned packs, beyond pursuit and projectile range.
  // A returning party cannot bypass a defeated slot's world-time deadline.
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    const slot = w.enemies[i].hunting
    if (!slot) continue
    if (nearest[packIndex(slot)] > 48 ** 2) w.enemies.splice(i, 1)
    else blocked.add(slot)
  }
  for (let i = 0; i < packs.length; i++) {
    if (nearest[i] > 18 ** 2) continue
    for (const slot of packs[i].slots) {
      const { level, x, z, kind } = slot
      if (blocked.has(level) || w.hordeReturns?.[level] > w.time) continue
      if (w.hordeReturns) delete w.hordeReturns[level]
      const e = spawnFixed(w, kind, x, z, level)
      e.hunting = level
      e.yaw = Math.atan2(packs[i].ground.x - x, packs[i].ground.z - z)
      fieldHealth(e)
    }
  }
}

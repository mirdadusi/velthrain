import { marches } from './marches.js'

// Rooms retain their original ordering but move outside the expanded overworld.
// This offset is applied exactly once, including dormant accounts and live shots.
export const roomShift = 360
export const FORMER_LIMIT = 344
export const LIMIT = 432
export function moveOldPosition(p) {
  if (p?.x > 172) p.x += roomShift
}
const formerGates = [
  [-78, -49],
  [81, -58],
  [-78, 62],
  [59, 83],
]
export function migrateHero(p, gates) {
  if (!p) return
  if (p.x > 172) return moveOldPosition(p)
  if (p.combat > 0 || !(p.hp > 0)) return
  const i = formerGates.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) <= 5)
  if (i >= 0) {
    p.x = gates[i].x
    p.z = gates[i].z
  }
}

// Retired X bands never overlap the campaign or new provinces. Resolve
// each record independently, including mixed-generation dormant accounts.
const roads39 = Array.from({ length: 10 }, (_, index) => ({ index, x: 23100 + 1900 * index, z: 0 }))
// Frozen 0.40 centres, in save order. Only three mainland quays moved
// relative to their province. The islands retained their original coasts.
const roads40 = [
  [48000, 0, -798], [44000, 0], [48000, 1080], [48000, -1080], [46400, 1080, -798],
  [49600, 1080], [49600, -1080], [49600, 0], [51200, 0, 798], [53600, 1080],
].map(([x, z, pier], index) => ({ index, x, z, pier }))
function formerMarch(x, z) {
  if (!Number.isFinite(x) || x <= 22275 || x >= 54400 || !Number.isFinite(z)) return
  if (x < 43200) {
    const road = roads39[Math.round((x - 23100) / 1900)]
    if (road && Math.abs(x - road.x) < 825) return road
    return
  }
  // The eastern or southern neighbour owned an exact border in 0.40.
  for (const road of roads40) {
    if (x >= road.x - 800 && x < road.x + 800 && z >= road.z - 540 && z < road.z + 540) return road
  }
}

export function migrateMarchPosition(p, x = 'x', z = 'z') {
  const old = formerMarch(p?.[x], p?.[z])
  if (!old) return false
  const room = marches[old.index]
  const dx = p[x] - old.x, dz = p[z] - old.z
  // Keep the offset from a ferry while standing within its boarding area.
  // Everywhere else preserve metres from the capital, including hunt homes.
  const atPier = old.pier && (dx - old.pier) ** 2 + dz ** 2 <= 4 ** 2
  p[x] = room.cx + dx + (atPier ? Math.sign(old.pier) * (room.halfWidth - 800) : 0)
  p[z] = room.cz + dz
  return true
}

export function migrateMarchHero(p) {
  migrateMarchPosition(p)
  migrateMarchPosition(p?.spoil)
}

const moved = p => formerMarch(p?.x, p?.z)
function upgradeRoads(w) {
  // Avoid cloning the world a second time on routine loads. The migration
  // must happen before the simulation compares hunting slots to their homes.
  if (!Object.values(w.players ?? {}).some(p => moved(p) || moved(p?.spoil)) &&
      !w.enemies.some(e => moved(e) || moved(e?.home) || moved(e?.patrol) || formerMarch(e?.tx, e?.tz)) &&
      !w.bolts.some(moved) && !w.drops.some(moved)) return w
  const next = structuredClone(w)
  for (const p of Object.values(next.players ?? {})) migrateMarchHero(p)
  for (const drop of next.drops) migrateMarchPosition(drop)
  for (const bolt of next.bolts) migrateMarchPosition(bolt)
  for (const e of next.enemies) {
    migrateMarchPosition(e)
    migrateMarchPosition(e?.home)
    migrateMarchPosition(e?.patrol)
    migrateMarchPosition(e, 'tx', 'tz')
  }
  return next
}

export function upgradeMap(w, gates) {
  if (!w || !Array.isArray(w.enemies) || !Array.isArray(w.drops) || !Array.isArray(w.bolts))
    return w
  if (w.expanse) return upgradeRoads(w)
  const next = structuredClone(w)
  for (const p of Object.values(next.players ?? {})) migrateHero(p, gates)
  for (const p of next.drops) moveOldPosition(p)
  for (const p of next.bolts) moveOldPosition(p)
  for (const e of next.enemies) {
    moveOldPosition(e)
    moveOldPosition(e?.home)
    moveOldPosition(e?.patrol)
    if (e?.tx > 172) e.tx += roomShift
  }
  return next
}

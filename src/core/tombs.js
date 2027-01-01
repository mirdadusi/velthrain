import { districts, districtBase, districtSize } from '../world/boroughs.js'
import { dismissHunt } from './almanac.js'
import { bossReturn } from './raid-party.js'

// Formation 3 is the rear tomb in every crypt. Share the authored slot
// range with pack management, without generating a floor to read the map.
export const tombs = districts.filter(room => room.crypt).map(room => ({
  room, x: room.cx, z: -104, level: room.minLevel + 4,
  first: districtBase + districtSize * room.id + 15,
}))
const cleared = 31, recovery = 180

export function tombGuide(w, room) {
  const { x, z, level } = tombs[room.index]
  const state = w?.tombs?.[room.index]
  let count = 0
  for (let bits = state?.mask; bits; bits >>>= 1) count += bits & 1
  const seconds = state?.due > w?.time ? Math.ceil(state.due - w.time) : 0
  return { name: 'The Warden', x, z, level, count, seconds, active: !!state?.active }
}

export function breakSeal(w, tomb, slot) {
  const i = tomb.room.index
  w.tombs ??= {}
  const state = w.tombs[i]
  if (state?.due > w.time) return
  w.tombs[i] = { mask: (state?.mask ?? 0) | (1 << (slot - tomb.first)) }
}

export function fallTomb(w, boss) {
  const { first } = tombs[boss.tomb]
  w.tombs[boss.tomb] = { due: bossReturn(w, recovery) }
  // Old pack deadlines can have expired in combat. Leave time to withdraw.
  for (let i = 0; i < 5; i++) w.hordeReturns[first + i] = w.time + 35
}

// Reuse the pack census at 4 Hz. Only an attempted tomb has state. No
// visitor within pursuit means release the fight without simulating a kill.
export function tickTombs(w, nearest, blocked, spawnFixed, packsFor) {
  if (!w.tombs) return
  let abandoned = false
  for (const key in w.tombs) {
    const state = w.tombs[key]
    if (state.due != null) {
      if (state.due <= w.time) delete w.tombs[key]
      continue
    }
    const { room, x, z, level, first } = tombs[key]
    const pack = packsFor(room)[3]
    const distance = nearest?.get(pack)
    if (distance == null) {
      if (state.active) abandoned = true
      delete w.tombs[key]
      continue
    }
    for (let i = 0; i < 5; i++) if (state.mask & (1 << i)) blocked.add(first + i)
    if (state.active || state.mask !== cleared || distance > pack.wake ** 2 || blocked.has(pack.tomb)) continue
    const boss = spawnFixed(w, 'warden', x, z, level)
    boss.tomb = room.index
    boss.yaw = 0
    state.active = true
  }
  if (abandoned) {
    for (const boss of w.enemies) {
      if (boss.tomb == null || w.tombs[boss.tomb]?.active) continue
      dismissHunt(w, boss)
      boss.hp = 0
    }
    w.enemies = w.enemies.filter(e => e.hp > 0)
  }
}

export function validTombs(w) {
  if (w.tombs != null && (typeof w.tombs !== 'object' || Array.isArray(w.tombs))) return false
  const active = new Set()
  for (const key in w.tombs) {
    const tomb = tombs[key], state = w.tombs[key]
    if (!tomb?.room || String(tomb.room.index) !== key || !state || typeof state !== 'object' || Array.isArray(state))
      return false
    const { mask, active: awake, due } = state
    if (due != null) {
      if (Object.keys(state).length !== 1 || !Number.isFinite(due) || due < 0 || due > bossReturn(w, recovery))
        return false
      continue
    }
    if (!Number.isInteger(mask) || mask < 1 || mask > cleared || Object.keys(state).length !== (awake ? 2 : 1))
      return false
    for (let i = 0; i < 5; i++) if ((mask & (1 << i)) && w.hordeReturns?.[tomb.first + i] == null) return false
    if (awake) {
      if (mask !== cleared || awake !== true) return false
      active.add(tomb.room.index)
    }
  }
  for (const e of w.enemies) {
    if (e.tomb == null) continue
    if (!active.delete(e.tomb)) return false
    const { x, z, level } = tombs[e.tomb]
    if (e.kind !== 'warden' || e.level !== level || e.hp <= 0 || e.site !== -1 ||
        e.home.x !== x || e.home.z !== z || Math.hypot(e.x - x, e.z - z) > 32 ||
        e.hunt != null || e.regional != null || e.huntOwner != null || e.dungeon != null ||
        e.abyss != null || e.rift != null || e.raid || e.reinforcement || e.wards) return false
  }
  return !active.size
}

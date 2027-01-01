// The simulation is the clock. A party and its solo counterpart advance by
// two world minutes per second, independent of the browser's local time zone.
const HOUR = 30
const DAY = 24 * HOUR
const START = 6.75 * HOUR

// Substeps are fractions of a second. Treat 07:59:59.999999 as 08:00 so
// that the HUD, map and spawn checks agree on every hour boundary.
const elapsed = (w) => START + w.time + 1e-7
const pad = (n) => String(n).padStart(2, '0')
export const solarHour = (w) => (elapsed(w) % DAY) / HOUR
export const worldDay = (w) => Math.floor(elapsed(w) / DAY) + 1

export function clock(w) {
  const minutes = Math.floor((elapsed(w) * 60) / HOUR)
  const hour = Math.floor(minutes / 60) % 24
  const minute = minutes % 60
  return {
    day: worldDay(w),
    hour,
    minute,
    label: pad(hour) + ':' + pad(minute),
    phase: hour < 5 || hour >= 20 ? 'Night' : hour < 8 ? 'Dawn' : hour < 17 ? 'Day' : 'Dusk',
  }
}

export const ranks = [
  { name: 'Normal', color: '#e5d7ba', health: 1, power: 1, speed: 1 },
  { name: 'Veteran', color: '#87c9ff', health: 1.12, power: 1.08, speed: 1.04 },
  { name: 'Elite', color: '#e797ff', health: 1.24, power: 1.16, speed: 1.09 },
  // The boss combat profile already has its own damage, pursuit and attack timings.
  { name: 'Boss', color: '#ffac50', health: 1, power: 1, speed: 1 },
]

export function rankEnemy(e) {
  if (Number.isInteger(e.rank) && ranks[e.rank]) return e
  e.rank = e.kind === 'warden' ? 3 : e.level >= 6 ? 2 : e.level >= 3 ? 1 : 0
  const health = ranks[e.rank].health
  e.maxHp = Math.round(e.maxHp * health)
  e.hp = Math.round(e.hp * health)
  return e
}

// Camps and patrols carry their own slot in the world. Exclude the starter
// camp and leave dungeon packs, boss reinforcements and seals on their budgets.
export const fieldFighter = (e) =>
  (e.rank === 1 || e.rank === 2) && (e.camp != null || e.patrol != null || e.hunting != null)

// A level 10 Nightfall mage hits for ~100 per bolt. A honed Cinderbrand
// with Potency can open with 810 damage. Budget by enemy level, so a nearby
// mage's gear and the number of players never change anyone's health bar.
const fieldBolts = { wraith: 9.5, archer: 10.25, knight: 12 }
const packBolts = { wraith: 9.5, archer: 9.75, knight: 10 }
const summonBolts = { wraith: 4.25, archer: 4.75, knight: 6 }

export function fieldHealth(e) {
  let floor = 0
  if (e.kind === 'warden') {
    // The opening rift's small cycle bonus otherwise falls behind by the
    // fourth journey. Keep every other boss on its authored phase budget.
    if (e.rift === 0) floor = 100 * e.level
  } else if (e.reinforcement) {
    if (e.rank === 2) floor = summonBolts[e.kind] * Math.min(20 * (e.level - 4), 50 + 5 * e.level)
  } else if (e.rank >= 1) {
    const power = Math.min(14 * (e.level - 1), 40 + 6 * e.level)
    floor = (fieldFighter(e) ? fieldBolts : packBolts)[e.kind] * power
  }
  floor = Math.round(floor)
  if (e.maxHp > 0 && e.maxHp < floor) {
    // Apply the same floor to old saves once, retaining the fraction wounded.
    e.hp = Math.round((e.hp / e.maxHp) * floor)
    e.maxHp = floor
  }
  return e
}

// These clear stretches of road have room for the mage and three companions.
// The scroll lands outside melee range with a clear line of sight to the boss.
export const hunts = [
  {
    name: 'Ashwing',
    place: 'Eastwatch',
    hour: 8,
    level: 3,
    color: '#ffc15b',
    x: 69,
    z: -20,
    landing: { x: 62, z: -12 },
    health: 0.34,
  },
  {
    name: 'Mire Queen',
    place: 'Mistfen',
    hour: 16,
    level: 6,
    color: '#5af5ba',
    x: -1,
    z: 72,
    landing: { x: -11, z: 67 },
    health: 0.74,
  },
  {
    name: 'Nightglass',
    place: 'Starfall Pass',
    hour: 0,
    level: 9,
    color: '#c38bff',
    x: -25,
    z: -78,
    landing: { x: -15, z: -73 },
    health: 1.15,
  },
]

export function huntLanding(i) {
  return { ...hunts[i].landing }
}

const activeHunt = (w, i) => w.enemies.some((e) => e.hunt === i && e.hp > 0)

// Day 1 starts at 06:45. A midnight before the world was created is never due.
function latestDay(w, hunt) {
  const first = hunt.hour * HOUR < START ? 2 : 1
  const period = w.publicRealm ? 3 : 1
  const day = 1 + Math.floor((elapsed(w) - hunt.hour * HOUR) / DAY)
  return day < first ? 0 : day - ((day - first) % period)
}

// A legacy save or a fresh journey starts at its current time without
// replaying any hunts from earlier that day.
export function restoreHunts(w) {
  w.huntDays = hunts.map((hunt) => latestDay(w, hunt))
  return w.huntDays
}

// Rest uses the exact interval. Only the displayed countdown rounds up.
export function untilHunt(w, i) {
  const hunt = hunts[i]
  const slot = hunt.hour * HOUR
  const last = latestDay(w, hunt)
  const next = last ? last + (w.publicRealm ? 3 : 1) : slot < START ? 2 : 1
  return (next - 1) * DAY + slot - START - w.time
}

export function schedule(w, i) {
  if (w.worldNews?.hunts.includes(i) ?? activeHunt(w, i)) return { active: true, seconds: 0 }
  return { active: false, seconds: Math.ceil(untilHunt(w, i) - 1e-7) }
}

export function advanceHunts(w, spawn, events) {
  if (w.won) return
  for (let i = 0; i < hunts.length; i++) {
    const h = hunts[i]
    const day = latestDay(w, h)
    if (day <= w.huntDays[i]) continue
    // A boss that survives into the next day's slot consumes that slot.
    // Killing it a moment later must not immediately spawn a replacement.
    w.huntDays[i] = day
    if (activeHunt(w, i)) continue
    const boss = spawn(w, 'warden', h.x, h.z, h.level)
    boss.name = h.name
    boss.hunt = i
    boss.rank = 3
    boss.maxHp = Math.round(boss.maxHp * h.health)
    boss.hp = boss.maxHp
    boss.yaw = Math.atan2(h.landing.x - boss.x, h.landing.z - boss.z)
    events.push({ type: 'hunt', id: boss.id, x: boss.x, z: boss.z, hunt: i, name: h.name })
  }
}

// Only bosses use the hunt index. Each guard and its arrows carry the
// individual boss ID, so a later visit to the same site starts clean.
const guards = ['wraith', 'archer', 'knight']
export const huntPattern = e => e.regional == null ? e.hunt : e.regional % 3
export const huntGuardKind = boss => guards[huntPattern(boss) ?? boss.tomb % 3]
export const localWarden = e => e.regional != null || e.tomb != null

export function dismissHunt(w, boss) {
  // A spell may still hold references to these targets. Make them inert
  // immediately, then let the usual end-of-step filter retire them. There
  // is no defeat event, XP, reward or other credit for a dismissed guard.
  for (const e of w.enemies) if (e.huntOwner === boss.id) e.hp = 0
  w.bolts = w.bolts.filter(b => {
    if (!b.hostile || (b.owner !== boss.id && b.huntOwner !== boss.id)) return true
    b.life = 0 // Also cancel shots in the current projectile pass.
    return false
  })
}

const serial = id => typeof id === 'string' && /^enemy\d+$/.test(id) ? Number(id.slice(5)) : NaN
const freeFlank = e => e.site === -1 && !e.spireGuard && e.dungeon == null && e.vault == null &&
  e.cave == null && e.camp == null && !e.patrol && !e.hunting && e.rift == null && e.abyss == null &&
  e.castle == null && !e.raid

export function validHuntActor(e) {
  if (localWarden(e))
    return e.kind === 'warden' && e.rank === 3 && e.hp > 0 && e.hp <= e.maxHp &&
      (e.regional == null || e.tomb == null) &&
      Number.isSafeInteger(serial(e.id)) && e.hunt == null && e.huntOwner == null &&
      freeFlank(e) && !e.reinforcement && !e.boundGuard
  if (e.boundGuard != null && (e.boundGuard !== true || !e.reinforcement || e.huntOwner == null)) return false
  if (e.hunt != null)
    return e.kind === 'warden' && Number.isInteger(e.hunt) && !!hunts[e.hunt] &&
      Number.isSafeInteger(serial(e.id)) && e.huntOwner == null
  return e.huntOwner == null || (Number.isSafeInteger(serial(e.huntOwner)) &&
    e.reinforcement !== false && freeFlank(e) && guards.includes(e.kind))
}

// In 0.41, each hunt summoned a unique kind of guard. Only infer ownership
// for an unclaimed reinforcement in that site's envelope: 22 m chase,
// 3.7 m flank displacement and up to 12 m to find open ground. A guard
// predating the living boss must belong to a previous encounter.
export function restoreHuntGuards(w) {
  const active = new Map(), vale = []
  // Only new encounters need this additional checkpoint index. Protect both
  // ends of each ownership link, including collisions with ordinary actors.
  const ids = w.regionalLive != null || w.tombs ? new Set() : null
  for (const e of w.enemies) {
    if (ids) {
      if (ids.has(e.id) || ((localWarden(e) || e.boundGuard) && serial(e.id) > w.serial)) return false
      ids.add(e.id)
    }
    if ((!localWarden(e) && e.hunt == null) || !e.summoned || e.hp <= 0) continue
    active.set(e.id, e)
    if (e.hunt != null) vale[e.hunt] = e
  }
  const owners = new Map(), gone = new Set()
  const count = new Map()
  w.enemies = w.enemies.filter(e => {
    if (!e.reinforcement || !freeFlank(e)) return true
    const i = guards.indexOf(e.kind)
    if (i < 0) return true
    const site = hunts[i]
    if (e.huntOwner == null && (e.level !== 5 + 4 * w.cycle ||
        Math.hypot(e.home.x - site.x, e.home.z - site.z) > 40 || !Number.isSafeInteger(serial(e.id)))) return true
    const boss = e.huntOwner == null ? vale[i] : active.get(e.huntOwner)
    const match = boss && serial(e.id) > serial(boss.id) &&
      (localWarden(boss)
        ? e.boundGuard && e.level === boss.level && Math.hypot(e.home.x - boss.home.x, e.home.z - boss.home.z) <= 40 &&
          Math.hypot(e.x - e.home.x, e.z - e.home.z) <= 40 && e.kind === huntGuardKind(boss)
        : !e.boundGuard && i === boss.hunt)
    if (!match || count.get(boss.id) >= 2) {
      gone.add(e.id)
      return false
    }
    count.set(boss.id, (count.get(boss.id) ?? 0) + 1)
    e.huntOwner = boss.id
    owners.set(e.id, boss.id)
    return true
  })
  w.bolts = w.bolts.filter(b => {
    if (!b.hostile) return true
    if (gone.has(b.owner)) return false
    if (owners.has(b.owner)) b.huntOwner = owners.get(b.owner)
    return b.huntOwner == null || active.has(b.huntOwner)
  })
  return true
}

import { MAX_LEVEL } from './ascent.js'

// Common to the solo simulation and authoritative host. Each successful
// group throw selects one entry, even for single-item groups.
const scale = 1_000_000
const group = (chance, items) => {
  if (!Number.isInteger(chance) || chance <= 0 || chance > scale ||
      items.some(i => !Number.isInteger(i.share) || i.share <= 0) ||
      items.reduce((sum, i) => sum + i.share, 0) !== scale) throw new RangeError('Invalid loot group')
  return { chance, items }
}
const item = (slot, tier, share) => ({ slot, tier, share })
const coins = group(scale, [
  item('gold', 75, 250000), item('gold', 100, 500000), item('gold', 125, 250000),
])
const table = (gear, epic, rare, potion, scroll, spoil) => ({
  gold: coins,
  gear: group(gear, [epic, rare, scale - epic - rare].flatMap((share, i) =>
    share ? [item('weapon', 3 - i, share / 2), item('armor', 3 - i, share / 2)] : [])),
  potion: group(potion, [item('potion', 0, scale)]),
  scroll: group(scroll, [
    item('scroll', 0, 450000), item('scroll', 1, 350000), item('scroll', 2, 200000),
  ]),
  spoil: group(spoil, [
    item('gold', 100, 500000), item('potion', 0, 250000),
    item('scroll', 0, 125000), item('scroll', 1, 75000), item('scroll', 2, 50000),
  ]),
})

// Normal, veteran, elite and boss. The chronicle reads these same odds.
export const lootTables = [
  table(180000, 20000, 180000, 280000, 100000, 600000),
  table(300000, 80000, 470000, 400000, 180000, 700000),
  table(520000, 250000, 550000, 600000, 320000, 850000),
  table(scale, 750000, 250000, scale, 750000, scale),
]
export const rates = lootTables.map(({ gear, potion, scroll }) => ({
  gear: gear.chance / scale, potion: potion.chance / scale, scroll: scroll.chance / scale,
}))

// Reuse the saved 32-bit LCG. Reject excess states so every point has
// exactly 4,294 possible preimages. The product is below 2^53.
export function point(w) {
  let product
  do {
    w.lootSeed = (Math.imul(w.lootSeed, 1664525) + 1013904223) >>> 0
    product = w.lootSeed * scale
  } while (product % 4294967296 < 4294967296 % scale)
  return Math.floor(product / 4294967296)
}

export function groupRoll(group, rate, penalty, draw) {
  const wins = []
  if (!Number.isFinite(rate) || rate <= 0 || rate > 7.5 ||
      !Number.isInteger(penalty) || penalty <= 0 || penalty > scale) return wins
  // Rate has four decimal places. Split the product so even the last
  // fractional point fits exactly in a JavaScript safe integer.
  const product = group.chance * penalty
  const whole = Math.floor(product / scale)
  const remainder = product % scale
  for (let units = Math.round(rate * 10000); units > 0; units -= 10000) {
    const chance = units >= 10000 ? whole
      : Math.floor((whole * units + Math.floor(remainder * units / scale)) / 10000)
    if (draw() >= chance) continue
    let pick = draw()
    for (const entry of group.items) {
      if (pick < entry.share) {
        wins.push(entry)
        break
      }
      pick -= entry.share
    }
  }
  return wins
}

export const lootRank = e => e.kind === 'warden' ? 3 : e.rank ?? 0
export function penaltyPoints(level, e) {
  const gap = Math.max(0, (level ?? e.level) - e.level)
  return lootRank(e) === 3
    ? Math.round(scale * Math.max(0, Math.min(1, (14 - gap) / 12)))
    : Math.max(0, scale - 90000 * Math.max(0, gap - 8))
}

export const hostRate = value => Number.isFinite(value) && value >= 0 && value <= 5 ? value : 1
export function lootRate(w, p) {
  const rank = p.training?.[2]
  const bonus = Number.isInteger(rank) && rank >= 0 && rank <= 5 ? rank : 0
  return Math.round(hostRate(w.lootRate) * (10 + bonus) * 1000) / 10000
}

// Only accepted, mitigated HP loss reaches this ledger. A public account
// ID can have four characters, each with a distinct permanent name.
// Keep the ledger off actors and wire frames, even in invitation parties.
const ledgers = new WeakMap()
const identity = p => p.id + ':' + p.name
export const contributed = (p, e) => ledgers.get(e)?.has(identity(p)) === true
// Contribution survives a retreat. Only members of the current fight
// can draw a peaceful creature's attention or receive its area damage.
export const provoked = (p, e) => ledgers.get(e)?.get(identity(p))?.provoked === true
export function endPursuit(e) {
  const ledger = ledgers.get(e)
  if (ledger) for (const row of ledger.values()) delete row.provoked
}
export const marked = (w, p, e) =>
  p.dwarf && p.spoil?.id === e.id && p.spoil.x == null && p.spoil.until > w.time
export function recordDamage(e, p, value, retaliate = true) {
  if (!p || !(value > 0) || e.rift != null) return
  let ledger = ledgers.get(e)
  if (!ledger) ledgers.set(e, ledger = new Map())
  const key = identity(p)
  let row = ledger.get(key)
  if (!row) {
    row = { id: p.id, name: p.name, level: p.level, damage: 0 }
    ledger.set(key, row)
  }
  if (e.peaceful && retaliate) row.provoked = true
  row.damage += value
  row.level = p.level
}

export function snapshotLevel(w, p) {
  const key = identity(p)
  for (const enemy of w.enemies) {
    const row = ledgers.get(enemy)?.get(key)
    if (row) row.level = p.level
  }
}

const currentLevel = (w, row) => {
  const p = w.players[row.id]
  return p?.name === row.name ? p.level : row.level
}

export function leadingLevel(w, e) {
  const ledger = ledgers.get(e)
  if (!ledger) return e.level
  let best
  for (const row of ledger.values()) if (!best || row.damage > best.damage) best = row
  return currentLevel(w, best)
}

export function saveDamage(source, world) {
  for (const e of source.enemies) {
    const ledger = ledgers.get(e)
    if (ledger) {
      const rows = Array.from(ledger.values(), row => ({ ...row, level: currentLevel(source, row) }))
      world.lootClaims ??= []
      world.lootClaims.push([e.id, rows])
    }
  }
}

// Account deletion stages a full world clone, which has new actor
// identities. Carry over every other contributor before the atomic save.
export function copyDamageExcept(source, clone, id) {
  for (let i = 0; i < source.enemies.length; i++) {
    const rows = ledgers.get(source.enemies[i])
    if (rows) for (const row of rows.values())
      if (row.id !== id) recordDamage(clone.enemies[i], row, row.damage, row.provoked === true)
  }
}

export function restoreDamage(w) {
  const claims = w.lootClaims
  delete w.lootClaims
  if (claims == null) return true
  if (!Array.isArray(claims) || claims.length > w.enemies.length) return false
  const enemies = new Map(w.enemies.map(e => [e.id, e]))
  for (const pair of claims) {
    if (!Array.isArray(pair) || pair.length !== 2) return false
    const [id, rows] = pair
    const enemy = enemies.get(id)
    if (!enemy || enemy.rift != null || !Array.isArray(rows) || !rows.length) return false
    enemies.delete(id)
    for (const row of rows) {
      if (typeof row?.id !== 'string' || typeof row.name !== 'string' ||
          !Number.isInteger(row.level) || row.level < 1 || row.level > MAX_LEVEL ||
          !Number.isFinite(row.damage) || row.damage <= 0 || contributed(row, enemy)) return false
      recordDamage(enemy, row, row.damage, row.provoked === true)
    }
  }
  return true
}

export const spoilSkill = p => 1 + Math.floor((p.level - 1) / 10)
export const spoilChance = (p, e) =>
  Math.max(50000, Math.min(950000, 700000 + 30000 * (spoilSkill(p) - 1) - 50000 * Math.max(0, e.level - p.level)))

export function spoilTarget(w, p) {
  let nearest = null, range = 64
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.boundGuard || e.rift != null || e.intro > 0 || e.safe > 0) continue
    const d = (p.x - e.x) ** 2 + (p.z - e.z) ** 2
    if (d < range || (d === range && !nearest)) {
      nearest = e
      range = d
    }
  }
  return nearest
}

export function spoil(w, p, notice) {
  if (p.spoil) return notice('notices.spoilBusy')
  if (p.spoilUntil > w.time) return notice('notices.spoilCooldown')
  const e = spoilTarget(w, p)
  if (!e) return notice('notices.spoilRange')
  p.spoilUntil = w.time + 5
  if (point(w) >= spoilChance(p, e)) return notice('notices.spoilMiss')
  p.spoil = { id: e.id, until: w.time + 60, level: p.level }
  notice('notices.spoilMarked')
}

// Capture the already-rolled result before XP can change the Dwarf's
// level. Sweep only transfers these items and never rolls again.
export function extract(w, p, e) {
  const penalty = penaltyPoints(p.spoil.level, e)
  const items = groupRoll(lootTables[lootRank(e)].spoil, lootRate(w, p), penalty, () => point(w))
  p.spoil = items.length ? {
    id: e.id, x: e.x, z: e.z, until: w.time + 30,
    items: items.map(({ slot, tier }) => ({ slot, tier: slot === 'gold' ? 6 + 2 * e.level : tier })),
  } : null
  return items.length ? 'notices.sweepReady' : 'notices.spoilEmpty'
}

export function restoreSpoil(w, p, saved) {
  if (Number.isFinite(saved.spoilUntil) && saved.spoilUntil > w.time && saved.spoilUntil <= w.time + 5)
    p.spoilUntil = saved.spoilUntil
  const mark = saved.spoil
  if (!p.dwarf || p.hp <= 0 || typeof mark?.id !== 'string' ||
      !Number.isFinite(mark.until) || mark.until <= w.time) return
  const { id, until, x, z, items, level } = mark
  if (x == null) {
    if (until <= w.time + 60 && Number.isInteger(level) && level > 0 && level <= p.level &&
        w.enemies.some(e => e.id === id && e.hp > 0 && !e.boundGuard && e.rift == null)) p.spoil = { id, until, level }
    return
  }
  if (until > w.time + 30 || !Number.isFinite(x) || !Number.isFinite(z) ||
      !Array.isArray(items) || !items.length || items.length > 8 ||
      !items.every(i => Number.isInteger(i?.tier) && (
        (i.slot === 'gold' && i.tier > 0 && i.tier <= 1e9) ||
        (i.slot === 'potion' && i.tier === 0) || (i.slot === 'scroll' && i.tier >= 0 && i.tier <= 2)
      ))) return
  p.spoil = { id, until, x, z, items: items.map(({ slot, tier }) => ({ slot, tier })) }
}

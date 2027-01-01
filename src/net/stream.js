import { readProjectile, readEquipped, movedEnemy } from './packed.js'
// Diffs are computed once on the sanitized public view, never on a save or a private hero.
// WebSockets keep message order. After backpressure the sender restarts with a full frame.
export function streamFrame(view, prior) {
  const { players, enemies, ...world } = view
  const next = new Map()
  const changed = []
  const catalog = (list) => {
    const ids = []
    for (const entry of list) {
      const json = JSON.stringify(entry)
      next.set(entry.id, json)
      ids.push(entry.id)
      if (prior?.get(entry.id) !== json) changed.push(json)
    }
    return ids
  }
  const index = { players: catalog(Object.values(players)), enemies: catalog(enemies), world }
  return { next, patch: JSON.stringify(index).slice(0, -1) + ',"changed":[' + changed.join(',') + ']}' }
}
export function readFrame(before, patch) {
  if (patch.v === 2) return readLocalFrame(before, patch)
  if (patch.v === 3) return readPartyFrame(before, patch)
  const rows = new Map(before.enemies.map((e) => [e.id, e]))
  for (const p of Object.values(before.players)) rows.set(p.id, p)
  for (const entry of patch.changed) rows.set(entry.id, entry)
  return {
    ...patch.world,
    players: Object.fromEntries(patch.players.map((id) => [id, rows.get(id)])),
    enemies: patch.enemies.map((id) => rows.get(id)),
  }
}

function mergeFields(before, { set, remove }) {
  const next = { ...before, ...set }
  for (const key of remove) delete next[key]
  return next
}

// Version 3 keeps every party member, even in a different dungeon. Full
// baselines are sent after every reconnect and skipped socket write.
function readPartyFrame(before, patch) {
  const world = mergeFields(before, patch.world)
  world.players = Object.fromEntries(
    Object.entries(patch.players).map(([id, fields]) => [id, mergeFields(before.players[id], fields)]),
  )
  world.enemies = before.enemies.slice(0, patch.count)
  for (const [i, enemy] of patch.enemies) world.enemies[i] = enemy
  return world
}

// v2 is a local view of the same authoritative realm. Tuples carry position and
// active combat stats (or bolt lifetime). Never mutate the preceding
// frame, since HUD transitions compare it against the newly arrived one.
function readLocalFrame(before, patch) {
  const world = patch.reset ? {} : before
  const players = { ...world.players }
  const enemies = new Map(world.enemies?.map((e) => [e.id, e]))
  const bolts = new Map(world.bolts?.map((b) => [b.id, b]))
  for (const id of patch.gone) {
    if (typeof id === 'number') {
      bolts.delete('bolt' + id)
      continue
    }
    delete players[id]
    enemies.delete(id)
    bolts.delete(id)
  }
  for (const row of patch.players) {
    if (Array.isArray(row)) {
      if (row.length === 22) {
        players[row[0]] = readEquipped(row)
        continue
      }
      if (row.length === 6) {
        const [id, x, z, yaw, hp, flags] = row
        players[id] = { ...players[id], x: x/1000, z: z/1000, yaw: yaw/1000, hp,
          hurt: 0, frozen: 0, combat: flags & 1, safe: flags >> 1, rescue: 0, respawn: 0 }
        if (players[id].gust != null) delete players[id].gust
        continue
      }
      const [id, x, z, yaw, hp, hurt = 0, frozen = 0, combat = 0, safe = 0, rescue = 0, respawn = 0] = row
      players[id] = { ...players[id], x, z, yaw, hp, hurt, frozen, combat, safe, rescue, respawn }
      if (row.length === 12) players[id].gust = row[11]
      else if (players[id].gust != null) delete players[id].gust
    } else players[row.id] = row
  }
  for (const [key, table] of [
    ['enemies', enemies],
    ['bolts', bolts],
  ]) {
    for (const row of patch[key]) {
      if (Array.isArray(row)) {
        if (key === 'enemies' && row.length === 3) {
          const id = 'enemy' + row[0]
          table.set(id, movedEnemy(table.get(id), row[1], row[2]))
          continue
        }
        if (key === 'bolts' && typeof row[0] === 'number') {
          const id = 'bolt' + row[0]
          if (row.length === 13) table.set(id, { ...readProjectile(row), id })
          else table.set(id, { ...table.get(id), x: row[1]/1000, z: row[2]/1000, life: row[3]/1000 })
          continue
        }
        if (key === 'bolts' && row.length === 13) {
          table.set(row[0], readProjectile(row))
          continue
        }
        const [id, x, z, value, hp, hurt, frozen, windup, tx, tz, aggro] = row
        const update =
          key === 'bolts'
            ? { x, z, life: value }
            : { x, z, yaw: value, hp, hurt, frozen, windup, tx, tz, aggro }
        table.set(id, { ...table.get(id), ...update })
      } else table.set(row.id, row)
    }
  }
  const result = { ...world, ...patch.world, players, enemies: [...enemies.values()], bolts: [...bolts.values()] }
  if (patch.world.warDelta) {
    result.war = { ...world.war, ...patch.world.warDelta }
    delete result.warDelta
  }
  if (patch.world.encounterDelta) {
    const [region, slot, state] = patch.world.encounterDelta
    result[region] = { ...world[region], [slot]: state }
    delete result.encounterDelta
  }
  return result
}

export function readState(before, message, id) {
  const w = message.patch ? readFrame(before, message.patch) : message.world
  if (message.patch?.v === 3 && message.ownDuel) w.players[id].duel = message.ownDuel
  if (message.hero) {
    w.players[id] =
      message.patch?.v === 2 && !message.hero.id ? { ...before.players[id], ...message.hero } : message.hero
    w.drops = message.drops ?? before.drops
  }
  return w
}

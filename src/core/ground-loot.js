// Use the authoritative simulation clock. The deadline travels with the item
// through saves and disconnects without changing its wire data every frame.
export const DROP_LIFETIME = 120

// Cache only a lower bound. Collection may remove the earliest item, in
// which case we make one harmless early scan. A replaced list has no cache.
const nextExpiry = new WeakMap()

export function placeGroundDrop(world, item) {
  // Dormant pages can be frozen. Give legacy items their first deadline
  // on activation, without editing the saved page or renewing timed loot.
  const drop = item.expiresAt === undefined ? { ...item, expiresAt: world.time + DROP_LIFETIME } : item
  if (drop.expiresAt <= world.time) return
  const { drops } = world
  // A returning owner may bring an earlier deadline into a running room.
  // Leave an unknown nonempty list uncached until its first scan.
  const previous = nextExpiry.get(drops)
  if (!drops.length || (previous !== undefined && drop.expiresAt < previous)) nextExpiry.set(drops, drop.expiresAt)
  drops.push(drop)
}

export function expireGroundDrops(world) {
  const { drops, time } = world
  if (!drops.length || nextExpiry.get(drops) > time) return
  // Preserve award order for pickup priority and the spare stack cap.
  let write = 0, earliest = Infinity
  for (const drop of drops) {
    if (drop.expiresAt <= time) continue
    if (drop.expiresAt < earliest) earliest = drop.expiresAt
    drops[write++] = drop
  }
  drops.length = write
  nextExpiry.set(drops, earliest)
}

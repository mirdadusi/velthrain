// Use the last world sample for both the ground label and the pickup hint.
// Only the simulation can remove an item. Legacy hosts omit the deadline.
export function lootLabel(drop, worldTime, text = drop.name) {
  const left = Math.ceil(drop.expiresAt - worldTime)
  return left > 0 && left <= 15 ? text + ' · ' + left + ' s' : text
}

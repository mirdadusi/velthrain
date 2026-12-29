import notices from '../i18n/en/notices.json' with { type: 'json' }

// Deadlines are absolute world seconds. Multiply only new public victories,
// never an old deadline loaded from a checkpoint or an abandoned attempt.
export const bossReturn = (w, delay) => w.time + delay * (w.publicRealm ? 4 : 1)

// A touch is participation in the current attack window, distinct from
// committed HP loss in the loot ledger. Weak keys bind both lifetimes to
// this encounter and connected hero. Never put identities on the wire.
const parties = new WeakMap()
const within = (boss, p) => (boss.x - p.x) ** 2 + (boss.z - p.z) ** 2 <= 25 ** 2

export function raidHit(w, boss, source, mages, power, events, eligible) {
  if (!source || source.hp <= 0 || !within(boss, source) || w.players[source.id] !== source) return 0
  let party = parties.get(boss)
  if (!party) parties.set(boss, party = new WeakMap())
  let touch = party.get(source)
  if (!touch) party.set(source, touch = { warnAt: 0 })
  touch.until = w.time + 12
  let count = 0
  for (const p of mages) {
    if (!(party.get(p)?.until > w.time) || p.hp <= 0 || !within(boss, p) || !eligible(p)) continue
    // Additional attackers help. Six contributors reach the scaling cap.
    if (++count === 6) break
  }
  const floor = count >= 3 ? 0 : Math.ceil(boss.maxHp * 0.4)
  // Never heal a wounded boss when someone leaves or a checkpoint resumes.
  const limit = Math.max(0, boss.hp - floor)
  const scaled = Math.max(1, Math.round(power / (1 + 0.52 * Math.max(0, count - 1))) - (boss.defense || 0))
  const value = Math.min(scaled, Math.max(1, Math.floor(boss.maxHp * 0.03)), limit)
  if (floor && value === limit && w.time >= touch.warnAt) {
    touch.warnAt = w.time + 6
    const messageId = 'notices.raidWard'
    events.push({ type: 'notice', id: source.id, x: source.x, z: source.z, messageId,
      message: notices[messageId].replace('{count}', count), params: { count } })
  }
  return value
}

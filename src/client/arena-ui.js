import { t as tr } from '../i18n/index.js'
import { arenaAt, inArena, localCourt, ring as cinder } from '../world/arena.js'
import { canTarget, sheltered } from '../core/open-combat.js'
import { isFighter } from '../core/siege.js'
import { clearShot } from '../world/land.js'
import { LIMIT } from '../world/places.js'
import { esc } from './expansion.js'
const seconds = (until, w) => Math.max(0, Math.ceil(until - w.time)) + 's'
const nearby = (w, p) =>
  Object.values(w.players).filter(
    (q) => p.id !== q.id && q.hp > 0 && Math.hypot(p.x - q.x, p.z - q.z) <= 15 && arenaAt(p) === arenaAt(q),
  )
const eligible = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) <= LIMIT
const allowed = (w, p, q, blocked) => canTarget(w, p, q) && !blocked?.(q.id)

// Selection is local. Only a paid-for spell can actually cause damage.
export function trackRivals(state, blocked) {
  const { world: w, me } = state, p = w.players[me]
  if (state.rival && !allowed(w, p, w.players[state.rival], blocked)) state.rival = null
  if (state.threat && (state.threat.until <= w.time ||
    !allowed(w, p, w.players[state.threat.id], blocked))) state.threat = null
}

export function rivalObjective(w, p, target, threat) {
  const q = target && w.players[target]
  if (q) return [tr('ring.targetDistance', { count: Math.ceil(Math.hypot(p.x - q.x, p.z - q.z)) }),
    q.safe > 0 || p.safe > 0 ? tr('ring.shielded') : !clearShot(p, q) ? tr('ring.cover') : tr('ring.clearTarget')]
  const attacker = threat && w.players[threat.id]
  if (attacker) return [tr('ring.attacked', { name: attacker.name }), tr('ring.answer')]
}

function openPanel(w, p, list, cmd, lore, rival, blocked) {
  if (isFighter(w, p)) return lore(tr('ring.siege'))
  if (sheltered(w, p)) return lore(tr('ring.ward'))
  const candidates = list.filter(q => allowed(w, p, q, blocked))
  const selection = candidates.map(q => cmd('rival:' + esc(q.id),
    tr('ring.target', { name: esc(q.name), level: q.level }), 'framed rivalChoice')).join('')
  return '<h3>' + tr('ring.worldPvp') + '</h3>' + lore(tr('ring.rules')) +
    (rival ? cmd('clearRival', tr('ring.clearTarget'), 'primary') : '') +
    (selection || lore(tr('ring.none')))
}

export function duelObjective(w, p) {
  const d = p.duel
  if (d) {
    const count =
      d.counterUntil > w.time
        ? tr('ring.counter', { time: seconds(d.counterUntil, w) })
        : d.guardUntil > w.time
        ? tr('ring.guard')
        : d.starts > w.time
        ? `${tr('ring.readyIn')} ` + seconds(d.starts, w)
        : tr('ring.timeLeft', { time: seconds(d.until, w) })
    const title =
      d.phase === 'received'
        ? `${tr('ring.challengedBy')} `
        : d.phase === 'sent'
        ? `${tr('ring.invited')} `
        : `${tr('ring.duel')} `
    return [title + d.name, d.phase === 'received' ? `${tr('ring.respond')} ` + seconds(d.until, w) : count]
  }
  const site = arenaAt(p)
  if (site) return [site.name, tr(site === cinder ? 'ring.duelsReturn' : 'ring.practiceDuels')]
  if (p.markUntil > w.time)
    return [`${tr('ring.cinderMark')} ` + seconds(p.markUntil, w), tr('ring.25Damage')]
}
export function duelKey(w, p, rival, blocked) {
  return [
    p.duel?.id,
    p.duel?.phase,
    p.markUntil > w.time,
    arenaAt(p)?.name,
    localCourt(p)?.name,
    eligible(p),
    rival,
    sheltered(w, p),
    ...nearby(w, p).map((q) => q.id + ':' + allowed(w, p, q, blocked)),
  ].join('/')
}
export function duelPanel(w, p, online, cmd, lore, rival, blocked) {
  const ring = arenaAt(p), court = localCourt(p),
    d = p.duel
  const terms = ring ? tr('ring.practiseFor90SecondsBothMages') : tr('ring.aFieldVictoryMarksTheWinner')
  const mark =
    p.markUntil > w.time
      ? `<p class="notice">${tr('ring.cinderMark25Damage')} ` +
        tr('ring.markTime', { time: seconds(p.markUntil, w) }) +
        '</p>'
      : ''
  const list = nearby(w, p)
  const open = online && !ring && d?.phase !== 'fight' ? openPanel(w, p, list, cmd, lore, rival, blocked) : ''
  if (d) {
    const name = esc(d.name)
    const head = '<h3>' + (ring ? tr('ring.practice') : tr('ring.fieldDuel')) + ' · ' + name + '</h3>'
    if (d.phase === 'fight')
      return (
        head +
        lore(tr('ring.yourMatchIsLiveYieldTo')) +
        lore(tr('ring.parry')) +
        cmd('resumeSteps', tr('ring.returnToDuel'), 'primary') +
        cmd('duel:yield:' + d.id, tr('ring.yieldDuel'))
      )
    return (
      head +
      lore(terms) +
      lore(tr('ring.parry')) +
      (d.phase === 'sent'
        ? lore(tr('ring.wait', { name })) + cmd('duel:decline:' + d.id, tr('ring.withdrawChallenge'))
        : cmd('duel:accept:' + d.id, tr('ring.acceptChallenge'), 'primary') +
          cmd('duel:decline:' + d.id, tr('ring.decline'))) + open
    )
  }
  const visit = court
    ? ring
      ? lore(tr('ring.walkOut'))
      : cmd('guide:practice', tr('ring.walkToCourt', { name: court.name }), 'framed')
    : ring
    ? cmd('duel:leave', tr('ring.returnToTheVale'), 'framed')
    : eligible(p)
    ? cmd('duel:enter', tr('ring.enterTheCinderRing'), 'primary')
    : lore(tr('ring.returnToTheOpenValeTo'))
  if (!ring && !eligible(p)) return mark + open + visit
  const opponents = !online
    ? lore(tr('ring.exploreSoloOrSignInTo'))
    : list.length
    ? list
        .map((q) =>
          cmd(
            'duel:ask:' + esc(q.id),
            `${tr('ring.challenge')} ` + esc(q.name) + ` ${tr('ring.lv')} ` + q.level,
            'framed',
          ),
        )
        .join('')
    : lore(tr('ring.noOtherMageWithin15M'))
  return (
    mark +
    open +
    (!ring ? lore(tr('ring.enterTogetherFromTheOpenVale')) + visit : '') +
    '<h3>' +
    (ring ? tr('ring.practiceDuels') : tr('ring.fieldDuels')) +
    '</h3>' +
    lore(terms) +
    lore(tr('ring.parry')) +
    opponents +
    (ring ? visit : '')
  )
}

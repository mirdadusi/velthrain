import { t } from '../i18n/index.js'
import { marchAt } from '../world/marches.js'
import { forkAt } from '../world/road-forks.js'

export function forkPlace(p) {
  const room = marchAt(p.x, p.z)
  return room && forkAt(room, p, 12)?.name
}

const routes = new WeakMap()
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// A worker reply replaces the steps array. followGuide consumes it from
// the front. Index by steps remaining so only the moving leg needs an
// updated length, including after several waypoints pass between frames.
function measure(room, steps) {
  const turns = []
  let mark, metres = 0
  for (let i = steps.length - 1; i >= 0; i--) {
    const next = forkAt(room, steps[i])
    if (next) {
      mark = next
      metres = 0
    } else if (mark) metres += distance(steps[i], steps[i+1])
    if (mark) turns[steps.length - i] = { mark, metres }
  }
  const route = { room, turns }
  routes.set(steps, route)
  return route
}

export function forkHint(p, guide) {
  if (!guide?.steps.length || guide.pending || p.hp <= 0 || p.combat > 0) return ''
  const room = marchAt(p.x, p.z)
  if (!room) return ''
  const { steps } = guide
  const route = routes.get(steps)
  const turn = (route?.room === room ? route : measure(room, steps)).turns[steps.length]
  if (!turn) return ''
  const metres = Math.round(distance(p, steps[0]) + turn.metres)
  if (metres !== turn.last) {
    const params = { name: turn.mark.name, metres }
    turn.label = turn.mark.kind === 'patrol' ? t('world.forkPatrol', params) : t('world.forkHunt', params)
    turn.last = metres
  }
  return turn.label
}

export function showFork(button, p, guide) {
  const label = forkHint(p, guide)
  let line = button.lastElementChild
  if (!label) {
    if (line.tagName === 'SMALL') line.remove()
    return
  }
  if (line.tagName !== 'SMALL') {
    line = document.createElement('small')
    button.append(line)
  }
  if (line.textContent !== label) line.textContent = label
}

import { t } from '../i18n/index.js'
import {
  regionalCurrent, regionalLocal, regionalReturn, regionalSchedule, regionalSite, regionalWindow,
} from '../core/regional-hunts.js'
import { tombGuide } from '../core/tombs.js'
import { marchAt, marches } from '../world/marches.js'
import { pathTo } from '../world/paths.js'

const duration = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
const opening = h => t('world.day') + ' ' + h.day + ' · ' + String(h.hour).padStart(2, '0') + ':00'
const opponent = h => h.name + ' ' + t('world.lv') + ' ' + h.level
const headline = h => h.land + ' · ' + opponent(h)
const next = h => t('world.regionalNext', { land: h.land, when: opening(h) })

// Measured gate walks, rounded up to seconds. A distant journal must never
// generate the other lands to find their routes. See regional-guide.test.js.
const gateTimes = [
  null, [151,150], [149,156], [150,164], [147,152], [148,151],
  [147,148], [160,141], [139,163], [162,156],
]
const forkTimes = [
  null, [301,91], [285,78], [266,67], [280,69], [294,87],
  [289,88], [298,87], [314,109], [290,65],
]
const gates = (w, h) => (w.regionalFork === h.index ? forkTimes : gateTimes)[h.index]
function gateLabel(w, h) {
  const [west, east] = gates(w, h)
  return t('world.regionalGates', { west: duration(west), east: duration(east) })
}
const siteLabel = (w, h, site) => site.place + ' · ' +
  t(w.regionalFork === h.index ? 'world.regionalFork' : 'world.regionalClearing')
const walkTime = route => route ? t('world.regionalETA', { time: duration(route.seconds) }) :
  t('world.regionalBlocked')
const rally = 60
function outlook(w, h, seconds) {
  if (!h.slain && h.seconds + (h.open ? 0 : regionalWindow) >= seconds + rally) return ''
  return ' · ' + t('world.regionalReturn', { land: h.land, when: opening(regionalReturn(w, h)) })
}

// Keep one estimate for a stationary reader. A walk request still goes
// through the worker and checks the hero's current position again.
let last
export function regionalApproach(p, site) {
  if (last && last.x === p.x && last.z === p.z && last.tx === site.x && last.tz === site.z) return last.route
  const path = pathTo(p, site, 16)
  let route
  if (path) {
    let tail = p, metres = 0
    for (const point of path) {
      metres += Math.hypot(point.x - tail.x, point.z - tail.z)
      tail = point
    }
    // The guide stops 16 m short. The 45 ms turn allowance matches the
    // rounded arrival times of all eighteen 100 ms steering trials.
    metres = Math.max(0, metres - 16)
    const seconds = Math.ceil(metres / 5.8 + Math.max(0, path.length - 1) * .045)
    route = { metres: Math.round(metres), seconds }
  }
  last = { x: p.x, z: p.z, tx: site.x, tz: site.z, route }
  return route
}

// Local memory only. Recheck a moving traveller at most every five world
// seconds. Keep one slot per land so crossing a border cannot repeat a toast.
const announced = new Map()
let checked
export function regionalReminder(w, p) {
  if (!p || p.hp <= 0 || p.combat > 0) return
  const room = marchAt(p.x, p.z)
  if (!room?.index) return
  if (checked && (w.time < checked.time || p.id !== checked.id)) announced.clear()
  else if (checked?.room === room && w.time < checked.time + 5) return
  checked = { time: w.time, room, id: p.id }
  const h = regionalLocal(w, room.index)
  if (h.open || h.seconds > 1200 || announced.get(room) === h.slot) return
  const route = regionalApproach(p, regionalSite(room, w))
  if (!route || h.seconds > route.seconds + rally || h.seconds + regionalWindow <= route.seconds) return
  announced.set(room, h.slot)
  return [headline(h), walkTime(route) + ' · ' + regionalTime(h)]
}

export function regionalTime(h) {
  if (h.slain) return t('world.regionalCleared')
  return t(h.open ? 'world.regionalCloses' : 'world.regionalOpens', { time: duration(h.seconds) })
}

export function regionalArrival(w, goal) {
  const h = regionalLocal(w, goal.regionalGuide)
  return regionalTime(h) + (h.slain ? outlook(w, h, 0) : ' · ' + t('world.regionalStand'))
}

// Clearing the guide also invalidates a pending path worker reply.
export function retireForkWalk(state) {
  const fork = state.guide?.goal?.regionalFork
  if (fork && fork !== state.world.regionalFork) {
    state.guide = null
    return t('world.regionalMove')
  }
}

// Plan a journey with just the shared clock and the names of the nine roads.
// Looking at future hunts must not survey roads, load terrain or spawn actors.
function timetable(w, rows) {
  return rows.map(h => '<li><span>' + opening(h) + '</span><span><b>' + headline(h) +
    '</b><small>' + marches[h.index].name + '</small><small>' + gateLabel(w, h) + '</small></span></li>').join('')
}

function currentTrip(w, p, h) {
  const room = p && marchAt(p.x, p.z)
  if (!room?.index) return gateLabel(w, h) + outlook(w, h, Math.max(...gates(w, h)))
  const local = room.index === h.index ? h : regionalLocal(w, room.index)
  const site = regionalSite(room, w), route = regionalApproach(p, site)
  return (local === h ? '' : local.land + ' · ' + regionalTime(local) + ' · ') +
    siteLabel(w, local, site) + ' · ' + estimate(w, local, route)
}

export function regionalJournal(w, p) {
  const rows = regionalSchedule(w), h = rows[0]
  return `<section class="regionalBook">
    <div><b>${t('world.regionalHunt')}</b><span id="regionalTime">${regionalTime(h)}</span></div>
    <strong id="regionalLead">${headline(h)}</strong>
    <small id="regionalTrip">${currentTrip(w, p, h)}</small>
    <small id="regionalNext">${next(rows[1])}</small>
    <details><summary>${t('world.regionalCalendar')}</summary>
      <small>${t('world.regionalRules')}</small>
      <ol id="regionalTimes" data-slot="${h.slot}" data-fork="${w.regionalFork ?? ''}">${timetable(w, rows)}</ol>
      <small>${t('world.regionalExplore')}</small>
      <button class="framed" data-do="worldAtlas">${t('map.folio')}</button>
    </details>
  </section>`
}

const localTime = h => opening(h) + ' · ' + regionalTime(h)
const walkLabel = route => t('world.regionalHunt') + (route ? ' · ' + route.metres + ' m' : '')
const estimate = (w, h, route) => walkTime(route) + outlook(w, h, route?.seconds ?? Infinity)

export function regionalWalk(w, p, room, site) {
  const h = regionalLocal(w, room.index)
  const route = regionalApproach(p, site)
  return `<button class="regionalWalk" data-do="guide:regional" ${p.combat > 0 || !route ? 'disabled' : ''}>
    <b id="regionalWalkLabel">${walkLabel(route)}</b>
    <span id="regionalOpponent">${opponent(h)}</span>
    <small id="regionalPlace">${siteLabel(w, h, site)}</small>
    <small id="regionalLocal">${localTime(h)}</small>
    <small id="regionalEstimate">${estimate(w, h, route)}</small>
  </button>`
}

function tombStatus(g) {
  if (g.seconds) return t('world.guardianReturns', { time: duration(g.seconds) })
  if (g.active) return t('world.guardianAwake')
  if (g.count === 5) return t('world.guardianApproach')
  return t('world.guardianSeals', { count: g.count })
}

export function tombNotice(w, room) {
  const g = tombGuide(w, room)
  return `<section class="tombNotice">
    <b>${opponent(g)}</b>
    <span id="tombProgress">${tombStatus(g)}</span>
    <small>${t('world.guardianRule')}</small>
  </section>`
}

function change(el, value) {
  if (el.textContent !== value) el.textContent = value
}

// Refresh text in place so a live host can advance across the boundary
// without closing the timetable or moving focus away from a walk button.
export function updateRegionalJournal(w, p) {
  const list = document.getElementById('regionalTimes')
  const h = regionalCurrent(w)
  change(document.getElementById('regionalTime'), regionalTime(h))
  change(document.getElementById('regionalTrip'), currentTrip(w, p, h))
  const fork = String(w.regionalFork ?? '')
  if (list.dataset.slot === String(h.slot) && list.dataset.fork === fork) return
  const rows = regionalSchedule(w)
  list.dataset.slot = h.slot
  list.dataset.fork = fork
  list.innerHTML = timetable(w, rows)
  change(document.getElementById('regionalLead'), headline(h))
  change(document.getElementById('regionalNext'), next(rows[1]))
}

export function updateEncounterMap(w, room, p) {
  if (room?.crypt) {
    const status = document.getElementById('tombProgress')
    if (status) change(status, tombStatus(tombGuide(w, room)))
  } else if (room?.march && room.index) {
    const status = document.getElementById('regionalLocal')
    if (status) {
      const h = regionalLocal(w, room.index)
      change(status, localTime(h))
      change(document.getElementById('regionalOpponent'), opponent(h))
      if (p) {
        const site = regionalSite(room, w), route = regionalApproach(p, site)
        change(document.getElementById('regionalWalkLabel'), walkLabel(route))
        change(document.getElementById('regionalPlace'), siteLabel(w, h, site))
        change(document.getElementById('regionalEstimate'), estimate(w, h, route))
        status.parentElement.disabled = p.combat > 0 || !route
      }
    }
  }
}

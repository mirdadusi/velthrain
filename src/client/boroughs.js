import { marchGates } from '../world/march-gates.js'
import { t } from '../i18n/index.js'
import { districtAtX, districts, gateNear, localShop, wardExit, wardPlan } from '../world/boroughs.js'
import { necropolis } from '../world/necropolis.js'
import { expeditionAt } from '../expeditions/regions.js'
import { tombNotice } from './regional-guide.js'

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const gate = room => ({ x: room.x, z: room.z, name: room.name, action: 'cross:' + room.id,
  accent: room.color, kind: 'door', range: 1.6, label: [0, -1.65] })
export const band = room => t('world.packBand', { from: room.minLevel, to: room.minLevel + 4 })

// Do not suggest jumping between expeditions. Each gate is reached on foot
// from the original district and returns to the same point in that district.
export function regionGates(p, town = -1) {
  const trip = expeditionAt(p.x)
  if (trip?.zone > 0) return []
  if (trip) return districts.filter(r => !r.crypt && expeditionAt(r.x) === trip)
  if (districtAtX(p.x)) return []
  if (town === 0 || town === 1) return [districts[town * 2]]
  return districts.slice(0, 3).filter(r => !r.crypt && near(p, r) < 33)
}

export function wardPoints(room) {
  const plan = room.crypt ? necropolis(room.index) : wardPlan(room)
  const points = [{ x: room.cx, z: room.entryZ, range: 1.55, name: room.back,
    kind: 'home', accent: '#ffe6ad', label: [0, -1.7], action: 'exit' }]
  if (!room.crypt) {
    points.push({ ...room.market, name: t('world.villageMarket'), kind: 'village', range: 2,
      accent: '#ffd084', label: [0, 1.75], action: 'shop' }, gate(districts[room.id + 1]))
  }
  const names = room.crypt ? ['frontVault', 'westVault', 'eastVault', 'lastVault'] : ['westPack', 'eastPack']
  for (const [i, camp] of plan.camps.entries()) {
    points.push({ x: room.cx + camp.x, z: camp.z, kind: 'seal', accent: '#ff986c', range: 2,
      name: t('world.' + names[i]), label: [0, i === 3 ? 1.7 : -1.7] })
  }
  if (!room.crypt) {
    const road = marchGates[room.index][0]
    points.push({ ...road, kind: 'door', accent: '#a4e2cb', label: [4.1, 0], range: 1.6 })
  }
  return points
}
export function wardGoal(p, id) {
  const room = districtAtX(p.x)
  if (room && id.startsWith('ward')) return wardPoints(room)[Number(id.slice(4))]
  if (id.startsWith('gate')) {
    const d = districts[Number(id.slice(4))]
    if (d && !d.crypt) return gate(d)
  }
}
export function route(point, id, action, detail, lock) {
  return '<button class="wayRoute" style="--way:' + point.accent + '" data-do="' +
    (action || 'guide:' + id) + '"' + (lock ? ' disabled' : '') + '><span>' +
    (action ? '◆' : '◇') + '</span><b>' + point.name + '<small>' + detail + '</small></b></button>'
}
export function gateRoutes(p, town) {
  return regionGates(p, town).map(d => {
    const enter = gateNear(p, d)
    const distant = near(p,d) > 160
    const hint = enter ? t('world.enter') : distant ? t('world.reachTown', { town: d.settlement }) : t('world.walkGate')
    return route(gate(d), 'gate' + d.id, enter && 'cross:' + d.id, hint + ' · ' + band(d), distant || p.combat > 0)
  }).join('')
}
export function wardRoutes(p, room, w) {
  const body = wardPoints(room).map((point, i) => {
    const here = point.action === 'shop' ? localShop(p) >= 0 :
      point.action === 'exit' ? wardExit(p, room) : point.action && gateNear(p, point)
    const hint = here ? point.action === 'shop' ? t('world.villageMarket') :
      point.action === 'exit' ? t('world.exit') : t('world.enter') :
      point.action?.startsWith('march:') ? t('map.roadGate') :
      point.action ? t('world.walkGate') : band(room)
    return route(point, 'ward' + i, here && point.action, hint, p.combat > 0)
  }).join('')
  return '<h3>' + room.settlement + ' · ' + room.name + '</h3>' +
    (room.crypt ? tombNotice(w, room) : '') + body +
    '<p>' + t('world.packKey') + '</p><button class="framed" data-do="scrolls">' + t('world.travelScrolls') + '</button>'
}

// Draw directly from the room and collision data. No separate bitmap to go stale.
export function wardChart(ctx, room, x, z, unit) {
  ctx.save()
  ctx.translate(x, z)
  ctx.scale(unit, unit)
  function rect(x, z, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x - w / 2, z - h / 2, w, h)
  }
  if (room.crypt) {
    const plan = necropolis(room.index)
    for (const r of plan.rects) rect(r.x, r.z, 2*r.halfX, 2*r.halfZ, '#526168')
    for (const r of plan.edges) rect(r.x, r.z, 2*r.halfX, 2*r.halfZ, '#ae9b7e')
    for (const r of plan.fixtures) rect(r.x, r.z, 2*r.halfX, 2*r.halfZ, '#282a35')
  } else {
    const plan = wardPlan(room)
    rect(0,0,234,148,'#394d44')
    rect(0,0,120,134,'#66584c')
    for (const r of plan.roads) rect(r.x,r.z,r.w,r.d,'#a08c6b')
    for (const r of plan.walls) {
      if (r.halfX) rect(r.x,r.z,2*r.halfX,2*r.halfZ,'#29222a')
      else rect(r.x,r.z,3,3,'#21342e')
    }
    for (const b of plan.buildings)
      rect(b.x,b.z,b.width-1,b.depth-1,b.style === 'chapel' ? room.color : '#695b60')
  }
  ctx.restore()
}

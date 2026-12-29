import { districts, districtAtX } from './boroughs.js'
import { frontiers, marches, marchAt, marchPlan } from './marches.js'

// Both sides have their own wire ID. Recompute the nearest end at the
// time of a request, so a client cannot redirect a pending crossing.
export const marchGates = districts.filter(r => r.market).map(ward => {
  const room = marches[ward.index >> 1]
  const side = ward.index % 2, n = ward.index * 2
  const road = { x: room.cx + (side ? 680 : -680), z: room.cz }
  const arch = { x: ward.cx, z: -42 }
  return [
    { ...arch, name: room.name, action: 'march:' + n, color: room.color, to: road },
    { ...road, name: ward.name, action: 'march:' + (n + 1), color: ward.color, to: arch },
  ]
})
export const marchActions = new Set(marchGates.flat().map(g => g.action))

const piers = marches.map(room => frontiers(room).filter(edge => edge.sea).map(edge => {
  const landing = frontiers(edge.to).find(f => f.id === edge.id)
  marchActions.add(edge.action)
  return {
    x:room.cx + edge.x, z:room.cz + edge.z, name:edge.to.land, sea:true,
    action:edge.action, color:edge.to.color, passage:edge.name,
    to:{x:edge.to.cx + landing.x, z:edge.to.cz + landing.z},
  }
}))

export function roadSign(p, range = 3.5) {
  const ward = districtAtX(p.x)
  const room = !ward && marchAt(p.x, p.z)
  const gate = ward?.market ? marchGates[ward.index][0] :
    room && marchGates[room.index * 2 + Number(p.x > room.cx)][1]
  if (gate && (gate.x - p.x) ** 2 + (gate.z - p.z) ** 2 <= range ** 2) return gate
  if (room) return piers[room.index].find(port => (port.x-p.x)**2 + (port.z-p.z)**2 <= range**2)
}
export function marchDoor(p) {
  const gate = roadSign(p)
  if (gate) return { action: gate.action, name: gate.name, ...gate.to }
}

export function marchVillage(x, z, range) {
  const room = marchAt(x, z)
  if (!room) return
  const local = x - room.cx
  const plan = marchPlan(room)
  const near = v => (v.x - local) ** 2 + (room.cz + v.z - z) ** 2 <= range ** 2
  return plan.villages.find(near) ?? plan.outposts.find(near)
}
export const marchShop = p => marchVillage(p.x, p.z, 5)?.stock ?? -1

import { marchAt, marches, overland } from '../../world/marches.js'
import { expeditionAt, expeditions } from '../../expeditions/regions.js'
import { districtAtX, districts } from '../../world/boroughs.js'
import { continents } from './crossings.js'
import { shores } from './far-shores.js'
import { horizons } from './new-horizons.js'

// Only the outer room of a campaign is a crossing. Its x,z is the actual
// boarding point on the previous shore, cx,entryZ the landing on this one.
const coasts = expeditions.filter(room => room.zone === 0)
const books = new Map([...continents, ...shores, ...horizons].map(book => [book.name.toLowerCase(), book]))

export function landFor(p) {
  return (districtAtX(p.x) ?? marchAt(p.x, p.z))?.land.toLowerCase() ?? expeditionAt(p.x)?.key ?? 'vale'
}

export const lands = [{ key: 'vale', name: 'Ashen Vale' }, ...coasts].map(({ key, name }) => {
  const wards = districts.filter(d => !d.crypt && d.land.toLowerCase() === key)
  const book = books.get(key)
  return {
    key, name, wards, color: wards[0].color,
    stops: book?.areas ?? book?.stops ?? [],
    quest: book?.quest, climate: book?.climate,
  }
})

const outgoing = new Map(lands.map(land => [land.key, []]))
export const links = coasts.map(room => {
  const { key: to, x, z, cx, entryZ } = room
  const from = landFor(room)
  const { origin: name, areas, stops } = books.get(to)
  const arrival = (areas ?? stops)[0].name
  const outward = Object.freeze({ from, to, name, arrival, x, z })
  const back = Object.freeze({ from: to, to: from, name: arrival, arrival: name, x: cx, z: entryZ })
  outgoing.get(from).push(outward)
  outgoing.get(to).push(back)
  return outward
})

// Every passage counts as one crossing. The illustrated distances on the
// chart do not affect the route. Looking up a trip never issues a command.
export function itinerary(from, to) {
  if (from === to || !outgoing.has(from) || !outgoing.has(to)) return []
  const routes = new Map([[from, []]])
  for (const [land, route] of routes) {
    for (const leg of outgoing.get(land)) {
      if (routes.has(leg.to)) continue
      const next = [...route, leg]
      if (leg.to === to) return next
      routes.set(leg.to, next)
    }
  }
  return []
}

// Campaign transport and the living road network are separate choices.
// The departure coordinates are real positions on the sender's shore.
export function marineItinerary(from,to) {
  let here = marches.find(m => m.key === from)
  return overland(here,marches.find(m => m.key === to)).map(edge => {
    const step = { from:here.key, to:edge.to.key, id:edge.id, name:edge.name, sea:edge.sea,
      x:here.cx + edge.x, z:here.cz + edge.z }
    here = edge.to
    return step
  })
}

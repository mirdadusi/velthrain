import { marchPlan } from './marches.js'

// Distance along a hunting branch from its junction. For the four central
// legs negative selects north, positive south. On the outer loop always
// take the middle fork clockwise from each village. These surveyed offsets
// keep both homes 30–33 m from trade roads even around the tight bends.
const routes = [
  [-31,  38, 31, -34, 34, 32, 32, 34, 32, 33, 43, 32], // Vale
  [ 34, -31, 43, -43],                                  // Eirn
  [ 31,  31, 35, -31, 31, 31, 36, 32, 31, 31, 33, 32], // Orsava
  [-31, -31, 54, -47, 31, 31, 31, 31, 31, 31, 31, 34], // Norrveil
  [ 36,  37, 32, -31, 33, 44, 37, 35, 32, 31, 32, 31], // Selka
  [-34, -36, 39, -37, 36, 34, 34, 31, 31, 31, 35, 31], // Dhoram
  [ 32,  35,-32, -35, 31, 32, 31, 33, 31, 44, 31, 31], // Lethra
  [-31, -40, 35, -32, 31, 31, 31, 31, 31, 32, 31, 31], // Avara
  [-44,  34, 46, -31, 39, 31, 31, 34, 36, 31, 31, 31], // Mireth
  [ 31, -42, 40, -51],                                  // Othrys
]
const cache = new Map()
const centralLevels = [0, 2, 1, 3]

export function roadPatrols(room) {
  if (cache.has(room)) return cache.get(room)
  const { trails, circuit } = marchPlan(room)
  const patrols = routes[room.index].map((depth, i) => {
    const outer = i >= 4
    const trail = outer ? circuit[4*(i-4)+1] : trails[2*i+Number(depth>0)]
    const [fork, bend] = trail
    const camp = trail.at(-1)
    // Both deltas are integers. Use one square root so the persisted
    // home and turnaround point agree across JS engines on reload.
    const length = Math.sqrt((bend.x-fork.x)**2 + (bend.z-fork.z)**2)
    const dx = (bend.x-fork.x)/length, dz = (bend.z-fork.z)/length
    return {
      x: room.cx + fork.x + Math.abs(depth)*dx,
      z: room.cz + fork.z + Math.abs(depth)*dz,
      name: camp.name, minLevel: camp.minLevel + (outer ? i%4 : centralLevels[i]),
      outer, dx, dz,
    }
  })
  cache.set(room, patrols)
  return patrols
}

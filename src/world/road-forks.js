import { marchPlan } from './marches.js'
import { roadPatrols } from './road-patrols.js'

// Local scenery and the walking cue share exact survey points. The closest
// two turns in a land are over 302 m apart, so their 3 × 3 cells cannot
// overlap (even the diagonal is under 272 m). No per-frame road search.
const grids = new Map()
const cell = (x, z) => Math.floor(x / 64) * 256 + Math.floor(z / 64)

function survey(room) {
  const { trails, roads, circuit, hunts } = marchPlan(room)
  const patrols = new Set(roadPatrols(room).map(p => p.name))
  const grid = new Map()
  function sign(trail, road, kind) {
    const [fork, bend] = trail
    // Reflect the timber onto the wider verge of an oblique junction.
    // Project the post onto both outgoing road directions. The smaller
    // of the two maximum projections gives more space to the traveller.
    const yaw = Math.atan2(bend.x - fork.x, bend.z - fork.z)
    const i = road.indexOf(fork)
    function reach(side) {
      const x = 8*Math.sin(yaw) + side*3.2*Math.cos(yaw)
      const z = 8*Math.cos(yaw) - side*3.2*Math.sin(yaw)
      const along = p => {
        const dx = p.x - fork.x, dz = p.z - fork.z
        return (dx*x + dz*z) / Math.hypot(dx, dz)
      }
      return Math.max(along(road[i-1]), along(road[i+1]))
    }
    const mark = {
      x: room.cx + fork.x, z: room.cz + fork.z, kind, name: trail.at(-1).name,
      yaw, side: reach(1) < reach(-1) ? 1 : -1,
    }
    const centre = cell(mark.x, mark.z)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) grid.set(centre + i*256 + j, mark)
  }
  for (const trail of trails) if (patrols.has(trail.at(-1).name)) sign(trail, roads[0], 'patrol')
  // Each leg stores the three trails followed by the village road.
  for (const [i, camp] of hunts.entries()) {
    const leg = Math.floor(i/3)*4
    sign(circuit[leg + i%3], circuit[leg + 3], patrols.has(camp.name) ? 'patrol' : i%3 === 0 ? 'cart' : 'cairn')
  }
  grids.set(room, grid)
  return grid
}

export function forkAt(room, p, radius = 0) {
  const mark = (grids.get(room) ?? survey(room)).get(cell(p.x, p.z))
  if (mark && (p.x - mark.x)**2 + (p.z - mark.z)**2 <= radius**2) return mark
}

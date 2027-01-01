import { practiceSite } from './practice-sites.js'
import { outerRoads } from './frontier-roads.js'
import { districts } from './boroughs.js'

// West to east. The elevations, grove density, villages, bends and hunting
// grounds belong to each province. The first four camps use the western band.
// Preserve this order. A checkpoint keeps both positions and pack indices.
const provinces = [
  ['The Wold of Lanterns', 13, 184, [-135, 85, 140],
    ['Rowan End', 'Brockford', 'Heather Cross'],
    ['Harrow Dell', 'Foxfire Moor', 'The Thorn Kilns', 'Fallow Wood',
      'The Tarnished Oaks', 'Widow Hill', 'Abbey Downs', 'The Red Furrows']],
  ['Saltwind Strand', 10, 106, [110, 165, -130],
    ['Hookhaven', 'Netters’ Rest', 'Driftwick'],
    ['Gannet Hill', 'Brine Pots', 'Saltwind Downs', 'Ropewalk Rise',
      'The Lobster Beds', 'Fogbound Beacon', 'Hullbreaker Shelf', 'Old Pearl Road']],
  ['The Copper Waste', 16, 90, [45, -160, 90],
    ['Ocher Well', 'Glassford', 'Emberwash'],
    ['Dry Furnace', 'Ash Mounds', 'Broken Amphora', 'Dune of Teeth',
      'The Sulphur Fan', 'Sunburnt Court', 'Painted Mesa', 'Flint Steps']],
  ['Boreal Reach', 22, 147, [-110, -155, 160],
    ['Birch Cradle', 'Winterholt', 'Pinewake'],
    ['Hoarfrost Pines', 'Lost Moraine', 'Ivory Spur', 'White Hearths',
      'Old Whale Road', 'Snowblind Hollow', 'Needle Tarn', 'Cold Cairn']],
  ['The Alder Delta', 9, 220, [150, -105, 35],
    ['Sedgebridge', 'Tern Mill', 'Lockmere'],
    ['Upper Weirs', 'Drowned Pens', 'Three Rushes', 'The Sluices',
      'Alder Knoll', 'Pike Fen', 'Blackwater Cut', 'The Empty Nets']],
  ['Riven Crags', 24, 95, [-170, 40, -120],
    ['Winchford', 'Bellstone', 'Cinder Shelf'],
    ['The Split Anvil', 'Iron Teeth', 'Empty Quarries', 'Chimney Hill',
      'The Red Fault', 'Broken Flue', 'Abandoned Incline', 'The Tailing Pits']],
  ['The Silver Divide', 15, 112, [80, -130, -70],
    ['Moonwell', 'Rimeglass', 'Silverwick'],
    ['Opal Scar', 'Blind Dial', 'The Waning Fields', 'The Mirror Pools',
      'The Starry Shelf', 'Vesper Rock', 'The Selenite Vein', 'Cold Orrery']],
  ['Kitegrass Downs', 12, 104, [-70, 165, -40],
    ['Thistle Fold', 'Windpost', 'Longacre'],
    ['Broken Pennant', 'Old Guy Ropes', 'The Lost Herd', 'Feather Rise',
      'Lantern Pasture', 'Jackal Plain', 'Thirteen Tents', 'The Kite Graves']],
  ['The Mosswater Basin', 9, 230, [160, 55, -170],
    ['Rushbank', 'Yewford', 'Lower Willow'],
    ['Peat Cuttings', 'The Sunk Orchard', 'Black Reed Pool', 'Cypress Scar',
      'Willow Teeth', 'Rotten Walk', 'Sunless Roots', 'Hanging Moss']],
  ['The Scarp of Crowns', 25, 98, [65, -175, 140],
    ['Chalkford', 'Anchor Hill', 'Parapet End'],
    ['Red Shale', 'Tilted Survey', 'The Split Compass', 'The Hanging Yard',
      'Lean Pinnacle', 'The Lost Engines', 'Fossil Gate', 'Starfall Scar']],
]

// Catacombs of the Axis end at 22,222. Leave clearance for their walls
// and the western boundary of the first province.
// The return glyph stays on the road. Its monument rises behind the
// arrival point, beyond the full orbit of the default camera.
export const monumentX = x => x + Math.sign(x) * 22
// Contiguous physical coordinates. Catalogue order remains the save ID.
// 0.39's disjoint X bands are reserved for the migration in geography.js.
const cells = [[0,0],[-2.5,0],[0,1],[0,-1],[-1,1],[1,1],[1,-1],[1,0],[2,0],[3.5,1]]
const origin = 75000, span = 6500, depth = 4560
export const marches = provinces.map(([name], index) => {
  const { land, tint, color } = districts[index * 4]
  const [col,row] = cells[index], cx = origin + col*span, cz = row*depth
  const island = !Number.isInteger(col)
  return { land, key: land.toLowerCase(), name, index, tint, color, cx, cz,
    halfWidth: island ? 800 : span/2, halfDepth: island ? 540 : depth/2,
    entryZ: cz, march: true, island }
})

// East and south own each shared line. The two ferries' island regions
// retain their old footprint, with open sea between them and the mainland.
const west = origin - 1.5*span, north = -1.5*depth
const coast = marches[1].cx-marches[1].halfWidth
const rows = []
for (const room of marches) if (!room.island) {
  const row = rows[1+room.cz/depth] ??= []
  row[1+(room.cx-origin)/span] = room
}
export function marchAt(x, z = 0) {
  if (x < west || x >= west+4*span) {
    if (x < coast) return
    const island = x < west ? marches[1] : marches[9]
    if (x >= island.cx-island.halfWidth && x < island.cx+island.halfWidth &&
        z >= island.cz-island.halfDepth && z < island.cz+island.halfDepth) return island
    return
  }
  return rows[Math.floor((z-north)/depth)]?.[Math.floor((x-west)/span)]
}

const borders = marches.map(() => [])
export const frontiers = room => borders[room.index]
function link(i, j, name, coast) {
  const a = marches[i], b = marches[j], id = a.key + '-' + b.key
  const side = (room,to,dir) => {
    const dx = coast ? coast[dir] : Math.sign(to.cx-room.cx)
    const dz = coast ? 0 : Math.sign(to.cz-room.cz)
    const x = dx*(room.halfWidth - (coast ? 2 : 0)), z = dz*room.halfDepth
    const action = coast ? 'ferry:' + room.index + ':' + to.index : undefined
    frontiers(room).push({ id, name, to, dx, dz, x, z, action, sea: !!coast })
  }
  side(a,b,0)
  side(b,a,1)
}
link(0,3,'Hoarfrost Pass')
link(0,7,'The Lantern Way')
link(0,2,'Copper Cut')
link(3,6,'Rimegate')
link(6,7,'Moonrise Pass')
link(7,8,'Willow Causeway')
link(7,5,'Cinder Pass')
link(2,4,'The Rush Bridge')
link(2,5,'Anvil Road')
link(0,1,'Lantern Sound',[-1,1])
link(1,4,'The Reed Ferry',[-1,-1])
link(8,9,'The Chalk Passage',[1,-1])

// Small spatial buckets hold only the features influencing a given point.
// Heights and actor footprints use different radii.
const bucket = (x, z) => Math.floor(x / 32) * 256 + Math.floor(z / 32)
function insert(grid, item, x0, z0, x1, z1) {
  for (let i = Math.floor(x0 / 32); i <= Math.floor(x1 / 32); i++)
    for (let j = Math.floor(z0 / 32); j <= Math.floor(z1 / 32); j++) {
      const k = i * 256 + j
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(item)
    }
}
// An atlas needs the roads but no terrain cells. Store one row span
// per segment in each affected column, preserving survey order. Resolve
// the same 32 m cells on demand in a 1,024 m window. Consumers finish
// reading a cell before the next query can reuse its slot.
function roadGrades() {
  const columns = new Map(), slots = []
  return {
    add(segment) {
      const { a, b, radius } = segment, margin = radius + 85
      const first = Math.floor((Math.min(a.x,b.x)-margin)/32)
      const last = Math.floor((Math.max(a.x,b.x)+margin)/32)
      const span = { segment, lo: Math.floor((Math.min(a.z,b.z)-margin)/32),
        hi: Math.floor((Math.max(a.z,b.z)+margin)/32) }
      for (let i=first; i<=last; i++) {
        if (!columns.has(i)) columns.set(i,[])
        columns.get(i).push(span)
      }
    },
    at(x,z,scratch) {
      const i = Math.floor(x/32), j = Math.floor(z/32)
      const key = i*256+j, index = (i&31)*32+(j&31)
      const slot = scratch ?? (slots[index] ??= {items:[]})
      if (slot.key === key) return slot.items
      slot.key = key
      slot.items.length = 0
      const column = columns.get(i)
      if (column) for (const span of column)
        if (j>=span.lo && j<=span.hi) slot.items.push(span.segment)
      return slot.items
    },
    get size() { return slots.filter(Boolean).length },
  }
}
const sq = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
function distance2(segment, x, z) {
  const u = x - segment.x, v = z - segment.z
  const t = Math.max(0, Math.min(1, (u * segment.dx + v * segment.dz) * segment.inv))
  return (u - t * segment.dx) ** 2 + (v - t * segment.dz) ** 2
}
// Check beyond the current cell. A tree just outside it can still
// close the escape route between two boulders.
function crowded(collision,p) {
  const centre = bucket(p.x,p.z)
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
    const near=collision.get(centre+i*256+j)
    if (near) for (const w of near) if (sq(w,p)<(w.r+p.r+6)**2) return true
  }
  return false
}
const cache = new Map()

function survey(room) {
  const { index } = room
  const [, relief, treesWanted, bends, names, hunts] = provinces[index]
  let seed = 7949 + index * 107
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const vary = (n) => Math.round((random() * 2 - 1) * n)
  const gates = [{ x: -680, z: 0 }, { x: 680, z: 0 }]
  const villages = names.map((name, i) => ({
    name, x: (i - 1) * 338 + vary(27), z: bends[i], stock: (i + index) % 2,
  }))
  const camps = [], roads = [], trails = [], segments = [], grading = roadGrades()
  function grade(a, b, radius) {
    const dx = b.x - a.x, dz = b.z - a.z
    const segment = { a, b, x: a.x, z: a.z, dx, dz, inv: a === b ? 0 : 1 / (dx*dx + dz*dz), radius }
    if (a !== b) segments.push(segment)
    grading.add(segment)
  }

  const towns = [gates[0], ...villages, gates[1]]
  const highway = [gates[0]]
  roads.push(highway)
  for (let i = 0; i < 4; i++) {
    const a = towns[i], b = towns[i + 1]
    const fork = { x: Math.round((a.x + b.x)/2) + vary(28), z: Math.round((a.z + b.z)/2) + vary(55) }
    highway.push({ x: a.x + 52, z: a.z }, fork, { x: b.x - 52, z: b.z }, b)
    for (const sign of [-1, 1]) {
      const n = camps.length
      const x = fork.x + vary(90), z = sign * (380 + vary(65))
      const camp = { x, z, name: hunts[n], minLevel: 1 + index * 10 + (i >= 2 ? 5 : 0) }
      camps.push(camp)
      const elbow = { x: Math.round((fork.x + x) / 2) + vary(48), z: Math.round((z + fork.z) / 2) }
      const end = (i + index + Number(sign > 0)) % 2 ? { x, z: z - sign * 52 } : camp
      roads.push([fork, elbow, end])
      // A faint footpath continues beyond every second marked trail.
      trails.push(end === camp ? [fork, elbow, camp] : [fork, elbow, end, camp])
    }
  }
  for (const point of [...gates, ...camps]) grade(point, point, 32)
  for (const village of villages) grade(village, village, 68)
  for (const road of roads) for (let i = 1; i < road.length; i++) grade(road[i-1], road[i], 20)

  const buildings = [], trees = [], rocks = [], walls = [], collision = new Map()
  function wall(w) {
    walls.push(w)
    const rx = (w.halfX || 0) + w.r + 1, rz = (w.halfZ || 0) + w.r + 1
    insert(collision, w, w.x - rx, w.z - rz, w.x + rx, w.z + rz)
  }
  for (const gate of gates) for (const z of [-14, 14])
    wall({ x: monumentX(gate.x), z, halfX: 0.7, halfZ: 0.5, r: 0.05 })
  for (const [i, v] of villages.entries()) {
    wall({ x: v.x, z: v.z - 7, halfX: 3, halfZ: 1.5, r: 0.05 })
    const variant = (i + index) % 3
    for (const side of [-1, 1]) for (const column of [-2, -1, 0, 1, 2]) {
      if (!column && (side < 0 || !variant)) continue
      const x = v.x + column * 17, z = v.z + side * (17 + vary(3))
      const style = column === -2 && side > 0 ? 'tower' : !column ? 'chapel' :
        column === variant - 1 && side < 0 ? 'hall' : 'gable'
      const width = 10 + vary(2), depth = 11 + vary(2)
      const storeys = style === 'tower' ? 3 : random() > 0.48 ? 2 : 1
      buildings.push({ x, z, width, depth, storeys, style })
      wall({ x, z, halfX: width / 2, halfZ: depth / 2, r: 0.06 })
    }
  }
  // Grow in small groups along the shoulders of the road, leaving the
  // centre open for movement, returning patrols and long spell trajectories.
  function scatter(list, count, stone) {
    let cx, cz
    for (let i = 0; i < count * 8 && list.length < count; i++) {
      if (i % 5 === 0) { cx = vary(744); cz = vary(484) }
      const p = { x: cx + vary(34), z: cz + vary(34), r: stone ? 1.3 + random()*2.2 : 0.4 + random()*0.35 }
      if (towns.some(v => sq(v, p) < 60**2) || camps.some(c => sq(c, p) < 42**2) ||
          segments.some(s => distance2(s, p.x, p.z) < 17**2) ||
          walls.some(w => sq(w, p) < (w.r + p.r + 6)**2)) continue
      list.push(p)
      wall(p)
    }
  }
  scatter(trees, treesWanted, false)
  scatter(rocks, 36 + Math.floor(relief * 1.6), true)
  const { outposts, hunts:outerHunts, extensions, circuit } =
    outerRoads(room,frontiers(room),gates,highway,villages)
  for (const v of outposts) {
    grade(v,v,64)
    wall({ x:v.x+v.stallX, z:v.z-7, halfX:3, halfZ:1.5, r:0.05 })
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const x=v.x+24*sx, z=v.z+21*sz, width=11+vary(2), depth=12+vary(2)
      const style = sx>0 ? (sz>0 ? 'hall' : 'tower') : 'gable'
      buildings.push({ x,z,width,depth,style,storeys:style==='tower'?3:1+(v.stock===1) })
      wall({ x,z,halfX:width/2,halfZ:depth/2,r:0.06 })
    }
  }
  for (const c of outerHunts) grade(c,c,32)
  const court = practiceSite(room)
  grade(court,court,24)
  extensions.push([gates[0],court])
  const firstBranch = segments.length
  for (const road of [...extensions,...circuit]) {
    roads.push(road)
    for (let k=1; k<road.length; k++) grade(road[k-1],road[k],12)
  }
  // Old positions stay put. Only remove natural obstacles on the new
  // approaches, and only after the original seeded survey is complete.
  // Survey passes scatter queries across the map. One transient slot
  // suffices without filling or evicting the traveller's local cells.
  const scratch = {items:[]}, approaches = new Set(segments.slice(firstBranch))
  const clear = p => (p.x-court.x)**2 + (p.z-court.z)**2 < (24+p.r)**2 ||
    grading.at(p.x,p.z,scratch).some(s=>approaches.has(s) && distance2(s,p.x,p.z)<12**2)
  const cut = new Set([...trees,...rocks].filter(clear))
  const keep = p => !cut.has(p)
  for (const [k,v] of collision) collision.set(k,v.filter(keep))
  const coreTrees=trees.filter(keep), coreRocks=rocks.filter(keep)
  const groves = coreTrees.slice(), clusters = []
  if (!room.island) for (const stone of [false,true]) {
    // One representative per grove suffices on the overview. Expand the
    // individual trees, scree and collision cells only on first local use.
    const count = stone ? Math.round((36+relief*1.6)*2) : treesWanted*2
    for (let k=0;k<count;k++) {
      const x=vary(room.halfWidth-70), z=vary(room.halfDepth-70)
      if (Math.abs(x)<840 && Math.abs(z)<580) continue
      clusters.push({x,z,stone})
      if (!stone) groves.push({x,z})
    }
  }
  let scenery
  function populate() {
    if (scenery) return scenery
    const features = new Map(), forest=coreTrees.slice(), outcrops=coreRocks.slice()
    for (const {x,z,stone} of clusters) {
      for (let j=0;j<8;j++) {
        const p = { x:x+vary(38), z:z+vary(38), r:stone ? 1.3+random()*2.2 : .4+random()*.35 }
        const nearby = grading.at(p.x,p.z,scratch)
        if (nearby.some(s=>distance2(s,p.x,p.z)<(s.inv ? 17 : s.radius+10)**2)) continue
        if (crowded(collision,p)) continue
        wall(p)
        const list = stone ? outcrops : forest
        list.push(p)
      }
    }
    for (const [key,items] of [['trees',forest],['rocks',outcrops],['buildings',buildings]]) {
      for (const item of items) {
        const k=featureKey(item.x,item.z)
        let group=features.get(k)
        if (!group) features.set(k,group={trees:[],rocks:[],buildings:[]})
        group[key].push(item)
      }
    }
    return scenery = { trees:forest, rocks:outcrops, walls:walls.filter(keep), features }
  }
  return { room,gates,villages,camps,roads,buildings,grading,relief,trails,extensions,
    outposts,hunts:outerHunts,circuit,groves,
    get trees() { return populate().trees },
    get rocks() { return populate().rocks },
    get walls() { return populate().walls },
    get features() { return populate().features },
    get collision() { populate(); return collision } }
}

export function marchPlan(room) {
  if (!cache.has(room.index)) cache.set(room.index, survey(room))
  return cache.get(room.index)
}

export function marchWalkable(room, x, z) {
  if (!(Math.abs(x) <= room.halfWidth && Math.abs(z) <= room.halfDepth)) return false
  const nearby = marchPlan(room).collision.get(bucket(x, z))
  if (nearby) for (const w of nearby) {
    const dx = Math.max(0, Math.abs(w.x - x) - (w.halfX || 0))
    const dz = Math.max(0, Math.abs(w.z - z) - (w.halfZ || 0))
    if (dx*dx + dz*dz < (w.r + 0.3)**2) return false
  }
  return true
}

// Cache relative millimetres on the same 5 m grid as the terrain mesh.
// Zero marks an unsampled vertex. Keep the 0.1 m datum exact on level ground.
function sample(plan, index, col, row) {
  const { halfWidth:w, halfDepth:h } = plan.room
  // 32×32 samples cover 160 m per page. An 8×8 ring can retain the
  // entire visible tile window, even across a page boundary. Keep the
  // absolute page ID so the next 1,280 m never repeats old terrain.
  const pages = plan.samples ??= new Array(64)
  const i = col >> 5, j = row >> 5, key = j*64+i
  const page = pages[(j&7)*8+(i&7)] ??= {key,values:new Uint16Array(1024)}
  const grid = page.values, pos = (row&31)*32+(col&31)
  if (page.key!==key) {
    grid.fill(0)
    page.key=key
  }
  if (grid[pos]) return (grid[pos] - 32768) / 1000
  const x = col * 5 - w, z = row * 5 - h
  // A common border has the exact same heights on both sides. A gentle
  // blend preserves the local hills further inland.
  let grade = Math.min(1, (w - Math.abs(x))/55, (h - Math.abs(z))/55)
  for (const segment of plan.grading.at(x,z)) {
    const d = Math.sqrt(distance2(segment, x, z)) - segment.radius
    if (d <= 0) {
      grid[pos] = 32768
      return 0
    }
    grade = Math.min(grade, d / 85)
  }
  const ridge = Math.sin(x * 0.016 + index + z * 0.009)
  const fold = Math.cos(z * 0.025 - index * 1.7 + x * 0.005)
  const hummocks = Math.sin(x * 0.057 + z * 0.022) * Math.sin(z * 0.047 - x * 0.033)
  const elevation = plan.relief * (0.36 + ridge * 0.38 + fold * 0.22 + hummocks * 0.08)
  const mm = Math.round(elevation * 1000 * grade * grade * (3 - 2*grade))
  grid[pos] = 32768 + mm
  return mm / 1000
}

export function marchHeight(room, x, z) {
  const plan = marchPlan(room)
  const w = room.halfWidth, h = room.halfDepth
  const u = Math.max(0, Math.min(2*w/5, (x+w)/5)), v = Math.max(0, Math.min(2*h/5, (z+h)/5))
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
  if (!a && !b) return 0.1 + sample(plan, room.index, i, j)
  // The diagonal of every quad joins its NE and SW corners.
  const ne = sample(plan, room.index, Math.min(i + 1, 2*w/5), j)
  const sw = sample(plan, room.index, i, Math.min(j + 1, 2*h/5))
  if (a + b <= 1) return 0.1 + (1 - a - b) * sample(plan, room.index, i, j) + a * ne + b * sw
  return 0.1 + (a + b - 1) * sample(plan, room.index, i + 1, j + 1) + (1 - a) * sw + (1 - b) * ne
}

// Named destinations form a connected road network. The unmarked last stretch of a
// hunting trail belongs to the guide even when the cart track ends early.
function graph(plan) {
  const edges = new Map()
  for (const road of [plan.roads[0], ...plan.trails, ...plan.extensions, ...plan.circuit]) {
    let prev
    for (const point of road) {
      if (!edges.has(point)) edges.set(point, [])
      if (prev) {
        edges.get(prev).push(point)
        edges.get(point).push(prev)
      }
      prev = point
    }
  }
  return edges
}

// Reject any candidate shortcut that touches an expanded footprint. Between
// nodes allow for the guide rounding a corner by 24 cm before changing course.
function straight(plan, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z
  const inv = 1 / (dx*dx + dz*dz || 1)
  for (const w of plan.walls) {
    const rx = w.r + 0.64 + (w.halfX || 0), rz = w.r + 0.64 + (w.halfZ || 0)
    const x = w.x - a.x, z = w.z - a.z
    if (x + rx < Math.min(0, dx) || x - rx > Math.max(0, dx) ||
        z + rz < Math.min(0, dz) || z - rz > Math.max(0, dz)) continue
    if (w.halfX === undefined) {
      const t = Math.max(0, Math.min(1, (x * dx + z * dz) * inv))
      if ((x - t*dx)**2 + (z - t*dz)**2 < rx*rx) return false
    } else {
      const tx = dx ? x/dx : 0, tz = dz ? z/dz : 0
      const u = dx ? rx/Math.abs(dx) : Infinity, v = dz ? rz/Math.abs(dz) : Infinity
      if (Math.max(0, tx-u, tz-v) <= Math.min(1, tx+u, tz+v)) return false
    }
  }
  return true
}

function joinRoad(plan, edges, origin) {
  const choices = [...edges.keys()].sort((a, b) => sq(origin, a) - sq(origin, b))
  if (!sq(origin, choices[0])) return [choices[0]]
  // On a hunting trail the nearest junction can belong to a different
  // road. Match the current stretch of track before considering shortcuts.
  const key = bucket(origin.x, origin.z)
  let track, best = 3**2
  for (const segment of plan.grading.at(origin.x,origin.z)) {
    if (!segment.inv) continue
    const d = distance2(segment, origin.x, origin.z)
    if (d < best) { track = segment; best = d }
  }
  if (track) {
    const p = sq(origin, track.a) < sq(origin, track.b) ? track.a : track.b
    if (straight(plan, origin, p)) return [p]
  }
  // Push a hero resting against a wall out along its normal first. The
  // conservative shortcut test adds a steering allowance to that wall.
  const approach = []
  const nearby = plan.collision.get(key)
  if (nearby) for (const w of nearby) {
    const x = origin.x - w.x, z = origin.z - w.z
    const u = Math.sign(x) * Math.max(0, Math.abs(x) - (w.halfX || 0))
    const v = Math.sign(z) * Math.max(0, Math.abs(z) - (w.halfZ || 0))
    const d = Math.hypot(u, v)
    if (d >= w.r + 1) continue
    const amount = (w.r + 1.65 - d) / d
    origin = { x: origin.x + amount*u, z: origin.z + amount*v }
    approach.push(origin)
    break
  }
  for (const p of choices) if (straight(plan, origin, p)) return [...approach, p]
  // In an alley even the nearest junction can be hidden behind a gable.
  // Search at most 48 detours around this endpoint, never the province.
  for (const radius of [5, 14, 33]) for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8
    const turn = { x: origin.x + radius*Math.cos(angle), z: origin.z + radius*Math.sin(angle) }
    if (Math.abs(turn.x) >= plan.room.halfWidth || Math.abs(turn.z) >= plan.room.halfDepth || !straight(plan, origin, turn)) continue
    for (const p of choices) if (straight(plan, turn, p)) return [...approach, turn, p]
  }
  return null
}

// The new circuit can reach the same village in two directions. Minimise
// physical distance between the junctions. Cache just the last destination so
// rerouting from a blocked roadside does not repeat the search.
function shortestRoads(plan,edges,end) {
  if (plan.route?.end===end) return plan.route.parents
  const distance = new Map([[end,0]]), pending = new Set([end]), parents = new Map()
  while (pending.size) {
    let point, best=Infinity
    for(const p of pending) {
      const d = distance.get(p)
      if (d<best) {point=p; best=d}
    }
    pending.delete(point)
    for (const next of edges.get(point)) {
      const cost = best+Math.sqrt(sq(point,next))
      if (cost >= (distance.get(next) ?? Infinity)) continue
      pending.add(next)
      distance.set(next,cost)
      parents.set(next,point)
    }
  }
  plan.route = {end,parents}
  return parents
}

export function marchPath(room, start, goal, range = 0) {
  if (!marchWalkable(room, start.x, start.z) || !marchWalkable(room, goal.x, goal.z)) return null
  if (sq(start, goal) <= range*range) return []
  const plan = marchPlan(room)
  const target = { x: goal.x, z: goal.z }
  if (sq(start, goal) < 120**2 && straight(plan, start, goal)) return [target]
  const edges = plan.edges ??= graph(plan)
  const first = joinRoad(plan, edges, start), last = joinRoad(plan, edges, goal)
  if (!first || !last) return null
  const source = first.at(-1), end = last.at(-1)
  const parents = shortestRoads(plan,edges,end)
  const route = []
  for (let p = source; p !== end;) {
    p = parents.get(p)
    if (!p) return null
    route.push(p)
  }
  // A paused walk can be partway from the nearest junction to the next one.
  // Continue along that edge without retracing it to the nearest junction.
  const next = route[0]
  if (!sq(start, first[0]) || (first.length === 1 && next &&
      sq(start, next) < sq(source, next) && straight(plan, start, next))) first.shift()
  last.pop()
  const path = [...first, ...route, ...last.reverse()]
  if (!path.length || sq(target, path.at(-1))) path.push(target)
  return path.map(({ x, z }) => ({ x, z }))
}

// Route over actual roads. A crossing by ship costs more than an entire
// overland tour, so Mainland journeys never take an accidental ferry.
// Canonical direction breaks ties the same way on the return trip.
const itineraries = new Map()
export function overland(from, to) {
  if (!from || !to || from === to) return []
  const key = from.index * 10 + to.index
  if (itineraries.has(key)) return itineraries.get(key)
  if (from.index > to.index) {
    const back = overland(to,from).slice().reverse().map(edge => frontiers(edge.to).find(e=>e.id===edge.id))
    itineraries.set(key,back)
    return back
  }
  const scores = new Map([[from,0]]), routes = new Map([[from,[]]])
  const pending = new Set(marches)
  while (pending.size) {
    let next, score = Infinity
    for (const room of pending) {
      if (scores.get(room) < score) { next = room; score = scores.get(room) }
    }
    if (!next || next === to) break
    pending.delete(next)
    for (const edge of frontiers(next)) {
      const cost = score + (edge.sea ? 12 : 1)
      if (cost >= (scores.get(edge.to) ?? Infinity)) continue
      scores.set(edge.to,cost)
      routes.set(edge.to,[...routes.get(next),edge])
    }
  }
  const result = routes.get(to) ?? []
  itineraries.set(key,result)
  return result
}


const featureKey = (x,z) => Math.floor(x/128)*64 + Math.floor(z/128)
export function marchFeatures(room,x,z,radius) {
  const { features } = marchPlan(room)
  const result = { trees:[], rocks:[], buildings:[] }
  for (let i=Math.floor((x-radius)/128); i<=Math.floor((x+radius)/128); i++) {
    for (let j=Math.floor((z-radius)/128); j<=Math.floor((z+radius)/128); j++) {
      const group = features.get(i*64+j)
      if (!group) continue
      for (const key in result) for (const p of group[key])
        if (Math.abs(p.x-x)<=radius && Math.abs(p.z-z)<=radius) result[key].push(p)
    }
  }
  return result
}

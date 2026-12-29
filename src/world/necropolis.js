// North is -Z. A two-metre square is the smallest block in the mason's plan.
// Keep one empty row around the perimeter for the wall sweep and path search.
const side = 120
const start = -120
const dimension = side * side
const cache = new Map()
const tile = (v) => Math.floor((v - start) / 2)
const key = (x, z) => tile(z) * side + tile(x)
const point = (v) => start + 2 * v
const centre = (n) => ({ x: point(n % side) + 1, z: point(Math.floor(n / side)) + 1 })

// The south chapel, nave and main tomb share a processional axis. Each wing
// has a separate route to the tomb, even when the nave is under attack.
function carve(index, cells) {
  function box(x, z, halfX, halfZ, value = 1) {
    for (let v = z - halfZ; v < z + halfZ; v += 2)
      cells.fill(value, key(x - halfX, v), key(x + halfX, v))
  }
  function passage(x, z, X, Z, width = 4) {
    box((x + X) / 2, (z + Z) / 2, Math.abs(x - X) / 2 + width, Math.abs(z - Z) / 2 + width)
  }
  const camps = [{ x: 0, z: 62 }]
  const fixtures = []
  function tomb(x, z, halfX = 1, halfZ = 2) {
    fixtures.push({ x, z, halfX, halfZ, r: 0 })
  }
  box(0, 104, 12, 12)
  passage(0, 102, 0, 62, 6)
  box(0, 62, 20, 16)
  box(0, 0, 22, 22)
  box(0, -48, 14, 10)
  box(0, -94, 26, 22)
  passage(0, -48, 0, -90, 6)
  const split = index % 3
  if (split !== 1) passage(0, 62, 0, 0)
  if (split !== 2) passage(0, 0, 0, -48)

  for (const sign of [-1, 1]) {
    const pattern = (sign < 0 ? index : Math.floor(index / 5)) % 5
    const bend = [72, 58, 84, 48, 74][pattern]
    const aisle = [46, 54, 42, 48, 58][pattern]
    const u = (x) => sign * x
    const camp = { x: u(92), z: [-8, 8, 0, -12, 12][pattern] }
    camps.push(camp)
    // The portico turns into ossuaries, an outer watch and a side chapel.
    passage(0, 62, u(aisle), 62)
    box(u(aisle), 62, 12, 12)
    passage(u(aisle), 62, u(aisle), bend)
    passage(u(aisle), bend, u(92), bend)
    box(u(92), bend, 14, 12)
    passage(u(92), bend, u(92), -64)
    box(camp.x, camp.z, 18, 18)
    box(u(92), -64, 14, 12)
    passage(u(92), -64, u(92), -94)
    passage(u(92), -94, 0, -94)
    box(u(aisle), -94, 12, 12)
    // Inner cloisters link the outer vaulted passages back to the central axis.
    passage(0, 0, u(92), 0)
    box(u(aisle), 0, 12, 14)
    if (pattern !== 2) passage(u(aisle), 0, u(aisle), 62)
    if (pattern !== 1) passage(u(aisle), 0, u(aisle), -94)
    if (pattern % 2 === 0) {
      passage(u(aisle), -48, 0, -48)
      box(u(aisle), -48, 12, 10)
    } else {
      passage(u(92), -42, u(60), -42)
      box(u(60), -42, 12, 10)
    }
    if (pattern === 0 || pattern === 3) {
      passage(u(92), 28, u(68), 28)
      box(u(68), 28, 10, 10)
    } else {
      passage(u(aisle), 62, u(aisle), 96)
      box(u(aisle), 96, 12, 10)
    }
    if (split === 1) passage(u(12), 62, u(12), 0)
    if (split === 2) passage(u(10), 0, u(10), -48)

    // All low stone furniture takes its footprint out of the walkable area.
    for (const v of [-10, 10]) {
      tomb(u(13), 62 + v)
      tomb(u(15), v)
      tomb(u(103), camp.z + v)
      tomb(u(17), -94 + v)
    }
    tomb(u(7), 104)
    tomb(u(aisle + 7), -100)
    tomb(u(aisle + 7), -88)
  }
  camps.push({ x: 0, z: -94 })
  tomb(0, -109, 4, 3)
  for (const { x, z, halfX, halfZ } of fixtures) box(x, z, halfX, halfZ, 2)
  return { camps, fixtures }
}

// Coalesce runs of open cells into disjoint floor slabs and coalesce the
// exposed edges into outward-facing solids. Furniture (2) gets its own model.
function compile(index) {
  const cells = new Uint8Array(dimension)
  const { camps, fixtures } = carve(index, cells)
  const rects = [], edges = []
  let previous = new Map()
  for (let row = 1; row < side; row++) {
    const current = new Map()
    for (let col = 1; col < side; col++) {
      if (cells[row * side + col] !== 1) continue
      const first = col
      while (cells[row * side + col] === 1) col++
      const id = first * side + col
      let slab = previous.get(id)
      if (slab) {
        slab.z++
        slab.halfZ++
      } else {
        slab = { x: start + first + col, z: point(row) + 1, halfX: col - first, halfZ: 1 }
        rects.push(slab)
      }
      current.set(id, slab)
    }
    previous = current
    for (const vertical of [false, true]) {
      let begin, normal = 0
      for (let col = 1; col < side; col++) {
        const pos = vertical ? col * side + row : row * side + col
        const next = Number(!!cells[pos - (vertical ? 1 : side)]) - Number(!!cells[pos])
        if (next === normal) continue
        if (normal) {
          const wall = point(row) + normal * 0.5
          const c = start + begin + col, r = col - begin
          edges.push(vertical
            ? { x: wall, z: c, halfX: 0.5, halfZ: r, nx: normal, nz: 0, r: 0 }
            : { x: c, z: wall, halfX: r, halfZ: 0.5, nx: 0, nz: normal, r: 0 })
        }
        begin = col
        normal = next
      }
    }
  }
  return { entryZ: 110, rects, camps, walls: [...edges, ...fixtures], edges, fixtures, cells }
}

export function necropolis(index) {
  if (!cache.has(index)) cache.set(index, compile(index))
  return cache.get(index)
}

// A hero is narrower than one cell. Checking the four corners includes
// neighbouring cells at seams without allocating hit-test objects.
function clearance(cells, x, z, r) {
  return cells[key(x - r, z - r)] === 1 && cells[key(x + r, z - r)] === 1 &&
    cells[key(x - r, z + r)] === 1 && cells[key(x + r, z + r)] === 1
}

export function walkableCrypt(plan, x, z) {
  return Math.abs(x) <= 118 && Math.abs(z) <= 118 && clearance(plan.cells, x, z, 0.3)
}

// Remove unnecessary bends without cutting across tomb corners. A .6 m
// margin allows .2 m between samples and .1 m of steering error.
function direct(plan, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4))
  for (let i = 0; i <= n; i++)
    if (!clearance(plan.cells, a.x + dx * i / n, a.z + dz * i / n, 0.6)) return false
  return true
}

// Local routes can exceed the normal city search radius. A single synchronous
// guide search owns these two buffers, independent of how many halls were seen.
const queue = new Uint16Array(dimension), parent = new Int16Array(dimension)
const adjacent = [-side, side, -1, 1]
export function cryptPath(plan, from, to) {
  if (!walkableCrypt(plan, from.x, from.z) || !walkableCrypt(plan, to.x, to.z)) return null
  const origin = key(from.x, from.z), goal = key(to.x, to.z)
  if (direct(plan, from, to)) return [to]
  if (origin === goal) return [centre(goal), to]
  parent.fill(-1)
  queue[0] = parent[origin] = origin
  let end = 1
  for (let i = 0; i < end && parent[goal] < 0; i++) {
    const n = queue[i]
    for (const delta of adjacent) {
      const next = n + delta
      if (parent[next] >= 0 || plan.cells[next] !== 1) continue
      parent[next] = n
      queue[end++] = next
    }
  }
  if (parent[goal] < 0) return null
  // The centre of each bend is the conservative fallback for a narrow turn.
  const path = [to, centre(goal)]
  for (let n = parent[goal], prev = goal; n !== origin; prev = n, n = parent[n])
    if (prev - n !== n - parent[n]) path.push(centre(n))
  path.push(centre(origin))
  const steps = []
  for (let i = path.length - 1; i >= 0; i--) {
    while (i > 0 && direct(plan, steps.at(-1) ?? from, path[i - 1])) i--
    steps.push(path[i])
  }
  return steps
}

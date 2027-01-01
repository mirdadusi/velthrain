// Local, sequential survey. Run in a fresh process with
// node --expose-gc tests/world-scale-profile.mjs. No GPU or network.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sheets } from '../src/client/atlas/world-plate.js'
import { advanceWalking } from '../src/core/sim.js'
import { regionalSite } from '../src/core/regional-hunts.js'
import { districts } from '../src/world/boroughs.js'
import { walkable } from '../src/world/land.js'
import { frontiers, marches, marchFeatures, marchHeight, marchPath, marchPlan } from '../src/world/marches.js'
import { followGuide, walkGuide } from '../src/world/paths.js'
import { practiceSite } from '../src/world/practice-sites.js'
import { discoveries } from '../src/world/discoveries.js'
import { roadPatrols } from '../src/world/road-patrols.js'

const world = room => p => ({ x: room.cx + p.x, z: room.cz + p.z })
const length = line => line.reduce((n, p, i) => i ? n + Math.hypot(p.x-line[i-1].x, p.z-line[i-1].z) : n, 0)
const extent = a => [Math.min(...a), Math.max(...a)]
const sum = a => a.reduce((n, v) => n + v, 0)
const total = fn => sum(marches.map(r => fn(marchPlan(r))))
function median(values) {
  const sorted = values.toSorted((a,b) => a-b)
  return (sorted[Math.floor((values.length-1)/2)] + sorted[Math.floor(values.length/2)])/2
}
const elapsed = fn => {
  const start = performance.now()
  fn()
  return performance.now() - start
}
function heap() {
  global.gc?.()
  return process.memoryUsage().heapUsed / 1048576
}
walkable(0, 0) // Prepare the ordinary Vale grid outside the measurement.
let last = heap()
function stage(name, fn) {
  const ms = elapsed(fn), now = heap()
  console.log(name, ms.toFixed(2), 'ms', global.gc ? (now-last).toFixed(2) + ' MiB heap delta' : '')
  last = now
}
const atlas = () => sum(Object.values(sheets).map(s => s.sites.length))
if (process.argv.includes('--visit')) {
  // Price the first collision query after opening the overview, including
  // scenery and registration together. Delay the next GC until both finish.
  const room = marches.find(r => r.key==='mireth')
  const survey = elapsed(atlas)
  const walk = elapsed(() => assert.ok(walkable(room.cx-680,room.cz)))
  console.log('Atlas to Mireth (ms)',survey.toFixed(2),walk.toFixed(2),(survey+walk).toFixed(2),
    'heap delta (MiB)',(heap()-last).toFixed(2))
  process.exit(0)
}
stage('Survey ten sheets', () => assert.equal(atlas(), 386))
stage('Read cached sheets', atlas)
console.log('32 m grading buckets', total(p => p.grading.size))
const populate = []
stage('Populate scenery', () => marches.forEach(r => populate.push(elapsed(() => marchPlan(r).walls.length))))
console.log('First scenery per mainland (ms)',median(populate.filter((_,i) => !marches[i].island)).toFixed(2))
stage('Register world obstacles', () => marches.forEach(r => assert.ok(walkable(r.cx-680, r.cz))))
console.log('Walls', total(p => p.walls.length), 'local collision buckets', total(p => p.collision.size),
  'grading cells',total(p => p.grading.size))

// Price height lookup for a central 900 m square. 36 full tiles with their
// halos give 39,204 lookups per room. No geometry, drawing or normal work.
function heights(room) {
  let checksum = 0
  for (let x=-450; x<450; x+=150) for (let z=-450; z<450; z+=150)
    for (let j=-1; j<=31; j++) for (let i=-1; i<=31; i++) checksum += marchHeight(room,x+5*i,z+5*j)
  assert.ok(Number.isFinite(checksum))
}
console.log('Median first and repeated height batch per room (ms)',
  [0,1].map(() => median(marches.map(r => elapsed(() => heights(r)))).toFixed(2)))
console.log('Grading cells after heights',total(p => p.grading.size),'heap delta (MiB)',(heap()-last).toFixed(2))
if (process.argv.includes('--timings')) process.exit(0)
const mainland = marches.filter(r => !r.island)
for (const short of [true,false]) {
  const cost = mainland.map(r => {
    const { gates:[a,b] } = marchPlan(r), end = short ? { x:a.x+36, z:0 } : b
    const plan = () => marchPath(r,a,end,1.5)
    if (short) assert.deepEqual(plan(),[end])
    else assert.ok(plan()?.length)
    return 1000 * median(Array.from({ length:5 }, () => elapsed(() => {
      for (let i=0; i<64; i++) plan()
    }))) / 64
  })
  console.log(short ? 'Clear 36 m path' : 'Cached gate crossing', median(cost).toFixed(2), 'µs per route')
}

// All possible 20 m rendering cells. Add each feature to the rows whose
// 300 m square radius includes it. Difference arrays avoid a full scan per cell.
function peak(room, kind) {
  const cols = Math.ceil(room.halfWidth/20), rows = Math.ceil(room.halfDepth/20)
  const stride = 2*cols+1, mask = new Int32Array(stride * rows*2)
  for (const {x,z} of marchPlan(room)[kind]) {
    const left = Math.max(-cols, Math.ceil((x-310)/20))
    const right = Math.min(cols-1, Math.floor((x+290)/20))
    for (let j=Math.max(-rows,Math.ceil((z-310)/20)); j<=Math.min(rows-1,Math.floor((z+290)/20)); j++) {
      const row = (j+rows)*stride+cols
      mask[row+left]++
      mask[row+right+1]--
    }
  }
  let max = 0, at
  for (let j=-rows; j<rows; j++) {
    let count = 0
    for (let i=-cols; i<cols; i++) {
      count += mask[(j+rows)*stride+i+cols]
      if (count > max) { max = count; at = [i*20+10, j*20+10] }
    }
  }
  assert.equal(marchFeatures(room,...at,300)[kind].length,max)
  return max
}

// Real guide steering, 100 ms movement and collision. No simulation of
// combat, fatigue, menus or network delays. Stop at the guide's own radius.
function walk(from, goal, range) {
  const p = { ...from, hp:1 }
  const guide = walkGuide(p, goal, range, 'audit')
  assert.ok(guide)
  let frame = 0, wake
  for (; frame<12000; frame++) {
    const move = followGuide(p,guide,frame*100)
    if (!move) break
    advanceWalking(p,move,0.1,frame/10)
    if (wake == null && Math.hypot(p.x-goal.x,p.z-goal.z)<=32) wake = (frame+1)/10
  }
  assert.ok(!guide.retry && Math.hypot(p.x-goal.x,p.z-goal.z)<=range)
  return { seconds:frame/10, wake }
}

const sites = marches.flatMap(room => {
  const at = world(room)
  const local = [...sheets[room.key].sites.map(s => s.place),practiceSite(room),...frontiers(room),...discoveries(room)]
  return [...local.map(at),...roadPatrols(room),regionalSite(room)].filter(Boolean).map(({x,z}) => ({x,z}))
})
console.log('Distinct static positions', new Set(sites.map(p => p.x+','+p.z)).size)
for (const group of [mainland,marches.filter(r => r.island)]) {
  let count = 0, far = 0, veryFar = 0, max = 0, sample
  for (const r of group) {
    for (let x=25-r.halfWidth; x<r.halfWidth; x+=50) for (let z=20-r.halfDepth; z<r.halfDepth; z+=40) {
      let d = Infinity
      for (const p of sites) d = Math.min(d,(x+r.cx-p.x)**2 + (z+r.cz-p.z)**2)
      count++
      if (d>500**2) far++
      if (d>1000**2) veryFar++
      if (d>max) { max = d; sample = [r.land,x,z] }
    }
  }
  console.log(group === mainland ? 'Mainland' : 'Islands',
    { count, far, veryFar, max:Math.round(Math.sqrt(max)), sample })
}

const legs = [], gaps = [], starts = [], centreGaps = [], roads = marches.map(r => {
  const at = world(r), plan = marchPlan(r), site = regionalSite(r)
  const loop = plan.circuit.slice(0,32).filter((_,i) => i%4===3)
  const lap = loop.map(length)
  for (let fork=2;fork<14;fork+=4) centreGaps.push(length(plan.roads[0].slice(fork,fork+5)))
  for (const [i,line] of loop.entries()) {
    const next = loop[(i+1)%loop.length]
    gaps.push(length(line.slice(3))+length(next.slice(0,4)))
    legs.push(walk(at(line[0]),at(line.at(-1)),1.5).seconds)
  }
  const [west,east] = plan.gates.map(at)
  const trips = site ? [...plan.gates,...plan.villages,...plan.outposts].map(p => walk(at(p),site,16)) : []
  if (site) starts.push(...trips.slice(5).map(t => t.seconds))
  return { land:r.land, central:Math.round(length(plan.roads[0])), seconds:walk(west,east,1.5).seconds,
    loop:Math.round(sum(lap)), trees:peak(r,'trees'), rocks:peak(r,'rocks'),
    west32:trips[0]?.wake, west16:trips[0]?.seconds, east32:trips[1]?.wake, east16:trips[1]?.seconds,
    villages:trips.slice(2,5).map(t => t.seconds).join(' / ') }
})
console.table(roads)
console.log('Guided legs',legs.length,extent(legs),'s. Successive forks (m), central',extent(centreGaps),'circuit',extent(gaps))
console.log('Outposts to hunts',starts.length,extent(starts),'s')
console.log('20 crypts entry to rear pack (s)',extent(districts.filter(r => r.crypt)
  .map(r => walk({x:r.cx,z:r.entryZ},{x:r.cx,z:-94},2).seconds)))

// Optional local reference checkout with either 32 m index. Check
// membership in order at every cell, including empty cells and both edges.
const reference = process.argv.indexOf('--compare')
if (reference >= 0) {
  const base = resolve(process.argv[reference+1])
  const old = await import(pathToFileURL(resolve(base,'src/world/marches.js')))
  let cells = 0, paths = 0
  for (const room of marches) {
    const plan = marchPlan(room), original = old.marches[room.index], prior = old.marchPlan(original)
    for (const key of ['roads','groves','trees','rocks','buildings','walls','collision','features','trails','hunts'])
      assert.deepEqual(plan[key],prior[key],room.land+' '+key)
    for (let i=Math.floor(-room.halfWidth/32);i<=room.halfWidth/32;i++)
      for (let j=Math.floor(-room.halfDepth/32);j<=room.halfDepth/32;j++) {
        const x=i*32, z=j*32
        assert.deepEqual(plan.grading.at(x,z),prior.grading.at ? prior.grading.at(x,z) : prior.grading.get(i*256+j) ?? [])
        assert.equal(marchHeight(room,x,z),old.marchHeight(original,x,z))
        cells++
      }
    for (const {place} of sheets[room.key].sites) for (const gate of plan.gates) {
      assert.deepEqual(marchPath(room,gate,place,1.5),old.marchPath(original,gate,place,1.5))
      paths++
    }
  }
  console.log('Equal to reference',cells,'cell lists and heights,',paths,'gate routes')
}

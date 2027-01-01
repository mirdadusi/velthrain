// Run node tests/patrol-profile.mjs [600|1200]. Optionally compare two local
// source trees using VELTHRAIN_BASELINE and VELTHRAIN_CANDIDATE. Byte counts
// are UTF-8 state messages before WebSocket framing, compression or retries.
import assert from 'node:assert/strict'
import { PerformanceObserver } from 'node:perf_hooks'
import { stallSummary } from './simulation-trace.js'
import { existsSync } from 'node:fs'
import { isAbsolute, join as pathJoin } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { marches, marchPlan } from '../src/world/marches.js'
import { roadPatrols } from '../src/world/road-patrols.js'

const cycles = Number(process.argv[2] ?? 600)
assert.ok([600, 1200].includes(cycles), 'Choose 600 or 1200 measured cycles')
const warmup = 200
const tick = 0.05, hz = 10
const moving = process.env.VELTHRAIN_LEGACY !== '1'
// Decode every packet separately from timed trials. With matching content,
// compare the full previous reader and candidate views at each broadcast.
const audit = process.env.VELTHRAIN_AUDIT === '1'
const trace = process.env.VELTHRAIN_STALLS === '1'
const stalls = [], gc = []
const collector = trace && new PerformanceObserver(list => gc.push(...list.getEntries()))
if (trace) {
  assert.ok(!audit && !process.env.VELTHRAIN_BASELINE, 'Measure stalls separately, one timed host per process')
  collector.observe({entryTypes: ['gc']})
}
const cpuUsage = process.threadCpuUsage ?? process.cpuUsage

// Project onto every segment of the trade road, including spokes but
// excluding hunting branches. Use the same coordinates for both versions.
function observer(room, site) {
  const { roads, extensions, circuit, hunts } = marchPlan(room)
  const trade = [roads[0], ...extensions, ...circuit.filter(r => !hunts.includes(r.at(-1)))]
  let best = Infinity, point
  for (const road of trade) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i-1], b = road[i]
      const x = room.cx + a.x, z = room.cz + a.z
      const dx = b.x - a.x, dz = b.z - a.z
      const along = ((site.x-x)*dx + (site.z-z)*dz) / (dx*dx + dz*dz)
      const t = Math.max(0, Math.min(1, along))
      const q = { x: x + t*dx, z: z + t*dz }
      const distance = Math.hypot(site.x - q.x, site.z - q.z)
      if (distance < best) {
        best = distance
        point = q
      }
    }
  }
  assert.ok(best <= 35, site.name)
  return point
}
const positions = marches.flatMap(room => roadPatrols(room).map(site => observer(room, site)))
assert.equal(positions.length, 104)

function summary(samples) {
  const sorted = samples.sort((a,b) => a-b)
  const at = p => sorted[Math.floor(p * sorted.length)]
  const mean = sorted.reduce((a,b) => a+b, 0) / sorted.length
  return [mean, at(.5), at(.95), at(.99), sorted.at(-1)].map(n => Number(n.toFixed(3)))
}

async function trial(root) {
  assert.ok(isAbsolute(root), 'Use absolute paths to local trees containing src/')
  const src = pathJoin(root, 'src')
  const load = path => import(pathToFileURL(pathJoin(src, path)))
  const { createWorld, join, step } = await load('core/sim.js')
  const { realmBroadcast } = await load('server/realm-stream.js')
  const { readState } = await load('net/stream.js')
  const { walkable } = await load('world/land.js')
  const expected = existsSync(pathJoin(src, 'world/road-patrols.js')) ? 208 : 0
  const world = Object.assign(createWorld(), { publicRealm: true, lootSeed: 123 })
  const room = { world, byId: new Map(), members: [] }
  for (let i = 0; i < 200; i++) {
    const id = 'p' + (1000000000000000 + i)
    room.byId.set(id, { profile: { friends: [] } })
    room.members.push({ id, packed: !!(i%2), moving, battle: !!(i%2) && !process.env.VELTHRAIN_LEGACY })
    const hero = join(world, id, 'Trader' + i, { level: i < positions.length ? 100 : 1 })
    const point = positions[i % positions.length]
    assert.ok(walkable(point.x, point.z))
    Object.assign(hero, point)
  }

  const views = new Map()
  const simulation = [], projection = [], total = [], cpu = []
  let packed = 0, plain = 0, foes = 0, owners = 0
  function run(i) {
    const switches = trace && process.resourceUsage().involuntaryContextSwitches
    const prior = cpuUsage()
    const begin = performance.now()
    const events = step(world, {}, tick)
    events.push(...step(world, {}, tick))
    const sim = performance.now()
    const simUsage = trace && cpuUsage(prior)
    const send = realmBroadcast(room, events)
    for (const peer of room.members) {
      const packet = send(peer)
      if (audit || i < 5) {
        const msg = JSON.parse(packet)
        const view = readState(views.get(peer.id), msg, peer.id)
        if (i >= warmup) {
          foes += Buffer.byteLength(JSON.stringify(msg.patch.enemies))
          owners += Buffer.byteLength(JSON.stringify(msg.hero))
        }
        views.set(peer.id, view)
        if (i >= 3) {
          assert.equal(view.enemies.length, expected ? 2 : 0)
          for (const enemy of view.enemies) assert.ok(enemy.hp > 0 && !enemy.aggro)
        }
      }
      const bytes = Buffer.byteLength(packet)
      if (i >= warmup) {
        if (peer.packed) packed += bytes
        else plain += bytes
      }
    }
    const end = performance.now()
    const delta = cpuUsage(prior)
    if (i < warmup) return
    simulation.push(sim - begin)
    projection.push(end - sim)
    total.push(end - begin)
    cpu.push((delta.user + delta.system) / 1000)
    if (trace && end - begin > 50) stalls.push({
      cycle: i - warmup + 1, begin, sim, end, cpu: cpu.at(-1),
      simCpu: (simUsage.user + simUsage.system) / 1000,
      switches: process.resourceUsage().involuntaryContextSwitches - switches,
    })
  }

  function result() {
    const mages = Object.values(world.players)
    assert.equal(mages.length, 200)
    for (const [i, p] of mages.entries()) {
      assert.deepEqual({ x: p.x, z: p.z }, positions[i % positions.length])
      assert.equal(p.hp, p.maxHp)
      assert.equal(p.combat, 0)
    }
    const scouts = world.enemies.filter(e => e.scout)
    assert.equal(scouts.length, expected)
    assert.equal(new Set(scouts.map(e => e.scout)).size, expected)
    assert.ok(scouts.every(e => !e.attacks && !e.aggro))
    assert.ok(!world.enemies.some(e => e.hunting != null))
    const bytes = {
      scouts: scouts.length, enemies: world.enemies.length, packedBytes: packed, plainBytes: plain,
      bytesPerSecond: Math.round((packed + plain) * hz / cycles),
    }
    if (audit) return { ...bytes, foeArrayBytes: foes, ownerBytes: owners }
    return {
      ...bytes,
      simulationMs: summary(simulation), projectionMs: summary(projection),
      totalMs: summary(total), cpuMs: summary(cpu),
      over50ms: total.filter(n => n > 50).length, over100ms: total.filter(n => n > 100).length,
      cpuOver50ms: cpu.filter(n => n > 50).length,
    }
  }
  return { run, result, views, expected }
}

const baseline = process.env.VELTHRAIN_BASELINE && await trial(process.env.VELTHRAIN_BASELINE)
const candidate = await trial(process.env.VELTHRAIN_CANDIDATE ?? fileURLToPath(new URL('../', import.meta.url)))
for (let i = 0; i < warmup + cycles; i++) {
  // Alternate which version goes first to reduce bias from host scheduling.
  if (i % 2) baseline?.run(i)
  candidate.run(i)
  if (!(i % 2)) baseline?.run(i)
  if (audit && baseline?.expected === candidate.expected) assert.deepEqual(candidate.views, baseline.views)
}
const before = baseline?.result(), after = candidate.result()
if (trace) {
  await new Promise(resolve => setImmediate(resolve))
  gc.push(...collector.takeRecords())
  collector.disconnect()
}
console.log(JSON.stringify({
  stalls: trace ? stallSummary(stalls, gc, !!process.threadCpuUsage) : undefined,
  node: process.version, hz, warmup, cycles, moving, audit, packedPeers: 100, plainPeers: 100,
  metrics: ['mean', 'median', 'p95', 'p99', 'max'], cpu: process.threadCpuUsage ? 'thread' : 'process',
  baseline: before, candidate: after,
  trafficChangePercent: before && Number((100 * (after.bytesPerSecond / before.bytesPerSecond - 1)).toFixed(2)),
}, null, 2))

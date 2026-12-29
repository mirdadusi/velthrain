import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Worker } from 'node:worker_threads'
import { marchGoal, marchRoutes } from '../src/client/marches.js'
import { planWalk } from '../src/client/walk-planner.js'
import { createWorld, join, loadWorld, saveWorld, step } from '../src/core/sim.js'
import { districtAtX, districts } from '../src/world/boroughs.js'
import { walkable, height } from '../src/world/land.js'
import { marchDoor, marchGates, marchShop } from '../src/world/march-gates.js'
import { marches, marchPlan, marchAt } from '../src/world/marches.js'
import { followGuide, pathTo } from '../src/world/paths.js'
import { interiorAt, ROOMS } from '../src/world/places.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const position = p => ({ x: p.x, z: p.z })

function cross(state, destination) {
  const p = state.world.players.me
  const door = marchDoor(p)
  assert.ok(door, destination.name)
  const events = step(state.world, { me: { action: door.action } })
  assert.ok(events.some(e => e.type === 'travel' && e.name === destination.name))
  assert.equal(ROOMS[interiorAt(p.x,p.z)], destination)
  assert.deepEqual(position(p), position(door))
  assert.ok(walkable(p.x, p.z) && p.safe > 0)
}

function reload(state) {
  const hero = state.world.players.me
  // Preserve fractional coordinates beyond 40,000 m across a browser save.
  state.world = loadWorld(JSON.parse(JSON.stringify(saveWorld(state.world))))
  assert.deepEqual(position(state.world.players.me), position(hero))
}

async function guide(state, room, id, worker) {
  const p = state.world.players.me
  assert.ok(marchRoutes(p, room).includes('data-do="guide:' + id + '"'), room.land + ' ' + id)
  const goal = marchGoal(p, id)
  assert.ok(goal && goal.range > 0 && walkable(goal.x, goal.z))
  let reply
  planWalk(state, goal, () => assert.fail(goal.name), job => {
    worker.postMessage({ id, job })
    reply = once(worker, 'message').then(([message]) => {
      assert.equal(message.id, id)
      return message.result
    })
    return reply
  })
  await reply
  const g = state.guide
  assert.ok(g && !g.pending, goal.name)
  assert.deepEqual(g.steps, pathTo(p, goal, goal.range))
  const length = g.steps.reduce((sum, node, i) => sum + distance(node, g.steps[i - 1] ?? p), 0)
  assert.ok(length < 3000 && length >= distance(p, goal) - 0.01)
  let walked = 0
  // Isolate navigation. The separate public pack tests use live monsters.
  // Stop after a bounded number of 100 ms input frames even if the hero stalls.
  for (let frame = 0; frame < length * 2 + 160; frame++) {
    const move = followGuide(p, g, frame * 100)
    if (!move) break
    const before = position(p)
    state.world.enemies.length = 0
    step(state.world, { me: move }, 0.1)
    const advance = distance(before, p)
    assert.ok(advance <= 0.581, 'no snap to another room or the Vale')
    assert.ok(walkable(p.x, p.z) && marchAt(p.x,p.z) === room)
    assert.ok(Number.isFinite(height(p.x, p.z)))
    walked += advance
  }
  assert.ok(!g.retry && distance(p, goal) <= goal.range, room.name + ' ' + goal.name)
  assert.ok(Math.abs(walked - length) < goal.range + 5)
  return walked
}

test('Resuming a journey midway along any road or hunting trail keeps the mage moving forward', () => {
  for (const room of marches) {
    const { roads, trails } = marchPlan(room)
    const routes = [roads[0], [...roads[0]].reverse(), ...trails]
    for (const [j, road] of routes.entries()) {
      const id = 'march' + (j < 2 ? 1 - j : j + 3)
      for (let i = 1; i < road.length; i++) for (const t of [0.4, 0.55, 0.7]) {
        const a = road[i - 1], b = road[i]
        const dx = b.x - a.x, dz = b.z - a.z
        const p = { x: room.cx + a.x + t * dx, z: room.cz + a.z + t * dz }
        const goal = marchGoal(p, id)
        const [next] = pathTo(p, goal, goal.range)
        assert.ok(dx * (next.x - p.x) + dz * (next.z - p.z) > 0, goal.name + ' leg ' + i)
      }
    }
  }
})

test('A real worker guides a walking mage through both gateways and all 130 countryside stops', async t => {
  // Use the browser worker's own message handler in an isolated JS runtime.
  const entry = new URL('../src/client/world-worker.js', import.meta.url)
  const adapter = `
    import { parentPort } from 'node:worker_threads'
    globalThis.self = { postMessage: data => parentPort.postMessage(data) }
    await import(${JSON.stringify(entry.href)})
    parentPort.on('message', data => self.onmessage({ data }))
  `
  const worker = new Worker(new URL('data:text/javascript,' + encodeURIComponent(adapter)))
  t.after(() => worker.terminate())
  for (const room of marches) {
    const state = { me: 'me', world: createWorld() }
    const p = join(state.world, 'me', 'Ilse')
    // Begin at the western ward arch. All further motion is simulation input.
    Object.assign(p, position(marchGates[2 * room.index][0]))
    cross(state, room)
    const points = Array.from({ length: 13 }, (_, i) => {
      const id = 'march' + i
      return { id, ...marchGoal(p, id) }
    }).sort((a, b) => b.x - a.x)
    const plan = marchPlan(room)
    for (const point of [...plan.gates, ...plan.camps, ...plan.villages]) {
      assert.ok(points.some(goal => goal.x === room.cx + point.x && goal.z === room.cz + point.z))
    }
    const width = await guide(state, room, points[0].id, worker)
    assert.ok(width > 1500 && width < 1800)
    if (room === marches.at(-1)) assert.ok(p.x > 40000)
    reload(state)
    cross(state, districts[room.index * 4 + 2])
    cross(state, room)
    // Return through all eight hunting sites and three village squares.
    for (const point of points.slice(1)) {
      await guide(state, room, point.id, worker)
      const stall = plan.villages.find(v => v.name === point.name)
      if (stall) assert.equal(marchShop(state.world.players.me), stall.stock)
    }
    cross(state, districts[room.index * 4])
    assert.equal(districtAtX(state.world.players.me.x), districts[room.index * 4])
  }
})

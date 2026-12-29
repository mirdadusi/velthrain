import test from 'node:test'
import assert from 'node:assert/strict'
import { marches, marchAt, marchPlan, marchHeight, marchPath, marchWalkable } from '../src/world/marches.js'
import { districts } from '../src/world/boroughs.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('Each pair of wards shares a surveyed province with two level bands', () => {
  const names = new Set()
  assert.equal(marches.length, 10)
  const lastTomb = districts.at(-1)
  assert.ok(marches[0].cx - marches[0].halfWidth > lastTomb.cx + lastTomb.halfWidth)
  for (const [i, room] of marches.entries()) {
    const plan = marchPlan(room)
    assert.equal(room.index, i)
    assert.equal(room.land, districts[i * 4].land)
    assert.equal(marchAt(room.cx - room.halfWidth, room.cz), room)
    assert.equal(marchAt(room.cx + room.halfWidth - 1, room.cz), room)
    assert.notEqual(marchAt(room.cx + room.halfWidth + 100, room.cz), room)
    assert.equal(marchPlan(room), plan)
    assert.deepEqual(plan.gates, [{ x: -680, z: 0 }, { x: 680, z: 0 }])
    assert.equal(plan.villages.length, 3)
    assert.equal(plan.camps.length, 8)
    for (const p of [room, ...plan.camps, ...plan.villages]) {
      assert.ok(p.name && !names.has(p.name), p.name)
      names.add(p.name)
    }
    for (const band of [1, 6])
      assert.equal(plan.camps.filter(p => p.minLevel === 10*i + band).length, 4)
    for (const v of plan.villages) {
      assert.ok(v.stock === 0 || v.stock === 1)
      assert.ok(!marchWalkable(room, v.x, v.z - 7))
      assert.ok(plan.roads[0].some(p => distance(p, v) === 0))
      assert.ok(plan.buildings.filter(b => distance(v, b) < 52).length >= 6)
      for (const other of plan.villages) if (other !== v) assert.ok(distance(v, other) > 250)
    }
    for (const c of plan.camps) {
      for (const other of [...plan.camps, ...plan.gates, ...plan.villages])
        if (c !== other) assert.ok(distance(c, other) > 130)
    }
    for (const wall of [...plan.trees, ...plan.rocks, ...plan.buildings])
      assert.ok(!marchWalkable(room, wall.x, wall.z))
  }
})

test('Merchant frontage, road surfaces, hunt formations and gates are level and unobstructed', () => {
  for (const room of marches) {
    const plan = marchPlan(room)
    const free = (x, z) => {
      assert.ok(marchWalkable(room, x, z), room.land + ' ' + x + ',' + z)
      assert.equal(marchHeight(room, x, z), 0.1)
    }
    for (const point of [...plan.villages, ...plan.outposts, ...plan.hunts, ...plan.camps, ...plan.gates]) {
      const r = point.stock == null ? 12 : 5
      for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++)
        if (x*x + z*z <= r*r) free(point.x + x, point.z + z)
    }
    for (const road of plan.roads) for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i]
      const n = Math.ceil(distance(a, b))
      for (let j = 0; j <= n; j++) free(a.x + (b.x - a.x)*j/n, a.z + (b.z - a.z)*j/n)
    }
    assert.ok(!marchWalkable(room, room.halfWidth+1, 0) && !marchWalkable(room, 0, -room.halfDepth-1))
    let max = -Infinity, min = Infinity
    for (let x = -room.halfWidth; x < room.halfWidth; x += 35) for (let z = -room.halfDepth; z < room.halfDepth; z += 35) {
      const base = marchHeight(room, x, z)
      max = Math.max(max, base)
      min = Math.min(min, base)
      const mid = (marchHeight(room, x + 5, z) + marchHeight(room, x, z + 5)) / 2
      assert.ok(Math.abs(marchHeight(room, x + 2.5, z + 2.5) - mid) < 1e-8)
    }
    assert.ok(max - min > 7)
  }
})

test('March guides link either gate, all villages and all camps from the road or the wilds', () => {
  for (const room of marches) {
    const { gates, villages, camps, walls } = marchPlan(room)
    const targets = [...gates, ...villages, ...camps]
    const origins = [...targets, {x: 797, z: -538}, {x: -790, z: 534}]
    for (const start of origins) for (const goal of targets) {
      const steps = marchPath(room, start, goal, 1)
      assert.ok(steps && steps.length < 48, room.name + ' ' + JSON.stringify({ start, goal }))
      let a = start
      for (const b of steps) {
        const n = Math.ceil(distance(a, b) * 2)
        for (let j = 1; j <= n; j++)
          assert.ok(marchWalkable(room, a.x + (b.x - a.x)*j/n, a.z + (b.z - a.z)*j/n), room.land)
        a = b
      }
      assert.ok(distance(a, goal) <= 1)
    }
    assert.equal(marchPath(room, gates[0], walls[0], 0), null)
    assert.equal(marchPath(room, gates[0], {x:room.halfWidth+1,z:0}, 0), null)
    assert.deepEqual(marchPath(room, gates[0], {x: -681, z: 0}, 2), [])
  }
})

test('A mage can rejoin the road when pressed against a tree, pier, market or house', () => {
  for (const room of marches) {
    const { gates, walls } = marchPlan(room)
    for (const w of walls) {
      const start = { x: w.x + (w.halfX || 0) + w.r + 0.301, z: w.z }
      const steps = marchPath(room, start, gates[0], 1)
      assert.ok(steps, room.land + ' ' + JSON.stringify(w))
      assert.equal(distance(steps.at(-1), gates[0]), 0)
    }
  }
})

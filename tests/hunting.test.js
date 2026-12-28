import assert from 'node:assert/strict'
import test from 'node:test'
import { createWorld, join, loadWorld, roomSaveView, saveWorld, step } from '../src/core/sim.js'
import { fieldFighter } from '../src/core/almanac.js'
import { readState } from '../src/net/stream.js'
import { finishNow } from '../src/render/slices.js'
import { terrainData, terrainIndices } from '../src/render/terrain-data.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { grove } from '../src/world/grove.js'
import { huntingGrounds } from '../src/world/hunting.js'
import { clearShot, height, walkable } from '../src/world/land.js'
import { interiorAt, LIMIT, regionAt, WAYPOINTS } from '../src/world/places.js'
import { plinths } from '../src/world/ranges.js'

const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const foes = (world) => world.enemies.filter((e) => e.hunting)
const place = (p, s, dx = 0, dz = 0) => Object.assign(p, { x: s.x + dx, z: s.z + dz })

test('Five new outdoor waystones have open approaches, physical beacons and clear shooting lanes', () => {
  assert.equal(LIMIT, 432)
  assert.equal(huntingGrounds.length, 5)
  for (const [i, s] of huntingGrounds.entries()) {
    assert.equal(WAYPOINTS[16 + i], s)
    assert.equal(interiorAt(s.x), -1)
    assert.equal(regionAt(s.x, s.z), s.name)
    const plinth = plinths[7 + i]
    assert.ok(!walkable(plinth.x, plinth.z))
    for (const [dx, dz] of directions) {
      for (let n = 0; n <= 32; n++) {
        const x = s.x + dx * n, z = s.z + dz * n
        assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 344)
        assert.ok(walkable(x, z))
        assert.ok(Math.abs(height(x, z) - height(s.x, s.z)) < 0.5)
      }
      assert.ok(clearShot(s, { x: s.x + dx * 32, z: s.z + dz * 32 }))
    }
  }
})

test('The western extension has open grassland between fields and retains clusters of trees', () => {
  function count(start) {
    let trees = 0, rocks = 0
    for (let x = start; x < start + 3; x++)
      for (let z = 9; z < 20; z++) {
        const sector = grove(x, z)
        trees += sector.trees.length
        rocks += sector.rocks.length
      }
    return { trees, rocks }
  }
  const verge = count(-32), interior = count(-25)
  assert.ok(verge.trees > 0 && verge.trees < interior.trees * 0.6)
  assert.ok(verge.rocks > 0 && verge.rocks < interior.rocks * 0.6)
})

test('All terrain detail settings retain the new outdoor tile positions and border heights', () => {
  const full = terrainIndices()
  for (const { x, z } of huntingGrounds) {
    const i = Math.floor(x / 24), j = Math.floor(z / 24)
    const { position, low, light } = finishNow(terrainData(i, j))
    const side = Math.sqrt(position.length / 3)
    const adjacent = finishNow(terrainData(i + 1, j, false))
    for (let k = 0; k < position.length; k += 3)
      assert.equal(position[k + 1], Math.fround(height(position[k], position[k + 2])))
    for (const indices of [low, light]) {
      assert.ok(indices.length < full.length)
      const samples = new Set(indices)
      for (let row = 0; row < side; row++) {
        const edge = row * side + side - 1
        assert.ok(samples.has(edge))
        assert.deepEqual(position.slice(edge * 3, edge * 3 + 3),
          adjacent.position.slice(row * side * 3, row * side * 3 + 3))
      }
    }
  }
})

test('Two hundred travellers share at most one foe per level and release distant encounters', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world, byId: new Map() }
  const visitors = Array.from({ length: 200 }, (_, i) => {
    const id = 'p' + i
    room.byId.set(id, { profile: { friends: [] } })
    return join(world, id, 'Guest' + i, { level: i % 100 + 1 })
  })
  step(world, {}, 0.5)
  assert.equal(foes(world).length, 0)
  for (const [i, p] of visitors.entries()) {
    const [dx, dz] = directions[i % 4]
    place(p, huntingGrounds[Math.floor(i / 4) % 5], dx * 7, dz * 7)
  }
  step(world, {}, 1)
  const roster = foes(world)
  assert.deepEqual(roster.map((e) => e.level), Array.from({ length: 100 }, (_, i) => i + 1))
  for (const e of roster) {
    assert.equal(e.hunting, e.level)
    assert.equal(fieldFighter(e), e.level > 2)
    assert.ok(walkable(e.x, e.z))
    assert.ok(clearShot(huntingGrounds[Math.floor((e.level - 1) / 20)], e))
  }
  const peer = { id: 'p0', packed: true }
  const first = readState(null, JSON.parse(realmBroadcast(room, [])(peer)), peer.id)
  assert.equal(foes(first).length, 20)
  assert.ok(foes(first).every((e) => e.level <= 20))
  const restored = loadWorld(roomSaveView(world), { party: true })
  assert.deepEqual(foes(restored), roster)
  for (const p of visitors) place(p, WAYPOINTS[0])
  step(world, {}, 0.5)
  assert.equal(foes(world).length, 0)
  assert.ok(visitors.every((p) => p.kills === 0 && p.xp === 0))
  const second = readState(first, JSON.parse(realmBroadcast(room, [])(peer)), peer.id)
  assert.equal(foes(second).length, 0)
})

test('A first hunt earns XP, persists through reload and cannot respawn on top of a mage', () => {
  let world = createWorld()
  let p = join(world, 'me', 'Moss')
  const s = huntingGrounds[0]
  step(world, { me: { action: 'travel:16' } })
  for (let i = 0; i < 20; i++) step(world, { me: { z: -1 } }, 0.1)
  const first = foes(world)[0]
  for (let i = 0; i < 40 && p.kills === 0; i++) step(world, { me: { cast: 0, auto: true } }, 0.1)
  assert.equal(p.kills, 1)
  assert.ok(p.xp > 0)
  assert.equal(foes(world).length, 4)
  assert.ok(Math.abs(world.hordeReturns[1] - world.time - 35) < 0.11)
  const wounded = foes(world).at(-1)
  wounded.hp--
  const saved = saveWorld(world)
  world = loadWorld(saved)
  p = world.players.me
  assert.deepEqual(foes(world), foes(saved.world))
  assert.equal(foes(world).at(-1).hp, wounded.hp)
  place(p, WAYPOINTS[0])
  step(world, {}, 1)
  assert.equal(foes(world).length, 0)
  place(p, s, 0, -7)
  world.time = world.hordeReturns[1] - 1
  step(world, {}, 0.5)
  assert.equal(foes(world).length, 4)
  place(p, first.home)
  step(world, {}, 1)
  assert.equal(foes(world).length, 4)
  place(p, s, 0, -7)
  step(world, {}, 0.5)
  assert.equal(foes(world).length, 5)
  const next = foes(world).find((e) => e.hunting === 1)
  assert.notEqual(next.id, first.id)
  assert.equal(next.hp, first.maxHp)
  assert.equal(world.hordeReturns[1], undefined)
})

test('Malformed or duplicate slots fail restore and private deadlines stay off the wire', () => {
  const world = createWorld()
  const p = join(world, 'me', 'Thorn')
  place(p, huntingGrounds[0], 0, -7)
  step(world, {}, 0.5)
  const saved = saveWorld(world)
  for (const returns of [{ 0: 12 }, { 1: 12 }, { 6: -1 }, { 6: 70 }, { 101: 12 }, { undefined: 5 }, []]) {
    saved.world.hordeReturns = returns
    assert.equal(!!loadWorld(saved), false, JSON.stringify(returns))
  }
  saved.world.hordeReturns = { 6: 20 }
  assert.ok(loadWorld(saved))
  saved.world.enemies.push({ ...foes(saved.world)[0], id: 'extra' })
  assert.equal(!!loadWorld(saved), false)
  const room = { world, byId: new Map([['me', { profile: { friends: [] } }]]) }
  world.hordeReturns = { 6: 20 }
  const send = realmBroadcast(room, [])
  for (const legacy of [false, true])
    assert.doesNotMatch(send({ id: 'me' }, legacy), /hordeReturns/)
})

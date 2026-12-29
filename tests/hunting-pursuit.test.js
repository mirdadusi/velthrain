import assert from 'node:assert/strict'
import test from 'node:test'
import { createWorld, join, step } from '../src/core/sim.js'
import { huntingGroundAt, huntingGrounds } from '../src/world/hunting.js'
import { walkable } from '../src/world/land.js'

const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]]

// Probe both filters in the ground lookup. Tangents parallel to the edge
// hit its circular distance check. Inward tangents also hit the rim check.
test('All twenty lane tangents qualify for pursuit without moving the open terrain and label boundaries', () => {
  for (const stone of huntingGrounds) for (const [dx, dz] of directions) {
    const { x, z } = stone
    for (const radius of [26, 35, 42, 63, 72])
      assert.equal(huntingGroundAt(x+dx*radius, z+dz*radius, radius), undefined)
    assert.equal(huntingGroundAt(x+dx*72, z+dz*72, 72, true), stone)
    assert.equal(huntingGroundAt(x+dx*72.01, z+dz*72.01, 72, true), undefined)
  }
})

test('A second visitor at a walkable Vale tangent keeps a wounded pack until the last visitor leaves pursuit', () => {
  const world = createWorld()
  world.publicRealm = true
  const scout = join(world, 'scout', 'Scout')
  const witness = join(world, 'witness', 'Witness')
  const roster = () => world.enemies.filter(e => e.hunting).map(e => [e.id, e.hunting, e.hp])
  const visited = new Set()
  for (const stone of huntingGrounds) for (const [lane, [dx, dz]] of directions.entries()) {
    // Some outer lanes end at a cliff or at the map boundary.
    const at = distance => ({ x: stone.x + dx * (24 + distance), z: stone.z + dz * (24 + distance) })
    if (![48, 48.01].map(at).every(({ x, z }) => walkable(x, z))) continue
    const name = stone.name + ' lane ' + lane
    visited.add(name)
    Object.assign(scout, at(-18))
    Object.assign(witness, at(48))
    step(world, {}, 0.25)
    const first = stone.minLevel + 5 * lane
    assert.deepEqual(roster().map(([, slot]) => slot), [first, first+1, first+2, first+3, first+4], name)
    world.enemies.find(e => e.hunting === first+1).hp--
    const before = roster()
    Object.assign(scout, at(48.01))
    step(world, {}, 0.25)
    assert.deepEqual(roster(), before, name + ' lost its wounded pack at 48 m')
    Object.assign(witness, at(48.01))
    step(world, {}, 0.25)
    assert.deepEqual(roster(), [], name + ' persisted beyond 48 m')
    Object.assign(witness, at(48))
    step(world, {}, 0.25)
    assert.deepEqual(roster(), [], name + ' woke outside the 18 m activation radius')
  }
  assert.ok(visited.has('Bracken Run lane 0') && visited.has('Bracken Run lane 1'))
})

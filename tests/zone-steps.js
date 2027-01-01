import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { readState } from '../src/net/stream.js'
import { nearbyMages, realmBroadcast } from '../src/server/realm-stream.js'
import { worldZones } from '../src/server/world-zones.js'
import { interiorAt } from '../src/world/places.js'

function receive(peer, send) {
  const packet = JSON.parse(send(peer))
  peer.view = readState(peer.view, packet, peer.id)
  return packet
}

function enter({ room }) {
  return step(room.world, { a: { action: 'enter:2' }, b: { action: 'enter:2' } }, 0.05)
}

export const zoneSteps = {
  'a hundred isolated groups of two travellers'(c) {
    c.groups = Array.from({ length: 200 }, (_, id) => ({
      id, x: (Math.floor(id / 2) % 10 - 5) * 192 + 3, z: (Math.floor(id / 20) - 5) * 192 + 3,
    }))
    c.key = p => Math.floor(p.x / 6) * 4096 + Math.floor(p.z / 6)
  },
  'each group looks around before a mage reaches the exact outer boundary'(c) {
    const zones = () => worldZones(c.groups, [], c.key)
    c.probes = []
    for (const zone of zones().values()) {
      const get = zone.cells.get.bind(zone.cells)
      let probes
      zone.cells.get = k => { probes++; return get(k) }
      for (const [key, [first, second]] of zone.cells) {
        probes = 0
        assert.deepEqual(nearbyMages(zone, key, first), [first, second])
        c.probes.push(probes)
      }
    }
    const first = c.groups[0]
    Object.assign(c.groups[2], { x: first.x + 48, z: first.z })
    Object.assign(c.groups[3], { x: first.x - 48.001, z: first.z })
    const zone = [...zones().values()].find(z => z.mages.has(first.id))
    c.arrival = nearbyMages(zone, c.key(first), first).map(p => p.id)
  },
  'isolated groups check at most nine fine cells each and the arrival remains visible'(c) {
    assert.equal(c.probes.length, 100)
    assert.deepEqual(c.arrival, [0, 1, 2])
    assert.ok(Math.max(...c.probes) <= 9, 'fine cells checked per group: ' + Math.max(...c.probes))
  },
  'sixteen road observers sharing a march with a distant pack'(c) {
    const world = Object.assign(createWorld(), { publicRealm: true, enemies: [] })
    c.room = { world }
    c.observers = []
    // Both endpoints are exactly 48 m from the centre. The next is 1 mm outside.
    for (let i = 0; i < 16; i++) {
      const peer = { id: 'm' + i, moving: true }
      const x = 73923 + i * 144
      Object.assign(join(world, peer.id, 'Moss'), { x, z: 3 })
      c.observers.push(peer)
      for (const dx of [48, -48, 48.001, -48.001])
        world.enemies.push({ id: 'enemy' + world.enemies.length, kind: 'wraith', hp: 1, x: x + dx, z: 3 })
    }
    c.reads = 0
    world.enemies.push({ id: 'far', kind: 'knight', hp: 1, z: 1300,
      get x() { c.reads++; return 75000 } })
  },
  'each cell receives the enemies on its own visibility boundary'(c) {
    const send = realmBroadcast(c.room, [])
    for (const peer of c.observers) receive(peer, send)
  },
  'each view keeps the exact local order without testing the distant pack in every cell'(c) {
    for (const [i, peer] of c.observers.entries())
      assert.deepEqual(peer.view.enemies.map(e => e.id), ['enemy' + (i*4), 'enemy' + (i*4+1)])
    assert.ok(c.reads < c.observers.length, c.reads + ' distant reads')
  },
  'two mages at the crypt gate and a witness on the road'(c) {
    const world = createWorld()
    world.publicRealm = true
    c.room = { world }
    c.a = { id: 'a', packed: true }
    c.b = { id: 'b' }
    c.road = { id: 'road' }
    for (const p of [c.a, c.b, c.road]) join(world, p.id, p.id)
    step(world, { a: { action: 'travel:5' }, b: { action: 'travel:5' } }, 0.05)
    c.gate = { x: world.players.a.x, z: world.players.a.z }
    const send = realmBroadcast(c.room, [])
    for (const p of [c.a, c.b, c.road]) receive(p, send)
  },
  'both mages enter and leave a spell at the gate'(c) {
    const events = enter(c)
    c.room.world.bolts.push({ ...c.gate, id: 'arrow', kind: 'arcane', owner: 'a', life: 0.8 })
    events.unshift({ type: 'cast', id: 'a', ...c.gate }, { type: 'level', id: 'a', value: 10, ...c.gate })
    const send = realmBroadcast(c.room, events)
    for (const p of [c.a, c.b, c.road]) p.events = receive(p, send).events
    c.legacy = JSON.parse(send(c.road, true))
  },
  'they see one shared set of crypt guardians and only the witness sees the road spell'(c) {
    for (const p of [c.a, c.b]) {
      assert.deepEqual(Object.keys(p.view.players).sort(), ['a', 'b'])
      assert.equal(p.view.enemies.filter(e => e.kind === 'warden' && e.dungeon === 0).length, 3)
      assert.ok(p.view.enemies.every(e => interiorAt(e.x) === 2))
      assert.equal(p.view.bolts.length, 0)
      assert.ok(!p.events.some(e => e.type === 'cast'))
      assert.equal(p.events.filter(e => e.type === 'level').length, p === c.a ? 1 : 0)
    }
    assert.deepEqual(c.a.view.enemies, c.b.view.enemies)
    for (const { world, events } of [c.legacy, { world: c.road.view, events: c.road.events }]) {
      assert.deepEqual(Object.keys(world.players), ['road'])
      assert.equal(world.online, 3)
      assert.ok(world.enemies.every(e => interiorAt(e.x) < 0))
      assert.equal(world.bolts[0].owner, 'a')
      assert.equal(events.filter(e => e.type === 'cast').length, 1)
      assert.equal(events.filter(e => e.type === 'level').length, 1)
    }
  },
  'one receiver misses entry and collection of a potion'(c) {
    const w = c.room.world
    const a = w.players.a
    a.potions = 2
    const events = enter(c)
    w.drops.push({ id: 'one', owner: a.id, x: a.x, z: a.z, slot: 'potion' })
    events.push(...step(w, { a: { action: 'pickup' } }, 0.05))
    assert.equal(a.potions, 3)
    receive(c.b, realmBroadcast(c.room, events))
    const send = realmBroadcast(c.room, step(w, {}, 0.05))
    c.back = receive(c.a, send)
    c.steady = receive(c.b, send)
  },
  'the next view restores the crypt and the reward once without replaying pickup'(c) {
    assert.equal(c.back.patch.reset, true)
    assert.equal(c.steady.patch.reset, false)
    assert.equal(interiorAt(c.a.view.players.a.x), 2)
    assert.equal(c.a.view.players.a.potions, 3)
    assert.deepEqual(c.a.view.drops, [])
    assert.ok(!c.back.events.some(e => e.type === 'loot'))
    const fresh = { id: 'a', packed: true }
    receive(fresh, realmBroadcast(c.room, []))
    assert.equal(fresh.view.players.a.potions, 3)
    assert.equal(c.room.world.players.a.potions, 3)
  },
}

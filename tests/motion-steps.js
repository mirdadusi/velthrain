import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

export function watchRoad(c, packed = true) {
  const world = Object.assign(createWorld(), { publicRealm: true })
  c.hero = Object.assign(join(world, 'me', 'Moss'), { x: 74509, z: -108 })
  const room = c.room = { world }
  c.original = { id: 'me', packed }
  c.short = { id: 'me', packed, moving: true }
  c.send = (peers = [c.original, c.short], events = []) => {
    const send = realmBroadcast(room, events)
    for (const peer of peers) {
      peer.packet = JSON.parse(send(peer))
      peer.view = readState(peer.view, peer.packet, peer.id)
    }
  }
  step(world, {}, .3)
  c.send()
  assert.equal(c.short.view.enemies.length, 2)
}

export const motionSteps = {
  'ordinary and position-aware readers watching the same Harrow Dell patrol'(c) {
    watchRoad(c)
  },
  'the shared pair walks and the owner stays still'(c) {
    for (let i = 0; i < 10; i++) {
      step(c.room.world, {}, .1)
      c.send()
      assert.deepEqual(c.original.view, c.short.view)
    }
  },
  'both readers see identical frames while movement costs less than half and the idle owner sends no fields'(c) {
    const bytes = p => Buffer.byteLength(JSON.stringify(p.packet.patch.enemies))
    assert.ok(bytes(c.short) < bytes(c.original) / 2, bytes(c.short) + ' vs ' + bytes(c.original))
    assert.deepEqual(c.short.packet.hero, {})
  },
  'the position-aware reader misses an update while the owner casts'(c) {
    const events = step(c.room.world, { me: { cast: 0, ax: 74500, az: -118 } }, .1)
    c.send([c.original], events)
    step(c.room.world, {}, .1)
    c.send()
  },
  'only that reader gets a fresh patrol and complete private controls'(c) {
    assert.equal(c.original.packet.patch.reset, false)
    assert.equal(c.short.packet.patch.reset, true)
    assert.deepEqual(c.short.packet.hero, JSON.parse(JSON.stringify(c.hero)))
    assert.ok(c.hero.cd[0] > 0)
    assert.equal(c.short.packet.patch.enemies.filter(e => e.scout).length, 2)
    step(c.room.world, {}, .1)
    c.send()
    assert.ok(c.short.packet.patch.enemies.every(row => row.length === 3))
    assert.deepEqual(c.short.view, c.original.view)
  },
}

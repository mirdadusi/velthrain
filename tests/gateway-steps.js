import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { readState } from '../src/net/stream.js'
import { canDeliver, sendState } from '../src/server/delivery-gateway.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

export function receiver(id) {
  const ws = {
    readyState: 1, bufferedAmount: 0, messages: [],
    send(text) { this.messages.push(JSON.parse(text)) },
    close(code) { this.closed = code; this.readyState = 2 },
    terminate() { this.closed = 1006; this.readyState = 2 },
  }
  return { id, ws, actions: [], input: {} }
}

export const gatewaySteps = {
  'a compact socket with a baseline sent at zero'(c) {
    c.room = { lastBroadcastAt: 0 }
    c.state = '{"type":"state","events":[]}'
    c.peer = { ...receiver('owner'), stream: 2, room: c.room }
    c.other = { ...receiver('friend'), stream: 2, room: c.room }
    for (const peer of [c.peer, c.other]) sendState(peer, c.state, undefined, 0)
  },
  'only that socket drains after a delayed publication'(c) {
    c.peer.ws.bufferedAmount = 256 * 1024
    c.room.lastBroadcastAt = 50
    assert.equal(canDeliver(c.peer, 50), false)
    sendState(c.other, c.state, undefined, 50)
    c.peer.ws.bufferedAmount = 1025
    c.peer.ack = 8
    Object.assign(c.room, { lastBroadcastAt: 450, simulationMs: 3.2, publicationMs: 350.8 })
    for (const peer of [c.peer, c.other]) {
      assert.equal(canDeliver(peer, 450), true)
      sendState(peer, c.state, undefined, 456)
    }
  },
  'its next state identifies the skipped send and separates room work from queue pressure'(c) {
    const [baseline, resumed] = c.peer.ws.messages
    assert.deepEqual(baseline.dt, [0, 0, 0, 0, 0, 0])
    assert.deepEqual(resumed, { type: 'state', events: [], ack: 8, dt: [456, 3, 351, 6, 2, 1] })
    assert.deepEqual(c.other.ws.messages.at(-1), { type: 'state', events: [], dt: [406, 3, 351, 6, 0, 0] })
    sendState(c.peer, c.state, undefined, 458)
    assert.equal(c.peer.ws.messages.at(-1).dt[5], 0)
  },
  'three compact readers watching the same fight'(c) {
    const world = createWorld()
    world.publicRealm = true
    const members = ['current', 'owner', 'stalled'].map(id => {
      join(world, id, id)
      return { ...receiver(id), stream: 2, packed: true }
    })
    world.drops.push({ id: 'flask', owner: 'owner', slot: 'potion', x: 1, z: 1 })
    c.room = { world, members }
    c.update = (now, events = []) => {
      const project = realmBroadcast(c.room, events)
      for (const peer of members) {
        if (!canDeliver(peer, now)) continue
        sendState(peer, project(peer))
        peer.view = readState(peer.view, peer.ws.messages.at(-1), peer.id)
      }
    }
    c.update(0)
  },
  'two readers fall behind and one drains after a pickup'(c) {
    const { world, members: [, owner, stalled] } = c.room
    owner.ws.bufferedAmount = stalled.ws.bufferedAmount = 256 * 1024
    c.update(100)
    owner.ws.bufferedAmount = 128 * 1024
    world.drops.length = 0
    world.players.owner.gold += 17
    acceptInput(owner, { seq: 42, x: 1 }, 200)
    inputForStep(owner, 200)
    c.update(200, [{ type: 'gold', id: 'owner', value: 17 }])
    acceptInput(owner, { seq: 43, x: 0 }, 250)
    owner.ws.bufferedAmount = 64 * 1024
    c.update(300, [{ type: 'xp', id: 'current', value: 5 }])
    c.update(5100)
  },
  'one stays current, one gets a private reset and only the stalled reader disconnects'(c) {
    const { world, members: [current, owner, stalled] } = c.room
    assert.equal(current.ws.messages.length, 5)
    assert.equal(current.ws.closed, undefined)
    assert.ok(current.ws.messages.slice(1).every(m => !m.patch.reset && m.ack === undefined))
    assert.equal(current.view.players.owner.gold, undefined)
    assert.deepEqual(current.view.drops, [])
    assert.deepEqual(current.ws.messages[2].events, [])
    assert.equal(owner.ws.messages.length, 3)
    const reset = owner.ws.messages[1]
    assert.equal(reset.patch.reset, true)
    assert.deepEqual(reset.hero, JSON.parse(JSON.stringify(world.players.owner)))
    assert.equal(reset.ack, 42)
    assert.deepEqual(reset.drops, [])
    assert.deepEqual(reset.events, [])
    assert.ok(!owner.ws.messages[2].patch.reset)
    assert.equal(owner.ws.closed, undefined)
    assert.equal(stalled.ws.messages.length, 1)
    assert.equal(stalled.ws.closed, 1006)
  },
}

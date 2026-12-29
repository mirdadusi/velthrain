import assert from 'node:assert/strict'
import { createWorld, join, roomSaveView, loadWorld, step } from '../src/core/sim.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { districts } from '../src/world/boroughs.js'
import { wardPoints } from '../src/client/boroughs.js'
import { huntingGrounds } from '../src/world/hunting.js'
import { marchRoutes } from '../src/client/marches.js'
import { pathTo } from '../src/world/paths.js'
import { walkable, clearShot } from '../src/world/land.js'

// Exercise packet visibility and restore at the existing realm limit.
// Moving the first twenty peers covers 220 packs without raising admission.
function survey(room, peers) {
  step(room.world, {}, 0.3)
  const send = realmBroadcast(room, [])
  const counts = peers.map(peer => {
    peer.view = readState(peer.view ?? null, JSON.parse(send(peer)), peer.id)
    assert.ok(Math.abs(peer.hero.x - peer.view.players[peer.id].x) < 0.1)
    return peer.view.enemies.filter(e => e.hunting).length
  })
  const restored = loadWorld(JSON.parse(JSON.stringify(roomSaveView(room.world))), { party:true })
  const active = world => world.enemies.filter(e => e.hunting).map(e => e.hunting)
  return { counts, slots: active(room.world), saved: active(restored) }
}

export const marchSteps = {
  'two hundred mages at separate hunting sites across the ten lands'(ctx) {
    const world = createWorld()
    world.publicRealm = true
    ctx.room = { world, byId: new Map() }
    const sites = [
      ...huntingGrounds.flatMap(g => [[7,0],[-7,0],[0,7],[0,-7]].map(([x,z]) =>
        ({ x:g.x+x, z:g.z+z, count:20 }))),
      ...districts.flatMap(d => wardPoints(d).filter(p => p.kind === 'seal').map(c =>
        ({ x:c.x + (d.crypt ? 0 : Math.sign(d.cx-c.x)*16), z:c.z + (d.crypt ? 16 : 0), count:d.crypt ? 20 : 10 }))),
      ...marches.flatMap(m => marchPlan(m).camps.map(c => ({ x:m.cx+c.x, z:m.cz+c.z+16, count:5 }))),
    ]
    ctx.rest = sites.slice(200)
    ctx.peers = sites.slice(0,200).map(({x,z,count},i) => {
      const id = 'p' + i
      ctx.room.byId.set(id,{profile:{friends:[]}})
      const hero = Object.assign(join(world,id,'Walker'+i), {x,z})
      return {id, packed:!!(i%2), hero, count}
    })
  },
  'some mages move from the Vale to the farthest roads and then everyone leaves the hunts'(ctx) {
    const { room, peers } = ctx
    ctx.first = survey(room, peers)
    for (const [i, {x,z}] of ctx.rest.entries()) Object.assign(peers[i].hero, { x,z })
    ctx.next = survey(room, peers)
    for (const peer of peers) Object.assign(peer.hero,{ x:0, z:0 })
    ctx.empty = survey(room, peers)
  },
  'each visitor sees only local hunting packs and a save restores every occupied slot once'(ctx) {
    const { first, next, empty } = ctx
    assert.deepEqual(first.counts, ctx.peers.map(p => p.count))
    assert.deepEqual(next.counts, ctx.peers.map((p,i) => ctx.rest[i]?.count ?? p.count))
    assert.ok(empty.counts.every(n => n === 0))
    assert.equal(new Set([...first.slots,...next.slots]).size, 1100)
    for (const stage of [first,next,empty]) {
      assert.equal(stage.slots.length, stage === empty ? 0 : 1000)
      assert.equal(new Set(stage.slots).size, stage.slots.length)
      assert.deepEqual(stage.saved, stage.slots)
    }
  },
  'a traveller at the western gateway of each countryside'(ctx) {
    assert.equal(marches.length, 10)
    ctx.trips = marches.map(room => ({ room, start: { x: room.cx - 680, z: room.cz } }))
  },
  'the traveller asks for the eastern settlement'({ trips }) {
    for (const trip of trips) trip.route = pathTo(trip.start, { x: trip.room.cx + 680, z: trip.room.cz }, 1.5)
  },
  'every route crosses at least thirteen hundred metres of walkable land'({ trips }) {
    for (const { room, start, route } of trips) {
      let prev = start, length = 0
      assert.ok(route?.length, room.name)
      for (const p of route) {
        assert.ok(walkable(p.x, p.z) && clearShot(prev,p), room.name)
        length += Math.hypot(p.x-prev.x,p.z-prev.z)
        prev = p
      }
      assert.ok(length >= 1300 && Math.hypot(prev.x-room.cx-680,prev.z-room.cz) <= 1.6)
    }
  },
  'the traveller opens each road map'({ trips }) {
    for (const trip of trips) trip.menu = marchRoutes(Object.freeze(trip.start), trip.room)
  },
  'each map offers two exits three villages and eight hunting destinations without starting a journey'({ trips }) {
    for (const { menu, start, room } of trips) {
      assert.equal(menu.match(/data-do="(?:guide:march|march:)/g)?.length, 13)
      assert.deepEqual(start, {x:room.cx - 680,z:room.cz})
    }
  },
}

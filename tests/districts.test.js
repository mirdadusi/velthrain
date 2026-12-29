import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld, validAction } from '../src/core/sim.js'
import { districts, districtAtX, wardPlan } from '../src/world/boroughs.js'
import { wardPoints, gateRoutes } from '../src/client/boroughs.js'
import { interaction, atlas, trader } from '../src/client/expansion.js'
import { travelTarget } from '../src/client/travel-preview.js'
import { walkable, clearShot } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { interiorAt, ROOMS } from '../src/world/places.js'
import { journeys } from '../src/expeditions/expedition-ui.js'
import { expeditionAt } from '../src/expeditions/regions.js'
import { crossing } from '../src/expeditions/expedition-actions.js'
import { wardWalker } from '../src/world/streets.js'
import { validHordes } from '../src/core/hordes.js'
import { sceneZone } from '../src/server/world-zones.js'
import { huntingGrounds } from '../src/world/hunting.js'

const put = (p, point, x = 0, z = 0) => Object.assign(p, { x: point.x + x, z: point.z + z })
const act = (w, action) => step(w, { me: { action } })
const active = w => w.enemies.filter(e => e.hunting)

test('Each original gate opens a connected, named district with a local shop, tomb and two-way travel', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Ilse')
  assert.equal(new Set(districts.map(r => r.land)).size, 10)
  assert.equal(new Set(districts.map(r => r.settlement)).size, 20)
  assert.equal(new Set(districts.map(r => r.name)).size, 40)
  assert.equal(interiorAt(10000), 43)
  for (const d of districts) {
    put(p, d)
    assert.ok(walkable(p.x, p.z), d.name)
    const action = 'cross:' + d.id
    if (!d.crypt) assert.ok(gateRoutes(p).includes(action), d.name)
    assert.equal(interaction(p,w)[0], action)
    assert.ok(validAction(action))
    assert.ok(crossing(action), 'trade barrier at ' + d.name)
    const preview = travelTarget(action, p)
    act(w, action)
    assert.deepEqual({x:p.x,z:p.z}, preview)
    assert.equal(districtAtX(p.x), d)
    assert.equal(sceneZone(p.x), d)
    assert.equal(ROOMS[44 + d.id], d)
    assert.equal(interaction(p,w)[0], 'exit')
    assert.match(atlas(p,w), /guide:ward1/)
    const points = wardPoints(d)
    for (const a of points) {
      assert.ok(walkable(a.x, a.z), d.name + a.name)
      for (const b of points) assert.ok(pathTo(a, b), d.name + ' ' + a.name + ' to ' + b.name)
    }
    const restored = loadWorld(saveWorld(w))
    assert.equal(districtAtX(restored.players.me.x), d)
    if (!d.crypt) {
      const plan = wardPlan(d)
      assert.ok(plan.buildings.length >= 30)
      const wall = plan.buildings[0]
      assert.ok(!walkable(d.cx + wall.x, wall.z))
      assert.ok(!clearShot({x:d.cx+wall.x,z:wall.z-11},{x:d.cx+wall.x,z:wall.z+11}))
      assert.ok(clearShot(points[3], points[4]))
      put(p, d.market)
      assert.equal(trader(p), d.market.stock)
      assert.equal(interaction(p,w)[0], 'shop')
      Object.assign(p, { gold: 25, potions: 1 })
      act(w, 'buy:0')
      assert.equal(p.potions, 2)
      assert.equal(p.gold, 13)
      act(w, 'exit')
      assert.equal(districtAtX(p.x), d)
      put(p, preview)
    }
    act(w,'exit')
    assert.deepEqual([p.x,p.z],[d.x,d.z])
  }
})

test('Both gates on each expedition have a walking route from the arrival station and back', () => {
  for (const gate of districts.filter(d => !d.crypt && d.land !== 'Vale')) {
    const trip = expeditionAt(gate.x)
    const station = { x: trip.cx, z: trip.entryZ }
    const region = journeys[trip.key].region
    assert.ok(pathTo(station, gate, 1.6), gate.name)
    assert.ok(pathTo(gate, station, 1.6), gate.name)
    // The guide stops short of the gate. Arriving at any angle should
    // show the destination settlement, including the Gullwatch headland.
    for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      assert.equal(region({ x: gate.x + 1.6 * dx, z: gate.z + 1.6 * dz }), gate.settlement)
    }
  }
})

test('All 120 camps across ten lands use distinct spawn slots, fixed levels and mixed dispositions', () => {
  const seen = new Set()
  const w = createWorld()
  const p = join(w, 'me', 'Ilse')
  for (const d of districts) {
    for (const camp of wardPoints(d).filter(p => p.kind === 'seal')) {
      put(p, camp, d.crypt ? 0 : Math.sign(d.cx - camp.x)*16, d.crypt ? 16 : 0)
      step(w, {}, 0.3)
      const group = active(w).filter(e => Math.hypot(e.home.x - camp.x,e.home.z - camp.z) < 6)
      assert.equal(group.length, 5, d.name + ' ' + camp.name)
      assert.equal(group.filter(e => e.peaceful).length, 2)
      assert.deepEqual(group.map(e => e.level), [0,1,2,3,4].map(n => d.minLevel + n))
      for (const e of group) {
        assert.ok(!seen.has(e.hunting))
        seen.add(e.hunting)
        assert.ok(walkable(e.home.x, e.home.z))
        assert.ok(clearShot(e.home, camp))
      }
      assert.equal(validHordes(w), true)
    }
  }
  assert.equal(seen.size, 600)
  put(p, {x: 0,z: 0})
  step(w,{},0.3)
  assert.equal(active(w).length, 0)
})

test('No forged, distant, in-combat, dead or cross-continent passage', () => {
  const w = createWorld(), p = join(w, 'me', 'Ilse')
  for (const id of [-1,40,'0:1','01','NaN']) assert.equal(validAction('cross:' + id), false)
  act(w, 'cross:0')
  assert.equal(p.x, 0)
  put(p, districts[0])
  act(w,'cross:2')
  p.combat = 2
  act(w,'cross:0')
  p.combat = 0
  p.hp = 0
  act(w,'cross:0')
  assert.equal(p.x, districts[0].x)
})

test('Street traffic follows open roads through every ward', () => {
  for (const ward of districts.filter(d => !d.crypt)) {
    for (let i = 0; i < 7; i++) {
      for (let t = 0; t <= 262; t += 0.5) {
        const { x, z } = wardWalker(ward, i, t)
        assert.ok(walkable(x, z), ward.name)
      }
    }
  }
})

test('Patrol wraiths alternate between hostile and peaceful routes across saves', () => {
  const w = createWorld()
  join(w, 'me', 'Ilse')
  const patrol = world => world.enemies.filter(e => e.kind === 'wraith' && e.post != null)
  const route = patrol(w).map(e => !!e.peaceful)
  assert.ok(route.length > 1)
  assert.deepEqual(route, route.map((_, i) => i % 2 === 1))
  for (const e of patrol(w)) delete e.peaceful // earlier save without a stance
  assert.deepEqual(patrol(loadWorld(saveWorld(w))).map(e => !!e.peaceful), route)
})

test('Only damage wakes a peaceful knight, never proximity, other victims or a former fight', () => {
  const w = createWorld(), p = join(w,'me','Ilse')
  const s = huntingGrounds[0]
  put(p, s, 0, -7)
  step(w, {}, 0.3)
  const knight = w.enemies.find(e => e.hunting === 2)
  w.enemies = [knight]
  put(p, knight, 0, 1.8)
  const visitor = join(w, 'v','Fin')
  put(visitor, knight, 0.4, 0)
  p.safe = visitor.safe = 0
  step(w, {}, 1)
  assert.equal(knight.aggro,false)
  step(w, {me:{cast:0,auto:true}}, 0.3)
  assert.ok(knight.hp < knight.maxHp)
  assert.equal(knight.aggro,true)
  assert.equal(knight.tx, p.x)
  assert.equal(knight.tz, p.z)
  step(w, {}, 0.95)
  assert.equal(visitor.hp,visitor.maxHp)
  assert.ok(p.hp < p.maxHp)
  put(p, s)
  step(w,{},0.5)
  assert.equal(knight.aggro,false)
  put(p,knight,0,1)
  step(w,{},0.6)
  assert.equal(knight.aggro,false)
  // Loot credit lasts longer than hostility. A second fight belongs to
  // the new attacker even when the former attacker is standing closer.
  put(visitor, knight, 0, 1.8)
  const before = p.hp
  step(w, { v: { cast: 0, auto: true } }, 0.3)
  assert.equal(knight.aggro, true)
  assert.equal(knight.tz, visitor.z)
  step(w, {}, 0.95)
  assert.ok(visitor.hp < visitor.maxHp)
  assert.equal(p.hp, before)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { createWorld, join, loadWorld, profileOf, roomSaveView, saveWorld, step, validAction } from '../src/core/sim.js'
import { validHordes } from '../src/core/hordes.js'
import { crossing } from '../src/expeditions/expedition-actions.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { sceneZone } from '../src/server/world-zones.js'
import { districts, districtAtX } from '../src/world/boroughs.js'
import { walkable, clearShot } from '../src/world/land.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { marchDoor, marchGates } from '../src/world/march-gates.js'

const act = (w, action) => step(w, { me: { action } })
const foes = w => w.enemies.filter(e => e.hunting >= 2001)

test('Only registered march doors can cross, and every crossing respects the trade barrier', () => {
  for (let i = 0; i < 40; i++) {
    const action = 'march:' + i
    assert.ok(validAction(action), action)
    assert.ok(crossing(action), action)
  }
  for (const id of [-1, 40, '01', '1:2', 'NaN', '0.5', '']) {
    assert.equal(validAction('march:' + id), false)
    assert.equal(crossing('march:' + id), false)
  }
})

const local = (room, pt, offset = 0) => ({ x: room.cx + pt.x, z: room.cz + pt.z + offset })

test('All twenty wards lead to their own march and back, preserving the campaign after a restart', () => {
  let world = createWorld()
  let p = join(world, 'me', 'Moss', { quests: [2, -1, 0, 1], eirnQuest: 2, sunQuest: 1,
    northQuest: 3, selkaQuest: 1, dhoramQuest: 4, tuning: 1, lethraQuest: 4, bearing: 2,
    avaraQuest: 4, knots: 1, mirethQuest: 1, lamps: 1, othrysQuest: 1, weights: 3 })
  const before = profileOf(p)
  for (const ward of districts.filter(d => !d.crypt)) {
    const room = marches[Math.floor(ward.index / 2)]
    const arrival = local(room, marchPlan(room).gates[ward.index % 2])
    const { x, z } = marchGates[ward.index][0]
    const arch = { x, z }
    Object.assign(p, arch)
    const door = marchDoor(p)
    assert.equal(door.action, 'march:' + 2 * ward.index)
    assert.ok(act(world, door.action).some(e => e.type === 'travel' && e.name === door.name))
    assert.deepEqual({ x: p.x, z: p.z }, arrival)
    assert.equal(sceneZone(p.x,p.z), room)
    assert.ok(p.safe > 1)
    world = loadWorld(saveWorld(world))
    p = world.players.me
    assert.deepEqual({ x: p.x, z: p.z }, arrival)
    const back = marchDoor(p)
    assert.equal(back.action, 'march:' + (2 * ward.index + 1))
    act(world, back.action)
    assert.equal(districtAtX(p.x), ward)
    assert.deepEqual({ x: p.x, z: p.z }, arch)
    assert.deepEqual(profileOf(p), before)
  }
})

test('Forged actions cannot cross a remote gate, bypass combat or use the generic exit', () => {
  const w = createWorld(), p = join(w, 'me', 'Moss')
  const reject = action => {
    const { x, z } = p
    assert.ok(!act(w, action).some(e => e.type === 'travel'))
    assert.deepEqual({ x: p.x, z: p.z }, { x, z })
  }
  reject('march:0')
  const { x, z } = marchGates[0][0]
  Object.assign(p, { x, z })
  reject('march:2')
  reject('march:1')
  p.combat = 2
  reject('march:0')
  p.combat = 0
  p.hp = 0
  reject('march:0')
  p.hp = p.maxHp
  act(w, 'march:0')
  assert.equal(sceneZone(p.x,p.z), marches[0])
  reject('march:3')
  reject('march:0')
  p.combat = 1
  reject('march:1')
  Object.assign(p, { x: marches[0].cx, z: 0, combat: 0 })
  reject('exit')
  reject('march:1')
})

test('Every village supplies potions at the local price and refuses distant purchases', () => {
  const w = createWorld(), p = join(w, 'me', 'Moss')
  for (const room of marches) {
    const plan = marchPlan(room)
    assert.equal(plan.villages.length, 3)
    for (const v of plan.villages) {
      Object.assign(p, local(room, v), { gold: 25, potions: 1 })
      assert.ok(walkable(p.x, p.z), v.name)
      act(w, 'buy:0')
      assert.deepEqual([p.gold, p.potions], [13, 2], v.name)
      Object.assign(p, local(room, plan.gates[0]))
      act(w, 'buy:0')
      assert.deepEqual([p.gold, p.potions], [13, 2], v.name)
    }
  }
})

test('All 80 march packs share 400 stable slots and keep level bands through public saves', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world, byId: new Map() }
  const peers = []
  for (const march of marches) {
    for (const [i, camp] of marchPlan(march).camps.entries()) {
      const id = 'p' + peers.length
      const hero = join(world, id, 'Seeker' + peers.length)
      Object.assign(hero, local(march, camp, 16))
      room.byId.set(id, { profile: { friends: [] } })
      peers.push({ id, packed: !!(i % 2), first: 2001 + 40 * march.index + 5 * i, march, camp })
    }
  }
  assert.equal(peers.length, 80)
  step(world, {}, 0.3)
  assert.equal(foes(world).length, 400)
  assert.ok(validHordes(world))
  for (const { first, camp, march } of peers) {
    const vanguard = world.enemies.find(e => e.hunting === first)
    assert.ok(Math.abs(vanguard.home.z-march.cz) < Math.abs(camp.z), 'vanguard should face the road at ' + camp.name)
  }
  const send = realmBroadcast(room, [])
  for (const peer of peers) {
    const { first, march, camp } = peer
    const view = readState(null, JSON.parse(send(peer)), peer.id)
    const pack = foes(view)
    assert.deepEqual(pack.map(e => e.hunting), [first, first + 1, first + 2, first + 3, first + 4])
    assert.deepEqual(pack.map(e => e.level), [0, 1, 2, 3, 4].map(n => camp.minLevel + n))
    assert.deepEqual(pack.map(e => !!e.peaceful), [false, true, true, false, false])
    for (const e of pack) {
      assert.ok(walkable(e.x, e.z), camp.name)
      assert.ok(clearShot(e, local(march, camp)), camp.name)
    }
  }
  const saved = roomSaveView(world)
  assert.deepEqual(foes(loadWorld(saved, { party: true })), foes(world))
  assert.equal(loadWorld({ ...saved, world: { ...saved.world, hordeReturns: { 2401: 1 } } }, { party: true }), null)
  for (const p of Object.values(world.players)) Object.assign(p, { x: 0, z: 0 })
  step(world, {}, 0.3)
  assert.equal(foes(world).length, 0)
})

test('A defeated march foe leaves an empty slot across reload and returns only when clear', () => {
  const room = marches[0], camp = marchPlan(room).camps[0]
  let w = createWorld()
  let p = join(w, 'me', 'Moss')
  Object.assign(p, local(room, camp, 16))
  step(w, {}, 0.3)
  const first = foes(w)[0]
  for (let i = 0; i < 60 && !p.kills; i++) step(w, { me: { cast: 0, auto: true } }, 0.1)
  assert.equal(p.kills, 1)
  assert.ok(p.xp > 0)
  const due = w.hordeReturns[2001]
  assert.ok(Math.abs(due - w.time - 35) <= 0.11)
  w = loadWorld(saveWorld(w))
  p = w.players.me
  assert.equal(w.hordeReturns[2001], due)
  assert.equal(foes(w).length, 4)
  w.time = due - 0.1
  Object.assign(p, first.home)
  step(w, {}, 0.5)
  assert.equal(foes(w).length, 4)
  Object.assign(p, local(room, camp, 16))
  step(w, {}, 0.5)
  const fresh = foes(w).find(e => e.hunting === 2001)
  assert.ok(fresh && fresh.id !== first.id && fresh.hp === fresh.maxHp)
  assert.equal(w.hordeReturns[2001], undefined)
})

test('Two mage groups at distant camps in one march receive only nearby enemies, including after a move', () => {
  const world = createWorld()
  world.publicRealm = true
  const march = marches[0]
  const { camps } = marchPlan(march)
  const first = Object.assign(join(world, 'a', 'Alar'), local(march, camps[0], 16))
  const other = Object.assign(join(world, 'b', 'Bran'), local(march, camps.at(-1), 16))
  step(world, {}, 0.3)
  assert.equal(foes(world).length, 10)
  const room = { world }
  const peer = { id: 'a', packed: true }
  const send = realmBroadcast(room, [])
  const before = readState(null, JSON.parse(send(peer)), peer.id)
  assert.deepEqual(foes(before).map(e => e.hunting), [2001, 2002, 2003, 2004, 2005])
  const legacy = JSON.parse(send({ id: 'b' }, true))
  assert.deepEqual(foes(legacy.world).map(e => e.hunting), [2036, 2037, 2038, 2039, 2040])
  Object.assign(first, { x: other.x, z: other.z })
  const after = readState(before, JSON.parse(realmBroadcast(room, [])(peer)), peer.id)
  assert.deepEqual(foes(after).map(e => e.hunting), [2036, 2037, 2038, 2039, 2040])
})

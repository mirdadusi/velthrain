import { expeditionCast } from '../src/render/actors/expedition-cast.js'
import { hunts } from '../src/core/almanac.js'
import assert from 'node:assert/strict'
import { advanceTime, advanceWalking, createWorld, join, loadWorld, roomSaveView, saveWorld, step } from '../src/core/sim.js'
import { regionalSite } from '../src/core/regional-hunts.js'
import { followGuide, walkGuide } from '../src/world/paths.js'
import { marches } from '../src/world/marches.js'

export const regional = w => w.enemies.filter(e => e.regional != null)
export const roadQueen = w => regional(w)[0]
export function arrive(c, count) {
  const w = c.w = createWorld()
  w.publicRealm = count > 1
  advanceTime(w, 157.49)
  for (const id of ['me', 'two', 'three', 'witness'].slice(0, count)) {
    const p = join(w, id, id, { level: 17 })
    Object.assign(p, { x: marches[1].cx + 81, z: marches[1].cz + 264, safe: 0 })
  }
  assert.equal(regional(w).length, 0)
}
export function approach(c, count) {
  arrive(c, count)
  step(c.w, {}, 0.01)
  c.boss = roadQueen(c.w)
  assert.ok(c.boss, 'regional queen expected at noon')
  for (const p of Object.values(c.w.players)) Object.assign(p, { x: c.boss.x, z: c.boss.z + 1.5 })
}
export function wound(w, boss) {
  boss.hp = Math.ceil(0.55 * boss.maxHp) + 1
  step(w, { me: { cast: 0, ax: boss.x, az: boss.z } }, 0.05)
  const guards = w.enemies.filter(e => e.huntOwner === boss.id)
  assert.equal(guards.length, 2)
  return guards
}
export function guidedArrival(room, from) {
  const p = { hp: 1, x: room.cx + from.x, z: room.cz + from.z }
  const goal = regionalSite(room)
  const guide = walkGuide(p, goal, 16, room.land)
  assert.ok(guide)
  let frame = 0
  for (; frame < 12000; frame++) {
    const move = followGuide(p, guide, frame * 100)
    if (!move) break
    advanceWalking(p, move, 0.1, frame / 10)
  }
  const d = Math.hypot(p.x - goal.x, p.z - goal.z)
  assert.ok(!guide.retry && d > 5 && d <= 16, room.land)
  return { x: p.x, z: p.z, seconds: frame / 10 }
}
export const gateArrival = (room, side) => guidedArrival(room, { x: side * 680, z: 0 })
export const gateWalk = (room, side) => gateArrival(room, side).seconds

// Stage the old home explicitly so a test still runs without a second checkout.
export function forkSave() {
  const w = createWorld()
  advanceTime(w, 157.49)
  const room = marches[1], start = regionalSite(room)
  const p = join(w, 'me', 'Moss', { level: 17 })
  Object.assign(p, { x: start.x, z: start.z + 11.5, safe: 0 })
  step(w, {}, .01)
  p.z -= 10
  const boss = roadQueen(w)
  const guards = wound(w, boss)
  const dx = room.cx + 547 - start.x, dz = room.cz + 294 - start.z
  for (const actor of [p, boss, ...guards, ...w.bolts]) {
    actor.x += dx
    actor.z += dz
    if (actor.home) actor.home = { x: actor.home.x + dx, z: actor.home.z + dz }
  }
  return saveWorld(w)
}

export const regionalSteps = {
  'a guide at each gate of the nine scheduled lands'(c) {
    c.gates = marches.slice(1).flatMap(room => [-1, 1].map(side => ({ room, side })))
  },
  'each guide walks at ordinary speed from the opening bell'({ gates }) {
    for (const gate of gates) gate.time = gateWalk(gate.room, gate.side)
  },
  'all eighteen reach the approach with at least seventy five seconds left'({ gates }) {
    assert.equal(gates.length, 18)
    for (const g of gates) assert.ok(240 - g.time >= 75, g.room.land + ' ' + g.side + ' ' + g.time)
  },
  'a wounded queen saved at the old Eirn fork'(c) {
    c.save = forkSave()
  },
  'the saved party resumes there and then abandons the fight'(c) {
    const w = c.w = loadWorld(c.save)
    assert.ok(w)
    step(w, {}, .25)
    const boss = roadQueen(w)
    assert.equal(boss.id, roadQueen(c.save.world).id)
    assert.ok(boss.hp < boss.maxHp)
    w.players.me.z += 60
    step(w, {}, .25)
    assert.equal(regional(w).length, 0)
    w.players.me.z -= 50
    step(w, {}, .25)
  },
  'only the new clearing can start another attempt in that window'({ w, save }) {
    assert.equal(regional(w).length, 0)
    Object.assign(w.players.me, { x: marches[1].cx + 81, z: marches[1].cz + 264 })
    step(w, {}, .25)
    assert.notEqual(roadQueen(w).id, roadQueen(save.world).id)
    assert.equal(roadQueen(w).hp, roadQueen(w).maxHp)
    assert.equal(w.lootSeed, save.world.lootSeed)
  },
  'the same three opponents can appear on nine regional trails'(c) {
    c.actors = marches.slice(1).map(room => ({ kind: 'warden', regional: room.index }))
  },
  'the renderer chooses their armour'(c) {
    c.looks = c.actors.map(expeditionCast)
  },
  'each wears the matching Vale regalia without becoming a scroll destination'({ actors, looks }) {
    for (const [i, actor] of actors.entries()) {
      const expected = actor.regional % 3
      assert.equal(looks[i].hunt, expected)
      assert.equal(looks[i].accent, hunts[expected].color)
      assert.equal(actor.hunt, undefined)
    }
  },
  'the Vale and Eirn both have a living boss'(c) {
    approach(c, 1)
    c.save = saveWorld(c.w)
  },
  'their saved combat identities collide'({ save }) {
    roadQueen(save.world).id = save.world.enemies.find(e => e.hunt === 0).id
  },
  'the loader refuses the ambiguous save and accepts the original'({ save, w }) {
    assert.ok(!loadWorld(save))
    assert.ok(loadWorld(saveWorld(w)))
  },
  'two living visitors near the middle village of Eirn before noon'(c) {
    arrive(c, 2)
  },
  'the first world clock reaches noon'({ w }) {
    step(w, {}, 0.01)
  },
  'they meet one level seventeen Mire Queen in Eirn while Ashwing remains in the Vale'({ w }) {
    assert.deepEqual(regional(w).map(e => [e.regional, e.level, e.name]), [[1, 17, 'Mire Queen']])
    assert.equal(w.enemies.filter(e => e.hunt === 0).length, 1)
  },
  'the wounded regional queen has summoned two guards'(c) {
    approach(c, 1)
    const { w, boss } = c
    const [guard] = wound(w, boss)
    Object.assign(guard, { windup: 0.001, radius: 0, tx: w.players.me.x, tz: w.players.me.z })
    step(w)
    assert.ok(w.bolts.some(b => b.huntOwner === boss.id))
    c.before = saveWorld(w)
  },
  'the saved archer firing at the party is misplaced in the Vale'(c) {
    const world = c.before.world
    c.archer = world.bolts.find(b => b.huntOwner === c.boss.id).owner
    const guard = world.enemies.find(e => e.id === c.archer)
    assert.ok(guard.boundGuard)
    Object.assign(guard, { x: 10, z: 0 })
    c.restored = loadWorld(c.before)
  },
  'recovery removes that archer and its arrow but preserves the other flank'({ restored, archer, boss }) {
    assert.ok(restored)
    assert.ok(!restored.enemies.some(e => e.id === archer))
    assert.ok(!restored.bolts.some(b => b.owner === archer))
    assert.equal(restored.enemies.filter(e => e.huntOwner === boss.id).length, 1)
  },
  'the world clock reaches the next regional window'({ w }) {
    advanceTime(w, 397.5 - w.time)
  },
  'queen and guards leave without rewards or shots and the empty road stays quiet'({ w, before, boss }) {
    assert.equal(regional(w).length, 0)
    assert.ok(!w.enemies.some(e => e.huntOwner === boss.id))
    assert.ok(!w.bolts.some(b => b.huntOwner === boss.id || b.owner === boss.id))
    assert.equal(w.players.me.kills, 0)
    assert.equal(w.lootSeed, before.world.lootSeed)
  },
  'three attackers and a spectator facing the last regional ward'(c) {
    approach(c, 4)
    c.boss.hp = 1
  },
  'two strike and the third joins them before a checkpoint'(c) {
    const cast = { cast: 2, auto: true }
    step(c.w, { me: cast, two: cast })
    assert.equal(c.boss.hp, 1)
    step(c.w, { three: cast })
    c.copy = loadWorld(JSON.parse(JSON.stringify(roomSaveView(c.w))), { party: true })
  },
  'the third can finish once and neither the witness nor the reloaded slot pays again'({ w, copy }) {
    assert.equal(regional(w).length, 0)
    assert.equal(w.players.three.kills, 1)
    assert.equal(w.players.witness.kills, 0)
    assert.ok(copy)
    const p = join(copy, 'late', 'late')
    Object.assign(p, { x: w.players.me.x, z: w.players.me.z + 10 })
    step(copy, {}, 0.5)
    assert.equal(regional(copy).length, 0)
    assert.equal(copy.lootSeed, w.lootSeed)
  },
}

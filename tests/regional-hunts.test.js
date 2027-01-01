import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceTime, createWorld, join, loadWorld, resumeHero, roomSaveView, saveWorld, spellFor, step } from '../src/core/sim.js'
import { regionalCurrent, regionalSchedule, regionalSite } from '../src/core/regional-hunts.js'
import { contributed, spoilTarget } from '../src/core/grouped-loot.js'
import { spireWarden } from '../src/core/rewards.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { walkable, clearShot } from '../src/world/land.js'
import { practiceSite } from '../src/world/practice-sites.js'
import { roadPatrols } from '../src/world/road-patrols.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { approach, forkSave, gateArrival, regional, wound } from './regional-steps.js'

const first = 157.5
const delay = 240
const ids = ['me', 'two', 'three']
function place(p, site, dz) {
  Object.assign(p, { x: site.x, z: site.z + dz, safe: 0 })
}
function roundTrip(w, party = !!w.publicRealm) {
  const snapshot = JSON.parse(JSON.stringify(party ? roomSaveView(w) : saveWorld(w)))
  const next = loadWorld(snapshot, { party })
  assert.ok(next)
  if (party) for (const [id, p] of Object.entries(w.players)) assert.ok(resumeHero(next, id, p))
  return next
}
const guards = w => w.enemies.filter(e => e.boundGuard)
const active = w => regional(w)[0]

test('Every slot has one interleaved location, the advertised level and a hard close in both worlds', () => {
  for (const publicRealm of [false, true]) {
    const w = Object.assign(createWorld(), { publicRealm, cycle: 3 })
    const p = join(w, 'me', 'Mara', { level: 100 })
    const levels = new Set()
    const before = regionalSchedule(w)
    assert.deepEqual(before.map(h => h.index), [1, 6, 2, 7, 3, 8, 4, 9, 5])
    assert.equal(before[0].seconds, 158)
    assert.ok(before.every(h => !h.open && !h.slain))
    for (let slot = 0; slot < 90; slot++) {
      const room = marches[before[slot % 9].index], site = regionalSite(room)
      place(p, site, -10)
      advanceTime(w, first + delay * slot - 0.01 - w.time)
      assert.equal(regionalCurrent(w).seconds, 1)
      if (slot) assert.equal(active(w).regional, before[(slot - 1) % 9].index)
      step(w, {}, 0.01)
      const row = regionalCurrent(w)
      assert.ok(row.open && !row.slain)
      assert.deepEqual([row.slot, row.seconds, row.day, row.hour],
        [slot, 240, 1 + Math.floor((12 + slot * 8) / 24), [12,20,4][slot % 3]])
      assert.equal(regional(w).length, 1)
      const boss = active(w)
      assert.deepEqual([boss.regional, boss.level, boss.name, boss.x, boss.z],
        [room.index, row.level, row.name, site.x, site.z])
      assert.ok(boss.level > 10 * room.index && boss.level <= 10 * (room.index + 1))
      assert.ok(!spireWarden(boss))
      assert.ok(!levels.has(boss.level))
      levels.add(boss.level)
      step(w)
      assert.deepEqual(regional(w), [boss])
    }
    assert.equal(levels.size, 90)
    advanceTime(w, 200 * 2160)
    assert.equal(regional(w).length, 0)
    assert.equal(regionalCurrent(w).slot, 1889)
  }
})

function gap(site, road) {
  let best = Infinity
  for (let i = 1; i < road.length; i++) {
    const a = road[i-1], b = road[i], dx = b.x-a.x, dz = b.z-a.z
    const t = Math.max(0, Math.min(1, ((site.x-a.x)*dx + (site.z-a.z)*dz) / (dx*dx + dz*dz || 1)))
    best = Math.min(best, Math.hypot(site.x-a.x-t*dx, site.z-a.z-t*dz))
  }
  return best
}

test('Middle clearings give both flanks room and stay clear of camps, courts, gates, patrols and trading roads', t => {
  assert.equal(regionalSite(marches[0]), undefined)
  const gaps = []
  for (const room of marches.slice(1)) {
    const home = regionalSite(room)
    const p = { x: home.x - room.cx, z: home.z - room.cz }
    const plan = marchPlan(room)
    assert.equal(home.place, plan.villages[1].name)
    assert.ok(walkable(home.x, home.z))
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = home.x + 18 * Math.cos(a), z = home.z + 18 * Math.sin(a)
      assert.ok(walkable(x, z) && clearShot(home, { x, z }), room.land + ' ' + i)
    }
    const roads = [plan.roads[0], ...plan.extensions,
      ...plan.circuit.filter((_, i) => i >= 32 || i % 4 === 3)]
    const distance = Math.min(...roads.map(road => gap(p, road)))
    gaps.push(distance)
    assert.ok(distance >= 85)
    for (const road of [...plan.trails, ...plan.circuit.filter((_, i) => i < 32 && i % 4 !== 3)])
      assert.ok(gap(p, road) >= 68)
    for (const other of [practiceSite(room), ...plan.gates, ...plan.camps, ...plan.hunts, ...plan.villages, ...plan.outposts])
      assert.ok(Math.hypot(p.x - other.x, p.z - other.z) >= 95)
    for (const patrol of roadPatrols(room))
      assert.ok(Math.hypot(home.x - patrol.x, home.z - patrol.z) >= 90)
  }
  t.diagnostic('Nearest trade road ' + Math.min(...gaps).toFixed(1) + ' m')
})

test('A 0.43 encounter keeps its old home, guards and damage ownership only until expiry', () => {
  const saved = forkSave(), w = loadWorld(saved)
  assert.ok(w)
  assert.equal(w.regionalFork, 1)
  assert.ok(!Object.hasOwn(saved.world, 'regionalFork'))
  assert.equal(guards(w).length, 2)
  assert.ok(contributed(w.players.me, active(w)))
  const copy = roundTrip(w)
  assert.equal(active(copy).id, active(w).id)
  assert.equal(copy.regionalFork, 1)
  advanceTime(copy, first + delay - copy.time)
  assert.equal(regional(copy).length + guards(copy).length, 0)
  assert.ok(!Object.hasOwn(copy, 'regionalFork'))
  assert.equal(copy.lootSeed, w.lootSeed)
  assert.equal(copy.players.me.kills, 0)
  active(saved.world).home.z++
  assert.equal(loadWorld(saved), null)
})

test('An idle world cannot direct a new attempt to an old fork by editing a calendar field', () => {
  const w = createWorld()
  join(w, 'me', 'Moss')
  w.regionalFork = 1
  const copy = roundTrip(w)
  assert.ok(!Object.hasOwn(copy, 'regionalFork'))
})

test('A remote calendar can direct a 0.43 rescue and clears its marker on the first update after retirement', () => {
  for (const packed of [false, true]) for (const exit of ['abandon', 'expire', 'win']) {
    const world = loadWorld(forkSave())
    world.publicRealm = true
    const room = { world }, peer = { id: 'guest', packed }
    const visitor = join(world, peer.id, 'Moss')
    const road = marches[1], clearing = regionalSite(road)
    Object.assign(visitor, { x: road.cx - 680, z: road.cz })
    const send = () => JSON.parse(realmBroadcast(room, [])(peer))
    const before = readState(null, send(), peer.id)
    assert.ok(!active(before) && !Object.hasOwn(before, 'regionalLive'))
    assert.equal(regionalSite(road, before).x, road.cx + 547)
    if (exit === 'abandon') {
      world.players.me.z += 60
      step(world, {}, .25)
    } else if (exit === 'expire') advanceTime(world, first + delay - world.time)
    else {
      const owner = active(world)
      owner.hp = 1
      const cast = { cast: 2, auto: true }
      for (const id of ['two', 'three']) place(join(world, id, id, { level: 17 }), owner, 1.5)
      step(world, { me: cast, two: cast, three: cast })
      assert.equal(world.regionalWin, 0)
    }
    const frame = send()
    assert.ok(!frame.patch.reset)
    assert.equal(frame.patch.world.regionalFork, null)
    assert.deepEqual(regionalSite(road, readState(before, frame, peer.id)), clearing)
    assert.ok(!Object.hasOwn(send().patch.world, 'regionalFork'))
    const cold = JSON.parse(realmBroadcast(room, [])({ id: peer.id, packed }))
    assert.ok(!Object.hasOwn(cold.patch.world, 'regionalFork'))
  }
})

test('Wake, spawn protection, hold and abandon apply to living visitors including exact boundaries', () => {
  const w = createWorld()
  advanceTime(w, first)
  const p = join(w, 'me', 'Mara'), q = join(w, 'two', 'Ari')
  const site = regionalSite(marches[1])
  place(p, site, 32.01)
  place(q, site, 12)
  q.hp = 0
  q.respawn = 10
  step(w, {}, .25)
  assert.equal(regional(w).length, 0)
  place(p, site, 32)
  q.hp = q.maxHp
  place(q, site, 5)
  step(w, {}, .25)
  assert.equal(regional(w).length, 0)
  place(q, site, 50)
  step(w, {}, .25)
  const boss = active(w)
  assert.ok(boss)
  boss.hp--
  place(p, site, -48)
  step(w, {}, .25)
  assert.deepEqual(regional(w), [boss])
  place(p, site, -48.01)
  const seed = w.lootSeed
  step(w, {}, .25)
  assert.equal(regional(w).length, 0)
  place(q, site, 5.01)
  step(w, {}, .25)
  assert.notEqual(active(w).id, boss.id)
  assert.equal(active(w).hp, boss.maxHp)
  assert.equal(w.lootSeed, seed)
})

test('Both flanks pursue and attack in each clearing and their shots retire with the boss', () => {
  for (let slot = 0; slot < 9; slot++) {
    const w = createWorld()
    advanceTime(w, first + delay * slot)
    const { level, index } = regionalCurrent(w)
    const site = regionalSite(marches[index]), p = join(w, 'me', 'Moss', { level })
    place(p, site, 10)
    p.safe = 120 // Observe the whole attack cycle, separately from the damage tests.
    step(w, {}, .25)
    const boss = active(w)
    p.z = site.z + 1.5
    const actors = [boss, ...wound(w, boss)]
    p.z = site.z + 13
    const attacked = new Set(), fired = new Set()
    for (let frame = 0; frame < 160; frame++) {
      for (const e of step(w, {}, .05)) if (e.type === 'attack') attacked.add(e.id)
      for (const e of actors) assert.ok(walkable(e.x, e.z) && Math.hypot(e.x - site.x, e.z - site.z) < 18)
      for (const b of w.bolts) if (b.owner === boss.id || b.huntOwner === boss.id) {
        assert.ok(Math.hypot(b.x - site.x, b.z - site.z) < 38)
        fired.add(b.owner)
      }
    }
    for (const e of actors) {
      assert.ok(attacked.has(e.id) && Math.hypot(e.x - e.home.x, e.z - e.home.z) > 1)
      if (e === boss || e.kind === 'archer') assert.ok(fired.has(e.id))
    }
    p.z = site.z + 49
    step(w, {}, .25)
    assert.ok(!active(w) && !guards(w).length)
    assert.ok(w.bolts.every(b => b.huntOwner !== boss.id && b.owner !== boss.id))
  }
})

test('A saved pair can resume, but a reset or death cannot farm guards or the original quest', () => {
  const c = {}
  approach(c, 1)
  const { w, boss } = c
  const p = w.players.me
  p.quests[2] = 1
  const [guard] = wound(w, boss)
  assert.equal(guard.level, boss.level)
  assert.ok(contributed(p, boss))
  const copy = roundTrip(w)
  assert.deepEqual(guards(copy).map(e => e.id), guards(w).map(e => e.id))
  assert.ok(contributed(copy.players.me, active(copy)))
  const [target] = guards(copy)
  place(copy.players.me, target, 1.5)
  assert.equal(spoilTarget(copy, copy.players.me), active(copy))
  const seed = copy.lootSeed
  target.hp = 1
  copy.players.me.cd[0] = 0
  step(copy, { me: { cast: 0, ax: target.x, az: target.z } }, .05)
  assert.equal(target.hp, 0)
  assert.equal(copy.lootSeed, seed)
  assert.equal(copy.players.me.kills, 0)
  active(copy).hp = 1
  place(copy.players.me, active(copy), 1.5)
  step(copy, { me: { cast: 2, auto: true } })
  assert.equal(guards(copy).length, 0)
  assert.equal(copy.players.me.kills, 1)
  assert.equal(copy.players.me.quests[2], 1)
  assert.ok(!copy.won && !copy.completed && copy.seals.every(x => !x))
  assert.equal(roundTrip(copy).regionalWin, 0)
  copy.completed = true
  step(copy, { me: { action: 'restart' } })
  place(copy.players.me, boss.home, 10)
  step(copy, {}, .3)
  assert.equal(regional(copy).length, 0)
  advanceTime(copy, 2160)
  step(copy, {}, .3)
  assert.equal(active(copy).level, 20)
})

test('A public and invitation restart preserves living ownership and discards stale ward touches', () => {
  for (const pub of [true, false]) {
    const c = {}
    approach(c, 3)
    const { w, boss } = c
    w.publicRealm = pub
    const pair = wound(w, boss)
    pair[1].hp--
    Object.assign(pair[0], { windup: .001, radius: 0, tx: w.players.me.x, tz: w.players.me.z })
    step(w)
    const copy = roundTrip(w, true)
    assert.equal(active(copy).hp, boss.hp)
    assert.deepEqual(guards(copy).map(e => [e.id, e.huntOwner, e.hp]), pair.map(e => [e.id, boss.id, e.hp]))
    assert.ok(copy.bolts.some(b => b.huntOwner === boss.id))
    active(copy).hp = 1
    const nova = { cast: 2, auto: true }
    step(copy, { two: nova, three: nova })
    if (pub) {
      assert.equal(active(copy).hp, 1)
      step(copy, { me: nova })
    }
    assert.ok(regionalCurrent(copy).slain)
    assert.equal(regional(copy).length + guards(copy).length, 0)
    assert.ok(copy.bolts.every(b => b.huntOwner !== boss.id && b.owner !== boss.id))
    const after = roundTrip(copy, true)
    step(after, {}, .3)
    assert.ok(regionalCurrent(after).slain)
    assert.equal(regional(after).length, 0)
  }
})

test('Incompatible and duplicate owners fail closed without rewriting 0.42 worlds', () => {
  const c = {}
  approach(c, 1)
  const { w, boss } = c
  const legacy = createWorld()
  join(legacy, 'me', 'Mara')
  advanceTime(legacy, first + 12)
  assert.equal(regional(roundTrip(legacy)).length, 0)
  for (const corrupt of [
    copy => { copy.regionalWin = 0 },
    copy => { copy.regionalLive = 1 },
    copy => { copy.enemies.push(structuredClone(boss)) },
    copy => { active(copy).hunt = 1 },
    copy => { active(copy).regional = 4 },
    copy => { active(copy).home.x++ },
    copy => { active(copy).level++ },
    copy => { active(copy).rank = 0 },
    copy => { active(copy).maxHp = 1 },
    copy => { active(copy).id = 'enemy' + (copy.serial + 1) },
  ]) {
    const save = saveWorld(w)
    corrupt(save.world)
    assert.ok(!loadWorld(save))
  }
})

test('A distant mainland receiver gets the timetable without the regional fight', () => {
  const world = Object.assign(createWorld(), { publicRealm: true })
  advanceTime(world, first + delay)
  const site = regionalSite(marches[6])
  place(join(world, 'near', 'Mara'), site, -12)
  place(join(world, 'far', 'Kira'), site, 300)
  step(world, {}, .3)
  assert.ok(active(world))
  const broadcast = realmBroadcast({ world }, [])
  for (const id of ['near', 'far']) {
    const packet = JSON.parse(broadcast({ id, packed: true }))
    const view = readState(null, packet, id)
    assert.equal(regional(view).length, Number(id === 'near'))
    assert.ok(!Object.hasOwn(view, 'regionalLive'))
    assert.deepEqual(regionalCurrent(view), regionalCurrent(world))
  }
})

// The party stages at both guide endpoints at the slower gate's arrival
// time. This assumes a coordinated departure and no interruptions.
// Start in the clearing with ordinary cooldowns, movement, MP and HP.
// No staged damage, restoration, boss stun or changes to combat speed.
for (const size of [1, 3]) test(size + ' same-level caster(s) take the first rotation from full health', t => {
  const times = []
  for (let slot = 0; slot < 9; slot++) {
    const w = Object.assign(createWorld(), { publicRealm: size === 3, lootSeed: 4321 })
    advanceTime(w, first + delay * slot)
    const { level, index, land } = regionalCurrent(w)
    const room = marches[index], site = regionalSite(room)
    const gates = size === 3 && [-1, 1].map(side => gateArrival(room, side))
    if (gates) advanceTime(w, Math.max(...gates.map(g => g.seconds)))
    const start = w.time
    const arcana = Math.floor(level / 2)
    const team = ids.slice(0, size).map((id, i) => {
      const p = join(w, id, id, {
        version: 2, level, talents: [arcana, level - 1 - arcana, 0],
        weapon: 7, armor: 6, weapons: [0,7], armors: [0,6], potions: 5,
      })
      if (gates) place(p, gates[i % 2], 0)
      else place(p, site, -10)
      return p
    })
    step(w, {}, .25)
    const boss = active(w)
    const hits = new Set()
    let victories = 0
    for (let frame = 0; frame < 1200 && boss.hp > 0 && team.every(p => p.hp > 0); frame++) {
      const inputs = {}
      for (const p of team) {
        const d = Math.hypot(p.x - boss.x, p.z - boss.z)
        const cast = [4,1,2,0].find(i => {
          const s = spellFor(p, i)
          return s.level <= level && !p.cd[i] && p.mp >= s.cost && d < s.range
        })
        inputs[p.id] = {
          cast, ax: boss.x, az: boss.z, jump: boss.windup > 0 && boss.windup < .25,
          action: p.hp < p.maxHp * .6 ? 'potion' : '',
          x: d > 7 ? (boss.x-p.x)/d : 0, z: d > 7 ? (boss.z-p.z)/d : 0,
        }
      }
      for (const event of step(w, inputs, .05)) {
        if (event.id !== boss.id) continue
        if (event.type === 'hit') hits.add(event.source)
        if (event.type === 'death') victories++
      }
    }
    assert.equal(victories, 1, land + ' ' + boss.hp + ' HP remaining')
    assert.equal(hits.size, size)
    assert.equal(guards(w).length, 0)
    assert.ok(team.every(p => p.hp > 0 && p.kills === 1))
    assert.ok(regionalCurrent(w).slain && regionalCurrent(w).slot === slot)
    times.push((w.time - start - .25).toFixed(2))
  }
  t.diagnostic('Combat seconds in slot order ' + times.join(', '))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, advanceTime, saveWorld, roomSaveView, loadWorld, BESTIARY } from '../src/core/sim.js'
import { fieldHealth } from '../src/core/almanac.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { MAX_LEVEL, milestones } from '../src/core/ascent.js'
import { huntingGrounds } from '../src/world/hunting.js'
import { districts, wardPlan } from '../src/world/boroughs.js'
import { necropolis } from '../src/world/necropolis.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { roadPatrols } from '../src/world/road-patrols.js'
import { walkable, clearShot } from '../src/world/land.js'
import { CAVES } from '../src/world/caverns.js'
import { CASTLES, DUNGEONS, INTERIORS, ROOMS, interiorAt, regionAt } from '../src/world/places.js'
import { vaults } from '../src/expeditions/vaults/vaults.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { ASCENSION_LEVEL, rifts } from '../src/expeditions/rifts/rifts.js'
import { expeditions, regionKeys } from '../src/expeditions/regions.js'
import { ports } from '../src/expeditions/eirn/eirn-plan.js'
import { stops } from '../src/expeditions/orsava/orsava-plan.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { reeds } from '../src/expeditions/selka/selka-plan.js'
import { bells } from '../src/expeditions/dhoram/dhoram-plan.js'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'

const routes = {
  eirn: ['sail', 'coast', ports, [8]],
  orsava: ['barge', 'sun', stops, [4, 8, 9, 11]],
  norrveil: ['ice', 'north', beacons, [4, 9, 10, 15]],
  selka: ['river', 'reed', reeds],
  dhoram: ['cage', 'bell', bells],
  lethra: ['skiff', 'dial', dials],
  avara: ['kite', 'line', lines],
  mireth: ['rush', 'root', roots],
  othrys: ['rail', 'cog', stations],
}

function place(p, point) {
  Object.assign(p, { x: point.x, z: point.z, safe: 0, combat: 0, hp: p.maxHp })
}

// Use the real entry points and stat assembly. Stage the journey, quest
// gates and world clock instead of requiring a completion of every quest.
function open(cycle, online, level = MAX_LEVEL) {
  const w = createWorld()
  w.publicRealm = online
  const p = join(w, 'me', 'Mara', { level, riftMarks: 4, depths: 63 })
  function act(point, action) {
    place(p, point)
    return step(w, { me: { action } })
  }
  if (cycle) {
    w.cycle = cycle - 1
    w.won = true
    act(p, 'restart')
    assert.equal(w.cycle, cycle)
  }
  return { w, p, act }
}

function collect(cycle, online, record) {
  const { w, p, act } = open(cycle, online)
  const take = (group, bosses = 0) => {
    const rows = w.enemies
    assert.ok(rows.length, group)
    assert.equal(rows.filter((e) => e.kind === 'warden').length, bosses, group)
    for (const e of rows) record(group, e, w)
    w.enemies = []
  }
  for (const e of w.enemies) record(e.site >= 0 ? 'Seals' : 'Field', e, w)
  w.seals = [true, true, false]
  const last = w.enemies.find((e) => e.site === 2)
  last.hp = 1
  w.enemies = [last]
  place(p, { x: last.x, z: last.z + 1 })
  step(w, { me: { cast: 4, auto: true } })
  take('Spire', 1)
  for (const [i, room] of INTERIORS.entries()) {
    act(room, 'enter:' + i)
    take(i < CASTLES.length ? 'Castles' : 'Dungeons', i < CASTLES.length ? 0 : 3)
  }
  for (const [i, cave] of CAVES.entries()) {
    act(cave, 'grotto:' + i)
    take('Caves', 1)
  }
  for (const v of vaults) {
    p.vows[v.i] = 4
    act(v.places[4], 'vow:4')
    take('Vaults', 1)
  }
  for (const f of floors) {
    act(DUNGEONS[Number(f.fire)], 'abyss:' + f.i)
    take('Abyss')
    w.abyss[f.i].mask = 3
    act(f.points[2], 'bind:2')
    take('Abyss', 1)
  }
  for (const key of regionKeys) {
    const [ship, verb, points, actions = [3, 5, 10, 12]] = routes[key]
    const dock = expeditions.find(r => r.key === key)
    act(dock, ship + ':0')
    take(key)
    Object.assign(p, { [key + 'Quest']: 5, sunQuest: 4, northQuest: 4, eirnQuest: 4 })
    w.orsava.mirrors = [2, 2]
    w.norrveil.organ = 3
    w.norrveil.lantern.stand = 2
    for (const [j, i] of actions.entries()) {
      act(points[i], verb + ':' + i)
      take(key, key === 'eirn' || j % 2 ? 1 : 0)
    }
  }
  // Noon caravan, both alternating town raids and all three world hunts.
  const scheduled = open(cycle, online).w
  const seen = new Set(scheduled.enemies.map((e) => e.id))
  for (const hour of [8, 12, 16, 21, 24, 45]) {
    advanceTime(scheduled, (hour - 6.75) * 30 - scheduled.time)
    for (const e of scheduled.enemies) {
      if (seen.has(e.id)) continue
      seen.add(e.id)
      if (e.hunt != null || e.raid) record(e.raid ? 'Raids' : 'Hunts', e, scheduled)
    }
  }
}

function waves(cycle, online, site, level, record) {
  const { w, act } = open(cycle, online, level || MAX_LEVEL)
  w.enemies = []
  act(rifts[site], 'rift:' + site + (level ? ':ascend' : ''))
  for (let wave = 1; wave <= 3; wave++) {
    w.time = w.rifts[site].until
    step(w, {})
    const foes = w.enemies.filter((e) => e.rift === site)
    assert.ok(foes.length)
    for (const e of foes) record(level ? 'Ascended' : 'Rifts', e, w)
    if (wave === 3) break
    w.enemies = []
    step(w, {})
  }
}

// A large isolated target measures the real hit pipeline, including
// Dawnspike's direct shard. No spell multipliers are copied into this test.
function hit(level, gear) {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level, version: 2, ...gear })
  const e = w.enemies[0]
  Object.assign(e, { x: 0, z: -11, hp: 100000, maxHp: 100000 })
  w.enemies = [e]
  place(p, { x: 0, z: -5 })
  step(w, { me: { cast: level === 1 ? 1 : 4, auto: true } })
  step(w, {}, 0.4)
  assert.ok(e.hp < e.maxHp)
  return e.maxHp - e.hp
}

function loadout(level) {
  // Stress the pack curve with a forged legendary even at level 7. A
  // profile is a damage fixture, not a claim about when a drop is earned.
  const weapon = level < 2 ? 0 : level < 4 ? 1 : level < 7 ? 2 : 7
  return {
    weapons: [weapon],
    talents: [level],
    runes: [1, 1, 0, 0, 1],
    mastery: milestones.map((m) => 1 + m.options.findIndex((o) => o.stat === 'power')),
    school: 'fire',
    branches: [[1, 2]],
    ...(level < 7 ? {} : { training: [5], forged: { weapon: Array(8).fill(5) } }),
  }
}

const openings = new Map()
function measure(stats, group, e) {
  const level = e.level
  if (!openings.has(level)) openings.set(level, [hit(level, {}), hit(level, loadout(level))])
  const [base, burst] = openings.get(level)
  const stat = stats[group] ??= { count: 0, base: 0, burst: 0, lo: MAX_LEVEL, hi: 0 }
  stat.count++
  if (e.maxHp <= base) stat.base++
  if (e.maxHp <= burst) stat.burst++
  stat.lo = Math.min(level, stat.lo)
  stat.hi = Math.max(level, stat.hi)
  return [base, burst]
}

function journey(cycle, online, record) {
  collect(cycle, online, record)
  for (const i of rifts.keys()) waves(cycle, online, i, 0, record)
}

test('Solo and public realms start with the same enemies and health budgets', () => {
  function roster(online) {
    const rows = []
    journey(0, online, (group, e) => rows.push([group, e.kind, e.name, e.level, e.maxHp]))
    return rows
  }
  assert.deepEqual(roster(true), roster(false))
})

test('Monster audit samples live spawns and on-level spell damage from level 1 through 100', () => {
  const stats = {}
  const levels = new Set()
  const kinds = new Set()
  const bosses = new Set()
  const failures = []
  function record(group, e) {
    assert.ok(Number.isSafeInteger(e.maxHp) && e.hp === e.maxHp && e.hp > 0, group + ' ' + e.name)
    if (e.level > MAX_LEVEL) return
    levels.add(e.level)
    kinds.add(e.kind)
    const boss = e.kind === 'warden'
    if (boss) bosses.add(e.name)
    const [base, burst] = measure(stats, boss ? 'Boss' : group, e)
    if ((boss || e.level > 2) && e.maxHp <= Math.max(base, burst)) {
      failures.push([group, e.name, e.level, e.maxHp, base, burst])
    }
  }
  // Hunting grounds keep fixed levels on every journey. Activate all
  // twenty lanes through the same simulation that handles live visitors.
  const hunt = createWorld()
  hunt.publicRealm = true
  for (const s of huntingGrounds) {
    for (const [x, z] of [[0, -7], [7, 0], [0, 7], [-7, 0]]) {
      const mage = join(hunt, s.name + x + z, 'Mara', { level: s.minLevel })
      place(mage, { x: s.x + x, z: s.z + z })
    }
  }
  step(hunt, {}, 0.5)
  for (const e of hunt.enemies) if (e.hunting) record('Hunting', e)
  assert.equal(stats.Hunting.count, 100)
  // Sample the branch patrols separately from the original Vale patrols
  // and five-member packs. Enter from the junction side of each route.
  const road = createWorld()
  road.publicRealm = true
  for (const region of marches) {
    for (const [i, site] of roadPatrols(region).entries()) {
      const mage = join(road, region.key+i, 'Mara', { level: site.minLevel })
      place(mage, { x: site.x-30*site.dx, z: site.z-30*site.dz })
    }
  }
  step(road, {}, 0.3)
  for (const e of road.enemies) if (e.scout) record('RoadPatrols', e)
  assert.equal(stats.RoadPatrols.count, 208)
  // Journeys raise the original spawns by four. Public realms have no restart.
  for (let cycle = 0; 1 + 4 * cycle <= MAX_LEVEL; ++cycle) journey(cycle, false, record)
  for (let level = ASCENSION_LEVEL; level <= MAX_LEVEL; ++level) waves(0, true, 2, level, record)
  console.log(stats, bosses.size, 'named bosses')
  assert.deepEqual(failures.slice(0, 10), [], failures.length + ' non-starter one-shot risks')
  assert.equal(levels.size, MAX_LEVEL)
  assert.deepEqual(kinds, new Set(Object.keys(BESTIARY)))
  assert.deepEqual(new Set(Object.keys(routes)), new Set(regionKeys))
  for (const key of regionKeys) assert.ok(stats[key]?.count > 0, key)
  assert.equal(stats.Ascended.count, 8 * (MAX_LEVEL - ASCENSION_LEVEL + 1))
  assert.equal(stats.Field.burst, 9, 'the starter camps remain accessible')
})

test('Only living rift participants recover between later waves', () => {
  for (const [site, expected] of [[0, false], [1, true], [2, true]]) {
    const { w, p, act } = open(0, true, 14)
    const visitor = join(w, 'visitor', 'Dara', { level: 14 })
    place(visitor, rifts[site])
    act(rifts[site], 'rift:' + site)
    w.time = w.rifts[site].until
    step(w, {})
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(p.riftRun, w.rifts[site].run)
    for (const mage of [p, visitor]) Object.assign(mage, { hp: 15, mp: 6, hurt: 2 })
    w.enemies = []
    step(w, {})
    assert.equal(w.rifts[site].wave, 2)
    assert.equal(p.hp === p.maxHp, expected)
    assert.equal(p.mp === p.maxMp, expected)
    assert.equal(visitor.hp, 15)
    assert.ok(visitor.mp < visitor.maxMp)
  }
})

// Cross the summoning threshold with a single-target projectile so the
// spell itself cannot also wound either newcomer. Isolate the boss from
// initial sentries while retaining its location, subtype and journey.
function summon(source, target) {
  const w = structuredClone(source)
  const p = w.players.me
  const boss = w.enemies.find((e) => e.id === target.id)
  boss.hp = Math.ceil(boss.maxHp * 0.55) + 1
  w.enemies = [boss]
  place(p, { x: boss.x, z: boss.z + 4 })
  step(w, { me: { cast: 0, auto: true } })
  step(w, {}, 0.4)
  const adds = w.enemies.filter((e) => e.reinforcement)
  assert.equal(adds.length, 2, boss.name)
  assert.ok(adds.every((e) => e.hp === e.maxHp && e.hp > 0))
  return { w, adds }
}

function checkSummonSave({ w, adds }) {
  // Leave one untouched and wound its partner. Verify the pair is stable
  // on current and pre-flag saves, including public realm checkpoints.
  adds[0].hp = Math.floor(adds[0].maxHp / 2)
  const health = (world) => world.enemies.filter((e) => e.reinforcement)
    .map((e) => [e.id, e.kind, e.level, e.hp, e.maxHp])
  const party = w.publicRealm
  if (party) delete w.players.me
  for (const legacy of [false, true]) {
    const saved = saveWorld(w)
    if (legacy) for (const e of saved.world.enemies) delete e.reinforcement
    const once = loadWorld(saved, { party })
    assert.deepEqual(health(once), health(w))
    const twice = loadWorld(saveWorld(once), { party })
    assert.deepEqual(health(twice), health(w))
  }
}

test('All boss reinforcements stay lighter than packs and retain their wounds through level 100', () => {
  const stats = {}
  function run(cycle, online) {
    const roster = []
    journey(cycle, online, (group, boss, source) => {
      if (boss.kind !== 'warden' || boss.wing != null || boss.summoned) return
      const encounter = summon(source, boss)
      for (const e of encounter.adds) {
        if (e.level > MAX_LEVEL) continue
        roster.push([group, boss.name, e.kind, e.level, e.maxHp])
        const pack = fieldHealth({ ...e, reinforcement: false })
        assert.ok(e.maxHp < pack.maxHp, boss.name)
        if (online) continue
        const [base, burst] = measure(stats, group, e)
        assert.equal(e.maxHp <= base, e.level === 5 && e.kind !== 'knight', boss.name)
        assert.ok(e.maxHp <= burst, boss.name)
      }
      checkSummonSave(encounter)
    })
    return roster
  }
  assert.deepEqual(run(0, true), run(0, false))
  for (let cycle = 1; 1 + 4 * cycle <= MAX_LEVEL; ++cycle) run(cycle, false)
  console.log('Reinforcements', stats)
  assert.equal(stats.Vaults.hi, MAX_LEVEL)
  const counts = Object.fromEntries(Object.entries(stats).map(([group, row]) => [group, row.count]))
  assert.deepEqual(counts, { Spire: 48, Dungeons: 96, Caves: 92, Vaults: 140, Hunts: 144 })
})

// DD-082, DD-086–090. Observe the actual host roster after a simulation
// step. The map plans supply destinations, never the observed enemy counts.
const hunters = w => w.enemies.filter(e => e.hunting != null)

test('Ordinary spawns retain the Bracken Run north pack at exactly 48 m', () => {
  const { w, p } = open(0, false)
  const stone = huntingGrounds[1]
  function visit(distance) {
    const point = { x: stone.x, z: stone.z - 24 - distance }
    assert.ok(walkable(point.x, point.z))
    place(p, point)
    step(w, {}, 0.25)
    return hunters(w).map(e => [e.id, e.hp])
  }
  assert.equal(visit(-18.01).length, 0)
  assert.equal(visit(-18).length, 5)
  hunters(w)[1].hp--
  const wounded = visit(47.99)
  assert.equal(wounded.length, 5)
  assert.deepEqual(visit(48), wounded, '48 m is still in pursuit range')
  assert.deepEqual(visit(48.01), [])
  assert.equal(p.kills, 0)
  assert.equal(w.drops.length, 0)
})

function counts(rows) {
  return ['wraith', 'knight', 'archer'].map(kind => rows.filter(e => e.kind === kind).length)
}

function formations(land) {
  const sites = []
  const min = 1 + 10 * land.index
  const add = (room, point, first, level, dx, dz) => {
    const x = (room?.cx ?? 0) + point.x, z = (room?.cz ?? 0) + point.z
    sites.push({ room, x, z, first, level, approach: { x: x - dx * 18, z: z - dz * 18 } })
  }
  if (land.index === 0) {
    for (const [i, stone] of huntingGrounds.entries()) {
      for (const [lane, [dx, dz]] of [[0, -1], [1, 0], [0, 1], [-1, 0]].entries()) {
        const first = 1 + i * 20 + lane * 5
        add(null, { x: stone.x + 24 * dx, z: stone.z + 24 * dz }, first, first, dx, dz)
      }
    }
  }
  const rooms = districts.filter(d => d.land === land.land)
  assert.equal(rooms.length, 4)
  for (const [i, room] of rooms.entries()) {
    const plan = room.crypt ? necropolis(room.index) : wardPlan(room)
    assert.equal(plan.camps.length, room.crypt ? 4 : 2)
    for (const [j, camp] of plan.camps.entries()) {
      add(room, camp, 1001 + 20 * room.id + 5 * j, min + (i >= 2 ? 5 : 0),
        room.crypt ? 0 : Math.sign(camp.x), room.crypt ? -1 : 0)
    }
  }
  const { camps, hunts } = marchPlan(land)
  assert.equal(camps.length, 8)
  assert.equal(hunts.length, ['eirn', 'othrys'].includes(land.key) ? 0 : 24)
  for (const [i, camp] of camps.entries())
    add(land, camp, 2001 + 40 * land.index + 5 * i, min + (i >= 4 ? 5 : 0), 0, Math.sign(camp.z))
  for (const [i, camp] of hunts.entries())
    add(land, camp, 3001 + 120 * land.index + 5 * i, min + (i < 12 ? 5 : 0), 0, Math.sign(camp.z))
  return sites
}

test('Ordinary spawns cover 412 formations in ten lands with fixed levels, shared homes and local shots', () => {
  const seen = new Set(), levels = Array(100).fill(0)
  assert.deepEqual(marches.map(m => m.key), ['vale', ...regionKeys])
  for (const land of marches) {
    const w = createWorld()
    w.publicRealm = true
    const sites = formations(land)
    for (const site of sites) {
      const { x, z } = site.approach
      assert.ok(walkable(x, z), land.land + ' approach ' + site.first)
      for (const level of [1, 100]) place(join(w, site.first + '-' + level, 'Rune', { level }), site.approach)
    }
    step(w, {}, 0.125)
    assert.equal(hunters(w).length, 0)
    step(w, {}, 0.125)
    const roster = hunters(w)
    assert.equal(roster.length, sites.length * 5, land.land)
    const byId = new Map(roster.map(e => [e.hunting, e]))
    for (const site of sites) {
      for (const [i, kind] of ['wraith', 'knight', 'wraith', 'archer', 'knight'].entries()) {
        const slot = site.first + i, label = land.land + ' slot ' + slot
        const e = byId.get(slot)
        assert.ok(e && e.hp === e.maxHp && e.hp > 0 && !seen.has(slot), label)
        seen.add(slot)
        assert.deepEqual([e.kind, e.level, !!e.peaceful], [kind, site.level + i, i === 1 || i === 2], label)
        const { x, z } = e.home
        assert.equal(ROOMS[interiorAt(x, z)] ?? null, site.room, label)
        assert.ok(Math.hypot(x - site.x, z - site.z) <= 5 && walkable(x, z) && clearShot(site.approach, e.home), label)
        levels[e.level - 1]++
      }
    }
    assert.deepEqual(hunters(loadWorld(roomSaveView(w), { party: true })), roster, land.land)
    for (const p of Object.values(w.players)) place(p, { x: 0, z: 0 })
    step(w, {}, 0.25)
    assert.equal(hunters(w).length, 0, land.land)
  }
  assert.equal(seen.size, 2060)
  // Each level has one waystone slot, six district slots and four central
  // road slots. The eight mainland bands have twelve more on the circuit.
  assert.deepEqual(levels, Array.from({ length: 100 }, (_, i) => (i >= 10 && i < 20) || i >= 90 ? 11 : 23))
})

test('Ordinary spawns keep five independent death timers across travel, release and reload', () => {
  let { w, p } = open(0, false)
  const sites = formations(marches[0])
  const waits = {}
  for (const first of [1, 1001, 1021, 2001, 3001]) {
    const { approach } = sites.find(s => s.first === first)
    place(p, approach)
    p.hp = 0
    step(w, {}, 0.25)
    assert.equal(hunters(w).length, 0)
    place(p, approach)
    step(w, {}, 0.25)
    const target = hunters(w).find(e => e.hunting === first)
    assert.ok(target, 'missing vanguard ' + first)
    const { x, z } = target.home
    const dx = Math.sign(approach.x - x), dz = Math.sign(approach.z - z)
    const fromHome = d => ({ x: x + dx * d, z: z + dz * d })
    place(p, fromHome(4))
    target.hp = 1
    const kills = p.kills
    for (let i = 0; i < 32 && p.kills === kills; i++)
      step(w, { me: { cast: 0, auto: true } }, 1 / 32)
    assert.equal(p.kills, kills + 1, 'Arc Bolt at ' + first)
    waits[first] = w.time + 35
    assert.deepEqual(w.hordeReturns, waits)
    place(p, { x: 0, z: 0 })
    step(w, {}, 1)
    assert.equal(hunters(w).length, 0)
    w = loadWorld(saveWorld(w))
    p = w.players.me
    assert.deepEqual(w.hordeReturns, waits)
    if (first !== 3001) continue
    // Align to the first scan at or after the final death's deadline.
    const check = Math.ceil(waits[first] * 4) / 4
    advanceTime(w, check - 0.5 - w.time)
    place(p, approach)
    step(w, {}, 0.25)
    assert.equal(hunters(w).length, 4)
    place(p, fromHome(9))
    step(w, {}, 0.25)
    assert.equal(w.time, check)
    assert.deepEqual(w.hordeReturns, waits)
    place(p, fromHome(9.01))
    step(w, {}, 0.25)
    const fresh = hunters(w).find(e => e.hunting === first)
    assert.ok(fresh && fresh.id !== target.id && fresh.hp === fresh.maxHp)
    delete waits[first]
    assert.deepEqual(w.hordeReturns, waits)
  }
  w.won = true
  step(w, { me: { action: 'restart' } })
  assert.equal(w.cycle, 1)
  assert.equal(w.hordeReturns, undefined)
  place(p, sites[0].approach)
  step(w, {}, 0.25)
  assert.deepEqual(hunters(w).map(e => e.level), [1, 2, 3, 4, 5])
})

test('Ordinary spawns cover the Vale campaign, scheduled fights and all 25 expedition rooms', () => {
  const groups = {}, rooms = {}, fields = {}, rows = []
  journey(0, false, (group, e) => {
    if (e.kind === 'warden' || e.reinforcement) return
    const { x, z } = e.home
    assert.ok(e.hp > 0 && walkable(x, z) && (x !== 0 || z !== 0), group + ' ' + e.id)
    const room = ROOMS[interiorAt(x, z)]
    if (regionKeys.includes(group)) {
      assert.equal(room?.key, group)
      assert.equal(!!e.peaceful, e.sailor === 1 || e.side === -1)
    } else if (e.castle != null) assert.equal(room, CASTLES[e.castle])
    else if (e.dungeon != null) assert.equal(room, DUNGEONS[e.dungeon])
    else if (e.cave != null) assert.equal(room, CAVES[e.cave])
    else if (e.vault != null) assert.equal(room, ROOMS[vaults[e.vault].room])
    else if (e.abyss != null) assert.equal(room?.cx, floors[e.abyss].cx)
    else assert.equal(room, undefined)
    if (group === 'Field') group = e.camp != null ? 'Camps' : 'Patrols'
    if (group === 'Camps' || group === 'Patrols' || group === 'Seals')
      (fields[regionAt(x, z) || 'Heartland'] ??= []).push(e)
    const area = room?.name ?? e.raid ?? e.rift ?? e.site
    const key = group + '/' + area
    rooms[key] = (rooms[key] ?? 0) + 1
    ;(groups[group] ??= []).push(e)
    rows.push(e)
  })
  // Each triple counts wraiths, knights and archers in that order.
  const tally = groups => Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, counts(v)]))
  assert.deepEqual(tally(groups), {
    Camps: [10, 5, 4], Patrols: [28, 56, 28], Seals: [7, 4, 4],
    Castles: [0, 4, 2], Dungeons: [8, 6, 8], Caves: [2, 4, 2], Vaults: [0, 3, 3],
    Abyss: [16, 16, 12], Raids: [4, 6, 6], Rifts: [7, 6, 7],
    eirn: [1, 1, 1], orsava: [6, 0, 0], norrveil: [0, 6, 0], selka: [4, 4, 0],
    dhoram: [0, 5, 5], lethra: [6, 6, 0], avara: [0, 6, 6], mireth: [0, 5, 5], othrys: [0, 5, 5],
  })
  assert.deepEqual(tally(fields), {
    Heartland: [25, 25, 16], 'Frostvein Pass': [2, 6, 3], 'The Whitewater': [1, 0, 0],
    Rimewatch: [1, 3, 2], 'The Gloaming': [2, 5, 3], 'Blackbriar Wood': [3, 5, 2],
    Hollowpine: [3, 5, 3], 'Saffron Reach': [2, 4, 1], 'Fen of Bells': [2, 4, 2],
    'The Red Scar': [3, 5, 2], 'Stormglass Ridge': [1, 3, 2],
  })
  assert.deepEqual([0, 1, 2].map(i => rooms['Seals/' + i]), [5, 5, 5])
  assert.deepEqual([0, 1, 2].map(i => rooms['Rifts/' + i]), [5, 7, 8])
  assert.deepEqual([rooms['Raids/road'], rooms['Raids/moon']], [4, 12])
  assert.deepEqual(INTERIORS.map(r => rooms[(CASTLES.includes(r) ? 'Castles/' : 'Dungeons/') + r.name]), [3, 3, 10, 12])
  assert.deepEqual(CAVES.map(r => rooms['Caves/' + r.name]), [4, 4])
  assert.deepEqual(vaults.map(v => rooms['Vaults/' + ROOMS[v.room].name]), [2, 2, 2])
  assert.deepEqual(floors.map(f => rooms['Abyss/' + f.name]), [6, 7, 9, 6, 7, 9])
  assert.deepEqual(expeditions.map(r => rooms[r.key + '/' + r.name]), [
    3, 2, 2, 2, 2, 2, 2, 4, 2, 2, 6, 2, 2, 8, 2, 2, 8, 2, 2, 6, 2, 2, 6, 2, 2,
  ])
  assert.equal(rows.length, 345)
  assert.deepEqual(counts(rows), [99, 148, 98])
})

test('Ordinary spawns refill public camps at 90 s and patrols at day change only when clear', () => {
  for (const online of [true, false]) {
    const { w, p } = open(0, online)
    const camp = w.enemies.find(e => e.camp === 0)
    const patrol = w.enemies.find(e => e.post === 0)
    // Stage vacancies to isolate the clock from damage and reward rolls.
    w.enemies = w.enemies.filter(e => e !== camp && e !== patrol)
    place(p, camp.home)
    advanceTime(w, 90)
    assert.ok(!w.enemies.some(e => e.camp === 0))
    place(p, patrol.home)
    advanceTime(w, 89.99)
    assert.ok(!w.enemies.some(e => e.camp === 0))
    advanceTime(w, 0.01)
    assert.equal(w.enemies.some(e => e.camp === 0), online)
    advanceTime(w, 517.5 - w.time)
    assert.ok(!w.enemies.some(e => e.post === 0))
    place(p, { x: 0, z: 0 })
    advanceTime(w, 719.99)
    assert.ok(!w.enemies.some(e => e.post === 0))
    advanceTime(w, 0.01)
    assert.equal(w.enemies.filter(e => e.post != null).length, 112)
    assert.notEqual(w.enemies.find(e => e.post === 0).id, patrol.id)
  }
})

test('Ordinary spawns on nine legacy expedition approaches renew vacancies without duplicating survivors', () => {
  for (const key of regionKeys) {
    const { w, p, act } = open(0, false)
    const [ship, , points] = routes[key]
    const dock = expeditions.find(r => r.key === key)
    const local = () => w.enemies.filter(e => ROOMS[interiorAt(e.home.x, e.home.z)] === dock)
    assert.equal(local().length, 0)
    act(dock, ship + ':0')
    const [vacancy, ...survivors] = local()
    assert.ok(survivors.length, key)
    const due = w.time + 180
    w.enemies = w.enemies.filter(e => e !== vacancy)
    act(points[0], ship + ':1')
    act(dock, ship + ':0')
    assert.deepEqual(local().map(e => e.id), survivors.map(e => e.id), key)
    advanceTime(w, due - w.time - 0.125)
    step(w, {}, 0.0625)
    assert.equal(local().length, survivors.length, key)
    // Keep the visitor at the landing, clear of the sentries.
    assert.equal(ROOMS[interiorAt(p.x, p.z)], dock)
    step(w, {}, 0.125)
    const after = local()
    assert.equal(after.length, survivors.length + 1, key)
    assert.ok(survivors.every(e => after.includes(e)), key)
    const fresh = after.find(e => !survivors.includes(e))
    assert.notEqual(fresh.id, vacancy.id)
    assert.deepEqual([fresh.home, fresh.kind, fresh.level], [vacancy.home, vacancy.kind, vacancy.level], key)
  }
})

// Find the nearest point of each continuous village road to any camp,
// including camps across a different fork. Test that point in the world.
function nearestRoadPoint(routes, camps) {
  let nearest = { distance: Infinity }
  for (const route of routes) {
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i]
      const dx = b.x - a.x, dz = b.z - a.z
      for (const c of camps) {
        const t = ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz)
        const along = Math.max(0, Math.min(1, t))
        const x = a.x + dx * along, z = a.z + dz * along
        const distance = Math.hypot(c.x - x, c.z - z)
        if (distance < nearest.distance) nearest = { x, z, distance }
      }
    }
  }
  return nearest
}

test('Ordinary five-member packs stay dormant along the village roads', t => {
  const { w, p } = open(0, false)
  for (const land of marches) {
    const { roads, camps, circuit, hunts, outposts } = marchPlan(land)
    const ring = circuit.filter(r => outposts.includes(r[0]) && outposts.includes(r.at(-1)))
    assert.equal(ring.length, land.island ? 0 : 8)
    const distances = []
    for (const routes of [[roads[0]], ...(land.island ? [] : [ring])]) {
      const near = nearestRoadPoint(routes, [...camps, ...hunts])
      assert.ok(near.distance > 18, land.land)
      distances.push(Math.round(near.distance))
      place(p, { x: land.cx + near.x, z: land.cz + near.z })
      assert.ok(walkable(p.x, p.z))
      step(w, {}, 0.25)
      assert.equal(hunters(w).length, 0)
    }
    t.diagnostic(land.land + ' minimum metres to a camp (central / circuit) ' + distances.join(' / '))
  }
})

test('Ordinary spawns follow distant mixed-level visitors across all ten lands in one public world', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const peers = marches.map((land, i) => {
    const id = 'traveller' + i
    const hero = join(world, id, 'Rune', { level: i % 2 ? 1 : 100 })
    return { hero, peer: { id, packed: true } }
  })
  // Exchange destinations across the map, then share a single level 96–100 camp.
  const camps = marches.map(land => formations(land).find(s => s.first === 2021 + 40 * land.index))
  for (const destinations of [camps, camps.slice().reverse(), camps.map(() => camps.at(-1))]) {
    for (const [i, { hero }] of peers.entries()) place(hero, destinations[i].approach)
    step(world, {}, 0.25)
    assert.equal(hunters(world).length, new Set(destinations).size * 5)
    const send = realmBroadcast(room, [])
    for (const [i, traveller] of peers.entries()) {
      const { peer, view } = traveller
      const { first, level } = destinations[i]
      traveller.view = readState(view, JSON.parse(send(peer)), peer.id)
      assert.deepEqual(hunters(traveller.view).map(e => [e.hunting, e.level]),
        [0, 1, 2, 3, 4].map(n => [first + n, level + n]))
    }
  }
})

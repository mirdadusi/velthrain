import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, loadWorld, resumeHero, roomSaveView, saveWorld, spellFor, step } from '../src/core/sim.js'
import { milestones } from '../src/core/ascent.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { tombGuide } from '../src/core/tombs.js'
import { spireWarden } from '../src/core/rewards.js'
import { walkable, clearShot } from '../src/world/land.js'
import { atRear, breakSeals, crypts, defenders, guardians } from './tomb-steps.js'

function reload(w) {
  const party = w.publicRealm
  const snapshot = JSON.parse(JSON.stringify(party ? roomSaveView(w) : saveWorld(w)))
  const loaded = loadWorld(snapshot, { party })
  assert.ok(loaded)
  if (party) for (const [id, p] of Object.entries(w.players)) assert.ok(resumeHero(loaded, id, p))
  return loaded
}

test('All twenty rear chambers wait for a fifth distinct defeat, using a clear home and fixed upper band', () => {
  assert.equal(crypts.length, 20)
  for (const room of crypts) {
    let w = atRear(room)
    breakSeals(w, 4)
    w = reload(w)
    w.players.me.z = -76
    w.time += 36
    step(w, {}, 0.25)
    assert.equal(defenders(w).length, 1, room.name)
    assert.equal(guardians(w).length, 0)
    breakSeals(w, 1)
    w.players.me.z = -75.99
    step(w, {}, 0.25)
    assert.equal(guardians(w).length, 0, 'not within 18 m')
    w.players.me.z = -76
    step(w, {}, 0.25)
    const [boss] = guardians(w)
    assert.equal(guardians(w).length, 1, room.name)
    assert.equal(boss.tomb, room.index)
    assert.equal(boss.level, 5 + room.index * 5)
    assert.equal(boss.kind, 'warden')
    assert.deepEqual(boss.home, { x: room.cx, z: -104 })
    assert.ok(walkable(boss.home.x, boss.home.z))
    assert.ok(clearShot(w.players.me, boss.home))
    boss.hp--
    w = reload(w)
    w.time += 180
    step(w, {}, 0.25)
    assert.deepEqual(guardians(w).map(e => [e.id, e.hp]), [[boss.id, boss.hp]])
    assert.equal(defenders(w).length, 0)
  }
})

test('A public frame sends the current crypt alone, replaces it on crossing and clears it on exit', () => {
  const world = atRear(crypts[0], true)
  const room = { world }
  // Supplying two independent entries isolates the projection from spawning.
  world.tombs = { 0: { mask: 7 }, 1: { due: 300 } }
  const viewer = { id: 'me', packed: true }, other = { id: 'two' }
  const send = () => realmBroadcast(room, [])
  function read(encode, peer) {
    const packet = JSON.parse(encode(peer))
    peer.world = readState(peer.world, packet, peer.id)
    return packet.patch
  }
  world.players.two.x = crypts[1].cx
  const first = send()
  read(first, viewer)
  read(first, other)
  assert.deepEqual(viewer.world.tombs, { 0: { mask: 7 } })
  assert.deepEqual(other.world.tombs, { 1: { due: 300 } })
  assert.equal(other.world.enemies.length, 0)
  assert.deepEqual(JSON.parse(first(other, true)).world.tombs, other.world.tombs)
  world.tombs[1].due = 305
  assert.ok(!Object.hasOwn(read(send(), viewer).world, 'tombs'))
  const missed = send()
  assert.equal(read(missed, other).reset, true)
  assert.deepEqual(other.world.tombs, { 1: { due: 305 } })
  read(missed, viewer)
  world.players.me.x = crypts[1].cx
  read(send(), viewer)
  assert.deepEqual(viewer.world.tombs, other.world.tombs)
  world.players.me.x = 0
  read(send(), viewer)
  assert.equal(viewer.world.tombs, null)
})

test('An occupied home blocks a second visitor until clear and a dead visitor cannot hold the attempt', () => {
  const room = crypts[0]
  let w = atRear(room, true)
  breakSeals(w)
  w.players.two.z = -99
  step(w, {}, 0.25)
  assert.equal(guardians(w).length, 0)
  assert.equal(tombGuide(w, room).count, 5)
  w = reload(w)
  w.players.two.z = -98.99
  step(w, {}, 0.25)
  assert.equal(guardians(w).length, 1)
  assert.ok(tombGuide(w, room).active)
  w.players.me.z = 110
  w.players.two.hp = 0
  step(w, {}, 0.25)
  assert.equal(guardians(w).length, 0)
  assert.equal(tombGuide(w, room).count, 0)
  w.players.me.z = -76
  step(w, {}, 0.25)
  assert.equal(guardians(w).length + defenders(w).length, 0)
  w.time += 35
  step(w, {}, 0.25)
  assert.equal(defenders(w).length, 5)
})

const guards = w => w.enemies.filter(e => e.boundGuard)
const hostile = w => w.bolts.filter(b => b.hostile)
const last = crypts.at(-1)
function bolt(w, target, ids = ['me']) {
  const input = {}
  for (const id of ids) {
    const p = w.players[id]
    Object.assign(p, { x: target.x, z: target.z + 1.5, mp: p.maxMp, safe: 0 })
    p.cd[0] = 0
    input[id] = { cast: 0, ax: target.x, az: target.z }
  }
  return step(w, input, 0.05)
}
function awaken(online) {
  const w = atRear(last, online)
  breakSeals(w)
  step(w, {}, 0.25)
  const [boss] = guardians(w)
  assert.equal(spireWarden(boss), false)
  boss.hp = Math.ceil(boss.maxHp * 0.55) + 1
  const hits = bolt(w, boss, Object.keys(w.players))
  assert.equal(hits.filter(e => e.type === 'summon').length, 1)
  assert.equal(guards(w).length, 2)
  for (const archer of guards(w)) {
    assert.equal(archer.level, 100)
    assert.equal(archer.kind, 'archer')
    assert.equal(archer.huntOwner, boss.id)
  }
  return w
}
function looseArrows(w) {
  const [boss] = guardians(w)
  for (const e of [...guards(w), boss])
    Object.assign(e, { windup: 0.001, radius: 0, yaw: 0, tx: e.x, tz: -76 })
  step(w, {}, 1/60)
  assert.equal(hostile(w).filter(b => b.huntOwner === boss.id).length, guards(w).length)
  assert.ok(hostile(w).some(b => b.owner === boss.id))
}

test('A slain archer and its surviving flank leave no shots or guard reward on withdrawal', () => {
  let w = awaken(false)
  const before = [w.players.me.kills, w.players.me.gold, w.lootSeed]
  const [archer] = guards(w)
  looseArrows(w)
  archer.hp = 1
  assert.ok(bolt(w, archer).some(e => e.id === archer.id && e.type === 'death'))
  assert.deepEqual([w.players.me.kills, w.players.me.gold, w.lootSeed], before)
  assert.equal(guards(w).length, 1)
  w = reload(w)
  assert.ok(hostile(w).some(b => b.owner === archer.id))
  w.players.me.z = -45.99
  step(w, {}, 0.25)
  assert.equal(hostile(w).length + guards(w).length + guardians(w).length, 0)
  assert.equal(tombGuide(w, last).count, 0)
  assert.deepEqual([w.players.me.kills, w.players.me.gold, w.lootSeed], before)
})

for (const online of [false, true]) {
  test((online ? 'Public' : 'Solo') + ' victory cleans the room, pays once, then requires five fresh deaths after recovery', () => {
    let w = awaken(online)
    const duration = online ? 720 : 180
    const participants = Object.keys(w.players)
    guards(w)[1].hp--
    const flanks = guards(w).map(e => [e.id, e.hp, e.huntOwner])
    w = reload(w)
    assert.deepEqual(guards(w).map(e => [e.id, e.hp, e.huntOwner]), flanks)
    const [boss] = guardians(w)
    boss.hp = 1
    if (online) {
      // The first pair contributed before the save. Attack touches must be renewed.
      const blocked = bolt(w, boss, participants)
      assert.ok(blocked.some(e => e.messageId === 'notices.raidWard'))
      assert.equal(boss.hp, 1)
      for (const id of ['late', 'watch']) {
        const p = join(w, id, id, { level: 100 })
        Object.assign(p, { x: boss.x, z: -94 })
      }
      participants.push('late')
    }
    looseArrows(w)
    const kills = Object.values(w.players).map(p => p.kills)
    const events = bolt(w, boss, [participants.at(-1)])
    assert.deepEqual(events.filter(e => e.type === 'death').map(e => e.id), [boss.id])
    assert.deepEqual(events.filter(e => e.type === 'gold').map(e => e.id), participants)
    assert.ok(events.every(e => !['spire', 'win', 'hunted'].includes(e.type)))
    assert.equal(w.completed || w.won, false)
    assert.equal(guards(w).length + guardians(w).length + hostile(w).length, 0)
    const seed = w.lootSeed
    w = reload(w)
    assert.equal(tombGuide(w, last).seconds, duration)
    assert.equal(w.lootSeed, seed)
    assert.deepEqual(Object.values(w.players).map((p, i) => p.kills - kills[i]), participants.map(() => 1).concat(online ? [0] : []))
    const due = w.tombs[last.index].due
    const refill = due - duration + 35
    for (const p of Object.values(w.players)) p.z = -76
    w.time = refill - 0.3
    step(w, {}, 0.25)
    assert.equal(defenders(w).length, 0)
    step(w, {}, 0.25)
    assert.equal(defenders(w).length, 5)
    assert.equal(w.lootSeed, seed)
    w.time = due - 1
    breakSeals(w)
    assert.equal(tombGuide(w, last).count, 0)
    w = reload(w)
    w.time = due
    w.players.me.z = -76
    step(w, {}, 0.25)
    assert.equal(tombGuide(w, last).seconds, 0)
    assert.equal(guardians(w).length + defenders(w).length, 0)
    w.time += 35
    step(w, {}, 0.25)
    breakSeals(w)
    step(w, {}, 0.25)
    assert.equal(guardians(w).length, 1)
    assert.notEqual(guardians(w)[0].id, boss.id)
  })
}

test('Legacy rear timers give no seals and starting a new journey clears even a live Warden', () => {
  const world = atRear(last)
  breakSeals(world, 4)
  const legacy = saveWorld(world)
  delete legacy.world.tombs
  const same = loadWorld(legacy)
  assert.deepEqual(same.hordeReturns, world.hordeReturns)
  assert.equal(tombGuide(same, last).count, 0)
  breakSeals(same, 1)
  step(same, {}, 0.25)
  assert.equal(guardians(same).length, 0)
  assert.equal(tombGuide(same, last).count, 1)
  const w = awaken(false)
  w.completed = true
  step(w, { me: { action: 'restart' } }, 0.25)
  assert.equal(w.cycle, 1)
  assert.equal(w.tombs, undefined)
  assert.equal(guardians(w).length + guards(w).length, 0)
  Object.assign(w.players.me, { x: last.cx, z: -76 })
  step(w, {}, 0.25)
  breakSeals(w)
  step(w, {}, 0.25)
  assert.equal(guardians(w)[0].level, 100)
})

test('A checkpoint must pair one live guardian with exactly five fallen rear slots and one valid chamber', () => {
  const w = awaken(false)
  const invalid = [
    world => { delete world.tombs },
    world => { world.tombs = [] },
    world => { world.tombs[20] = { due: 2 } },
    world => { world.tombs[0] = { due: 190 } },
    world => { world.tombs[0] = { mask: 32 } },
    world => { world.tombs[last.index].mask = 30 },
    world => { world.tombs[last.index].due = 30 },
    world => { world.hordeReturns = {} },
    world => { guardians(world)[0].level = 1 },
    world => { guardians(world)[0].home.z++ },
    world => { guardians(world)[0].x += 600 },
    world => { world.enemies.push({ ...guardians(world)[0], id: 'enemy9999' }) },
    world => { world.enemies = world.enemies.filter(e => e.tomb == null) },
  ]
  for (const corrupt of invalid) {
    const snapshot = saveWorld(w)
    corrupt(snapshot.world)
    assert.ok(loadWorld(snapshot) === null, String(corrupt))
  }
})

// Stage the checkpoint, level and equipment only. Walk the last 18 m and
// fight without changing anyone's HP, spell resources or cooldowns.
for (const online of [false, true]) {
  test((online ? 'Three public mages' : 'A solo mage') + ' can clear each full-health rear pack and its Warden', t => {
    const times = []
    for (const room of crypts) {
      const w = Object.assign(createWorld(), { publicRealm: online, lootSeed: 93 })
      const level = room.minLevel + 4
      const tier = level === 5 ? 2 : level === 10 ? 3 : 5
      const ids = online ? ['me', 'two', 'three'] : ['me']
      const team = ids.map(id => join(w, id, id, {
        level, version: 2, weapon: tier, armor: tier, weapons: [0, tier], armors: [0, tier],
        potions: 5, talents: [level], runes: [1, 1, 0, 0, 1], school: 'fire', branches: [[1, 2]],
        mastery: milestones.map(m => 1 + m.options.findIndex(o => o.stat === 'power')),
      }))
      for (const p of team) Object.assign(p, { x: room.cx, z: -76, safe: 0 })
      const hits = new Set()
      let summons = 0, boss
      for (let n = 0; n < 1200 && !w.tombs?.[room.index]?.due; n++) {
        const input = {}
        const foes = w.enemies.filter(e => e.tomb != null || e.hunting || e.boundGuard)
        boss ??= foes.find(e => e.tomb != null)
        for (const p of team) {
          const nearest = Math.min(...foes.map(e => Math.hypot(e.x - p.x, e.z - p.z)))
          const cast = [4, 1, 2, 0].find(i => {
            const s = spellFor(p, i)
            return !p.cd[i] && p.level >= s.level && p.mp >= s.cost && nearest <= s.range
          })
          input[p.id] = { cast, auto: true, z: p.z > -94 ? -1 : 0,
            action: p.hp < 0.6 * p.maxHp ? 'potion' : '',
            jump: foes.some(e => e.windup && e.windup < 0.25) }
        }
        for (const event of step(w, input, 0.05)) {
          if (event.type === 'summon') summons++
          if (event.type === 'hit' && event.id === boss?.id) hits.add(event.source)
        }
      }
      assert.equal(boss?.hp, 0, room.name)
      assert.equal(summons, 1, room.name)
      assert.deepEqual(hits, new Set(ids))
      assert.ok(team.every(p => p.hp > 0), room.name)
      assert.equal(guardians(w).length + guards(w).length + defenders(w).length, 0)
      assert.ok(tombGuide(w, room).seconds > 0)
      times.push(w.time.toFixed(2))
    }
    t.diagnostic('Combat seconds from the 18 m approach in settlement order ' + times.join(', '))
  })
}

test('Recovery includes a kill on the exact deadline but excludes an earlier death', () => {
  const w = atRear(last)
  const due = w.time + 180
  w.tombs = { [last.index]: { due } }
  w.time = due - 0.1
  breakSeals(w, 1)
  assert.equal(tombGuide(w, last).count, 0)
  for (const e of defenders(w)) e.hp = 1
  w.players.me.cd[2] = 0
  w.time = due - 1 / 64
  step(w, { me: { cast: 2 } }, 1 / 64)
  assert.equal(w.time, due)
  assert.equal(tombGuide(w, last).count, 4)
  assert.equal(guardians(w).length, 0)
  assert.ok(reload(w))
})

test('Invitation companions share an attempt and the short return clock', () => {
  const w = awaken(false)
  const friend = join(w, 'friend', 'Oda', { level: 100 })
  Object.assign(friend, { x: last.cx, z: -94 })
  const resumed = loadWorld(roomSaveView(w), { party: true })
  assert.ok(resumed)
  for (const [id, p] of Object.entries(w.players)) assert.ok(resumeHero(resumed, id, p))
  const [boss] = guardians(resumed)
  boss.hp = 1
  const hits = bolt(resumed, boss, ['friend'])
  assert.deepEqual(hits.filter(e => e.type === 'gold').map(e => e.id), ['me', 'friend'])
  assert.equal(tombGuide(resumed, last).seconds, 180)
  assert.equal(guardians(resumed).length, 0)
})

test('Each of two hundred visitors sees only the local Warden across twenty active tombs', () => {
  const w = Object.assign(createWorld(), { publicRealm: true, lootSeed: 93 })
  const room = { world: w, byId: new Map() }
  const peers = []
  for (const crypt of crypts) for (let i = 0; i < 10; i++) {
    const id = 'guest' + peers.length
    const p = join(w, id, id, { level: 100 })
    Object.assign(p, { x: crypt.cx, z: -76, safe: 0 })
    peers.push({ id, packed: i % 2 === 0, index: crypt.index })
    room.byId.set(id, { profile: { friends: [] } })
  }
  step(w, {}, 0.25)
  assert.equal(defenders(w).length, 100)
  for (const e of defenders(w)) e.hp = 1
  const input = {}
  for (const { id } of peers.filter((_, n) => n % 10 === 0)) {
    w.players[id].z = -94
    input[id] = { cast: 2 }
  }
  step(w, input, 0.3)
  assert.equal(guardians(w).length, 20)
  const send = realmBroadcast(room, [])
  for (const peer of peers) {
    const view = readState(null, JSON.parse(send(peer)), peer.id)
    assert.deepEqual(Object.keys(view.tombs), [String(peer.index)])
    assert.equal(view.hordeReturns, undefined)
    assert.deepEqual(view.enemies.map(e => e.tomb), [peer.index])
  }
  const seed = w.lootSeed
  for (const p of Object.values(w.players)) p.z = 110
  step(w, {}, 0.25)
  assert.equal(guardians(w).length, 0)
  assert.equal(w.lootSeed, seed)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceTime, createWorld, join, loadWorld, resumeHero, roomSaveView, saveWorld, step } from '../src/core/sim.js'
import { hunts, untilHunt } from '../src/core/almanac.js'

function start(publicRealm = false) {
  const w = Object.assign(createWorld(), { publicRealm, lootSeed: 41 })
  for (const id of publicRealm ? ['me', 'two', 'three'] : ['me'])
    join(w, id, id, { level: 100 })
  return w
}
const guards = w => w.enemies.filter(e => e.reinforcement)
const bossAt = (w, i) => w.enemies.find(e => e.hunt === i)

function strike(w, boss, finish = false) {
  boss.hp = finish ? 1 : Math.ceil(boss.maxHp * 0.55) + 1
  const inputs = {}
  for (const p of Object.values(w.players)) {
    Object.assign(p, { x: boss.x, z: boss.z + 1.5, mp: p.maxMp, safe: 0, combat: 0 })
    p.cd[0] = 0
    if (finish || p.id === 'me') inputs[p.id] = { cast: 0, ax: boss.x, az: boss.z }
  }
  const events = step(w, inputs, 0.05)
  const expected = finish ? 'hunted' : 'summon'
  assert.equal(events.filter(e => e.type === expected && e.id === boss.id).length, 1)
  return events
}

function open(w, i) {
  advanceTime(w, untilHunt(w, i), [])
  const boss = bossAt(w, i)
  assert.ok(boss)
  strike(w, boss)
  return boss
}

function reload(w) {
  const party = w.publicRealm
  const copy = loadWorld(JSON.parse(JSON.stringify(party ? roomSaveView(w) : saveWorld(w))), { party })
  assert.ok(copy)
  if (party) for (const [id, p] of Object.entries(w.players)) assert.ok(resumeHero(copy, id, p))
  return copy
}

for (const online of [false, true]) {
  test((online ? 'Public' : 'Solo') + ' victory retires both flanks on all three hunts without awarding guard kills', () => {
    for (const i of hunts.keys()) {
      let w = start(online)
      for (let win = 0; win < 3; win++) {
        const owner = open(w, i)
        const pair = guards(w)
        assert.equal(pair.length, 2)
        pair[0].hp--
        w = reload(w)
        assert.deepEqual(guards(w).map(e => [e.id, e.hp]), pair.map(e => [e.id, e.hp]))
        const events = strike(w, bossAt(w, i), true)
        assert.deepEqual(events.filter(e => e.type === 'death').map(e => e.id), [owner.id])
        assert.equal(guards(w).length, 0, owner.name + ' win ' + (win + 1))
        w = reload(w)
        assert.equal(guards(w).length, 0)
      }
    }
  })
}

test('Defeating one of two simultaneous hunts only dismisses its own guards and hostile shots', () => {
  const w = start()
  const ash = open(w, 0)
  const keep = guards(w).map(e => e.id)
  const mire = open(w, 1)
  const guardsAtMire = guards(w).filter(e => !keep.includes(e.id))
  assert.equal(guardsAtMire.length, 2)
  // Let both archers fire, so a live arrow is already in the projectile
  // pass before the spell that ends the encounter.
  for (const guard of guardsAtMire) Object.assign(guard, {
    windup: 0.001, radius: 0, tx: w.players.me.x, tz: w.players.me.z,
  })
  step(w, {}, 1/60)
  const active = w.bolts.find(b => b.owner === guardsAtMire[0].id)
  assert.ok(active)
  const unrelated = { ...active, owner: ash.id, id: 'foreignShot' }
  delete unrelated.huntOwner
  w.bolts.push(unrelated)
  strike(w, mire, true)
  assert.deepEqual(guards(w).map(e => e.id), keep)
  assert.deepEqual(w.bolts.filter(b => b.hostile).map(b => b.id), [unrelated.id])
})

test('A 0.41 save retains only the wounded pair summoned by the current boss, even after several missed slots', () => {
  const w = start()
  const old = open(w, 1)
  const stale = structuredClone(guards(w))
  strike(w, old, true)
  const boss = open(w, 1)
  const current = guards(w).slice(-2)
  current[1].hp--
  advanceTime(w, 2 * 720, [])
  const saved = saveWorld(w)
  saved.world.enemies = saved.world.enemies.filter(e => !e.reinforcement).concat(stale, structuredClone(current))
  for (const guard of guards(saved.world)) delete guard.huntOwner
  const restored = loadWorld(saved)
  assert.deepEqual(guards(restored).map(e => [e.id, e.hp, e.huntOwner]),
    current.map(e => [e.id, e.hp, boss.id]))
  assert.deepEqual(guards(reload(restored)), guards(restored))
  strike(restored, bossAt(restored, 1), true)
  assert.equal(guards(restored).length, 0)
})

test('A 0.41 checkpoint with a dead hunt drops orphan guards, preserving nearby unrelated units', () => {
  const w = start()
  const owner = open(w, 0)
  const pair = structuredClone(guards(w))
  for (const e of pair) delete e.huntOwner
  strike(w, owner, true)
  const saved = saveWorld(w)
  saved.world.enemies = saved.world.enemies.filter(e => !e.reinforcement).concat(pair)
  const spire = { ...pair[0], id: 'enemy' + ++saved.world.serial, spireGuard: true }
  const passerby = { ...pair[0], id: 'enemy' + ++saved.world.serial, reinforcement: false }
  saved.world.enemies.push(spire, passerby)
  const restored = loadWorld(saved)
  assert.deepEqual(guards(restored).map(e => e.id), [spire.id])
  assert.ok(restored.enemies.some(e => e.id === passerby.id))
  assert.equal(guards(saved.world).length, 3, 'migration must not mutate the source checkpoint')
})

test('A checkpoint cannot bind a hunt tag to a camp or accept an invalid boss ID', () => {
  const w = start()
  const boss = open(w, 2)
  const camp = saveWorld(w)
  camp.world.enemies.find(e => e.camp != null).huntOwner = boss.id
  assert.equal(loadWorld(camp) === null, true)
  const missing = saveWorld(w)
  delete bossAt(missing.world, 2).id
  assert.equal(loadWorld(missing) === null, true)
})

test('Legacy arrows follow the surviving archer while a departed guard cannot fire across attempts', () => {
  const w = start()
  const boss = open(w, 1)
  const [archer] = guards(w)
  Object.assign(archer, { windup: 0.001, radius: 0, tx: w.players.me.x, tz: w.players.me.z })
  step(w, {}, 1/60)
  const saved = saveWorld(w)
  const arrow = saved.world.bolts.find(b => b.owner === archer.id)
  assert.equal(arrow.huntOwner, boss.id)
  delete arrow.huntOwner
  for (const e of guards(saved.world)) delete e.huntOwner
  const restored = loadWorld(saved)
  assert.equal(restored.bolts.find(b => b.id === arrow.id).huntOwner, boss.id)
  // Its tagged arrow remains in flight while the archer no longer exists.
  restored.enemies = restored.enemies.filter(e => e.id !== archer.id)
  const resumed = reload(restored)
  assert.equal(resumed.bolts.find(b => b.id === arrow.id).huntOwner, boss.id)
  strike(resumed, bossAt(resumed, 1), true)
  assert.ok(!resumed.bolts.some(b => b.id === arrow.id))
})

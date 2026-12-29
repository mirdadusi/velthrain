import test from 'node:test'
import assert from 'node:assert/strict'
import { dawn } from './raid-steps.js'
import { advanceTime, createWorld, join, loadWorld, saveWorld, spellFor, step } from '../src/core/sim.js'
import { hunts, schedule } from '../src/core/almanac.js'
import { bossReturn } from '../src/core/raid-party.js'
import { contributed } from '../src/core/grouped-loot.js'
import { huntJournal } from '../src/client/chronicle.js'

const nova = { cast: 2, auto: true }
for (const reason of ['died', 'left', 'moved', 'timed out', 'changed character', 'server restarted']) {
  test('Ward excludes earlier strikes when ' + (reason === 'server restarted' ? 'the ' : 'a mage ') + reason, () => {
    const { w, boss } = dawn()
    boss.hp = 1
    step(w, { one: nova, two: nova })
    const { one, two } = w.players
    assert.ok(!contributed(one, boss) && !contributed(two, boss))
    assert.ok(!step(w, {}).some(e => e.type === 'notice'))
    if (reason === 'server restarted') {
      w.players = {}
      const loaded = loadWorld(saveWorld(w), { party: true })
      const mage = join(loaded, 'three', 'three', { level: 3 })
      Object.assign(mage, { x: boss.x, z: boss.z + 2 })
      assert.ok(step(loaded, { three: nova }).some(e => e.params?.count === 1))
      assert.equal(loaded.enemies.find(e => e.hunt === 0).hp, 1)
      return
    }
    if (reason === 'died') one.hp = 0
    if (reason === 'left') delete w.players.one
    if (reason === 'moved') one.z = boss.z + 25.01
    if (reason === 'timed out') advanceTime(w, 12)
    if (reason === 'changed character') w.players.one = { ...one, name: 'other' }
    const blocked = step(w, { three: nova })
    assert.equal(boss.hp, 1)
    assert.ok(!blocked.some(e => e.type === 'hunted'))
    assert.ok(blocked.some(e => e.messageId === 'notices.raidWard' &&
      e.params.count === (reason === 'timed out' ? 1 : 2)))
  })
}

test('Burst damage cannot skip the last ward, bypass a group or give phantom damage credit', () => {
  const { w, boss } = dawn()
  const p = w.players.one
  p.power = 100000
  step(w, { one: nova })
  assert.equal(boss.maxHp - boss.hp, Math.floor(0.03 * boss.maxHp))
  for (let n = 0; n < 30; n++) {
    p.cd[2] = 0
    p.mp = p.maxMp
    step(w, { one: nova })
  }
  assert.equal(boss.hp, Math.ceil(boss.maxHp * 0.4))
  assert.ok(contributed(p, boss))
  const blocked = step(w, { two: nova })
  assert.ok(!contributed(w.players.two, boss))
  assert.equal(blocked.filter(e => e.messageId === 'notices.raidWard').length, 1)
  assert.ok(!blocked.some(e => e.type === 'hit' && e.id === boss.id))
  step(w, { three: nova })
  assert.ok(boss.hp < boss.maxHp * 0.4)
  // Losing a caster closes the ward at the remaining health. Repeated
  // attacks neither heal it nor flood the attacker's screen with warnings.
  const remaining = boss.hp
  delete w.players.three
  p.cd[2] = 0
  p.mp = p.maxMp
  assert.ok(!step(w, { one: nova }).some(e => e.messageId === 'notices.raidWard'))
  assert.equal(boss.hp, remaining)
  advanceTime(w, 6)
  p.cd[2] = 0
  assert.ok(step(w, { one: nova }).some(e => e.params?.count === 2))
  assert.equal(boss.hp, remaining)
})

test('A protected phase cannot prime the group, and invitation parties retain campaign rules', () => {
  const { w, boss } = dawn()
  boss.hp = 1
  boss.intro = 1
  step(w, { one: nova })
  boss.intro = 0
  step(w, { two: nova, three: nova })
  assert.equal(boss.hp, 1)
  assert.match(huntJournal(w, w.players.one, true), /three living mages/i)
  w.publicRealm = false
  assert.doesNotMatch(huntJournal(w, w.players.one, true), /three living mages/i)
  w.players.one.cd[2] = 0
  assert.ok(step(w, { one: nova }).some(e => e.type === 'hunted'))
})

test('Only new public victories use the extended clock', () => {
  for (const delay of [60, 90, 120, 180]) {
    assert.equal(bossReturn({ time: 47 }, delay), 47 + delay)
    assert.equal(bossReturn({ time: 47, publicRealm: true }, delay), 47 + 4 * delay)
  }
  const w = { ...createWorld(), publicRealm: true, renewal: { spire: 45, dungeons: [90, 120] } }
  assert.deepEqual(loadWorld(saveWorld(w), { party: true }).renewal, w.renewal)
})

for (const [i, hunt] of hunts.entries()) {
  test(hunt.name + ' skips two days and a survivor consumes its next public slot', () => {
    const w = { ...createWorld(), publicRealm: true }
    advanceTime(w, [37.5, 277.5, 517.5][i])
    assert.deepEqual(schedule(w, i), { active: true, seconds: 0 })
    const current = w.enemies.find(e => e.hunt === i)
    advanceTime(w, 2160)
    assert.deepEqual(w.enemies.filter(e => e.hunt === i), [current])
    w.enemies = w.enemies.filter(e => e !== current)
    assert.deepEqual(schedule(w, i), { active: false, seconds: 2160 })
    advanceTime(w, 2159.95)
    assert.deepEqual(schedule(w, i), { active: false, seconds: 1 })
    advanceTime(w, 0.05)
    assert.equal(w.enemies.filter(e => e.hunt === i).length, 1)
  })

  test(hunt.name + ' falls to three same-level mages casting from the hunt landing', () => {
    const w = { ...createWorld(), publicRealm: true, lootSeed: 12345 }
    const tier = i + 1
    const party = ['Alin', 'Rune', 'Vera'].map(id => join(w, id, id, {
      level: hunt.level, talents: [2 * i + 1, 1, 0],
      weapon: tier, armor: tier, weapons: [0, tier], armors: [0, tier], potions: 5,
    }))
    advanceTime(w, [37.5, 277.5, 517.5][i])
    const boss = w.enemies.find(e => e.hunt === i)
    const input = fn => Object.fromEntries(party.map(p => [p.id, fn(p)]))
    step(w, input(() => ({ action: 'scroll:2:' + i })), 0.05)
    const hits = new Set()
    let victories = 0
    for (let frame = 0; frame < 900 && boss.hp > 0; frame++) {
      const events = step(w, input(p => {
        const d = Math.hypot(p.x - boss.x, p.z - boss.z)
        const cast = [4, 1, 2, 0].find(slot => {
          const s = spellFor(p, slot)
          return s.level <= p.level && p.mp >= s.cost && !p.cd[slot] && d < s.range
        })
        return {
          x: d > 7 ? (boss.x - p.x) / d : 0, z: d > 7 ? (boss.z - p.z) / d : 0,
          cast, auto: true, action: p.hp < p.maxHp * .6 ? 'potion' : '',
          jump: !!boss.windup && boss.windup < .25,
        }
      }), .05)
      for (const e of events) {
        if (e.type === 'hit' && e.id === boss.id) hits.add(e.source)
        if (e.type === 'hunted') victories++
      }
    }
    assert.equal(boss.hp, 0)
    assert.equal(victories, 1)
    assert.deepEqual(hits, new Set(party.map(p => p.id)))
    assert.ok(party.every(p => p.hp > 0 && p.kills > 0))
  })
}

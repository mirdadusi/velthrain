import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld, leave, validAction, roomSaveView } from '../src/core/sim.js'
import { rollLoot } from '../src/core/rewards.js'
import {
  lootRate, penaltyPoints, groupRoll, lootTables, recordDamage, leadingLevel, spoilChance, spoilSkill, spoilTarget,
} from '../src/core/grouped-loot.js'

test('all shares sum to one million and every right boundary is exclusive', () => {
  for (const table of lootTables) for (const group of Object.values(table)) {
    assert.ok(group.chance > 0 && group.chance <= 1e6)
    let sum = 0
    for (const item of group.items) {
      assert.ok(Number.isInteger(item.share) && item.share > 0)
      sum += item.share
      const sequence = [group.chance - 1, sum - 1]
      assert.deepEqual(groupRoll(group, 1, 1e6, () => sequence.shift()), [item])
      assert.equal(sequence.length, 0)
    }
    assert.equal(sum, 1e6)
  }
  const group = lootTables[0].gear
  let draws = 0
  assert.deepEqual(groupRoll(group, 2.5, 1e6, () => (++draws, group.chance)), [])
  assert.equal(draws, 3)
  const sequence = [group.chance, group.chance, group.chance / 2 - 1, 999999]
  assert.deepEqual(groupRoll(group, 2.5, 1e6, () => sequence.shift()), [group.items.at(-1)])
  assert.equal(sequence.length, 0)
  assert.deepEqual(groupRoll(group, 10, 0, () => assert.fail()), [])
})

test('normal and boss penalties taper at the level boundaries for all attainable gaps', () => {
  for (let l = 1; l <= 100; l++) for (let level = 1; level <= 100; level++) {
    const gap = l - level
    assert.equal(penaltyPoints(l, { level }), Math.max(0, 1e6 - 90000 * Math.max(0, gap - 8)))
    const boss = Math.round(1e6 * Math.min(1, Math.max(0, (14 - gap) / 12)))
    assert.equal(penaltyPoints(l, { level, rank: 3 }), boss)
    assert.equal(penaltyPoints(l, { level, kind: 'warden' }), boss)
  }
})

test('the realm rate and actual Attunement control the throws, never action payloads', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level: 100, training: [0, 0, 5], lootRate: 999 })
  assert.equal(lootRate(w, p), 1.5)
  w.lootRate = 2.5
  assert.equal(lootRate(w, p), 3.75)
  assert.equal(spoilSkill(p), 10)
  assert.equal(validAction('spoil'), true)
  assert.equal(validAction('sweep'), true)
  for (const action of ['spoil:enemy1', 'sweep:2', 'lootRate:99']) assert.equal(validAction(action), false)
  assert.deepEqual(rollLoot(w, p, { level: 80, rank: 1 }), { gold: 0, drops: [] })
  p.kills = 1
  assert.deepEqual(rollLoot(w, p, { level: 1, rank: 0 }), { gold: 0, drops: [] })
})

test('damage follows a character across disconnects, a slot change and a host checkpoint', () => {
  const w = createWorld()
  const e = w.enemies[0]
  const p = join(w, 'same', 'First', { level: 31 })
  const q = join(w, 'other', 'Second', { level: 2 })
  recordDamage(e, p, 4)
  recordDamage(e, q, 6)
  recordDamage(e, p, 4)
  assert.equal(leadingLevel(w, e), 31)
  leave(w, p.id)
  const other = join(w, p.id, 'OtherSlot', { level: 1 })
  recordDamage(e, other, 2)
  assert.equal(leadingLevel(w, e), 31)
  assert.equal(JSON.stringify(e).includes('First'), false)
  const saved = JSON.parse(JSON.stringify(roomSaveView(w)))
  const loaded = loadWorld(saved, { party: true })
  const copy = loaded.enemies.find(a => a.id === e.id)
  assert.equal(leadingLevel(loaded, copy), 31)
  const ally = join(loaded, q.id, q.name, q)
  recordDamage(copy, ally, 3)
  assert.equal(leadingLevel(loaded, copy), 2)
})

test('a Spoil mark needs proximity and ancestry, resumes without a reroll and expires on the clock', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Dara')
  const e = w.enemies[0]
  w.enemies = [e]
  const act = () => step(w, { me: { action: 'spoil' } }, 0.05)
  w.lootSeed = 1
  act()
  assert.equal(w.lootSeed, 1)
  p.dwarf = true
  p.x = e.x + 10
  p.z = e.z
  act()
  assert.equal(w.lootSeed, 1)
  p.x = e.x
  assert.equal(spoilTarget(w, p), e)
  act()
  assert.equal(p.spoil.id, e.id)
  const seed = w.lootSeed
  act()
  assert.equal(w.lootSeed, seed)
  const loaded = loadWorld(JSON.parse(JSON.stringify(saveWorld(w))))
  const q = loaded.players.me
  assert.deepEqual(q.spoil, p.spoil)
  loaded.time = q.spoil.until
  step(loaded, {}, 0.05)
  assert.equal(q.spoil, null)
  step(w, { me: { action: 'appearance:woman' } }, 0.05)
  assert.equal(p.spoil, null)
})

test('fractional throws keep exact point boundaries and reject malformed rates', () => {
  const group = lootTables[3].potion
  assert.equal(groupRoll(group, 2.3, 1e6, () => 299999).length, 3)
  assert.equal(groupRoll(group, 2.3, 1e6, () => 300000).length, 2)
  assert.equal(groupRoll(group, 2.3, 910000, () => 272999).length, 3)
  assert.equal(groupRoll(group, 2.3, 910000, () => 273000).length, 2)
  for (const rate of [NaN, Infinity, -1, 1e9]) {
    assert.deepEqual(groupRoll(group, rate, 1e6, () => assert.fail()), [])
    assert.equal(lootRate({ lootRate: rate }, { training: [0, 0, rate] }), 1)
  }
})

test('a disconnect after leveling retains that level, while account removal preserves unrelated contributions', async () => {
  const { deleteAccount } = await import('../src/server/account-deletion.js')
  const world = createWorld()
  world.publicRealm = true
  const p = join(world, 'high', 'High', { level: 20 })
  const q = join(world, 'low', 'Low', { level: 3 })
  const e = world.enemies[0]
  recordDamage(e, p, 10)
  recordDamage(e, q, 5)
  p.level = 21
  leave(world, p.id)
  assert.equal(leadingLevel(world, e), 21)
  const account = hero => ({ hero, profile: { friends: [], requests: [], blocked: [] } })
  const accounts = new Map([['a', account(p)], ['b', account(q)]])
  const room = { world, accounts, members: new Set() }
  assert.equal(deleteAccount(room, 'a', () => false), false)
  assert.equal(leadingLevel(world, e), 21)
  assert.equal(deleteAccount(room, 'a', () => true), true)
  assert.equal(leadingLevel(room.world, room.world.enemies[0]), 3)
  assert.ok(!JSON.stringify(roomSaveView(room.world)).includes('"High"'))
})

function markedKill(seed, profile = {}) {
  const world = createWorld()
  const p = join(world, 'me', 'Dori', { dwarf: true, kills: 2, potions: 5, ...profile })
  const e = world.enemies[0]
  world.enemies = [e]
  e.hp = 1
  world.lootSeed = seed
  Object.assign(p, { x: e.x, z: e.z + 3 })
  const events = step(world, { me: { action: 'spoil', cast: 0, auto: true } }, .22)
  return { world, p, events }
}

test('standard and Sweep rewards coexist, resume once, stay private and require the marked position', async () => {
  const { realmBroadcast } = await import('../src/server/realm-stream.js')
  const { world, p, events } = markedKill(1)
  assert.deepEqual(world.drops.map(d => d.slot), ['potion'])
  assert.deepEqual(p.spoil.items, [{ slot: 'gold', tier: 8 }])
  const loaded = loadWorld(JSON.parse(JSON.stringify(saveWorld(world))))
  const q = loaded.players.me
  assert.deepEqual(q.spoil, p.spoil)
  loaded.publicRealm = true
  const guest = join(loaded, 'friend', 'Evie', { dwarf: true, kills: 1 })
  const send = realmBroadcast({ world: loaded }, events)
  const other = JSON.parse(send({ id: guest.id, packed: true }))
  assert.ok(!JSON.stringify(other).includes('sweepReady'))
  assert.ok(!JSON.stringify(other).includes('"items"'))
  assert.deepEqual(JSON.parse(send({ id: q.id, packed: true })).hero.spoil, q.spoil)
  const seed = loaded.lootSeed
  Object.assign(guest, { x: q.spoil.x, z: q.spoil.z })
  q.z = q.spoil.z + 4.1
  const sweep = () => step(loaded, { me: { action: 'sweep' }, friend: { action: 'sweep' } }, .05)
  sweep()
  assert.equal(q.gold, p.gold)
  q.z = q.spoil.z + 3.9
  sweep()
  sweep()
  assert.equal(q.spoil, null)
  assert.equal(q.gold, p.gold + 8)
  assert.equal(guest.gold, 25)
  assert.equal(loaded.lootSeed, seed)
})

test('Sweep leaves a full stack on the corpse and discards it at the exact deadline', () => {
  const { world, p } = markedKill(4, { scrolls: [9, 0, 0] })
  const sweep = () => step(world, { me: { action: 'sweep' } }, .05)
  const ready = structuredClone(p.spoil)
  assert.deepEqual(ready.items, [{ slot: 'scroll', tier: 0 }])
  sweep()
  assert.deepEqual(p.spoil, ready)
  p.scrolls[0]--
  world.time = ready.until
  sweep()
  assert.equal(p.scrolls[0], 8)
  assert.equal(p.spoil, null)
})

test('skill failures, empty extraction, death and a lost target end a mark without a second payout', () => {
  const miss = markedKill(1794)
  assert.ok(miss.events.some(e => e.messageId === 'notices.spoilMiss'))
  assert.equal(miss.p.spoil, null)
  const empty = markedKill(3)
  assert.ok(empty.events.some(e => e.messageId === 'notices.spoilEmpty'))
  assert.equal(empty.p.spoil, null)
  const { world, p } = markedKill(1)
  p.hp = 0
  step(world, { me: { action: 'sweep' } }, .05)
  assert.equal(p.spoil, null)
  p.hp = p.maxHp
  p.spoil = { id: 'enemy999', until: world.time + 60, level: p.level }
  world.time = .99
  step(world, {}, .05)
  assert.equal(p.spoil, null)
})

test('all additional throws obey the spare stack cap for a crowded public settlement', () => {
  const world = createWorld()
  world.publicRealm = true
  world.lootRate = 5
  const e = world.enemies[0]
  world.enemies = [e]
  world.lootSeed = 1
  Object.assign(e, { hp: 1, rank: 3 })
  for (let n = 0; n < 65; n++) {
    const p = join(world, 'p' + n, 'Dori' + n, { kills: 2, training: [0, 0, 5], potions: 5 })
    Object.assign(p, { x: e.x, z: e.z + 3 })
  }
  step(world, { p0: { cast: 0, auto: true } }, .22)
  for (const p of Object.values(world.players)) {
    const own = world.drops.filter(d => d.owner === p.id)
    assert.equal(own.filter(d => d.slot === 'potion').length, 5)
    const gear = own.filter(d => d.slot === 'weapon' || d.slot === 'armor')
    assert.equal(gear.length, new Set(gear.map(d => d.slot + d.tier)).size)
    assert.ok(p.gold > 25)
  }
})

test('the starter fallback never replaces normal throws or accesses a penalized group', () => {
  const p = join(createWorld(), 'me', 'Mara')
  const enemy = { rank: 0, level: 1 }
  const staged = (kills, level = 1) => {
    const w = { lootSeed: 7871, drops: [] }
    const result = rollLoot(w, { ...p, kills }, enemy, [], level)
    return { ...result, seed: w.lootSeed }
  }
  const standard = staged(3)
  for (const [kills, slot] of [[1, 'weapon'], [2, 'armor']]) {
    const result = staged(kills)
    assert.deepEqual(result, { ...standard, drops: [...standard.drops, { slot, tier: 1 }] })
    assert.deepEqual(staged(kills, 10), staged(3, 10))
  }
})

test('Spoil skill and enemy level affect landing while an overleveled Dwarf cannot use the leader’s level', () => {
  const beginner = { level: 1 }
  assert.equal(spoilChance(beginner, { level: 1 }), 700000)
  assert.equal(spoilChance(beginner, { level: 2 }), 650000)
  assert.equal(spoilChance(beginner, { level: 100 }), 50000)
  assert.equal(spoilChance({ level: 11 }, { level: 11 }), 730000)
  assert.equal(spoilChance({ level: 100 }, { level: 100 }), 950000)
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { dwarf: true, level: 21, kills: 2 })
  const low = join(w, 'friend', 'Nora', { kills: 2 })
  const e = w.enemies[0]
  e.hp = 1
  w.enemies = [e]
  w.lootSeed = 1
  for (const actor of [p, low]) Object.assign(actor, { x: e.x, z: e.z + 3 })
  const events = step(w, { me: { action: 'spoil' }, friend: { cast: 0, auto: true } }, .25)
  assert.ok(p.gold > 25 && low.gold > 25)
  assert.ok(events.some(e => e.messageId === 'notices.spoilEmpty'))
  assert.equal(p.spoil, null)
})

test('damaged contribution records cannot replace legitimate attacker credit during load', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara')
  const e = w.enemies[0]
  recordDamage(e, p, 1)
  const saved = saveWorld(w)
  const row = saved.world.lootClaims[0][1][0]
  for (const changes of [{ damage: -1 }, { level: 101 }, { id: null }]) {
    const bad = structuredClone(saved)
    bad.world.lootClaims[0][1][0] = { ...row, ...changes }
    assert.equal(loadWorld(bad), null)
  }
  saved.world.lootClaims[0][1].push(row)
  assert.equal(loadWorld(saved), null)
})

test('public horde credit requires a living contributor while invitation parties still share by proximity', async () => {
  const { huntingGrounds } = await import('../src/world/hunting.js')
  for (const publicRealm of [true, false]) {
    const w = createWorld()
    w.publicRealm = publicRealm
    const stone = huntingGrounds.at(-1)
    const hunter = join(w, 'hunter', 'Rill', { level: 96 })
    const dwarf = join(w, 'dwarf', 'Thorn', { level: 96, dwarf: true })
    const watcher = join(w, 'watcher', 'Leaf')
    const fallen = join(w, 'fallen', 'Birch')
    const expired = join(w, 'expired', 'Iris', { level: 96, dwarf: true })
    Object.assign(watcher, { x: stone.x, z: stone.z })
    Object.assign(hunter, { x: stone.x - 8, z: stone.z })
    step(w, {}, .26)
    const e = w.enemies.find(e => e.hunting === 96)
    assert.ok(e && Math.hypot(watcher.x - e.x, watcher.z - e.z) <= 25)
    w.enemies = [e]
    w.lootSeed = 1
    e.hp = 1
    for (const p of [hunter, dwarf, fallen, expired]) Object.assign(p, { x: e.x + 3, z: e.z })
    fallen.hp = 0
    recordDamage(e, fallen, 1)
    expired.spoil = { id: e.id, until: w.time, level: expired.level }
    const events = step(w, { hunter: { cast: 0, auto: true }, dwarf: { action: 'spoil' } }, .22)
    assert.ok(events.some(ev => ev.messageId === 'notices.spoilMarked'))
    assert.equal(hunter.kills, 1)
    assert.equal(dwarf.kills, 1)
    if (!publicRealm) {
      assert.equal(watcher.kills, 1)
      continue
    }
    for (const p of [watcher, fallen, expired]) {
      assert.deepEqual([p.kills, p.xp, p.gold], [0, 0, 25])
      assert.ok(!w.drops.some(d => d.owner === p.id))
    }
  }
})

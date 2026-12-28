import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { advanceTime, createWorld, join, loadWorld, saveWorld, step } from '../src/core/sim.js'
import { duplicate } from '../src/core/barter.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { chooseCharacter } from '../src/server/characters.js'
import { dormantDrops } from '../src/server/drop-pages.js'
import { depart, enterParty, partyStore } from '../src/server/party-store.js'

function potion(owner, expiresAt, id = 'drop1') {
  return { id, owner, x: 0, z: 0, slot: 'potion', tier: 0, name: 'Healing Potion', expiresAt }
}

test('a kill leaves gear, potion and scroll for 120 world seconds across saves, keeping earned gold and XP', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { kills: 2, weapons: [0, 1], armors: [0, 1], potions: 5 })
  w.lootSeed = 7871
  w.enemies.length = 1
  w.enemies[0].hp = 1
  step(w, { me: { cast: 0, auto: true } }, .45)
  assert.deepEqual(w.drops.map(d => d.slot).sort(), ['potion', 'scroll', 'weapon'])
  const deadline = w.drops[0].expiresAt
  assert.ok(deadline >= 120 && deadline <= 120 + w.time)
  assert.ok(w.drops.every(d => d.expiresAt === deadline))
  advanceTime(w, deadline - w.time - .25)
  const restored = loadWorld(saveWorld(w))
  const hero = restored.players.me
  assert.deepEqual(restored.drops, w.drops)
  assert.equal(duplicate(restored, hero, 'weapon', 2), true)
  advanceTime(restored, .25)
  assert.deepEqual(restored.drops, [])
  assert.equal(duplicate(restored, hero, 'weapon', 2), false)
  assert.deepEqual([hero.gold, hero.xp, hero.potions], [p.gold, p.xp, 5])
})

test('expiry precedes automatic and manual collection, and leaves later drops in order', () => {
  for (const publicRealm of [false, true]) for (const manual of [false, true]) {
    const w = createWorld()
    w.publicRealm = publicRealm
    const hero = join(w, 'me', 'Mara', { potions: 1 })
    const x = manual ? 2 : 0
    const soon = { ...potion(hero.id, .025), x }
    const last = { ...potion(hero.id, 4, 'drop2'), x: 9 }
    const fresh = { ...potion(hero.id, 1, 'drop3'), x }
    w.drops.push(soon, last, fresh)
    const events = step(w, { me: manual ? { action: 'pickup' } : {} }, .025)
    assert.equal(hero.potions, 2)
    assert.equal(events.filter(e => e.type === 'loot').length, 1)
    assert.deepEqual(w.drops, [last])
    advanceTime(w, 60)
    assert.equal(w.drops.length, 0)
    assert.equal(hero.potions, 2)
  }
})

test('an untimed solo drop gains one deadline, already expired loot stays gone and invalid deadlines fail validation', () => {
  const w = createWorld()
  join(w, 'me', 'Mara')
  w.drops = [potion('me', undefined), potion('me', 0, 'old')]
  const legacy = JSON.parse(JSON.stringify(saveWorld(w)))
  const loaded = loadWorld(legacy)
  assert.deepEqual(loaded.drops, [potion('me', 120)])
  assert.equal(legacy.world.drops[0].expiresAt, undefined)
  advanceTime(loaded, 100)
  assert.equal(loadWorld(saveWorld(loaded)).drops[0].expiresAt, 120)
  for (const invalid of [-1, null, Infinity, NaN, '120']) {
    legacy.world.drops[0].expiresAt = invalid
    assert.equal(loadWorld(legacy), null)
  }
})

test('a dormant public character cannot revive expired loot or postpone an earlier deadline on entry', () => {
  const world = createWorld()
  world.publicRealm = true
  const p = join(world, 'mage', 'Mara')
  delete world.players[p.id]
  const stored = dormantDrops([potion(p.id, 1), potion(p.id, 3, 'short'), potion(p.id, undefined, 'legacy')])
  const entry = { hero: p, profile: {}, cycle: world.cycle, drops: stored }
  const room = { world, members: new Set(), accounts: new Map([['hash', entry]]) }
  world.drops.push(potion('other', 30, 'long'))
  advanceTime(world, 2)
  const enter = () => chooseCharacter(room, 'hash', { action: 'enter', slot: 0 }, 200, () => true)
  assert.equal(enter().id, p.id)
  assert.deepEqual(world.drops.map(d => d.expiresAt), [30, 3, 122])
  assert.equal(stored[2].expiresAt, undefined)
  advanceTime(world, 1)
  assert.deepEqual(world.drops.map(d => d.id), ['long', 'legacy'])
  depart(room, p.id, 'hash')
  advanceTime(world, 120)
  assert.equal(enter().id, p.id)
  assert.deepEqual(world.drops, [])
})

test('a party return filters expired drops when the owner was away', t => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-ground-loot-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const { id, hash, token } = enterParty(room, { name: 'Cinder' })
  room.world.drops.push(potion(id, 120), potion(id, 240, 'second'))
  depart(room, id, hash)
  store.save(room)
  const restored = store.read(room.code)
  advanceTime(restored.world, 121)
  assert.equal(enterParty(restored, { token }).id, id)
  assert.deepEqual(restored.world.drops, [potion(id, 240, 'second')])
})

test('packed owner receives expiry as one explicit removal, without updating a timer every frame', () => {
  const world = createWorld()
  world.publicRealm = true
  const owner = join(world, 'owner', 'Mara'), friend = join(world, 'friend', 'Cinder')
  const room = { world }
  const peer = { id: owner.id, packed: true }
  world.drops.push(potion(owner.id, 120))
  const send = realmBroadcast(room, [])
  assert.deepEqual(JSON.parse(send(peer)).drops, [potion(owner.id, 120)])
  assert.deepEqual(JSON.parse(send({ id: friend.id, packed: true })).drops, [])
  const read = () => JSON.parse(realmBroadcast(room, [])(peer)).drops
  advanceTime(world, 119)
  assert.equal(read(), undefined)
  advanceTime(world, 1)
  assert.deepEqual(read(), [])
  assert.equal(read(), undefined)
})

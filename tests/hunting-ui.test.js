import { bossPoint } from '../src/world/places.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { interaction, atlas } from '../src/client/expansion.js'
import { huntJournal, passage } from '../src/client/chronicle.js'
import { huntingGrounds } from '../src/world/hunting.js'

test('Each level band recommends a specific lane, reachable from both travel menus', () => {
  const w = createWorld()
  join(w, 'me', 'Test')
  const p = w.players.me
  w.lootRate = 2
  p.training[2] = 2
  for (const [i, ground] of huntingGrounds.entries()) {
    assert.match(atlas(p, w), new RegExp('travel:' + (i + 16) + '".*' + ground.name))
    assert.ok(passage(p).includes(ground.detail))
    for (const [j, bearing] of ['North', 'East', 'South', 'West'].entries()) {
      p.level = ground.minLevel + 5 * j + 4
      const journal = huntJournal(w, p, false)
      assert.ok(journal.includes(ground.name + ' · ' + bearing + ' · Lv. ' + (p.level - 4) + '–' + p.level))
      assert.ok(journal.includes('2.4×'))
    }
  }
})

test('T and the touch prompt offer the same Dwarf skill without interrupting interactions or movement', () => {
  const w = createWorld()
  join(w, 'me', 'Test')
  const p = Object.assign(w.players.me, { x: -182, z: 369 })
  w.enemies = [{ id: 'm', hp: 100, level: 1, x: -182, z: 364 }]
  assert.equal(interaction(p, w), null)
  p.dwarf = true
  assert.deepEqual(interaction(p, w), ['spoil', 'Spoil · Lv. 1 · 70%'])
  p.spoilUntil = w.time + 5
  assert.equal(interaction(p, w), null)
  p.spoil = { id: 'm', until: w.time + 30, x: -182, z: 364 }
  assert.equal(interaction(p, w), null)
  p.z--
  assert.deepEqual(interaction(p, w), ['sweep', 'Sweep · 30 s'])
  w.time += 30
  assert.equal(interaction(p, w), null)
})

test('A ready Sweep at a fallen lord takes priority until only full stacks remain', () => {
  for (const i of [0, 1]) {
    const w = createWorld()
    const p = join(w, 'me', 'Test', { dwarf: true, potions: 5 })
    const spot = bossPoint(i)
    w.dungeons[i] = true
    Object.assign(p, spot)
    const mark = p.spoil = { ...spot, id: 'm', until: w.time + 30, items: [{ slot: 'gold', tier: 12 }, { slot: 'potion', tier: 0 }] }
    assert.equal(interaction(p, w)[0], 'sweep')
    mark.items.shift()
    assert.equal(interaction(p, w)[0], 'exit')
    p.potions--
    assert.equal(interaction(p, w)[0], 'sweep')
    p.spoil = null
    assert.equal(interaction(p, w)[0], 'exit')
  }
})

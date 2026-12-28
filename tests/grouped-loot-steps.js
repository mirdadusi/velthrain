import assert from 'node:assert/strict'
import { groupRoll, lootTables } from '../src/core/grouped-loot.js'
import { createWorld, join, step } from '../src/core/sim.js'

export const groupedLootSteps = {
  'a group with a forty percent chance at two and a half times the rate'(c) {
    c.group = lootTables[1].potion
    assert.equal(c.group.chance, 400000)
    c.rate = 2.5
  },
  'all three throws reach the last winning point for a full throw'(c) {
    c.results = groupRoll(c.group, c.rate, 1e6, () => 399999)
  },
  'only the two full throws produce items'({ results }) {
    assert.deepEqual(results.map(r => r.slot), ['potion', 'potion'])
  },
  'a Dwarf who marked a foe before a much stronger ally dealt most damage'(c) {
    const w = c.world = createWorld()
    const dwarf = c.dwarf = join(w, 'me', 'Dori', { dwarf: true, kills: 2 })
    const ally = c.ally = join(w, 'high', 'Dara', { level: 21, kills: 2 })
    const e = w.enemies[0]
    Object.assign(e, { hp: 75, maxHp: 75 })
    w.enemies = [e]
    w.lootSeed = 1
    for (const p of [dwarf, ally]) Object.assign(p, { x: e.x, z: e.z + 2 })
    step(w, { me: { action: 'spoil' }, high: { cast: 0, auto: true } }, .15)
    assert.equal(dwarf.spoil.id, e.id)
    assert.ok(e.hp > 0 && e.hp < 37)
  },
  'the Dwarf finishes the foe and sweeps twice'({ world, dwarf }) {
    step(world, { me: { cast: 0, auto: true } }, .15)
    assert.equal(dwarf.spoil.items[0].slot, 'potion')
    step(world, { me: { action: 'sweep' } }, .05)
    step(world, { me: { action: 'sweep' } }, .05)
  },
  'the party receives no standard loot and the Dwarf collects one extraction'({ world, ally, dwarf }) {
    assert.deepEqual([ally.gold, dwarf.gold, world.drops.length], [25, 25, 0])
    assert.deepEqual([ally.potions, dwarf.potions, dwarf.spoil], [3, 4, null])
    assert.ok(ally.xp && dwarf.xp)
  },
}

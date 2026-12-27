import test from 'node:test'
import assert from 'node:assert/strict'
import { lootLabel } from '../src/client/loot-label.js'

test('ground label counts down the last 15 seconds on world time, including a full belt', () => {
  const drop = { name: 'Iron Staff', expiresAt: 123.5 }
  assert.equal(lootLabel(drop, 108.49), 'Iron Staff')
  assert.equal(lootLabel(drop, 108.5), 'Iron Staff · 15 s')
  assert.equal(lootLabel(drop, 123.49, 'Potion belt full'), 'Potion belt full · 1 s')
  assert.equal(lootLabel({ name: 'Old staff' }, 555), 'Old staff')
})

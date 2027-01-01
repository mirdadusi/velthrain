import assert from 'node:assert/strict'
import test from 'node:test'
import { watchBattle } from './battle-steps.js'
import { FORGE, AXIS } from '../src/expeditions/othrys/othrys-plan.js'

test('Battle changes reconstruct each siege without mutating earlier frames or leaking between paired rooms', () => {
  const c = {}
  watchBattle(c)
  const { world, older, modern, owner, publish } = c
  function equal() {
    publish()
    assert.deepEqual(modern.view, older.view)
    assert.ok(!('warDelta' in modern.view || 'encounterDelta' in modern.view))
  }
  const first = modern.view
  owner.x = FORGE
  world.war.prep = 0
  world.war.paused = 'blue'
  world.othrys.axis.first = 'private'
  equal()
  assert.equal(first.war.prep, 10)
  assert.equal(modern.view.othrys.axis.first, '')
  world.othrys.forge.remaining = 1.25
  world.war.roster[0] = 'new'
  equal()
  assert.equal(modern.patch.world.othrys, undefined)
  assert.equal(modern.patch.world.encounterDelta[1], 'forge')
  assert.equal(modern.patch.world.warDelta.roster[0], 'new')
  assert.notEqual(first.war.roster[0], 'new')
  world.war.paused = null
  world.war.roster.push('next')
  owner.x = AXIS
  equal()
  assert.equal(modern.patch.world.othrys.axis.first, 'private')
  assert.equal(modern.view.othrys.forge.remaining, 0)
  delete world.war.paused
  equal()
  assert.ok(modern.patch.world.war)
  world.war.id++
  equal()
  assert.ok(modern.patch.world.war)
  world.war = null
  equal()
  assert.equal(modern.view.war, null)
  owner.x = c.other.x
  equal()
  assert.equal(modern.view.othrys, null)
})

test('Shots keep their exact identity on birth, update, reflection and removal and mages keep all clocks', () => {
  const c = {}
  watchBattle(c)
  const { world, older, modern, other, publish } = c
  for (const id of ['bolt1', 'bolt010', 'bolt9007199254740993', 'fx14', 'a']) {
    const b = { id, kind: 'arc', owner: other.id, x: other.x, z: other.z, life: 3, vx: 4, vz: 0 }
    world.bolts.push(b)
    publish()
    assert.deepEqual(modern.view, older.view)
    if (id === 'bolt1') assert.equal(modern.patch.bolts[0][0], 1)
    for (let i=0;i<32;i++) {
      b.x -= .12501
      b.z += .03654
      b.life -= .01
      if (i===16) b.owner=c.owner.id
      other.x += .01
      other.yaw = -1.23456
      other.combat = i%2
      other.safe = i%3
      other.gust = i%5 === 1 ? .4 : 0
      other.hurt = i%7 === 0 ? .12 : 0
      other.rescue = i%4 === 2 ? .03 : 0
      other.respawn = i%9 === 2 ? .21 : 0
      other.frozen = i%8 === 1 ? 2 : 0
      // Compare two complete arrivals on the same tick. The continuous
      // reader would otherwise have rounded movement while a reset gets
      // the original full precision public arrival.
      if (i === 9) {
        publish(true)
        older.rows = null
      }
      publish()
      assert.deepEqual(modern.view, older.view)
    }
    world.bolts.length=0
    publish()
    assert.deepEqual(modern.view, older.view)
    assert.equal(modern.view.bolts.length, 0)
  }
})

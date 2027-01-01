import test from 'node:test'
import assert from 'node:assert/strict'
import { join, step } from '../src/core/sim.js'
import { watchRoad } from './motion-steps.js'
import { positionDelta } from '../src/net/packed.js'

const wire = obj => JSON.parse(JSON.stringify(obj))

for (const packed of [false, true]) {
  test('Same public road through two turns, pursuit and return with packed=' + packed, () => {
    const c = {}
    watchRoad(c, packed)
    const { original, short, hero, room: { world } } = c
    const peers = [original, short]
    const other = Object.assign(join(world, 'near', 'Mara'), { x: hero.x, z: hero.z })
    const witness = { id: other.id, packed: !packed, moving: true }
    const start = { x: hero.x, z: hero.z }
    const first = short.view, before = wire(first)
    let compact = 0, combat = 0, departures = 0
    for (let frame = 0; frame < 360; frame++) {
      if (frame === 223) {
        const e = world.enemies.find(e => e.scout)
        Object.assign(hero, { x: e.x + 1, z: e.z + 1, safe: 0 })
      }
      if (frame === 249) Object.assign(hero, start)
      if (frame === 280) hero.x += 250
      if (frame === 288) Object.assign(hero, start)
      const events = step(world, {}, .05)
      events.push(...step(world, {}, .05))
      peers.reverse()
      c.send([...peers, witness], events)
      assert.deepEqual(short.view, original.view)
      assert.deepEqual(short.packet.events, original.packet.events)
      assert.deepEqual(short.view.players.me, wire(hero))
      assert.equal(witness.view.players.me?.gold, undefined)
      const patch = short.packet.patch
      for (const row of patch.enemies) {
        if (row.length === 3) compact++
        if (row.length === 11 && row.at(-1)) combat++
      }
      if (frame === 280) departures = patch.gone.filter(id => id.startsWith('enemy')).length
      if (frame === 288) assert.equal(patch.enemies.filter(e => e.scout).length, 2)
    }
    assert.ok(compact > 300)
    assert.ok(combat > 0)
    assert.equal(departures, 2)
    assert.deepEqual(first, before)
  })
}

test('Private deltas keep changes to controls, nested data, zeroes and layout resets exact', () => {
  const c = {}
  watchRoad(c)
  const { short, hero } = c
  function update() {
    c.send()
    assert.deepEqual(short.view.players.me, wire(hero))
    return short.packet.hero
  }
  assert.deepEqual(update(), {})
  hero.cd[2] = .25
  hero.x += 1 / 3
  hero.forged.weapon[2]++
  hero.signatureCd = 3
  hero.echo = { x: 3, z: 7 }
  const first = update()
  assert.equal(first.id, undefined)
  assert.equal(first.x, hero.x)
  assert.equal(first.cd[2], .25)
  hero.echo.x = 2
  hero.cd[2] = 0
  hero.signatureCd = 0
  assert.deepEqual(update(), { echo: { x: 2, z: 7 }, cd: hero.cd, signatureCd: 0 })
  assert.equal(first.cd[2], .25)
  assert.equal(first.echo.x, 3)
  hero.echo = null
  assert.deepEqual(update(), { echo: null })
  hero.leap = 1
  assert.equal(update().id, hero.id)
  delete hero.leap
  assert.equal(update().id, hero.id)
  assert.deepEqual(update(), {})
  short.rows = null
  assert.equal(update().id, hero.id)
  assert.ok(short.packet.patch.reset)
})

test('Position shifts work from unrounded arrivals and never substitute for a warning or a new identity', () => {
  const c = {}
  watchRoad(c)
  const { original, short } = c
  const e = c.room.world.enemies.find(e => e.scout)
  Object.assign(e, { yaw: -.00023, hp: 17.87654, tx: -.5003, tz: 2.1247, hurt: .1552,
    frozen: .6766, windup: .5412, aggro: true })
  original.rows = short.rows = null
  c.send()
  for (const [i, key] of ['x','z','yaw','hp','hurt','frozen','windup','tx','tz','aggro'].entries()) {
    e.x += .0077
    if (key === 'aggro') e.aggro = false
    else e[key] -= .0153
    c.send()
    assert.deepEqual(short.view, original.view, key)
    assert.equal(short.packet.patch.enemies[0].length, i < 2 ? 3 : 11)
  }
  e.name = 'Other'
  e.x += .5
  c.send()
  assert.equal(short.packet.patch.enemies[0].name, e.name)
  for (const id of ['enemy03', 'ally9', 7, 'enemy99999999999999999'])
    assert.equal(positionDelta([id,2,3], [id,1,2]), undefined)
})

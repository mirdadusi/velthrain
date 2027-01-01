// Supply a trusted local 0.43.0 source directory. Use its actual save
// writer, with synthetic worlds and rosters only. No disk or socket writes.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as game from '../src/core/sim.js'
import { regionalSite, regionalCurrent } from '../src/core/regional-hunts.js'
import { marches } from '../src/world/marches.js'
import { contributed } from '../src/core/grouped-loot.js'
import { marchGoal } from '../src/client/marches.js'
import { regionalJournal } from '../src/client/regional-guide.js'

assert.ok(process.argv[2], 'Expected path to a local 0.43.0 checkout')
const source = path => import(pathToFileURL(resolve(process.argv[2], 'src', path)))
const old = await source('core/sim.js')
const calendar = await source('core/regional-hunts.js')
const atlas = await source('world/marches.js')
const clone = o => JSON.parse(JSON.stringify(o))
const boss = w => w.enemies.find(e => e.regional != null)
const flanks = w => w.enemies.filter(e => e.boundGuard)
const health = e => [e.id, e.home, e.hp, e.huntOwner]
const receipts = w => Object.values(w.players).map(p => [p.id, p.kills, p.xp, p.gold, ...p.scrolls])
const nova = { cast: 2, auto: true }
function finish(sim, w) {
  const owner = boss(w)
  owner.hp = 1
  if (w.publicRealm) {
    sim.step(w, { two: nova, three: nova })
    assert.equal(owner.hp, 1)
  }
  sim.step(w, { me: nova })
  assert.equal(boss(w), undefined)
  assert.equal(flanks(w).length, 0)
  assert.ok(w.bolts.every(b => b.huntOwner !== owner.id && b.owner !== owner.id))
}

for (const mode of ['solo', 'invitation', 'public']) {
  const party = mode !== 'solo'
  function upgrade(w, source = old, destination = game) {
    const snapshot = clone(party ? source.roomSaveView(w) : source.saveWorld(w))
    const loaded = destination.loadWorld(snapshot, { party })
    assert.ok(loaded)
    if (party) for (const [id, p] of Object.entries(w.players)) assert.ok(destination.resumeHero(loaded, id, clone(p)))
    return loaded
  }
  for (let slot = 0; slot < 9; slot++) {
    const w = Object.assign(old.createWorld(), { publicRealm: mode === 'public', lootSeed: 4321 })
    old.advanceTime(w, 157.49 + 240 * slot)
    const h = calendar.regionalSchedule(w).find(h => h.slot === slot)
    const room = marches[h.index], fork = calendar.regionalSite(atlas.marches[h.index])
    const site = regionalSite(room)
    assert.notEqual(fork.x, site.x)
    for (const id of party ? ['me', 'two', 'three'] : ['me']) {
      const p = old.join(w, id, id, { level: h.level })
      Object.assign(p, { x: fork.x, z: fork.z + 10, safe: 0 })
    }
    old.step(w, {}, .01)
    const owner = boss(w)
    owner.hp = Math.ceil(0.55 * owner.maxHp) + 1
    for (const p of Object.values(w.players)) p.z = fork.z + 1.5
    old.step(w, { me: { cast: 0, ax: fork.x, az: fork.z } }, .05)
    assert.equal(flanks(w).length, 2)
    if (flanks(w)[0].kind === 'archer') {
      Object.assign(flanks(w)[0], { windup: .001, radius: 0, tx: fork.x, tz: fork.z + 1.5 })
      old.step(w)
      assert.ok(w.bolts.some(b => b.huntOwner === owner.id))
    }
    const copy = upgrade(w), mage = copy.players.me
    assert.deepEqual(health(boss(copy)), health(owner))
    assert.deepEqual(flanks(copy).map(health), flanks(w).map(health))
    assert.deepEqual(copy.bolts, clone(w.bolts.filter(b => b.hostile || !party)))
    assert.ok(contributed(mage, boss(copy)))
    assert.equal(marchGoal(mage, 'regional', copy).x, fork.x)
    assert.ok(regionalJournal(copy, mage).includes('Last southern fork'))
    const expired = upgrade(copy, game)
    game.advanceTime(expired, 157.5 + 240 * (slot + 1) - expired.time)
    assert.ok(!boss(expired) && !flanks(expired).length && !expired.regionalFork)
    assert.equal(expired.lootSeed, w.lootSeed)
    assert.equal(marchGoal(mage, 'regional', expired).x, site.x)
    assert.ok(expired.bolts.every(b => b.huntOwner !== owner.id && b.owner !== owner.id))
    // Both branches restart before the final ward, clearing live touches.
    const control = upgrade(w, old, old)
    finish(game, copy)
    finish(old, control)
    assert.deepEqual(receipts(copy), receipts(control))
    for (const claimed of [upgrade(copy, game), upgrade(control)]) {
      assert.ok(regionalCurrent(claimed).slain && !claimed.regionalFork)
      const seed = claimed.lootSeed
      for (const target of [fork, site]) {
        Object.assign(claimed.players.me, { x: target.x, z: target.z + 10 })
        game.step(claimed, {}, .25)
        assert.ok(!boss(claimed))
        assert.equal(claimed.lootSeed, seed)
        assert.deepEqual(receipts(claimed), receipts(control))
      }
    }
  }
  console.log(mode, '9 original homes, reloaded attempts, expiries and paired claim checks passed')
}

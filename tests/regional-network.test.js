import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { advanceTime } from '../src/core/sim.js'
import { regionalCurrent, regionalSite } from '../src/core/regional-hunts.js'
import { marches } from '../src/world/marches.js'
import { enter } from './realm-client.js'

const boss = w => w.enemies.find(e => e.regional != null)
const receipt = p => [p.id, p.kills, p.xp, p.gold, ...p.scrolls]

test('Three attackers, a distant witness and the same regional reward after restarting twice',
  { timeout: 40000 }, async t => {
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-regional-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    const names = ['Storm', 'Mara', 'Ari', 'Lark']
    let close
    t.after(() => {
      close?.()
      rmSync(dataDir, { recursive: true, force: true })
    })
    async function boot(action) {
      const http = createServer()
      const stop = attachRooms(http, { dataDir })
      close = () => {
        stop()
        http.close()
        close = null
      }
      http.listen(0, '127.0.0.1')
      await once(http, 'listening')
      const clients = []
      for (const [i, name] of names.entries()) clients.push(await enter(http, name, password, action, i % 2))
      return clients
    }
    const original = await boot('register')
    close()
    // Stage location and clock only on a stopped disposable host.
    const room = store.realm()
    advanceTime(room.world, 400)
    const site = regionalSite(marches[6])
    for (const { hero } of room.accounts.values()) {
      const i = names.indexOf(hero.name)
      Object.assign(hero, { level: 67, x: site.x, z: site.z - (i === 3 ? 300 : 9), hp: 950 })
    }
    store.save(room)
    const team = await boot('login')
    await Promise.all(team.slice(0, 3).map(c => c.until(w => boss(w))))
    assert.ok(!boss(team[3].world()))
    const owner = boss(team[0].world()).id
    const untouched = receipt(team[3].hero())
    for (const c of team.slice(0, 3)) {
      c.send({ cast: 0, auto: true })
      await c.until(() => c.log.some(e => e.type === 'hit' && e.id === owner && e.source === c.id))
    }
    const wounded = boss(team[0].world()).hp
    close()
    const saved = store.realm()
    const enemy = boss(saved.world)
    assert.equal(enemy.id, owner)
    assert.ok(enemy.hp <= wounded && wounded < enemy.maxHp)
    // Shorten the rematch to the last ward. Old contributions persist.
    // Before shutdown all three touched it, on return they must strike again.
    enemy.hp = 1
    store.save(saved)
    const [a, b, late, witness] = await boot('login')
    for (const c of [a, b]) {
      await c.until((w, p) => boss(w)?.id === owner && !p.cd[0])
      c.send({ cast: 0, auto: true })
      await c.until(() => c.log.some(e => e.messageId === 'notices.raidWard'))
      assert.equal(boss(c.world()).hp, 1)
    }
    late.send({ cast: 0, auto: true })
    const peers = [a, b, late, witness]
    await Promise.all(peers.map(c => c.until(w => regionalCurrent(w).slain)))
    for (const c of [a, b, late]) {
      assert.equal(c.hero().kills, 1)
      assert.equal(c.log.filter(e => e.type === 'death' && e.id === owner).length, 1)
    }
    assert.deepEqual(receipt(witness.hero()), untouched)
    assert.ok(witness.log.every(e => e.id !== owner))
    const after = peers.map(c => receipt(c.hero()))
    close()
    const again = await boot('login')
    for (const [i, c] of again.entries()) {
      await c.until(w => regionalCurrent(w).slain)
      assert.ok(!boss(c.world()))
      assert.equal(c.id, original[i].id)
      assert.deepEqual(receipt(c.hero()), after[i])
      assert.ok(c.log.every(e => e.type !== 'death' && e.type !== 'xp'))
    }
  })

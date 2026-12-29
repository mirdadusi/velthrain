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
import { arenaAt } from '../src/world/arena.js'
import { marches } from '../src/world/marches.js'
import { enter } from './realm-client.js'

test('Four public clients walk into two courts, fight independently and recover at their meeting points',
  { timeout: 50000 }, async t => {
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-courts-'))
    const password = randomUUID()
    const names = ['Rowan', 'Cyra', 'Violet', 'Asher']
    const lands = [marches[0], marches.at(-1)]
    let halt
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })
    async function boot(action) {
      const server = createServer()
      const stop = attachRooms(server, { dataDir })
      halt = () => {
        stop()
        server.close()
        halt = null
      }
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      const clients = []
      for (const [i, name] of names.entries()) clients.push(await enter(server, name, password, action, i % 2))
      return clients
    }
    const original = await boot('register')
    halt()
    // Skip the campaign approach only. Walk from each western gate over the network.
    const store = partyStore(dataDir)
    const room = store.realm()
    for (const { hero } of room.accounts.values()) {
      const i = names.indexOf(hero.name)
      assert.ok(i >= 0)
      const land = lands[i >> 1]
      Object.assign(hero, { x: land.cx - 680 + (i % 2 ? 2 : -2), z: land.cz })
    }
    store.save(room)
    const clients = await boot('login')
    const ids = original.map(c => c.id)
    assert.deepEqual(clients.map(c => c.id), ids)
    const meeting = await Promise.all(clients.map(async (c, i) => {
      const land = lands[i >> 1]
      assert.equal(c.hero().z, land.cz)
      assert.ok(!arenaAt(c.hero()))
      for (const distance of [30, 60]) {
        await c.until((w, p) => {
          if (p.z >= land.cz + distance) return true
          c.send({ z: 1 })
        })
      }
      c.send({ z: 0 })
      const arrived = c.world().time
      await c.until(w => w.time > arrived + 0.4)
      assert.equal(arenaAt(c.hero())?.name, i < 2 ? 'Lantern Court' : 'Chalk Court')
      assert.ok(c.world().players[ids[i ^ 1]])
      assert.ok(!c.world().players[ids[i ^ 2]])
      return { x: c.hero().x, z: c.hero().z }
    }))
    await Promise.all([0, 2].map(async i => {
      const a = clients[i], b = clients[i + 1]
      a.act('duel:ask:' + b.id)
      await b.until((w, p) => p.duel?.phase === 'received')
      b.act('duel:accept:' + b.hero().duel.id)
      await Promise.all([a, b].map(c => c.until((w, p) => p.duel?.phase === 'fight')))
      assert.equal(a.hero().duel.mode, 'ring')
      assert.equal(a.hero().duel.peer, b.id)
    }))
    assert.notEqual(clients[0].hero().duel.id, clients[2].hero().duel.id)
    clients[0].act('duel:yield:' + clients[0].hero().duel.id)
    await Promise.all(clients.slice(0, 2).map(c => c.until((w, p) => !p.duel)))
    const [caster, target] = clients.slice(2)
    const starts = caster.hero().duel.starts
    await caster.until(w => w.time > starts)
    caster.send({ cast: 0, auto: true })
    await target.until((w, p) => p.hp < p.maxHp)
    assert.equal(target.hero().duel.phase, 'fight')
    halt()
    // Shutdown while the second pair is still fighting. Recover the pre-duel state.
    const restored = await boot('login')
    for (const [i, c] of restored.entries()) {
      const p = c.hero()
      assert.equal(c.id, ids[i])
      assert.ok(!p.duel && !p.markUntil)
      assert.equal(p.hp, p.maxHp)
      assert.ok(Math.hypot(p.x - meeting[i].x, p.z - meeting[i].z) < 0.1)
    }
  })

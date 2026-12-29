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
import { districts, gateNear, wardExit } from '../src/world/boroughs.js'
import { enter } from './realm-client.js'

test('Public mages cross Rookhaven, resume on opposite sides of its crypt gate and see only local packs',
  { timeout: 35000 }, async t => {
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-district-'))
    const password = randomUUID()
    const [ward, crypt] = districts
    let halt
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })
    async function boot(skipRoad = false) {
      const action = halt ? 'login' : 'register'
      halt?.()
      // Skip the 130 m walk only. Every actual gate crossing is a server input.
      if (skipRoad) {
        const store = partyStore(dataDir)
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          assert.ok(wardExit(hero, ward))
          hero.z = crypt.z
        }
        store.save(room)
      }
      const server = createServer()
      const stop = attachRooms(server, { dataDir })
      halt = () => {
        stop()
        server.close()
      }
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      return Promise.all(['Finch', 'Willow'].map((name, i) => enter(server, name, password, action, 1 - i)))
    }
    let [a, b] = await boot()
    const ids = [a.id, b.id]
    await Promise.all([a, b].map(async c => {
      c.act('travel:1')
      await c.until((_, p) => Math.abs(p.x - ward.x) < 2)
      await c.until((_, p) => {
        if (gateNear(p, ward)) return true
        c.send({ z: 1 })
      })
      c.send({ z: 0 })
      c.act('cross:0')
      await c.until((_, p) => wardExit(p, ward))
    }))
    await b.until(w => w.players[a.id])
    a.act('exit')
    await a.until((w, p) => gateNear(p, ward) && !w.players[b.id])
    await b.until(w => !w.players[a.id])
    a.act('cross:0')
    await b.until(w => w.players[a.id] && wardExit(w.players[a.id], ward))

    ;[a, b] = await boot(true)
    a.act('cross:1')
    await a.until((w, p) => p.x === crypt.cx && !w.players[b.id])
    ;[a, b] = await boot()
    assert.deepEqual([a.id, b.id], ids)
    assert.deepEqual([a.hero().x, a.hero().z], [crypt.cx, crypt.entryZ])
    assert.ok(gateNear(b.hero(), crypt))
    assert.ok(!a.world().players[b.id] && !b.world().players[a.id])
    a.act('exit')
    await b.until(w => w.players[a.id] && gateNear(w.players[a.id], crypt))
    a.act('cross:1')
    await a.until((_, p) => p.x === crypt.cx)
    // Keep each wait below the shared client timeout, even on a busy runner.
    await a.until((w, p) => {
      if (p.z < 92) return true
      a.send({ z: -1 })
    })
    const scene = await a.until(w => {
      if (w.enemies.some(e => e.aggro)) return true
      a.send({ z: -1 })
    })
    a.send({ z: 0 })
    assert.deepEqual(scene.enemies.map(e => e.level).sort(), [1, 2, 3, 4, 5])
    assert.deepEqual(scene.enemies.filter(e => e.peaceful && !e.aggro).map(e => e.level).sort(), [2, 3])
    const town = await b.until(w => w.time >= scene.time)
    assert.ok(!town.players[a.id] && !town.enemies.length)
  })

test('Opposite Othrys arch arrivals remain separate through a public restart and both return to the correct ward',
  { timeout: 20000 }, async t => {
    const { marchGates } = await import('../src/world/march-gates.js')
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-march-'))
    const password = randomUUID()
    const sides = marchGates.slice(-2)
    const names = ['Fallow', 'Ember']
    let stop
    t.after(() => {
      stop?.()
      rmSync(dataDir, { recursive:true, force:true })
    })
    async function boot(action) {
      const http = createServer()
      const close = attachRooms(http,{ dataDir })
      stop = () => { close(); http.close() }
      http.listen(0, '127.0.0.1')
      await once(http,'listening')
      return Promise.all(names.map((name, i) => enter(http,name,password,action,i)))
    }
    const original = await boot('register')
    stop()
    // Seed only the two starting points. Test both crossing directions,
    // the initial login view and its following updates over real sockets.
    const store = partyStore(dataDir)
    const world = store.realm()
    for (const { hero } of world.accounts.values()) {
      const [gate] = sides[names.indexOf(hero.name)]
      Object.assign(hero, { x:gate.x, z:gate.z })
    }
    store.save(world)
    const visitors = await boot('login')
    await Promise.all(visitors.map(async (client, i) => {
      const [gate, exit] = sides[i]
      client.act(gate.action)
      await client.until((_,p) => p.x === exit.x && p.z === exit.z)
    }))
    stop()
    const restored = await boot('login')
    await Promise.all(restored.map(async (client, i) => {
      const [,exit] = sides[i]
      assert.equal(client.id, original[i].id)
      assert.equal(client.hero().x, exit.x)
      assert.equal(client.hero().z, exit.z)
      const now = client.world().time
      const next = await client.until(w => w.time > now)
      assert.equal(next.players[restored[1-i].id], undefined)
    }))
    await Promise.all(restored.map(async (client, i) => {
      const [gate,exit] = sides[i]
      client.act(exit.action)
      await client.until((_,p) => p.x === gate.x && p.z === gate.z)
    }))
  })

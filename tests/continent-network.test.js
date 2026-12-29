import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { marchAt, marches } from '../src/world/marches.js'
import { enter } from './realm-client.js'

const [vale, eirn, , norrveil] = marches
const point = p => ({ x: p.x, z: p.z })
const land = p => marchAt(p.x, p.z)

// Seed the approach only. Every border crossing must reach both an ordinary
// and a compact stream through the public host's normal input processing.
async function publicPair(t, starts) {
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-continent-'))
  const password = randomUUID()
  const names = ['Peregrine', 'Kestrel']
  let stop
  t.after(() => {
    stop?.()
    rmSync(dataDir, { recursive: true, force: true })
  })
  async function boot(action) {
    const http = createServer()
    const close = attachRooms(http, { dataDir })
    stop = () => {
      close()
      http.close()
      stop = null
    }
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
    return Promise.all(names.map((name, i) => enter(http, name, password, action, i)))
  }
  const original = await boot('register')
  stop()
  const store = partyStore(dataDir)
  const room = store.realm()
  for (const { hero } of room.accounts.values()) Object.assign(hero, starts[names.indexOf(hero.name)])
  store.save(room)
  return async () => {
    stop?.()
    const clients = await boot('login')
    assert.deepEqual(clients.map(c => c.id), original.map(c => c.id))
    return clients
  }
}

async function seeEachOther(a, b) {
  const now = Math.max(a.world().time, b.world().time)
  await Promise.all([[a, b], [b, a]].map(async ([viewer, other]) => {
    const frame = await viewer.until(w => w.time > now)
    const visible = frame.players[other.id]
    assert.ok(visible, 'Nearby travellers must remain visible to one another')
    // Remote movement deltas are quantised to millimetres. Own saves keep
    // full precision and are checked exactly on reconnection below.
    const hero = other.hero()
    assert.ok(Math.hypot(visible.x - hero.x, visible.z - hero.z) < 0.001)
  }))
}

test('Public mages see each other across Hoarfrost Pass and walk from the Vale into Norrveil before reconnecting',
  { timeout: 20000 }, async t => {
    const border = vale.cz - vale.halfDepth
    const reconnect = await publicPair(t, [
      { x: vale.cx, z: border + 3 },
      { x: vale.cx + 2, z: border - 5 },
    ])
    const [walker, observer] = await reconnect()
    assert.equal(land(walker.hero()), vale)
    assert.equal(land(observer.hero()), norrveil)
    await seeEachOther(walker, observer)
    await walker.until((w, p) => {
      assert.ok(w.players[observer.id], 'The observer disappeared during the walk')
      if (p.z < border - 2) return true
      walker.send({ z: -1 })
    })
    walker.send({ z: 0 })
    await observer.until(w => {
      assert.ok(w.players[walker.id], 'The walker disappeared during the crossing')
      return w.players[walker.id].z < border - 2
    })
    const settled = walker.world().time + 0.3
    await walker.until(w => w.time >= settled)
    assert.equal(land(walker.hero()), norrveil)
    await seeEachOther(walker, observer)
    const positions = [walker, observer].map(c => point(c.hero()))
    const restored = await reconnect()
    assert.deepEqual(restored.map(c => point(c.hero())), positions)
    await seeEachOther(...restored)
  })

test('Lantern Sound removes a passenger from the Vale, restores the Eirn landing and returns by the reverse voyage',
  { timeout: 20000 }, async t => {
    const west = { x: vale.cx - vale.halfWidth + 2, z: vale.cz }
    const east = { x: eirn.cx + eirn.halfWidth - 2, z: eirn.cz }
    // Both players signed out next to the original 0.40 departure pier.
    const reconnect = await publicPair(t, [{ x: 47202, z: 0 }, { x: 47204.5, z: 0 }])
    let [passenger, witness] = await reconnect()
    assert.deepEqual(point(passenger.hero()), west)
    assert.equal(witness.hero().x, west.x + 2.5)
    await seeEachOther(passenger, witness)
    passenger.act('ferry:0:1')
    await passenger.until((_, p) => land(p) === eirn)
    assert.deepEqual(point(passenger.hero()), east)
    await witness.until(w => !w.players[passenger.id])
    assert.equal(passenger.world().players[witness.id], undefined)
    ;[passenger, witness] = await reconnect()
    assert.deepEqual(point(passenger.hero()), east)
    assert.equal(land(witness.hero()), vale)
    for (const [a, b] of [[passenger, witness], [witness, passenger]]) {
      const now = a.world().time
      const frame = await a.until(w => w.time > now)
      assert.equal(frame.players[b.id], undefined)
    }
    passenger.act('ferry:1:0')
    await passenger.until((_, p) => land(p) === vale)
    assert.deepEqual(point(passenger.hero()), west)
    await seeEachOther(passenger, witness)
  })

test('A 0.40 Othrys save carries full hero coordinates and compact spell effects past 97 km',
  { timeout: 20000 }, async t => {
    const othrys = marches[9]
    const reconnect = await publicPair(t, [
      { x: 54280.125, z: 1080.25 }, { x: 54282.375, z: 1080.25 },
    ])
    const [caster, observer] = await reconnect()
    const origin = point(caster.hero())
    assert.ok(origin.x > 97000)
    assert.deepEqual(origin, { x: othrys.cx + 680.125, z: othrys.cz + 0.25 })
    await seeEachOther(caster, observer)
    caster.send({ cast: 0, ax: origin.x - 12, az: origin.z })
    const spell = await observer.until(w => w.bolts.some(b => b.owner === caster.id))
    const bolt = spell.bolts.find(b => b.owner === caster.id)
    assert.ok(bolt.x < origin.x && bolt.x > origin.x - 24)
    assert.equal(bolt.z, origin.z)
    const flash = observer.log.find(e => e.id === caster.id && e.type === 'cast')
    assert.ok(flash)
    assert.deepEqual(point(flash), origin)
  })

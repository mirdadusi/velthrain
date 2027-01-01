import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { readState } from '../src/net/stream.js'
import { enter } from './realm-client.js'

test('Two real accounts on the same road independently negotiate movement updates', { timeout: 30000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-motion-'))
  const store = partyStore(dataDir)
  const password = randomUUID()
  const names = ['Storm', 'Mara']
  let http, stop
  async function boot() {
    http = createServer()
    stop = attachRooms(http, { dataDir })
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
  }
  t.after(() => {
    stop?.()
    http?.close()
    rmSync(dataDir, { recursive: true, force: true })
  })
  await boot()
  for (const name of names) await enter(http, name, password, 'register', 1)
  stop()
  stop = null
  http.close()
  // Move the two accounts only in a stopped, disposable world.
  const room = store.realm()
  for (const { hero } of room.accounts.values()) Object.assign(hero, { x: 74509, z: -108 })
  store.save(room)
  await boot()

  const host = '127.0.0.1:' + http.address().port
  const frames = [new Map(), new Map()]
  const signal = AbortSignal.timeout(15000)
  const clients = []
  for (const [i, name] of names.entries()) {
    const ws = new WebSocket('ws://' + host + '/party?stream=2', { origin: 'http://' + host })
    clients.push(ws)
    await once(ws, 'open', { signal })
    let view, id
    ws.on('message', data => {
      const m = JSON.parse(data)
      if (m.type === 'welcome') ({ id, world: view } = m)
      if (m.type !== 'state') return
      view = readState(view, m, id)
      frames[i].set(view.time, { rows: m.patch.enemies, pair: view.enemies, owner: m.hero, shots: m.patch.bolts, bolts: view.bolts })
    })
    ws.send(JSON.stringify({ type: 'account', action: 'login', name, password, conduct: true,
      stream: 2, packed: 1, ...(i ? { moving: 1, battle: 1 } : {}) }))
    while (!id) await once(ws, 'message', { signal })
  }
  let matched = 0
  while (matched < 5) {
    await once(clients[1], 'message', { signal })
    for (const [time, short] of frames[1]) {
      const original = frames[0].get(time)
      if (!original) continue
      frames[1].delete(time)
      if (short.rows.length !== 2 || !short.rows.every(row => row.length === 3)) continue
      assert.equal(short.pair.filter(e => e.scout).length, 2)
      assert.ok(original.rows.every(row => row.length === 11))
      assert.equal(original.owner.x, 74509)
      assert.equal(short.owner.x, undefined)
      assert.deepEqual(short.pair, original.pair)
      matched++
    }
  }
  // The same birth must traverse both layouts even in the same scene.
  frames[1].clear()
  clients[0].send(JSON.stringify({ type: 'input', cast: 0, ax: 74490, az: -108 }))
  for (;;) {
    await once(clients[1], 'message', { signal })
    for (const [time, short] of frames[1]) {
      const original = frames[0].get(time)
      if (!original || !short.shots.some(s => s.length === 13)) continue
      assert.equal(typeof short.shots[0][0], 'number')
      assert.equal(original.shots[0][0], 'bolt' + short.shots[0][0])
      assert.deepEqual(short.bolts, original.bolts)
      return
    }
  }
})

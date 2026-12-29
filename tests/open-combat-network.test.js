import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { attachRooms } from '../src/rooms.js'
import { enter } from './realm-client.js'

test('Open combat across mixed clients bypasses invitations and respects bilateral blocks', { timeout: 30000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-open-pvp-'))
  const server = createServer()
  const stop = attachRooms(server, { dataDir })
  t.after(() => {
    stop()
    server.close()
    rmSync(dataDir, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const clients = await Promise.all(['Alar', 'Bran'].map((name, i) => enter(server, name, randomUUID(), 'register', i)))
  const [a, b] = clients
  b.send({ type: 'privacy', chat: 'all', invites: 'off' })
  for (const c of clients) await c.until((w, p) => !p.safe)
  const attacks = (c, q) => c.log.filter(e => e.id === c.id && e.source === q.id && e.type === 'hit')
  a.send({ cast: 1, rival: b.id })
  const start = a.world().time
  await b.until(w => w.time > start + 0.3)
  assert.equal(attacks(b, a).length, 0)
  assert.ok(a.hero().mp === a.hero().maxMp)
  await Promise.all(clients.map(async c => {
    while (c.hero().x > -7.5) {
      const previous = c.world().time
      c.send({ x: -1 })
      await c.until(w => w.time > previous)
      assert.ok(c.world().time < start + 5)
    }
    c.send({ x: 0 })
  }))
  a.send({ cast: 1, rival: b.id })
  await b.until((w, p) => attacks(b, a).length === 1 && p.hp < p.maxHp)
  assert.ok(!a.hero().duel && !b.hero().duel)
  b.send({ cast: 0, rival: a.id })
  await a.until((w, p) => attacks(a, b).length === 1 && p.hp < p.maxHp)
  b.send({ type: 'friends', action: 'block', id: a.id })
  const until = a.world().time + 0.7
  await a.until(w => w.time >= until)
  a.send({ cast: 0, rival: b.id })
  b.send({ cast: 0, rival: a.id })
  await Promise.all(clients.map(c => c.until(w => w.time >= until + 0.7)))
  assert.equal(attacks(b, a).length, 1)
  assert.equal(attacks(a, b).length, 1)
})

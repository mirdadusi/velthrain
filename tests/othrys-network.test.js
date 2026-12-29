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
import { stations, rail } from '../src/expeditions/othrys/othrys-plan.js'
import {
  atYewbridge,
  nearStation,
  othrysLord,
  othrysFight,
  othrysCommand,
} from '../src/expeditions/othrys/othrys.js'
import { cueLabel } from '../src/expeditions/othrys/othrys-encounters.js'
import { enter, finishRaid } from './realm-client.js'

test(
  'Three accounts take the railway, split both wards and resume at the third lock after a restart',
  { timeout: 90000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-othrys-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    let assist, halt, a, b
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })

    // Rune and Reed earn their quest stages. Vera returns as a veteran
    // and casts alongside them. All three join through real sockets.
    async function boot(left, right = left) {
      const action = halt ? 'login' : 'register'
      halt?.()
      if (left !== undefined) {
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          const i = hero.name === 'Rune' ? left : right
          const { x, z } = i === -1 ? rail : stations[i]
          Object.assign(hero, { x, z })
          if (i === -1)
            Object.assign(hero, {
              level: 92,
              talents: [31, 30, 30],
              ...(hero.name === 'Vera' ? { othrysQuest: 6 } : {}),
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: 1300,
              mp: 500,
            })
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
      ;[a, b, assist] = await Promise.all([
        enter(server, 'Rune', password, action, 1),
        enter(server, 'Reed', password, action, 0),
        enter(server, 'Vera', password, action, 1),
      ])
    }
    const both = (fn) => Promise.all([a.until(fn), b.until(fn)])
    const send = (action) => {
      a.act(action)
      b.act(action)
    }
    const quest = (n) => both((_, p) => p.othrysQuest === n)
    const use = (c, i) => c.act(othrysCommand(c.world(), i))
    async function move(client, i) {
      await client.until((_, p) => {
        const x = stations[i].x - p.x,
          z = stations[i].z - p.z,
          d = Math.hypot(x, z)
        if (d < 1.6) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone, altar, opener, partner, goal) {
      const phase = (name) => both((w) => othrysFight(w, zone).phase === name)
      await boot(altar, partner)
      use(a, altar)
      await both((w) => othrysLord(w, zone))
      const { id, hp, maxHp } = othrysLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(othrysLord(a.world(), zone).id, id)
      await move(a, opener)
      const stale = othrysCommand(a.world(), opener)
      a.act(stale)
      await phase(zone === 1 ? 'turn' : 'lock')
      const handoff = othrysFight(b.world(), zone)
      assert.ok(handoff.duo)
      assert.equal(handoff.first, a.id)
      const firstReply = othrysCommand(b.world(), partner)
      b.act(firstReply)
      if (zone === 1) {
        await phase('stampAgain')
        a.act(stale)
        await a.until(() => a.log.some((e) => e.type === 'notice' && e.message.includes('cue has passed')))
        assert.equal(othrysFight(a.world(), zone).phase, 'stampAgain')
        use(a, opener)
      } else {
        await phase('windMiddle')
        // Replaying the opening packet must leave the new pair untouched.
        a.act(stale)
        use(a, opener)
        await phase('lockMiddle')
        use(b, partner)
        await phase('windInner')
        use(a, opener)
        await phase('lockInner')
        const second = othrysFight(b.world(), zone)
        assert.ok(second.duo)
        assert.equal(second.first, a.id)
        assert.notEqual(second.nonce, handoff.nonce)
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().othrys.axis.nonce, second.nonce)
        assert.equal(a.world().othrys.axis.first, a.id)
        assert.equal(othrysLord(a.world(), zone).id, id)
        b.act(firstReply)
        await b.until(() => b.log.some((e) => e.type === 'notice' && e.message.includes('cue has passed')))
        assert.equal(othrysFight(b.world(), zone).phase, 'lockInner')
        use(b, partner)
      }
      await phase('strike')
      assert.equal(othrysLord(a.world(), zone).hp, maxHp)
      const kills = [a.hero().kills, b.hero().kills]
      await finishRaid([a, b, assist], {
        zone, stations: [opener, partner], fight: othrysFight, cueLabel, use,
      })
      await quest(goal)
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, kills[k] + 1)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!othrysLord(c.world(), zone))
        assert.ok(othrysFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].othrysQuest, undefined)
        const reward = zone === 1 ? 'Two Faces of Iron · complete' : 'The Last Turn · complete'
        assert.deepEqual(
          c.log.filter((e) => e.name === reward).map((e) => e.id),
          [c.id],
        )
      }
    }

    await boot()
    await boot(-1)
    send('rail:0')
    await both((w, p) => nearStation(p, 0) && w.othrys && !w.mireth)
    await boot(1)
    send('cog:1')
    await quest(1)
    await boot(2)
    use(a, 25)
    use(b, 26)
    await a.until((w, p) => p.weights === 2)
    await b.until((w, p) => p.weights === 4)
    await boot()
    assert.equal(a.hero().weights, 2)
    assert.equal(b.hero().weights, 4)
    use(a, 26)
    use(b, 25)
    await quest(2)
    await boot(3)
    send('cog:3')
    await both((w, p) => nearStation(p, 4))
    await fight(1, 5, 6, 7, 3)
    await boot(8)
    send('cog:8')
    await quest(4)
    await boot(9)
    send('cog:28')
    await quest(5)
    await boot(10)
    await both((w, p) => !p.combat)
    send('cog:10')
    await both((w, p) => nearStation(p, 11))
    await fight(2, 12, 13, 14, 6)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(17)
    send('cog:17')
    await quest(7)
    await boot(0)
    await both((w, p) => p.othrysQuest === 7 && !p.combat)
    send('rail:1')
    await both((w, p) => atYewbridge(p) && p.othrysQuest === 7 && w.mireth && !w.othrys)
    await boot(19)
    send('cog:19')
    await both((w, p) => p.othrysQuest === 8 && w.lethra && !w.othrys)
    await boot()
    await quest(8)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
  },
)

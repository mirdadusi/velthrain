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
import { roots, barge } from '../src/expeditions/mireth/mireth-plan.js'
import {
  atTarnholt,
  nearRoot,
  mirethLord,
  mirethFight,
  mirethCommand,
} from '../src/expeditions/mireth/mireth.js'
import { cueLabel } from '../src/expeditions/mireth/mireth-encounters.js'
import { enter, finishRaid } from './realm-client.js'

test(
  'Three sockets light opposite lamps, split both Mireth wards and restart during Orren’s last graft',
  { timeout: 90000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-mireth-'))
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
          const { x, z } = i === -1 ? barge : roots[i]
          Object.assign(hero, { x, z })
          if (i === -1)
            Object.assign(hero, {
              level: 92,
              talents: [31, 30, 30],
              ...(hero.name === 'Vera' ? { mirethQuest: 6 } : {}),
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
    const quest = (n) => both((_, p) => p.mirethQuest === n)
    const use = (c, i) => c.act(mirethCommand(c.world(), i))
    async function move(client, i) {
      await client.until((_, p) => {
        const x = roots[i].x - p.x,
          z = roots[i].z - p.z,
          d = Math.hypot(x, z)
        if (d < 1.6) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone, altar, opener, partner, goal) {
      const phase = (name) => both((w) => mirethFight(w, zone).phase === name)
      await boot(altar, partner)
      use(a, altar)
      await both((w) => mirethLord(w, zone))
      const { id, hp, maxHp } = mirethLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(mirethLord(a.world(), zone).id, id)
      await move(a, opener)
      const stale = mirethCommand(a.world(), opener)
      a.act(stale)
      await phase(zone === 1 ? 'veil' : 'bind')
      const handoff = mirethFight(b.world(), zone)
      assert.ok(handoff.duo)
      assert.equal(handoff.first, a.id)
      const firstReply = mirethCommand(b.world(), partner)
      b.act(firstReply)
      if (zone === 1) {
        await phase('lampAgain')
        a.act(stale)
        await a.until(() => a.log.some((e) => e.type === 'notice' && e.message.includes('cue has passed')))
        assert.equal(mirethFight(a.world(), zone).phase, 'lampAgain')
        use(a, opener)
      } else {
        await phase('cutAgain')
        // Replaying the opening packet must leave the new pair untouched.
        a.act(stale)
        use(a, opener)
        await phase('bindAgain')
        const second = mirethFight(b.world(), zone)
        assert.ok(second.duo)
        assert.equal(second.first, a.id)
        assert.notEqual(second.nonce, handoff.nonce)
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().mireth.nursery.nonce, second.nonce)
        assert.equal(a.world().mireth.nursery.first, a.id)
        assert.equal(mirethLord(a.world(), zone).id, id)
        b.act(firstReply)
        await b.until(() => b.log.some((e) => e.type === 'notice' && e.message.includes('cue has passed')))
        assert.equal(mirethFight(b.world(), zone).phase, 'bindAgain')
        use(b, partner)
      }
      await phase('strike')
      assert.equal(mirethLord(a.world(), zone).hp, maxHp)
      const kills = [a.hero().kills, b.hero().kills]
      await finishRaid([a, b, assist], {
        zone, stations: [opener, partner], fight: mirethFight, cueLabel, use,
      })
      await quest(goal)
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, kills[k] + 1)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!mirethLord(c.world(), zone))
        assert.ok(mirethFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].mirethQuest, undefined)
        const reward = zone === 1 ? 'One True Reflection · complete' : 'Iron in the Sap · complete'
        assert.deepEqual(
          c.log.filter((e) => e.name === reward).map((e) => e.id),
          [c.id],
        )
      }
    }

    await boot()
    await boot(-1)
    send('rush:0')
    await both((w, p) => nearRoot(p, 0) && w.mireth && !w.avara)
    await boot(1)
    send('root:1')
    await quest(1)
    await boot(2, 18)
    use(a, 2)
    use(b, 18)
    await a.until((w, p) => p.lamps === 1)
    await b.until((w, p) => p.lamps === 2)
    await boot(18, 2)
    assert.equal(a.hero().lamps, 1)
    assert.equal(b.hero().lamps, 2)
    use(a, 18)
    use(b, 2)
    await quest(2)
    await boot(3)
    send('root:3')
    await both((w, p) => nearRoot(p, 4))
    await fight(1, 5, 6, 7, 3)
    await boot(8)
    send('root:8')
    await quest(4)
    await boot(9)
    send('root:27')
    await quest(5)
    await boot(10)
    await both((w, p) => !p.combat)
    send('root:10')
    await both((w, p) => nearRoot(p, 11))
    await fight(2, 12, 13, 14, 6)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(17)
    send('root:17')
    await quest(7)
    await boot(19)
    send('root:19')
    await quest(8)
    await boot(0)
    await both((w, p) => p.mirethQuest === 8 && !p.combat)
    send('rush:1')
    await both((w, p) => atTarnholt(p) && p.mirethQuest === 8 && w.avara && !w.mireth)
    await boot()
    await quest(8)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
  },
)

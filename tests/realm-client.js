import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { readState } from '../src/net/stream.js'
import { decodeEffects } from '../src/net/packed.js'

// Exercise both compact and standard v2 clients on the same disposable public realm.
// Wait on incoming authoritative frames rather than fixed wall-clock sleeps.
export async function enter(http, name, password, action, packed) {
  const host = '127.0.0.1:' + http.address().port
  const ws = new WebSocket('ws://' + host + '/party?stream=2', { origin: 'http://' + host })
  const log = []
  let world, id, rejection
  ws.on('message', (buffer) => {
    const message = JSON.parse(buffer)
    if (message.type === 'error') rejection = message.message
    if (message.type === 'welcome') ({ id, world } = message)
    if (message.type !== 'state') return
    decodeEffects(message)
    world = readState(world, message, id)
    log.push(...message.events)
  })
  async function until(predicate) {
    const signal = AbortSignal.timeout(10000)
    for (;;) {
      if (rejection) assert.fail(rejection)
      if (world && predicate(world, world.players[id])) return world
      await once(ws, 'message', { signal })
    }
  }
  await once(ws, 'open')
  ws.send(JSON.stringify({ type: 'account', action, conduct: true, stream: 2, packed, name, password }))
  await until(() => true)
  const send = (packet) => ws.send(JSON.stringify({ type: 'input', ...packet }))
  return {
    id,
    log,
    until,
    send,
    act: (action) => send({ action }),
    hero: () => world.players[id],
    world: () => world,
  }
}

// Two mages operate the puzzle and a returning caster helps break the
// final ward. A fight can require multiple attack windows. Bound each
// wait by a change of server cue, and operate each station only once.
export async function finishRaid(clients, { zone, stations, fight, cueLabel, use }) {
  await Promise.all(clients.map(async (client, i) => {
    await client.until(w => fight(w, zone).fighting)
    while (fight(client.world(), zone).fighting) {
      const current = client.world()
      const { phase, nonce } = fight(current, zone)
      const station = stations[i]
      if (station != null && cueLabel(current, client.hero(), station)) use(client, station)
      await client.until((w, p) => {
        if (fight(w, zone).nonce !== nonce) return true
        if (phase === 'strike') {
          const cast = [4, 1, 0].find(slot => p.cd[slot] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][slot])
          if (cast != null) client.send({ cast, auto: true })
        }
        return false
      })
    }
    const remaining = fight(client.world(), zone).until - client.world().time
    assert.ok(remaining > (zone === 1 ? 235 : 355))
  }))
}

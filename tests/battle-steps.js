import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

export function watchBattle(c) {
  const world = c.world = Object.assign(createWorld(), { publicRealm: true })
  const room = { world }
  c.owner = join(world, 'me', 'Moss')
  c.other = join(world, 'p1122334455667788', 'Ash')
  const roster = Array.from({ length: 32 }, (_, i) => 'p' + (1000000000000000 + i))
  world.war = { id: 8, phase: 'siege', roster, prep: 10, paused: null, contested: true }
  c.older = { id: 'me', packed: true, moving: true }
  c.modern = { ...c.older, battle: true }
  c.publish = (skip = false) => {
    const send = realmBroadcast(room, [])
    for (const peer of skip ? [c.older] : [c.older, c.modern]) {
      const msg = JSON.parse(send(peer))
      peer.patch = msg.patch
      peer.view = readState(peer.view, msg, peer.id)
    }
  }
  c.publish()
}
const bytes = value => Buffer.byteLength(JSON.stringify(value))
export const battleSteps = {
  'two generations of packed readers in one full siege': watchBattle,
  'the preparation clock advances with a fixed roster'(c) {
    c.world.war.prep -= .1
    c.publish()
  },
  'they see the same fight and the battle reader spends less than a quarter on the world update'(c) {
    assert.deepEqual(c.modern.view, c.older.view)
    const a = bytes(c.modern.patch.world), b = bytes(c.older.patch.world)
    assert.ok(a < b / 4, a + ' vs ' + b)
  },
  'the roster changes in place and the battle reader misses a send'(c) {
    c.world.war.roster.pop()
    c.publish()
    c.delta = c.modern.patch.world.warDelta
    c.world.war.roster.shift()
    c.publish(true)
    c.publish()
  },
  'the roster arrives once before the gap and again in a complete replacement after the gap'(c) {
    assert.equal(c.delta?.roster.length, 31)
    assert.equal(c.modern.patch.reset, true)
    assert.deepEqual(c.modern.patch.world.war, c.world.war)
    assert.deepEqual(c.modern.view, c.older.view)
  },
  'a visible mage moves and an arc bolt flies'(c) {
    const shot = { id: 'bolt17', x: c.owner.x, z: c.owner.z, kind: 'arc', owner: c.other.id,
      hostile: false, power: 12, life: 3, vx: 4, vz: 0, style: 1, hue: 20 }
    c.world.bolts.push(shot)
    c.publish()
    c.other.x += .343
    c.other.z -= .127
    c.other.yaw = 2.678
    c.other.combat = 2
    shot.life -= .123
    shot.x += .492
    c.publish()
  },
  'the player and projectile rows shrink together and reconstruct the earlier view'(c) {
    assert.deepEqual(c.modern.view, c.older.view)
    for (const k of ['players','bolts']) {
      const a = bytes(c.modern.patch[k]), b = bytes(c.older.patch[k])
      assert.ok(a < b, k + ' ' + a + ' vs ' + b)
    }
  },
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveGraphics } from '../src/client/mobile-runtime.js'
import { controlChannel } from '../src/net/control-channel.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'

function replay(stall, quality, pre = 0) {
  const g = adaptiveGraphics()
  let level = g.reset(quality)
  for (let i = 0; i < pre; i++) level = g.sample(.3) ?? level
  const changes = []
  for (let i = 1; i <= 1800; i++) {
    const next = g.sample(i % 15 ? 1/60 : stall)
    if (next != null) {
      changes.push(next)
      level = next
    }
  }
  return { level, changes }
}

test('repeated long frames reduce detail across the 250 ms boundary and prevent false recovery', () => {
  for (const stall of [.25, .251, .8]) {
    for (const quality of [.75, 1]) assert.equal(replay(stall, quality).level, .6)
    assert.ok(!replay(stall, 1, 3).changes.includes(1))
  }
})

test('steady 30 Hz and an occasional stall do not make a tablet blurry', () => {
  const g = adaptiveGraphics()
  g.reset(.75)
  for (let i = 0; i < 360; i++) assert.equal(g.sample(i === 136 ? .8 : 1/30), undefined)
})

test('a button-only Ultimate preserves movement just like a keyboard command and does not renew the lease', () => {
  for (const touch of [true, false]) {
    const send = controlChannel()
    const peer = { input: {}, actions: [] }
    const ticks = []
    for (let t = 0; t <= 600; t++) {
      if (t % 100 === 0 && t <= 500) {
        const sample = { x: 1, z: 0, cast: -1, action: !touch && t === 100 ? 'ultimate' : undefined }
        if (send(sample, t / 3)) acceptInput(peer, sample, t / 3)
      }
      if (touch && t === 105) acceptInput(peer, {action:'ultimate'}, t / 3)
      if (t && t % 150 === 0) {
        const {x, action} = inputForStep(peer, t/3)
        ticks.push([x,action])
      }
    }
    assert.deepEqual(ticks, [[1,'ultimate'],[1,undefined],[1,undefined],[1,undefined]])
    acceptInput(peer, {action:'ultimate'}, 300)
    assert.equal(inputForStep(peer, 500).x, 0)
    acceptInput(peer, {x: 1, z: 0}, 550)
    acceptInput(peer, {x: 0, z: 0}, 560)
    assert.equal(inputForStep(peer, 565).x, 0)
  }
})

import { motionPrediction, castPreview, onlineInput } from '../src/client/prediction.js'
import { advanceWalking } from '../src/core/sim.js'
import { actorRadius, walkable } from '../src/world/land.js'
import { contactRoute } from './contact-route.js'
import { withAck } from '../src/server/realm-input.js'
import { present, walkingFrame } from '../src/render/presentation.js'
import { liftAt } from '../src/core/leap.js'

test('sequenced movement acknowledges only the input used for the tick and only to its sender', () => {
  const peer = {input:{},actions:[]}, row = '{"type":"state","events":[]}'
  acceptInput(peer, {seq:1,x:1}, 10)
  assert.equal(withAck(peer, row), row)
  inputForStep(peer, 50)
  acceptInput(peer, {seq:2,x:0}, 70)
  assert.equal(JSON.parse(withAck(peer,row)).ack, 1)
  inputForStep(peer, 100)
  assert.equal(JSON.parse(withAck(peer,row)).ack, 2)
  assert.equal(withAck({},row), row)
})

const scene = (time=0, x=0, attrs={}) => ({
  time, players:{me:Object.freeze({id:'me',x,z:0,yaw:0,hp:100, ...attrs})}
})

test('only an explicit save pause stops predictions and input until the first authoritative state', () => {
  const session = onlineInput()
  const east = { x: 1, z: 0, cast: -1 }
  assert.equal(session.paused, false)
  session.snapshot(scene(), 'me', 0, [], 0)
  const first = session.packet(east, 0)
  assert.equal(first.seq, 1)
  assert.equal(session.notice({ message: 'Play is paused while the server saves progress. Please wait.' }), false)
  const displayed = { ...session.position(30) }
  assert.ok(displayed.x > 0)
  session.press(1, 31)
  const tap = session.packet({ ...east, cast: 1 }, 32)
  assert.equal(session.gesture(34).spell, 1)
  assert.ok(session.notice({ savePaused: true }))
  assert.deepEqual(session.position(35), displayed)
  assert.equal(session.gesture(35), undefined)
  session.press(0, 40)
  assert.equal(session.gesture(41), undefined)
  assert.equal(session.packet({ ...east, cast: 0, jump: true, action: 'potion' }, 45), undefined)
  assert.equal(session.notice({ message: 'Server progress saved.' }), false)
  assert.ok(session.paused)
  assert.deepEqual(session.position(74), displayed)
  const events = [{ type: 'cast', spell: 1, id: 'me' }]
  assert.ok(session.snapshot(scene(.05, 2), 'me', first.seq, events, 75))
  assert.equal(events[0].anticipatedAt, undefined)
  assert.equal(session.position(75), undefined)
  assert.deepEqual(session.packet(east, 75), { type: 'input', ...east, seq: tap.seq + 1 })
  assert.ok(session.position(90).x > 2)
  assert.equal(session.packet(east, 91), undefined)
  assert.equal(session.snapshot(scene(.1, 2.2), 'me', tap.seq + 1, [], 110), false)
})

test('a released stick stays idle after a prolonged save and a new connection starts with clean input', () => {
  const session = onlineInput()
  const east = { x: 1, z: 0, cast: -1 }
  session.snapshot(scene(), 'me', 0, [], 0)
  session.packet(east, 0)
  session.notice({ savePaused: true })
  assert.equal(session.packet(east, 501), undefined)
  session.notice({ savePaused: true })
  assert.ok(session.snapshot(scene(.2), 'me', 1, [], 880))
  assert.equal(session.packet({ x: 0, z: 0, cast: -1 }, 880), undefined)
  assert.equal(session.position(1000), undefined)
  session.notice({ savePaused: true })
  const fresh = onlineInput()
  assert.equal(fresh.paused, false)
  assert.equal(fresh.packet(east, 2000).seq, 1)
})

test('rapid steering beyond the history bound holds the pose until a fresh state', () => {
  const session = onlineInput()
  session.snapshot(scene(), 'me', 0, [], 0)
  const east = session.packet({ x: 1, z: 0, cast: -1 }, 0)
  session.snapshot(scene(.1, .58), 'me', east.seq, [], 100)
  let endpoint
  for (let i = 1; i <= 90; i++) {
    const now = 100 + i * 33
    const input = { x: .6, z: i % 2 ? .8 : -.8, cast: -1 }
    assert.equal(session.packet(input, now).seq, i + 1)
    if (i === 40) endpoint = { ...session.position(now) }
    if (i > 40) assert.deepEqual(session.position(now), endpoint)
  }
  assert.equal(session.held, true)
  session.position(3400)
  assert.equal(session.held, false)
  const stop = session.packet({ x: 0, z: 0, cast: -1 }, 3410)
  assert.deepEqual(session.position(3410), endpoint)
  assert.equal(session.held, false)
  // An ordinary queued state must unfreeze projection without a transfer
  // or a clock discontinuity clearing the predictor on our behalf.
  session.snapshot(scene(.2, 1.16), 'me', stop.seq, [], 3500)
  assert.equal(session.position(3600).x, 1.16)
  assert.equal(session.packet({ x: 1, z: 0, cast: -1 }, 3610).seq, stop.seq + 1)
  assert.ok(session.position(3650).x > 1.16)
})

// One walker, filtered 30 Hz inputs, 20 Hz host, 10 or 20 Hz snapshots. Delay
// a packet, then deliver the following packets in order.
function delayedWalk(gap, stick, origin = { x: 0, z: 0 }, delayed = 4, interval = 100, spacing = 25) {
  const motion = motionPrediction(), send = controlChannel()
  const peer = { input: {}, actions: [] }, player = { ...origin }
  const pending = [], frames = []
  let delivery = 0
  motion.snapshot(scene(0, player.x, { z: player.z }), 'me', 0, 0)
  for (let ms = 0; ms <= 900 + 2 * gap; ms++) {
    if (ms % 33 === 0) {
      const input = { ...stick, cast: -1 }
      if (send(input, ms)) acceptInput(peer, { ...input, seq: motion.sent(input, ms) }, ms)
    }
    if (ms && ms % 50 === 0) {
      const input = inputForStep(peer, ms)
      advanceWalking(player, input, .025, (ms - 25) / 1000)
      advanceWalking(player, input, .025, ms / 1000)
      if (ms % interval === 0) {
        delivery = ms === delayed * interval ? delivery + gap : Math.max(ms, delivery + spacing)
        pending.push({ at: delivery, world: scene(ms / 1000, player.x, { z: player.z }), ack: peer.ack })
      }
    }
    while (pending[0]?.at === ms) {
      const { world, ack } = pending.shift()
      motion.snapshot(world, 'me', ack, ms)
    }
    if (ms % 10 === 0) frames.push({ ...motion.position(ms) })
  }
  return frames
}

test('one walking mage keeps moving forward across delayed snapshots and ordered bursts', () => {
  // Cover a quiet realm and the lower update rate used for a crowd.
  for (const interval of [50, 100]) for (const at of [300, 400]) {
    for (const gap of [interval, 199, 230, 250, 275, 299]) for (const speed of [1, .3]) {
      const poses = delayedWalk(gap, { x: speed, z: 0 }, undefined, at / interval, interval)
      for (let i = 1; i < poses.length; i++) {
        const step = poses[i].x - poses[i - 1].x
        assert.ok(step > .02 * speed, `interval ${interval}, gap ${gap} ms, stick ${speed}, t=${10 * i} ms, step ${step}`)
      }
    }
  }
})

test('a confirmed walk spends the same travel over longer gaps and absorbs ordered bursts', () => {
  for (const interval of [50, 100]) for (const spacing of [0, 5, 25]) {
    for (const gap of [330, 450, 600, 1104]) {
      const origin = { x: -5, z: 6 }
      const frames = delayedWalk(gap, { x: 1, z: 0 }, origin, 300 / interval + 1, interval, spacing)
      const steps = frames.slice(1).map((p, i) => p.x - frames[i].x)
      const where = `gap ${gap} ms, spacing ${spacing} ms, interval ${interval} ms`
      assert.ok(steps.every(dx => dx >= -1e-8), where)
      assert.ok(steps.slice(30, Math.min(90, 30 + Math.floor(gap / 10) - 1)).every(dx => dx > 0), where)
      // The first 300 ms of travel were confirmed. Speculate at most 300 ms more.
      assert.ok(frames[30 + Math.ceil(gap / 10) - 1].x <= origin.x + .6 * 5.8 + 1e-8, where)
      if (gap === 1104) assert.ok(frames[140].x > frames[90].x + .1)
      // An entire 1.1 second backlog can arrive synchronously. Accept
      // the outstanding distance beyond the bounded correction.
      assert.ok(Math.max(...steps) < (gap <= 450 ? .25 : gap === 600 ? .35 : 3.5), where)
    }
  }
})

test('the easing walk keeps a stride on fast screens and settles at the boundary', () => {
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz
    assert.ok(walkingFrame(.29 * dt, dt, true))
    assert.ok(!walkingFrame(0, dt, true))
    assert.ok(!walkingFrame(3.1, dt, true))
    assert.ok(!walkingFrame(.007, dt, false))
    assert.ok(walkingFrame(.009, dt, false))
  }
})

test('a fresh stop or expired command still limits a late walking pose', () => {
  for (const release of [false, true]) {
    const m = motionPrediction()
    m.snapshot(scene(), 'me', 0, 0)
    const seq = m.sent({ x: 1 }, 0)
    m.snapshot(scene(.1, .58), 'me', seq, 100)
    for (let t = 160; t <= 800; t += 160) m.sent({ x: 1 }, t)
    if (release) m.sent({ x: 0 }, 830)
    const end = m.position(release ? 830 : 1100).x
    assert.equal(m.position(1190).x, end)
    assert.equal(m.position(5000).x, end)
    assert.equal(m.held, false)
  }
})

test('a long ordered burst spends only confirmed travel and preserves the slower delivery path', () => {
  for (const interval of [50, 100]) for (const spacing of [0, 5, 25]) {
    const frames = delayedWalk(1168, { x: 1, z: 0 }, { x: -5, z: 6 }, 300 / interval + 1, interval, spacing)
    assert.ok(frames[146].x > frames[90].x + .1)
    const steps = frames.slice(1).map((p, i) => p.x - frames[i].x)
    assert.ok(Math.max(...steps) < (spacing === 0 ? .3 : .46))
    assert.ok(steps.every(dx => dx >= -1e-8))
    assert.ok(frames.every(p => walkable(p.x, p.z)))
  }
})

test('extra recovery yields to combat, release, turns, hard transfers and invalid movement', () => {
  function burst(attrs = {}) {
    const m = motionPrediction()
    m.snapshot(scene(), 'me', 0, 0)
    const seq = m.sent({ x: 1 }, 0)
    m.snapshot(scene(.1, .58), 'me', seq, 100)
    for (let t = 160; t <= 1200; t += 160) m.sent({ x: 1 }, t)
    for (let i = 2; i <= 12; i++)
      m.snapshot(scene(i / 10, .58 * i, attrs), 'me', Math.floor(i * 100 / 160) + 1, 1200)
    return m
  }
  for (const attrs of [{ combat: 1 }, { leap: 0 }, { duel: { starts: 0 } }])
    assert.ok(burst(attrs).position(1200).x >= 5.8 * .9)
  for (const input of [{ x: 0 }, { x: -1 }, { z: 1 }]) {
    const m = burst()
    assert.ok(m.position(1200).x < 3)
    m.sent(input, 1200)
    assert.ok(m.position(1200).x >= 5.8 * 1.2 - .001)
  }
  for (const attrs of [{ x: 30 }, { frozen: 1 }, { gust: 1 }, { hp: 0 }]) {
    const m = burst()
    m.snapshot(scene(1.25, 7.25, attrs), 'me', 8, 1210)
    assert.equal(m.position(1220), undefined)
  }
  const m = burst()
  m.clear()
  assert.equal(m.position(1220), undefined)
})

test('a gap hold requires live direction at the limit and ends on receipt, release or save pause', () => {
  for (const end of ['receipt', 'release', 'pause', 'expire']) {
    const s = onlineInput(), east = { x: 1, z: 0, cast: -1 }
    s.snapshot(scene(), 'me', 0, [], 0)
    const { seq } = s.packet(east, 0)
    s.snapshot(scene(.05, .29), 'me', seq, [], 50)
    for (let t = 165; t < 1250; t += 165) s.packet(east, t)
    s.position(1240)
    assert.equal(s.held, false)
    const edge = s.position(1250).x
    assert.ok(Math.abs(edge - 5.8 * .35) < 1e-6)
    assert.equal(s.held, true)
    if (end === 'receipt') s.snapshot(scene(.1, .58), 'me', seq, [], 1300)
    if (end === 'release') s.packet({ ...east, x: 0 }, 1270)
    if (end === 'pause') s.notice({ savePaused: true })
    s.position(end === 'expire' ? 1460 : 1301)
    assert.equal(s.held, false)
  }
})

test('during a gap a fresh release stops travel, a turn reverses and jump time stays bounded', () => {
  for (const x of [0, -1]) {
    const m = motionPrediction()
    m.snapshot(scene(), 'me', 0, 0)
    const seq = m.sent({ x: 1 }, 0)
    m.snapshot(scene(.05, .29, { leap: 0 }), 'me', seq, 50)
    for (const t of [165, 330]) m.sent({ x: 1 }, t)
    const before = m.position(385).x
    m.sent({ x }, 385)
    const after = m.position(500).x
    if (x === 0) assert.equal(after, before)
    else assert.ok(after < before)
    assert.equal(m.position(1000).time, .35)
  }
})

test('millimetre-quantized diagonal updates still confirm the walk', () => {
  const m = motionPrediction(), stick = { x: .6, z: .8 }
  m.snapshot(scene(), 'me', 0, 0)
  const seq = m.sent(stick, 0)
  m.snapshot(scene(.05, .174, { z: .233 }), 'me', seq, 50)
  for (const t of [165, 330, 495]) m.sent(stick, t)
  const before = m.position(385).x
  assert.ok(m.position(500).x > before)
})

test('a late walking correction cannot push the displayed mage into a Rookhaven wall', () => {
  const wall = contactRoute().find(item => item.type === 'house')
  const limit = wall.z - wall.r - actorRadius
  for (const gap of [250, 450, 1104]) {
    const frames = delayedWalk(gap, { x: 0, z: 1 }, { x: wall.x, z: limit - 3.2 })
    for (const pose of frames) {
      assert.ok(walkable(pose.x, pose.z))
      assert.ok(pose.z <= limit)
    }
    assert.ok(Math.abs(frames.at(-1).z - limit) < .001)
  }
})

test('after a delayed acknowledgement a turn or release settles and a stale link stays bounded', () => {
  for (const z of [0, 1]) {
    const motion = motionPrediction()
    motion.snapshot(scene(), 'me', 0, 0)
    const walk = motion.sent({ x: 1 }, 0)
    const turn = motion.sent({ x: 0, z }, 200)
    motion.snapshot(scene(.1, .58), 'me', walk, 250)
    motion.snapshot(scene(.2, 1.16), 'me', turn, 300)
    const settled = motion.position(390)
    if (!z) assert.ok(!settled || (settled.x === 1.16 && settled.z === 0))
    else {
      assert.equal(settled.x, 1.16)
      assert.ok(settled.z > 0)
      const stopped = motion.position(500).z
      assert.equal(motion.position(600).z, stopped)
      assert.equal(motion.position(1000).z, stopped)
    }
  }
})

test('walking predicts before the first acknowledgement, replays a turn and settles with the server', () => {
  const motion = motionPrediction(), w = scene()
  motion.snapshot(w,'me',0,0)
  const seq = motion.sent({x:1,z:0},0)
  const expected = {x:0,z:0}
  for (let i=1;i<=2;i++) advanceWalking(expected,{x:1},.025,i*.025)
  const {x} = motion.position(50)
  assert.ok(x > 0)
  assert.equal(x,expected.x)
  assert.equal(w.players.me.x,0)
  const turn = motion.sent({x:0,z:1},50)
  motion.snapshot(scene(.05,x),'me',seq,80)
  assert.ok(motion.position(130).z > .3)
  motion.sent({x:0,z:0},140)
  motion.snapshot(scene(.1,x,{z:.3}),'me',turn,150)
  motion.snapshot(scene(.15,x,{z:.5}),'me',turn+1,200)
  const final = motion.position(290)
  assert.ok(!final || (final.x===x && final.z===.5))
})

test('a late first ack restores prediction, stale updates hold bounded motion and transfers snap', () => {
  const motion = motionPrediction()
  motion.snapshot(scene(),'me',0,0)
  motion.sent({x:1},1)
  const edge=motion.position(300).x
  assert.ok(edge > 1)
  assert.equal(motion.position(301).x,edge)
  assert.equal(motion.position(3000).x,edge)
  motion.snapshot(scene(.2), 'me', undefined, 310)
  assert.equal(motion.position(320),undefined)
  motion.snapshot(scene(.25,.3), 'me', 1, 335)
  motion.sent({x:1},340)
  assert.ok(motion.position(370).x>.3)
  motion.snapshot(scene(.3,20), 'me', 2, 400)
  assert.equal(motion.position(401),undefined)
  for(const attrs of [{hp:0},{gust:1},{frozen:1}]) {
    motion.sent({x:1},410)
    motion.snapshot(scene(.35,20,attrs),'me',3,420)
    assert.equal(motion.position(440),undefined)
  }
})

test('local gestures cancel, reject, expire and continue only on a matching cast acknowledgement', () => {
  const casts=castPreview()
  casts.press(0,0)
  casts.cancelUnsent()
  assert.equal(casts.read(5),undefined)
  casts.press(0,5)
  casts.sent(0,2)
  casts.cancelUnsent()
  const e={id:'me',type:'cast',spell:0}
  casts.receive(1,[e],'me')
  assert.equal(e.anticipatedAt,undefined)
  assert.equal(casts.read(70).seq,2)
  casts.receive(2,[e],'me')
  assert.equal(e.anticipatedAt,5)
  assert.equal(casts.read(80),undefined)
  casts.press(1,90)
  casts.sent(1,3)
  casts.receive(3,[{...e,id:'other',spell:1}],'me')
  assert.equal(casts.read(120),undefined)
  casts.press(1,140)
  assert.equal(casts.read(500),undefined)
})

test('jump and projectile tracks progress through landing at 20, 10 and 5 Hz', () => {
  for (const rate of [20,10,5]) {
    const track={}
    let last = 0
    for(let i=0;i<75;i++){
      const time = Math.floor(i/(60/rate))/rate
      const p={x:time*5.8,z:0,leap:time<.74?0:null,hp:100}
      present(track,p,time,1/60)
      assert.ok(Math.abs(track.x/5.8-track.time)<.00001)
      assert.equal(liftAt(track.time,p,track.leap),liftAt(track.time,{...p,leap:0}))
      if(i>60/rate+2) assert.ok(track.time>last)
      last = track.time
    }
    present(track,{x:300,z:0,leap:null},2,1/60)
    assert.equal(track.leap,null)
  }
})

import assert from 'node:assert/strict'
import { adaptiveGraphics } from '../src/client/mobile-runtime.js'
import { castPreview, motionPrediction, onlineInput } from '../src/client/prediction.js'
import { diagnosticTiming } from '../src/client/diagnostic-report.js'
import { frameReport } from '../src/client/frame-report.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'

export const responseSteps = {
  'the stick alternates diagonals every 33 milliseconds and releases during a 1168 millisecond gap'(c) {
    c.shift = 0
    for (let i = 1; i <= 35; i++) {
      const t = 300 + 33 * i
      const { x, z } = c.walk.position(t)
      c.walk.sent(i === 35 ? { x: 0, z: 0 } : { x: .6, z: i % 2 ? .8 : -.8 }, t)
      const after = c.walk.position(t)
      c.shift = Math.max(c.shift, Math.hypot(after.x - x, after.z - z))
      if (i === 32) c.turnX = x
      if (i === 35) c.released = { x, z }
    }
  },
  'each turn preserves the current position and the released mage stays put'(c) {
    assert.ok(c.shift < 1e-8, 'Instantaneous displacement in metres: ' + c.shift)
    assert.ok(c.released.x > c.turnX)
    const { x, z } = c.walk.position(1468)
    assert.deepEqual({ x, z }, c.released)
    assert.equal(c.walk.held, false)
  },
  'the client keeps renewing east for 1168 milliseconds without a state'(c) {
    c.tail = []
    for (let t = 301; t <= 1468; t++) {
      if (t % 166 === 0) c.walk.sent({ x: 1 }, t)
      if (t >= 968 && (1468 - t) % 10 === 0) c.tail.push(c.walk.position(t).x)
    }
  },
  'the last half second still advances within the original travel limit'(c) {
    assert.ok(c.tail.at(-1) <= .6 * 5.8 + 1e-8)
    assert.ok(c.tail.at(-1) - c.tail[0] > .1)
    assert.ok(c.tail.every((x, i) => !i || x > c.tail[i - 1]))
  },
  'an active frame with a shadow pass and program growth'(c) {
    let t = 0
    c.frames = frameReport(undefined, () => t)
    c.clock = diagnosticTiming()
    c.clock.received(0, 0)
    const shadow = { render() { t += 50 } }
    c.frames.watchShadows(shadow)
    for (const n of [1, 2]) {
      c.frames.sample(t, true)
      const sample = c.frames.capture()
      sample.scene()
      t += 2
      sample.actors()
      t += 3
      sample.effects()
      t += 1
      sample.transforms()
      t += 4
      sample.beginDraw()
      if (n === 2) shadow.render()
      t += n === 2 ? 400 : 5
      sample.endDraw({ render: { calls: 10, triangles: 420 }, memory: { geometries: 8, textures: 4 }, programs: Array(n) })
      sample.finish(t)
      const ms = n === 2 ? 460 : 15
      c.frames.submitted(ms, { calls: 10, triangles: 420 }, 900, 600, 'full', ms)
      c.clock.rendered(t, false, ms)
    }
  },
  'the next frame and state arrive 480 milliseconds later'(c) {
    c.frames.sample(495, true)
    c.clock.received(495, .05, [50, 1, 1, 1, 0, 0], 0)
  },
  'the report separates drawing and shadows and marks the paired gap'(c) {
    const f = c.frames.rendering().freezes[0]
    assert.equal(f.ms, 480)
    assert.deepEqual(f.phases, { worldMs: 2, actorsMs: 3, effectsMs: 1, transformsMs: 4, drawMs: 450, shadowMs: 50,
      draws: 10, triangles: 420, textures: 4, geometries: 8, programs: 2, textureDelta: 0, geometryDelta: 0, programDelta: 1 })
    const d = c.clock.snapshot().delivery
    assert.equal(d.renderGaps, 1)
    assert.equal(d.peak.renderMaxMs, 460)
  },
  'a walking mage waiting for a normally paced server'(c) {
    c.clock = diagnosticTiming()
    c.clock.received(0, 0)
    for (let t = 16; t < 1104; t += 16) c.clock.rendered(t, t >= 600)
  },
  'three states arrive together after the walk reaches its limit'(c) {
    for (const i of [1, 2, 3]) c.clock.received(1103 + i, .05 * i, [50, 2, 0, 1, 0, 0], 1)
  },
  'the longest paired gap shows the hold and burst without a server send stall'(c) {
    const d = c.clock.snapshot().delivery
    assert.equal(d.samples, 3)
    assert.equal(d.gaps, 1)
    assert.equal(d.hostGaps, 0)
    assert.equal(d.heldGaps, 1)
    assert.equal(d.burstGaps, 1)
    assert.equal(d.peak.gapMs, 1104)
    assert.equal(d.peak.spacingMs, 50)
    assert.ok(d.peak.held && d.peak.burst && d.peak.framesKeptUp)
  },
  'a graphics change and a shader submission during active play'(c) {
    c.frames = frameReport()
    c.frames.sample(200, true)
    c.frames.transition(1, .75, 40)
    c.frames.shader(140)
    c.frames.submitted(500, { calls: 50, triangles: 123000 }, 900, 600, 'light', 455)
  },
  'the next frame arrives after a long pause and draws quickly'(c) {
    c.frames.sample(730, true)
    c.frames.submitted(3, { calls: 50, triangles: 123000 }, 900, 600, 'light', 2)
    c.frames.shaderReady(535)
  },
  'the freeze report keeps the preceding work separate from the recovery frame'(c) {
    const { freezes, readyMaxMs } = c.frames.rendering()
    assert.deepEqual(freezes, [{
      ms: 530, loopMs: 500, renderMs: 455, shaderMs: 140, readyMs: null, from: 1, to: .75, changeMs: 40, changePhase: 'switch',
    }])
    assert.equal(readyMaxMs, 535)
  },
  'a mage holding a direction with a spell awaiting confirmation'(c) {
    c.session = onlineInput()
    c.world = { time: 0, players: { me: { id: 'me', hp: 100, x: 0, z: 0, yaw: 0 } } }
    c.session.snapshot(c.world, 'me', 0, [], 0)
    c.session.press(1, 0)
    c.first = c.session.packet({ x: 1, z: 0, cast: 1 }, 0)
    assert.equal(c.session.gesture(5).spell, 1)
  },
  'the host pauses for a save and the first real state arrives'(c) {
    assert.ok(c.session.notice({ savePaused: true }))
    assert.equal(c.session.packet({ x: 1, cast: 1, jump: true }, 50), undefined)
    assert.ok(c.session.snapshot(c.world, 'me', 0, [], 80))
  },
  'the client immediately sends the held direction without replaying the spell'(c) {
    assert.equal(c.session.gesture(80), undefined)
    assert.deepEqual(c.session.packet({ x: 1, z: 0, cast: -1 }, 80),
      { type: 'input', x: 1, z: 0, cast: -1, seq: c.first.seq + 1 })
  },
  'the same eastward walk on the client and the host'(c) {
    c.walk = motionPrediction()
    c.receive = (time, ack, now) => c.walk.snapshot({
      time, players: { me: { id: 'me', hp: 100, x: time * 5.8, z: 0, yaw: Math.PI / 2 } },
    }, 'me', ack, now)
    c.receive(0, 0, 0)
    const first = c.walk.sent({ x: 1 }, 0)
    c.receive(.1, first, 100)
    c.ack = c.walk.sent({ x: 1 }, 166)
    c.receive(.2, c.ack, 200)
    c.receive(.3, c.ack, 300)
  },
  'a held walk receives eleven straight steps together after a long gap'(c) {
    for (let t = 332; t <= 1400; t += 166) c.ack = c.walk.sent({ x: 1 }, t)
    c.before = c.walk.position(1400).x
    assert.equal(c.walk.held, false) // Still easing when the burst arrives.
    for (let i = 4; i <= 14; i++) c.receive(i / 10, Math.min(c.ack, Math.floor(i * 100 / 166) + 1), 1400)
  },
  'the displayed mage resumes without jumping and catches up within a quarter second'(c) {
    const start = c.walk.position(1400).x
    assert.ok(Math.abs(start - c.before) < .01, 'burst jumped ' + (start - c.before))
    assert.ok(c.walk.position(1500).x > start)
    assert.ok(c.walk.position(1650).x >= 1.4 * 5.8)
  },
  'a delayed browser message reaches the handler with a usable event timestamp'(c) {
    c.clock.received(1200, .05, [50, 1, 0, 0, 0, 0], 3, 477.6)
  },
  'report its age separately from decode and host spacing without saving the timestamp'(c) {
    const { peak } = c.clock.snapshot().delivery
    assert.equal(peak.eventAgeMs, 722)
    assert.equal(peak.spacingMs, 50)
    assert.equal(peak.decodeMs, 3)
    assert.ok(!JSON.stringify(peak).includes('477.6'))
  },

  'a world update arrives after a 250 ms gap'(c) {
    const next = c.walk.sent({ x: 1 }, 333)
    c.walk.sent({ x: 1 }, 500)
    c.receive(.4, next, 550)
  },
  'the displayed mage continues forward during correction'(c) {
    const first = c.walk.position(550).x
    assert.ok(c.walk.position(600).x > first)
  },
  'two long gaps between world updates'(c) {
    c.timing = diagnosticTiming()
    c.timing.received(0, 1)
  },
  'the game submits frames throughout only the first gap'(c) {
    for (let t = 20; t < 340; t += 20) c.timing.rendered(t)
    c.timing.received(340, 1.05)
    c.timing.received(600, 1.35)
  },
  'the optional report distinguishes the gaps without recording player input'(c) {
    const timing = c.timing.snapshot()
    assert.equal(timing.gaps, 2)
    assert.deepEqual(timing.gapDetail, { over300: 1, framesKeptUp: 1, smallStep: 1 })
  },
  'a mage holding the stick east'(c) {
    c.peer = {input:{}, actions:[]}
    acceptInput(c.peer, {x:1, z:0}, 0)
  },
  'the touch Ultimate arrives without movement axes'(c) {
    acceptInput(c.peer, {action:'ultimate'}, 35)
  },
  'walking continues until the original lease expires'(c) {
    for (let ms=50; ms<=300; ms+=50) {
      const input = inputForStep(c.peer, ms)
      assert.equal(input.x, 1)
      assert.equal(input.action, ms===50 ? 'ultimate' : undefined)
    }
    assert.equal(inputForStep(c.peer, 301).x, 0)
  },
  'a local spell gesture awaiting approval'(c) {
    c.gesture = castPreview()
    c.gesture.press(0, 0)
    c.gesture.sent(0, 1)
    assert.equal(c.gesture.read(16).spell, 0)
  },
  'the server acknowledges the input without a cast'(c) {
    c.events = []
    c.gesture.receive(1, c.events, 'hero')
  },
  'the gesture stops and the client awards no hit'(c) {
    assert.equal(c.gesture.read(70), undefined)
    assert.deepEqual(c.events, [])
  },
  'a tablet using the Low preset'(c) {
    c.g = adaptiveGraphics()
    c.g.reset(.75)
    c.transitions = []
  },
  'an 800 ms stall interrupts every fifteenth frame'(c) {
    for (let i=1; i<=1800; i++) {
      const scale = c.g.sample(i%15 ? 1/60 : .8)
      if (scale !== undefined) c.transitions.push(scale)
    }
  },
  'detail drops to the emergency scale and stays there'(c) {
    assert.deepEqual(c.transitions,[.6])
  },
}

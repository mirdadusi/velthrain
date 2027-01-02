import { drapery } from '../src/render/motion/motion.js'
import assert from 'node:assert/strict'
import { PlaneGeometry, Box3, Color, Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { riftArt } from '../src/expeditions/rifts/rift-art.js'
import { stageMountainBelt } from '../src/render/world/escarpment.js'
import { fauna } from '../src/render/world/fauna.js'
import { finishNow } from '../src/render/slices.js'
import { breakableArt } from '../src/render/world/breakable-art.js'
import { breakables } from '../src/core/breakables.js'
import { actorVisibility } from '../src/render/actor-visibility.js'
import { buildingFrustum, stageVisibility } from '../src/render/world/visibility.js'
import { cacheableAsset } from '../src/server/static-site.js'
import { wheelZoom } from '../src/client/controls.js'
import { ultimateButton } from '../src/client/grimoire.js'
import { frameReport } from '../src/client/frame-report.js'
import { localProfile } from '../src/client/local-profile.js'
import { present } from '../src/render/presentation.js'
import { adaptiveBuffer, lightingChanged, lightingQuality, shadowClock, worldShadowSize } from '../src/render/frame-budget.js'
import { adaptiveGraphics, renderScale } from '../src/client/mobile-runtime.js'
import { callbackStats } from './frame-cadence.js'
import { cameraRig } from '../src/render/camera.js'
import { cameraGround } from '../src/render/ground-sampling.js'
export const frameSteps = {
  'a standing mage in a steady view'(c) {
    c.folds = ['mantle', 'hem', 'train-1', 'train1', 'tail-1', 'tail1']
  },
  'the cloak is sampled at the beginning and after an hour'(c) {
    c.samples = []
    for (const hz of [30, 60, 120]) for (const start of [0, 3600]) {
      const bones = Object.fromEntries(c.folds.map(key => [key, new Group()]))
      const animate = drapery(bones, .7)
      let fastest = 0, travel = 0
      for (let i = 0; i < hz * 6; i++) {
        const before = Object.values(bones).map(b => b.quaternion.clone())
        animate(0, start + i / hz, 1 / hz, 0, 0, 0, 0)
        if (i < hz) continue
        c.folds.forEach((key, j) => {
          const angle = before[j].angleTo(bones[key].quaternion)
          fastest = Math.max(fastest, angle * hz)
          if (key === 'hem') travel += angle
        })
      }
      c.samples.push({ start, hz, fastest, travel })
    }
  },
  'each fold moves gently at all three refresh rates'(c) {
    for (const sample of c.samples)
      assert.ok(sample.fastest < 1.2 && sample.travel > .5, JSON.stringify(sample))
  },
  'a cold outdoor arrival'(c) {
    c.scene = new Scene()
    c.hero = { x: 0, z: 0 }
    c.world = { players: { me: c.hero }, time: 1 }
  },
  'the entrance builds the desktop mountain ring'(c) {
    c.steps = 0
    const job = stageMountainBelt(false)
    let step
    while (!(step = job.next()).done) c.steps++
    c.belt = step.value
  },
  'yield between terrain sections and finish the full ring'(c) {
    assert.ok(c.steps >= 12, 'the entire ring was built in one task')
    assert.equal(c.belt.attributes.normal.count, 768 * 55)
    assert.equal(c.belt.index.count, 768 * 54 * 6)
    c.belt.dispose()
  },
  'a new entry interrupts the first stag and then returns'(c) {
    c.wildlife = fauna(c.scene)
    c.original = c.scene.children.length
    const job = c.wildlife.prepare(c.hero, c.world, -1)
    assert.equal(job.next().done, false)
    job.return()
    c.abandoned = c.scene.children.length
  },
  'attach one finished stag and reuse its skeleton'(c) {
    assert.equal(c.abandoned, c.original)
    finishNow(c.wildlife.prepare(c.hero, c.world, -1))
    const stag = c.scene.children.at(-1)
    assert.equal(stag.skeleton.bones.filter(b => b.name === 'Hoof').length, 4)
    c.wildlife(c.hero, c.world, 1, -1, { kind: 'storm' })
    assert.equal(stag.visible, true)
    assert.equal(c.wildlife.prepare(c.hero, c.world, -1).next().done, true)
    assert.equal(c.scene.children.length, c.original + 1)
    assert.equal(c.scene.children.at(-1), stag)
  },
  'an arrival beside Lantern Scar is abandoned during construction'(c) {
    c.gate = riftArt(c.scene, new PerspectiveCamera(), { quality: 1 }, { surface: () => null, glowMap: null })
    const job = c.gate.prepare(c.hero)
    assert.equal(job.next().done, false)
    job.return()
  },
  'keep the gate detached until a new arrival completes it once'(c) {
    assert.equal(c.scene.children.length, 0)
    const steps = Array.from(c.gate.prepare(c.hero))
    assert.ok(steps.length >= 4)
    assert.equal(c.scene.children.length, 2)
    assert.equal(c.scene.children[0].children[0].children.length, 3)
    assert.equal(c.gate.prepare(c.hero).next().done, true)
    assert.equal(c.scene.children.length, 2)
  },
  'a hidden signature control and a mage without a school'(c) {
    c.writes = []
    c.visible = false
    c.refresh = () => ultimateButton({
      get hidden() { return !c.visible },
      set hidden(value) { c.writes.push(value); c.visible = !value },
    }, {}, false)
  },
  'the HUD refreshes twice and a stale control becomes visible between refreshes'(c) {
    c.refresh()
    c.visible = true
    c.refresh()
  },
  'only the stale control is hidden and the next refresh leaves it alone'(c) {
    assert.equal(c.visible, false)
    c.refresh()
    assert.deepEqual(c.writes, [true])
  },
  'a landscape camera with an unobstructed view'(c) {
    c.samples = 0
    const floor = cameraGround(() => { c.samples++; return 0 })
    c.rig = cameraRig()
    c.look = water => c.rig.pose(0, floor.center(0, 0), 0, 1, 1.5, 1, 0, 0, floor.probe, false, 1/60, false, water)
    c.start = c.look(0)
    assert.equal(c.samples, 10)
  },
  'the water rises under the stationary lens and the player turns'(c) {
    c.high = c.look(4)
    c.beforeTurn = c.samples
    c.rig.orbit(0.1, 0, true)
    c.end = c.look(4)
  },
  'the tide lifts the camera without more ground samples and the turn refreshes the nine sightline points'(c) {
    assert.ok(c.start.eyeY < c.high.eyeY)
    assert.equal(c.high.eyeY, 4.34)
    assert.notEqual(c.high.eyeX, c.end.eyeX)
    assert.equal(c.beforeTurn, 10)
    assert.equal(c.samples, 19)
  },
  'the empty wood and ceramic pools at entry'(c) {
    const scene = new Group()
    c.art = breakableArt(scene, () => {})
    c.pools = scene.children.filter(m => !m.material.vertexColors)
    assert.deepEqual(c.pools.map(m => m.count), [0, 0])
    c.initial = c.pools.map(m => m.instanceColor)
  },
  'a crate breaks, its pieces expire and a mana urn breaks'(c) {
    const burst = kind => {
      const prop = breakables.find(p => p.kind === kind)
      c.art.hit({ slot: prop.slot, yaw: 0 })
      c.art.tick({ time: 0 }, prop, 0.01)
      return c.pools.map(m => ({
        count: m.count, tint: m.count ? new Color().fromArray(m.instanceColor.array, 3).getHex() : null,
        ranges: [m.instanceMatrix, m.instanceColor].map(a => a.updateRanges.slice()),
      }))
    }
    c.wood = burst('crate')
    for (let i = 0; i < 80; i++) c.art.tick({ time: 0 }, breakables[0], 0.05)
    assert.deepEqual(c.pools.map(m => m.count), [0, 0])
    c.urn = burst('mana')
  },
  'both pools reuse their prepared colours and upload only live pieces'({ initial, pools, wood, urn }) {
    for (const [i, pool] of pools.entries()) {
      assert.ok(initial[i], 'instance colours must exist during loading')
      assert.equal(pool.instanceColor, initial[i])
      assert.equal(initial[i].count, 192)
    }
    assert.deepEqual(wood.map(m => m.count), [12, 4])
    assert.deepEqual(urn.map(m => m.count), [0, 16])
    assert.equal(wood[0].tint, 0xa86847)
    assert.equal(urn[1].tint, 0x1589ae)
    for (const { count, ranges } of [...wood, ...urn]) {
      if (count) assert.deepEqual(ranges, [16, 3].map(size => [{ start: 0, count: count * size }]))
    }
  },
  'a visible blank page delivering sixty animation callbacks per second'(c) {
    c.blank = Array.from({length:61},(_,i)=>[i*1000/60])
  },
  'only alternate active callbacks draw the world on either side of a pause'(c) {
    const part = start => c.blank.map(([t],i)=>[start+t,i%2 ? 0 : 35])
    c.play = [...part(0),null,...part(6000)]
  },
  'the frame harness reports sixty callbacks and thirty drawn intervals per second with the pause excluded'(c) {
    assert.deepEqual(callbackStats(c.blank),{intervals:60,hz:60,frameMs:[16.7,16.7,16.7]})
    assert.deepEqual(callbackStats(c.play),{intervals:120,hz:60,frameMs:[16.7,16.7,16.7],
      withDraw:60,skipped:60,drawHz:30})
    // The same draw rate can also result from keeping up with every callback.
    const paced = c.blank.filter((_,i)=>!(i%2)).map(([time])=>[time,35])
    assert.deepEqual(callbackStats(paced),{intervals:30,hz:30,frameMs:[33.3,33.3,33.3],
      withDraw:30,skipped:0,drawHz:30})
  },
  'a touch display holding Balanced at sixty frames per second'(c) {
    c.detail = adaptiveGraphics()
    c.detail.reset(1)
    for (let i = 0; i < 120; i++) c.detail.sample(1 / 60)
  },
  'several late frames and an isolated pause interrupt the walk'(c) {
    c.changes = []
    for (let i = 0; i < 420; i++) {
      const interval = i === 290 ? 4.15 : i === 300 ? .46 : (i >= 7 && i < 11) ? .109 : 1 / 60
      const next = c.detail.sample(interval)
      if (next !== undefined) c.changes.push(next)
    }
  },
  'keep the selected detail until a sustained slowdown needs relief'(c) {
    assert.deepEqual(c.changes, [])
    for (let i = 0; i < 75; i++) if (c.detail.sample(1 / 20) === .75) return
    assert.fail('sustained 20 fps should still lower detail')
  },
  'automatic detail reaches Low during a fight'(c) {
    c.low = { mobile: true, adaptive: true, preset: c.balanced.quality, quality: .75, shadow: -1 }
  },
  'keep the same lighting programs and reduce the shadow refresh rate'(c) {
    assert.equal(lightingQuality(c.low), 1)
    assert.equal(worldShadowSize(c.low), 1024)
    const draw = shadowClock()
    let passes = 0
    for (let i = 0; i < 60; i++) if (draw(i / 60, false, false, 1, c.low.quality)) passes++
    assert.equal(passes, 15)
    assert.equal(draw(1, true, false, 1, c.low.quality), true)
  },
  'a tablet displaying Balanced with shadows'(c) {
    c.balanced = { quality: 1, shadows: true }
  },
  'the player chooses Low and then changes resolution alone'(c) {
    const low = { quality: .75, shadows: false }
    c.requests = [lightingChanged(c.balanced.quality, c.balanced.shadows, low.quality, low.shadows),
      lightingChanged(low.quality, low.shadows, low.quality, low.shadows)]
  },
  'prepare the new lighting once without repeating work for a pixel change'(c) {
    assert.deepEqual(c.requests, [true, false])
  },
  'a solid house between the camera and a street performer'(c) {
    c.camera = new PerspectiveCamera(65, 1, 0.25, 100)
    c.camera.position.y = 2
    c.camera.updateMatrixWorld()
    c.opacity = new Float32Array([0, 1])
    c.view = actorVisibility(c.opacity)
    const house = new Group()
    new Group().add(house)
    c.view.block(house, 1, 0, 2, -7, 7, 7, 4)
    c.performer = new Vector3(0, 1, -18)
  },
  'the wall fades and the camera turns away under a moving light'(c) {
    const draw = (shadow) => {
      c.view.update(c.camera, true, shadow)
      return c.view.draw(c.performer, 3.2)
    }
    const hidden = draw()
    c.opacity[1] = 0.99
    const revealed = draw()
    c.camera.rotation.y = Math.PI
    c.camera.updateMatrixWorld()
    c.draws = [hidden, revealed, draw(), draw({ intersectsSphere: () => true })]
  },
  'skip only the fully concealed or offscreen rig and keep its shadow when needed'(c) {
    assert.deepEqual(c.draws, [false, true, false, true])
  },
  'three adjacent runs of street triangles'(c) {
    c.street = new PlaneGeometry(10, 10, 64, 3)
    c.original = c.street.index.array.slice()
    c.cull = finishNow(stageVisibility(c.street, new Vector3()))
  },
  'the near and far runs remain visible around a hidden middle'(c) {
    c.cull({ intersectsBox: box => box.min.y > 0 || box.max.y < 0 })
  },
  'transfer only the moved run and restore only the overwritten slot at full detail'(c) {
    const { index, drawRange } = c.street
    const stride = 128 * 3
    const moved = [{ start: stride, count: stride }]
    assert.equal(drawRange.count, 2 * stride)
    assert.deepEqual(index.array.slice(stride, 2 * stride), c.original.slice(2 * stride))
    assert.deepEqual(index.updateRanges, moved)
    index.clearUpdateRanges()
    c.cull(null)
    assert.deepEqual(index.array, c.original)
    assert.deepEqual(index.updateRanges, moved)
  },

  'the moon and the player look in different directions'(c) {
    c.sample = buildingFrustum(new PerspectiveCamera(60, 1, .2, 60), { quality: 2, shadow: 2048 })
    c.moon = { intersectsBox: box => box.min.x > 10 }
  },
  'the city checks masonry against both views'(c) {
    const view = c.sample(c.moon)
    c.boxes = [0, 20, -20].map(x =>
      view.intersectsBox(new Box3(new Vector3(x, 0, -6), new Vector3(x + 1, 1, -5))))
    c.fallback = c.sample(null)
  },
  'include each visible or shadow casting section and keep all sections if the shadow view is missing'(c) {
    assert.deepEqual(c.boxes, [true, true, false])
    assert.equal(c.fallback, null)
  },
  'a rare hitch interrupts a hundred intervals with the same graphics settings'(c) {
    let t = 0
    for (let i = 0; i <= 100; i++) {
      if (i) t += i === 55 ? 315 : 16
      const sample = c.profile.frame(t, t)
      c.clock = t + 1
      sample.scene()
      c.clock += 2
      sample.actors()
      c.clock += 3
      sample.effects()
      c.clock += 1
      sample.transforms()
      c.clock += 2
      sample.beginDraw(null)
      c.clock += 4
      sample.endDraw({ render: { calls: 120, triangles: 360000 }, memory: { textures: 35, geometries: 82 } })
      sample.finish(c.clock + 1)
    }
  },
  'distinguish the longest interval from p99 and measure each scene stage without counting a draw twice'(c) {
    const p = c.profile.read()
    assert.deepEqual([p.frame.count, p.frame.p99, p.frame.max, p.hitches250], [100, 16, 315, 1])
    assert.deepEqual([p.world.mean, p.actors.mean, p.effects.mean, p.transforms.mean], [2, 3, 1, 2])
    assert.deepEqual([p.client.mean, p.scene.mean, p.draw.mean], [2, 8, 4])
    assert.deepEqual(p.resources, { calls: 120, triangles: 360000, textures: 35, geometries: 82 })
    assert.equal(p.gpu, null)
  },
  'a late first timestamp precedes a real 266 millisecond gap and a much slower draw'(c) {
    for (const [scheduled, entry, work] of [[0, 250, 3], [266, 266, 3], [282, 532, 90], [640, 640, 5]]) {
      const sample = c.profile.frame(scheduled, entry)
      c.clock = entry
      sample.scene()
      c.clock++
      sample.beginDraw(null)
      c.clock = entry + work
      sample.endDraw()
      sample.finish(c.clock)
    }
  },
  'pair the gap with three milliseconds of game work and 263 milliseconds before the next callback'(c) {
    const p = c.profile.read()
    assert.equal(p.elapsedMs, 390)
    assert.equal(p.frame.max, 266)
    assert.equal(p.hitches250, 1)
    assert.deepEqual(p.worst, { work: 3, draw: 2, after: 263, age: 250, gpu: null })
  },
  'a player starts the local profiler'(c) {
    c.profile = localProfile(() => c.clock)
    c.profile.start()
  },
  'a slow frame and world updates straddle a long menu visit'(c) {
    for (const t of [0, 20, 320, 30320, 30340]) {
      if (t === 30320) c.profile.pause()
      c.profile.received(t)
      const sample = c.profile.frame(t, t)
      c.clock = t + 2
      sample.scene()
      c.clock = t + 7
      sample.beginDraw(null)
      c.clock = t + 15
      sample.endDraw()
      sample.finish(t + 16)
    }
  },
  'the local breakdown excludes the menu and separates client work from scene preparation and drawing'(c) {
    const p = c.profile.read()
    assert.equal(p.elapsedMs, 340)
    assert.equal(p.hitches250, 1)
    assert.equal(p.client.mean, 3)
    assert.equal(p.scene.mean, 5)
    assert.equal(p.draw.mean, 8)
    assert.equal(p.updates.p95, 300)
    assert.equal(p.jitterMs, 280)
    assert.equal(p.gpu, null)
  },
  'a tablet using automatic detail at its lowest scene tier'(c) {
    c.gfx = { mobile: true, adaptive: true, quality: 0.6, preset: 0.75, priority: 'auto' }
    c.buffer = adaptiveBuffer()
  },
  'it holds 23 frames per second for six seconds'({ buffer, gfx }) {
    for (let i = 0; i < 138; i++) buffer.sample(1 / 23, gfx)
  },
  'a slow start settles at twenty frames per second for eight seconds'(c) {
    c.runBuffer = (fps, seconds) => {
      for (let i = 0; i < fps * seconds; i++) c.buffer.sample(1 / fps, c.gfx)
      return c.buffer.quality(c.gfx)
    }
    assert.equal(c.runBuffer(15, 4), .6)
    c.settled = c.runBuffer(20, 8)
  },
  'try the middle resolution and retreat if the extra pixels slow the tablet'(c) {
    assert.equal(c.settled, 2 / 3)
    assert.equal(c.runBuffer(17, 3), .6)
    assert.equal(c.runBuffer(20, 8), .6)
    assert.equal(c.runBuffer(60, 16), .75)
  },
  'keep an intermediate resolution with the emergency scale reserved for heavier load'({ buffer, gfx }) {
    const width = () => Math.floor(1097 * renderScale(buffer.quality(gfx), 1097, 659, 1.75, true))
    assert.equal(width(), 731)
    for (let i = 0; i < 60; i++) buffer.sample(1 / 15, gfx)
    assert.equal(width(), 658)
  },
  'an isolated pause and a sustained slowdown interrupt steady 30 Hz play'(c) {
    const { buffer, gfx } = c
    c.scales = []
    function frame(delta) {
      if (buffer.sample(delta, gfx)) c.scales.push(buffer.quality(gfx))
    }
    for (let i = 0; i < 180; i++) frame(i === 30 ? .8 : 1 / 30)
    c.beforeFight = c.scales.length
    for (let i = 0; i < 90; i++) frame(1 / 15)
    c.afterFight = c.scales.length
    for (let i = 0; i < 600; i++) frame(1 / 30)
  },
  'only sustained pressure softens the image and the Low pixel budget returns in steps'(c) {
    assert.equal(c.beforeFight, 0)
    assert.equal(c.scales[c.afterFight - 1], .6)
    assert.deepEqual(c.scales.slice(c.afterFight), [2 / 3, .75])
  },
  'a returning player behind the shared proxy'(c) {
    c.paths = [
      '/assets/view-Ea84WU90.js',
      '/assets/elf-graphite.webp',
      '/assets/view-Ea84WU90.js?invite=1',
      '/realm-status',
      '/index.html',
    ]
  },
  'the server checks each small response for reuse'(c) {
    c.flags = c.paths.map((path) => cacheableAsset(path, 1024))
  },
  'only the named build chunk can enter the local bundle cache'(c) {
    assert.deepEqual(c.flags, [true, false, false, false, false])
    assert.equal(cacheableAsset(c.paths[0], 1048577), false)
  },
  'a wheel notch and a series of smaller trackpad movements'(c) {
    c.a = { deltaMode: 1, deltaY: 3 }
    c.b = { deltaMode: 0, deltaY: 2 }
  },
  'both inputs cover the same distance'(c) {
    c.d = [wheelZoom(c.a), 48 * wheelZoom(c.b)]
  },
  'both zoom by the same amount without a large jump'(c) {
    assert.ok(Math.abs(c.d[0] - c.d[1]) < 1e-8)
    assert.ok(wheelZoom({ deltaY: 3000 }) <= 0.15)
  },
  'one uneven second of play'(c) {
    c.report = frameReport()
    for (let i = 0; i <= 45; i++) c.report.sample(i * 20, true)
    c.report.sample(1000, true)
  },
  'the player spends a minute in a menu'(c) {
    c.report.sample(1005, false)
    c.report.sample(61000, true)
  },
  'the last game frame is still the slowest sample'(c) {
    assert.deepEqual(c.report.read(), { fps: 46, worst: 100 })
    c.report.reset()
    assert.equal(c.report.read(), null)
  },
  'a mage moving east at six metres per second'(c) {
    c.from = Object.freeze({ x: 0, z: 0 })
    c.track = present({}, c.from, 0, 1 / 60)
  },
  'the browser draws a 20 Hz walk at three refresh rates'(c) {
    c.speeds = []
    for (const fps of [30, 60, 120]) {
      const track = present({}, c.from, 0, 1 / fps)
      for (let i = 1; i <= fps * 3; i++) {
        const time = Math.floor((i * 20) / fps) / 20
        const x = track.x
        present(track, Object.freeze({ x: 6 * time, z: 0 }), time, 1 / fps)
        assert.ok(track.x <= 6 * time && track.x >= x)
        if (i > fps) c.speeds.push([fps, (track.x - x) * fps])
      }
    }
  },
  'each steady stride follows the server without extrapolating'(c) {
    for (const [fps, speed] of c.speeds) assert.ok(Math.abs(speed - 6) < 0.01, fps + ' Hz, ' + speed)
  },
  'a transfer moves the mage across the world'(c) {
    present(c.track, { x: 9000, z: 720 }, 0.05, 1 / 60)
  },
  'the very next frame uses the new location without crossing intervening land'(c) {
    assert.equal(c.track.x, 9000)
    assert.equal(c.track.z, 720)
  },
  'High graphics and automatic resolution'(c) {
    c.g = adaptiveGraphics()
    c.quality = c.g.reset(1.25)
  },
  'rendering continues at 35 frames per second for four seconds'(c) {
    for (let f = 0; f < 140; f++) c.quality = c.g.sample(1 / 35) ?? c.quality
  },
  'reduce the load while keeping the selected ceiling'(c) {
    assert.equal(c.quality, 1)
    for (let f = 0; f < 1800; f++) c.quality = c.g.sample(1 / 60) ?? c.quality
    assert.equal(c.quality, 1.25)
  },
  'a high density phone, iPad and desktop display'(c) {
    c.devices = [
      [844, 390, true],
      [1366, 1024, true],
      [3840, 2160, false],
    ]
  },
  'the display turns from landscape to portrait'(c) {
    c.areas = c.devices.map(([w, h, m]) => [
      w * h * renderScale(1.25, w, h, 3, m) ** 2,
      w * h * renderScale(1.25, h, w, 3, m) ** 2,
    ])
  },
  'each orientation has the same bounded game pixel count'(c) {
    for (const [a, b] of c.areas) {
      assert.equal(a, b)
      assert.ok(a <= 3_400_001)
    }
  },
  'a balanced renderer with a moving sky'(c) {
    c.draw = shadowClock()
  },
  'one second passes at sixty frames per second'(c) {
    c.passes = Array.from({ length: 60 }, (_, i) => c.draw(i / 60, i === 0)).filter(Boolean).length
  },
  'thirty shadow passes suffice and a jump refreshes immediately'(c) {
    assert.equal(c.passes, 30)
    assert.ok(c.draw(0.99, true))
  },
  'a freshly loaded view with no direct light'(c) {
    c.draw = shadowClock()
    c.passes = [c.draw(0, true, false, 0)]
  },
  'totality continues across a camera cut and daylight begins to return'(c) {
    c.passes.push(c.draw(.05, false, false, 0), c.draw(.10, true, false, 0),
      c.draw(.11, false, false, 0), c.draw(.12, false, false, .0001))
  },
  'draw depth only at entry and the cut until the first lit frame refreshes it'(c) {
    assert.deepEqual(c.passes, [true, false, true, false, true])
  },
}

import assert from 'node:assert/strict'
import { preferredLanguage, t } from '../src/i18n/index.js'
import en from '../src/i18n/en/index.js'
import cs from '../src/i18n/cs/index.js'
import { textureJobs, watchAssets, yieldTurn, primeBindings, stageFirstActor } from '../src/render/loading.js'
import { film } from '../src/render/motion/film.js'
import { hallResponse, openOutput } from '../src/audio/sound.js'
import { stagedScene } from '../src/render/slices.js'
import { frostWard, parryBolt, counterPower } from '../src/core/arena.js'
import { groundTiles } from '../src/render/ground-tiles.js'
import { breakableArt } from '../src/render/world/breakable-art.js'
import { Scene } from 'three'
import * as portraits from '../src/render/actors/visages.js'

export const wordsSteps = {
  'a covered entrance with a pending scene compilation'(c) {
    c.events = []
    const link = new Promise(resolve => { c.finish = resolve })
    const clock = { scheduler: { yield: () => Promise.resolve() } }
    c.jobs = textureJobs({ initTexture: t => c.events.push(t.id) }, false, clock)
    const ready = { program: {}, isReady: () => true, getUniforms: () => c.events.push('bindings') }
    c.cover = primeBindings({ info: { programs: [ready] } }, () => true, link, c.jobs)
  },
  async 'the first outfit can be built before the ground is ready'(c) {
    const ground = Promise.withResolvers(), assembled = Promise.withResolvers()
    const work = stageFirstActor(ground.promise, (function* () {
      c.events.push('body')
      yield
      c.events.push('head')
      assembled.resolve()
      return 'mage'
    })()).then(actor => c.events.push(actor))
    try {
      const timer = setTimeout(() => assembled.reject(Error('Outfit blocked by ground')), 2000)
      await assembled.promise.finally(() => clearTimeout(timer))
      c.early = c.events.slice()
    } finally {
      ground.resolve()
      c.finish()
      await Promise.all([work, c.cover])
    }
  },
  'start the outfit immediately and keep it covered until both jobs finish'(c) {
    assert.deepEqual(c.early, ['body', 'head'])
    assert.ok(c.events.includes('mage'))
    assert.ok(c.events.includes('bindings'))
  },
  async 'the ground fails after the outfit is assembled'(c) {
    const ground = Promise.withResolvers()
    const work = stageFirstActor(ground.promise, (function* () {
      c.events.push('assembled')
      setImmediate(() => ground.reject(Error('Missing ground')))
      return { dispose: () => c.events.push('disposed') }
    })())
    await assert.rejects(work, /Missing ground/)
    c.finish()
    await c.cover
  },
  'release the unused outfit exactly once and keep the entry failure'(c) {
    assert.deepEqual(c.events, ['assembled', 'disposed', 'bindings'])
  },
  async 'three distinct full size tiles queue during linking'(c) {
    const jobs = c.jobs
    for (let id = 1; id <= 3; id++)
      jobs.initTexture({ id, isTexture: true, image: { width: 1024, height: 1024 }, userData: { landscapeTile: true } })
    await new Promise(resolve => setImmediate(resolve))
    c.before = c.events.slice()
    c.finish()
    await Promise.all([c.cover, jobs.drain()])
  },
  'allow two full transfers before readiness and finish the third after binding discovery'(c) {
    assert.deepEqual(c.before, [1, 2])
    assert.deepEqual(c.events, [1, 2, 'bindings', 3])
  },
  async 'the driver completes the initial compilation'(c) {
    await yieldTurn()
    await yieldTurn()
    c.events.push('linked')
    c.finish()
    await c.cover
    c.events.push('sign-in')
  },
  'inspect ready bindings before releasing the cover and never during sign-in'(c) {
    assert.deepEqual(c.events, ['linked', 'bindings', 'sign-in'])
  },
  'a browser with message ports and no scheduler yield'(c) {
    c.events = []
    c.clock = {
      MessageChannel: class extends MessageChannel {
        constructor() { super(); c.events.push('task') }
      },
      setTimeout() { throw Error('timer') },
    }
  },
  async 'the entrance yields for the next landscape'(c) {
    await yieldTurn(c.clock)
    c.events.push('build')
  },
  'use one message task before building the landscape'(c) {
    assert.deepEqual(c.events, ['task', 'build'])
  },
  async 'two loading textures are submitted'(c) {
    const jobs = textureJobs({ initTexture() { c.events.push('upload') } }, false, c.clock)
    for (let i = 0; i < 2; i++) jobs.initTexture({ isTexture: true, image: { width: 4, height: 4 } })
    assert.deepEqual(c.events, [])
    await jobs.drain()
  },
  'use separate browser tasks without scheduling timers'(c) {
    assert.deepEqual(c.events, ['task', 'upload', 'task', 'upload'])
  },
  'a new renderer waiting for the common terrain'(c) {
    c.pending = []
    c.sent = []
    c.jobs = textureJobs({ initTexture: map => c.sent.push(map) })
    c.library = groundTiles({ load: (url, ready) => c.pending.push(ready) }, {})
    c.library.start({ mobile: false })
    c.library.warmGround(c.jobs)
  },
  async 'the ceramic batches request their surface and only its normal map arrives'(c) {
    const scene = new Scene()
    breakableArt(scene, () => {}, c.library.surface, c.jobs)
    assert.equal(c.pending.length, 9)
    c.pending[8]({ width: 1024, height: 1024 })
    await c.jobs.drain()
    c.first = c.sent.slice()
    c.jobs.stage(scene)
    await c.jobs.drain()
  },
  'upload the ceramic texture once before the final scene sweep'(c) {
    assert.equal(c.first.length, 1)
    assert.equal(c.first[0], c.library.surface('clay_plaster', true))
    assert.deepEqual(c.sent, c.first)
  },
  async 'just one road texture finishes loading'(c) {
    c.pending[2]({ width: 1024, height: 1024, complete: true, naturalWidth: 1024 })
    await c.jobs.drain()
    c.first = c.sent.slice()
    c.library.warmGround(c.jobs)
    await c.jobs.drain()
  },
  'queue that texture immediately and only once through the final batch'(c) {
    assert.equal(c.first.length, 1)
    assert.equal(c.first[0], c.library.surface('cobblestone_floor_08'))
    assert.deepEqual(c.sent, c.first)
  },
  'a portrait decoder that rejects the face atlas'(c) {
    c.calls = []
    c.image = { width: 1774, height: 887 }
    c.decoder = { async loadAsync(url) { c.calls.push(url); throw Error('unsupported') } }
    c.original = { async loadAsync(url) { c.calls.push(url); return c.image } }
  },
  async 'the entrance asks for the face texture'(c) {
    c.face = await portraits.faceTexture('visages', c.decoder, c.original)
  },
  'use the original face image once without changing its orientation'(c) {
    assert.deepEqual(c.calls, ['./assets/visages.webp', './assets/visages.webp'])
    assert.equal(c.face.image, c.image)
    assert.equal(c.face.flipY, false)
  },
  'a sky material with cloud and flash maps shared by two meshes'(c) {
    c.sent = []
    c.jobs = textureJobs({ initTexture: map => c.sent.push(map) })
    c.sky = [256, 512].map(width => ({ isTexture: true, image: { width, height: width } }))
    c.uniforms = { cloudNoise: { value: c.sky[0] }, flashMap: { value: c.sky[1] } }
  },
  'the two sky maps reach the renderer exactly once'(c) {
    assert.deepEqual(c.sent, c.sky)
  },
  'an audio clock that never confirms suspension'(c) {
    c.events = []
    c.Audio = class {
      constructor(options) {
        this.sinkId = options?.sinkId ?? ''
        c.events.push(this.sinkId.type || 'ordinary')
      }
      suspend() { return new Promise(resolve => { c.release = resolve }) }
      async setSinkId() { c.events.push('late') }
      async close() { c.events.push('close') }
    }
  },
  async 'the entrance reaches its sound setup deadline'(c) {
    const ready = openOutput(c.Audio, 0)
    await new Promise(resolve => setTimeout(resolve, 5))
    c.release()
    await ready
    await Promise.resolve()
  },
  'close the silent device and use the ordinary output once'(c) {
    assert.deepEqual(c.events, ['none', 'close', 'ordinary'])
  },
  'a sound device that can switch outputs while suspended'(c) {
    c.events = []
    c.Audio = class {
      constructor(options) {
        this.sinkId = options?.sinkId ?? ''
        c.events.push(this.sinkId.type)
      }
      async suspend() { c.events.push('hold') }
      async setSinkId(id) {
        c.events.push(id)
        this.sinkId = id
      }
    }
  },
  async 'the entrance requests the normal speakers'(c) {
    const opening = openOutput(c.Audio)
    c.gesture = c.events.slice()
    c.device = await opening
  },
  'open in the gesture and pause the clock before selecting the default output'(c) {
    assert.deepEqual(c.gesture, ['none', 'hold'])
    assert.deepEqual(c.events, ['none', 'hold', ''])
    assert.equal(c.device.sinkId, '')
  },
  'a stereo hall with a counted audio sample rate'(c) {
    c.reads = 0
    c.device = {
      get sampleRate() {
        c.reads++
        return 48000
      },
      createBuffer(count, length, sampleRate) {
        const channels = Array.from({ length: count }, () => new Float32Array(length))
        return { channels, sampleRate, getChannelData: index => channels[index] }
      },
    }
  },
  'the entrance builds its impulse response'(c) {
    c.response = hallResponse(c.device)
  },
  'both channels keep the full duration using one device rate read'(c) {
    assert.equal(c.response.sampleRate, 48000)
    assert.deepEqual(c.response.channels.map(channel => channel.length), [129600, 129600])
    assert.equal(c.reads, 1)
  },
  async 'a cold skin texture for a new view'(c) {
    c.skin = await import('../src/render/actors/dermis.js?entry')
  },
  'the entrance begins preparing the texture and a portrait requests it'(c) {
    const work = c.skin.stageDermis()
    c.first = work.next()
    c.texture = c.skin.dermis()
    c.last = work.next()
  },
  'the entrance yields before completion and reuses the portrait texture'(c) {
    assert.equal(c.first.done, false)
    assert.equal(c.last.done, true)
    assert.ok(c.texture.isDataTexture)
    assert.equal(c.last.value, c.texture)
  },
  'a floating point renderer with enabled reflections and a prepared actor sample'(c) {
    c.calls = []
    c.scene = {}
    c.sampleMesh = {}
    c.target = c.prior = {}
    c.lens = film({
      extensions: { has: () => true },
      getRenderTarget: () => c.target,
      setRenderTarget: target => { c.target = target },
      compile(root) { c.calls.push(root) },
      async compileAsync(root) {
        c.checked ??= []
        c.checked.push(root)
        c.calls.push(root)
      },
    }, { mobile: true, quality: 1 })
  },
  async 'the first scene requests its programs'(c) {
    const camera = {}
    await c.lens.prepareReflections(c.scene, camera, c.sampleMesh)
    c.immediate = c.calls.slice()
    c.restored = c.target === c.prior
    await c.lens.prepare(c.scene, camera)
  },
  'submit the sample without polling and await the complete scene once'(c) {
    assert.equal(c.checked.length, 1)
    assert.equal(c.checked[0], c.scene)
    assert.equal(c.calls[0], c.sampleMesh)
  },
  'prepare the sample first and restore the target before compiling the full scene'(c) {
    assert.equal(c.immediate.length, 1)
    assert.equal(c.immediate[0], c.sampleMesh)
    assert.equal(c.restored, true)
    assert.deepEqual(c.calls, [c.sampleMesh, c.scene])
    assert.equal(c.target, c.prior)
  },
  'two materials sharing one loaded image map'(c) {
    c.sent = []
    c.jobs = textureJobs({ initTexture: (map) => c.sent.push(map) })
    c.map = { isTexture: true, image: { width: 32, height: 32 } }
  },
  async 'both materials enter the upload queue'(c) {
    c.jobs.stage({ traverseVisible(cb) {
      cb({ material: { map: c.map, uniforms: c.uniforms } })
      cb({ material: { normalMap: c.map, uniforms: c.uniforms } })
    } })
    await c.jobs.drain()
  },
  'the driver receives the map once'(c) {
    assert.deepEqual(c.sent, [c.map])
  },
  'a scene manager that became idle once'(c) {
    c.manager = {}
    c.watch = watchAssets(c.manager)
    c.manager.onStart()
    c.manager.onLoad()
  },
  async 'a second batch starts and the view requests readiness'(c) {
    c.manager.onStart()
    c.done = false
    c.ready = c.watch.settled().then(() => {
      c.done = true
    })
    await Promise.resolve()
  },
  async 'the view waits for the second batch to finish'(c) {
    assert.equal(c.done, false)
    c.manager.onLoad()
    await c.ready
    assert.ok(c.done)
    c.watch.release()
  },
  'a staged hall with two building steps'(c) {
    c.steps = []
    c.hall = stagedScene(function* () {
      c.steps.push('floor')
      yield
      c.steps.push('door')
      return { parts: c.steps }
    })
  },
  async 'two previews request it together'(c) {
    await Promise.all([c.hall.prime(), c.hall.prime()])
    c.first = c.hall.finish()
  },
  'they receive the same completed hall'(c) {
    assert.equal(c.first, c.hall.finish())
    assert.deepEqual(c.steps, ['floor', 'door'])
  },
  'the traveller enters after one step'(c) {
    c.hall.prepare().next()
    assert.deepEqual(c.steps, ['floor'])
    c.result = c.hall.finish()
  },
  'the first step is reused and the hall completes'(c) {
    assert.deepEqual(c.result.parts, ['floor', 'door'])
  },
  'a device announcing cs-CZ'(c) {
    c.browser = 'cs-CZ'
  },
  'the player has no language preference'(c) {
    c.language = preferredLanguage(null, c.browser)
  },
  'the gate uses Czech'(c) {
    assert.equal(c.language, 'cs')
  },
  'the player previously chose English'(c) {
    c.language = preferredLanguage('en', c.browser)
  },
  'the gate uses English'(c) {
    assert.equal(c.language, 'en')
  },
  'a player whose name includes a replacement token'(c) {
    c.name = 'Friends $& {name}'
  },
  'a duel invitation includes that name'(c) {
    c.text = t('ring.wait', { name: c.name })
  },
  'the name appears exactly as supplied'(c) {
    assert.ok(c.text.includes(c.name))
  },
  'both language catalogs'(c) {
    c.catalogs = [en, cs]
  },
  'the duel instructions are read in each language'(c) {
    c.pages = c.catalogs.map((book) => book.ring['ring.parry'])
  },
  'both pages name the same three spells'(c) {
    for (const name of ['Frost Nova', 'Arc Bolt', 'Fireball'])
      assert.ok(c.pages.every((page) => page.includes(name)))
  },
  'a duellist who raised Frost Nova at ten seconds'(c) {
    c.hero = { id: 'a', duel: { id: 3, phase: 'fight', peer: 'b' } }
    c.bolt = { owner: 'b', duel: 3, vx: 1, vz: 0 }
    c.events = []
    frostWard(c.hero, 10, c.events)
  },
  'a direct shot arrives just inside the guard'(c) {
    c.caught = parryBolt(c.hero, c.bolt, 10.499, c.events)
  },
  'only the first immediate reply gains half its power again'(c) {
    assert.ok(c.caught)
    assert.equal(counterPower(c.hero, 10, 11, c.events), 15)
    assert.equal(counterPower(c.hero, 10, 11.5, c.events), 10)
  },
  'the shot arrives exactly half a second later'(c) {
    c.caught = parryBolt(c.hero, c.bolt, 10.5, c.events)
  },
  'the guard has expired and the reply is ordinary'(c) {
    assert.equal(c.caught, false)
    assert.equal(counterPower(c.hero, 10, 11, c.events), 10)
  },
}

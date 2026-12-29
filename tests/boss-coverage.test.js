import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceTime, createWorld, join, loadWorld, resumeHero, roomSaveView, saveWorld, step } from '../src/core/sim.js'
import { clock, schedule } from '../src/core/almanac.js'
import { walkable } from '../src/world/land.js'
import { sceneZone } from '../src/server/world-zones.js'
import { CASTLES, DUNGEONS } from '../src/world/places.js'
import { CAVES } from '../src/world/caverns.js'
import { vaults } from '../src/expeditions/vaults/vaults.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { inRift, rifts } from '../src/expeditions/rifts/rifts.js'
import { expeditions, regionKeys } from '../src/expeditions/regions.js'
import { ports } from '../src/expeditions/eirn/eirn-plan.js'
import { stops } from '../src/expeditions/orsava/orsava-plan.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { reeds } from '../src/expeditions/selka/selka-plan.js'
import { bells } from '../src/expeditions/dhoram/dhoram-plan.js'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'

// A single, exactly representable substep lets commands land at a deadline.
const dt = 1 / 64
const nova = { cast: 2, auto: true }
const wardens = w => w.enemies.filter(e => e.kind === 'warden')
const raids = w => w.enemies.filter(e => e.raid)

function world(publicRealm, profile = {}) {
  const w = { ...createWorld(), publicRealm, lootSeed: 41 }
  for (const id of publicRealm ? ['me', 'two', 'three'] : ['me'])
    join(w, id, id, { level: 100, ...profile })
  assert.equal(wardens(w).length, 0)
  return w
}

function place(p, point, offset = 0) {
  Object.assign(p, { x: point.x, z: point.z + offset, safe: 0, combat: 0 })
}

function act(w, point, action, id = 'me') {
  place(w.players[id], point)
  return step(w, { [id]: { action } }, dt)
}

function until(w, time) {
  assert.ok(time >= w.time)
  const events = []
  advanceTime(w, time - w.time, events)
  return events
}

// Model the two checkpoint formats in memory, including the separate party roster.
function reload(w) {
  const party = w.publicRealm
  const checkpoint = party ? roomSaveView(w) : saveWorld(w)
  const copy = loadWorld(JSON.parse(JSON.stringify(checkpoint)), { party })
  assert.ok(copy, 'checkpoint rejected')
  if (party) for (const [id, player] of Object.entries(w.players)) assert.ok(resumeHero(copy, id, player))
  assert.equal(copy.time, w.time)
  assert.equal(copy.publicRealm, party)
  assert.deepEqual(wardens(copy).map(e => [e.id, e.hp]), wardens(w).map(e => [e.id, e.hp]))
  return copy
}

function located(e, name, level, x, z, room = null) {
  assert.ok(e, name)
  assert.deepEqual([e.name, e.level, e.rank, e.home.x, e.home.z], [name, level, 3, x, z])
  assert.equal(sceneZone(e.x, e.z)?.name ?? null, room, name)
  assert.ok(walkable(e.home.x, e.home.z), name)
  assert.equal(e.hp, e.maxHp)
}

// Stage only the last HP. The actual damage, ward, death and reward dispatch run in step.
function finish(w, boss) {
  boss.hp = 1
  for (const p of Object.values(w.players)) {
    place(p, boss, 2)
    p.mp = p.maxMp
    p.cd[2] = 0
  }
  if (w.publicRealm) {
    const blocked = step(w, { me: nova, two: nova }, dt)
    assert.equal(boss.hp, 1, boss.name)
    assert.ok(blocked.some(e => e.messageId === 'notices.raidWard' && e.params.count === 2), boss.name)
  }
  const events = step(w, { [w.publicRealm ? 'three' : 'me']: nova }, dt)
  assert.equal(boss.hp, 0, boss.name)
  assert.ok(!w.enemies.includes(boss))
  return events
}

const calendar = [
  ['Ashwing', 3, 69, -20, 37.5, '08:00'],
  ['Mire Queen', 6, -1, 72, 277.5, '16:00'],
  ['Nightglass', 9, -25, -78, 517.5, '00:00'],
]

for (const publicRealm of [false, true]) {
  const mode = publicRealm ? 'public' : 'solo'
  const period = publicRealm ? 2160 : 720
  for (const [i, [name, level, x, z, at, label]] of calendar.entries()) {
    test(mode + ' · ' + name + ' consumes a surviving slot and returns once after a saved kill', () => {
      let w = world(publicRealm)
      const live = () => w.enemies.filter(e => e.hunt === i)
      until(w, at - dt)
      assert.equal(live().length, 0)
      assert.deepEqual(schedule(w, i), { active: false, seconds: 1 })
      assert.equal(until(w, at).filter(e => e.type === 'hunt' && e.hunt === i).length, 1)
      assert.equal(clock(w).label, label)
      const [boss] = live()
      located(boss, name, level, x, z)
      boss.hp--
      until(w, at + period)
      w = reload(w)
      assert.deepEqual(live().map(e => e.id), [boss.id])
      assert.equal(finish(w, live()[0]).filter(e => e.type === 'hunted').length, 1)
      assert.deepEqual(w.seals, [false, false, false])
      w = reload(w)
      assert.deepEqual(schedule(w, i), { active: false, seconds: period })
      until(w, at + 2 * period - dt)
      assert.equal(live().length, 0)
      until(w, at + 2 * period)
      assert.equal(live().length, 1)
      assert.notEqual(live()[0].id, boss.id)
      located(live()[0], name, level, x, z)
      until(w, at + 10 * period)
      assert.equal(live().length, 1)
    })
  }

  for (const [type, start, level, x, z, size, repeat] of [
    ['road', 157.5, 4, 40, 24, 4, 720],
    ['moon', 427.5, 8, -13, 9, 6, 1440],
    ['moon', 1147.5, 11, 61, 24, 6, 1440],
  ]) {
    test(mode + ' · ' + type + ' Lv ' + level + ' expires after 90 s or stays cleared after victory', () => {
      const w = world(publicRealm)
      until(w, start - dt)
      assert.equal(raids(w).length, 0)
      until(w, start)
      const battle = reload(w)
      assert.equal(raids(w).length, size)
      for (const e of raids(w)) {
        assert.equal(e.raid, type)
        assert.equal(e.level, level)
        assert.notEqual(e.kind, 'warden')
        assert.equal(sceneZone(e.x, e.z), null)
        assert.ok(Math.hypot(e.x - x, e.z - z) < 4)
      }
      until(w, start + 90 - dt)
      assert.equal(raids(w).length, size)
      until(w, start + 90)
      assert.equal(raids(w).length, 0)
      assert.equal(w.vigil, null)
      for (const e of raids(battle)) e.hp = 1
      place(battle.players.me, { x, z })
      step(battle, { me: nova }, dt)
      assert.equal(battle.vigil.outcome, 'won')
      const won = reload(battle)
      until(won, start + 89)
      assert.equal(raids(won).length, 0)
      until(won, start + repeat)
      assert.equal(won.vigil.outcome, 'active')
      assert.deepEqual(raids(won).map(e => e.level), Array(size).fill(level))
    })
  }
}

// The expected first-journey roster is independent of the encounter factories.
// For timed rooms each pair is a station number followed by its cue duration.
const routes = {
  eirn: ['coast', ports, [
    ['Eirn', 'Vessa, the Brine Bride', 20, 2600, -63, 8, 4, null, 14],
  ]],
  orsava: ['sun', stops, [
    ['Kiln of Mirrors', 'The Many-Faced One', 21, 3100, -43, 8, 3, 'kiln'],
    ['The Inverted Court', 'Azra of the Second Sun', 23, 3300, -43, 11, 4, 'court', 14],
  ]],
  norrveil: ['north', beacons, [
    ['The Tilted Abbey', 'The Hollow Cantor', 23, 3800, -45, 9, 3, 'abbey'],
    ['The Black Meridian', 'Hadrun, Eater of Stars', 25, 4000, -45, 15, 4, 'meridian', 10],
  ]],
  selka: ['reed', reeds, [
    ['The Drowned Mill', 'Vessa, the Brine Bride', 27, 4700, -42, 5, 2, 'mill', 5, [[6,6],[7,4]]],
    ['Root Vault', 'Hadrun, Eater of Stars', 31, 4900, -42, 12, 5, 'vault', 6, [[13,5],[14,4],[13,4]]],
  ]],
  dhoram: ['bell', bells, [
    ['The Hanging Choir', 'The Hollow Cantor', 33, 5500, -42, 5, 2, 'choir', 4, [[6,5],[7,3],[6,3]]],
    ['Black Crucible', 'Inara, Heart of the Forge', 37, 5700, -42, 12, 5, 'crucible', 5, [[14,5],[13,4],[14,3]]],
  ]],
  lethra: ['dial', dials, [
    ['Vault of Parallax', 'The Many-Faced One', 39, 6500, -42, 5, 2, 'parallax', 4, [[7,6],[6,4]]],
    ['Crown of Night', 'Azra of the Second Sun', 43, 6700, -42, 12, 5, 'crown', 5, [[14,5],[13,4],[14,3],[13,3]]],
  ]],
  avara: ['line', lines, [
    ['The Sky Gaol', 'Varro the Gaoler', 45, 7400, -42, 5, 2, 'gaol', 5, [[6,6],[7,4]]],
    ['Basilica of Sails', 'Vesper, Bell of Tides', 49, 7600, -42, 12, 5, 'basilica', 5, [[14,5],[13,4],[14,4],[13,3]]],
  ]],
  mireth: ['root', roots, [
    ['The Inverted Grove', 'Liora of the Black Lake', 51, 8300, -42, 5, 2, 'grove', 4, [[6,5],[7,4],[6,3]]],
    ['The Royal Nursery', 'Orren, the Drowned King', 55, 8500, -42, 12, 5, 'nursery', 6, [[13,6],[14,4],[13,3],[14,3]]],
  ]],
  othrys: ['cog', stations, [
    ['The Falling Forge', 'Inara, Heart of the Forge', 57, 9300, -42, 5, 2, 'forge', 5, [[6,5],[7,3],[6,3]]],
    ['The Broken Axis', 'Kharon, the Underking', 61, 9500, -42, 12, 5, 'axis', 6,
      [[13,6],[14,5],[13,4],[14,4],[13,3],[14,3]]],
  ]],
}

test('Each expedition has exactly the surveyed rooms in its own land', () => {
  assert.deepEqual(Object.keys(routes), regionKeys)
  for (const [key, [,, rooms]] of Object.entries(routes)) {
    assert.deepEqual(expeditions.filter(r => r.key === key && (r.zone || key === 'eirn')).map(r => r.name),
      rooms.map(([name]) => name))
  }
})

for (const [key, [verb, points, rooms]] of Object.entries(routes)) {
  const quest = ({ orsava: 'sun', norrveil: 'north' }[key] ?? key) + 'Quest'
  for (const [index, [room, name, level, x, z, altar, stage, slot, window, cues]] of rooms.entries()) {
    for (const publicRealm of [false, true]) {
      test((publicRealm ? 'public' : 'solo') + ' · ' + key + ' · ' + room + ' gates, opening, defeat and replay', () => {
        let w = world(publicRealm)
        const state = (source = w) => slot ? source[key][slot] : source[key]
        const local = () => wardens(w).filter(e => sceneZone(e.x, e.z)?.name === room)
        const use = (i, suffix = '', id) => act(w, points[i], verb + ':' + i + suffix, id)
        // Stage travel and completed communal mechanisms, then check the personal gate.
        if (key === 'orsava') w.orsava.mirrors = [2, 2]
        if (key === 'norrveil') {
          w.norrveil.organ = 3
          w.norrveil.lantern.stand = w.norrveil.lantern.nearest = 2
        }
        w.players.me[quest] = stage - 1
        use(altar)
        assert.equal(wardens(w).length, 0)
        for (const p of Object.values(w.players)) {
          p[quest] = stage
          place(p, points[altar])
        }
        use(altar)
        use(altar)
        assert.equal(wardens(w).length, 1)
        const [boss] = wardens(w)
        located(boss, name, level, x, z, room)
        assert.equal(sceneZone(boss.x, boss.z).key, key)
        if (window) {
          place(w.players.me, boss, 2)
          step(w, { me: nova }, dt)
          assert.equal(boss.hp, boss.maxHp, 'closed phase')
          if (cues) {
            for (const [j, [station, seconds]] of cues.entries()) {
              assert.ok(Math.abs(state().remaining - seconds) < 0.1)
              const responder = j % 2 && publicRealm ? 'two' : 'me'
              use(station, ':' + state().nonce, responder)
            }
            assert.equal(state().phase, 'strike')
          } else if (key === 'eirn') use(9)
          else {
            if (key === 'orsava') use(12)
            for (let i = 0; i < 7; i++) step(w, {}, 1)
          }
          const remaining = state().exposed ?? state().open ?? state().remaining
          assert.ok(Math.abs(remaining - window) < 0.15, 'strike time ' + remaining)
        }
        const snapshot = reload(w)
        assert.deepEqual(state(snapshot), state())
        // Branch the checkpoint. An empty fight has no victory cooldown.
        for (const p of Object.values(snapshot.players)) place(p, { x: 0, z: 0 })
        state(snapshot).alone = 45 - 2 * dt
        step(snapshot, {}, dt)
        assert.equal(wardens(snapshot).length, 1)
        step(snapshot, {}, dt)
        assert.equal(wardens(snapshot).length, 0)
        assert.equal(state(snapshot).fighting, false)
        assert.equal(state(snapshot).until, 0)
        act(snapshot, points[altar], verb + ':' + altar)
        assert.equal(wardens(snapshot).length, 1)
        finish(w, boss)
        assert.equal(w.players.me[quest], stage + 1)
        const delay = (index || key === 'eirn' ? 90 : 60) * (publicRealm ? 4 : 1)
        const due = w.time + delay
        w = reload(w)
        assert.equal(state().until, due)
        // Vessa needs the ring returned before a repeat awakening.
        if (key === 'eirn') use(1)
        until(w, due - 2 * dt)
        use(altar)
        assert.equal(local().length, 0)
        use(altar)
        assert.equal(w.time, due)
        assert.equal(state().run, 2)
        assert.equal(local().length, 1)
        located(local()[0], name, level, x, z, room)
        reload(w)
      })
    }
  }
}

for (const publicRealm of [false, true]) {
  const mode = publicRealm ? 'public' : 'solo'
  test(mode + ' · the last seal calls the Spire and victory resets through the right route', () => {
    let w = world(publicRealm)
    w.seals = [true, true, false]
    const last = w.enemies.find(e => e.site === 2)
    w.enemies = [last]
    last.hp = 1
    place(w.players.me, last, 2)
    step(w, { me: nova }, dt)
    assert.deepEqual(w.seals, [true, true, true])
    located(wardens(w)[0], 'The Warden', 5, 10, -48)
    finish(w, wardens(w)[0])
    w = reload(w)
    assert.equal(w.completed, true)
    assert.equal(w.won, !publicRealm)
    if (publicRealm) {
      const due = w.time + 720
      assert.equal(w.renewal.spire, due)
      until(w, due - dt)
      assert.ok(w.completed)
      until(w, due)
      assert.equal(w.completed, false)
    } else {
      act(w, w.players.me, 'restart')
      assert.equal(w.cycle, 1)
    }
    assert.deepEqual(w.seals, [false, false, false])
    assert.ok(!w.enemies.some(e => e.site === 3))
    for (const site of [0, 1, 2]) assert.ok(w.enemies.some(e => e.site === site))
  })

  for (const [i, d] of DUNGEONS.entries()) {
    test(mode + ' · ' + d.name + ' saves both broken wings and renews all three bosses together', () => {
      let w = world(publicRealm)
      const enter = () => act(w, d, 'enter:' + (CASTLES.length + i))
      const here = () => wardens(w).filter(e => e.dungeon === i)
      const lord = () => here().find(e => e.wing == null)
      enter()
      enter()
      assert.equal(here().length, 3)
      const cx = [760, 850][i]
      const level = [5, 8][i]
      located(lord(), d.boss, level + 1, cx, -62, d.name)
      for (const wing of [0, 1]) {
        const keeper = here().find(e => e.wing === wing)
        located(keeper, d.wings[wing], level, cx + (wing ? 26 : -26), -17, d.name)
        finish(w, keeper)
        w = reload(w)
        assert.deepEqual(lord().wards, [false, wing === 0])
      }
      finish(w, lord())
      w = reload(w)
      assert.equal(w.dungeons[i], true)
      const due = w.time + 480
      until(w, due - dt)
      assert.equal(here().length, 0)
      until(w, due)
      if (!publicRealm) {
        enter()
        assert.equal(here().length, 0)
        w.won = true
        act(w, w.players.me, 'restart')
        enter()
      }
      assert.equal(here().length, 3)
      assert.equal(lord().level, level + (publicRealm ? 1 : 5))
      assert.deepEqual(lord().wards, [true, true])
      assert.equal(w.dungeons[i], false)
    })
  }

  for (const [i, c] of CAVES.entries()) {
    test(mode + ' · ' + c.name + ' restores the guardian only when occupied or revisited', () => {
      let w = world(publicRealm)
      const enter = () => act(w, c, 'grotto:' + i)
      const here = () => wardens(w).filter(e => e.cave === i)
      enter()
      located(here()[0], c.boss, [7, 16][i], [1480, 1570][i], -26, c.name)
      finish(w, here()[0])
      const due = w.time + (publicRealm ? 720 : 180)
      w = reload(w)
      assert.equal(w.caveReturn[i], due)
      until(w, due - dt)
      assert.equal(here().length, 0)
      if (i) for (const p of Object.values(w.players)) place(p, c)
      until(w, due)
      assert.equal(here().length, i ? 0 : 1)
      enter()
      assert.equal(here().length, 1)
    })
  }

  for (const v of vaults) {
    test(mode + ' · ' + v.site + ' requires the ordered ritual and saves the choice stage', () => {
      let w = world(publicRealm)
      if (v.room < CASTLES.length) act(w, CASTLES[v.room], 'enter:' + v.room)
      const use = i => act(w, v.places[i], 'vow:' + i)
      use(4)
      assert.equal(wardens(w).length, 0)
      for (const i of v.order) use(i)
      use(4)
      use(4)
      assert.equal(wardens(w).length, 1)
      located(wardens(w)[0], v.boss, [8, 13, 5][v.i], [580, 670, 940][v.i], -70, v.site)
      finish(w, wardens(w)[0])
      w = reload(w)
      assert.equal(w.players.me.vows[v.i], 6)
      until(w, 720)
      use(4)
      assert.ok(!wardens(w).some(e => e.vault === v.i))
    })
  }

  for (const f of floors) {
    test(mode + ' · ' + f.name + ' needs both seals and resets on empty re-entry', () => {
      let w = world(publicRealm, { depths: (1 << f.i) - 1 })
      const gate = DUNGEONS[Number(f.fire)]
      const enter = () => act(w, gate, 'abyss:' + f.i)
      const bind = i => act(w, f.points[i], 'bind:' + i)
      enter()
      bind(2)
      assert.equal(wardens(w).length, 0)
      // Guards already cleared. Use the actual seal and dais commands.
      w.enemies = w.enemies.filter(e => e.abyss !== f.i)
      bind(0)
      bind(1)
      bind(2)
      const [boss] = wardens(w)
      located(boss, f.boss, [5, 7, 9, 10, 12, 15][f.i], 1800 + 100 * f.i, -136, f.name)
      assert.equal(boss.intro, 4 - dt)
      place(w.players.me, boss, 2)
      step(w, { me: nova }, dt)
      assert.equal(boss.hp, boss.maxHp)
      Object.assign(boss, { act: 2, intro: 0 })
      finish(w, boss)
      const due = w.time + (publicRealm ? 480 : 120)
      w = reload(w)
      assert.ok(w.players.me.depths & (1 << f.i))
      assert.equal(w.abyss[f.i].until, due)
      for (const p of Object.values(w.players)) place(p, gate)
      until(w, due - 2 * dt)
      enter()
      assert.ok(w.abyss[f.i].done)
      enter()
      assert.deepEqual(w.abyss[f.i], { mask: 0, done: false, until: 0 })
    })
  }

  for (const [i, level] of [[0, 1], [1, 7], [2, 14], [2, 100]]) {
    const site = rifts[i]
    test(mode + ' · ' + site.name + ' Lv ' + level + ' spawns only in wave three and saves its cooldown', () => {
      const ascended = level === 100
      let w = world(publicRealm, { riftMarks: ascended ? 4 : 0 })
      const start = () => act(w, site, 'rift:' + i + (ascended ? ':ascend' : ''))
      start()
      for (const wave of [1, 2, 3]) {
        const state = w.rifts[i]
        assert.equal(state.wave, wave)
        assert.equal(state.until, w.time + 2)
        // Combat time advances here. An offline clock jump would pause the opening.
        w.time = state.until - 2 * dt
        step(w, {}, dt)
        assert.ok(!w.enemies.some(e => e.rift === i))
        step(w, {}, dt)
        assert.ok(w.enemies.some(e => e.rift === i))
        if (wave === 3) break
        assert.equal(wardens(w).length, 0)
        w.enemies = w.enemies.filter(e => e.rift !== i)
        step(w, {}, dt)
      }
      const [boss] = wardens(w)
      located(boss, site.boss, level, site.x, site.z - 6)
      const active = reload(w)
      assert.deepEqual(active.rifts[i], w.rifts[i])
      for (const p of Object.values(active.players)) place(p, { x: 0, z: 0 })
      step(active, {}, dt)
      assert.equal(active.rifts[i], null)
      assert.equal(wardens(active).length, 0)
      assert.ok(finish(w, boss).some(e => e.type === 'rift' && e.stage === 'won'))
      const due = w.time + (publicRealm ? 240 : 60)
      w = reload(w)
      assert.equal(w.rifts[i].until, due)
      assert.equal(w.rifts[i].phase, 'cooldown')
      until(w, due - dt)
      assert.ok(w.rifts[i])
      until(w, due)
      assert.equal(w.rifts[i], null)
      start()
      assert.equal(w.rifts[i].wave, 1)
    })
  }
}

test('First journey has 24 Vale and 17 expedition encounters under 29 distinct names', () => {
  const vale = ['The Warden', ...calendar.map(([name]) => name), ...DUNGEONS.flatMap(d => [...d.wings, d.boss]),
    ...[...CAVES, ...vaults, ...floors, ...rifts].map(site => site.boss)]
  const abroad = Object.values(routes).flatMap(([,, rooms]) => rooms.map(([, name]) => name))
  assert.deepEqual([vale.length, abroad.length, new Set([...vale, ...abroad]).size], [24, 17, 29])
})

test('Repeated World Hunt victories keep one boss per slot, including when players spare guards', () => {
  for (const publicRealm of [false, true]) {
    for (const [i, [name,,,, at]] of calendar.entries()) {
      let w = world(publicRealm)
      const counts = []
      for (let n = 0; n < 3; n++) {
        until(w, at + n * (publicRealm ? 2160 : 720))
        const living = wardens(w).filter(e => e.hunt === i)
        assert.equal(living.length, 1)
        const [boss] = living
        for (const p of Object.values(w.players)) {
          place(p, boss, 1.5)
          p.mp = p.maxMp
          p.cd[0] = 0
        }
        // Aim a single Arc Bolt at the boss to leave its two flanks alive.
        const bolt = { cast: 0, ax: boss.x, az: boss.z }
        boss.hp = Math.ceil(boss.maxHp * 0.55) + 1
        step(w, { me: bolt }, 0.05)
        assert.equal(boss.summoned, true)
        boss.hp = 1
        w.players.me.cd[0] = 0
        step(w, Object.fromEntries(Object.keys(w.players).map(id => [id, bolt])), 0.05)
        assert.equal(boss.hp, 0)
        const guards = source => source.enemies.filter(e => e.reinforcement).map(e => e.id)
        const survivors = guards(w)
        w = reload(w)
        assert.deepEqual(guards(w), survivors)
        counts.push(survivors.length)
      }
      assert.deepEqual(counts,[0,0,0],name + (publicRealm ? ' public' : ' solo'))
    }
  }
})

test('Rift entry and participation use the site minimum, Crown mark and live ring radius', () => {
  for (const [site, level, mark, ascended, opens, joinLevel] of [
    [0, 1, 0, false, true, 1], [1, 6, 0, false, false], [1, 7, 0, false, true, 7],
    [2, 13, 0, false, false], [2, 14, 0, false, true, 14], [2, 24, 4, true, false],
    [2, 25, 0, true, false], [2, 25, 4, true, true, 25], [2, 100, 4, true, true, 90],
  ]) {
    const w = world(true, { level, riftMarks: mark })
    const ring = rifts[site]
    act(w, ring, 'rift:' + site + (ascended ? ':ascend' : ''))
    const state = w.rifts[site]
    assert.equal(Boolean(state), opens)
    if (!opens) continue
    const eligible = (level, radius) => inRift({ level, hp: 1, x: ring.x + radius, z: ring.z }, site, state)
    assert.ok(eligible(joinLevel, 14))
    assert.ok(!eligible(joinLevel - 1, 14))
    assert.ok(!eligible(joinLevel, 14.01))
  }
})

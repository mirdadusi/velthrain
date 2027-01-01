import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceTime, createWorld, join, loadWorld } from '../src/core/sim.js'
import { regionalSchedule, regionalSite } from '../src/core/regional-hunts.js'
import { roadPatrols } from '../src/world/road-patrols.js'
import { marches, marchHeight, marchPlan } from '../src/world/marches.js'
import { cameraRig } from '../src/render/camera.js'
import { districts } from '../src/world/boroughs.js'
import { pathTo } from '../src/world/paths.js'
import { atlas } from '../src/client/expansion.js'
import { marchGoal, regionalPoint } from '../src/client/marches.js'
import { huntJournal } from '../src/client/chronicle.js'
import { forkSave, gateArrival, gateWalk, guidedArrival } from './regional-steps.js'
import * as guide from '../src/client/regional-guide.js'

const heading = h => h.land + ' · ' + h.name + ' · Lv. ' + h.level

test('The journal gives both gate times without travelling and local estimates follow the actual guide', () => {
  const w = createWorld(), p = join(w, 'me', 'Moss')
  const book = huntJournal(w, p, false)
  for (const room of marches.slice(1)) {
    const times = [-1, 1].map(side => {
      const seconds = gateWalk(room, side)
      Object.assign(p, { x: room.cx + side * 680, z: room.cz })
      const estimate = guide.regionalApproach(p, regionalSite(room))
      assert.equal(estimate.seconds, Math.ceil(seconds), room.land + ' ' + side)
      const mmss = /Walk ≈ (\d+:\d\d)/.exec(atlas(p,w))?.[1]
      assert.ok(mmss && huntJournal(w,p,false).includes('Walk ≈ ' + mmss))
      const n = Math.ceil(seconds)
      return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    })
    assert.ok(book.includes('West ≈ ' + times[0] + ' · East ≈ ' + times[1]), room.land)
  }
})

test('The previous fork, its journal and the walking target switch together on expiry', () => {
  const w = loadWorld(forkSave()), p = w.players.me, room = marches[1]
  const old = regionalPoint(room, w)
  assert.deepEqual([old.x, old.z], [room.cx + 547, room.cz + 294])
  assert.deepEqual(marchGoal(p, 'regional', w), old)
  assert.ok(atlas(p,w).includes('Old Pearl Road'))
  assert.ok(huntJournal(w,p,false).includes('Last southern fork'))
  advanceTime(w, 397.5 - w.time)
  assert.notEqual(marchGoal(p, 'regional', w).x, old.x)
  assert.deepEqual(regionalPoint(room, w), regionalPoint(room))
  assert.ok(!huntJournal(w,p,false).includes('Last southern fork'))
})

test('Aiming from either gate arrival keeps the camera line to the boss above the terrain', () => {
  for (const room of marches.slice(1)) {
    const site = regionalSite(room)
    const ground = (x, z) => marchHeight(room, x - room.cx, z - room.cz)
    for (const side of [-1, 1]) {
      const p = gateArrival(room, side)
      for (const aspect of [844/390, 390/844, 1340/820]) for (const mode of [0, 1]) {
        const rig = cameraRig()
        rig.orbit(Math.atan2(site.x - p.x, p.z - site.z), 0, true)
        const zoom = aspect < 1 ? 1.13 : 1
        const { eyeX, eyeY, eyeZ } = rig.pose(p.x, ground(p.x, p.z), p.z, zoom, aspect, mode, 0, 0, ground, true)
        const target = ground(site.x, site.z) + 2
        for (let i = 0; i < 32; i++) {
          const t = i / 32
          const height = ground((1-t)*eyeX + t*site.x, (1-t)*eyeZ + t*site.z)
          assert.ok((1-t)*eyeY + t*target > height + .5, room.land)
        }
      }
    }
  }
})

test('All outer villages need advance notice and the clock allows a minute to assemble', t => {
  const times = []
  for (const room of marches.slice(1)) {
    for (const from of marchPlan(room).outposts) {
      const { seconds } = guidedArrival(room, from)
      times.push(seconds)
      const p = { id: from.name, hp: 1, x: room.cx + from.x, z: room.cz + from.z }
      const estimate = guide.regionalApproach(p, regionalSite(room))
      assert.ok(Math.abs(estimate.seconds - seconds) <= 1, room.land + ' ' + from.name)
      const h = regionalSchedule({ time: 0 }).find(h => h.index === room.index)
      const w = { time: 157.5 + 240 * (h.slot + 9) - estimate.seconds - 60 }
      assert.equal(guide.regionalReminder(w, { ...p, hp: 0 }), undefined)
      assert.equal(guide.regionalReminder(w, { ...p, combat: 1 }), undefined)
      const message = guide.regionalReminder(w, p)
      assert.ok(message?.[0].includes(room.land))
      assert.equal(guide.regionalReminder({ time: w.time + 10 }, p), undefined)
    }
  }
  assert.equal(times.length, 56)
  assert.ok(Math.min(...times) > 240)
  t.diagnostic('Uninterrupted outer approaches ' + Math.min(...times) + '–' + Math.max(...times) + ' s')
})

test('The journal follows every appointment, exact deadline and victory without waiting for a visible boss', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  const book = () => huntJournal(w, p, false)
  assert.ok(book().includes('Opens in 2:38'))
  for (let slot = 0; slot < 90; slot++) {
    w.time = 157.5 + 240 * slot
    const rows = regionalSchedule(w)
    const html = book()
    assert.equal(html.match(/data-do="scroll:2:/g)?.length, 3)
    assert.ok(html.includes('Closes in 4:00'), slot)
    for (const row of rows) {
      assert.ok(html.includes(heading(row)), heading(row))
      assert.ok(html.includes('Day ' + row.day + ' · ' + String(row.hour).padStart(2, '0') + ':00'))
    }
    const room = marches[rows[0].index]
    Object.assign(p, { x: room.cx, z: room.cz })
    w.time += 239.99
    assert.ok(atlas(p,w).includes('Closes in 0:01'))
    w.regionalWin = slot
    assert.ok(book().includes('Hunt complete'))
    assert.ok(atlas(p,w).includes('Hunt complete'))
  }
})

test('All patrols and regional walks use distinct keys, safe starting distances and ordinary paths from both gates', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  let patrols = 0, hunts = 0
  for (const room of marches) {
    Object.assign(p, { x: room.cx - 680, z: room.cz })
    const check = (id, point, province) => {
      const goal = marchGoal(p, id)
      assert.ok(goal, room.land + ' ' + id)
      assert.deepEqual([goal.x, goal.z], [point.x, point.z])
      assert.equal(goal.action, undefined)
      assert.ok(goal.range > 9 && goal.range <= 32)
      const key = 'data-do="guide:' + id + '"'
      const html = atlas(p, w, province)
      assert.ok(html.includes(key))
      assert.ok(html.includes(point.name ?? point.place))
      assert.ok(atlas({ ...p, combat: 1 }, w, province).includes(key + ' disabled'))
      for (const side of [-1,1]) {
        const path = pathTo({ x: room.cx + side * 680, z: room.cz }, goal, goal.range)
        assert.ok(path?.length, room.land + ' ' + id)
      }
    }
    if (room.index) {
      check('regional', regionalSite(room), false)
      hunts++
    }
    for (const [i, patrol] of roadPatrols(room).entries()) {
      check('patrol' + i, patrol, patrol.outer)
      patrols++
    }
    assert.equal(marchGoal(p, 'patrol99'), undefined)
  }
  assert.deepEqual([patrols, hunts], [104, 9])
  for (const id of ['regional', 'patrol0']) assert.equal(marchGoal({ x:0, z:0 }, id), undefined)
})

test('Tomb chart reflects local seal count, safe approach, active fight and recovery without showing other rooms', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  for (const room of districts.filter(d => d.crypt)) {
    Object.assign(p, { x: room.cx, z: room.entryZ })
    w.tombs = { [room.index]: { mask: 29 } }
    assert.ok(atlas(p,w).includes('Seals broken · 4/5'))
    w.tombs[room.index] = { mask: 31 }
    assert.ok(atlas(p,w).includes('18 m'))
    w.tombs[room.index] = { mask: 31, active: true }
    assert.ok(atlas(p,w).includes('Guardian awake'))
    w.tombs[room.index] = { due: w.time + 720 }
    assert.ok(atlas(p,w).includes('Fresh kills count in 12:00'))
    w.time += 720
    assert.ok(atlas(p,w).includes('Seals broken · 0/5'))
  }
})

test('Charts mark patrol homes at the matching scale and never borrow a distant boss marker', async t => {
  const { drawMap } = await import('../src/client/chart.js')
  const labels = [], rings = []
  const ctx = new Proxy({
    createImageData: (w,h) => ({ data:new Uint8ClampedArray(w*h*4) }),
    measureText: text => ({ width: text.length * 5.6 }),
    fillText: name => labels.push(name),
    arc(x,y) { this.point = [x,y] },
    stroke() { if (this.strokeStyle === '#ff95b8') rings.push(this.point) },
  }, { get:(obj,key) => obj[key] ?? (() => ctx) })
  const canvas = () => ({ getContext: () => ctx, width: 400 })
  globalThis.document = { createElement:canvas }
  globalThis.matchMedia = () => ({ matches:false })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  const site = regionalSite(marches[1])
  w.enemies = [{ kind:'warden', regional:1, hp:1, x:site.x, z:site.z, name:'Mire Queen' }]
  for (const room of marches) {
    Object.assign(p, { x: room.cx, z: room.cz })
    for (const tab of room.island ? [-1] : [4,3]) {
      rings.length = labels.length = 0
      drawMap(canvas(), w, 'me', true, 0, tab)
      const unit = 200 / (tab === 3 ? room.halfWidth + 260 : 871)
      assert.deepEqual(rings, roadPatrols(room).filter(mark => mark.outer === (tab === 3))
        .map(mark => [200 + (mark.x - room.cx)*unit, 200 + (mark.z - room.cz)*unit]), room.land)
      assert.equal(labels.includes('Mire Queen'), room.index === 1)
      if (room.index > 1 && tab === 4) assert.ok(labels.includes('Regional hunt'))
    }
  }
  const crypt = districts[1]
  Object.assign(p, { x: crypt.cx, z: crypt.entryZ })
  w.enemies.push({ kind:'warden', tomb:0, hp:1, x:crypt.cx, z:-104, name:'The Warden' })
  labels.length = 0
  drawMap(canvas(), w, 'me', true)
  assert.ok(labels.includes('The Warden') && !labels.includes('Mire Queen'))
})

test('Open public panels follow a win and a slot change in place, including the next level for the same site', async t => {
  const { updateRegionalJournal, updateEncounterMap } = await import('../src/client/regional-guide.js')
  const nodes = Object.fromEntries([
    'regionalLead', 'regionalNext', 'regionalTime', 'regionalTimes', 'regionalLocal', 'regionalOpponent', 'tombProgress', 'regionalTrip',
    'regionalWalkLabel', 'regionalPlace', 'regionalEstimate',
  ].map(id => [id, { dataset: {}, parentElement: {} }]))
  globalThis.document = { getElementById: id => nodes[id] }
  t.after(() => { delete globalThis.document })
  const w = { publicRealm: true, time: 157.5 }
  const p = { x: marches[1].cx - 680, z: marches[1].cz, combat: 1 }
  const refresh = () => {
    updateRegionalJournal(w, p)
    updateEncounterMap(w, marches[1], p)
  }
  w.regionalFork = 1
  refresh()
  assert.ok(nodes.regionalPlace.textContent.includes('Last southern fork'))
  assert.ok(nodes.regionalTimes.innerHTML.includes('West ≈ 5:01'))
  assert.ok(nodes.regionalLocal.parentElement.disabled)
  w.regionalFork = null
  p.combat = 0
  refresh()
  assert.ok(nodes.regionalPlace.textContent.includes('Hunt clearing'))
  assert.ok(nodes.regionalTimes.innerHTML.includes('West ≈ 2:31'))
  assert.equal(nodes.regionalEstimate.textContent, 'Walk ≈ 2:31')
  assert.ok(!nodes.regionalLocal.parentElement.disabled)
  assert.equal(nodes.regionalTime.textContent, 'Closes in 4:00')
  assert.equal(nodes.regionalOpponent.textContent, 'Mire Queen · Lv. 17')
  assert.ok(nodes.regionalTimes.innerHTML.includes('Day 1 · 12:00'))
  w.regionalWin = 0
  refresh()
  assert.equal(nodes.regionalTime.textContent, 'Hunt complete')
  assert.ok(nodes.regionalLocal.textContent.endsWith('Hunt complete'))
  assert.ok(nodes.regionalEstimate.textContent.includes('Next in Eirn · Day 4 · 12:00'))
  w.time = 397.5
  refresh()
  assert.ok(nodes.regionalLead.textContent.startsWith('Lethra'))
  assert.ok(nodes.regionalNext.textContent.includes('Orsava'))
  assert.equal(nodes.regionalOpponent.textContent, 'Mire Queen · Lv. 20')
  assert.ok(nodes.regionalLocal.textContent.endsWith('Opens in 32:00'))
  assert.ok(!nodes.regionalTimes.innerHTML.includes('Day 1 · 12:00'))
  w.tombs = { 0: { due: w.time + 0.1 } }
  updateEncounterMap(w, districts[1])
  assert.equal(nodes.tombProgress.textContent, 'Fresh kills count in 0:01')
  w.time += 0.1
  updateEncounterMap(w, districts[1])
  assert.equal(nodes.tombProgress.textContent, 'Seals broken · 0/5')
})

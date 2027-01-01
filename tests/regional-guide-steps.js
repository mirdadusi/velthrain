import assert from 'node:assert/strict'
import { advanceTime, createWorld, join } from '../src/core/sim.js'
import { districts } from '../src/world/boroughs.js'
import { marches } from '../src/world/marches.js'
import { huntJournal } from '../src/client/chronicle.js'
import { atlas } from '../src/client/expansion.js'
import { marchGoal } from '../src/client/marches.js'
import * as guide from '../src/client/regional-guide.js'

export const regionalGuideSteps = {
  'a guide already walking to a restored southern fork'(c) {
    c.p = { x: marches[1].cx - 680, z: marches[1].cz }
    c.world = { time: 160, regionalFork: 1 }
    c.guide = { goal: marchGoal(c.p, 'regional', c.world), pending: true }
  },
  'that attempt retires during the walk'(c) {
    c.world.regionalFork = null
    c.notice = guide.retireForkWalk(c)
  },
  'the old walk stops with directions to reopen the map and the new approach needs no interaction key'(c) {
    assert.equal(c.guide, null)
    assert.ok(c.notice.includes('map'))
    const goal = marchGoal(c.p, 'regional', c.world)
    assert.ok(guide.regionalArrival(c.world, goal).includes('5 m'))
    c.guide = { goal }
    assert.equal(guide.retireForkWalk(c), undefined)
    assert.ok(c.guide)
  },
  'a mage at the western Eirn gate with one minute left'(c) {
    c.w = createWorld()
    c.p = join(c.w, 'me', 'Moss')
    Object.assign(c.p, { x: marches[1].cx - 680, z: marches[1].cz })
    advanceTime(c.w, 337.5)
  },
  'the mage compares the local chart with the journal'(c) {
    c.guides = [atlas(c.p, c.w), huntJournal(c.w, c.p, false)]
  },
  'both show the guided walk and the next Eirn opening alongside the deadline'({ guides }) {
    for (const html of guides) {
      assert.ok(html.includes('Closes in 1:00'))
      assert.ok(html.includes('Walk ≈ 2:31'), 'local walk')
      assert.ok(html.includes('Next in Eirn · Day 4 · 12:00'), 'same-land return')
    }
  },
  'a party preparing on the road to the Lethra hunt'(c) {
    c.w = { ...createWorld(), publicRealm: true }
    c.p = join(c.w, 'me', 'Moss')
    Object.assign(c.p, { x: marches[6].cx - 680, z: marches[6].cz })
  },
  'they wait at the gate through the advance reminder'(c) {
    c.messages = []
    for (const time of [0, 150, 195, 205, 230, 397.5]) {
      c.w.time = time
      const notice = guide.regionalReminder(c.w, c.p)
      if (notice) c.messages.push(notice.join(' '))
    }
  },
  'a single local message gives the walk estimate and the countdown'({ messages }) {
    assert.equal(messages.length, 1)
    assert.ok(messages[0].includes('Lethra') && messages[0].includes('Walk ≈ 2:27') &&
      messages[0].includes('Opens in 3:23'))
  },
  'a fresh public journal at Sanctuary'(c) {
    c.w = { ...createWorld(), publicRealm: true }
    c.p = join(c.w, 'me', 'Moss')
    c.before = huntJournal(c.w, c.p, true)
  },
  'the first regional hunt opens at noon'(c) {
    advanceTime(c.w, 157.5)
    c.hero = structuredClone(c.p)
    c.after = huntJournal(c.w, c.p, true)
  },
  'all nine lands have times and only the three Vale bosses have scroll controls'({ p, hero, before, after }) {
    assert.ok(before.includes('Opens in 2:38'), 'countdown before noon')
    assert.ok(after.includes('Closes in 4:00'), 'four-minute hunt from noon')
    for (const { land, name } of marches.slice(1)) {
      assert.ok(after.includes(land) && after.includes(name), land)
    }
    assert.equal(after.match(/data-do="scroll:2:/g)?.length, 3)
    assert.ok(after.includes('three living mages'))
    assert.deepEqual(p, hero)
  },
  'a traveller beside each western march gate'(c) {
    c.w = createWorld()
    const p = join(c.w, 'me', 'Moss')
    c.visits = marches.map(room => ({ room, p: { ...p, x: room.cx - 680, z: room.cz } }))
  },
  'the traveller reads the encounter guides on the local charts'({ w, visits }) {
    for (const v of visits) v.menu = atlas(Object.freeze(v.p), w)
  },
  'every land identifies patrols and only lands beyond the Vale offer the regional walk'({ visits }) {
    for (const { p, room, menu } of visits) {
      assert.ok(menu.includes('Road patrols') && menu.includes('guide:patrol0'), room.land)
      assert.ok(marchGoal(p, 'patrol0')?.name)
      assert.equal(menu.includes('guide:regional'), room.index !== 0)
      assert.equal(!!marchGoal(p, 'regional'), room.index !== 0)
    }
  },
  'a visitor in each of the twenty crypts'(c) {
    c.w = createWorld()
    const p = join(c.w, 'me', 'Moss')
    c.visits = districts.filter(d => d.crypt).map(d => ({ ...p, x: d.cx, z: d.entryZ }))
  },
  'each visitor opens the local map before fighting'(c) {
    c.menus = c.visits.map(p => atlas(Object.freeze(p), c.w))
  },
  'each map pairs the inner tomb route with a guardian and five intact seals'({ menus }) {
    assert.equal(menus.length, 20)
    for (const menu of menus) {
      assert.ok(menu.includes('guide:ward4') && menu.includes('Inner tomb'))
      assert.ok(menu.includes('The Warden') && menu.includes('Seals broken · 0/5'), 'unbroken seals')
    }
  },
}

import assert from 'node:assert/strict'
import { terrainCache } from '../src/render/terrain-cache.js'
import { finishNow } from '../src/render/slices.js'

export const terrainSteps = {
  async 'a settled terrain patch and an available worker'(c) {
    c.newTiles = []
    c.ground = terrainCache(function* (i, j, data) {
      c.newTiles.push({ i, j, data })
      return {}
    }, () => {}, [], job => Promise.resolve(job))
    for (let frame = 0; frame < 100; frame++) {
      c.ground(0, 0)
      await Promise.resolve()
    }
    c.newTiles.length = 0
  },
  async 'walking brings new ground into the hidden preload ring'(c) {
    for (let frame = 1; frame <= 180; frame++) {
      c.ground(frame * 5.8 / 30, 0)
      await Promise.resolve()
    }
  },
  'the worker prepares the new ground before a local build begins'(c) {
    assert.ok(c.newTiles.length > 0)
    for (const { i, j, data } of c.newTiles) assert.deepEqual(data, { kind: 'tile', i, j })
  },
  'four pending terrain requests under the starting mage'(c) {
    c.jobs = []
    c.tiles = []
    c.patch = terrainCache(
      function* (i, j, data) {
        const tile = { i, j, data }
        c.tiles.push(tile)
        return tile
      },
      () => {},
      [],
      (job, current) => new Promise(resolve => c.jobs.push({ job, current, resolve })),
    )
    c.patch.prefetch(0, 0)
    assert.equal(c.jobs.length, 4)
    c.startup = c.patch.prepare(0, 0)
  },
  async 'a distant landing replaces the expected starting position'(c) {
    c.first = c.jobs.slice()
    finishNow(c.patch.prepare(240, 240))
    for (const ticket of c.first) ticket.resolve({ stale: true })
    await Promise.resolve()
  },
  'only the confirmed landing has ground and the original replies are ignored'(c) {
    assert.equal(c.tiles.length, 4)
    for (const { i, j, visible, data } of c.tiles) {
      assert.ok(visible && [9, 10].includes(i) && [9, 10].includes(j))
      assert.equal(data, undefined)
    }
    for (const ticket of c.first) assert.equal(ticket.current(), false)
  },
  async 'the worker replies between two startup slices'(c) {
    c.startup.next()
    c.local = c.tiles.length
    for (const { resolve, job } of c.jobs) resolve(job)
    await Promise.resolve()
    finishNow(c.startup)
  },
  'all four visible tiles use their worker data without a second build'(c) {
    assert.equal(c.local, 0)
    assert.equal(c.tiles.length, 4)
    for (const { i, j, data, visible } of c.tiles) {
      assert.ok(visible)
      assert.deepEqual(data, { kind: 'tile', i, j })
    }
  },
  'the first live frame arrives before any terrain reply'(c) {
    c.first = c.jobs.slice()
    c.startup.next()
    c.patch(0, 0)
  },
  'the floor is complete immediately and the four late replies lose ownership'(c) {
    for (const { job, current } of c.first) {
      assert.equal(current(), false)
      const floor = c.tiles.filter(t => t.i === job.i && t.j === job.j)
      assert.equal(floor.length, 1)
      assert.ok(floor[0].visible && !floor[0].data)
    }
    assert.ok(c.startup.next().done)
  },
  async 'the mobile session releases its idle terrain and the worker answers late'(c) {
    c.visible = [...c.tiles.values()].filter(tile => tile.visible)
    const outstanding = c.jobs.filter(job => job.current())
    assert.ok(outstanding.length)
    c.patch.trimIdle()
    c.patch.trimIdle()
    for (const job of outstanding) {
      assert.equal(job.current(), false)
      job.resolve(job.job)
    }
    await Promise.resolve()
  },
  'only visible ground survives and returning to the same place refills the reserve'(c) {
    assert.equal(c.tiles.size, c.visible.length)
    assert.ok(c.visible.length)
    for (const tile of c.visible) assert.equal(c.tiles.get(tile.key), tile)
    for (let frame = 0; frame < 250; frame++) c.patch(0, 0)
    assert.equal(c.tiles.size, 32)
    for (const tile of c.visible) assert.equal(c.tiles.get(tile.key), tile)
  },
  'settled ground in Sanctuary and an off-site Veilfall preview'(c) {
    c.jobs = []
    c.tiles = new Map()
    c.patch = terrainCache(
      function* (i, j, data) {
        const tile = { key: i + ',' + j, data }
        c.tiles.set(tile.key, tile)
        return tile
      },
      tile => c.tiles.delete(tile.key),
      [],
      (job, current) => new Promise(resolve => c.jobs.push({ job, current, resolve })),
    )
    for (let frame = 0; frame < 250; frame++) c.patch(0, 0)
    assert.equal(c.tiles.size, 32)
    finishNow(c.patch.prime(26, -139))
  },
  async 'the worker finishes the next terrain samples before the crossing'(c) {
    for (const { resolve, job, current } of c.jobs) if (current()) resolve(job)
    await Promise.resolve()
    c.before = c.tiles.size
    c.patch(26, -139)
  },
  'the first outer tile uses those samples without an extra preview mesh'(c) {
    assert.equal(c.before, 32 + 8)
    const outer = c.tiles.get('-1,-6')
    assert.ok(outer.visible)
    assert.deepEqual(outer.data, { kind: 'tile', i: -1, j: -6 })
  },
}

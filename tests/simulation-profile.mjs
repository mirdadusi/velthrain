// CPU-only. Optional first argument is a trusted local copy of the same
// 0.43 game before the movement change. Never read or write player data.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as current from '../src/core/sim.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { roadPatrols } from '../src/world/road-patrols.js'

const sources = [current]
if (process.argv[2]) sources.unshift(await import(pathToFileURL(resolve(process.argv[2], 'src/core/sim.js'))))
const camps = marches.flatMap(room => {
  const { camps, hunts } = marchPlan(room)
  return [...camps, ...hunts.slice(0, 15)].map(p => ({ x: room.cx + p.x, z: room.cz + p.z }))
})
const patrols = marches.flatMap(roadPatrols)
assert.equal(camps.length, 200)
assert.equal(patrols.length, 104)
const warm = 20, samples = 60
const mean = a => +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(3)
const p95 = a => +a.toSorted((a, b) => a - b)[Math.ceil(0.95 * a.length) - 1].toFixed(3)

function stage(game, mode) {
  const w = Object.assign(game.createWorld(), { publicRealm: true, lootSeed: 9283 })
  const sites = mode === 'patrols' ? [...patrols, ...camps.slice(0, 96)] : camps
  const mages = sites.map((site, i) => {
    const p = game.join(w, 'p' + i, 'Guest' + i, { level: 50 })
    if (mode !== 'sanctuary') Object.assign(p, { x: site.x, z: site.z + 16, safe: 120 })
    return p
  })
  game.step(w, {}, 0.25)
  if (mode !== 'sanctuary' && mode !== 'quiet')
    for (const [i, p] of mages.entries()) p.z = sites[i].z + 5
  return { w, game, initial: w.enemies.length, elapsed: [], enemies: [] }
}

function inspectSave({ game, w }) {
  const mages = Object.values(w.players)
  const encode = [], decode = []
  let json, loaded
  for (let i = 0; i < 10; i++) {
    const start = performance.now()
    json = JSON.stringify(game.roomSaveView(w))
    const middle = performance.now()
    loaded = game.loadWorld(JSON.parse(json), { party: true })
    const end = performance.now()
    assert.ok(loaded)
    if (i >= 2) {
      encode.push(middle - start)
      decode.push(end - middle)
    }
  }
  assert.deepEqual(game.roomSaveView(loaded), JSON.parse(json))
  for (const p of mages) {
    const back = game.resumeHero(loaded, p.id, p)
    assert.deepEqual([back.x, back.z, back.hp, back.kills, back.gold], [p.x, p.z, p.hp, p.kills, p.gold])
  }
  return { bytes: Buffer.byteLength(json), saveMs: mean(encode), loadMs: mean(decode) }
}

for (const mode of ['sanctuary', 'quiet', 'moving', 'arc', 'patrols']) {
  const runs = sources.map(game => stage(game, mode))
  for (let turn = 0; turn < warm + samples; turn++) {
    const inputs = {}
    if (mode === 'arc' || mode === 'patrols')
      for (let i = turn % 10; i < 200; i += 10) inputs['p' + i] = { auto: true, cast: 0 }
    for (const run of turn % 2 ? runs : runs.toReversed()) {
      let ai = 0, last = performance.now()
      const start = last
      run.events = run.game.step(run.w, inputs, 0.05, key => {
        const now = performance.now()
        if (key === 'enemiesMs') ai += now - last
        last = now
      })
      const elapsed = performance.now() - start
      if (turn >= warm) {
        run.elapsed.push(elapsed)
        run.enemies.push(ai)
      }
    }
    if (runs.length > 1) assert.deepEqual(runs[0].events, runs[1].events)
  }
  if (runs.length > 1) {
    assert.deepEqual(runs[0].w, runs[1].w)
    assert.deepEqual(runs[0].game.roomSaveView(runs[0].w), current.roomSaveView(runs[1].w))
  }
  for (const r of runs) console.log(mode, r.game === current ? 'current' : 'previous',
    { foes: r.initial, meanMs: mean(r.elapsed), p95Ms: p95(r.elapsed), enemyMs: mean(r.enemies),
      ...inspectSave(r) })
}

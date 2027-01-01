import assert from 'node:assert/strict'
import test from 'node:test'
import { Sprite, Vector3 } from 'three'
import { forkHint, forkPlace } from '../src/client/fork-guide.js'
import { marchGoal } from '../src/client/marches.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { marchArt } from '../src/render/world/marches.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { followGuide, walkGuide } from '../src/world/paths.js'
import { forkAt } from '../src/world/road-forks.js'
import { roadPatrols } from '../src/world/road-patrols.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const point = (room, p) => ({ x: room.cx + p.x, z: room.cz + p.z })
const hero = (room, p) => ({ ...point(room, p), hp: 120, combat: 0 })

// Independently identify the named branches. There are two at a central
// junction but only one has a patrol. All outer forks have exactly one.
function survey(room) {
  const { roads, trails, circuit, outposts } = marchPlan(room)
  const streets = [roads[0]], marks = new Map()
  function mark(trail, kind, id) {
    marks.set(trail[0], { kind, id, trail, name: trail.at(-1).name })
  }
  for (const [i, patrol] of roadPatrols(room).slice(0, 4).entries())
    mark(trails.find(t => t.at(-1).name === patrol.name), 'patrol', 'patrol' + i)
  for (let i = 0; i < outposts.length; i++) {
    streets.push(circuit[i*4 + 3])
    for (const [j, kind] of ['cart', 'patrol', 'cairn'].entries())
      mark(circuit[i*4 + j], kind, j === 1 ? 'patrol' + (i+4) : 'outer' + (8 + 3*i + j))
  }
  return { streets, marks }
}

test('Outer roads give three choices per leg without adding active patrols', t => {
  const choices = [], patrols = []
  for (const room of marches.filter(m => !m.island)) {
    const [, ...circuit] = survey(room).streets
    let sincePatrol = 0, toFirst
    for (const road of circuit) {
      let segment = 0
      for (let i = 1; i < road.length; i++) {
        const metres = distance(road[i-1], road[i])
        segment += metres
        sincePatrol += metres
        const fork = forkAt(room, point(room, road[i]))
        if (fork || i === road.length - 1) {
          choices.push(segment)
          segment = 0
        }
        if (fork?.kind === 'patrol') {
          if (toFirst === undefined) toFirst = sincePatrol
          else patrols.push(sincePatrol)
          sincePatrol = 0
        }
      }
    }
    patrols.push(sincePatrol + toFirst)
  }
  const extent = a => [a.length, Math.round(Math.min(...a)), Math.round(Math.max(...a))]
  assert.deepEqual(extent(choices), [256, 302, 647])
  assert.deepEqual(extent(patrols), [64, 1426, 2242])
  t.diagnostic('Intervals over 600 m: ' + choices.filter(n => n > 600).length)
})

test('Both directions count down to every marked turn by the road, without changing the guide', () => {
  let signs = 0, bends = 0
  for (const room of marches) {
    const { streets, marks } = survey(room)
    for (const street of streets) for (const path of [street, [...street].reverse()]) {
      const start = hero(room, path[0])
      const guide = walkGuide(start, point(room, path.at(-1)), 1.5, 'Trade')
      for (let i = 0; i < path.length - 1; i++) {
        const p = hero(room, path[i])
        assert.ok(followGuide(p, guide, i * 100))
        const index = path.findIndex((waypoint, k) => k > i && marks.has(waypoint))
        const before = structuredClone(guide)
        const hint = forkHint(p, guide)
        assert.deepEqual(guide, before)
        if (index < 0) {
          assert.equal(hint, '')
          continue
        }
        const mark = marks.get(path[index])
        const type = mark.kind === 'patrol' ? 'Patrol turn' : 'Hunting trail'
        let length = 0
        for (let j = i; j < index; j++) length += distance(path[j], path[j+1])
        if (Math.round(length) !== Math.round(distance(path[i], path[index]))) bends++
        assert.equal(hint, type + ' · ' + mark.name + ' · ' + Math.round(length) + ' m')
        if (index === i+1) signs++
      }
    }
  }
  assert.equal(signs, 464)
  assert.ok(bends > 0)
})

test('Replanning, cancellation, combat and leaving the march retire the previous cue', () => {
  const room = marches[0], road = marchPlan(room).circuit[3]
  const p = hero(room, road[1])
  const guide = walkGuide(p, point(room, road.at(-1)), 1.5, 'Millcross')
  assert.match(forkHint(p, guide), /Barrows · 433 m/)
  assert.equal(forkHint(p, { ...guide, pending: true }), '')
  assert.equal(forkHint({ ...p, combat: 1 }, guide), '')
  assert.equal(forkHint({ ...p, hp: 0 }, guide), '')
  assert.equal(forkHint({ ...p, x: 0 }, guide), '')
  assert.equal(forkHint(p, null), '')
  guide.steps = [point(room, road[0])]
  assert.equal(forkHint(p, guide), '')
})

test('Every trail is optional. Script two seconds of trading or turning at each sign', () => {
  let through = 0, turns = 0
  for (const room of marches) {
    const { streets, marks } = survey(room)
    for (const street of streets) for (const [k, fork] of street.entries()) {
      const mark = marks.get(fork)
      if (!mark) continue
      const here = point(room, fork)
      for (const detour of [false, true]) {
        const w = createWorld()
        const p = Object.assign(join(w, 'me', 'Moss', { kills: 3 }), here)
        const goal = detour ? marchGoal(p, mark.id) : point(room, street.at(-1))
        if (detour) assert.equal(goal.name, mark.name)
        const guide = walkGuide(p, goal, goal.range ?? 1.5, goal.name ?? 'Trade')
        const next = point(room, detour ? mark.trail[1] : street[k+1])
        for (let i = 0; i < 20; i++) {
          const move = followGuide(p, guide, i*100)
          assert.ok(move)
          step(w, { me: move }, .1)
        }
        assert.ok(Math.abs(distance(here, next) - distance(p, next) - 11.6) < .02)
        assert.equal(forkPlace(p), mark.name)
        if (detour) turns++
        else {
          assert.equal(p.hp, p.maxHp)
          assert.equal(p.combat, 0)
          through++
        }
      }
    }
  }
  assert.deepEqual([through, turns], [232, 232])
})

test('Reused local warning meshes point up every trail and release with their landscape', t => {
  const { region } = masonryKit(() => null, () => new Sprite())
  for (const room of marches) {
    const job = stageMasonry(region, make => marchArt(make, room))
    let pass = job.next()
    while (!pass.done) pass = job.next()
    const { group, update, dispose } = pass.value
    const signs = []
    let retired = 0
    group.traverse(mesh => {
      if (!mesh.isMesh || !mesh.name.startsWith('march-fork-')) return
      signs.push(mesh)
      assert.ok(mesh.geometry.index.count / 3 <= 400)
      const xyz = mesh.geometry.attributes.position
      assert.ok(xyz.array.every(Number.isFinite))
      if (room.index === 0) {
        const buffers = [mesh.geometry.index, ...Object.values(mesh.geometry.attributes)]
        const bytes = buffers.reduce((sum, attr) => sum + attr.array.byteLength, 0)
        t.diagnostic(mesh.name + ' ' + mesh.geometry.index.count / 3 + ' triangles, ' + bytes + ' bytes')
      }
      // The pointer is edge-on when seen straight up the trail. Keep a
      // front pennant across the post as well as the long side boards.
      const cloth = []
      for (let i = 0; i < xyz.count; i++) {
        if (xyz.getY(i) > .6 && xyz.getY(i) < 2.4 && xyz.getZ(i) < 7.8) cloth.push(xyz.getX(i))
      }
      assert.ok(Math.max(...cloth) - Math.min(...cloth) >= 1.4)
      assert.ok(!mesh.castShadow && !Array.isArray(mesh.material))
      mesh.geometry.addEventListener('dispose', () => retired++)
    })
    assert.equal(signs.length, room.island ? 1 : 3)
    const visible = () => signs.filter(mesh => mesh.visible && mesh.parent.visible)
    const { marks, streets } = survey(room)
    for (const [fork, mark] of marks) {
      const p = point(room, fork)
      update(0, p)
      assert.deepEqual(visible().map(mesh => mesh.name), ['march-fork-' + mark.kind])
      const mesh = visible()[0]
      const facing = Math.atan2(mark.trail[1].x - fork.x, mark.trail[1].z - fork.z)
      assert.ok(Math.abs(mesh.rotation.y - facing) < 1e-6)
      // The warning itself stays off the seven-metre trading strip, even
      // on tight bends. Only low impressions in the dirt can touch it.
      const street = streets.find(road => road.includes(fork))
      const k = street.indexOf(fork), vertices = mesh.geometry.attributes.position
      mesh.updateMatrix()
      const v = new Vector3()
      for (let i = 0; i < vertices.count; i++) {
        v.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrix)
        if (v.y <= .15) continue
        for (const end of [street[k-1], street[k+1]]) {
          const dx = end.x - fork.x, dz = end.z - fork.z
          const x = v.x - fork.x, z = v.z - fork.z
          const t = Math.max(0, (x*dx + z*dz) / (dx*dx + dz*dz))
          assert.ok(Math.hypot(x - t*dx, z - t*dz) > 3.5, mark.name)
        }
      }
      assert.equal(forkPlace(p), mark.name)
      assert.equal(forkPlace({ ...p, x: p.x + 12 }), mark.name)
      assert.equal(forkPlace({ ...p, x: p.x + 12.01 }), undefined)
      update(1, { ...p, x: p.x + 64 })
      assert.equal(visible().length, 1)
      update(1, { ...p, x: p.x + 65 })
      assert.equal(visible().length, 0)
    }
    dispose()
    dispose()
    assert.equal(retired, signs.length)
  }
})

// Offline constraints and source geometry for the Blender world scenes.
import { readFileSync } from 'node:fs'
import { BUILDINGS, registerHouses } from '../src/world/houses.js'
import { districts, wardPlan } from '../src/world/boroughs.js'
import { necropolis } from '../src/world/necropolis.js'
import { terrainHeight } from '../src/world/terrain.js'
import { finishNow } from '../src/render/slices.js'

const materials = ['stone', 'wood', 'plaster', 'metal', 'roof', 'tile', 'cobble', 'banner', 'cloth', 'dark']
const channels = { day: { sun: .2, sky: .2, mist: .25, dust: .25 }, boss: { orbit: .12, distance: .5, lift: .35 } }
function check(ok, message) {
  if (!ok) throw Error(message)
}
const vector = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
const integer = (x, min, max) => Number.isInteger(x) && x >= min && x <= max

export function guides(name) {
  const match = /^(hall|ward)(0|[1-9]\d?)$/.exec(name)
  const hall = match?.[1] === 'hall'
  const room = match && (hall ? BUILDINGS : districts)[+match[2]]
  check(room, 'Unknown layout')
  const markers = [['Entry', 0, room.entryZ, hall ? 1 : 4]]
  let walls = []
  if (hall) {
    registerHouses(o => {
      if (Math.abs(o.x - room.cx) < 45) walls.push({ ...o, x: o.x - room.cx })
    })
    for (const [x, z, , , label] of room.rects) if (label) markers.push([label, x, z, 0.6])
  } else {
    walls = (room.crypt ? necropolis(room.index) : wardPlan(room)).walls
    if (room.market) {
      markers.push(['Market', room.market.x - room.cx, room.market.z, 5])
      markers.push(['Crypt gate', 0, districts[room.id + 1].z, 3.5])
    }
  }
  return { walls, markers }
}

function layout(name, parts) {
  const { walls, markers } = guides(name)
  check(Array.isArray(parts) && integer(parts.length, 1, 48), 'Use 1–48 modules')
  let lamps = 0
  for (const row of parts) {
    check(Array.isArray(row) && vector(row.slice(1), 8), 'Invalid module')
    const [type, tint, x, y, z, w, h, d, yaw] = row
    check(integer(tint, 0, 0xffffff) && y >= 0 && y <= 18 && Math.abs(yaw) <= 6.284, 'Invalid colour, height or yaw')
    check(Math.abs(x) <= (name.startsWith('hall') ? 40 : 116) && Math.abs(z) <= 116, 'Outside layout')
    if (type === 'light') {
      check(++lamps <= 3 && w >= 1 && w <= 24 && h >= .25 && h <= 2 && !d && !yaw && y >= 2.6, 'Invalid lamp or lamp budget')
      continue
    }
    check(materials.slice(0, 7).includes(type) && w >= .02 && w <= 6 && h >= .01 && h <= 6 && d >= .02 && d <= 6, 'Invalid building part')
    const radius = Math.hypot(w, d) / 2
    const above = y - h / 2 >= 2.6
    const inlay = y - h / 2 >= -0.02 && y + h / 2 <= .035
    const inside = walls.some(o => Math.hypot(
      Math.max(0, Math.abs(x - o.x) + radius - (o.halfX ?? 0)),
      Math.max(0, Math.abs(z - o.z) + radius - (o.halfZ ?? 0))) <= o.r)
    check(above || inlay || inside, 'Keep walkways clear. Use overhead details, floor inlays or an existing blocker.')
    check(markers.every(([, a, b, r]) => Math.hypot(x - a, z - b) > r + radius), 'Keep interaction markers clear')
  }
}

function coordinates(name) {
  const m = /^p(-?\d+)z(-?\d+)$/.exec(name)
  check(m && m.slice(1).every(x => integer(+x, -18, 17) && String(+x) === x), 'Invalid ground tile')
  return [+m[1], +m[2]]
}

function ground(name, rows) {
  const [i, j] = coordinates(name)
  check(Array.isArray(rows) && integer(rows.length, 1, 39 * 39), 'Invalid ground rows')
  let last = -1
  for (const row of rows) {
    check(vector(row, 5), 'Invalid ground point')
    const [k, lift, road, bank, cover] = row
    const col = k % 43, line = Math.floor(k / 43)
    check(k > last && integer(col, 2, 40) && integer(line, 2, 40), 'Protect the two-point border and keep points ordered')
    last = k
    check(Math.abs(lift) <= .025 && Math.abs(road) <= .7 && Math.abs(bank) <= 2 && Math.abs(cover) <= .5, 'Ground paint out of range')
    if (lift) {
      const coord = (tile, n) => Math.fround(Math.fround(n * (24 / 42) - 12) + (24 * tile + 12))
      const y = terrainHeight(coord(i, col), coord(j, line))
      check(Math.abs(y + .42) > .09, 'Protect the waterline')
    }
  }
}

function timeline(name, curves) {
  check(Object.hasOwn(channels, name) && curves && Object.keys(curves).length, 'Unknown timeline')
  for (const [key, keys] of Object.entries(curves)) {
    const limit = channels[name][key]
    check(Number.isFinite(limit) && Array.isArray(keys) && integer(keys.length, 3, 32), 'Use 3–32 keys per supported channel')
    for (const [i, k] of keys.entries()) {
      check(Array.isArray(k) && vector(k.slice(0, 6), 6) && k.length === 7 &&
        ['LINEAR', 'BEZIER'].includes(k[6]) && Math.abs(k[1]) <= limit, 'Invalid ' + key + ' key')
      if (!i) continue
      const a = keys[i - 1]
      check(k[0] - a[0] >= 1, 'Separate keys by at least one frame')
      if (a[6] === 'BEZIER') check(a[4] >= a[0] && a[4] <= k[2] && k[2] <= k[0] &&
        Math.abs(a[5]) <= limit && Math.abs(k[3]) <= limit, 'Keep handles ordered and in range')
    }
    check(keys[0][0] === 0 && keys.at(-1)[0] === 100 && !keys[0][1] && !keys.at(-1)[1], 'Keep timeline endpoints neutral')
  }
}

export function validateWorld(art) {
  for (const [name, tile] of Object.entries(art.tiles ?? {})) {
    check(materials.includes(name) && tile && Object.keys(tile).length === 2, 'Unknown tile')
    if (tile.pixels === null) check(['stone', 'wood', 'plaster', 'roof', 'tile', 'cobble'].includes(name), 'No stock colour map')
    else check(typeof tile.pixels === 'string' && tile.pixels.length === 10924 &&
      Buffer.from(tile.pixels, 'base64').length === 8192 &&
      Buffer.from(tile.pixels, 'base64').toString('base64') === tile.pixels, 'Expected 64×64 RGB565 tile')
    check(vector(tile.uv, 6) && tile.uv.every(v => Math.abs(v) <= 16), 'Invalid UV transform')
    const [a, b, c, d] = tile.uv
    check(Math.abs(a * d - b * c) >= .01, 'Collapsed UV transform')
  }
  for (const [name, rows] of Object.entries(art.grounds ?? {})) ground(name, rows)
  for (const [name, parts] of Object.entries(art.layouts ?? {})) layout(name, parts)
  for (const [name, curves] of Object.entries(art.timelines ?? {})) timeline(name, curves)
}

if (import.meta.main) {
  const { name, curves } = JSON.parse(readFileSync(0))
  if (process.argv[2] === '--layout') console.log(JSON.stringify(guides(name)))
  else if (process.argv[2] === '--camera') {
    // Rehearse the same blend against a fixed incoming orbit in local space.
    if (curves) timeline('boss', curves)
    const { default: edits } = await import('../src/render/art-edits.json', { with: { type: 'json' } })
    edits.timelines = curves ? { boss: curves } : {}
    const { directBoss } = await import('../src/expeditions/abyss/abyss-film.js')
    console.log(JSON.stringify(Array.from({ length: 101 }, (_, i) => {
      const pose = { eyeX: 0, eyeY: 3, eyeZ: 9, fx: 0, fy: 2, fz: 0 }
      directBoss(pose, { intro: 4 - i / 25, x: 0, z: 0 }, 0, 16 / 9)
      return [pose.eyeX, -pose.eyeZ, pose.eyeY, pose.fy]
    })))
  } else {
    const { default: edits } = await import('../src/render/art-edits.json', { with: { type: 'json' } })
    edits.grounds = {}
    const { terrainData, terrainIndices } = await import('../src/render/terrain-data.js')
    const { position, terrain } = finishNow(terrainData(...coordinates(name), false))
    console.log(JSON.stringify({ position: [...position], terrain: [...terrain], index: [...terrainIndices()] }))
  }
}

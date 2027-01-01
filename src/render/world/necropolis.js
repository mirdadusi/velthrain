import { layouts } from './world-art.js'
import { shapes } from '../authored.js'
import { necropolis } from '../../world/necropolis.js'

const { PI, cos, sin } = Math
const iron = 0x38313b, gilt = 0xd2a35d, bone = 0xe7d5ae, basalt = 0x514c56
const sides = [-1, 1]
const palettes = [
  [0x948481, 0x766560, 0xbfb39f],
  [0x7d8f89, 0x666d71, 0xb6c1bd],
  [0x947769, 0x836459, 0xdebf91],
  [0x8c94ad, 0x5e6476, 0xb4c6cc],
  [0x818983, 0x606669, 0xb7bd9f],
  [0x8d808c, 0x665c71, 0xb4a8ba],
  [0x8594a0, 0x666776, 0xb1b5bc],
  [0xa39585, 0x786357, 0xc3ac91],
  [0x748582, 0x516863, 0xaebcaf],
  [0x99949a, 0x67636a, 0xc6b4a6],
]

// The buried wall's inside face is the boundary of the walkable slabs.
// Loculi and small votive lights project less than the hero's clearance.
function gallery(b, edge, stone, trim, tint) {
  const { x, z, halfX, halfZ, nx, nz } = edge
  const run = 2 * Math.max(halfX, halfZ)
  const span = (type, color, along, depth, y, w, h, d) =>
    b.box(type, color, x + along * nz - depth * nx, y, z - along * nx - depth * nz,
      nx ? d : w, h, nx ? w : d)
  b.box('stone', stone, x, 5.2, z, 2 * halfX, 10.6, 2 * halfZ)
  span('stone', trim, 0, 0.53, 0.32, run, 0.5, 0.22)
  span('stone', trim, 0, 0.56, 4.1, run, 0.3, 0.32)
  span('metal', gilt, 0, 0.64, 0.59, run, 0.06, 0.065)
  const count = Math.floor(run / 8)
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count - 0.5) * run
    if ((i + Math.round(x + z)) % 3 === 0) {
      // Narrow lamps between the recesses mark the long straight corridors.
      span('metal', iron, u, 0.56, 2.65, 0.69, 3.2, 0.2)
      span('glow', tint, u, 0.66, 2.7, 0.24, 2.46, 0.17)
      span('metal', gilt, u, 0.64, 3.9, 0.95, 0.17, 0.2)
    } else {
      span('stone', trim, u, 0.52, 2.24, 3.74, 2.48, 0.09)
      span('stone', 0x302a31, u, 0.58, 2.24, 3.38, 2.17, 0.09)
      for (const y of [1.29, 2.32]) {
        span('stone', trim, u, 0.62, y, 3.64, 0.16, 0.31)
        span('tile', basalt, u, 0.66, y + 0.35, 2.64, 0.51, 0.12)
        span('metal', gilt, u, 0.72, y + 0.35, 0.39, 0.27, 0.05)
      }
    }
  }
}

function coffin(b, { x, z }, trim, tint) {
  b.box('stone', basalt, x, 0.21, z, 2, 0.4, 4)
  b.box('tile', trim, x, 0.68, z, 1.6, 0.64, 3.6)
  b.box('stone', bone, x, 1.04, z, 1.84, 0.18, 3.87)
  b.box('tile', basalt, x, 1.17, z, 1.56, 0.16, 3.43)
  for (const s of sides) {
    b.box('metal', gilt, x + s * 0.81, 0.67, z, 0.08, 0.11, 2.98)
    b.box('metal', gilt, x, 1.27, z + s * 1.18, 1.46, 0.08, 0.15)
    b.box('metal', gilt, x + s * 0.65, 1.27, z, 0.04, 0.042, 2.94)
    b.box('metal', gilt, x, 1.29, z + s * 0.76, 0.09, 0.038, 0.87)
    for (const n of [-1, 0, 1]) b.box('metal', gilt, x + 0.845 * s, 0.68, z + n * 0.96, 0.08, 0.32, 0.32, 0, 0, PI / 4)
    for (const v of sides) b.box('stone', trim, x + s * 0.76, 0.64, z + v * 1.64, 0.19, 0.68, 0.19)
  }
  b.box('metal', gilt, x, 1.27, z, 0.66, 0.09, 0.66, PI / 4)
  b.box('glow', tint, x, 1.31, z, 0.36, 0.06, 0.36, PI / 4)
}

// Carved arches span the northbound passages. Their jambs sit inside walls.
// Alternating blocks make each successive rib legible in a shoulder view.
function arch(b, x, z, radius, stone, trim, tint) {
  for (const s of sides) {
    const u = x + s * (radius + 0.24)
    b.box('stone', trim, u, 2.04, z, 0.76, 4.15, 1.23)
    b.box('metal', gilt, u, 3.83, z, 0.93, 0.17, 1.48)
    b.box('glow', tint, u - s * 0.39, 2.23, z, 0.07, 2.19, 0.21)
  }
  const span = PI / 14
  for (let i = 0; i < 14; i++) {
    const angle = span * (i + 0.5)
    b.box('stone', i % 2 ? trim : stone, x + radius * cos(angle), 4 + radius * sin(angle), z,
      span * (radius + 0.22), 0.65, 1.12, 0, angle - PI / 2)
  }
  b.box('metal', gilt, x, radius + 3.98, z, 0.91, 0.88, 1.32)
  b.sphere('glow', tint, x, radius + 3.4, z, 0.24, 0.55, 0.24)
}

// The long illuminated ray always points north, even after a camera turn.
function medallion(b, x, z, radius, petals, tint) {
  b.drum('tile', basalt, x, 0.1, z, radius, radius, 0.036, 24)
  b.drum('metal', gilt, x, 0.12, z, radius * 0.82, radius * 0.82, 0.04, 24)
  b.drum('tile', iron, x, 0.143, z, radius * 0.78, radius * 0.78, 0.032, 24)
  for (let i = 0; i < petals; i++) {
    const a = i * 2 * PI / petals
    const vertex = (r, u) => [
      x + radius * (r * sin(a) + u * cos(a)), 0.174, z + radius * (u * sin(a) - r * cos(a)),
    ]
    const point = vertex(i ? (i % 2 ? 0.55 : 0.73) : 1.06, 0)
    b.face('metal', gilt, [vertex(0, 0), vertex(0.27, 0.082), point])
    b.face('glow', tint, [vertex(0, 0), point, vertex(0.27, -0.082)])
    for (let j = 0; j < 3; j++) {
      const angle = a + j * 2 * PI / (3 * petals)
      b.box('metal', j ? gilt : bone, x + radius * 0.9 * sin(angle), 0.134, z - radius * 0.9 * cos(angle),
        0.08, 0.019, radius * (j ? 0.064 : 0.135), -angle)
    }
  }
  b.drum('metal', gilt, x, 0.172, z, radius * 0.19, radius * 0.19, 0.026, 16)
  b.drum('tile', basalt, x, 0.183, z, radius * 0.16, radius * 0.16, 0.023, 16)
  b.box('glow', tint, x, 0.195, z, 0.126 * radius, 0.013, 0.126 * radius, PI / 4)
}

function royalTomb(b, { x, z }, trim, tint) {
  b.box('stone', basalt, x, 0.22, z, 8, 0.42, 6)
  b.box('stone', trim, x, 0.56, z, 7.6, 0.29, 5.5)
  b.box('tile', bone, x, 1.3, z, 5.4, 1.24, 2.9)
  b.box('metal', gilt, x, 1.93, z, 5.81, 0.11, 3.24)
  b.box('tile', basalt, x, 2.09, z, 5.87, 0.23, 3.32)
  for (let i = -4; i <= 4; i++) {
    b.box('metal', gilt, x + i * 0.56, 1.34, z + 1.47, 0.34, 0.61, 0.1, 0, PI / 4)
    b.box('glow', tint, x + i * 0.56, 1.34, z + 1.53, 0.18, 0.33, 0.09, 0, PI / 4)
  }
  b.box('tile', trim, x, 2.42, z, 3.96, 0.42, 1.56)
  b.sphere('stone', bone, x - 1.69, 2.77, z, 0.49, 0.44, 0.42, true)
  b.drum('metal', gilt, x - 1.73, 2.86, z, 0.49, 0.45, 0.15, 12)
  b.box('metal', gilt, x + 0.52, 2.74, z, 2.97, 0.09, 0.15)
  b.box('metal', gilt, x - 0.6, 2.74, z, 0.15, 0.1, 1.14)
  for (const s of sides) {
    const u = x + 3.22 * s
    b.drum('stone', trim, u, 4.44, z - 1.9, 0.4, 0.61, 8.29, 8)
    b.drum('metal', gilt, u, 8.7, z - 1.9, 0.79, 0.62, 0.85, 8)
    b.beam('stone', trim, u, 8.78, z - 1.9, x, 10.21, z - 1.9, 0.95)
    b.drum('metal', gilt, u, 1.48, z + 1.89, 0.4, 0.24, 1.59, 8)
    b.sphere('glow', tint, u, 2.64, z + 1.89, 0.32, 0.59, 0.32)
    b.light(u, 2.56, z + 1.89, tint, 42, 3.1)
  }
  for (let i = -7; i <= 7; i++) {
    const peak = 6.26 - Math.abs(i) * 0.26
    b.box('metal', i % 2 ? gilt : iron, x + i * 0.35, 5.14, z - 2.2, 0.22, peak, 0.29)
    b.sphere('glow', tint, x + i * 0.35, 5.12 + peak / 2, z - 2.2, 0.11, 0.29, 0.11)
  }
}

export function* cryptArt(b, index, color) {
  const plan = necropolis(index)
  const [stone, floor, trim] = palettes[Math.floor(index / 2) % palettes.length]
  for (const [i, { x, z, halfX, halfZ }] of plan.rects.entries()) {
    // The shared interior shader keeps the floor but cuts away overhead stone.
    b.box('tile', floor, x, -0.5, z, 2 * halfX, 1.2, 2 * halfZ)
    b.box('stone', basalt, x, 10.72, z, 2 * halfX, 0.48, 2 * halfZ)
    if (i % 16 === 15) yield
  }
  for (const [i, edge] of plan.edges.entries()) {
    gallery(b, edge, stone, trim, color)
    if (i % 4 === 3) yield
  }
  for (const f of plan.fixtures) {
    // The map and paving omit solid plinths. Complete the vault over each
    // one so a low camera never sees the sky through a sarcophagus.
    b.box('stone', basalt, f.x, 10.72, f.z, 2 * f.halfX, 0.48, 2 * f.halfZ)
    if (f.halfX === 4) royalTomb(b, f, trim, color)
    else coffin(b, f, trim, color)
    yield
  }

  // South portal and its brass compass are the way back to the district.
  const gate = plan.entryZ + 5.85
  b.box('stone', 0x241d21, 0, 3, gate, 7.6, 6, 0.21)
  for (let i = -6; i <= 6; i++)
    b.box('metal', gilt, i * 0.52, 3, gate - 0.12, 0.13, 6, 0.08)
  medallion(b, 0, plan.entryZ, 3.72, 8, 0xffc674)
  for (const s of sides) {
    b.light(s * 3.56, 2.62, gate - 0.2, 0xffbe61, 28, 2.66)
    b.box('glow', 0xffbe61, s * 3.56, 2.74, gate - 0.15, 0.29, 3.24, 0.12)
  }
  for (const z of [90, 81, -61, -69]) arch(b, 0, z, 6, stone, trim, color)
  for (const [z, split, centre] of [[34, 1, 12], [-30, 2, 10]]) {
    for (const x of index % 3 === split ? [-centre, centre] : [0]) arch(b, x, z, 4, stone, trim, color)
  }
  yield
  medallion(b, 0, 0, 9.84, 12, color)
  for (const { x, z } of plan.camps) {
    medallion(b, x, z, 6.48, 6 + 2 * (index % 4), color)
    // Keep each halo on a stone fixture, away from archways and crossings.
    if (z > -90) for (const s of sides) {
      const u = x ? x + Math.sign(x) * 11 : 13 * s
      const v = z + (x ? s * 10 : 10) - 1.54
      b.drum('metal', gilt, u, 1.54, v, 0.19, 0.09, 0.44, 8)
      b.sphere('glow', color, u, 1.93, v, 0.14, 0.29, 0.14)
      b.light(u, 1.89, v, color, 38, 2.2)
    }
    yield
  }
  if (shapes || layouts) b.finish.pattern = 'ward' + (index * 2 + 1)
  return { ...b.finish(), dispose: b.dispose }
}

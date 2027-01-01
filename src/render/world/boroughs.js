import { layouts } from './world-art.js'
import { shapes } from '../authored.js'
import artValues from '../visual-values.json' with { type: 'json' }
import { wardPlan } from '../../world/boroughs.js'
import { barrel, lantern } from './village.js'

// Roof, limestone, plaster, foreground, distant ridge and evergreen.
export const palettes = [
  [0x6a4240, 0x908278, 0xcbb293, 0x787454, 0x535161, 0x425749],
  [0x415767, 0x8c9393, 0xe0c7a6, 0x88816a, 0x3c535d, 0x365353],
  [0xb96040, 0xba8862, 0xe3b486, 0xc19370, 0x70473c, 0x727249],
  [0xb6c4d2, 0x90929f, 0xb9c7d7, 0xc8d7df, 0x586884, 0x476267],
  [0x396569, 0x82948a, 0xcdc99f, 0x789271, 0x37534c, 0x395e42],
  [0x593557, 0x887575, 0xb29988, 0x826a62, 0x403745, 0x624950],
  [0x497690, 0x879ba6, 0xd5cfbc, 0xa2a693, 0x4c607a, 0x465b56],
  [0xa68249, 0xb39772, 0xebcc94, 0xb49b58, 0x695352, 0x65623e],
  [0x386058, 0x727c69, 0xafa382, 0x58674d, 0x2d4640, 0x234635],
  [0x873f39, 0xb7a69a, 0xd9bb9b, 0xb6a698, 0x614650, 0x534343],
]
const iron = 0x352d35, oak = 0x75462f, brass = 0xdbac64, slate = 0x3d4149
const signs = [-1, 1]

export function roofline(b, lot, palette, tint, n) {
  const { x, z, width: w, depth: d, storeys, style } = lot
  const [tile, stone, plaster] = palette
  const tower = style === 'tower', church = style === 'chapel'
  const h = storeys * (tower || church ? 4.3 : 3.08) + 0.62
  const hw = w / 2, hd = d / 2
  const { box, drum, beam, face } = b
  box('stone', stone, x, 0.51, z, w + 0.16, 1.02, d + 0.16)
  box(tower || church ? 'stone' : 'plaster', tower || church ? stone : plaster,
    x, h * 0.5 + 0.44, z, w, h - 0.88, d)
  box('wood', oak, x, h, z, w + 0.3, 0.35, d + 0.3)
  if (tower) {
    box('stone', stone, x, h - 0.56, z, w + 0.86, 0.74, d + 0.86)
    for (const sign of signs) {
      box('dark', iron, x, h - 2.45, z + sign * hd, 0.38, 1.72, 0.24)
      box('dark', iron, x + sign * hw, h - 2.45, z, 0.24, 1.72, 0.38)
    }
    const spire = 4 + w * 0.56
    drum('roof', tile, x, h + spire / 2, z, 0.14, w * 0.86, spire, 4, Math.PI / 4)
    drum('metal', brass, x, h + spire, z, 0.025, 0.21, 2.32, 6)
    box('cloth', tint, x + 0.9, h + spire + 0.6, z, 1.8, 0.55, 0.07)
    return
  }
  const pitch = church ? 0.83 : 0.49 + 0.08 * (n % 3)
  const ridge = h + hd * pitch
  for (const s of signs) {
    const front = z + s * hd, side = x + s * hw
    box('roof', tile, x, ridge - (hd + 0.71) * pitch / 2, z + s * (hd + 0.71) / 2,
      w + 1.2, 0.28, Math.hypot(1, pitch) * (hd + 0.71), 0, 0, s * Math.atan(pitch))
    face('plaster', plaster, [[side,h, z - hd], [side,ridge,z], [side,h,z + hd]])
    box('wood', oak, side, h / 2, z, 0.26, h, d + 0.24)
    // Split the timberwork back into a stone gable and exposed braces.
    box('stone', stone, side, h / 2, z, 0.29, h * 0.91, d - 0.35)
    for (const a of signs) {
      beam('wood', oak, side + s * 0.18, h, z + a * hd, side + s * 0.18, ridge, z, 0.25)
      box('wood', oak, x + a * hw, h / 2, front, 0.31, h, 0.32)
      box('wood', oak, x + a * w * 0.21, h / 2, front, 0.2, h, 0.19)
      const u = x + a * w * 0.34
      for (let j = 0; j < storeys; j++) {
        const y = 2.18 + j * (church ? 4.1 : 3)
        box('wood', iron, u, y, front, 1.42, 2.01, 0.31)
        box('glow', church ? tint : 0xe98e35, u, y, front, 1.14, 1.7, 0.34)
        box('metal', iron, u, y, front, 0.095, 1.83, 0.41)
        box('metal', iron, u, y + 0.21, front, 1.25, 0.11, 0.41)
        box('stone', stone, u, y - 1, front, 1.75, 0.19, 0.59)
      }
    }
    box('wood', oak, x, 3.38, front, w, 0.29, 0.51)
    box('wood', iron, x, 1.65, front, 2.2, 3.16, 0.24)
    box('wood', oak, x, 1.59, front, 1.9, 2.97, 0.32)
    for (const y of [0.76, 2.52]) box('metal', iron, x, y, front, 1.92, 0.13, 0.36)
    if (church || style === 'hall') {
      box('cloth', tint, x, h - 1.74, front, 1.9, 3.1, 0.46)
      box('metal', brass, x, h - 1.71, front, 1.07, 1.07, 0.53, 0, Math.PI/4)
    }
  }
  box('metal', slate, x, ridge, z, w + 1.4, 0.31, 0.47)
  if (church) {
    drum('stone', stone, x, ridge + 1, z, 2, 2.75, 6.2, 8)
    drum('roof', tile, x, ridge + 9.1, z, 0.08, 3.39, 11, 8)
    drum('metal', brass, x, ridge + 14.5, z, 0.01, 0.3, 3.74, 6)
  } else {
    box('stone', stone, x + w * 0.31, ridge, z + 1, 0.93, 3.45, 1)
    box('stone', iron, x + w * 0.31, ridge + 1.72, z + 1, 1.2, 0.35, 1.3)
  }
}

export function market(b, x, tint, z) {
  for (const a of signs) {
    for (const s of signs) b.box('wood', oak, x + a*2.7, 1.77, z + s*1.4, 0.18, 3.54, 0.18)
    lantern(b, x + a*2.4, 2.79, z + 1.53, true)
  }
  b.box('wood', oak, x, 0.74, z + 0.3, 5.96, 1.3, 2.3)
  b.box('wood', brass, x, 1.41, z + 0.3, 6.1, 0.13, 2.45)
  for (let i = -4; i <= 4; i++) {
    b.box('cloth', i % 2 ? tint : 0xe6d4ad, x + i * 0.73, 3.76, z, 0.73, 0.15, 4.77, 0, 0, 0.25)
    b.drum('glow', i % 3 ? 0xdb663c : tint, x + i * 0.49, 1.7, z + 0.7, 0.08, 0.18, 0.5, 6)
  }
}

// The open north road passes under a double band of ashlar and gilt.
function roadArch(b, z, stone, tint) {
  for (const s of signs) {
    b.box('stone', stone, 5*s, 3, z, 1, 6, 1.4)
    for (const y of [0.42, 4.8, 5.8]) b.box('metal', brass, 5*s, y, z, 1.13, 0.32, 1.55)
    b.box('cloth', tint, 5*s, 3.21, z, 0.77, 2.9, 1.46)
    lantern(b, 5*s, 4.16, z + 1, true)
  }
  for (let i = 0; i < 17; i++) {
    const angle = Math.PI * (i + 0.5) / 17
    for (const r of [5, 4.42]) {
      b.box(r === 5 ? 'stone' : 'metal', r === 5 ? stone : brass,
        Math.cos(angle)*r, 5.7 + Math.sin(angle)*r, z, r*0.192, r === 5 ? 1 : 0.18,
        r === 5 ? 1.4 : 1.58, 0, angle - Math.PI / 2)
    }
  }
  b.box('metal', brass, 0, 10.63, z, 1.63, 1.63, 1.7, 0, Math.PI/4)
  b.box('glow', tint, 0, 10.63, z, 1.03, 1.03, 1.82, 0, Math.PI/4)
}

export function* wardArt(b, room) {
  const plan = wardPlan(room)
  const palette = palettes[room.index >> 1]
  const [, stone,, grass, ridge, pine] = palette
  b.box('plaster', grass, 0, -0.08, 0, 370, 0.3, 310)
  b.box('cobble', stone, 0, -0.03, 0, 120, 0.22, 134)
  for (const {x,z,w,d} of plan.roads) {
    b.box('tile', 0x96897d, x, (w > d ? 0.011 : 0.007), z, w, 0.18, d)
    for (const s of signs) b.box('tile', 0xc0ad8e, x + (d > w ? s*w/2 : 0), 0.094,
      z + (d > w ? 0 : s*d/2), d > w ? 0.35 : w, 0.03, d > w ? d : 0.35)
  }
  for (let n = 0; n < plan.buildings.length; n++) {
    roofline(b, plan.buildings[n], palette, room.tint, n + room.index)
    if (n % 2 === 0) yield
  }
  for (const s of signs) {
    for (const t of signs) {
      b.box('stone', stone, 60*s, 2.58, t*36, 1.4, 5.16, 62)
      b.box('stone', stone, s*32.5, 2.58, 67*t, 55, 5.16, 1.4)
      for (let j = 8; j < 59; j += 3) {
        b.box('stone', stone, s*j, 5.73, t*67, artValues.wallCrown, 1.15, 1.36)
        b.box('stone', stone, s*60, 5.73, t*j, 1.36, 1.15, 1.45)
      }
      lantern(b, t*4.05, 2.68, s*64.71, true)
    }
    b.box('stone', stone, 0, 6.05, 67*s, 9.6, 1.65, 1.3)
    b.box('stone', stone, 60*s, 6.05, 0, 1.3, 1.65, 9.6)
    for (const i of [-1, 1]) {
      b.beam('stone', stone, i * 4, 3.5, 67*s, 0, 6, 67*s, 0.87, 1.18)
      b.beam('stone', stone, 60*s, 3.5, i * 4, 60*s, 6, 0, 0.87, 1.18)
    }
    b.box('stone', ridge, 117*s, 0.97, 0, 2, 1.94, 150)
    b.box('stone', ridge, 0, 0.97, 74*s, 236, 1.94, 2)
  }
  const stall = room.market.x - room.cx
  market(b, stall, room.tint, -8)
  barrel(b, stall + 3.7 * Math.sign(stall), -8, 1.19)
  roadArch(b, -42, stone, room.tint)
  for (const { x, z } of plan.camps) {
    b.drum('cobble', stone, x, 0.07, z, 10, 10, 0.06, 16)
    for (const s of signs) b.box('tile', room.tint, x, 0.11, z + s*7, 12, 0.04, 0.32)
  }
  yield
  for (const { x, z } of plan.trees) {
    const size = 0.8 + (Math.abs(x + z) % 7) * 0.13
    b.drum('wood', oak, x, 2.65, z, 0.22, 0.45, 5.3, 7)
    for (let j = 0; j < 4; j++)
      b.drum('plaster', pine, x, (3.4 + j * 1.46) * size, z, 0.12, (3.7 - 0.55*j) * size, 4.87*size, 9, j)
  }
  for (let j = 0; j < 48; j++) {
    const a = j * Math.PI / 24
    b.sphere('stone', ridge, Math.cos(a)*153, -7, Math.sin(a)*110, 30, 20 + j*71%29, 24)
  }
  if (shapes || layouts) b.finish.pattern = 'ward' + room.id
  return { ...b.finish(), dispose: b.dispose }
}

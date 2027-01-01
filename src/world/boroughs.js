// Append only. Two gates per land, in journey order. Each pair of rooms owns
// two consecutive bands east of the Ring. Never renumber an existing door.
const lands = [
  ['Vale', 0xe9a455, ['Rookhaven', -24, 17, 'Lantern Ward', 'The Wax Sepulchre'],
    ['Alderwick', 74, 33, 'The Star Weald', 'Catacombs of the Lens']],
  ['Eirn', 0x79dace, ['Widow’s Sound', 2600, 40, 'Tallow Quay', 'The Sunken Choir'],
    ['Gullwatch', 2613, 18, 'Breakwater', 'Tombs of the Drift Fleet']],
  ['Orsava', 0xf6a95b, ['Cinder Steps', 2860, 62, 'Kiln Square', 'The Copper Ossuary'],
    ['Veyra', 2860, -49, 'Prism Court', 'Catacombs of Glass']],
  ['Norrveil', 0xb9e8ff, ['Hushwater', 3560, 66, 'The Blue Hearth', 'Tombs of the Soundless'],
    ['Skallvik', 3560, -37, 'Frostwall', 'The Rime Galleries']],
  ['Selka', 0x77deba, ['Reedcross', 4400, 151, 'Rush Market', 'The Reed Barrows'],
    ['Highweir', 4400, -100, 'Lock Ward', 'The Cistern Graves']],
  ['Dhoram', 0xc3a3f6, ['Karstwatch', 5200, 290, 'Bellfounders’ Row', 'The Last Toll'],
    ['Garn Hold', 5200, -158, 'The Chain Court', 'Catacombs of Basalt']],
  ['Lethra', 0x78dbf5, ['Stillglass', 6200, 658, 'The Mirror Walk', 'Tombs of Noon'],
    ['Halion', 6200, -260, 'Dial Square', 'The Eclipse Gallery']],
  ['Avara', 0xe5ca80, ['Kestrel Rise', 7100, 655, 'Kite Market', 'The Long Cairns'],
    ['Tarnholt', 7100, -269, 'The Sail Yard', 'The Hollow Loom']],
  ['Mireth', 0x8dd397, ['Iverfen', 8000, 636, 'The Root Ward', 'The Peat Sepulchre'],
    ['Yewbridge', 8000, -166, 'Millers’ Green', 'The Buried Orchard']],
  ['Othrys', 0xee9473, ['Chalkhaven', 9000, 710, 'Ashlar Square', 'The Chalk Ossuary'],
    ['Redwatch', 9000, -264, 'The Ember Ward', 'Catacombs of the Axis']],
]
const first = 10400, pitch = 300
// Each district owns twenty consecutive hunting slots in a checkpoint.
export const districtBase = 1001, districtSize = 20
export const districts = lands.flatMap(([land, tint, ...towns], i) =>
  towns.flatMap(([settlement, x, z, ward, vault], side) => {
    const index = i * 2 + side, id = index * 2, cx = first + id * pitch
    const base = { index, land, tint, settlement, halfWidth: 122, color: '#' + tint.toString(16), minLevel: 1 + index * 5 }
    const market = { x: cx + (side ? 9 : -9), z: -5, stock: side }
    return [
      { ...base, id, cx, x, z, name: ward, market, entryZ: 66, back: settlement },
      { ...base, id: id + 1, cx: cx + pitch, x: cx, z: -64, name: vault, crypt: true, entryZ: 110, back: ward },
    ]
  }),
)
export function districtAtX(x) {
  if (x < first - 122) return
  const room = districts[Math.round((x - first) / pitch)]
  if (room && Math.abs(x - room.cx) < room.halfWidth) return room
}

export const gateNear = (p, door) => Math.hypot(p.x - door.x, p.z - door.z) <= 3.5
export const gateAtPoint = (p) => {
  const room = districtAtX(p.x)
  if (room) return !room.crypt && gateNear(p, districts[room.id + 1]) ? districts[room.id + 1] : undefined
  return districts.find(d => !d.crypt && Math.abs(p.x - d.x) <= 3.5 && gateNear(p, d))
}
export function localShop(p) {
  const m = districtAtX(p.x)?.market
  return m && (m.x - p.x) ** 2 + (m.z - p.z) ** 2 <= 25 ? m.stock : -1
}
export const wardExit = (p, room) =>
  (room.cx - p.x) ** 2 + (room.entryZ - p.z) ** 2 <= 16
export const gateActions = new Map(districts.map(r => ['cross:' + r.id, r]))

// Facades, streets, chart, pathfinder and physics all use these local plots.
// Alternate keep, cloister and double-row lots. The main axes stay open.
const plans = new Map()
export function wardPlan(room) {
  if (plans.has(room.index)) return plans.get(room.index)
  const buildings = [], walls = [], roads = [], trees = []
  const variant = room.index % 3
  const road = (x, z, w, d) => roads.push({ x, z, w, d })
  const block = (x, z, halfX, halfZ) => walls.push({ x, z, halfX, halfZ, r: 0.06 })
  const house = (x, z, width, depth, storeys, style) => {
    buildings.push({ x, z, width, depth, storeys, style })
    block(x, z, width / 2, depth / 2)
  }
  road(0, 0, 9, 144)
  road(0, 0, 218, 8)
  road(0, 0, 34, 28)
  for (const sign of [-1, 1]) {
    road(0, sign * 36, 118, 5)
    block(sign * 5, -42, 0.5, 0.7)
    road(sign * 33, 0, 5, 120)
    road(sign * 57, 0, 4, 124)
    for (const end of [-1, 1]) {
      const t = (room.index + (sign > 0) + 2 * (end > 0)) % 4
      const x = 20 * sign, z = 24 * end
      if (variant === 1 && end < 0 || !variant && sign === -1) {
        house(x, z, 19, 13, 2, 'hall')
      } else {
        for (const s of [-1, 1]) house(x + 6 * s, z, 9, 11, 1 + Number(t === 2 || s === sign), 'gable')
      }
      house(45 * sign, end * (13 + t), 13, 10, 1 + t % 2, 'gable')
      if (variant !== 2 || sign === end) house(45 * sign, end * 28, 12, 8, 1, 'gable')
      if (t === variant) house(44 * sign, end * 49, 13, 14, 3, 'tower')
      else if (t !== 3) house(44 * sign, end * 49, 13, 10, 1, 'gable')
      if (end < 0 || variant === 1) house(sign * 18, end * 51, 17, 15, 2, 'chapel')
      else house(sign * 15, end * 50, 10, 12, 1, 'gable')
      // Split curtain walls leave one clear road through each arch.
      block(60 * sign, 36 * end, 0.7, 31)
      block(32.5 * sign, 67 * end, 27.5, 0.7)
      for (const [a,b] of [[60,67],[60,6],[6,67]])
        house(a * sign, b * end, 4, 4, a === 60 && b === 67 ? 3 : 2, 'tower')
      for (const [a,b] of [[72,35],[96,53],[107,31],[79,60],[111,62],[68,47]]) {
        const pos = { x: sign * (a + t), z: end * (b + variant * 2) }
        trees.push(pos)
        walls.push({ ...pos, r: 0.43 })
      }
    }
  }
  const stall = room.market.x - room.cx
  block(stall, -7.95, 3.04, 1.49)
  walls.push({ x: stall + 3.7 * Math.sign(stall), z: -8, r: 0.44 })
  const camps = [{x: -91, z: 0}, {x: 91, z: 0}]
  // Side boundaries are beyond the tree line. Edge stones match the floor.
  for (const sign of [-1, 1]) {
    block(117 * sign, 0, 1, 75)
    block(0, 74 * sign, 118, 1)
  }
  const plan = { buildings, walls, roads, trees, camps }
  plans.set(room.index, plan)
  return plan
}

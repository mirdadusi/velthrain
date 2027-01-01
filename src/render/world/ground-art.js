// Shared by the preparation worker and synchronous fallback. Never imported by simulation.
import source from '../art-edits.json' with { type: 'json' }

export const grounds = typeof __VT_GROUNDS__ === 'undefined' ? source.grounds : __VT_GROUNDS__

export function applyGround(rows, position, terrain) {
  if (!rows) return
  for (const [k, lift, road, bank] of rows) {
    position[k * 3 + 1] += lift
    terrain[k * 4] -= road
    terrain[k * 4 + 2] = Math.max(0, terrain[k * 4 + 2] - bank)
    terrain[k * 4 + 3] = position[k * 3 + 1]
  }
}

// Sparse, ordered samples. Only consulted while building cover and river meshes.
export function groundMask(x, z, channel) {
  const i = Math.floor(x / 24), j = Math.floor(z / 24)
  const rows = grounds['p' + i + 'z' + j]
  if (!rows) return 0
  const k = Math.round((z - j * 24) * 1.75) * 43 + Math.round((x - i * 24) * 1.75)
  let a = 0, b = rows.length
  while (a < b) {
    const m = (a + b) >>> 1
    if (rows[m][0] === k) return rows[m][channel]
    if (rows[m][0] < k) a = m + 1
    else b = m
  }
  return 0
}

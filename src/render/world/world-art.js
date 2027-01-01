import source from '../art-edits.json' with { type: 'json' }
import { bakeTimelines } from '../art-sampling.js'
import { unpackTimelines } from '../art-buffers.js'
export { bakeTimelines } from '../art-sampling.js'

export const layouts = typeof __VT_LAYOUTS__ === 'undefined' ? source.layouts : __VT_LAYOUTS__
export const tiles = typeof __VT_TILES__ === 'undefined' ? source.tiles : __VT_TILES__

export const timelines = typeof __VT_TIMELINES__ === 'undefined' ? bakeTimelines(source.timelines) : __VT_TIMELINES__ && unpackTimelines(__VT_TIMELINES__)

export function gain(table, t) {
  if (!table || !(t > 0 && t < 1)) return 0
  const u = t * 100, i = Math.floor(u)
  return table[i] + (table[i + 1] - table[i]) * (u - i)
}

export function decorate(parts, box, light) {
  for (const [type, tint, x, y, z, w, h, d, yaw] of parts) {
    if (type === 'light') light(x, y, z, tint, w, h)
    else box(type, tint, x, y, z, w, h, d, yaw)
  }
}

// Little-endian RGB565 on disk. Expand once for portable sRGB mipmapping.
export function rgba(pixels) {
  const bytes = atob(pixels)
  const out = new Uint8Array(bytes.length * 2)
  for (let i = 0; i < bytes.length; i += 2) {
    const n = bytes.charCodeAt(i) | bytes.charCodeAt(i + 1) << 8
    out[i * 2] = Math.round((n >> 11) * 255 / 31)
    out[i * 2 + 1] = Math.round((n >> 5 & 63) * 255 / 63)
    out[i * 2 + 2] = Math.round((n & 31) * 255 / 31)
    out[i * 2 + 3] = 255
  }
  return out
}

import { stream } from '../../world/grove.js'

export const size = 256
const clamp = v => Math.min(1, Math.max(0, v))

// A worker can contribute only before the first local slice. Never
// hold up entry, replace a live image or retain a second pixel array.
export function requestSurface(job, submit) {
  let current = true, pixels
  submit?.(job, () => current)?.then(result => {
    if (current && result instanceof Uint8Array && result.length === size * size * 4) pixels = result
  })
  return function* take() {
    current = false
    if (!pixels) return yield* surfacePixels(job)
    const ready = pixels
    pixels = undefined
    return ready
  }
}

// Seamless striations. Bark uses the same noise field as the stone, stretched
// along the grain and folded into ridges with deep, dark cracks.
export function* surfacePixels({ wood, grain: strength, green }) {
  const rand = stream(wood ? 10167 : 22388)
  const noise = new Float32Array(65536)
  for (let i = 0; i < noise.length; i++) noise[i] = rand()
  yield
  const lattice = (x, y, w, h) => {
    x *= w
    y *= h
    const ix = Math.floor(x),
      iy = Math.floor(y)
    const a = ix & (w - 1),
      b = (ix + 1) & (w - 1)
    const c = (iy & (h - 1)) * 256,
      d = ((iy + 1) & (h - 1)) * 256
    const fx = x - ix,
      fy = y - iy
    return (
      (noise[c + a] * (1 - fx) + noise[c + b] * fx) * (1 - fy) +
      (noise[d + a] * (1 - fx) + noise[d + b] * fx) * fy
    )
  }
  const pixels = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < size * size; ++i) {
    if (i % 8192 === 0) yield
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    const grain = rand()
    const fissure = lattice(x, y, 4, 8) * 0.6 + lattice(x, y, 16, 16) * 0.28 + lattice(x, y, 64, 32) * 0.12
    const u = x + fissure * (wood ? 0.105 : 0.17)
    const v = y + fissure * 0.07
    const bands = lattice(u, v, 32, wood ? 4 : 32) * 0.65 + lattice(u, v, 128, wood ? 16 : 128) * 0.35
    const grooves = Math.abs(bands - 0.45)
    const crack = clamp((0.07 - grooves) * 14)
    const lichen = clamp((lattice(u, v, 16, 16) * 0.53 + grain * 0.22 + fissure * 0.25 - 0.63) * 7)
    const light = wood
      ? 76 + 60 * bands + strength * grain - 54 * crack - 26 * fissure
      : 68 + 55 * fissure + 33 * bands + strength * grain + 28 * (Math.abs(fissure - 0.56) < 0.015) - 25 * crack
    pixels[i * 4] = light + (wood ? 9 : -5) + 10 * lichen
    pixels[i * 4 + 1] = light + green * lichen
    pixels[i * 4 + 2] = light - (wood ? 13 : 0) - 26 * lichen
    pixels[i * 4 + 3] = 255
  }
  return new Uint8Array(pixels.buffer)
}

// Translation is expressed in fractions of the unscaled viewport.
const limit = zoom => Math.min(4, Math.max(1, zoom))
export function bounded(zoom, x, y) {
  const clip = n => Math.min(0, Math.max(1 - zoom, n))
  return { zoom, x: clip(x), y: clip(y) }
}
export function aim(level, u, v) {
  const zoom = limit(level)
  return bounded(zoom, 0.5 - u * zoom, 0.5 - v * zoom)
}
export function magnify(start, level, u, v) {
  const zoom = limit(level)
  const ratio = zoom / start.zoom
  return bounded(zoom, u - (u - start.x) * ratio, v - (v - start.y) * ratio)
}

import { Sphere } from 'three'

// Only packed XYZ positions without morph targets. Match Three's box
// midpoint and farthest vertex, with bounded work on both passes.
export function* stageBounds(pos, vertices) {
  const sphere = new Sphere()
  if (!pos.length) {
    sphere.radius = 0
    return sphere
  }
  let left = Infinity, bottom = Infinity, back = Infinity
  let right = -Infinity, top = -Infinity, front = -Infinity
  const block = vertices * 3
  for (let start = 0; start < pos.length; start += block) {
    yield
    const end = Math.min(start + block, pos.length)
    for (let i = start; i < end; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2]
      left = Math.min(left, x)
      right = Math.max(right, x)
      bottom = Math.min(bottom, y)
      top = Math.max(top, y)
      back = Math.min(back, z)
      front = Math.max(front, z)
    }
  }
  const center = sphere.center.set((left + right) / 2, (bottom + top) / 2, (back + front) / 2)
  let radius2 = 0
  for (let start = 0; start < pos.length; start += block) {
    yield
    const end = Math.min(start + block, pos.length)
    for (let i = start; i < end; i += 3) {
      const x = pos[i] - center.x, y = pos[i + 1] - center.y, z = pos[i + 2] - center.z
      radius2 = Math.max(radius2, x * x + y * y + z * z)
    }
  }
  sphere.radius = Math.sqrt(radius2)
  return sphere
}

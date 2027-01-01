import { BufferAttribute, BufferGeometry, Mesh, Sphere } from 'three'
import { finishNow } from '../slices.js'
import { stageNormals } from '../vertex-normals.js'

// Keep the grids in the same order as the procedural recipe. Pack each
// vertex once at GPU precision. Until publication these arrays are private.
export function batch(vertexHint = 0, indexHint = 0) {
  let vertices = 0, indices = 0, capacity = 0
  let positions, colors, uv, faces
  function grow(Type, size, previous) {
    const next = new Type(size)
    if (previous) next.set(previous)
    return next
  }
  function reserve(count, elements) {
    if (vertices + count > capacity) {
      capacity = Math.max(vertices + count, capacity ? capacity * 2 : vertexHint || 2048)
      positions = grow(Float32Array, capacity * 3, positions)
      colors = grow(Float32Array, capacity * 3, colors)
      uv = grow(Float32Array, capacity * 2, uv)
    }
    const wide = capacity > 65535
    if (!faces || indices + elements > faces.length || (wide && faces instanceof Uint16Array)) {
      const size = Math.max(indices + elements, faces ? faces.length * 2 : indexHint || capacity * 6)
      faces = grow(wide ? Uint32Array : Uint16Array, size, faces)
    }
  }
  function* rows(n, m, point) {
    reserve((n + 1) * (m + 1), n * m * 6)
    for (let j = 0; j <= m; j++) {
      if (j && j % 6 === 0) yield
      for (let i = 0; i <= n; i++) {
        const [x, y, z, c, u, v, shade = 1] = point(i / n, j / m, i, j)
        const k = vertices++
        positions[3 * k] = x
        positions[3 * k + 1] = y
        positions[3 * k + 2] = z
        colors[3 * k] = c.r * shade
        colors[3 * k + 1] = c.g * shade
        colors[3 * k + 2] = c.b * shade
        uv[2 * k] = u ?? i / n
        uv[2 * k + 1] = v ?? j / m
        if (i < n && j < m) {
          faces[indices++] = k
          faces[indices++] = k + 1
          faces[indices++] = k + n + 1
          faces[indices++] = k + n + 1
          faces[indices++] = k + 1
          faces[indices++] = k + n + 2
        }
      }
    }
  }
  function grid(n, m, point) {
    finishNow(rows(n, m, point))
  }
  function* finish(group, mat) {
    const geo = new BufferGeometry()
    const index = vertices <= 65535 && faces instanceof Uint32Array
      ? new Uint16Array(faces.subarray(0, indices))
      : indices === faces.length ? faces : faces.slice(0, indices)
    geo.setIndex(new BufferAttribute(index, 1))
    const clip = (a, width) => new BufferAttribute(vertices === capacity ? a : a.slice(0, vertices * width), width)
    geo.setAttribute('position', clip(positions, 3))
    geo.setAttribute('uv', clip(uv, 2))
    geo.setAttribute('color', clip(colors, 3))
    positions = colors = uv = faces = undefined
    vertices = indices = capacity = 0
    yield
    yield* stageNormals(geo)
    yield
    geo.boundingSphere = yield* bounds(geo.attributes.position.array)
    const mesh = new Mesh(geo, mat)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  return { grid, rows, finish }
}

// The chamber has packed XYZ coordinates and no morph targets. Match
// Three's box midpoint and farthest vertex, with bounded work per turn.
function* bounds(pos) {
  const sphere = new Sphere()
  let left = Infinity, bottom = Infinity, back = Infinity
  let right = -Infinity, top = -Infinity, front = -Infinity
  const block = 8192 * 3
  for (let start = 0; start < pos.length; start += block) {
    if (start) yield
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

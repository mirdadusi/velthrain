import { BufferAttribute, BufferGeometry, Mesh } from 'three'
import { stageBounds } from '../packed-bounds.js'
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
    geo.boundingSphere = yield* stageBounds(geo.attributes.position.array, 8192)
    const mesh = new Mesh(geo, mat)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  return { grid, rows, finish }
}

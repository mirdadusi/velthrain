import { BoxGeometry, BufferAttribute, Color, InstancedMesh, Matrix4 } from 'three'

// Only replace a complete, otherwise new material batch. Preserve projected UVs
// by accepting whole-tile translations and unchanged orientation. Native bind
// studies retain every vertex so later corrections can opt out of instancing.
export function repeatedBoxes(rows, scale, existing, corrected) {
  const [type, , x, y, z, w, h, d] = rows[0]
  if (rows.length < 4 || corrected || existing.has(type)) return
  const aligned = delta => Math.abs(delta / scale - Math.round(delta / scale)) < 1e-7
  for (const [kind, , a, b, c, width, height, depth, yaw] of rows) {
    if (kind !== type || yaw || b - height / 2 < 2.6 || width !== w || height !== h || depth !== d ||
        !aligned(a - x) || !aligned(b - y) || !aligned(c - z)) return
  }

  const geometry = new BoxGeometry(w, h, d)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const top = Math.abs(normal.getY(i)) > .8
    const a = position.getX(i) + x, b = position.getY(i) + y, c = position.getZ(i) + z
    uv.setXY(i, (Math.abs(normal.getX(i)) > .8 || (type === 'roof' && top) ? c : a) / scale,
      (top ? (type === 'roof' ? a : -c) : b) / scale)
  }
  geometry.setAttribute('plot', new BufferAttribute(new Uint8Array(position.count), 1))
  geometry.setAttribute('color', new BufferAttribute(new Uint8Array(position.count * 3).fill(255), 3, true))
  const mesh = new InstancedMesh(geometry, null, rows.length)
  const matrix = new Matrix4(), color = new Color()
  for (const [i, [, tint, a, b, c]] of rows.entries()) {
    mesh.setMatrixAt(i, matrix.makeTranslation(a, b, c))
    const light = .98 + Math.sin(7 * a + b + c * 2.7) * .064
    color.set(tint)
    const channel = v => Math.min(255, Math.round(255 * light * v)) / 255
    color.setRGB(channel(color.r), channel(color.g), channel(color.b))
    mesh.setColorAt(i, color)
  }
  mesh.name = type
  mesh.castShadow = mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  return mesh
}

export function instanceLayout(parts, pattern, buckets, maps, shapes, tiles, material, own, group, box, light) {
  const sets = new Map()
  for (const row of parts) {
    const type = row[0]
    if (type === 'light') {
      light(row[2], row[3], row[4], row[1], row[5], row[6])
      continue
    }
    if (!sets.has(type)) sets.set(type, [])
    sets.get(type).push(row)
  }
  for (const [type, rows] of sets) {
    const mesh = repeatedBoxes(rows, maps[type][1], buckets, tiles?.[type] || shapes?.[pattern + '-' + type])
    if (!mesh) {
      for (const row of rows) box(...row)
      continue
    }
    own(mesh.geometry)
    own(mesh)
    mesh.material = material(type)
    group.add(mesh)
  }
}

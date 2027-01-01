import { expressions } from './character-art.js'
import { compactSkin } from './patch-index.js'

// Active meshes can share a suit across actors and renderers. Only the
// *last* release puts its buffers in the idle list. Re-equipping it removes
// it from the list before the previous outfit can trigger an eviction.
export function patternCache(limit = 16 * 1024 * 1024) {
  const shapes = new Map()
  const records = new WeakMap()
  const owners = new WeakMap()
  const idle = new Map()
  const recent = new Map()
  let bytes = 0

  // Only a builder about to attach a pattern can reclaim it. The weak
  // metadata survives exactly as long as its geometry, including compact LOD.
  function get(key) {
    const active = shapes.get(key)
    if (active || !recent.size) return active
    const ref = recent.get(key)
    if (!ref) return
    recent.delete(key)
    const geometry = ref.deref()
    if (geometry) shapes.set(key, geometry)
    return geometry
  }

  function set(key, geometry, patches = []) {
    let size = geometry.index.array.byteLength
    for (const attr of Object.values(geometry.attributes)) size += attr.array.byteLength
    if (expressions && geometry.morphAttributes.position)
      for (const a of geometry.morphAttributes.position) size += a.array.byteLength
    if (recent.size) recent.delete(key)
    shapes.set(key, geometry)
    const grid = new Uint16Array(patches)
    records.set(geometry, { key, size: size + grid.byteLength, grid, users: 0 })
  }

  function release(mesh) {
    const geometry = owners.get(mesh)
    if (!geometry) return
    owners.delete(mesh)
    const record = records.get(geometry)
    if (--record.users) return
    idle.set(geometry, record)
    bytes += record.size
    evict(limit, false)
  }

  function evict(target, remember) {
    while (bytes > target) {
      const [old, entry] = idle.entries().next().value
      idle.delete(old)
      shapes.delete(entry.key)
      // Dispose both GPU views even on a quick return. Keep no strong
      // reference to their arrays and no history of ordinary LRU eviction.
      if (remember) {
        if (recent.size === 8) recent.delete(recent.keys().next().value)
        recent.set(entry.key, new WeakRef(old))
      } else records.delete(old)
      bytes -= entry.size
      entry.compact?.dispose()
      old.dispose()
    }
  }

  function trimIdle() {
    evict(0, typeof WeakRef === 'function')
  }

  // Ownership stays with the original geometry. A portrait and two mages
  // can share the same vertex buffers without changing each other's LOD.
  function display(mesh, constrained) {
    const original = owners.get(mesh)
    if (!constrained) {
      mesh.geometry = original
      return
    }
    const entry = records.get(original)
    if (!entry.compact) {
      if (!entry.grid.length) return
      entry.compact = compactSkin(original, entry.grid)
      entry.size += entry.compact.index.array.byteLength - entry.grid.byteLength
      entry.grid = null
    }
    mesh.geometry = entry.compact
  }

  function attach(mesh, geometry = mesh.geometry) {
    if (owners.get(mesh) === geometry) return
    const record = records.get(geometry)
    record.users++
    if (idle.delete(geometry)) bytes -= record.size
    release(mesh)
    owners.set(mesh, geometry)
    mesh.geometry = geometry
  }
  return { has: (key) => shapes.has(key), get, set, attach, release, display, trimIdle }
}

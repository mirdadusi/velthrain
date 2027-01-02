import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector4 } from 'three'
import { mountainBelt, stageMountainBelt, stageMountainWindow } from '../src/render/world/escarpment.js'
import { finishNow } from '../src/render/slices.js'
import { LIMIT } from '../src/world/geography.js'

test('one touch draw covers every potentially visible mountain triangle even across north', () => {
  const mesh = mountainBelt(true)
  const original = mesh.index.array
  const select = finishNow(stageMountainWindow(mesh))
  const index = mesh.index
  const camera = new PerspectiveCamera(55, 1, .1, 50)
  const clip = new Matrix4(), point = new Vector4()
  const { position } = mesh.attributes
  const reject = new Uint8Array(position.count)
  // Pack the three Uint16 indices exactly, including their winding.
  const face = (a, b, c) => (a * 65536 + b) * 65536 + c
  const drawn = new Set()
  for (const aspect of [.52, 1.67, 2.4]) for (let i = 0; i < 16; i++) {
    camera.aspect = aspect
    camera.position.set(i % 2 ? LIMIT : 0, 6, i % 3 ? 0 : -LIMIT)
    camera.rotation.set((i % 3 - 1) * .28, i * Math.PI / 8, 0, 'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    select(camera)
    select(camera)
    assert.equal(mesh.index, index)
    const { start, count } = mesh.drawRange
    assert.ok(count <= original.length && start + count <= index.count)
    drawn.clear()
    for (let j = start; j < start + count; j += 3)
      drawn.add(face(index.array[j], index.array[j + 1], index.array[j + 2]))
    assert.equal(drawn.size, count / 3)
    for (let j = 0; j < position.count; j++) {
      point.set(position.getX(j), position.getY(j), position.getZ(j), 1).applyMatrix4(clip)
      const { x, y, w } = point
      reject[j] = (x < -w) | (x > w) << 1 | (y < -w) << 2 | (y > w) << 3
    }
    for (let j = 0; j < original.length; j += 3) {
      const a = original[j], b = original[j + 1], c = original[j + 2]
      if (!(reject[a] & reject[b] & reject[c])) assert.ok(drawn.has(face(a, b, c)))
    }
  }
  mesh.dispose()
})

for (const coarse of [true, false]) {
  test(`outer mountain ring closes around the playable corners (${coarse ? 'touch' : 'desktop'})`, () => {
    const mesh = mountainBelt(coarse)
    const { position, normal } = mesh.attributes
    assert.ok(mesh.index.array instanceof Uint16Array)
    assert.ok(position.count < (coarse ? 12000 : 65536))
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(normal.array.every(Number.isFinite))
    const staged = finishNow(stageMountainBelt(coarse))
    assert.deepEqual(staged.index.array, mesh.index.array)
    assert.deepEqual(staged.attributes.position.array, position.array)
    mesh.deleteAttribute('normal')
    mesh.computeVertexNormals()
    assert.deepEqual(staged.attributes.normal.array, mesh.attributes.normal.array)
    staged.dispose()
    let maxHeight = -Infinity
    for (let i = 0; i < position.count; i++) {
      const r = Math.hypot(position.getX(i), position.getZ(i))
      assert.ok(r > Math.SQRT2 * LIMIT)
      assert.ok(normal.getY(i) > 0)
      maxHeight = Math.max(maxHeight, position.getY(i))
    }
    assert.ok(maxHeight > 100)
    // Each row wraps back onto its first column. In particular the seam
    // must use the same positions and vertex normals on both sides.
    const stride = mesh.index.getX(2)
    for (let j = 0; j < position.count - stride; j += stride) {
      const last = 6 * (j + stride - 1)
      assert.equal(mesh.index.getX(last + 1), j)
      assert.equal(mesh.index.getX(last + 5), j + stride)
    }
    mesh.dispose()
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { westBay, westEnd, westShallow } from '../src/westDisplay.ts'
import { galleryAt } from '../src/model.ts'

const cube = new T.BoxGeometry()
const finishes = {
  stone: new T.MeshStandardMaterial(),
  bronze: new T.MeshStandardMaterial(),
  ceramic: new T.MeshStandardMaterial(),
}
function collect(build, ...args) {
  const items = []
  const put = (g, m, c, x, y, z, w, h, d, rx = 0, rz = 0) => {
    assert.ok(m && w > 0 && h > 0 && d > 0)
    const mesh = new T.Mesh(g, m)
    mesh.rotation.set(rx, 0, rz)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.updateMatrixWorld()
    items.push({ mesh, b: new T.Box3().setFromObject(mesh) })
  }
  build(put, finishes, cube, ...args)
  return items
}
function seats(items, shallow = false) {
  assert.ok(items.some(({ b }) => b.max.y > 1 && b.min.z < -0.12))
  for (const { mesh, b } of items) {
    if (mesh.geometry === cube) continue
    const { x, z } = mesh.position
    assert.ok(b.max.z < (shallow ? -0.024 : -0.012))
    // A turned object needs a seat directly below the axis. The lamp
    // shade sits on the narrow metal fitting above the curved body.
    assert.ok(
      items.some(
        ({ b: t, mesh: s }) =>
          s.geometry === cube &&
          Math.abs(t.max.y - b.min.y) < 0.0001 &&
          t.min.x < x &&
          t.max.x > x &&
          t.min.z < z &&
          t.max.z > z,
      ),
      mesh.geometry.name + ' at ' + mesh.position.toArray(),
    )
  }
}

test('West · occupied bays preserve the end doors and four river transoms', () => {
  const doors = new Map([
    [-1, -1.27],
    [-2, 1.26],
    [-5, -1.28],
    [-6, 1.23],
    [4, 1.32],
    [5, -1.33],
    [6, 1.23],
  ])
  for (const river of [false, true]) {
    for (const n of river ? [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6] : doors.keys()) {
      const items = collect(westBay, n, river)
      seats(items)
      for (const { b } of items) {
        assert.ok(b.min.x >= -1.8 && b.max.x <= 1.8 && b.min.z >= -1.565)
        if (river && n >= 3) assert.ok(b.max.y < 2.14)
        if (!river) {
          const x = doors.get(n)
          // Keep a 680 mm aisle before horizontal scaling. Handles
          // and the surrounding rails are all outside the recess.
          if (b.min.z < -0.15) assert.ok(b.max.x < x - 0.34 || b.min.x > x + 0.34)
        }
      }
    }
  }
})
test('West · seven short ends and both faces of the NW return', () => {
  for (const s of [-1, 1]) {
    const { edges } = galleryAt(s, -11.25)
    for (const [i, z] of edges.entries()) {
      if (s > 0 && i === 0) continue // Lina
      const items = collect(westEnd, s * z, i % 2 ? s : -s)
      seats(items)
      for (const { b } of items) assert.ok(b.min.x >= -1.47 && b.max.x <= 1.47)
    }
    const items = collect(westShallow, s)
    seats(items, true)
    for (const { b } of items) {
      assert.ok(b.min.z > -0.33 && b.max.z < -0.024)
      for (const x of [b.min.x, b.max.x]) assert.ok(x * s > -2.451 && x * s < 3.191)
    }
  }
})

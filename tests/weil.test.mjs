import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { weil } from '../src/weil.ts'
import { galleryAt } from '../src/model.ts'

const cube = new T.BoxGeometry()
const stone = new T.MeshBasicMaterial(),
  bronze = stone.clone()
const showcase = stone.clone(),
  door = stone.clone()
const pieces = []
weil(
  (g, m, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    o.updateMatrixWorld()
    pieces.push(o)
  },
  { stone, bronze, secondaryGlass: door, glass: { weil: { material: showcase } } },
  cube,
  new T.PlaneGeometry(),
)
const box = (o) => new T.Box3().setFromObject(o, true)
const named = (name) => pieces.filter((o) => o.geometry.name.endsWith(name))
function hit(x, y, z = 2, dy = 0, dz = -1) {
  return new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, dy, dz)).intersectObjects(
    pieces,
    false,
  )[0]
}

test('Plan V, plot 5 · two bowed cases seated under the sign and a clear route to the leaf', () => {
  assert.equal(galleryAt(-1, 1).edges[1].toFixed(2), '45.70')
  const arch = pieces.find((o) => o.material === showcase)
  const p = arch.geometry.attributes.position
  const ledges = named('bowed pedestal')
  // Check the actual glazing and ledges meet at every station and the
  // panes turn all the way from the outer jambs into the door reveals.
  for (let i = 0; i < p.count; i++) {
    const a = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(arch.matrixWorld)
    assert.ok(
      ledges.some((o) => {
        const q = o.geometry.attributes.position
        for (let j = 0; j < q.count; j++) {
          const b = new T.Vector3().fromBufferAttribute(q, j).applyMatrix4(o.matrixWorld)
          if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-6 && Math.abs(a.y - b.y) < 0.005) return true
        }
        return false
      }),
    )
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      const theta = ((j + 0.5) * Math.PI) / 48
      const { point, object, face } = hit(side * (1.32 - 0.879 * Math.sin(theta)), 1.28)
      // Last chord slips under the inner jamb at the return.
      if (j === 23) {
        assert.ok(object.geometry === cube && Math.abs(point.z + 0.7745) < 1e-5)
        continue
      }
      assert.ok(object === arch, JSON.stringify({ side, j, point }))
      assert.ok(Math.abs(point.z + 0.796 - 0.757 * Math.cos(theta)) < 0.017)
      assert.ok(face.normal.z > 0 && face.normal.x * side < 0)
    }
    const base = hit(side * 1.004, 0.68)
    assert.equal(base.object, arch)
    const foot = hit(side * 1.004, 0.905, -0.763, -1, 0)
    assert.ok(Math.abs(foot.point.y - 0.904) < 1e-5)
  }
  for (const x of [-0.327, 0, 0.327]) {
    for (const y of [0.42, 1.29, 1.88, 2.22]) {
      const h = hit(x, y)
      assert.equal(h.object.material, door)
      assert.ok(h.point.z < -0.8)
    }
  }
  assert.equal(named('relief').length, 5)
  for (const x of [-0.745, -0.209, 0.275, 0.445])
    assert.equal(hit(x, 2.955).object.geometry.name, 'WEIL')
})

test('Weil · closed solids, no floating hardware and a bounded upload', () => {
  let bytes = pieces.length * 76
  const remaining = pieces.map(box)
  const connected = remaining.filter((b) => b.min.y <= 0)
  for (const b of connected) remaining.splice(remaining.indexOf(b), 1)
  while (remaining.length) {
    const i = remaining.findIndex((b) =>
      connected.some((c) => c.clone().expandByScalar(0.00001).intersectsBox(b)),
    )
    assert.ok(i >= 0, 'disconnected fittings ' + JSON.stringify(remaining))
    connected.push(remaining.splice(i, 1)[0])
  }
  for (const g of new Set(pieces.map((o) => o.geometry))) {
    const p = g.attributes.position
    bytes += p.count * 24 + g.index.array.byteLength
    if (!g.name || g.name.endsWith('glass')) continue
    const edges = new Map()
    let volume = 0
    for (let i = 0; i < g.index.count; i += 3) {
      const a = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(p, g.index.getX(i + j)))
      assert.ok(new T.Triangle(...a).getArea() > 1e-9)
      const key = a.map((v) =>
        v
          .toArray()
          .map((x) => Math.round(x * 1e6))
          .join(','),
      )
      for (let j = 0; j < 3; j++) {
        const u = key[j],
          v = key[(j + 1) % 3]
        if (!edges.delete(v + '/' + u)) {
          assert.ok(!edges.has(u + '/' + v))
          edges.set(u + '/' + v, true)
        }
      }
      volume += a[0].dot(a[1].cross(a[2])) / 6
    }
    assert.ok(volume > 0 && !edges.size, g.name)
  }
  assert.ok(bytes < 140000)
})

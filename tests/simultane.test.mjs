import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { galleryAt } from '../src/model.ts'
import { signs } from '../src/simultaneName.ts'
import { bayScale, simultane } from '../src/simultane.ts'
import { simultaneStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = {
  stone: new T.MeshBasicMaterial(),
  bronze: new T.MeshBasicMaterial(),
  relief: new T.MeshBasicMaterial(),
  glass: { simultane: { material: new T.MeshBasicMaterial() } },
  simultane: simultaneStock,
}
const street = new T.MeshBasicMaterial()
function setup(outer) {
  const pieces = []
  simultane(
    (g, mat, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
      assert.ok(mat && Number.isFinite(c) && Math.min(w, h, d) > 0)
      const o = new T.Mesh(g, mat)
      o.position.set(x, y, z)
      o.rotation.set(rx, ry, rz)
      o.scale.set(w, h, d)
      o.updateMatrixWorld()
      pieces.push(o)
    },
    m,
    cube,
    plane,
    outer,
    street,
  )
  return pieces
}
const faces = [setup(false), setup(true)]
const lettering = Object.values(signs)
const toward = new T.Vector3(0, 0, -1)
function hit(items, x, y, z = 2) {
  return new T.Raycaster(new T.Vector3(x, y, z), toward).intersectObjects(items, false)[0]
}

test('Plot 16 is one narrow southern sign zone and two distinct displays', () => {
  const { piers } = galleryAt(-14.96, -11.25)
  const z = -(piers[0] + 3 * piers[1]) / 4,
    scale = (piers[1] - piers[0]) / 11.5
  assert.ok(Math.abs(z + 14.96) < 1e-6)
  for (const [i, pieces] of faces.entries()) {
    const sign = i ? 1 : -1
    const pane = pieces.find((o) => o.geometry === plane)
    assert.ok(pane.material === (i ? m.glass.simultane.material : street))
    assert.ok(Math.abs(pane.position.z - 0.01) < 1e-8)
    assert.ok(Math.abs(pane.scale.x * scale - 2.26) < 0.05)
    // Local +x is north on the avenue, south on the river.
    const outermost = z + sign * scale * (pane.position.x + (sign * pane.scale.x) / 2)
    assert.ok(Math.abs(outermost + 14.26) < 0.02)
    for (const x of [-0.7, 0.1, 0.64, 1.69])
      for (const y of [0.55, 1.56, 2.77, 3.36])
        assert.ok(hit(pieces, -sign * x, y).object === pane, 'window obstructed')
    for (const o of pieces) {
      const b = new T.Box3().setFromObject(o, true)
      assert.ok(
        b.min.x >= -2.26 &&
          b.max.x <= 2.26 &&
          b.min.z >= (simultaneStock.some((k) => k.geometry === o.geometry) ? -5.56 : -2.751) &&
          b.max.z <= 0.2 &&
          b.min.y >= 0.22 &&
          b.max.y <= 3.72,
        JSON.stringify(b) + o.geometry.name,
      )
      if (!lettering.includes(o.geometry)) continue
      const p = o.geometry.attributes.position
      const backing = pieces.filter((q) => q.geometry === cube && q.position.z > -0.23)
      for (let j = 0; j < p.count; j++) {
        const v = new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
        if (v.z > o.position.z + 0.00001) continue
        const h = hit(backing, v.x, v.y, v.z + 0.006)
        assert.ok(h && Math.abs(h.point.z - v.z) < 0.003, o.geometry.name + ' floating ' + v.toArray())
      }
    }
  }
})

test('Avenue and river composition retains separate sign lines with closed letterforms', () => {
  for (const g of lettering) {
    const edges = new Map()
    let volume = 0
    for (let j = 0; j < g.index.count; j += 3) {
      const ix = [0, 1, 2].map((k) => g.index.getX(j + k))
      const v = ix.map((i) => new T.Vector3().fromBufferAttribute(g.attributes.position, i))
      for (let k = 0; k < 3; k++) {
        const a = ix[k],
          b = ix[(k + 1) % 3]
        if (!edges.delete(b + ':' + a)) {
          assert.ok(!edges.has(a + ':' + b), g.name + ' winding')
          edges.set(a + ':' + b, true)
        }
      }
      assert.ok(new T.Triangle(...v).getArea() > 1e-10)
      volume += v[0].dot(v[1].cross(v[2])) / 6
    }
    assert.ok(volume > 0 && !edges.size, g.name + ' volume ' + volume + ' edges ' + edges.size)
  }
  for (const [i, pieces] of faces.entries()) {
    assert.equal(pieces.filter((o) => lettering.includes(o.geometry)).length, 8)
    for (const word of ['SONIA', 'DELAU', 'NAY', 'SIMULTANE', 'HEIM', 'FURS', 'GIRAU'])
      assert.ok(pieces.some((o) => o.geometry === signs[word]))
    assert.ok(pieces.some((o) => o.geometry === signs[i ? 'column' : 'avenue']))
  }
})

test('Photograph 4 · stacked names remain clear of 16 and the same-side river opening', () => {
  const [front, river] = faces
  function bounds(g) {
    return new T.Box3().setFromObject(
      front.find((o) => o.geometry === g),
      true,
    )
  }
  const line = bounds(signs.GIRAU)
  const y = (v) => 0.23 + ((871 - v) * 3.31) / 649
  assert.ok(Math.abs(line.max.y - y(543)) < 0.004 && Math.abs(line.min.y - y(574)) < 0.004)
  const plate = front.find((o) => o.geometry === signs.avenue)
  for (let j = 0; j < plate.geometry.attributes.position.count; j++) {
    const v = plate.localToWorld(
      new T.Vector3().fromBufferAttribute(plate.geometry.attributes.position, j),
    )
    assert.ok(v.y < line.min.y - 0.023 || v.y > line.max.y + 0.023)
  }
  // The recess stays open below the lettered board, back to its shelves.
  const h = hit(
    river.filter((o) => o.material !== street),
    1.2,
    1.2,
  )
  assert.ok(h && h.point.z < -0.4, 'recess ' + h?.point.z)
})

// Everything on show, in metres in the stall.
const goods = simultaneStock.map(({ geometry }) => {
  const g = geometry.clone().toNonIndexed()
  const p = g.attributes.position
  const at = Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).multiplyScalar(6),
  )
  return { geometry, at }
})
const inside = new T.Box3(new T.Vector3(-1.95, 0.2, -5.56), new T.Vector3(1.75, 3.68, 0.2))

test('Simultané display stays inside the see-through stall and fits its 16-bit pack', () => {
  let triangles = 0
  for (const { geometry, at } of goods) {
    triangles += at.length / 3
    assert.ok(geometry.attributes.position.count < 65536)
    for (const v of at) assert.ok(inside.containsPoint(v), geometry.name + ' ' + v.toArray())
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) <= 1)
    const n = geometry.attributes.normal
    let bad = 0
    for (let i = 0; i < n.count; i++)
      if (Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) > 0.03) bad++
    assert.ok(bad < n.count * 0.002, geometry.name + ' normals ' + bad)
  }
  assert.ok(triangles < 90000, triangles + ' triangles')
  const placed = faces[1].filter((o) => simultaneStock.some((s) => s.geometry === o.geometry))
  assert.equal(placed.length, 3)
  assert.equal(faces[0].filter((o) => simultaneStock.some((s) => s.geometry === o.geometry)).length, 0)
  for (const o of placed) assert.ok(Math.abs(o.scale.x * bayScale - o.scale.y) < 1e-9)
})

test('Draped cloth and loose goods rest on the display floor without sinking through it', () => {
  // North of the recess partition, every article stands on the pale floor.
  let feet = 0
  for (const { at } of goods)
    for (const v of at) {
      if (v.x > 0.66 || v.z > -0.03 || v.z < -5.47) continue
      if (v.y < 0.4) assert.fail('sunk ' + v.toArray())
      if (Math.abs(v.y - 0.474) < 0.004) feet++
    }
  assert.ok(feet > 1000, 'contacts ' + feet)
})

test('Both photographs look past the cloth screen to the far side', () => {
  const [front, river] = faces
  // The avenue half turns half a circle and joins at the middle.
  const span = front
    .filter((o) => o.geometry === cube)
    .map((o) => new T.Box3().setFromObject(o))
    .reduce((n, b) => Math.min(n, b.min.z), 0)
  assert.ok(Math.abs(span + 2.75) < 1e-6)
  const solid = (list) => list.filter((o) => o.geometry === cube)
  // Beside the screen at eye level no wall closes either half.
  assert.equal(hit(solid(river), -1.0, 1.5), undefined)
  assert.equal(hit(solid(front), 1.0, 1.5), undefined)
})

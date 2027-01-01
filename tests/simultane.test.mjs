import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { galleryAt } from '../src/world/model.ts'
import {
  pieces as boardPieces,
  plaque,
  signDepth,
  signs,
} from '../src/places/bridge/shops/simultaneName.ts'
import { bayScale, simultane } from '../src/places/bridge/shops/simultane.ts'
import { simultaneStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = {
  stone: new T.MeshBasicMaterial(),
  bronze: new T.MeshBasicMaterial(),
  relief: new T.MeshBasicMaterial(),
  signBoard: new T.MeshBasicMaterial({ side: T.DoubleSide }),
  signStrip: new T.MeshBasicMaterial(),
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
          b.min.z >= (simultaneStock.some((k) => k.geometry === o.geometry) ? -5.96 : -2.751) &&
          b.max.z <= 0.2 &&
          b.min.y >= 0.22 &&
          b.max.y <= 3.72,
        JSON.stringify(b) + o.geometry.name,
      )
    }
    // Every strip stands on a board, or bridges the narrow joint beside one.
    const name = i ? 'river' : 'avenue'
    const o = pieces.find((q) => q.geometry === signs[name])
    const boards = pieces.filter((q) => q.material === m.signBoard)
    assert.equal(boards.length, boardPieces[name].length)
    const p = o.geometry.attributes.position
    let loose = 0
    for (let j = 0; j < p.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
      if (v.z > o.position.z + 0.00001) continue
      const h = hit(boards, v.x, v.y, v.z + 0.006)
      if (!h || Math.abs(h.point.z - v.z) > 0.003) loose++
    }
    assert.ok(loose < p.count * 0.02, name + ' loose ' + loose + ' of ' + p.count)
  }
})

test('Letters are thin strips on edge, wound outwards, with flat faces and clean ends', () => {
  for (const g of lettering) {
    const { position, normal } = g.attributes
    const n = new T.Vector3(),
      t = new T.Triangle()
    for (let j = 0; j < g.index.count; j += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => g.index.getX(j + k))
      t.setFromAttributeAndIndices(position, a, b, c)
      assert.ok(t.getArea() > 1e-9, g.name + ' empty triangle')
      t.getNormal(n)
      const s = new T.Vector3().fromBufferAttribute(normal, a)
      assert.ok(Math.abs(s.length() - 1) < 1e-6 && n.dot(s) > 0.8, g.name + ' winding')
    }
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.max.z - signDepth) < 1e-7 && g.boundingBox.min.z === 0)
    assert.ok(g.index.count / 3 < 7000, g.name + ' ' + g.index.count / 3)
  }
})

test('Photograph 4 · the stacked lines keep their place, and the river recess stays open', () => {
  const river = faces[1]
  const p = signs.avenue.attributes.position
  // GIRAU sits alone between these two readings of the plate.
  for (let j = 0; j < p.count; j++) {
    const y = p.getY(j)
    assert.ok(y < plaque.y(583) || y > plaque.y(576), 'between GIRAU and GILBERT')
    assert.ok(y < plaque.y(544) || y > plaque.y(477), 'on the slip with the number')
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
const inside = new T.Box3(new T.Vector3(-1.95, 0.2, -5.96), new T.Vector3(1.75, 3.68, 0.2))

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

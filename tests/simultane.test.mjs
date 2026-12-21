import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { galleryAt } from '../src/model.ts'
import { simultane } from '../src/simultane.ts'
import { signs } from '../src/simultaneName.ts'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = {
  stone: new T.MeshBasicMaterial(),
  bronze: new T.MeshBasicMaterial(),
  relief: new T.MeshBasicMaterial(),
  sunlitGlass: new T.MeshBasicMaterial(),
}
const street = m.sunlitGlass.clone()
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
    assert.ok(pane.material === (i ? m.sunlitGlass : street))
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
        b.min.x >= -1.86 &&
          b.max.x <= 1.86 &&
          b.min.z >= -1.56001 &&
          b.max.z <= 0.09 &&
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

test('Simultané printed screens fill their cloth with no empty or reversed triangles', () => {
  const list = faces.flat()
  const shapes = new Set(list.map((o) => o.geometry))
  let bytes = list.length * 76
  for (const g of shapes) {
    bytes += Object.values(g.attributes).reduce(
      (n, a) => n + a.array.byteLength,
      g.index.array.byteLength,
    )
    if (!['diagonal', 'triangle', 'step'].some((k) => g.name.endsWith(k))) continue
    let sum = 0
    for (let j = 0; j < g.index.count; j += 3) {
      const t = new T.Triangle(
        ...[0, 1, 2].map((k) =>
          new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(j + k)),
        ),
      )
      assert.ok(t.getNormal(new T.Vector3()).z > 0.99, g.name + ' winding ' + j)
      sum += t.getArea()
    }
    assert.ok(Math.abs(sum - 1) < 1e-6, g.name + ' area ' + sum)
  }
  assert.ok(bytes <= 120000, 'display bytes ' + bytes)
  assert.equal(shapes.size, 17) // 15 shared templates, cube and plane
})

test('Every handbag sits on a stage or ledge, with the handle captured at both ends', () => {
  for (const [i, list] of faces.entries()) {
    const handles = list.filter((o) => o.geometry.name.endsWith('bag handle'))
    assert.equal(handles.length, i ? 6 : 3)
    const boxes = list.filter((o) => o.geometry === cube)
    for (const handle of handles) {
      const { x, y, z } = handle.position
      const body = boxes.find(
        (o) =>
          Math.abs(o.position.x - x) < 1e-6 &&
          o.position.z === z &&
          Math.abs(o.position.y + o.scale.y / 2 - y - 0.006) < 1e-5,
      )
      assert.ok(body)
      const b = new T.Box3().setFromObject(body)
      for (const s of [-1, 1])
        assert.ok(b.containsPoint(handle.localToWorld(new T.Vector3(s * 0.324, 0, 0))))
      const support = new T.Raycaster(
        new T.Vector3(x, b.min.y + 0.001, z),
        new T.Vector3(0, -1, 0),
        0,
        0.00101,
      )
      const below = support.intersectObjects(
        boxes.filter((o) => o !== body),
        false,
      )[0]
      assert.ok(below && Math.abs(below.point.y - b.min.y) < 1e-5, 'unseated bag ' + [x, y, z])
    }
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
  const shelves = river.filter(
    (o) => o.geometry === cube && o.scale.x > 0.8 && o.scale.y < 0.03 && o.position.z < -0.5,
  )
  assert.equal(shelves.length, 4)
  assert.ok(shelves.every((o) => o.position.x - o.scale.x / 2 > 0.95))
})

test('Folded waists rest on the cap, with no visible crossbar through the hanging cloth', () => {
  for (const [i, pieces] of faces.entries()) {
    const cloth = pieces.filter((o) => o.geometry.name.endsWith('drape'))
    assert.equal(cloth.length, i ? 1 : 3)
    for (const sheet of cloth) {
      const x = sheet.position.x
      const cap = pieces.find((o) => o.geometry === cube && o.position.x === x && o.scale.y === 0.032)
      const base = pieces.find((o) => o.geometry === cube && o.position.x === x && o.scale.z === 0.35)
      assert.ok(cap && base)
      const top = new T.Box3().setFromObject(cap)
      const plinth = new T.Box3().setFromObject(base)
      assert.ok(Math.abs(plinth.min.y - 0.518) < 1e-6)
      assert.ok(Math.abs(plinth.max.y - top.min.y) < 1e-6)
      // Piecewise linear faces reach their depth extrema at the vertices.
      const p = sheet.geometry.attributes.position
      let contacts = 0
      for (let j = 0; j < p.count; j++) {
        const v = sheet.localToWorld(new T.Vector3().fromBufferAttribute(p, j))
        if (v.z > top.max.z + 0.005) continue
        assert.ok(Math.abs(v.y - top.max.y) < 1e-6, 'punched waistband')
        if (Math.abs(v.x - x) <= cap.scale.x / 2) contacts++
      }
      assert.ok(contacts >= 9)
      for (const dy of [0.005, 0.016, 0.031])
        for (let j = -10; j <= 10; j++) {
          const h = hit([sheet, cap, base], x + j * cap.scale.x * 0.048, top.max.y - dy)
          assert.equal(h?.object?.geometry.name, sheet.geometry.name)
        }
    }
  }
})

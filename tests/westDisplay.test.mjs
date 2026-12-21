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
  relief: new T.MeshStandardMaterial({ vertexColors: true }),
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
    if (mesh.geometry.name === 'West · EALP clasp') {
      assert.ok(b.min.z > 0.012)
      assert.ok(
        items.some(
          ({ b: body, mesh: s }) =>
            s.geometry === cube &&
            body.containsPoint(new T.Vector3(mesh.position.x, b.min.y, b.min.z)) &&
            body.max.y > b.max.y,
        ),
      )
      continue
    }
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
    [-5, -1.28],
    [-6, 0],
    [4, 1.32],
    [5, -1.33],
    [6, 1.23],
  ])
  for (const river of [false, true]) {
    for (const n of river ? [-6, -5, -4, -3, -1, 1, 2, 3, 4, 5, 6] : doors.keys()) {
      const items = collect(westBay, n, river)
      seats(items)
      for (const { b } of items) {
        // MAX now has an open 5.50 m lining, checked separately below.
        if (n === -6 && b.min.z < -2.7) continue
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
test('West · five short ends and both faces of the NW return', () => {
  for (const s of [-1, 1]) {
    const { edges } = galleryAt(s, -11.25)
    for (const [i, z] of edges.entries()) {
      if ((s > 0 && (i === 0 || i === 3)) || (s < 0 && i === 1)) continue // Lina, Redfern, Jungmann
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

function hits(items, x, y) {
  return new T.Raycaster(new T.Vector3(x, y, 0.5), new T.Vector3(0, 0, -1)).intersectObjects(
    items.map(({ mesh }) => mesh),
    false,
  )
}
test('West · MAX lining, central sightline and pierced sign', () => {
  for (const river of [false, true]) {
    const items = collect(westBay, -6, river)
    const shell = items.filter(({ b }) => b.min.z < -2.7)
    assert.equal(shell.length, 4)
    for (const { b } of shell) {
      assert.ok(Math.abs(b.min.z + 2.75) < 1e-5 && b.max.z >= -0.015)
      assert.ok(b.max.x <= 1.95 && b.min.x >= -1.95)
      assert.ok(b.max.y <= 0.231 || b.min.y >= 3.684 || b.min.x >= 1.784 || b.max.x <= -1.784)
    }
    for (const x of [-0.31, 0, 0.31]) assert.equal(hits(items, x, 1.23).length, 0)
    const subjects = items.filter(({ mesh }) => mesh.material === finishes.relief)
    assert.equal(subjects.length, river ? 1 : 2)
    for (const { b } of subjects) assert.ok(Math.abs(b.min.y - 0.23) < 1e-5 && b.max.y > 1.97)
    if (!river) {
      const sign = items.find(({ mesh }) => mesh.geometry.name === 'West · MAX')
      assert.ok(sign.b.min.x > -0.34 && sign.b.max.x < 0.34 && sign.b.max.y < 2.56)
      const crossbars = items.filter(
        ({ b }) => b.min.x < -0.56 && b.max.x > 0.56 && b.min.y > 1.45 && b.max.y < 2.4,
      )
      assert.equal(crossbars.filter(({ b }) => b.intersectsBox(sign.b)).length, 2)
      let opaque = 0
      for (let i = 0; i < 41; i++)
        if (hits(items, (i - 20) * 0.012, 1.93)[0]?.object === sign.mesh) opaque++
      assert.ok(opaque > 4 && opaque < 35, 'retain pierced metalwork')
    }
  }
})
test('West · Pangon script in front of backing and flower at central light', () => {
  const items = collect(westEnd, 45.675, 1)
  const label = items.find(({ mesh }) => mesh.geometry.name === 'West · EALP 0 223')
  const flower = items.find(({ mesh }) => mesh.geometry.name === 'West · EALP suspended flower')
  assert.ok(flower.b.min.y > 2.7 && flower.b.max.y >= 3.228 && flower.b.max.x < 0.164)
  for (const x of [-0.98, 0, 0.98]) {
    let count = 0
    for (let i = -30; i <= 30; i++)
      if (hits(items, x + i * 0.01, 3.509)[0]?.object === label.mesh) count++
    assert.ok(count >= 9 && count < 55, 'readable central clearance between individual stems')
  }
})
test('West · separate fitted interiors and sound new meshes', () => {
  for (const n of [-3, -4, 1, 2, 3]) assert.deepEqual(collect(westBay, n, false), [])
  for (const outer of [false, true]) assert.deepEqual(collect(westBay, -2, outer), [])
  const figures = new Set()
  for (const { mesh } of [
    ...collect(westBay, -6, false),
    ...collect(westBay, 6, false),
    ...collect(westEnd, 45.675, 1),
  ]) {
    const g = mesh.geometry
    if (g === cube || figures.has(g)) continue
    figures.add(g)
    if (mesh.material === finishes.relief) {
      assert.equal(g.attributes.color.count, g.attributes.position.count)
      assert.equal(g.attributes.uv.count, g.attributes.position.count)
    }
    const a = g.index.array,
      p = g.attributes.position
    const tri = new T.Triangle()
    for (let i = 0; i < a.length; i += 3) {
      tri.a.fromBufferAttribute(p, a[i])
      tri.b.fromBufferAttribute(p, a[i + 1])
      tri.c.fromBufferAttribute(p, a[i + 2])
      assert.ok(tri.getArea() > 1e-11, g.name)
    }
  }
})

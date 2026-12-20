import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairedShop } from '../src/westShops.ts'
import { workshop } from '../src/boutiques.ts'
import { deck, groundHeight, rad } from '../src/model.ts'
import { matches } from '../src/matches.ts'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const glass = new T.MeshStandardMaterial({ transparent: true })
const bronze = new T.MeshStandardMaterial()
const stone = new T.MeshStandardMaterial()
const m = { stone, bronze, opal: stone, stucco: stone, valance: stone }
function setup(sign) {
  const pieces = []

  for (const i of [0, 1]) {
    const z = sign * (12.625 + 5.75 * i)
    const row = new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(-8.5, deck(0, z), z)
    const put = (g, mat, c, x, y, v, w, h, d, rx = 0, rz = 0, ry = 0) => {
      const obj = new T.Mesh(g, mat)
      obj.position.set(x, y, v)
      obj.scale.set(w, h, d)
      obj.rotation.set(rx, ry, rz)
      obj.applyMatrix4(row)
      obj.updateMatrixWorld()
      pieces.push(obj)
    }
    pairedShop(put, m, glass, cube, plane, sign, i, workshop(put, m).text)
  }
  return pieces
}
function camera(id) {
  const p = matches.find((m) => m.id === id)
  const c = new T.PerspectiveCamera(p.fov, p.aspect, 0.12, 2500)
  c.position.set(p.x, groundHeight(p.x, p.z) + p.eye, p.z)
  c.rotation.set(p.pitch * rad, -p.yaw * rad, (p.roll ?? 0) * rad, 'YXZ')
  c.projectionMatrix.elements[9] = p.shift * 2
  c.updateMatrixWorld()
  return c
}
for (const [sign, id] of [
  [1, 'A47154'],
  [-1, 'A45530'],
]) {
  const scene = setup(sign)
  const camera0 = camera(id)
  const bounds = (m) => new T.Box3().setFromObject(m)
  function coords(mesh, x, y, z = 0) {
    const p = mesh.localToWorld(new T.Vector3(x, y, z)).project(camera0)
    return [1280 * (1 + p.x), 950 * (1 - p.y)]
  }
  test(id + ' · paired doors and physical shop letters', () => {
    const windows = scene.filter((o) => o.material === glass)
    assert.equal(windows.length, 2)
    if (sign > 0) {
      // Horizontal edge positions in A47154 at the top rail. The central
      // share of the pier is only ~24 px. Earlier openings left over 100.
      const [right, left] = windows
      const edges = [left, right].flatMap((m) => [-0.5, 0.5].map((x) => coords(m, x, 0.5)[0]))
      const observed = [1013, 1194, 1218, 1431]
      for (const [i, x] of edges.entries()) assert.ok(Math.abs(x - observed[i]) < 12)
      assert.ok(edges[2] - edges[1] > 16 && edges[2] - edges[1] < 38)
    }
    const names = sign > 0 ? ['ECKER FILS', 'SIEGEL'] : ['GIMEL']
    for (const name of names) {
      const obj = scene.find((o) => o.geometry.name === name)
      assert.ok(obj)
      const b = bounds(obj)
      assert.ok(b.max.x - b.min.x > 0.01)
      assert.ok(
        Math.min(Math.abs(b.min.z), Math.abs(b.max.z)) > 10.49 &&
          Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) < 20.51,
      )
      if (sign > 0) {
        const corners = [...coords(obj, -0.5, 0.5), ...coords(obj, 0.5, -0.5)]
        const target = name === 'SIEGEL' ? [1077, 1094, 1158, 1140] : [1392, 1072, 1418, 1286]
        assert.ok(
          corners.every((v, i) => Math.abs(v - target[i]) < 12),
          name + ' ' + corners,
        )
      }
      // Triangle centres on the raised face must clear the aperture.
      // The station of GIMEL in the distant row is still uncertain.
      const p = obj.geometry.attributes.position,
        n = obj.geometry.attributes.normal
      let count = 0,
        visible = 0
      for (let i = 0; i < p.count; i += 3) {
        if (n.getZ(i) < 0.999) continue
        const point = new T.Vector3()
        for (let j = 0; j < 3; j++) point.add(new T.Vector3().fromBufferAttribute(p, i + j))
        obj.localToWorld(point.multiplyScalar(1 / 3))
        const ray = new T.Raycaster(camera0.position, point.sub(camera0.position).normalize())
        const hit = ray.intersectObjects(scene, false)[0]
        count++
        if (hit?.object === obj) visible++
      }

      assert.ok(visible > count * 0.95, name + ' obscured')
    }
    const cloth = scene.find((m) => m.geometry.name === 'A47154 mantle')
    if (sign > 0) {
      assert.ok(cloth)
      const b = bounds(cloth)
      assert.ok(b.min.y > deck(0, 12.625) + 0.35)
      assert.ok(b.max.x < -8.5)
      assert.ok(cloth.geometry.index.count / 3 <= 10000)
      // The post of the dress form must meet the plate behind the sill.
      const base = b.getCenter(new T.Vector3())
      base.y = b.min.y
      assert.ok(scene.some((o) => o.material === bronze && bounds(o).containsPoint(base)))
      // Native coordinates in A47154. Slice the projected triangles at the
      // elbow, lower drape and exposed support. The mannequin leans right.
      const pos = cloth.geometry.attributes.position,
        ix = cloth.geometry.index.array
      const image = Array.from({ length: pos.count }, (_, i) =>
        coords(cloth, pos.getX(i), pos.getY(i), pos.getZ(i)),
      )
      const top = image.reduce((a, b) => (a[1] < b[1] ? a : b))
      assert.ok(Math.abs(top[0] - 1366) < 10 && Math.abs(top[1] - 1250) < 9, 'form ' + top)
      for (const [y, left, right] of [
        [1318, 1318, 1393],
        [1378, 1321, 1389],
        [1446, 1347, 1352],
      ]) {
        const xs = []
        for (let i = 0; i < ix.length; i++) {
          const [x0, y0] = image[ix[i]],
            [x1, y1] = image[ix[i % 3 === 2 ? i - 2 : i + 1]]
          if (y0 < y !== y1 < y) xs.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0))
        }
        const lo = Math.min(...xs),
          hi = Math.max(...xs)
        assert.ok(Math.abs(lo - left) < 10 && Math.abs(hi - right) < 10, 'mantle row ' + [y, lo, hi])
      }
    }
    let triangles = 0
    for (const m of scene) {
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite))
      if (m !== cloth) triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    }
    assert.ok(triangles < (sign > 0 ? 4200 : 1800))
  })
}

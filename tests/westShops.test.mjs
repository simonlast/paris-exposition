import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairedShop } from '../src/westShops.ts'
import { workshop } from '../src/boutiques.ts'
import { deck, galleryAt, groundHeight, portals, rad, westNorthCenter } from '../src/model.ts'
import { matches } from '../src/matches.ts'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const glass = new T.MeshStandardMaterial({ transparent: true })
const bronze = new T.MeshStandardMaterial()
const stone = new T.MeshStandardMaterial()
const secondaryGlass = glass.clone()
const m = { secondaryGlass, ceramic: stone, stone, bronze, opal: stone, stucco: stone, valance: stone }
function setup(sign) {
  const pieces = []

  const { piers } = galleryAt(sign, -8.5)
  const left = sign > 0 ? 0 : 1
  const width = (piers[left + 1] - piers[left]) / 2
  for (const i of [0, 1]) {
    const z = sign * (piers[left] + width * (i + 0.5))
    const row = new T.Matrix4()
      .makeRotationY(Math.PI / 2)
      .setPosition(-8.5, deck(0, z), z)
      .scale(new T.Vector3(width / 5.75, 1, 1))
    const put = (g, mat, c, x, y, v, w, h, d, rx = 0, rz = 0, ry = 0) => {
      const obj = new T.Mesh(g, mat)
      obj.position.set(x, y, v)
      obj.scale.set(w, h, d)
      obj.rotation.set(rx, ry, rz)
      // The row can compress the station axis. Keep the resulting shear
      // of rotated cases, exactly as the static instance batch does.
      obj.updateMatrix()
      obj.matrixAutoUpdate = false
      obj.matrix.premultiply(row)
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
    assert.equal(windows.length, sign > 0 ? 1 : 2)
    if (sign > 0) {
      // Horizontal edge positions in A47154 at the top rail. The central
      // share of the pier is only ~24 px. Earlier openings left over 100.
      const [right] = windows
      // Plate 32 puts SIEGEL's glass at the back of an open vestibule.
      // Use its front jambs to check the outer edge projection.
      const panes = scene.filter((o) => o.material === secondaryGlass)
      assert.equal(panes.length, 3)
      const [rear, leftCase, rightCase] = panes
      assert.ok(bounds(rear).max.x < -9.8)
      for (const frame of [leftCase, rightCase]) {
        const b = bounds(frame)
        assert.ok(b.min.x > -9.55 && b.max.x < -8.75)
      }
      // Local x on the left case runs towards the back of the shop.
      // Three plain stands meet the plinth behind the recessed pane.
      const display = scene.find((o) => o.geometry.name === 'Herbst 32')
      const forms = bounds(display)
      assert.ok(forms.max.x < bounds(rear).min.x)
      const support = scene.find((o) => o.material === stone && Math.abs(o.scale.y - 0.25) < 0.0001)
      assert.ok(bounds(support).intersectsBox(forms))
      const corners = [...coords(leftCase, -0.5, 0.5), ...coords(leftCase, 0.5, -0.5)]
      assert.ok(
        corners.every((v, i) => Math.abs(v - [1081, 1241, 1129, 1341][i]) < 12),
        'A47154 case ' + corners,
      )
      const rail = scene.find((o) => o.geometry.name === 'SIEGEL rail')
      const posts = scene.filter((o) => o.material === bronze && Math.abs(o.scale.y - 3.448) < 0.001)
      const points = rail.geometry.attributes.position
      for (const i of [0, points.count - 1]) {
        const end = rail.localToWorld(new T.Vector3().fromBufferAttribute(points, i))
        assert.ok(
          posts.some((post) => bounds(post).containsPoint(end)),
          'barrier misses jamb',
        )
      }
      const edges = [
        ...posts.slice(-2).map((post) => coords(post, 0, 0.5)[0]),
        ...[-0.5, 0.5].map((x) => coords(right, x, 0.5)[0]),
      ]
      const observed = [1013, 1194, 1218, 1431]
      for (const [i, x] of edges.entries()) assert.ok(Math.abs(x - observed[i]) < 12)
      assert.ok(edges[2] - edges[1] > 16 && edges[2] - edges[1] < 38)
    }
    if (sign < 0) {
      // A45530 x194, 223, 399. Test the three relative edges of the same
      // windows as the lettering. The absolute distant pose is less certain.
      const [adjacent, shop] = windows
      const a = coords(adjacent, 0.5, 0.5)[0]
      const b = coords(shop, -0.5, 0.5)[0],
        c = coords(shop, 0.5, 0.5)[0]
      assert.ok(Math.abs(b - a - 29) < 8)
      assert.ok(Math.abs(c - b - 176) < 10)
      assert.ok(Math.abs((c + b) / 2 - 311) < 110)
    }
    const names = sign > 0 ? ['ECKER FILS', 'SIEGEL'] : ['GIMEL']
    for (const name of names) {
      const obj = scene.find((o) => o.geometry.name === name)
      assert.ok(obj)
      const b = bounds(obj)
      assert.ok(b.max.x - b.min.x > 0.01)
      if (sign > 0) {
        const { piers } = galleryAt(sign, -8.5)
        assert.ok(b.min.z > piers[0] + 0.74 && b.max.z < piers[1] - 0.74)
      } else assert.ok(b.min.z > -26.3 && b.max.z < -23.2)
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
      if (name === 'SIEGEL') {
        const rail = scene.find((o) => o.material === bronze && Math.abs(o.scale.y - 0.052) < 1e-6)
        const shelf = bounds(rail)
        const p = obj.geometry.attributes.position
        // Separate strokes hang from the header, one contact per capital.
        const contact = new Set()
        for (let i = 0; i < p.count; i++) {
          const q = new T.Vector3().fromBufferAttribute(p, i)
          const glyph = [53, 73, 123, 178, 226, 276].findIndex((x) => (q.x + 0.5) * 274 < x)
          if (shelf.containsPoint(obj.localToWorld(q))) contact.add(glyph)
        }
        assert.equal(contact.size, 6, 'detached capital')
      }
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
      assert.ok(b.min.y > deck(0, windows[0].matrixWorld.elements[14]) + 0.35)
      assert.ok(b.max.x < -8.5)
      assert.ok(cloth.geometry.index.count / 3 <= 10000)
      // The Collas print separates two rigid feet on the plinth. Check
      // the actual vertices against the plate including the station scale.
      const pos = cloth.geometry.attributes.position,
        ix = cloth.geometry.index.array
      const plate = scene.find((m) => m.material === bronze && Math.abs(m.scale.y - 0.016) < 1e-6)
      const seat = bounds(plate)
      const feet = new Set()
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > 0.359) continue
        const point = cloth.localToWorld(new T.Vector3().fromBufferAttribute(pos, i))
        assert.ok(seat.containsPoint(point), 'stand overhang')
        feet.add(Math.sign(pos.getX(i)))
      }
      assert.deepEqual(feet, new Set([-1, 1]))
      // Native A47154. The dark ribbon and the pale supports overlap
      // below the hem in this oblique view.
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

test('Rol 751 · northwest cap sequence and the paired lip and soffit tips', () => {
  const c = camera('751')
  function near(x, y, z, u, v) {
    const p = new T.Vector3(x, y, z).project(c)
    const error = Math.hypot(4235 * (1 + p.x) - u, 3083.5 * (1 - p.y) - v)
    assert.ok(error < 21, `Rol at ${u},${v} missed by ${error.toFixed(1)} px`)
  }
  const { piers } = galleryAt(-1, -14)
  const marks = [
    [3353, 2058],
    [3086, 2234],
    [2859, 2366],
    [2679, 2474],
    [2422, 2530],
  ]
  for (const [i, [u, v]] of marks.entries())
    near(-14.04, [10.25, 9.2, 8.31, 7.41, 7.32][i], -piers[i], u, v)
  const { crown, flat, high, westProjection } = portals.south
  const z = westNorthCenter,
    wall = -14 - westProjection,
    soffit = deck(0, z) + high
  for (const [dir, u, v, a, b] of [
    [-1, 2482, 2478, 2494, 2595],
    [1, 2556, 2456, 2553, 2582],
  ]) {
    near(wall - 0.138, soffit + 1.72, z + dir * crown, u, v)
    near(wall, soffit, z + dir * flat, a, b)
  }
})

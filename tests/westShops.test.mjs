import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairedShop } from '../src/places/bridge/shops/westShops.ts'
import { workshop } from '../src/places/bridge/shops/boutiques.ts'
import { beckerStock, gimelStock, siegelStock } from '../tools/storefront/stock.mjs'
import { deck, galleryAt, portals, westNorthCenter } from '../src/world/model.ts'
import { lens as camera } from './galleryRoof.mjs'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const glass = new T.MeshStandardMaterial({ transparent: true })
const bronze = new T.MeshStandardMaterial()
const stone = new T.MeshStandardMaterial()
const secondaryGlass = glass.clone()
const m = {
  becker: beckerStock,
  siegel: siegelStock,
  gimel: gimelStock,
  secondaryGlass,
  ceramic: stone,
  stone,
  bronze,
  opal: stone,
  stucco: stone,
  valance: stone,
}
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
// Each range ends in the open interval between two separate extrusions.
const capital = (q) => [53, 73, 124, 178, 226, 276].findIndex((x) => (q.x + 0.5) * 274 < x)
// René Herbst, plate 32. Fixed lens from mirror.py --lens. The private
// print is not needed to reproject the physical letters or their backs.
test('SIEGEL · each hanging capital fits the frontal plate and the extremes in A47154', () => {
  const sign = setup(1).find((o) => o.geometry.name === 'SIEGEL')
  const front = camera({
    x: 1.076549828,
    z: 19.327630763,
    eye: 1.598180703,
    yaw: -92.872987218,
    pitch: 0,
    fov: 29.419036554,
    shift: 0.121484594,
    aspect: 623 / 814,
  })
  const side = camera('A47154')
  const p = sign.geometry.attributes.position
  const boxes = (c, width, height) => {
    const bounds = Array.from({ length: 6 }, () => new T.Box3())
    for (let i = 0; i < p.count; i++) {
      const q = new T.Vector3().fromBufferAttribute(p, i)
      const glyph = capital(q)
      q.applyMatrix4(sign.matrixWorld).project(c)
      bounds[glyph].expandByPoint(new T.Vector3((width * (1 + q.x)) / 2, (height * (1 - q.y)) / 2, 0))
    }
    return bounds.map(({ min, max }) => [min.x, min.y, max.x, max.y])
  }
  function fit(b, target, tolerance) {
    assert.ok(
      b.every((v, i) => Math.abs(v - target[i]) < tolerance),
      b + ' vs ' + target,
    )
  }
  // The sign slopes upward in the print. The upper edges are in shadow.
  const direct = boxes(front, 623, 814)
  const print = [
    [173, 178, 220, 241],
    [232, 177, 242, 240],
    [252, 177, 297, 240],
    [298, 176, 347, 239],
    [352, 175, 397, 238],
    [401, 175, 447, 236],
  ]
  print.forEach((target, i) => fit(direct[i], target, 5))
  // Use separate extrema. The left S merges with a pale fold, whereas
  // the lower edge of L is independently readable at y=1126–1127.
  const oblique = boxes(side, 2560, 1900)
  fit(oblique[0], [1078, 1091, 1089, 1134], 9)
  fit(oblique[5], [1143, 1083, 1158, 1128], 9)
})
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
    assert.equal(windows.length, sign > 0 ? 0 : 3)
    if (sign > 0) {
      // Horizontal edge positions in A47154 at the top rail. The central
      // share of the pier is only ~24 px. Earlier openings left over 100.
      // Plate 32 puts SIEGEL's glass at the back of an open vestibule.
      // Use its front jambs to check the outer edge projection.
      // The four panes of Becker come first.
      const panes = scene.filter((o) => o.material === secondaryGlass).slice(4)
      assert.equal(panes.length, 3)
      const [rear, leftCase, rightCase] = panes
      assert.ok(bounds(rear).max.x < -9.8)
      for (const frame of [leftCase, rightCase]) {
        const b = bounds(frame)
        assert.ok(b.min.x > -9.55 && b.max.x < -8.75)
      }
      // The figure, her couch and the wall behind stand in back of the pane.
      const flesh = scene.find((o) => o.material === siegelStock[2].material)
      assert.ok(bounds(flesh).max.x < bounds(rear).min.x)
      const support = scene.find((o) => o.material === stone && Math.abs(o.scale.y - 0.25) < 0.0001)
      const dress = scene.find((o) => o.material === siegelStock[4].material)
      const gap = bounds(dress).min.y - bounds(support).max.y
      assert.ok(gap > -0.003 && gap < 0.05, 'hem ' + gap)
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
        ...posts.slice(0, 2).map((post) => coords(post, 0, 0.5)[0]),
      ]
      const observed = [1013, 1194, 1218, 1431]
      for (const [i, x] of edges.entries()) assert.ok(Math.abs(x - observed[i]) < 12)
      assert.ok(edges[2] - edges[1] > 16 && edges[2] - edges[1] < 38)
    }
    if (sign < 0) {
      // A45530 x194, 223, 399. Test the three relative edges of the same
      // windows as the lettering. The absolute distant pose is less certain.
      const jambs = scene.filter((o) => o.material === bronze && Math.abs(o.scale.y - 3.448) < 0.001)
      const [, a, b, c] = jambs.map((o) => coords(o, 0, 0.5)[0])
      assert.ok(Math.abs(b - a - 29) < 8)
      assert.ok(Math.abs(c - b - 176) < 10)
      assert.ok(Math.abs((c + b) / 2 - 311) < 110)
    }
    const names = sign > 0 ? ['SIEGEL'] : ['GIMEL']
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
        const target = [1078, 1092, 1158, 1127]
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
          const glyph = capital(q)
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
    if (sign > 0) {
      // Native A47154. The caped figure of Becker, row by row: its head, the
      // cape at the arm and at the hem. Its right edge melts into the dark there.
      const rows = [1250, 1318, 1378].map(() => [Infinity, -Infinity])
      let top = Infinity
      for (const m of scene) {
        const kind = m.geometry.name
        if (!kind.startsWith('Becker') || !/wax|cloth|silk/.test(kind)) continue
        const pos = m.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const q = new T.Vector3().fromBufferAttribute(pos, i)
          const [x, z] = [q.x * 6, q.z * 6]
          if (Math.hypot((x + 1.98) * 0.9, z + 0.86) > 0.37) continue
          const [u, v] = coords(m, q.x, q.y, q.z)
          top = Math.min(top, v)
          for (const [k, y] of [1250, 1318, 1378].entries())
            if (Math.abs(v - y) < 2) rows[k] = [Math.min(rows[k][0], u), Math.max(rows[k][1], u)]
        }
      }
      assert.ok(Math.abs(top - 1250) < 12, 'head at ' + top)
      for (const [k, left, right] of [
        [1, 1318, 1393],
        [2, 1321, 1389],
      ])
        assert.ok(
          Math.abs(rows[k][0] - left) < 12 && Math.abs(rows[k][1] - right) < 20,
          'cape row ' + rows[k],
        )
    }
    let triangles = 0
    for (const m of scene) {
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite))
      if (!/^(Becker|Siégel|Gimel)/.test(m.geometry.name))
        triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    }
    assert.ok(triangles < (sign > 0 ? 4200 : 1800))
  })
}

test('A47154 · Becker, the slanted first pane and its name', () => {
  const pane = setup(1).find((o) => o.material === secondaryGlass)
  const photo = camera('A47154')
  // Read on the photograph, apart from the Collas print that gave the plan.
  for (const [x, y, u, v] of [
    [-0.5, 0.5, 1255, 1080],
    [0.5, 0.5, 1425, 1061],
    [-0.5, -0.5, 1255, 1475],
    [0.5, -0.5, 1425, 1478],
  ]) {
    const p = pane.localToWorld(new T.Vector3(x, y, 0)).project(photo)
    const off = Math.hypot(1280 * (p.x + 1) - u, 950 * (1 - p.y) - v)
    assert.ok(off < 14, `corner ${x} ${y} is ${off.toFixed(1)} pixels off`)
  }
  // From the head of the first E to the foot of the S.
  const long = 1.345
  for (const [along, y, u, v] of [
    [long - 0.304, 3.47, 1392, 1072],
    [long - 0.098, 1.79, 1418, 1286],
  ]) {
    const p = pane.localToWorld(new T.Vector3(along / long - 0.5, (y - 1.885) / 3.23, 0)).project(photo)
    const off = Math.hypot(1280 * (p.x + 1) - u, 950 * (1 - p.y) - v)
    assert.ok(off < 14, `letters are ${off.toFixed(1)} pixels off`)
  }
})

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

import { vestibule, behindJamb } from '../src/renderer/vestibule.ts'
import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairedShop } from '../src/westShops.ts'
import { workshop } from '../src/boutiques.ts'
import { deck, galleryAt, portals, westNorthCenter } from '../src/model.ts'
import { lens as camera } from './galleryRoof.mjs'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const glass = new T.MeshStandardMaterial({ transparent: true })
const bronze = new T.MeshStandardMaterial()
const stone = new T.MeshStandardMaterial()
const secondaryGlass = glass.clone()
const rearGlass = glass.clone()
const m = {
  glass: { siegel: { material: rearGlass }, becker: { material: glass } },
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
    assert.equal(windows.length, 2)
    if (sign > 0) {
      // Horizontal edge positions in A47154 at the top rail. The central
      // share of the pier is only ~24 px. Earlier openings left over 100.
      // Plate 32 puts SIEGEL's glass at the back of an open vestibule.
      // Use its front jambs to check the outer edge projection.
      const panes = scene.filter((o) => o.material === secondaryGlass)
      assert.equal(panes.length, 2)
      const [leftCase, rightCase] = panes
      const rear = scene.find((o) => o.material === rearGlass)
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
        ...posts.slice(0, 2).map((post) => coords(post, 0, 0.5)[0]),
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
        const target = name === 'SIEGEL' ? [1078, 1092, 1158, 1127] : [1392, 1072, 1418, 1286]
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

test('A47154 · Becker case, letter contact and stepped return', () => {
  const parts = setup(1)
  const pane = parts.find((o) => o.material === glass)
  const letters = parts.find((o) => o.geometry.name === 'ECKER FILS')
  const cloth = parts.find((o) => o.geometry.name === 'A47154 mantle')
  const photo = camera('A47154')
  // Check the glazing independently from the street-parallel opening.
  for (const [x, y, u, v] of [
    [-0.5, 0.5, 1255, 1080],
    [0.5, 0.5, 1425, 1061],
    [-0.5, -0.5, 1255, 1475],
    [0.5, -0.5, 1425, 1478],
  ]) {
    const p = pane.localToWorld(new T.Vector3(x, y, 0)).project(photo)
    assert.ok(Math.hypot(1280 * (p.x + 1) - u, 950 * (1 - p.y) - v) < 11)
  }
  const l = pane.localToWorld(new T.Vector3(-0.5, 0, 0))
  const r = pane.localToWorld(new T.Vector3(0.5, 0, 0))
  assert.ok(l.x - r.x > 0.23 && l.x - r.x < 0.5, 'right end should recede')
  const inPane = new T.Matrix4().copy(pane.matrixWorld).invert()
  const { position, normal } = letters.geometry.attributes
  const seats = new Set()
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) > -0.999) continue
    const p = letters.localToWorld(new T.Vector3().fromBufferAttribute(position, i)).applyMatrix4(inPane)
    assert.ok(
      Math.abs(p.z) < 1e-6 && Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.5,
      'letter misses glass',
    )
    const line = (0.5 - position.getY(i)) * 213
    seats.add([30, 62, 95, 127, 160, 175, 188, 201, 214].findIndex((limit) => line < limit))
  }
  assert.equal(seats.size, 9)
  // The reflected roof continues behind R and FILS in the Collas print.
  const inward = new T.Vector3()
    .subVectors(r, l)
    .cross(new T.Vector3(0, -1, 0))
    .normalize()
  for (const line of [30, 95, 160, 188]) {
    const p = letters.localToWorld(new T.Vector3(0.22, 0.5 - line / 213, -0.5))
    const ray = new T.Raycaster(p.addScaledVector(inward, -0.04), inward, 0, 0.14)
    const hits = ray.intersectObjects(parts, false)
    assert.equal(hits.length, 1, 'opaque panel or obscured inscription')
    assert.equal(hits[0].object, pane)
  }
  const pos = cloth.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const q = cloth.localToWorld(new T.Vector3().fromBufferAttribute(pos, i)).applyMatrix4(inPane)
    assert.ok(q.z < -0.03, 'garment crosses pane')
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

test('SIEGEL · both opaque linings block every rejected corner past the near plane', () => {
  const shop = setup(1)
  const pane = new T.Box3().setFromObject(shop.find((o) => o.material === rearGlass))
  const centre = pane.getCenter(new T.Vector3())
  const sides = shop.filter((o) => {
    if (o.geometry !== cube || o.material.transparent || !o.material.depthWrite) return false
    const b = new T.Box3().setFromObject(o)
    const size = b.getSize(new T.Vector3())
    return (
      Math.abs(size.x - 1.647) < 0.001 &&
      Math.abs(size.y - 3.46) < 0.001 &&
      Math.abs(b.getCenter(new T.Vector3()).z - centre.z) < 2
    )
  })
  assert.equal(sides.length, 2)
  const eye = new T.PerspectiveCamera(56, 1.6)
  const ray = new T.Raycaster()
  let seed = 1925
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  let skipped = 0
  for (let i = 0; i < 512; i++) {
    eye.position.copy(centre).add(new T.Vector3(0.025 + 25 * rnd() ** 2, 8 * rnd() - 4, 72 * rnd() - 36))
    eye.near = 0.02 + 0.39 * rnd()
    eye.lookAt(centre)
    eye.rotateY(rnd() - 0.5)
    eye.rotateX(rnd() - 0.5)
    eye.updateMatrixWorld()
    if (!behindJamb(eye, pane)) continue
    skipped++
    for (const { y } of [pane.min, pane.max])
      for (const { z } of [pane.min, pane.max]) {
        const toPane = new T.Vector3(pane.min.x, y, z).sub(eye.position)
        ray.far = toPane.length()
        ray.set(eye.position, toPane.normalize())
        const hit = ray.intersectObjects(sides, false)[0]
        assert.ok(hit && -hit.point.applyMatrix4(eye.matrixWorldInverse).z > eye.near)
      }
  }
  assert.ok(skipped > 50)
  eye.near = 0.12
  eye.position.set(-9.38, 1.62, -174)
  eye.lookAt(centre)
  eye.updateMatrixWorld()
  assert.ok(behindJamb(eye, pane), 'Grazing sightline through the western gate')
  eye.position.set(15.9, 2.5, 0)
  eye.lookAt(centre)
  eye.updateMatrixWorld()
  assert.ok(!behindJamb(eye, pane), 'View through the portal lost')
})

test('SIEGEL · mirrored rays hit the sign backs through the physical rear glass', () => {
  const parts = setup(1)
  const rear = parts.find((o) => o.material === rearGlass)
  const sign = parts.find((o) => o.geometry.name === 'SIEGEL')
  const display = parts.find((o) => o.geometry.name === 'Herbst 32')
  const view = vestibule({ samples: 4 })
  const scene = new T.Scene()
  const pane = new T.InstancedMesh(plane, view.material, 1)
  pane.setMatrixAt(0, rear.matrixWorld)
  scene.add(pane)
  const box = new T.Box3().setFromObject(pane)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12)
  const centre = box.getCenter(new T.Vector3())
  let draws = 0
  const renderer = {
    setRenderTarget() {},
    render(_, camera) {
      draws++
      camera.updateMatrixWorld()
      assert.ok(camera.layers.isEnabled(4) && camera.layers.isEnabled(5) && !camera.layers.isEnabled(3))
      const paneX = box.min.x,
        original = eye.position
      const d = original.x - paneX
      // Projection onto the plane must match an independent ray toward
      // the virtual point, including lateral motion of the viewer.
      const { normal, position } = sign.geometry.attributes
      let count = 0
      for (let i = 0; i < position.count; i++) {
        if (normal.getZ(i) > -0.99) continue
        const q = sign.localToWorld(new T.Vector3().fromBufferAttribute(position, i))
        const hit = original.clone().lerp(q, d / (q.x - paneX + d))
        const image = q.project(camera)
        const y = T.MathUtils.lerp(box.min.y, box.max.y, (1 + image.y) / 2)
        const z = T.MathUtils.lerp(box.min.z, box.max.z, (1 + image.x) / 2)
        assert.ok(Math.hypot(y - hit.y, z - hit.z) < 1e-5 && image.z > -1)
        count++
      }
      assert.ok(count > 100)
      assert.ok(new T.Box3().setFromObject(display).max.x < camera.position.x + camera.near)
    },
  }
  function render(angle) {
    eye.lookAt(centre)
    eye.rotateY(angle)
    eye.updateMatrixWorld()
    const f = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    view.prepare(renderer, scene, eye, f, 'walk')
  }
  eye.position.set(1.07655, 2.45, 19.32763)
  render(0)
  render(0.01)
  assert.equal(draws, 1)
  eye.position.set(-6, 2.6, 21.1)
  render(0.05)
  assert.equal(draws, 2)
})

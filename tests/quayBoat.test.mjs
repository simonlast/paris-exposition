import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { berth, places, banks, standHeight, walkable, flightFloor } from '../src/model.ts'
import { waterLevel } from '../src/renderer/riverCamera.ts'
import { lens as cameraAt } from './galleryRoof.mjs'
import { mayQuay } from '../tools/studies.mjs'
import { quayWorks } from '../src/quayWorks.ts'
import { quayHall } from '../src/quayHall.ts'
import { quayBoat, blueCoping, poiretCoping } from '../src/quayBoat.ts'
import { flush, group } from '../src/kit.ts'
import { ballRadius, seedlings } from '../src/bedding.ts'
import { carnationWindows } from '../src/carnations.ts'

const invalides = cameraAt('A73764X')
function project(p) {
  const v = p.clone().project(invalides)
  return new T.Vector2(1280 * (1 + v.x), 949.5 * (1 - v.y))
}

test('A73764X · three separate hulls float clear of the quay', () => {
  const hulls = [],
    meshes = []
  let triangles = 0
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush({ add: (...items) => meshes.push(...items) }, null)
  for (const mesh of meshes) {
    const g = mesh.geometry,
      pos = g.attributes.position
    triangles += ((g.index?.count ?? pos.count) * mesh.count) / 3
    if (!(g instanceof T.ExtrudeGeometry)) continue
    g.computeBoundingBox()
    if (g.boundingBox.max.x - g.boundingBox.min.x < 30) continue
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const points = Array.from({ length: pos.count }, (_, j) =>
        new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix),
      )
      hulls.push(points)
    }
  }
  assert.equal(hulls.length, 3)
  hulls.sort((a, b) => b[0].x - a[0].x)
  // Leftmost visible waterline of each colour on the full 2560 × 1899 scan.
  // The bow transitions are partly hidden by the boat in front.
  const marks = [
    [1595, 1182],
    [1768, 1235],
    [2140, 1340],
  ]
  let previous = -Infinity
  for (const [i, points] of hulls.entries()) {
    const coast = points.map((p) => p.z - banks(p.x))
    const lengths = points.map((p) => -(p.x - p.z * 0.1) / Math.hypot(1, 0.1))
    assert.ok(Math.min(...lengths) > previous + 0.5)
    previous = Math.max(...lengths)
    // Keep 30 cm clear of the widest coping face even through the taper.
    const quay = 56 - (blueCoping + 0.195) * Math.hypot(1, 0.1)
    assert.ok(coast.every((b) => b < quay - 0.3))
    assert.ok(points.some((p) => p.y < waterLevel) && points.some((p) => p.y > waterLevel))
    // Clip the non-indexed triangular shell to the actual plane of the Seine.
    const line = []
    for (let j = 0; j < points.length; j++) {
      const a = points[j],
        b = points[j % 3 === 2 ? j - 2 : j + 1]
      if (a.y < waterLevel !== b.y < waterLevel) {
        line.push(project(a.clone().lerp(b, (waterLevel - a.y) / (b.y - a.y))))
      }
    }
    assert.ok(line.length > 2)
    const edge = line.sort((a, b) => a.x - b.x)[0]
    const err = edge.distanceTo(new T.Vector2(...marks[i]))
    console.log('Poiret', i, 'waterline error', err.toFixed(1), 'px')
    assert.ok(err < 32, 'bow drift exceeds 1.25% of scan width')
  }
  console.log('Poiret', triangles, 'triangles', meshes.length, 'batches')
  // PC26 resolves two additional planted treads, the side rails and three apertures per flank.
  // The two recessed faces share one additional visibility-mapped batch.
  // A47155S and A45420S add eight hooked lamps a side to the blue boat, and its painted skin.
  // A45420S fills the blue deck with 40 slatted armchairs, tables and clipped balls.
  assert.ok(triangles <= 150000 && meshes.length <= 44, 'Poiret geometry budget')

  // The four small finials constrain the horizontal spread of the blue
  // bow in 751. Unknown water-level changes limit the vertical fit.
  const camera = cameraAt('751')
  const tips = []
  for (const mesh of meshes.filter((m) => m.geometry.name === 'Poiret standard head')) {
    const v = mesh.geometry.attributes.position
    const apex = new T.Vector3()
    for (let i = 0; i < v.count; i++) if (v.getY(i) > apex.y) apex.fromBufferAttribute(v, i)
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const tip = apex.clone().applyMatrix4(matrix)
      const down = new T.Raycaster(tip, new T.Vector3(0, -1, 0), 0, 2)
      assert.ok(
        down.intersectObjects(
          meshes.filter((o) => o.geometry instanceof T.ExtrudeGeometry),
          false,
        ).length,
        'detached bow standard',
      )
      tip.project(camera)
      tips.push([4235 * (1 + tip.x), 3083.5 * (1 - tip.y)])
    }
  }
  assert.equal(tips.length, 4)
  const targets = [
    [2566, 4710],
    [3042, 4936],
    [3609, 4628],
    [4137, 4809],
  ]
  tips.sort((a, b) => a[0] - b[0])
  const errors = [0, 1].map((k) => Math.max(...tips.map((t, i) => Math.abs(t[k] - targets[i][k]))))
  console.log('751 bow finials max error x and y', errors.map(Math.round), 'px')
  assert.ok(errors[0] < 85, 'bow drift exceeds 1% of Rol scan width')
  assert.ok(errors[1] < 65, 'four finial elevations')
})

test('Plot 55 · braced west elevation in A73764X, clear sightline from 751', () => {
  const scene = new T.Scene()
  quayHall(scene)
  flush({ add: (...items) => items.forEach((o) => scene.add(o)) }, null)
  scene.updateMatrixWorld()
  const camera = cameraAt('751')
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const envelope = new T.Box3().setFromObject(scene)
  assert.ok(!frustum.intersectsBox(envelope), 'hall cuts into the Rol view')
  const signs = scene.children.filter((o) => o.geometry instanceof T.ExtrudeGeometry)
  assert.equal(signs.length, 1)
  const sign = new T.Box3().setFromObject(signs[0]).getSize(new T.Vector3())
  assert.ok(sign.x > 9 && sign.y > 0.55 && sign.z > 0.04, 'missing physical lettering')
  // Visitors pass between its posts on the quay, never through the hall.
  assert.ok(standHeight(-58, 62) < -5 && standHeight(-58, 72) < -5 && walkable(-58, 85))
  const blocks = [],
    braces = []
  for (const mesh of scene.children.filter((o) => o.isInstancedMesh)) {
    mesh.geometry.computeBoundingBox()
    for (let j = 0; j < mesh.count; j++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(j, matrix)
      const axis = new T.Vector3().setFromMatrixColumn(matrix, 1)
      const mid = new T.Vector3().setFromMatrixPosition(matrix)
      if (mid.x < -63 && mid.y < 0 && Math.abs(axis.z) > 3 && axis.y > 1.5) braces.push({ axis, mid })
      blocks.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix))
    }
  }
  // Identify the west clerestory band by span. Keep the underside open
  // between its trestles and below the crossed braces.
  const clerestory = blocks.find(
    (b) => b.max.x < -63 && b.max.z - b.min.z > 10 && b.min.y > 3 && b.max.y - b.min.y > 1,
  )
  assert.ok(clerestory)
  // A73764X, x2290–2420. The two dark diagonal ridges meet at
  // (2359,1020). Test the measured slopes as well as the crossing.
  assert.equal(braces.length, 4)
  const residuals = []
  for (const rear of [false, true]) {
    const bay = braces.filter(({ mid }) => mid.z > 73 === rear)
    assert.equal(bay.length, 2)
    assert.ok(bay[0].axis.z * bay[1].axis.z < 0, 'missing opposite diagonal')
    for (const { axis, mid } of bay) {
      assert.ok(Math.abs(axis.z) > (rear ? 4 : 3))
      if (!rear) continue
      const [intercept, slope] = axis.z > 0 ? [1020.41, -0.359] : [1018.36, 0.429]
      for (const t of [-0.3, 0, 0.3]) {
        const { x, y } = project(mid.clone().addScaledVector(axis, t))
        residuals.push((y - intercept - slope * (x - 2356)) / Math.hypot(1, slope))
      }
    }
  }
  const rms = Math.hypot(...residuals) / Math.sqrt(residuals.length)
  console.log('Plot 55 rear brace line RMS', rms.toFixed(2), 'px')
  assert.ok(rms < 5, 'rear brace drifted by more than a timber width')
  // Probe across two boards and the joint between them. Only the
  // freestanding hoarding, at x ≈ −64.18, should block either board.
  for (const z of [72.08, 72.18, 72.28]) {
    const ray = new T.Raycaster(new T.Vector3(-64, -4.5, z), new T.Vector3(1, 0, 0), 0, 6)
    assert.equal(ray.intersectObjects(scene.children, false).length, 0)
    if (z !== 72.18) {
      ray.ray.origin.x = -65
      assert.ok(ray.intersectObjects(scene.children, false).length > 0)
    }
  }

  // Corners of the band and the eaves, hand picked in the 2560 × 1899 original.
  const { min, max } = clerestory
  const controls = [
    [min.z, max.y, 2180, 824],
    [max.z, max.y, 2488, 824],
    [min.z, min.y, 2180, 863],
    [max.z, min.y, 2488, 863],
    [min.z, envelope.max.y, 2180, 796],
  ]
  const errors = controls.map(([z, y, u, v]) =>
    project(new T.Vector3(min.x, y, z)).distanceTo(new T.Vector2(u, v)),
  )
  console.log('Plot 55 clerestory and eaves max error', Math.max(...errors).toFixed(1), 'px')
  assert.ok(Math.max(...errors) < 26, 'west elevation drift exceeds 1% of scan width')
})

test('Rol and Léon · one quay sign shares a footing, ten boards and a dome', () => {
  const scene = new T.Scene()
  quayWorks(scene)
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, 1)
  const [mesh] = scene.children
  assert.ok(mesh.geometry.index.count / 3 <= 2000)
  const pos = mesh.geometry.attributes.position
  const local = Array.from({ length: pos.count }, (_, i) => new T.Vector3().fromBufferAttribute(pos, i))
  const apex = local.reduce((a, b) => (b.y > a.y ? b : a))
  assert.ok(Math.min(...local.map((p) => p.y)) < -5.955)
  const boards = local.filter((p) => Math.abs(p.z) > 0.44)
  // Distinct gaps in the actual faces, independent of indexing and bevel counts.
  const levels = [...new Set(boards.map((p) => p.y))].sort((a, b) => a - b)
  assert.equal(levels.filter((y, i) => i && y - levels[i - 1] > 0.13).length, 10)
  // Inspect the front and back of each board and the shaft on its axis.
  // A frontal outline can pass with a detached board or too much exposed
  // end grain in the oblique view. Keep a small, nonzero overlap.
  const axis = new T.Vector3(1, 0, 0).transformDirection(mesh.matrixWorld)
  const ray = new T.Raycaster()
  for (let i = 0; i < 10; i++) {
    const centre = new T.Vector3(0, -3.69 + 0.168 * i, 0).applyMatrix4(mesh.matrixWorld)
    function distances(dir) {
      ray.set(centre.clone().addScaledVector(axis, -dir), axis.clone().multiplyScalar(dir))
      return ray.intersectObject(mesh).map((h) => dir * (h.distance - 1))
    }
    const [face, ...behind] = distances(1)
    const edge = distances(-1).at(-1)
    const pole = behind.find((x) => x > face + 0.005)
    assert.ok(face < edge && edge - face < 0.024, 'Rol sign end projects too far')
    assert.ok(edge > pole && edge - pole < 0.006, 'board misses or cuts through shaft')
  }
  const corners = [apex]
  for (const sign of [-1, 1])
    for (const y of [levels.at(-1), levels[0]]) {
      const pts = boards.filter((p) => p.z * sign > 0 && Math.abs(p.y - y) < 0.01)
      corners.push(pts.reduce((c, v) => c.add(v), new T.Vector3()).divideScalar(pts.length))
    }
  const rol = cameraAt('751')
  const targets = [
    [8054, 3979, 1972, 1023],
    [7978, 4055, 1960, 1029],
    [8001, 4744, 1960, 1071],
    [8052, 4122, 1981, 1029],
    [8072, 4810, 1981, 1071],
  ]
  for (const [i, point] of corners.entries()) {
    const world = point.clone().applyMatrix4(mesh.matrixWorld)
    const [u, v, x, y] = targets[i]
    assert.ok(project(world).distanceTo(new T.Vector2(x, y)) < 2)
    const p = world.project(rol)
    assert.ok(Math.hypot(4235 * (1 + p.x) - u, 3083.5 * (1 - p.y) - v) < 14)
  }
})

test('Rol 751 · eight visible bow nosings, eleven planted treads and crossed stair screens', () => {
  const p = places.find((p) => p.kind === 'boat' && p.x > -70)
  const meshes = []
  const before = seedlings().length
  group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush({ add: (item) => meshes.push(item) }, null)
  // Derive a common stair frame from a rendered tread.
  const boxes = []
  for (const mesh of meshes.filter((m) => m.geometry instanceof T.BoxGeometry)) {
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4()
      mesh.getMatrixAt(i, m)
      const size = new T.Vector3().setFromMatrixScale(m)
      boxes.push({ m, size })
    }
  }
  const treads = boxes.filter(
    ({ size }) => size.z > 2.65 && size.z < 2.75 && Math.abs(size.x - 0.907) < 0.001 && size.y < 0.06,
  )
  assert.equal(treads.length, 11)
  const frame = new T.Matrix4().extractRotation(treads[0].m)
  frame.setPosition(new T.Vector3().setFromMatrixPosition(treads[0].m))
  const local = frame.clone().invert()
  const cube = new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5))
  const bounds = ({ m }) => cube.clone().applyMatrix4(local.clone().multiply(m))
  const stairs = treads.map(bounds).sort((a, b) => a.min.x - b.min.x)
  const targets = [
    [440, 5470],
    [774, 5466],
    [1095, 5461],
    [1404, 5455],
    [1705, 5449],
    [1997, 5446],
    [2280, 5442],
    [2555, 5437],
  ]
  const rol = cameraAt('751')
  const errors = targets.map(([u, v], i) => {
    const q = stairs
      .at(i - targets.length)
      .max.clone()
      .applyMatrix4(frame)
      .project(rol)
    return Math.hypot(4235 * (1 + q.x) - u, 3083.5 * (1 - q.y) - v)
  })
  const rms = Math.sqrt(errors.reduce((sum, d) => sum + d * d, 0) / errors.length)
  console.log('Rol bow nosings RMS', rms.toFixed(2), 'px')
  assert.ok(rms < 16 && Math.max(...errors) < 22)
  const pots = boxes
    .filter(({ size }) => [size.x, size.y, size.z].every((v) => Math.abs(v - 0.25) < 0.001))
    .map(bounds)
    // Ten more tubs stand on the deck.
    .filter(({ min, max }) => stairs.some((t) => min.x >= t.min.x && max.x <= t.max.x))
  assert.equal(pots.length, 4 * stairs.length)
  // Each clipped ball must sit in its tub despite the variation in height.
  // Its dark heart is the first 104 vertices.
  const crowns = meshes.find((o) => o.geometry.name === 'Clipped ball')
  assert.ok(crowns.count >= pots.length)
  const crown = crowns.geometry.attributes.position
  const planted = new Set()
  for (let i = 0; i < crowns.count; i++) {
    const m = new T.Matrix4()
    crowns.getMatrixAt(i, m)
    m.premultiply(local)
    const p = new T.Vector3()
    const heart = new T.Box3()
    for (let j = 0; j < 104; j++) heart.expandByPoint(p.fromBufferAttribute(crown, j).applyMatrix4(m))
    const c = heart.getCenter(p)
    const soil = pots.find((b) => c.x > b.min.x && c.x < b.max.x && c.z > b.min.z && c.z < b.max.z)
    if (!soil) continue
    assert.ok(Math.abs(heart.min.y - soil.max.y) < 0.015, 'ball floats or sinks')
    assert.ok(!planted.has(soil), 'two balls in one tub')
    planted.add(soil)
  }
  assert.equal(planted.size, pots.length)
  const supports = boxes.filter(({ size }) => size.z > 2.55 && size.z < 2.6 && size.y > 0.01).map(bounds)
  for (const tread of stairs) {
    const under = supports.filter(
      (b) => Math.abs(tread.min.x - b.min.x) < 0.001 && Math.abs(tread.max.x - b.max.x) < 0.001,
    )
    const top = Math.max(...under.map((b) => b.max.y))
    assert.ok(
      Math.abs(top - tread.min.y) < 0.001,
      'backing must meet underside without crossing the tread',
    )
    assert.equal(
      under.filter((b) => Math.abs(top - b.max.y) < 0.001).length,
      1,
      'single bearing under each stair',
    )
    const supported = pots.filter(
      ({ min, max }) =>
        min.x >= tread.min.x &&
        max.x <= tread.max.x &&
        min.z >= tread.min.z &&
        max.z <= tread.max.z &&
        min.y < tread.max.y &&
        max.y > tread.max.y,
    )
    assert.equal(supported.length, 4, 'pot overhang or gap')
  }
  const strips = new Map()
  for (const { m, size } of boxes) {
    const s = local.clone().multiply(m)
    const [a, b] = [-0.5, 0.5]
      .map((y) => new T.Vector3(0, y, 0).applyMatrix4(s))
      .sort((a, b) => a.x - b.x)
    if (
      Math.abs(a.z) < 1.28 ||
      Math.abs(a.z) > 1.33 ||
      a.x < stairs[0].min.x - 0.001 ||
      b.x > stairs.at(-1).max.x + 0.001 ||
      b.x - a.x < 0.01 ||
      Math.abs(a.y - b.y) < 0.01
    )
      continue
    const slope = (b.y - a.y) / (b.x - a.x)
    assert.ok(Math.abs(Math.abs(slope) - 1) < 0.002)
    assert.ok(
      Math.abs(a.z) - size.x / 2 < 1.29 && Math.abs(a.z) + size.x / 2 < 1.35,
      'detached from backing or beyond lip',
    )
    for (const point of [a, b]) {
      assert.ok(
        stairs.some(
          (t) => point.x >= t.min.x - 0.001 && point.x <= t.max.x + 0.001 && point.y < t.min.y + 0.001,
        ),
        'strip projects through stair',
      )
    }
    const family = 2 * Math.sign(a.z) + Math.sign(slope)
    if (!strips.has(family)) strips.set(family, [])
    strips.get(family).push(a.x - a.y * Math.sign(slope))
  }
  assert.equal(strips.size, 4)
  for (const intercepts of strips.values()) {
    const axes = intercepts.sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.005)
    assert.ok(axes.length > 42)
    for (let i = 1; i < axes.length; i++) assert.ok(Math.abs(axes[i] - axes[i - 1] - 0.15) < 0.008)
  }
})

test('PC26 and Rol · stair lights, low guards and narrowed landing', () => {
  const p = places.find((p) => p.kind === 'boat' && berth(p).blue)
  const b = berth(p)
  const scene = new T.Scene()
  group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, new T.MeshBasicMaterial())
  scene.updateMatrixWorld()
  const bow = new T.Matrix4().makeRotationY(-T.MathUtils.degToRad(p.rot)).setPosition(p.x, 0, p.z)
  bow.multiply(
    new T.Matrix4().makeRotationY(-T.MathUtils.degToRad(b.angle)).setPosition(b.x, waterLevel, b.z),
  )
  bow.multiply(new T.Matrix4().makeTranslation(3, 0, 0))
  const local = bow.clone().invert()
  const ray = new T.Raycaster()
  const rol = cameraAt('751')
  const hit = (x, y, z, dy, dz) => {
    ray.set(new T.Vector3(x, y, z).applyMatrix4(bow), new T.Vector3(0, dy, dz).transformDirection(bow))
    const first = ray.intersectObjects(scene.children, false)[0]
    assert.ok(first, 'open surface at ' + [x, y, z])
    return first.point.applyMatrix4(local)
  }
  const near = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.002, actual + ' vs ' + expected)
  const check = (point, u, v, limit) => {
    const q = point.applyMatrix4(bow).project(rol)
    const error = Math.hypot(4235 * (1 + q.x) - u, 3083.5 * (1 - q.y) - v)
    assert.ok(error < limit, 'Rol bow error at ' + [u, v] + ' = ' + error.toFixed(1))
  }
  for (const side of [-1, 1]) {
    const depth = (x, y) => side * hit(x, y, side * 2.1, 0, -side).z
    near(depth(1.9, 1.5), 1.78) // dark recess beyond the cabin end
    for (const [left, right, bottom, top] of [
      [2.413, 3.188, 1.49, 2.08],
      [3.188, 3.963, 1.49, 2.08],
      [5.18, 5.82, 0.82, 1.69],
    ]) {
      const x = (left + right) * 0.5
      near(depth(x, bottom), 1.3515)
      near(depth(x, top), 1.3515)
      for (let j = 1; j < 10; j++) {
        const y = bottom + ((top - bottom) * j) / 10
        near(depth(x, y), 1.258)
        for (const sign of [-1, 1]) {
          const jamb = sign < 0 ? left : right
          near(depth(jamb, y), 1.348)
          near(depth(jamb - sign * 0.03, y), 1.304)
          near(depth(jamb - sign * 0.043, y), 1.258)
          // Inspect the edge from inside the recess. A dark box
          // pasted on top of a solid backing cannot clear these rays.
          for (const [d, w] of [
            [1.318, 0.024],
            [1.272, 0.036],
          ]) {
            ray.set(
              new T.Vector3(x, y, side * d).applyMatrix4(bow),
              new T.Vector3(sign, 0, 0).transformDirection(bow),
            )
            const first = ray.intersectObjects(scene.children, false)[0]
            assert.ok(first, 'open jamb')
            near(first.point.applyMatrix4(local).x, jamb - sign * w)
          }
        }
      }
      for (const dir of [-1, 1]) {
        const point = hit(x, (bottom + top) * 0.5, side * 1.267, dir, 0)
        near(point.y, (dir === 1 ? top : bottom + 0.012) - dir * 0.023)
      }
    }
    // The faces must land in opposite unused margins of the blue
    // deck row. A mirrored UV or a floor mapping would sample the
    // wrong side of the boat, or even the neighbouring deck.
    const lights = scene.children.find((o) => o.geometry.name === 'Poiret bow')
    assert.equal(lights?.count, 1)
    const { position, normal, uv } = lights.geometry.attributes
    let corners = 0
    for (let i = 0; i < position.count; i++) {
      if (position.getX(i) > 12 || normal.getZ(i) !== side) continue
      const u = side * 32 * (uv.getX(i) - 0.5)
      const v = 24 * (uv.getY(i) - 0.5)
      assert.ok(u > 12.5 && u < 14.5 && v > -10.25 && v < -6)
      near(u, 12.4 + position.getY(i))
      near(v, -4.1 - position.getX(i))
      corners++
    }
    assert.equal(corners, 12) // two triangles per pane after merging
    near(depth(3.188, 1.8), 1.348)
    // Full walkway between the stair and the rail. Test the actual deck top.
    for (const x of [3, 6, 8.8, 10, 11.9]) near(hit(x, 4, side * 1.86, -1, 0).y, 0.6)
    near(hit(14, 4, side * 1.25, -1, 0).y, 0.86)
    near(hit(14, 4, side * 1.55, -1, 0).y, 0.6)
  }
  for (const [x, u, v] of [
    [5.18, 170, 5631],
    [5.82, 400, 5598],
  ]) {
    const jamb = hit(x, 1.45, 2.1, 0, -1)
    near(jamb.z, 1.348)
    const corner = hit(x, 1.69, 2.1, 0, -1)
    near(corner.z, 1.3515)
    check(corner, u, v, 16)
  }
  for (const [x, u, v] of [
    [8.271, 1350, 5715],
    [9.267, 1700, 5655],
    [10.264, 2025, 5593],
    [11.26, 2335, 5540],
  ]) {
    const post = hit(x, 0.9, 3, 0, -1)
    near(post.z, 2.4375)
    check(hit(x, 2, post.z, -1, 0), u, v, 21)
  }
  // Inspect the fitted tube ends, their real bores and supports. Cast
  // from just outside each open end, along the actual transformed axis.
  const tubes = scene.children.find((o) => o.geometry.name === 'Poiret landing tube')
  assert.equal(tubes.count, 4)
  const ends = []
  for (let i = 0; i < tubes.count; i++) {
    const m = new T.Matrix4()
    tubes.getMatrixAt(i, m)
    const left = new T.Vector3(-0.5, 0, 0).applyMatrix4(m)
    const right = new T.Vector3(0.5, 0, 0).applyMatrix4(m)
    const axis = right.clone().sub(left)
    const length = axis.length()
    axis.normalize()
    ray.set(left.clone().addScaledVector(axis, -0.002), axis)
    ray.far = length - 0.025
    assert.equal(ray.intersectObjects(scene.children, false).length, 0, 'capped or obstructed tube')
    ray.far = Infinity
    if (i % 2 === 0) ends.push(left.applyMatrix4(local), right.applyMatrix4(local))
  }
  const tubeMarks = [
    [3507, 5098],
    [3714, 5190],
    [3455, 5224],
    [3665, 5174],
  ]
  for (const [i, p] of ends.entries()) check(p, ...tubeMarks[i], 10)
  for (const [x, z] of [
    [16.565, -0.72],
    [16.675, 0.76],
    [16.055, 0.627],
  ]) {
    ray.set(new T.Vector3(x, 1.2, z).applyMatrix4(bow), new T.Vector3(0, -1, 0))
    const parts = ray.intersectObjects(scene.children, false)
    const foot = parts.find((h) => h.object.geometry instanceof T.BoxGeometry)
    const outer = parts.find((h) => h.object === tubes)
    const transform = new T.Matrix4()
    foot.object.getMatrixAt(foot.instanceId, transform)
    const bottom = new T.Vector3(0, -0.5, 0).applyMatrix4(transform).applyMatrix4(local)
    assert.ok(bottom.y < 0.86 && bottom.y > 0.82, 'foot misses cap')
    tubes.getMatrixAt(outer.instanceId, transform)
    const radius = new T.Vector3().setFromMatrixScale(transform).y
    assert.ok(foot.point.y > outer.point.y - 2 * radius, 'tube above foot')
  }
})

test('A45420S · blue gangway spans both landings through the deck rail', () => {
  const boat = places.find((p) => p.kind === 'boat' && p.x > -70)
  const scene = new T.Scene()
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, new T.MeshBasicMaterial())
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  // Locate each landing independently in the bank frame. The head
  // is set into the deck and the foot reaches the centre of the coping.
  function at(t, side = 0) {
    const a = -63.09 + 0.765 * t + 0.949 * side,
      d = -5.406 + 2.306 * t - 0.315 * side
    return new T.Vector3(
      (a + 0.1 * d) / Math.sqrt(1.01),
      -4.98 - 0.75 * t,
      56 + (d - 0.1 * a) / Math.sqrt(1.01),
    )
  }
  for (const side of [-0.4, 0, 0.4]) {
    for (const t of [0.02, 0.5, 0.98]) {
      const top = at(t, side)
      ray.set(top.clone().setY(-4), new T.Vector3(0, -1, 0))
      ray.far = 2
      const hits = ray.intersectObjects(scene.children, false)
      assert.ok(
        hits.length && Math.abs(hits[0].point.y - top.y) < 0.018,
        'gangway gap or intrusion at ' + [side, t],
      )
    }
    // The raised end of the deck meets the head without a gap.
    const step = at(-0.06, side)
    ray.set(step.clone().setY(-4.8), new T.Vector3(0, -1, 0))
    const [floor] = ray.intersectObjects(scene.children, false)
    assert.ok(Math.abs(floor.point.y + 4.98) < 0.012, 'gangway misses deck ' + floor.point.y)
    const path = at(1, side).sub(at(0, side))
    for (const rise of [0.12, 0.48, 0.91]) {
      const eye = at(-0.23, side)
      eye.y += rise
      ray.set(eye, path.clone().normalize())
      ray.far = path.length() * 1.2
      assert.ok(
        !ray.intersectObjects(scene.children, false).length,
        'blue berth obstructed at ' + [side, rise],
      )
    }
  }
})

test('A73764X · ten Amours openings, fixed end frames and registered spacing', () => {
  const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
  const scene = new T.Scene()
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  const matrix = new T.Matrix4()
  const axes = [],
    ends = []
  for (const mesh of scene.children) {
    const g = mesh.geometry
    if (g.name !== 'amours-trellis' && g.type !== 'BoxGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const u = matrix.elements
      if (g.name === 'amours-trellis') {
        if (u[10] < 0) {
          const opening = new T.Vector3(0, 0.385, 0).applyMatrix4(matrix)
          axes.push(project(opening).x)
        }
      } else if (Math.abs(u[5] - 0.038) < 1e-5 && Math.abs(Math.hypot(u[0], u[2]) - 0.88) < 1e-4) {
        // Top and bottom rails of the two slim metal surrounds. Use only riverward windows.
        const p = new T.Vector3().setFromMatrixPosition(matrix)
        if (p.z - banks(p.x) < 48) ends.push(p)
      }
    }
  }
  // Native horizontal centres in x1800–2020, y1190–1310. Check agreement
  // in pitch separately from the common offset due to berth and camera.
  const photo = [1829, 1845, 1860, 1878, 1896, 1914, 1933, 1953, 1973, 1996]
  axes.sort((a, b) => a - b)
  assert.equal(axes.length, photo.length)
  const deltas = axes.map((x, i) => x - photo[i])
  const mean = deltas.reduce((sum, x) => sum + x, 0) / deltas.length
  const rms = Math.sqrt(deltas.reduce((sum, x) => sum + (x - mean) ** 2, 0) / deltas.length)
  console.log('Amours mean horizontal offset and centred RMS in px', mean.toFixed(1), rms.toFixed(1))
  assert.ok(Math.abs(mean) < 37 && rms < 2)
  ends.sort((a, b) => b.x - a.x)
  assert.equal(ends.length, 4)
  // The hull places the near end too far left. Preserve the independent
  // check, including its systematic error, when changing the arches.
  const rectangles = [new T.Vector2(1784, 1210), new T.Vector2(2065, 1287)]
  for (const [i, target] of rectangles.entries()) {
    const centre = project(ends[i * 2].lerp(ends[i * 2 + 1], 0.5))
    assert.ok(centre.distanceTo(target) < [17, 76][i])
  }
})

test('A47104S · Amours openings are recessed and guard wires terminate at the rails', () => {
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
  group(-berth(boat).x, -waterLevel, -berth(boat).z, 0, () => quayBoat(boat))
  flush(scene, null)
  scene.updateMatrixWorld()
  const boxes = [],
    skin = []
  const matrix = new T.Matrix4()
  for (const mesh of scene.children) {
    const g = mesh.geometry
    if (g.type === 'BoxGeometry' || g.type === 'ExtrudeGeometry' || g.name === 'Amours arch')
      skin.push(mesh)
    if (g.type !== 'BoxGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      boxes.push(matrix.clone().invert())
    }
  }
  const ray = new T.Raycaster()
  for (const side of [-1, 1]) {
    const at = (x, y) => {
      ray.set(new T.Vector3(side * x, y, 3 * side), new T.Vector3(0, 0, -side))
      return side * ray.intersectObjects(skin, false)[0].point.z
    }
    for (let j = 0; j < 10; j++) {
      const x = (j - 4.5) * 2.26
      const reveal = at(x, 1.715) - at(x, 1.24)
      assert.ok(reveal > 0.2 && reveal < 0.26, 'Missing reveal ' + [side, j])
      assert.ok(at(x, 0.76) > 2.48, 'Missing sill ' + [side, j])
    }
  }
  assert.equal(supportedNets(scene, boxes), 24)
})

function supportedNets(scene, boxes) {
  let panes = 0
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  for (const mesh of scene.children) {
    if (mesh.geometry.name !== 'amours-net') continue
    const pos = mesh.geometry.attributes.position
    // The first and third vertices are the opposite ends of each wire.
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      panes++
      assert.equal(pos.count, 45 * 6)
      for (let j = 0; j < pos.count; j += 6)
        for (const end of [j, j + 2]) {
          p.fromBufferAttribute(pos, end).applyMatrix4(matrix)
          const q = new T.Vector3()
          assert.ok(
            boxes.some((inverse) => {
              q.copy(p).applyMatrix4(inverse)
              return Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) < 0.501
            }),
            'Unsupported net end ' + p.toArray(),
          )
        }
    }
  }
  return panes
}

test('A47104S · level planting bed, ten raised scallops clear of the fans on each side', () => {
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
  group(-berth(boat).x, -waterLevel, -berth(boat).z, 0, () => quayBoat(boat))
  flush(scene, null)
  scene.updateMatrixWorld()
  const channels = scene.children.filter((mesh) => mesh.geometry.name === 'amours-trough')
  const ray = new T.Raycaster()
  const matrix = new T.Matrix4()
  const p = new T.Vector3()
  let count = 0
  for (const mesh of scene.children) {
    if (mesh.geometry.name !== 'amours-trellis') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const pos = mesh.geometry.attributes.position
      let crest = -Infinity
      for (let j = 0; j < pos.count; j++) {
        p.fromBufferAttribute(pos, j).applyMatrix4(matrix)
        crest = Math.max(crest, p.y)
        if (p.y > 0.82 && Math.abs(p.z) > 2.479) {
          const dx = Math.abs(p.x - matrix.elements[12])
          const clear = Math.hypot(2.26 - dx, p.y - 0.82)
          assert.ok(clear > 0.855, 'A trellis tip projects through the neighbouring opening')
        }
      }
      const x = matrix.elements[12]
      const z = Math.sign(matrix.elements[14]) * 2.69
      function height(x, y, dy) {
        ray.set(new T.Vector3(x, y, z), new T.Vector3(0, dy, 0))
        const [hit] = ray.intersectObjects(channels, false)
        assert.ok(hit)
        return hit.point.y
      }
      const peak = height(x, 2, 1)
      assert.ok(peak - crest > 0.025 && peak - crest < 0.055)
      const foot = height(x - 1.13, 2, 1)
      assert.ok(peak - foot > 0.17 && peak - foot < 0.2)
      for (const offset of [0, 0.51, 1.1])
        assert.ok(Math.abs(height(x + offset, 2.5, -1) - 2.357) < 1e-4)
      count++
    }
  }
  assert.equal(count, 20)
})

test('Plot 55 · daylight across the clerestory, capped panels and recessed entrance', () => {
  const scene = new T.Scene()
  quayHall(scene)
  flush(scene, null)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const across = new T.Vector3(1, 0, 0)
  const shore = new T.Vector3(0, 0, 1)
  function hits(x, y, z, d) {
    ray.set(new T.Vector3(x, y, z), d)
    return ray.intersectObjects(scene.children, false)
  }
  for (const z of [70.2, 73, 75.8, 79]) {
    for (const y of [4.61, 5.26]) {
      const panes = hits(-66, y, z, across)
      assert.equal(panes.length, 2)
      assert.ok(panes.every((h) => h.object.material.transparent && !h.object.material.depthWrite))
    }
    for (const y of [0.3, 2.2, 4.83, 5.7]) {
      const [cover] = hits(-66, y, z, across)
      assert.ok(!cover.object.material.transparent && cover.point.x < -63.5)
    }
  }
  // The 11.8 px western rhythm at 30 px/m is resolvable in A73764X.
  // Check the cut between neighboring eave teeth, leaving the roof position fixed.
  const depth = (z) => hits(-66, 6.18, z, across)[0].distance
  assert.ok(depth(74.645) - depth(74.45) > 0.32)
  assert.ok(Math.abs(depth(74.45) - depth(74.84)) < 0.001)
  const front = (x) => hits(-57.83 + x, 2.4, 67, shore)[0].distance
  assert.ok(front(0) - front(1.57) > 0.19)
  assert.ok(front(4.48) - front(3.78) > 0.19)
})

test('Amours · the trough shadow crosses the terminal bays and stops at the landing', () => {
  const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
  const scene = new T.Scene()
  group(-berth(boat).x, -waterLevel, -berth(boat).z, 0, () => quayBoat(boat))
  flush(scene, null)
  scene.updateMatrixWorld()
  const wall = scene.children.find((o) => o.geometry.name === 'Amours arch')
  const channels = scene.children.filter((o) => o.geometry.name === 'amours-trough')
  const ray = new T.Raycaster()
  for (const face of [-1, 1]) {
    function uvAt(x, y) {
      ray.set(new T.Vector3(x, y, face * 3), new T.Vector3(0, 0, -face))
      const hit = ray.intersectObject(wall, false)[0]
      assert.ok(hit && Math.abs(hit.point.z - face * 2.48) < 0.00001)
      return hit.uv
    }
    for (const end of [-1, 1]) {
      const inside = uvAt(end * 11.29, 2)
      const outside = uvAt(end * 11.31, 2)
      const landing = face === 1 && end === 1
      assert.ok(Math.abs(inside.y - outside.y) < 1e-5)
      assert.ok(Math.abs(inside.x - outside.x) < 0.001)
      const jump = (uvAt(end * 13.19, 2).x - uvAt(end * 13.21, 2).x) * 3584
      assert.ok(Math.abs(jump + end * 2 - (landing ? 3136 : 0)) < 0.01)
      const outer = uvAt(end * 14.4, 2)
      assert.equal(outer.x < 0.11, landing)
      ray.set(new T.Vector3(end * 14.4, 2, face * 2.61), new T.Vector3(0, 1, 0))
      assert.equal(ray.intersectObjects(channels, false).length > 0, !landing)
    }
  }
})

test('Poiret · slatted chairs meet their decks and both uprights, paired canopies meet their poles', () => {
  const scene = new T.Scene()
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, null)
  const feet = [],
    decks = [],
    backs = [],
    posts = [],
    canopies = [],
    poles = [],
    seats = []
  for (const mesh of scene.children) {
    const g = mesh.geometry
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4()
      mesh.getMatrixAt(i, m)
      const s = new T.Vector3().setFromMatrixScale(m)
      if (g.type === 'BoxGeometry') {
        if (s.x > 18 && Math.abs(s.z - 5.12) < 0.001 && Math.abs(s.y - 0.15) < 0.001)
          decks.push(m.clone().invert())
        if (Math.abs(s.x - 0.027) < 0.001 && Math.abs(s.z - 0.024) < 0.001 && s.y > 0.4) {
          feet.push(new T.Vector3(0, -0.5, 0).applyMatrix4(m))
          if (s.y > 0.8) posts.push(m.clone().invert())
        }
        if (s.distanceTo(new T.Vector3(0.42, 0.037, 0.42)) < 0.001)
          seats.push(new T.Vector3().setFromMatrixPosition(m))
      }
      if (g.name === 'Poiret slats') backs.push({ m, g })
      if (g.name === 'Poiret canopy') canopies.push({ m, g })
      if (g.type === 'CylinderGeometry' && Math.abs(s.x - 0.017) < 0.001 && s.y > 1.8)
        poles.push(m.clone().invert())
    }
  }
  assert.equal(decks.length, 3)
  assert.ok(backs.length >= 40, 'chairs ' + backs.length)
  assert.equal(feet.length, backs.length * 4)
  assert.equal(posts.length, backs.length * 2)
  assert.equal(seats.length, backs.length)
  for (const [i, p] of seats.entries())
    for (const q of seats.slice(i + 1)) assert.ok(p.distanceTo(q) > 0.6, 'overlapping chairs')
  for (const foot of feet) {
    const hits = decks.filter((inv) => {
      const p = foot.clone().applyMatrix4(inv)
      return Math.abs(p.x) < 0.499 && Math.abs(p.z) < 0.499 && Math.abs(p.y - 0.5) < 0.001
    })
    assert.equal(hits.length, 1, 'chair misses deck')
  }
  const p = new T.Vector3()
  for (const { m, g } of backs) {
    const pos = g.attributes.position
    // Measure the centre of each rail end from the real bar vertices.
    for (let i = 0; i < 8; i++) {
      const box = new T.Box3()
      for (let k = 0; k < 24; k++) box.expandByPoint(p.fromBufferAttribute(pos, 24 * i + k))
      for (const z of [box.min.z, box.max.z]) {
        const tip = box.getCenter(new T.Vector3()).setZ(z).applyMatrix4(m)
        assert.equal(
          posts.filter((inv) => {
            p.copy(tip).applyMatrix4(inv)
            return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 0.499
          }).length,
          1,
          'detached chair slat',
        )
      }
    }
  }
  assert.equal(canopies.length, 11)
  assert.equal(poles.length, canopies.length)
  for (const { m, g } of canopies) {
    const tip = new T.Vector3().fromBufferAttribute(g.attributes.position, 0).applyMatrix4(m)
    assert.equal(
      poles.filter((inv) => {
        p.copy(tip).applyMatrix4(inv)
        return Math.hypot(p.x, p.z) < 0.1 && p.y < 0.5 && p.y > 0.48
      }).length,
      1,
      'detached canopy',
    )
  }
})
test('A45420S · every chair and table of the blue deck stands on its own step', () => {
  const p = places.find((p) => p.kind === 'boat' && p.x > -70)
  const scene = new T.Scene()
  group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, new T.MeshBasicMaterial())
  scene.updateMatrixWorld()
  const standing = scene.children.filter((o) => o.geometry.userData.feet)
  const count = (name) => standing.reduce((n, o) => n + (o.geometry.name === name ? o.count : 0), 0)
  assert.ok(
    count('Poiret armchair') >= 25 && count('Poiret table') >= 6 && count('Poiret folding table') >= 3,
  )
  const floors = scene.children.filter((o) => !standing.includes(o))
  const ray = new T.Raycaster(),
    m = new T.Matrix4()
  for (const mesh of standing)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const ground = mesh.geometry.userData.feet.map((f) => {
        const foot = new T.Vector3(...f).applyMatrix4(m)
        ray.set(foot.clone().setY(foot.y + 0.1), new T.Vector3(0, -1, 0))
        const [hit] = ray.intersectObjects(floors, false)
        assert.ok(hit && Math.abs(hit.distance - 0.1) < 0.012, mesh.geometry.name + ' ' + i + ' floats')
        return hit.point.y
      })
      assert.ok(Math.max(...ground) - Math.min(...ground) < 0.005, 'across a step')
    }
})

test('A73764X · six Délices parasols, spacing, heights and apparent width', () => {
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x < -100)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  // Native crest x,y and approximate hem width. The two nearest skirts overlap
  // and the last one meets the black border. No common offset is subtracted.
  const marks = [
    [2145, 1124, 65],
    [2216, 1151, 70],
    [2307, 1169, 78],
    [2371, 1179, 78],
    [2418, 1194, 81],
    [2480, 1201, 84],
  ]
  const caps = []
  for (const mesh of scene.children.filter((o) => o.geometry.name === 'Poiret canopy')) {
    const pos = mesh.geometry.attributes.position
    const m = new T.Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const box = new T.Box2()
      for (let j = 0; j < pos.count; j++)
        box.expandByPoint(project(new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(m)))
      const tip = project(new T.Vector3().fromBufferAttribute(pos, 0).applyMatrix4(m))
      caps.push([tip.x, tip.y, box.max.x - box.min.x])
    }
  }
  assert.equal(caps.length, marks.length)
  caps.sort((a, b) => a[0] - b[0])
  const rms = [0, 1, 2].map(
    (k) => Math.hypot(...caps.map((q, i) => q[k] - marks[i][k])) / Math.sqrt(marks.length),
  )
  console.log(
    'Délices parasol RMS (x,y,width) px',
    rms.map((x) => x.toFixed(1)),
  )
  assert.ok(rms[0] < 22 && rms[1] < 15 && rms[2] < 8)
})
test('Amours and Délices · each sloping handrail terminates in a single post at deck level', () => {
  for (const boat of places.filter((p) => p.kind === 'boat' && p.x < -70)) {
    const scene = new T.Scene()
    group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
    flush(scene, null)
    const boxes = [],
      posts = [],
      ends = []
    for (const mesh of scene.children.filter((o) => o.geometry.type === 'BoxGeometry')) {
      for (let i = 0; i < mesh.count; i++) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        boxes.push(m.clone().invert())
        const s = new T.Vector3().setFromMatrixScale(m)
        if (s.x < 0.06 && s.z < 0.06 && m.elements[5] > 0.9) posts.push(m.clone().invert())
        if (Math.abs(s.x - 0.033) < 1e-5 && Math.abs(s.z - 0.034) < 1e-5 && m.elements[5] < -0.2)
          ends.push(new T.Vector3(0, -0.5, 0).applyMatrix4(m))
      }
    }
    if (berth(boat).red) assert.equal(supportedNets(scene, boxes), 2)
    assert.equal(ends.length, 6)
    for (const point of ends) {
      const inPost = posts.filter((inv) => {
        const p = point.clone().applyMatrix4(inv)
        return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 0.499
      })
      assert.equal(inPost.length, 1, 'gap or duplicate at ' + point.toArray())
    }
  }
})
test('Poiret · three deck tops clear the side lights, with a shared metric scale', () => {
  const scene = new T.Scene()
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, null)
  const tops = scene.children.filter((o) => o.geometry.name === 'Poiret deck')
  const m = new T.Matrix4()
  const rows = []
  for (const slab of tops) {
    assert.equal(slab.count, 1)
    slab.getMatrixAt(0, m)
    const { position, normal, uv } = slab.geometry.attributes
    const size = new T.Vector3().setFromMatrixScale(m)
    const row = slab.geometry.userData.row
    rows.push(row)
    if (row === -8)
      assert.ok(size.x / 2 < 11, 'blue deck must leave 1 m before the stair-light atlas patches')
    let top = 0
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      if (normal.getY(i) <= 0) {
        assert.equal(u + v, 0)
        continue
      }
      top++
      const x = position.getX(i) * size.x,
        z = position.getZ(i) * size.z
      assert.ok(Math.abs(32 * (u - 0.5) - x) < 1e-5)
      assert.ok(Math.abs(24 * (v - 0.5) - row + z) < 1e-5)
    }
    assert.equal(top, 4)
  }
  assert.deepEqual(
    rows.sort((a, b) => a - b),
    [-8, 0, 8],
  )
})

test('Plot 55 · all eight braces finish inside their supporting timbers', () => {
  const scene = new T.Scene()
  quayHall(scene)
  flush(scene, null)
  const timbers = [],
    braces = []
  const v = new T.Vector3()
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4()
      mesh.getMatrixAt(i, m)
      if (m.elements[13] >= 0) continue
      const axis = new T.Vector3().setFromMatrixColumn(m, 1)
      if (Math.abs(axis.z) > 3 && axis.y > 1.5) braces.push(m)
      else timbers.push(m.invert())
    }
  }
  assert.equal(braces.length, 8)
  for (const brace of braces)
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5]) {
          const p = new T.Vector3(x, y, z).applyMatrix4(brace)
          assert.ok(
            timbers.some((inv) => {
              v.copy(p).applyMatrix4(inv)
              return Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) < 0.5
            }),
            'exposed cut at ' + p.toArray(),
          )
        }
})

test('The low camera route remains at eye height over each restaurant deck', () => {
  const scene = new T.Scene()
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, null)
  const m = new T.Matrix4()
  let count = 0
  for (const o of scene.children) {
    if (o.geometry.name !== 'Poiret deck' || o.geometry.userData.row < 0) continue
    o.getMatrixAt(0, m)
    const length = new T.Vector3().setFromMatrixScale(m).x
    for (const offset of [o.geometry.userData.row === 0 ? -0.08 : -0.25, 0, 0.25])
      for (let i = -69; i <= 69; i++) {
        const p = new T.Vector3((i * 0.2) / length, 0.5, offset / 5.12).applyMatrix4(m)
        const floor = flightFloor(p.x, p.z)
        assert.ok(Math.abs(floor - p.y - 1.7) < 1e-4)
        assert.equal(+floor.toFixed(4), floor)
      }
    count++
  }
  assert.equal(count, 2)
  for (const [x, z, y] of [
    [-116.727, 61.406, -3.71],
    [-95.34, 58.805, -3.58],
  ])
    assert.ok(flightFloor(x, z) <= y)
})

test('Amours · all five cloth skirts clear the aisle at eye height', () => {
  const scene = new T.Scene()
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, null)
  const deck = scene.children.find(
    (o) => o.geometry.name === 'Poiret deck' && o.geometry.userData.row === 0,
  )
  const m = new T.Matrix4()
  deck.getMatrixAt(0, m)
  const centre = new T.Vector3(0, 0.5, 0).applyMatrix4(m)
  const across = new T.Vector3().setFromMatrixColumn(m, 2).normalize()
  const eye = flightFloor(centre.x, centre.z)
  assert.ok(Math.abs(eye - centre.y - 1.7) < 1e-4)
  let count = 0
  for (const o of scene.children.filter((o) => o.geometry.name === 'Poiret canopy')) {
    const {
      index,
      attributes: { position },
    } = o.geometry
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      const vertex = (j) => new T.Vector3().fromBufferAttribute(position, index.getX(j)).applyMatrix4(m)
      // Intersect actual triangle edges with the horizontal eye plane.
      let nearest
      for (let j = 0; j < index.count; j += 3)
        for (let k = 0; k < 3; k++) {
          const a = vertex(j + k),
            b = vertex(j + ((k + 1) % 3))
          if (a.y > eye === b.y > eye) continue
          const p = a.lerp(b, (eye - a.y) / (b.y - a.y))
          if (!nearest || p.dot(across) > nearest.dot(across)) nearest = p
        }
      if (!nearest) continue // The yellow hems are entirely above this plane.
      count++
      // Reserve the 12 cm near plane and an oblique viewing margin.
      for (const margin of [0, 0.18]) {
        const p = nearest.clone().addScaledVector(across, margin)
        assert.ok(flightFloor(p.x, p.z) > eye, 'Clips cloth at ' + p.toArray())
      }
    }
  }
  assert.equal(count, 5)
})

test('Délices · the fabric hangs in ten curved scallops with compatible normals', () => {
  const scene = new T.Scene()
  quayBoat(places.find((p) => p.kind === 'boat' && p.x < -100))
  flush(scene, null)
  const canopy = scene.children.find((o) => o.geometry.name === 'Poiret canopy')
  const {
    index,
    attributes: { position, normal },
  } = canopy.geometry
  const xy = new T.Vector3(),
    n = new T.Vector3(),
    triangle = new T.Triangle()
  for (let j = 0; j < index.count; j += 3) {
    const ids = [index.getX(j), index.getX(j + 1), index.getX(j + 2)]
    triangle.setFromAttributeAndIndices(position, ...ids)
    triangle.getNormal(n)
    for (const i of ids) assert.ok(xy.fromBufferAttribute(normal, i).dot(n) > 0.8)
  }
  // Merge seam vertices by azimuth. Measure the hanging depth as a
  // fraction of the nearest yellow parasol diameter in A73765X.
  const m = new T.Matrix4()
  canopy.getMatrixAt(0, m)
  const s = new T.Vector3().setFromMatrixScale(m)
  const hem = new Map()
  for (let i = 0; i < position.count; i++) {
    const p = xy.fromBufferAttribute(position, i)
    if (p.y < 0) hem.set(Math.atan2(p.z, p.x), ((0.081 - p.y) * s.y) / (2 * s.x))
  }
  const h = [...hem].sort((a, b) => a[0] - b[0]).map((entry) => entry[1])
  assert.ok(h.length >= 60 && Math.min(...h) > 0.045 && Math.max(...h) < 0.16)
  assert.equal(h.filter((v, i) => v > h.at(i - 1) && v > h[(i + 1) % h.length]).length, 10)
})

test('A73765X · the two backs beyond the first parasol show their upper slats', () => {
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x < -100)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  scene.updateMatrixWorld()
  const eye = cameraAt(mayQuay)
  const ray = new T.Raycaster()
  const m = new T.Matrix4()
  const axes = []
  for (const mesh of scene.children.filter((o) => o.geometry.name === 'Poiret slats')) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const row = (j) => {
        const bounds = new T.Box3()
        for (let k = 0; k < 24; k++) {
          bounds.expandByPoint(
            new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, 24 * j + k),
          )
        }
        return bounds.getCenter(new T.Vector3())
      }
      const u = 1280 * (1 + row(7).applyMatrix4(m).project(eye).x)
      if (u < 390 || u > 575) continue
      axes.push(u)
      // Include the net and table as occluders. The lower rails can be hidden.
      for (let j = 4; j < 8; j++) {
        const centre = row(j)
        let visible = 0
        for (let k = -7; k <= 7; k++) {
          const point = centre
            .clone()
            .setZ(k * 0.024)
            .applyMatrix4(m)
          ray.set(eye.position, point.sub(eye.position).normalize())
          const hit = ray.intersectObjects(scene.children, false)[0]
          if (hit?.object === mesh && hit.instanceId === i) visible++
        }
        assert.ok(visible >= 12, `Slat ${j} obscured at ${u}`)
      }
    }
  }
  assert.equal(axes.length, 2)
  assert.ok(Math.abs(axes[0] - axes[1]) > 85, 'Backs appear as a single group')
})

test('A73765X study · five of the six yellow crowns project inside the frame', () => {
  const c = cameraAt(mayQuay)
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x < -100)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  const caps = []
  const m = new T.Matrix4()
  for (const mesh of scene.children.filter((o) => o.geometry.name === 'Poiret canopy')) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const q = new T.Vector3()
        .fromBufferAttribute(mesh.geometry.attributes.position, 0)
        .applyMatrix4(m)
        .project(c)
      if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1) caps.push([1280 * (1 + q.x), 949.5 * (1 - q.y)])
    }
  }
  assert.equal(caps.length, 5)
  caps.sort((a, b) => a[0] - b[0])
  // The original camera fit used crowns 1 and 4. The later adjustment
  // to the deck row used both photographs, including the other three.
  const marks = [
    [355, 1003],
    [827, 983],
    [1250, 972],
    [1883, 947],
    [2430, 930],
  ]
  const errors = caps.map(([x, y], i) => [x - marks[i][0], y - marks[i][1]])
  console.log(
    'A73765X residuals in native pixels',
    errors.map((pair) => pair.map(Math.round)),
  )
  const rms = Math.hypot(...errors.map(([x]) => x)) / Math.sqrt(errors.length)
  console.log('A73765X Délices parasols horizontal RMS (px)', rms.toFixed(1))
  assert.ok(rms < 50)
  for (const i of [0, 3]) assert.ok(Math.abs(errors[i][0]) < 10 && Math.abs(errors[i][1]) < 32)
  assert.ok(errors.every(([x, y]) => Math.abs(x) < 95 && Math.abs(y) < 45))
})

test('A45420S · ten outboard rims on a connected frame and seated tips', () => {
  const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
  const scene = new T.Scene()
  const { x, z } = berth(boat)
  group(-x, -waterLevel, -z, 0, () => quayBoat(boat))
  flush(scene, null)
  scene.updateMatrixWorld()
  const rack = scene.children.find((o) => o.geometry.name === 'Poiret basin')
  assert.equal(rack.count, 10)
  const boxes = scene.children.filter((o) => o.geometry.type === 'BoxGeometry')
  const hull = scene.children.filter((o) => o.geometry.type === 'ExtrudeGeometry')
  const arms = scene.children.find((o) => o.geometry.name === 'Poiret arm')
  assert.equal(arms.count, 4)
  const ray = new T.Raycaster()
  function depth(objects, start, direction) {
    ray.set(new T.Vector3(...start), new T.Vector3(...direction))
    return ray.intersectObjects(objects, false)[0]?.distance
  }
  const m = new T.Matrix4()
  for (let i = 0; i < rack.count; i++) {
    rack.getMatrixAt(i, m)
    const centre = new T.Vector3().setFromMatrixPosition(m)
    assert.ok(Math.abs(centre.x - (i - 4.5) * 2.26) < 0.001 && centre.z < -4)
    const down = [0, -1, 0]
    const postTop = 0.6 - depth(boxes, [centre.x, 0.6, centre.z], down)
    const head = 0.6 - depth([rack], [centre.x + 0.005, 0.6, centre.z], down)
    assert.ok(centre.y < postTop && postTop < head)
    assert.ok(depth(boxes, [centre.x, 0.14, -4.6], [0, 0, 1]) < 0.2)
  }
  for (const side of [-1, 1]) {
    const origin = [10.9 * side, 0.141, -4.5],
      dir = [0, 0, 1]
    const hits = depth(hull, origin, dir)
    assert.ok(hits > 1.9 && hits < 2.23)
    // From inside, the return must start behind the flared hull skin.
    const root = depth(boxes, [10.9 * side, 0.141, -2], [0, 0, -1])
    assert.ok(root > 0 && root < 2.5 - hits)
    for (const z of [-4.42, -4.1, -3.5, -2.65])
      assert.ok(depth(boxes, [10.9 * side, 0.33, z], [0, -1, 0]) < 0.18)
    for (const d of [-0.03, 0.02, 0.06, 1, 2]) {
      const at = depth(scene.children, [side * (15.04 + d), 3, 0.25], [0, -1, 0])
      assert.ok(Math.abs(at - 0.3) < 0.001, 'Deck open at rounded end')
    }
  }
  for (let i = 0; i < arms.count; i++) {
    arms.getMatrixAt(i, m)
    const p = new T.Vector3().setFromMatrixPosition(m)
    const wall = scene.children.filter((o) => o.geometry.name === 'Amours arch')
    const d = depth(wall, [p.x, p.y, -3], [0, 0, 1])
    assert.ok(d < 3 + p.z && d > 3 + p.z - 0.05)
    const tip = depth(
      scene.children.filter((o) => o.geometry.type === 'CylinderGeometry'),
      [p.x - 0.18, p.y, p.z - 0.36],
      [0, -1, 0],
    )
    assert.ok(tip < 0.12 && tip > 0.08)
  }
})

test('Poiret · the landing and both coloured cabin ends meet their caps without coplanar faces', () => {
  for (const p of places.filter((q) => q.kind === 'boat' && !berth(q).white)) {
    const scene = new T.Scene()
    quayBoat(p)
    flush(scene, null)
    const slabs = []
    for (const m of scene.children.filter((m) => m.geometry instanceof T.BoxGeometry)) {
      for (let i = 0; i < m.count; i++) {
        const matrix = new T.Matrix4()
        m.getMatrixAt(i, matrix)
        const { x, y, z } = new T.Vector3().setFromMatrixScale(matrix)
        if (z > 2.65 && x > 4)
          slabs.push({ x, z, top: matrix.elements[13] + y / 2, bottom: matrix.elements[13] - y / 2 })
      }
    }
    const at = (w) => slabs.find((s) => Math.abs(s.z - w) < 0.001)
    const check = (body, cap) =>
      assert.ok(Math.abs(at(body).top - at(cap).bottom) < 0.0001, 'open or flashing end on boat ' + p.x)
    check(4.52, 5.12)
    if (!berth(p).blue) check(4.96, 5.12)
    else {
      // Inspect the actual surfaces after cutting the oval. Check both
      // sides of the overhang along its length and project through the hole.
      const g = scene.children.find((o) => o.geometry.name === 'Poiret bow').geometry
      const mesh = new T.Mesh(g)
      const ray = new T.Raycaster()
      function first(x, y, z, dy, dz) {
        ray.set(new T.Vector3(x, y, z), new T.Vector3(0, dy, dz))
        return ray.intersectObject(mesh)[0]?.point
      }
      for (const s of [-1, 1])
        for (let x = 12.3; x < 16.8; x += 0.23) {
          const underside = first(x, 0.7, 1.34 * s, 1, 0)
          assert.ok(Math.abs(underside.y - 0.818) < 1e-5)
          for (const [dy, z] of [
            [-0.00001, 1.33],
            [0.00001, 1.35],
          ]) {
            const side = first(x, underside.y + dy, 2 * s, 0, -s)
            assert.ok(Math.abs(side.z - z * s) < 1e-5, 'gap or overrun at edge of cap')
          }
          assert.ok(Math.abs(first(x, 1.2, 1.34 * s, -1, 0).y - 0.86) < 1e-5)
        }
      assert.equal(first(14.9, 1.2, 0.37, -1, 0), undefined, 'closed opening')
    }
  }
})

test('A73764X · five Délices port lights between the end and rectangular windows', () => {
  const scene = new T.Scene()
  for (const p of places.filter((p) => p.kind === 'boat')) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, null)
  const skin = scene.children.find((o) => o.geometry.name === 'Délices paint')
  assert.equal(skin.count, 1)
  const matrix = new T.Matrix4()
  skin.getMatrixAt(0, matrix)
  const { position, finish } = skin.geometry.attributes
  const sides = [[], []]
  // Extract disc centres using the circle fan. Edge samples have
  // the full radius. Do not seed the measured X spacing into the fit.
  const centreCount = new Map()
  for (const i of skin.geometry.index.array)
    if (finish.getX(i) === 3) centreCount.set(i, (centreCount.get(i) ?? 0) + 1)
  function probe(x, y, side) {
    const p = new T.Vector3(x, y, 3 * side).applyMatrix4(matrix)
    const direction = new T.Vector3(0, 0, -side).transformDirection(matrix)
    const first = new T.Raycaster(p, direction, 0, 0.81).intersectObjects(scene.children, false)[0]
    assert.ok(first, 'missing skin or backing')
    return { code: first.object === skin ? finish.getX(first.face.a) : -1, depth: 3 - first.distance }
  }
  for (const [i, count] of centreCount) {
    if (count <= 2) continue
    const p = new T.Vector3().fromBufferAttribute(position, i)
    const side = Math.sign(p.z)
    const centre = p.clone().applyMatrix4(matrix)
    sides[Number(side > 0)].push(centre)
    const middle = probe(p.x, p.y, side),
      rim = probe(p.x + 0.173, p.y, side),
      body = probe(p.x + 0.21, p.y, side)
    assert.equal(middle.code, 3)
    assert.equal(rim.code, 2)
    assert.equal(body.code, -1)
    assert.ok(rim.depth > middle.depth + 0.01 && middle.depth > body.depth + 0.01)
    if (side < 0) {
      const first = new T.Raycaster(
        invalides.position,
        centre.clone().sub(invalides.position).normalize(),
      ).intersectObjects(scene.children, false)[0]
      assert.equal(first.object, skin)
      assert.equal(finish.getX(first.face.a), 3)
      assert.ok(first.point.distanceTo(centre) < 0.001)
    }
  }
  for (const side of [-1, 1]) {
    // The end upright meets the cabin at this narrow overlap. Verify
    // both front-facing skins from beyond the end, not along the side.
    const end = new T.Vector3(16, 1.47, side * 2.472).applyMatrix4(matrix)
    const inward = new T.Vector3(-1, 0, 0).transformDirection(matrix)
    const hits = new T.Raycaster(end, inward, 0.98, 1.05).intersectObjects(scene.children, false)
    assert.equal(hits.length, 2)
    assert.ok(hits[1].distance - hits[0].distance > 0.004, 'coplanar end of Délices')
    for (let x = -14; x <= 4; x += 2) {
      // Light narrows at both upper corners. The stepped trim remains
      // proud of the painted lintel and the curtains stay recessed.
      for (const sign of [-1, 1]) {
        assert.ok(probe(x + sign * 0.5, 1.76, side).depth < 2.32)
        assert.equal(probe(x + sign * 0.5, 1.84, side).code, 1)
      }
      assert.ok(probe(x, 1.86, side).depth < 2.32)
      assert.equal(probe(x, 1.94, side).code, 1)
      assert.equal(probe(x, 2.04, side).code, 0)
    }
  }
  for (const row of sides) assert.equal(row.length, 5)
  // Centres of the dark panels bounded by pale posts at x2159, 2184, 2210, 2237, 2264.
  const observed = [2147, 2171.5, 2197, 2223.5, 2250.5]
  const predicted = sides[0].map((p) => project(p).x).sort((a, b) => a - b)
  const errors = predicted.map((x, i) => x - observed[i])
  const mean = errors.reduce((a, b) => a + b) / 5
  const rms = Math.hypot(...errors.map((d) => d - mean)) / Math.sqrt(5)
  console.log('Délices ports mean x error / centred RMS (px)', mean.toFixed(1), rms.toFixed(1))
  assert.ok(Math.abs(mean) < 13 && rms < 1.5)
})

test('A73764X · pale dividers continue straight below the shoulder of the red hull', () => {
  const scene = new T.Scene()
  const boat = places.find((p) => p.kind === 'boat' && p.x < -100)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  const frame = new T.Matrix4()
  scene.children.find((o) => o.geometry.name === 'Délices paint').getMatrixAt(0, frame)
  const inverse = frame.clone().invert()
  const bars = []
  const backing = new T.Box3()
  for (const mesh of scene.children.filter((o) => o.geometry.type === 'BoxGeometry')) {
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const size = new T.Vector3().setFromMatrixScale(matrix)
      if (Math.abs(size.z - 4.96) < 1e-4 && size.x > 8) {
        mesh.geometry.computeBoundingBox()
        backing.copy(mesh.geometry.boundingBox).applyMatrix4(matrix.clone().premultiply(inverse))
      }
      if (Math.abs(size.z - 0.055) > 1e-4 || size.y < 1.5) continue
      bars.push({ mesh, i, matrix: matrix.premultiply(inverse), size })
    }
  }
  assert.equal(bars.length, 12)
  const observed = [
    [2159, 1361.5],
    [2184, 1370.5],
    [2210, 1379.5],
    [2237, 1388.5],
  ]
  const projected = []
  for (const { mesh, i, matrix, size } of bars) {
    const p = new T.Vector3(0, -0.5, 0).applyMatrix4(matrix)
    const side = Math.sign(p.z)
    const bearing = p.clone().setZ(p.z - side * size.z * 0.4)
    // The transition upright straddles the opening wall. The inboard
    // half of its foot, like the others, must enter the backing.
    bearing.x += p.x < 7 ? size.x * 0.4 : -size.x * 0.4
    assert.ok(backing.containsPoint(bearing), 'unseated divider foot')
    p.z += (side * size.z) / 2
    const foot = project(p.clone().applyMatrix4(frame))
    if (side < 0 && size.x > 0.3 && p.x > 6) {
      const above = project(p.clone().setY(1.53).applyMatrix4(frame))
      assert.ok(Math.abs(foot.x - above.x) < 1.5, 'divider curves inward with the flare')
      projected.push(foot)
    }
    assert.ok(p.y > 0.06 && p.y < 0.18)
    assert.ok(p.x + size.x / 2 < 14.998, 'end face coincides with backing')
    for (const h of [0.015, 0.285, 0.49, 1.6]) {
      for (const angle of [-77, 0, 77]) {
        const target = p
          .clone()
          .setY(p.y + h)
          .applyMatrix4(frame)
        const a = (angle * Math.PI) / 180
        const dir = new T.Vector3(Math.sin(a), 0, -side * Math.cos(a)).transformDirection(frame)
        const origin = target.clone().addScaledVector(dir, -0.8)
        const [hit] = new T.Raycaster(origin, dir, 0, 0.81).intersectObjects(scene.children, false)
        assert.ok(
          hit && hit.object === mesh && hit.instanceId === i && hit.point.distanceTo(target) < 0.0002,
          'obscured divider at ' + [p.x, p.z, h, angle],
        )
      }
    }
  }
  projected.sort((a, b) => a.x - b.x)
  assert.equal(projected.length, observed.length)
  console.log(
    'Délices divider feet vertical errors (px)',
    projected.map((p, i) => +(p.y - observed[i][1]).toFixed(1)),
  )
  for (const [i, p] of projected.entries()) {
    const [x, y] = observed[i]
    assert.ok(Math.abs(p.y - y) < 6 && Math.abs(p.x - x) < 14)
  }
})

test('A73765X · inboard slack net meets both cords and the hanging return seats in the trough', () => {
  const scene = new T.Scene()
  quayBoat(places.find((p) => p.kind === 'boat' && p.x < -100))
  flush(scene, null)
  const skin = scene.children.find((o) => o.geometry.name === 'Délices paint')
  const net = scene.children.find((o) => o.geometry.name === 'Délices net')
  const cords = scene.children.find((o) => o.geometry.name === 'Délices cords')
  const local = new T.Matrix4()
  skin.getMatrixAt(0, local)
  const inv = local.clone().invert()
  const inward = new T.Vector3(0, 0, -1).transformDirection(local)
  const ray = new T.Raycaster(new T.Vector3(), inward, 0, 0.06)
  const p = new T.Vector3(),
    m = new T.Matrix4()
  const posts = []
  for (const mesh of scene.children.filter((o) => o.geometry.type === 'BoxGeometry')) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.premultiply(inv)
      const e = m.elements
      if (Math.abs(e[14] - 2.34) < 0.001 && e[5] > 0.95 && Math.abs(e[0] - 0.053) < 0.001)
        posts.push(e[12])
    }
  }
  posts.sort((a, b) => a - b)
  assert.equal(posts.length, 8)
  assert.equal(cords.count, 2)
  assert.equal(net.count, 1)
  net.getMatrixAt(0, m)
  assert.ok(Math.abs(m.clone().premultiply(inv).elements[14] - 2.34) < 0.001)
  const pos = net.geometry.attributes.position
  let j = 0
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1],
      b = posts[i],
      pitch = b - a
    const cells = Math.round(pitch / 0.057)
    if (i === 5 || i === 6) {
      // Native x606,1173 then x1200,1875 relative to the 2 m frieze.
      assert.ok(Math.abs(a - (i === 5 ? 1 : 5)) < 0.1 && Math.abs(pitch - (i === 5 ? 4 : 6)) < 0.1)
    }
    for (let k = 1; k < cells; k++, j += 6) {
      assert.ok(Math.abs(pos.getX(j) + 0.0025 - (a + (k * pitch) / cells)) < 0.001)
      if (Math.abs(k - cells / 2) <= 0.5) assert.ok(Math.abs(pos.getY(j) + 0.04 * pitch) < 0.005)
      // Probe both ends of each upright against the physical cord.
      for (const end of [j, j + 2]) {
        p.fromBufferAttribute(pos, end).applyMatrix4(m)
        ray.ray.origin.copy(p).addScaledVector(inward, -0.03)
        const hit = ray.intersectObject(cords, false)[0]
        assert.ok(hit && hit.distance < 0.03, 'Unseated guard strand')
      }
    }
    // All six horizontal wires run from post to post via the same joins.
    for (let k = 0; k < 6 * 6; k++, j += 6) {
      if (k < 6) assert.ok(Math.abs(pos.getX(j) - a) < 0.001)
      if (k >= 30) assert.ok(Math.abs(pos.getX(j + 1) - b) < 0.001)
      else
        assert.ok(
          p
            .fromBufferAttribute(pos, j + 1)
            .distanceTo(new T.Vector3().fromBufferAttribute(pos, j + 36)) < 1e-5,
        )
    }
  }
  assert.equal(j, pos.count)
  // Local controls from the first ring and the measured 239 px port pitch,
  // allowing for the ~0.21 m projection of the hanging fitting in front.
  function dark(x, y, z = 3) {
    ray.ray.origin.set(x, y, z).applyMatrix4(local)
    ray.far = 0.47
    const hit = ray.intersectObject(skin, false)[0]
    return hit && skin.geometry.attributes.finish.getX(hit.face.a) === 2
  }
  assert.ok(dark(5.075, 2.68) && dark(5.085, 1.57))
  assert.ok(dark(5.235, 1.32) && dark(5.39, 1.466))
  assert.ok(!dark(5.235, 1.46) && !dark(5.235, 1.24))
  // Probe inside the box wall, ruling out a floating hook over the paint.
  ray.ray.direction.negate()
  assert.ok(dark(5.075, 2.76, 2.56))
})

test('Délices · inboard lines clear the 2.27 m coping and seat in the bead', () => {
  const boat = places.find((p) => p.kind === 'boat' && berth(p).red)
  const scene = new T.Scene()
  quayBoat(boat)
  flush(scene, null)
  const m = new T.Matrix4(),
    inv = new T.Matrix4()
  scene.children.find((o) => o.geometry.name === 'Délices paint').getMatrixAt(0, inv)
  inv.invert()
  const z = (56 - boat.z - 0.1 * boat.x) / Math.hypot(1, 0.1) - berth(boat).z - poiretCoping
  const bollards = [],
    lines = [],
    strands = []
  for (const mesh of scene.children) {
    const type = mesh.geometry.type
    if (type !== 'BoxGeometry' && type !== 'CylinderGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.premultiply(inv)
      const center = new T.Vector3().setFromMatrixPosition(m)
      const scale = new T.Vector3().setFromMatrixScale(m)
      if (
        type === 'CylinderGeometry' &&
        Math.abs(center.z - z) < 0.001 &&
        Math.abs(scale.x - 0.09) < 0.001
      ) {
        const bottom = center.y - scale.y / 2
        assert.ok(bottom <= 2.27 && bottom >= 2.24 && bottom + scale.y > 2.42)
        bollards.push(center)
      }
      if (type !== 'BoxGeometry' || center.x < 5.7 || center.z < 2.54 || center.z > z) continue
      const a = new T.Vector3(0, -0.5, 0).applyMatrix4(m)
      const b = new T.Vector3(0, 0.5, 0).applyMatrix4(m)
      if (Math.abs(scale.x - 0.032) < 0.001 && Math.abs(scale.z - 0.032) < 0.001) lines.push([a, b])
      if (Math.abs(center.x - 5.92) < 0.06 && scale.x < 0.023) strands.push([a, b])
    }
  }
  const insideBead = (p) => Math.hypot(p.y - 2.495, p.z - 2.55) < 0.064
  assert.equal(bollards.length, 2)
  assert.equal(lines.length, 12)
  for (const [a, b] of lines) {
    assert.ok(Math.min(a.y, b.y) > 2.29, 'rope enters stone')
    assert.ok(insideBead(a) || lines.some(([, p]) => p.distanceTo(a) < 0.001))
    assert.ok(
      bollards.some((p) => p.distanceTo(b) < 0.06) || lines.some(([p]) => p.distanceTo(b) < 0.001),
    )
  }
  assert.equal(strands.length, 5)
  for (const [a] of strands) assert.ok(insideBead(a) || strands.some(([, p]) => p.distanceTo(a) < 0.008))
  const ends = strands
    .map(([, b]) => b.y)
    .filter((y) => y < 2.25)
    .sort()
  assert.equal(ends.length, 2)
  assert.ok(ends[0] > 1.8 && ends[0] < 1.95 && ends[1] > 2.03 && ends[1] < 2.16)
})

test('Rol 751 · the low flight crosses the blue bow and clears its standards', () => {
  const scene = new T.Scene()
  const boats = places.filter((p) => p.kind === 'boat')
  for (const p of boats) group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, new T.MeshBasicMaterial())
  scene.updateMatrixWorld()
  const p = boats.find((p) => berth(p).blue),
    b = berth(p)
  const turn = (a, x, y, z) =>
    new T.Matrix4().makeRotationY(-T.MathUtils.degToRad(a)).setPosition(x, y, z)
  const bow = turn(p.rot, p.x, 0, p.z)
    .multiply(turn(b.angle, b.x, waterLevel, b.z))
    .multiply(new T.Matrix4().makeTranslation(3, 0, 0))
  const local = bow.clone().invert()
  const floor = (along, across) => {
    const v = new T.Vector3(along, 0, across).applyMatrix4(bow)
    return flightFloor(v.x, v.z)
  }
  const low = -6.1
  // Enter from the river, then cross the landing. Keep the stairs
  // and the planted margins outside the flight corridor.
  for (let j = -90; j <= 18; j++) assert.equal(floor(15, j * 0.1), low)
  for (let i = 125; i <= 168; i++) for (const j of [-1.8, 0, 1.8]) assert.equal(floor(i * 0.1, j), low)
  for (const [u, v] of [
    [12.4, 0],
    [17, 0],
    [13.58, -2.37],
    [13.58, 1.9],
    [13.25, -2.34],
    [13.93, -2.34],
  ])
    assert.ok(floor(u, v) > low)
  // Conservative prism at and above the lowest eye. Check complete
  // faces, including the thin stripes whose shared box spans the deck.
  const lane = (l, r, z0, z1) =>
    new T.Box3(new T.Vector3(l, low - waterLevel, z0), new T.Vector3(r, 20, z1)).expandByScalar(0.18)
  const zones = [
    lane(12.48, 16.9, -1.84, 1.84),
    lane(12.48, 13.19, -9, -1.84),
    lane(13.97, 16.9, -9, -1.84),
  ]
  const touches = (b) => zones.some((z) => z.intersectsBox(b))
  const m = new T.Matrix4(),
    box = new T.Box3(),
    tri = new T.Triangle()
  let seats = 0
  for (const o of scene.children) {
    const g = o.geometry
    g.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(local)
      box.copy(g.boundingBox).applyMatrix4(m)
      if (g.name === 'Poiret upholstered seat') {
        seats++
        assert.ok(box.max.y < low - waterLevel - 0.18)
      }
      if (!touches(box)) continue
      const at = (j) => g.index?.getX(j) ?? j
      for (let j = 0; j < (g.index?.count ?? g.attributes.position.count); j += 3) {
        tri.setFromAttributeAndIndices(g.attributes.position, at(j), at(j + 1), at(j + 2))
        box.makeEmpty()
        for (const q of [tri.a, tri.b, tri.c]) box.expandByPoint(q.applyMatrix4(m))
        assert.ok(!touches(box), 'Low bow flight intersects ' + g.name)
      }
    }
  }
  assert.equal(seats, 2)
})

test('A47155S and A45420S · the blue barge has two windows, three together, and two', () => {
  const middle = -4.8
  assert.equal(carnationWindows.length, 7)
  carnationWindows.forEach(([a, b], i) => {
    const [c, d] = carnationWindows[6 - i]
    assert.ok(
      Math.abs(a + d - 2 * middle) < 1e-9 && Math.abs(b + c - 2 * middle) < 1e-9,
      'even about the middle',
    )
  })
  const gaps = carnationWindows.slice(1).map(([a], i) => a - carnationWindows[i][1])
  // Only thin posts part the three in the middle.
  assert.deepEqual(
    gaps.map((g) => g < 0.2),
    [false, false, true, true, false, false],
  )

  const boat = places.find((p) => p.kind === 'boat' && berth(p).blue)
  const meshes = []
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush({ add: (...items) => meshes.push(...items) }, null)
  const skin = meshes.filter((o) => o.geometry.name === 'Carnation paint')
  assert.equal(skin.length, 1)
  const { position, uv, normal } = skin[0].geometry.attributes
  for (let i = 0; i < position.count; i++) {
    assert.ok(
      uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1,
      'inside the picture',
    )
    assert.equal(Math.sign(position.getZ(i)), normal.getZ(i), 'faces outward')
  }
  // The paint leaves every window open.
  const frame = new T.Matrix4()
  skin[0].getMatrixAt(0, frame)
  for (const [a, b] of carnationWindows)
    for (const side of [-1, 1]) {
      const look = (x, y) => {
        const from = new T.Vector3(x, y, side * 4).applyMatrix4(frame)
        const way = new T.Vector3(0, 0, -side).transformDirection(frame)
        return new T.Raycaster(from, way, 0, 2).intersectObject(skin[0]).length
      }
      assert.equal(look((a + b) / 2, 1.5), 0)
      assert.equal(look((a + b) / 2, 0.8), 1)
    }
})

import { linaStock } from '../tools/linaStock.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { workshop } from '../src/boutiques.ts'
import { jamb } from '../src/jamb.ts'
import { deck, groundHeight, rad } from '../src/model.ts'
import { matches } from '../src/matches.ts'

const plate = matches.find((m) => m.id === 'A47154')
const frame = new T.Matrix4().makeRotationY(Math.PI).setPosition(-11.25, deck(0, 9.02), 9.095)
const windowMaterial = new T.MeshStandardMaterial({ transparent: true })
const meshes = []
function put(shape, mat, color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const mesh = new T.Mesh(shape, mat)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.scale.set(w, h, d)
  mesh.applyMatrix4(frame)
  mesh.updateMatrixWorld()
  meshes.push(mesh)
}
const stone = new T.MeshStandardMaterial()
workshop(put, {
  linaStock,
  opal: stone,
  ceramic: new T.MeshStandardMaterial({ name: 'ceramic' }),
  bronze: stone,
  stucco: stone,
  stone,
  glass: { lina: { material: windowMaterial } },
}).endShop(false)
for (const i of [-1, 1]) put(jamb(i), stone, 0, 0, 0, 0.075, 1, 1, 1)
const camera = new T.PerspectiveCamera(plate.fov, plate.aspect, 0.12, 2500)
camera.position.set(plate.x, plate.eye + groundHeight(plate.x, plate.z), plate.z)
camera.rotation.set(plate.pitch * rad, -plate.yaw * rad, 0, 'YXZ')
camera.projectionMatrix.elements[9] = plate.shift * 2
camera.updateMatrixWorld()
const letters = meshes.find((m) => m.geometry.name === 'LINA MOUTON')

test('Lina Mouton · the first L is physically present but occluded from the historical angle', () => {
  function visible(eye, x, y) {
    const p = letters.localToWorld(new T.Vector3(x, y, 0.5))
    const ray = new T.Raycaster(eye, p.sub(eye).normalize())
    return ray.intersectObjects(meshes, false)[0]?.object === letters
  }
  const front = new T.Vector3(-11.25, groundHeight(-11.25, 3.12) + 1.72, 3.12)
  for (const h of [-0.32, 0, 0.34]) {
    assert.ok(visible(front, -0.494, h))
    assert.ok(!visible(camera.position, -0.494, h))
  }
  assert.ok(visible(camera.position, -0.475, -0.465))
  assert.ok(visible(camera.position, -0.444, -0.465))
})
test('A47154 · glass corners, central upright and sign register in the 2560 px negative', () => {
  const [left, right] = meshes.filter((m) => m.material === windowMaterial)
  const marks = [
    [left, -0.5, 0.5, 325, 394],
    [left, 0.5, 0.5, 415, 397],
    [right, -0.5, 0.5, 425, 399],
    [right, 0.5, 0.5, 650, 406],
    [right, 0.5, -0.5, 651, 733],
    [letters, 0.5, 0.5, 648, 251],
    [letters, 0.5, -0.5, 648, 340],
    [letters, -0.4, 0.5, 353, 232],
  ]
  const errors = marks.map(([mesh, x, y, u, v]) => {
    const p = mesh.localToWorld(new T.Vector3(x, y, 0)).project(camera)
    return Math.hypot(1280 * (1 + p.x) - 1749 - u, 950 * (1 - p.y) - 762 - v)
  })
  const rms = Math.sqrt(errors.reduce((a, e) => a + e * e, 0) / errors.length)
  assert.ok(rms < 9 && Math.max(...errors) < 16, String(errors))
})
test('Lina Mouton · dresses clear both glass and floor, all geometry finite', () => {
  const cloth = meshes.find((m) => m.geometry.name.includes('textile'))
  cloth.geometry.computeBoundingBox()
  const { min, max } = cloth.geometry.boundingBox
  assert.ok(max.z < -0.05 && min.z > -1.5 && max.x < 1.46 && min.x > -1.46)
  assert.ok(min.y > 0.291 && max.y < 2.4, String(min.y))
  for (const m of meshes) {
    for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  }
})

test('A47154 · letter height and contact across both diagonal fields', () => {
  // Vertical extents of I and T in the name crop. The paired image has
  // 438 rows from y=434…540 in the 876-row reference.
  const pos = letters.geometry.attributes.position
  for (const [lo, hi, top, bottom] of [
    [-0.428, -0.407, 99, 275],
    [0.21, 0.302, 128, 297],
  ]) {
    let min = Infinity,
      max = -Infinity
    for (let i = 0; i < pos.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(pos, i)
      if (p.x < lo || p.x > hi || p.z <= 0) continue
      letters.localToWorld(p).project(camera)
      const row = ((438 * (1 - p.y) - 434) * 438) / 106
      min = Math.min(min, row)
      max = Math.max(max, row)
    }
    assert.ok(Math.max(Math.abs(min - top), Math.abs(max - bottom)) < 6, [min, max].join(','))
  }

  const name = new T.Box3().setFromObject(letters, true)
  // Sight through the space between A and M from in front of the sign.
  const origin = letters.localToWorld(new T.Vector3(-0.16, 0, 0))
  origin.z -= 0.2
  const hit = new T.Raycaster(origin, new T.Vector3(0, 0, 1)).intersectObjects(meshes, false)[0]
  assert.ok(Math.abs(hit.point.z - name.max.z) < 1e-5)
  const board = new T.Box3().setFromObject(hit.object)
  const fields = meshes.filter((mesh) => mesh !== letters && mesh.material.name === 'ceramic')
  assert.equal(fields.length, 2)
  const [lower, upper] = fields
    .map((m) => new T.Box3().setFromObject(m, true))
    .sort((a, b) => a.min.y - b.min.y)
  assert.ok(lower.max.y < board.min.y && board.min.y < name.min.y)
  assert.ok(name.max.y < board.max.y && board.max.y < upper.min.y)
})

test('Lina Mouton · beveled ceramics have one visible surface per sightline', () => {
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1))
  for (const field of meshes.filter((m) => m !== letters && m.material.name === 'ceramic')) {
    const b = new T.Box3().setFromObject(field, true)
    for (let x = b.min.x + 0.013; x < b.max.x; x += 0.03)
      for (let y = b.min.y + 0.007; y < b.max.y; y += 0.015) {
        ray.ray.origin.set(x, y, b.min.z - 0.01)
        const hits = ray.intersectObject(field, false)
        if (hits.length > 1) assert.ok(hits.at(-1).distance - hits[0].distance < 1e-6)
      }
  }
})

test('Packed shop forms meet the shelf on three separate plates and clear the glass', () => {
  const { geometry: g, material: m } = linaStock
  const { position: p, normal: n, uv } = g.attributes
  const size = m.map.image.width
  assert.equal(size, 9)
  assert.equal(m.side, T.FrontSide)
  assert.equal(m.roughnessMap, m.metalnessMap)
  assert.equal(g.groups.length, 0)
  const used = new Set(),
    feet = [0, 0, 0]
  const normal = new T.Vector3()
  let open = 0,
    shaded = 0
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getZ(i) < -0.068 && p.getY(i) >= 0.291 - 1e-6)
    assert.ok(Math.abs(normal.fromBufferAttribute(n, i).length() - 1) < 0.00005)
    const u = uv.getX(i) * size,
      slot = Math.floor(u)
    assert.ok(Math.abs(u - slot - 0.5) < 0.02)
    used.add(slot)
    if (uv.getY(i) > 0.96) open++
    if (uv.getY(i) < 0.45) shaded++
    if (p.getY(i) < 0.29101) {
      assert.ok(m.metalnessMap.image.data[slot * 4 + 2] > 130)
      const x = p.getX(i)
      const j = [-0.326, 0.717, 1.125].findIndex((c, j) => Math.abs(x - c) < [0.18, 0.14, 0.14][j])
      assert.ok(j >= 0)
      feet[j]++
    }
  }
  assert.equal(used.size, size)
  assert.ok(feet.every((n) => n >= 24))
  assert.ok(open > 100 && shaded > 100)
  // A triangle straddling two columns would interpolate through other finishes.
  const a = g.index.array
  for (let i = 0; i < a.length; i += 3) {
    const u = uv.getX(a[i])
    assert.ok(Number.isFinite(u) && u === uv.getX(a[i + 1]) && u === uv.getX(a[i + 2]))
  }
})
test('Lina · the lock plate bears on the door stile and the pull clears the clothes and glass', () => {
  const pull = meshes.find((o) => o.geometry.name === 'Lina lever')
  const door = meshes.find((o) => o.material === windowMaterial)
  const glass = pull.worldToLocal(door.getWorldPosition(new T.Vector3())).z
  const p = pull.geometry.attributes.position
  let rear = Infinity,
    gap = Infinity,
    tip = Infinity
  for (let i = 0; i < p.count; i++) {
    rear = Math.min(rear, p.getZ(i))
    tip = Math.min(tip, p.getX(i))
    if (p.getX(i) < -0.81) gap = Math.min(gap, p.getZ(i) - glass)
  }
  assert.ok(gap > 0.061 && gap < 0.12)
  assert.ok(tip > -1.09 && tip < -1)
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1))
  const mid = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(frame)
  for (const x of [-0.718, -0.707])
    for (const y of [1.2, 1.242, 1.285]) {
      ray.ray.origin.copy(mid(x, y, 0.2))
      const first = ray.intersectObjects(meshes, false)
      assert.ok(first[0]?.object === pull)
      const backing = first.find((o) => o.object !== pull)
      assert.ok(backing && backing.object.material === stone)
      assert.ok(pull.worldToLocal(backing.point.clone()).z - rear > 0.001)
    }
  for (const y of [0.205, 0.278, 0.325]) {
    ray.ray.origin.copy(mid(-0.713, y, 0.2))
    const backed = ray.intersectObjects(meshes, false)[0]
    assert.ok(backed && backed.object.material === stone)
    assert.ok(Math.abs(backed.point.z - 9.105) < 1e-5)
  }
})

test('A47154 · the horizontal lever sits in front of the door, even in oblique approaches', () => {
  const lever = meshes.find((o) => o.geometry.name === 'Lina lever')
  const ray = new T.Raycaster()
  const p = new T.Vector3()
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  for (const [x, y] of [
    [2143, 1346],
    [2149, 1344],
    [2155, 1343],
  ]) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    assert.ok(ray.intersectObjects(meshes, false)[0]?.object === lever, [x, y].join())
  }
  // Sparse checks on the projection. The free end is less distinct.
  for (const [x, y] of [
    [2134, 1358],
    [2140, 1348],
  ]) {
    const best = []
    const a = lever.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(lever.matrixWorld).project(camera)
      best.push(Math.hypot(1280 * (1 + p.x) - x, 950 * (1 - p.y) - y))
    }
    assert.ok(Math.min(...best) < 4)
  }
  for (const x of [-9.26, -10.4, -11.6]) {
    const eye = new T.Vector3(x, groundHeight(x, 8.19) + 1.72, 8.19)
    p.set(-0.957, 1.25, 0.061).applyMatrix4(frame)
    ray.set(eye, p.sub(eye).normalize())
    assert.ok(ray.intersectObjects(meshes, false)[0]?.object === lever)
  }
})

test('Lina · the open sweep ends are buried in the spindle and terminal', () => {
  const g = meshes.find((o) => o.geometry.name === 'Lina lever').geometry
  const p = g.attributes.position
  const pts = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i))
  const key = pts.map((v) =>
    v
      .toArray()
      .map((x) => Math.round(1e6 * x))
      .join(','),
  )
  const edges = new Map()
  for (let i = 0; i < g.index.count; i++) {
    const a = g.index.getX(i),
      b = g.index.getX(i % 3 === 2 ? i - 2 : i + 1)
    const x = key[a],
      y = key[b]
    if (!edges.delete(y + '|' + x)) edges.set(x + '|' + y, pts[a])
  }
  const end = new T.Vector3(-1.031, 1.181, 0.061)
  const size = new T.Vector3(0.024, 0.045, 0.024)
  const axis = new T.Vector3(0, 0, 1)
  for (const q of edges.values()) {
    const inSpindle = Math.hypot(q.x + 0.7105, q.y - 1.266) < 0.012 && q.z > 0.003 && q.z < 0.076
    const inGrip = q.clone().sub(end).applyAxisAngle(axis, 0.58).divide(size).length() < 0.9
    assert.ok(inSpindle || inGrip, 'exposed sweep edge at ' + q.toArray())
  }
  // No side contact with the reveal or its projecting border.
  for (const q of pts) if (q.z < 0.002) assert.ok(q.x > -0.7231 && q.x < -0.696)
})

test('Lina · the leaf clears the threshold, room floor and display shelf', () => {
  const toLocal = frame.clone().invert()
  const boxes = meshes
    .filter((o) => o.geometry.type === 'BoxGeometry')
    .map((o) => new T.Box3().setFromObject(o).applyMatrix4(toLocal))
  const at = (x, y, z) => boxes.find((b) => b.containsPoint(new T.Vector3(x, y, z)))
  const foot = at(-1, 0.21, -0.03),
    stile = at(-0.713, 0.66, -0.04)
  const threshold = at(-1, 0.17, -0.03),
    floor = at(-1, 0.19, -0.6),
    shelf = at(-1, 0.26, -0.6)
  for (const piece of [foot, stile]) {
    const gap = piece.min.y - threshold.max.y
    assert.ok(gap > 0.002 && gap < 0.007)
    assert.ok(piece.min.z > Math.max(floor.max.z, shelf.max.z) + 0.006)
  }
  assert.ok(floor.intersectsBox(threshold) && floor.intersectsBox(shelf))
  assert.ok(Math.abs(shelf.max.y - 0.291) < 0.001)
})

test('A47154 · the right display has small shoulders and opens to a bell hem', () => {
  const mesh = meshes.find((m) => m.geometry === linaStock.geometry)
  const { index, attributes } = mesh.geometry
  // Native scan, origin (2030,1120). At the waist the left arm merges
  // with the dark return, so use only the much clearer outer edge.
  const points = Array.from({ length: attributes.position.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(attributes.position, i)
    mesh.localToWorld(p).project(camera)
    return [1280 * (1 + p.x) - 2030, 950 * (1 - p.y) - 1120]
  })
  for (const [row, left, right] of [
    [198, 294, 332],
    [203, 288, 337],
    [208, 286, 340],
    [213, 285, 338],
    [218, 286, 339],
    [228, null, 341],
    [238, null, 343],
    [253, null, 338],
    [278, 276, 349],
    [288, 273, 353],
    [308, 268, 354],
  ]) {
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0; i < index.count; i++) {
      const [x, y] = points[index.getX(i)]
      const [u, v] = points[index.getX(i % 3 === 2 ? i - 2 : i + 1)]
      if ((y <= row) === (v <= row)) continue
      const edge = x + ((row - y) * (u - x)) / (v - y)
      if (edge < 260 || edge > 371) continue
      lo = Math.min(lo, edge)
      hi = Math.max(hi, edge)
    }
    const span = [row, lo, hi].join()
    if (left !== null) assert.ok(Math.abs(lo - left) < 6, span)
    assert.ok(Math.abs(hi - right) < 6, span)
  }
})

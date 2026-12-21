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

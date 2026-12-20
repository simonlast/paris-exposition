import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { workshop } from '../src/boutiques.ts'
import { jamb } from '../src/jamb.ts'
import { deck, groundHeight, rad } from '../src/model.ts'
import { matches } from '../src/matches.ts'

const plate = matches.find((m) => m.id === 'A47154')
const frame = new T.Matrix4().makeRotationY(Math.PI).setPosition(-11.25, deck(0, 6.75), 6.825)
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
  opal: stone,
  ceramic: stone,
  bronze: stone,
  stucco: stone,
  stone,
  glass: { lina: { material: windowMaterial } },
}).endShop(false)
for (const i of [-1, 1]) {
  const scale = (2.75 - 1.472) / (2.75 - 1.59)
  put(jamb(i), stone, 0, 2.75 * (1 - scale) * i, 0, 0.075, scale, 1, 1)
}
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

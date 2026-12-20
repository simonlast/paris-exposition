import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { workshop } from '../src/boutiques.ts'
import { matches } from '../src/matches.ts'
import { deck, groundHeight, rad } from '../src/model.ts'

// Assemble the actual shop in its street frame without a renderer or textures.
const plate = matches.find((m) => m.id === 'A47195')
const frame = new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(8.5, deck(0, -24.125), -24.125)
const pane = new T.MeshStandardMaterial({ transparent: true })
const meshes = []
function put(shape, material, _color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.scale.set(w, h, d)
  mesh.applyMatrix4(frame)
  mesh.updateMatrixWorld()
  meshes.push(mesh)
}
workshop(put, { opal: new T.MeshStandardMaterial(), glass: { acropole: { material: pane } } }).acropole()

test('A47195 folded glazing meets at the seven photographed head joints', () => {
  // Estimated centres in the native 1520 × 2048 scan, including the two outer stiles.
  const observed = [
    [267, 1048],
    [432, 1065],
    [625, 1060],
    [757, 1048],
    [912, 1062],
    [1110, 1052],
    [1261, 1043],
  ]
  const c = new T.PerspectiveCamera(plate.fov, plate.aspect, 0.12, 2500)
  c.position.set(plate.x, groundHeight(plate.x, plate.z) + plate.eye, plate.z)
  c.rotation.set(plate.pitch * rad, -plate.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = plate.shift * 2
  c.updateMatrixWorld()
  const heads = meshes
    .filter((m) => m.material === pane)
    .map((m) => [-0.5, 0.5].map((x) => m.localToWorld(new T.Vector3(x, 0.5, 0))))
  assert.equal(heads.length, 6)
  const joints = [heads[0][0]]
  for (const [a, b] of heads) {
    assert.ok(a.distanceTo(joints.at(-1)) < 1e-6, 'Gap in folded glass')
    joints.push(b)
  }
  const errors = joints.map((p, i) => {
    const { x, y } = p.project(c)
    const [u, v] = observed[i]
    return (760 * (1 + x) - u) ** 2 + (1024 * (1 - y) - v) ** 2
  })
  const rms = Math.sqrt(errors.reduce((a, b) => a + b) / errors.length)
  assert.ok(rms < 8, 'Joint RMS ' + rms + ' px')
})

test('Both L feet and the bottom of E clear the projecting fascia from the plate and pavement', () => {
  const letters = meshes.find((m) => m.geometry.name === 'L ACROPOLE')
  assert.ok(letters)
  const ray = new T.Raycaster()
  for (const [x, z, h] of [
    [plate.x, plate.z, plate.eye],
    [5.58, -26.84, 1.72],
    [5.58, -21.4, 1.72],
    [5.68, -24.125, 1.72],
  ]) {
    const eye = new T.Vector3(x, groundHeight(x, z) + h, z)
    // Sample the lower strokes in normalized local lettering coordinates.
    for (const u of [-0.44, 0.35, 0.47])
      for (const v of [-0.48, -0.44, -0.4]) {
        const target = letters.localToWorld(new T.Vector3(u, v, 0.45))
        ray.set(eye, target.sub(eye).normalize())
        assert.ok(
          ray.intersectObjects(meshes)[0]?.object === letters,
          'Occluded base at ' + [x, z, u, v],
        )
      }
  }
})

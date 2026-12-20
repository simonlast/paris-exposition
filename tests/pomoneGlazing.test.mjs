import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { pomone } from '../src/pomone.ts'
import { matches } from '../src/matches.ts'
import { groundHeight, rad } from '../src/model.ts'
function build() {
  const scene = new T.Scene()
  pomone(
    scene,
    {
      stucco: new T.MeshStandardMaterial(),
      glass: { pomone: { material: new T.ShaderMaterial({ transparent: true, depthWrite: false }) } },
      bronze: new T.MeshStandardMaterial(),
    },
    new T.Texture(),
  )
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, 1)
  return scene.children[0]
}
test('A47152S · verify built transom and name positions against 2560-pixel plate', () => {
  const hall = build()
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  const matrix = new T.Matrix4()
  const backing = [],
    names = []
  for (const mesh of hall.children) {
    if (!(mesh.geometry instanceof T.BoxGeometry)) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const centre = new T.Vector3().setFromMatrixPosition(matrix)
      const size = new T.Vector3().setFromMatrixScale(matrix)
      if (Math.abs(size.x - 5.34) < 0.001 && Math.abs(size.y - 4.35) < 0.001)
        backing.push(matrix.clone())
      if (centre.z > 7.096 && centre.z < 7.104 && size.y > 1.9 && size.y < 2.02 && centre.y > 5.29)
        names.push(matrix.clone())
    }
  }
  assert.equal(backing.length, 1)
  assert.equal(names.length, 1)
  const errors = []
  function sample(matrix, x, y, u, v) {
    const p = new T.Vector3(x, y, 0.5)
      .applyMatrix4(matrix)
      .applyMatrix4(hall.matrixWorld)
      .project(camera)
    errors.push(Math.hypot(1280 * (1 + p.x) - u, 950 * (1 - p.y) - v))
  }
  sample(backing[0], -0.5, 0.5, 940, 741)
  sample(backing[0], 0.5, 0.5, 1503, 709)
  sample(backing[0], 0.5, -0.5, 1498, 1190)
  sample(backing[0], -0.5, -0.5, 940, 1197)
  sample(names[0], 0, -0.5, 1109, 1077)
  sample(names[0], 0, 0.5, 1316, 1070)
  const rms = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / errors.length)
  assert.ok(rms < 14 && Math.max(...errors) < 18, 'registration errors ' + errors.join(', '))
})
test('Cut glass has real depth, varied normals, bounded coverage and no collapsed panes', () => {
  const hall = build()
  assert.ok(hall.children.length <= 8)
  let triangles = 0
  for (const mesh of hall.children) {
    assert.ok(
      mesh.isInstancedMesh && mesh.castShadow && mesh.receiveShadow && mesh.userData.customFinish,
    )
    triangles += (mesh.geometry.index.count / 3) * mesh.count
  }
  assert.ok(triangles <= 50000, 'triangles ' + triangles)
  const mesh = hall.children.find((m) => m.material.vertexColors)
  const g = mesh.geometry
  const { position, normal } = g.attributes
  const tri = new T.Triangle(),
    n = new T.Vector3()
  let area = 0
  const orientations = new Set()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  assert.ok(min.z <= 7.03 && max.z >= 7.04 && max.z < 7.05)
  for (let i = 0; i < g.index.count; i += 3) {
    const j = g.index.getX(i)
    tri.a.fromBufferAttribute(position, j)
    tri.b.fromBufferAttribute(position, g.index.getX(i + 1))
    tri.c.fromBufferAttribute(position, g.index.getX(i + 2))
    const size = tri.getArea()
    assert.ok(size > 0)
    tri.getNormal(n)
    assert.ok(n.z > -0.0001)
    if (n.z > 0.7) orientations.add(Math.round(n.y * 1000))
    area += size * n.z
    assert.ok(Math.abs(n.fromBufferAttribute(normal, j).length() - 1) < 0.0001)
  }
  assert.ok(orientations.size >= 25 && area > 18 && area < 5.34 * 4.35)
})

for (const side of [-1, 1])
  test('The open gate and all its ribs connect to jamb ' + side, () => {
    const hall = build()
    const jamb = [],
      gate = []
    const matrix = new T.Matrix4()
    for (const mesh of hall.children) {
      if (!(mesh.geometry instanceof T.BoxGeometry)) continue
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const centre = new T.Vector3().setFromMatrixPosition(matrix)
        if (
          side * centre.x > 3 ||
          side * centre.x < 2.56 ||
          centre.z < 7.05 ||
          centre.z > 9.45 ||
          centre.y < 1.42 ||
          centre.y > 4.17
        )
          continue
        const size = new T.Vector3().setFromMatrixScale(matrix).multiplyScalar(0.5)
        const obb = new OBB(
          centre,
          size,
          new T.Matrix3().setFromMatrix4(new T.Matrix4().extractRotation(matrix)),
        )
        if (centre.z < 7.09) {
          if (Math.abs(size.y - 1.39) < 0.0001) jamb.push(obb)
        } else gate.push(obb)
      }
    }
    assert.equal(jamb.length, 1)
    assert.equal(gate.length, 67)
    // Flood through oriented solids from the pivot. Coplanar but separated
    // pieces can overlap in an axis-aligned box, particularly at this angle.
    // Single-precision instance matrices leave tiny nonzero cross products
    // between parallel axes. Allow 1e-6 in the SAT rotation coefficients.
    // Independently verify both centreline endpoints of each rib piece.
    const ribs = gate.filter((g) => g.halfSize.x < 0.02)
    assert.equal(ribs.length, 62)
    for (const rib of ribs) {
      const axis = new T.Vector3().fromArray(rib.rotation.elements, 3)
      for (const side of [-1, 1]) {
        const point = rib.center.clone().addScaledVector(axis, side * (rib.halfSize.y - 0.00125))
        assert.ok(
          gate.some((g) => g !== rib && g.clampPoint(point, new T.Vector3()).distanceTo(point) < 0.0001),
        )
      }
    }
    const reached = new Set(jamb)
    for (const piece of reached) {
      for (const other of gate)
        if (!reached.has(other) && piece.intersectsOBB(other, 1e-6)) reached.add(other)
    }
    assert.equal(reached.size, gate.length + 1)
  })

test('Exit open into the hall, entrance glazed, adjacent grille closed', () => {
  const hall = build()
  function depth(x) {
    const origin = new T.Vector3(x, 2.7, 8.3)
    const ray = new T.Raycaster(
      origin.applyMatrix4(hall.matrixWorld),
      new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld),
    )
    return ray.intersectObject(hall)[0].distance
  }
  assert.ok(depth(-1.54) > 12 && depth(-1.54) < 14, depth(-1.54))
  assert.ok(depth(1.54) > 1.2 && depth(1.54) < 1.4)
  assert.ok(depth(-0.7) > 1.2 && depth(-0.7) < 1.4)
})
test('Pomone glazing overlays cover five backed panes, leaving the exit open and the probe clear', () => {
  const hall = build()
  const transparent = hall.children.filter((mesh) => mesh.material.transparent)
  assert.equal(transparent.length, 1)
  const [surface] = transparent
  assert.equal(surface.count, 5)
  assert.ok(surface.layers.isEnabled(closeCity))
  assert.ok(!surface.layers.isEnabled(reflectedCity))
  assert.ok(!surface.layers.isEnabled(0))
  const m = new T.Matrix4(),
    ray = new T.Raycaster()
  const hits = []
  for (let i = 0; i < surface.count; i++) {
    surface.getMatrixAt(i, m)
    const p = new T.Vector3().setFromMatrixPosition(m)
    assert.ok(p.z > 7.04 && p.z < 7.062)
    hits.push(+p.x.toFixed(3))
    const v = new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld)
    ray.set(p.applyMatrix4(hall.matrixWorld), v)
    ray.far = 0.026
    const hitsBack = ray
      .intersectObjects(hall.children)
      .filter((hit) => hit.object.material.isMeshStandardMaterial)
    assert.ok(hitsBack.length, 'No physical backing on glass ' + i)
  }
  assert.deepEqual(
    hits.sort((a, b) => a - b),
    [-2.349, -0.721, 0.721, 1.54, 2.349],
  )
})

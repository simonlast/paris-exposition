import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { walkable, groundHeight, rad, places } from '../src/world/model.ts'
import { pomoneGarden } from '../src/places/pomone/pomoneGarden.ts'
import { pomoneSeats, pomonePots } from '../src/places/pomone/pomoneSeats.ts'
import { flush } from '../src/kit/kit.ts'

test('A47152S · the two slatted backs and two side-on folding seats are clear of the beds', () => {
  const m = matches.find((v) => v.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.setViewOffset(2560, 1900, 0, -1900 * m.shift, 2560, 1900)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.updateMatrixWorld()
  const scene = new T.Scene()
  pomoneGarden(scene, new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  flush(scene, null)
  scene.updateMatrixWorld()
  const clusters = pomoneSeats
    .filter(([x, z]) => x < 30 && z < 116.5)
    .map(([x, z, bearing]) => ({ x, z, bearing, points: [], chair: null }))
  assert.equal(clusters.length, 4)
  const marks = [
    [2031, 1572],
    [2095, 1572],
    [1998, 1659],
    [2037, 1734],
  ]
  const objects = [],
    matrix = new T.Matrix4(),
    p = new T.Vector3()
  // Each chair is one pooled shape. The plain copy for far away stands in the
  // same place, so take the form with the most triangles.
  scene.traverse((mesh) => {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BufferGeometry') return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      p.setFromMatrixPosition(matrix)
      const owner = clusters.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 1e-3)
      if (!owner) continue
      const fine = mesh.geometry.index.count
      if (owner.chair && owner.chair.geometry.index.count >= fine) continue
      const chair = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
      chair.matrixWorld.copy(matrix)
      owner.chair = chair
    }
  })
  for (const c of clusters) {
    assert.ok(c.chair, 'A seat has no chair')
    objects.push(c.chair)
    const pos = c.chair.geometry.attributes.position
    c.local = Array.from({ length: pos.count }, (_, j) => new T.Vector3().fromBufferAttribute(pos, j))
    c.points = c.local.map((v) => v.clone().applyMatrix4(c.chair.matrixWorld))
  }
  const site = places.find((p) => p.kind === 'pomone')
  function pixels(v) {
    const p = v.clone().project(camera)
    return [1280 * (p.x + 1), 950 * (1 - p.y)]
  }
  const ray = new T.Raycaster()
  const axes = (b) => [
    new T.Vector3(Math.cos(b * rad), 0, Math.sin(b * rad)),
    new T.Vector3(-Math.sin(b * rad), 0, Math.cos(b * rad)),
  ]
  function clearance(a, b) {
    return Math.max(
      ...[...axes(a.bearing), ...axes(b.bearing)].map((dir) => {
        const A = a.points.map((v) => v.dot(dir)),
          B = b.points.map((v) => v.dot(dir))
        return Math.max(Math.min(...A) - Math.max(...B), Math.min(...B) - Math.max(...A))
      }),
    )
  }
  for (const [i, c] of clusters.entries()) {
    const minY = Math.min(...c.points.map((v) => v.y))
    const setback = Math.min(
      ...c.points.map((p) => (site.x - p.x + site.z - p.z) * Math.SQRT1_2 - 11.175),
    )
    const sep = Math.min(...clusters.filter((a) => a !== c).map((a) => clearance(c, a)))

    assert.ok(minY > -0.012 && minY < 0.001)
    assert.ok(setback > 0.1 && sep > 0.03)
    assert.ok(!walkable(c.x, c.z))
    assert.ok(pomonePots.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 0.511 * Math.SQRT2 + 0.35))
    // The two back boards, or the slats of the seat.
    const control = c.points.filter((_, j) => {
      const y = c.local[j].y
      return i < 2 ? y > 0.7 : y > 0.42 && y < 0.475
    })
    assert.ok(control.length > 30)
    const middle = new T.Box3().setFromPoints(control).getCenter(new T.Vector3())
    const pixel = pixels(middle)
    let visible = 0
    for (const point of control) {
      const [x, y] = pixels(point)
      ray.setFromCamera({ x: x / 1280 - 1, y: 1 - y / 950 }, camera)
      const hit = ray.intersectObjects(objects, false)[0]
      if (!hit || hit.object === c.chair) visible++
    }
    assert.ok(visible > 0.8 * control.length, 'Another chair hides chair ' + i)
    const [u, v] = marks[i]
    // Exact distance to the standing flowers and board heights are uncertain.
    // The back boards project lower than the visible centres on the plate.
    assert.ok(Math.abs(pixel[0] - u) < 10 && Math.abs(pixel[1] - v) < (i < 2 ? 20 : 7), pixel.join(', '))
    const width = control.map((v) => pixels(v)[0])
    const span = Math.max(...width) - Math.min(...width)
    const [lo, hi] = [
      // A few pixels of room: the new backs are bowed and lean further out.
      [40, 68],
      [40, 68],
      [59, 91],
      [80, 119],
    ][i]
    assert.ok(span > lo && span < hi, span)
  }
})

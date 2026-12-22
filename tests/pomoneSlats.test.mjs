import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { walkable, groundHeight, rad, places } from '../src/model.ts'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import { pomoneSeats, pomonePots } from '../src/pomoneSeats.ts'
import { flush } from '../src/kit.ts'

test('A47152S · the two slatted backs and two side-on folding seats are clear of the beds', () => {
  const m = matches.find((v) => v.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.setViewOffset(2560, 1900, 0, -1900 * m.shift, 2560, 1900)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.updateMatrixWorld()
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  flush(scene, null)
  scene.updateMatrixWorld()
  const clusters = pomoneSeats
    .filter(([x, z]) => x < 30 && z < 116.5)
    .map(([x, z, bearing]) => ({ x, z, bearing, points: [], parts: [] }))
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
  scene.traverse((mesh) => {
    if (mesh.geometry?.type !== 'BoxGeometry') return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      p.setFromMatrixPosition(matrix)
      const distance = (c) => Math.hypot(c.x - p.x, c.z - p.z)
      const owner = clusters
        .filter((c) => distance(c) < 0.35)
        .sort((a, b) => distance(a) - distance(b))[0]
      if (!owner) continue
      const part = new T.Mesh(mesh.geometry, mesh.material)
      part.matrixWorld.copy(matrix)
      owner.parts.push(part)
      objects.push(part)
      const pos = part.geometry.attributes.position
      for (let j = 0; j < pos.count; j++)
        owner.points.push(new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix))
    }
  })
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
    assert.equal(c.parts.length, 18)
    const minY = Math.min(...c.points.map((v) => v.y))
    const setback = Math.min(
      ...c.points.map((p) => (site.x - p.x + site.z - p.z) * Math.SQRT1_2 - 11.175),
    )
    const sep = Math.min(...clusters.filter((a) => a !== c).map((a) => clearance(c, a)))

    assert.ok(minY > -0.012 && minY < 0.001)
    assert.ok(setback > 0.1 && sep > 0.03)
    assert.ok(!walkable(c.x, c.z))
    assert.ok(pomonePots.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 0.511 * Math.SQRT2 + 0.35))
    const control =
      i < 2
        ? c.parts.filter((o) => o.matrixWorld.elements[13] > 0.68)
        : c.parts.filter((o) => Math.abs(o.matrixWorld.elements[13] - 0.445) < 0.001)
    const center = new T.Vector3()
    for (const part of control) center.add(p.setFromMatrixPosition(part.matrixWorld))
    const pixel = pixels(center.divideScalar(control.length))
    let visible = 0
    for (const part of control) {
      const [x, y] = pixels(p.setFromMatrixPosition(part.matrixWorld))
      ray.setFromCamera({ x: x / 1280 - 1, y: 1 - y / 950 }, camera)
      const hit = ray.intersectObjects(objects, false)[0]
      if (hit?.object === part) visible++
    }
    assert.equal(visible, i < 2 ? 2 : 6)
    const [u, v] = marks[i]
    // Exact distance to the standing flowers and board heights are uncertain.
    // The back boards project lower than the visible centres on the plate.
    assert.ok(Math.abs(pixel[0] - u) < 9 && Math.abs(pixel[1] - v) < (i < 2 ? 20 : 7), pixel.join(', '))
    const width = control.flatMap((part) => {
      const pos = part.geometry.attributes.position
      return Array.from(
        { length: pos.count },
        (_, j) => pixels(p.fromBufferAttribute(pos, j).applyMatrix4(part.matrixWorld))[0],
      )
    })
    const span = Math.max(...width) - Math.min(...width)
    const [lo, hi] = [
      [40, 65],
      [40, 65],
      [59, 91],
      [80, 119],
    ][i]
    assert.ok(span > lo && span < hi, span)
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { grove } from '../src/foliage.ts'
import { pomoneTree } from '../src/pomoneSeats.ts'
import { findMatch } from '../src/matches.ts'
import { places, rad, pomoneArcade } from '../src/model.ts'

function lens(id) {
  const m = findMatch(id)
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = m.shift * 2
  camera.updateMatrixWorld()
  return camera
}

test('A45587S · crown above the gallery clears nearby walls and matches the skyline', () => {
  const camera = lens('A45587S'),
    check = lens('A47152S')
  const scene = new T.Scene()
  const advance = grove(
    scene,
    { atlas: new T.Texture(), blades: new T.Texture(), surface: new T.Texture(), bark: new T.Texture() },
    [{ ...pomoneTree, garden: true }],
  )
  const frustum = new T.Frustum()
  for (const plane of frustum.planes) plane.constant = 1000
  advance(0, new T.Vector3(pomoneTree.x, 1.72, pomoneTree.z), frustum)

  // Six patches across the shoulders and top of the visible crown.
  // Shrink each core triangle halfway toward its centre to avoid
  // counting the transparent tips of broad foliage cards.
  const profile = [
    [1704, 832],
    [1744, 848],
    [1804, 792],
    [1864, 788],
    [1924, 812],
    [1984, 852],
  ]
  const rows = profile.map(() => Infinity)
  const sample = new T.Vector3(),
    core = new T.Vector3(),
    matrix = new T.Matrix4(),
    tri = new T.Triangle()
  const triangles = []
  let margin = Infinity
  for (const mesh of scene.children) {
    if (!mesh.count) continue
    mesh.getMatrixAt(0, matrix)
    const {
      index,
      attributes: { position },
    } = mesh.geometry
    for (let i = 0; i < index.count; i += 3) {
      for (const [j, p] of [tri.a, tri.b, tri.c].entries()) {
        p.fromBufferAttribute(position, index.getX(i + j)).applyMatrix4(matrix)
      }
      triangles.push(tri.clone())
      if (!mesh.castShadow) continue
      tri.getMidpoint(core)
      for (const corner of [tri.a, tri.b, tri.c]) {
        sample.lerpVectors(core, corner, 0.5).project(camera)
        for (const [k, [u]] of profile.entries())
          if (Math.abs(1280 * (1 + sample.x) - u) < 18) rows[k] = Math.min(rows[k], 950 * (1 - sample.y))
        sample.copy(corner).project(check)
        if (950 * (1 - sample.y) < 1050) margin = Math.min(margin, 1280 * (1 + sample.x))
      }
    }
  }
  const rms = Math.sqrt(rows.reduce((sum, r, k) => sum + (r - profile[k][1]) ** 2, 0) / rows.length)
  console.log(
    'A45587S garden crown RMS',
    rms.toFixed(1),
    'px, A47152S leftmost tip',
    margin.toFixed(1),
    'px',
  )
  // The upper part of the left opening in A47152S is clear of foliage.
  // Keep the core on the pavilion side of x = 350 (including card margins).
  assert.ok(margin >= 350)
  assert.ok(rms < 30)
  // Include the fine tips with 40 cm allowance for wind and masonry.
  const portico = new T.Box3(
    new T.Vector3(pomoneArcade.x - 0.36, 0, pomoneArcade.first - 0.36),
    new T.Vector3(pomoneArcade.x + 7.62, 6, pomoneArcade.first + 5 * pomoneArcade.pitch + 0.36),
  ).expandByScalar(0.4)
  assert.ok(!triangles.some((t) => portico.intersectsTriangle(t)), 'arcade')
  for (const ref of ['48', '50']) {
    const { x, z, w, d, h } = places.find((p) => p.ref === ref)
    const wall = new T.Box3(
      new T.Vector3(x - w / 2, 0, z - d / 2),
      new T.Vector3(x + w / 2, h, z + d / 2),
    ).expandByScalar(0.4)
    assert.ok(!triangles.some((tri) => wall.intersectsTriangle(tri)), ref)
  }
})

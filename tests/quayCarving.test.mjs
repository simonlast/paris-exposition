import cameras from '../research/bridge-survey/return/poses.json' with { type: 'json' }

import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Masonry } from '../src/quayStone.ts'
import { southwestCarving } from '../src/quayCarving.ts'

// Test the indexed stone surface, separately from the obscuring iron and wall.
const stone = new Masonry()
southwestCarving(stone)
const mesh = stone.finish(new T.Scene(), new T.MeshStandardMaterial())
const ray = new T.Raycaster()
const sample = (x, y) => {
  ray.set(new T.Vector3(x, y, 56), new T.Vector3(0, 0, 1))
  const hit = ray.intersectObject(mesh, false)[0]
  assert.ok(hit, 'Open section at ' + [x, y])
  return hit.point.z
}

test('SW carving · IGN depth and open mouth on the measured stem', () => {
  // IGN69. Strip 39 except the last (40). Sparse returns do not resolve
  // individual carved folds. Use depth tolerances of 65–100 mm.
  for (const [x, y, z, tolerance] of [
    [-23.396, -4.66, 57.239, 0.065],
    [-23.018, -4.49, 56.828, 0.09],
    [-22.351, -4.09, 57.747, 0.1],
    [-23.122, -4.04, 57.147, 0.08],
    [-23.414, -3.96, 57.261, 0.08],
    [-23.013, -3.76, 57.379, 0.09],
    [-23.26, -3.72, 57.55, 0.1],
    [-22.848, -3.48, 57.807, 0.1],
    [-22.937, -2.46, 57.694, 0.09],
  ])
    assert.ok(Math.abs(sample(x, y) - z) < tolerance, 'Depth at ' + [x, y])
  const lower = sample(-23.04, -4.7)
  const recess = sample(-23.04, -4.6)
  const upper = sample(-23.04, -4.45)
  assert.ok(recess > lower + 0.12 && lower > upper + 0.06)
})

test('SW carving · no folded quads or inverted shading at the mouth and fins', () => {
  const g = mesh.geometry
  const { position, normal } = g.attributes
  const ix = g.index.array
  const bytes = Object.values(g.attributes).reduce(
    (total, a) => total + a.array.byteLength,
    ix.byteLength,
  )
  assert.ok(bytes <= 260000, 'Carving bytes ' + bytes)
  const face = new T.Triangle()
  const outward = new T.Vector3()
  const corner = new T.Vector3()
  const n = new T.Vector3()
  for (let i = 0; i < ix.length; i += 3) {
    face.a.fromBufferAttribute(position, ix[i])
    face.b.fromBufferAttribute(position, ix[i + 1])
    face.c.fromBufferAttribute(position, ix[i + 2])
    face.getNormal(outward)
    n.set(0, 0, 0)
    for (let j = 0; j < 3; j++) n.add(corner.fromBufferAttribute(normal, ix[i + j]))
    assert.ok(face.getArea() > 1e-7 && n.normalize().dot(outward) > 0, 'Triangle ' + i / 3)
  }
})

// Project independently from the current gallery camera. Compare station
// widths on the statue alone. The outer ± bounds allow for snow and pose
// uncertainty, which dominates registration in these near-parallel views.
test('SW carving · fan, neck and lip in the three supplementary views', () => {
  for (const [name, y, expectedLeft, expectedRight, tolerance] of [
    ['h38', 1243, 2399, 2447, 12],
    ['mus8', 3940, 3929, 4045, 28],
    ['mus8', 3790, 3982, 4003, 24],
    ['w29', 2610, 4540, 4670, 23],
    ['w29', 2570, 4553, 4670, 22],
    ['w29', 2430, 4600, 4660, 25],
  ]) {
    const { pose, width, height } = cameras[name]
    const [x, h, z, yaw, pitch, roll, fov, shift] = pose
    const camera = new T.PerspectiveCamera(fov, width / height)
    const d = Math.PI / 180
    camera.position.set(x, h, z)
    camera.rotation.set(pitch * d, -yaw * d, roll * d, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * shift
    camera.updateMatrixWorld()
    let lo = Infinity
    let hi = -Infinity
    const { index, attributes } = mesh.geometry
    const xy = Array.from({ length: attributes.position.count }, (_, i) => {
      const p = new T.Vector3().fromBufferAttribute(attributes.position, i).project(camera)
      return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2]
    })
    for (let i = 0; i < index.count; i++) {
      const [a, b] = xy[index.array[i]]
      const [c, e] = xy[index.array[i % 3 === 2 ? i - 2 : i + 1]]
      if (b > y || e <= y) continue
      const u = a + ((y - b) * (c - a)) / (e - b)
      lo = Math.min(lo, u)
      hi = Math.max(hi, u)
    }
    assert.ok(
      Math.max(Math.abs(lo - expectedLeft), Math.abs(hi - expectedRight)) <= tolerance,
      name + ' at row ' + y + ' spans ' + [lo, hi],
    )
  }
})

test('SW carving · upper lip ridges merge into the cheek along their length', () => {
  const details = stone.parts.filter((g) => {
    g.computeBoundingBox()
    return g.boundingBox.max.z < 57.56
  })
  assert.equal(details.length, 2)
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide })
  const body = stone.parts.filter((g) => !details.includes(g)).map((g) => new T.Mesh(g, material))
  for (const g of details) {
    const p = g.attributes.position
    // One duplicate per ring at its UV seam. Ray parity is evaluated
    // against each overlapping surface individually.
    const rows = p.count / 19
    for (let row = 0; row < rows; row++) {
      let inside = 0
      for (let i = 0; i < 18; i++) {
        ray.set(new T.Vector3().fromBufferAttribute(p, 19 * row + i), new T.Vector3(0, 0, -1))
        if (body.some((m) => ray.intersectObject(m).length % 2)) inside++
      }
      assert.ok(inside >= (row === 0 || row === rows - 1 ? 18 : 3), 'Exposed strip at row ' + row)
    }
  }
})

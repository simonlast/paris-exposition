import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britain } from '../src/britain.ts'
import { britishSide } from '../src/britishSide.ts'
import { group, flush } from '../src/kit.ts'
import { places, groundHeight, rad } from '../src/model.ts'
import { findMatch } from '../src/matches.ts'

test('British gallery · three recessed glazed bays and thirteen channels at the river niche', () => {
  const site = places.find((p) => p.ref === '76' && p.w > 40)
  const scene = new T.Scene()
  britishSide(scene)
  assert.equal(scene.children.length, 2)
  const [shell, glass] = scene.children
  assert.equal(glass.geometry.index.count, 3 * 5 * 10 * 6)
  assert.ok((glass.geometry.index.count + shell.geometry.index.count) / 3 < 16000)
  group(site.x, 0, site.z, site.rot, () => britain(site))
  flush(
    {
      add: (...items) => {
        for (const item of items) scene.add(item)
      },
    },
    null,
  )
  scene.updateMatrixWorld()
  const sample = (z, y) => {
    const eye = new T.Vector3(-8.24, y, z).applyMatrix4(shell.matrixWorld)
    const dir = new T.Vector3(1, 0, 0).transformDirection(shell.matrixWorld)
    const hit = new T.Raycaster(eye, dir, 0, 3).intersectObjects(scene.children, false)[0]
    assert.ok(hit)
    return hit
  }
  // These rays must reach the glazing behind the aperture through the
  // built wall, not just a copy of the gallery windows in isolation.
  for (const z of [-26.52, -21.85, -17.18]) {
    const ray = sample(z, 3.13)
    assert.equal(ray.object, glass)
    assert.ok(ray.distance > 2.35 && ray.distance < 2.41)
  }
  for (let i = -6; i <= 6; i++) {
    const x = -6.8 + i * (1.259 / 7)
    const flute = sample(x, 4.01),
      crest = sample(x + 0.075, 4.01)
    assert.equal(flute.object, shell)
    assert.equal(crest.object, shell)
    assert.ok(Math.abs(flute.distance - crest.distance - 0.024) < 0.001)
  }
  const lens = findMatch('A45536')
  const camera = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
  camera.position.set(lens.x, groundHeight(lens.x, lens.z) + lens.eye, lens.z)
  camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * lens.shift
  camera.updateMatrixWorld()
  // Outer opening edges measured just below each arch and at the sill.
  const marks = [
    [181, 1147, 227, 1137, 1475],
    [307, 1110, 362, 1100, 1477],
    [459, 1071, 528, 1061, 1483],
  ]
  const pos = shell.geometry.attributes.position
  const residuals = []
  const heads = []
  for (let j = 0; j < pos.count; j++) {
    const p = new T.Vector3().fromBufferAttribute(pos, j)
    if (Math.abs(p.y - 6.813) < 0.0001 && Math.abs(p.x + site.d / 2) < 0.0001) heads.push(p)
  }
  const edges = [...new Set(heads.map((p) => p.z))].sort((a, b) => a - b)
  assert.equal(edges.length, 6)
  for (const [i, z] of edges.entries()) {
    const m = marks[Math.floor(i / 2)]
    for (const [y, u, v] of [
      [6.813, m[2 * (i % 2)], m[2 * (i % 2) + 1]],
      [1.938, m[2 * (i % 2)], m[4]],
    ]) {
      const a = new T.Vector3(-site.d / 2, y, z).applyMatrix4(shell.matrixWorld).project(camera)
      residuals.push(Math.hypot(1280 * (1 + a.x) - u, 950 * (1 - a.y) - v))
    }
  }
  const rms = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / residuals.length)
  console.log('A45536 gallery RMS', rms.toFixed(1), 'px, peak', Math.max(...residuals).toFixed(1))
  assert.ok(rms < 9 && Math.max(...residuals) < 15)
})

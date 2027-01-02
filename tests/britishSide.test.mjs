import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britain } from '../src/places/britain/index.ts'
import { britishSide } from '../src/places/britain/side.ts'
import { group, flush } from '../src/kit/kit.ts'
import { britishPlaster } from './britishScene.mjs'
import { britishFrame } from '../src/places/britain/metal.ts'
import { places, groundHeight, rad } from '../src/world/model.ts'
import { findMatch } from '../src/archive/matches.ts'

test('British gallery · four recessed glazed bays and thirteen channels at the river niche', () => {
  const site = places.find((p) => p.ref === '76' && p.w > 40)
  const scene = new T.Scene()
  britishSide(scene)
  assert.equal(scene.children.length, 2)
  const [shell, glass] = scene.children
  const centres = [-26.52, -21.85, -17.18, -12.51]
  assert.equal(glass.geometry.index.count, centres.length * 5 * 10 * 6)
  // A ceiling for each bay, measured on its actual triangles. It rose from 2,342 when the
  // scan at 2,000 px showed caps, scrolls and the pale strips along the openings.
  const counts = centres.map(() => 0)
  let trim = 0
  for (const { geometry } of [shell, glass]) {
    const { index, attributes } = geometry
    for (let k = 0; k < index.count; k += 3) {
      const z = attributes.position.getZ(index.getX(k))
      const bay = centres.findIndex((c) => Math.abs(c - z) < 1.1)
      if (bay < 0) trim++
      else counts[bay]++
    }
  }
  assert.ok(counts.every((n) => n > 0 && n <= 3100))
  assert.ok(trim <= 8900 && trim + counts[0] + counts[1] + counts[2] < 16000)
  console.log('British flank triangles', counts, 'other trim', trim)
  group(site.x, 0, site.z, site.rot, () => britain(site))
  flush(
    {
      add: (...items) => {
        for (const item of items) scene.add(item)
      },
    },
    null,
  )
  scene.add(...britishPlaster(britishFrame()))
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
  for (const z of centres) {
    const ray = sample(z, 3.13)
    assert.ok(ray.object === glass, 'glazing covered at ' + z)
    assert.ok(ray.distance > 2.35 && ray.distance < 2.41)
  }
  for (let i = -6; i <= 6; i++) {
    const x = -6.8 + i * (1.259 / 7)
    const flute = sample(x, 4.01),
      crest = sample(x + 0.075, 4.01)
    assert.ok(flute.object === shell)
    assert.ok(crest.object === shell)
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
  assert.equal(edges.length, 8)
  // The fourth bay is mostly obscured. Check the visible left jamb
  // against x645 at the head and sill without folding it into the RMS.
  for (const y of [1.938, 6.813]) {
    const p = new T.Vector3(-site.d / 2, y, edges[6]).applyMatrix4(shell.matrixWorld).project(camera)
    assert.ok(Math.abs(1280 * (1 + p.x) - 645) < 4)
  }
  for (const [i, z] of edges.slice(0, 6).entries()) {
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
  // A45536. Sample eight pixels each side of the two roof edges. The
  // lantern is a separate assembly, so these rays test its occluder.
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const ray = new T.Raycaster()
  const rayAt = (u, v) => {
    ray.setFromCamera(new T.Vector2(u / 1280 - 1, 1 - v / 950), camera)
    const hit = ray.intersectObjects(scene.children, false)[0]
    return hit && shell.worldToLocal(hit.point)
  }
  for (const [u, v] of [
    [243, 746],
    [305, 758],
    [397, 773],
    [537, 792],
  ]) {
    assert.equal(rayAt(u, v - 8), undefined, 'hall hides the lower lantern')
    assert.ok(Math.abs(rayAt(u, v + 8).z + 30.25) < 0.04, 'sky gap below lantern')
  }
  for (const [u, v] of [
    [152, 986],
    [263, 943],
    [375, 904],
    [545, 840],
  ]) {
    assert.ok(Math.abs(rayAt(u, v - 8).z + 30.25) < 0.04, 'gallery hides the hall')
    assert.ok(rayAt(u, v + 8).x < -site.d / 2, 'missing gallery overhang')
  }
  // The nine stepped joints stand proud of the wall and the connecting
  // strips. A46152S confirms the square shape of the upper settings.
  const joints = [
    [241, 894],
    [301, 902],
    [298, 861],
    [358, 872],
    [355, 825],
    [413, 837],
    [409, 797],
    [468, 804],
    [465, 848],
  ]
  for (const [u, v] of joints) {
    const depth = rayAt(u, v).z + 30.25
    assert.ok(depth > 0.016 && depth < 0.04, `joint at ${u},${v}`)
  }
  // Sweep both sides of the splay above its shoulder, which A46152S puts at 5.9 m. A crack would
  // expose the wall behind and a ledge would jump in depth.
  for (const s of [-1, 1]) {
    let previous
    for (const t of [-0.4, -0.23, -0.06, -0.03, -0.005, 0.005, 0.03, 0.06, 0.23, 0.4]) {
      const hit = sample(-6.8 + s * 1.58, 6.4 + t)
      assert.ok(hit.distance < 0.72)
      if (previous !== undefined && Math.abs(t) < 0.01)
        assert.ok(Math.abs(hit.distance - previous) < 0.023)
      previous = hit.distance
    }
  }
})

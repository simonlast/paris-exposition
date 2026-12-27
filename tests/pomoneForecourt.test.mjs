import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { groundHeight, rad, walkable } from '../src/world/model.ts'
import { matches } from '../src/archive/matches.ts'
import { readFileSync } from 'node:fs'
import { visibility } from './sampleSky.mjs'
import {
  aisleChart,
  pomoneBorder,
  pomoneReturn as bed,
  pomoneSeats,
  wireSeats,
} from '../src/places/pomone/pomoneSeats.ts'
import { pomoneGarden } from '../src/places/pomone/pomoneGarden.ts'
import { flush } from '../src/kit/kit.ts'
import { seedlings } from '../src/plants/bedding.ts'

test('Pomone · planted return has soil beneath the stems and space to walk along its front and round the corner', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  flush(scene, null)
  scene.updateMatrixWorld()
  const boxes = []
  scene.traverse((m) => {
    if (m.geometry?.type === 'BoxGeometry') boxes.push(m)
  })
  const tips = seedlings()
    .flatMap(({ plants }) => plants)
    .filter((p) => Math.hypot(p.x - bed.x, p.z - bed.z) < 1.3 && p.y > 0.3 && p.y < 0.36)
    .map((p) => new T.Vector3(p.x, p.y, p.z))
  assert.ok(tips.length >= 15)
  for (const p of tips) {
    const hit = new T.Raycaster(
      p.clone().setY(0.355),
      new T.Vector3(0, -1, 0),
      0,
      0.025,
    ).intersectObjects(boxes, false)[0]
    assert.ok(hit && hit.point.y > p.y && hit.point.y - p.y < 0.03)
    assert.ok(!walkable(p.x, p.z))
  }
  const at = (u, v) => walkable(bed.x - (u + v) / Math.SQRT2, bed.z + (u - v) / Math.SQRT2)
  // In front, and past the outer corner. Behind it the planting reaches the wall. CNAM-II-4.
  for (const u of [0, 0.5, 1, 1.5, 1.7, 2.5]) assert.ok(at(u, 1.2))
  for (const v of [-9, -6, -3, 0]) assert.ok(at(3, v))
  for (const u of [0, 1, 2]) assert.ok(!at(u, -1.2))
})

test('A47152S · visible tub corners, fold continuity and recessed planting surface', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  flush(scene, null)
  const mesh = scene.children.find((o) => o.geometry?.name === 'Pomone · folded vessel')
  assert.equal(mesh.count, 2)
  const { position } = mesh.geometry.attributes
  const point = (i) => new T.Vector3().fromBufferAttribute(position, i)
  // Adjacent triangles must meet with opposite winding. The lower edge
  // sits on the paving and the inner wall ends below the soil.
  const edges = new Map()
  for (let i = 0; i < position.count; i += 3) {
    const face = [point(i), point(i + 1), point(i + 2)]
    assert.ok(new T.Triangle(...face).getArea() > 1e-6)
    for (let j = 0; j < 3; j++) {
      const a = face[j],
        b = face[(j + 1) % 3]
      if (a.y === b.y && (a.y === 0 || Math.abs(a.y - 0.94) < 1e-6)) continue
      const edge = a.toArray() + ' / ' + b.toArray()
      edges.set(edge, (edges.get(edge) ?? 0) + 1)
    }
  }
  for (const [key, n] of edges) {
    assert.equal(n, 1)
    assert.equal(edges.get(key.split(' / ').reverse().join(' / ')), 1, key)
  }
  const lens = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
  camera.position.set(lens.x, groundHeight(lens.x, lens.z) + lens.eye, lens.z)
  camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * lens.shift
  camera.updateMatrixWorld()
  const pose = new T.Matrix4()
  // Left end of each front lip. The near right end is partly behind
  // the foreground chairs. The far right end is hidden by planting.
  const marks = [
    [[2160, 1570]],
    [
      [2263, 1617],
      [2458, 1620],
    ],
  ]
  const soil = scene.children.filter((m) => m.geometry instanceof T.BoxGeometry)
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, pose)
    const lip = []
    for (let k = 0; k < position.count; k++) {
      const p = point(k)
      if (p.y < 0.999 || Math.min(Math.abs(p.x), Math.abs(p.z)) < 0.5) continue
      p.applyMatrix4(pose).project(camera)
      lip.push([1280 * (1 + p.x), 950 * (1 - p.y)])
    }
    for (const [x, y] of marks[i])
      assert.ok(
        lip.some(([u, v]) => Math.hypot(u - x, v - y) < 14),
        'Misaligned rim ' + i,
      )
    // The soil must fill the opening right up to the four inner edges.
    for (const x of [-0.449, 0.449])
      for (const z of [-0.449, 0.449]) {
        const eye = new T.Vector3(x, 1, z).applyMatrix4(pose)
        const ray = new T.Raycaster(eye, new T.Vector3(0, -1, 0), 0, 0.03)
        const hit = ray.intersectObjects(soil, false)[0]
        assert.ok(hit && hit.distance > 0.005, 'Missing recessed soil ' + i)
      }
  }
})

test('Pomone · aisle chart aligns the sky loss under both seat types and across the low border', () => {
  const pixels = visibility(readFileSync(new URL('../src/baked/aisle-sky.png', import.meta.url)))
  const c = aisleChart
  const sky = (x, z) => pixels({ x: (x - c.x) / c.width, y: (c.z - z) / c.height })
  const near = pomoneSeats.filter(([x]) => x < c.x + c.width)
  assert.equal(near.length, 4)
  for (const [x, z] of [...wireSeats, ...near]) {
    const v = sky(x, z)
    assert.ok(v > 0.65 && v < 0.9, 'Chair should block part of the local sky')
    assert.ok(!walkable(x, z))
  }
  const b = pomoneBorder
  for (const side of [-1, 1]) {
    const at = (gap) => {
      const offset = side * (b.width / 2 + gap) * Math.SQRT1_2
      return sky(b.x + offset, b.z + offset)
    }
    assert.ok(at(0.02) < 0.6 && at(0.12) > 0.71 && at(0.12) < 0.86 && at(0.45) > 0.95)
  }
  assert.ok(!walkable(b.x, b.z))
  assert.equal(sky(24.2, 106), 1)
  for (let i = 0; i < 175; i++) assert.ok(walkable(14.2 + i / 10, 105.8))
})

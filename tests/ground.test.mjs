import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { deck } from '../src/world/model.ts'
import { bed, kerbstone, sampleBed, groundLevel } from '../src/ground/ground.ts'
test('Street and footway have actual relief, a crown and a recessed channel on both sides', () => {
  for (const reduced of [true, false]) {
    const geo = bed(0, 12.8, deck, reduced)
    for (const s of [-1, 1]) {
      const kerb = s * 6.307
      assert.ok(sampleBed(geo, 0, 0) - sampleBed(geo, kerb, 0) > 0.033)
      assert.ok(sampleBed(geo, s * 5.89, 0) > sampleBed(geo, kerb, 0) + 0.005)
      assert.ok(groundLevel(s * 6.58, 0, true) - groundLevel(kerb, 0, false) > 0.13)
    }
    for (const g of [geo, bed(13.13, 13.48, deck, reduced)]) {
      const a = g.attributes.normal
      for (let j = 0; j < a.count; j++) assert.ok(a.getY(j) > 0.96)
    }
  }
  const heights = Array.from({ length: 100 }, (_, i) => groundLevel(10, i / 10, true))
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.004)
})
test('A grit sample on the gutter profile lands on the rendered triangle', () => {
  const g = bed(0, 12.8, deck)
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
  for (const [x, z] of [
    [6.287, 12.425],
    [-6.081, -67.87],
    [3.745, 0.012],
    [-6.302, 5.812],
    [6.367, -4.77],
  ]) {
    const ray = new T.Raycaster(new T.Vector3(x, 3, z), new T.Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(mesh)
    assert.ok(Math.abs(hit.point.y - sampleBed(g, x, z)) < 1e-5)
  }
})
test('The curb has a rounded nose, bevelled ends and a narrow joint', () => {
  const kerb = kerbstone()
  kerb.computeBoundingBox()
  const { x, y, z } = kerb.boundingBox.getSize(new T.Vector3())
  assert.ok(x > 0.247 && x < 0.26 && y > 0.16 && z > 0.99 && z < 1)
  const n = kerb.attributes.normal
  const slopes = new Set()
  for (let i = 0; i < n.count; i++) {
    if (n.getX(i) < -0.05 && n.getY(i) > 0.05) slopes.add(n.getY(i).toFixed(2))
  }
  assert.ok(slopes.size >= 4)
})

test('The widened passage clears the old shadows on the pavement', () => {
  const surface = bed(13.13, 13.48, deck)
  const { position, color } = surface.attributes
  const { widthSegments, heightSegments, height } = surface.parameters
  for (const [z, expected] of [
    // The SE opening is now 41.6–50.0 m. Probe centre ±2.625 m on the
    // nearest grid rows. Retain the prior station tests on both sides.
    [43.25, 1],
    [48.5, 1],
    [41.5, 0.25],
    [50, 0.25],
    [47.25, 1],
    [52.5, 0.25],
    // Its mirror image at the northeast is 54.1–45.7 m.
    [-52.5, 1],
    [-47.25, 1],
    [-45.5, 0.25],
    [-54.25, 0.25],
  ]) {
    const i = Math.round((z / height + 0.5) * heightSegments) * (widthSegments + 1) + widthSegments / 2
    assert.equal(position.getZ(i), z)
    assert.equal(color.getX(i), Math.round(expected * 65535) / 65535)
  }
})

test('Road strips share immutable topology, with separate grade, normals and culling per view', () => {
  for (const reduced of [false, true]) {
    const road = bed(0, 12.8, deck, reduced)
    const { widthSegments: w, heightSegments: h } = road.parameters
    const reference = new T.PlaneGeometry(12.8, 140, w, h)
    assert.deepEqual(road.index.array, reference.index.array)
    assert.deepEqual(road.attributes.uv.array, reference.attributes.uv.array)
    for (const side of [-1, 1]) {
      const walk = bed(side * 13.13, 13.48, deck, reduced)
      assert.equal(walk.index, road.index)
      assert.equal(walk.attributes.uv, road.attributes.uv)
      for (const key of ['position', 'normal', 'color'])
        assert.notEqual(walk.attributes[key].array.buffer, road.attributes[key].array.buffer)
      walk.setDrawRange(6, 12)
      assert.equal(road.drawRange.start, 0)
      assert.equal(road.drawRange.count, Infinity)
    }
  }
})

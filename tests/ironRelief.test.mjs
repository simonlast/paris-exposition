import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from './galleryRoof.mjs'
import {
  bridgeIron,
  ironPitch,
  ironDatum,
  lampCentres,
  underBridge,
} from '../src/places/bridge/bridgeIron.ts'
import { closeCity } from '../src/kit/kit.ts'
import { bridgePoint, transverse } from '../src/archive/surveys/bridgeSurvey.ts'

test('Rol 751 · the mask, neighbouring shell and stepped cornice project in relief', () => {
  const scene = new T.Scene()
  bridgeIron(scene)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const station = lampCentres.at(-1)
  const shell = station - ironPitch
  const bay = (station + shell) / 2
  function profile(z, height) {
    ray.layers.set(height > 0 ? closeCity : underBridge)
    const start = bridgePoint(-22, z),
      along = bridgePoint(1, 0)
    ray.set(
      new T.Vector3(start.x, ironDatum(z) + height, start.z),
      new T.Vector3(along.x, 0, along.z).normalize(),
    )
    const [hit] = ray.intersectObjects(scene.children)
    assert.ok(hit, 'missing west ironwork')
    return -transverse(hit.point.x, hit.point.z)
  }

  // Test shape relationships rather than assuming the absolute depth
  // of the face or requiring a particular triangulation.
  const nose = profile(station, -1.018)
  assert.ok(nose > profile(station, -0.935) + 0.02)
  assert.ok(nose > profile(station, -1.175) + 0.045)
  assert.ok(profile(shell, -0.72) > profile(shell, -1.018) + 0.1)
  assert.ok(nose > profile(shell, -1.018) + 0.12)
  // Broad, flaring holder right under the shell, narrowing above the scrolls.
  for (const side of [-1, 1]) {
    const wing = shell + side * 0.18
    assert.ok(profile(wing, -0.92) > profile(wing, -1.224) + 0.02)
  }
  assert.ok(profile(station, 0.11) > profile(bay, 0.11) + 0.08)
  assert.ok(profile(station, -0.2) > profile(bay, -0.2) + 0.08)
  assert.ok(profile(bay, -0.374) > profile(bay, -0.41) + 0.012)

  // Petit, Detail 5. Seen from the west, the left centre has raised
  // bindings. To the right a spire leans out beside a fluted fan.
  const left = station + ironPitch / 2
  for (const z of [-0.1, -0.025, 0.05]) {
    const ridge = profile(left - z, -1.77)
    assert.ok(ridge > profile(left - z + 0.035, -1.77) + 0.012)
    assert.ok(ridge > profile(left - z - 0.035, -1.77) + 0.012)
  }
  const spire = profile(bay - 0.69, -1.69)
  assert.ok(spire > profile(bay - 0.69, -1.585) + 0.048)
  assert.ok(spire > profile(bay - 0.69, -1.795) + 0.048)
  assert.ok(spire > profile(bay - 0.79, -1.69) + 0.048)
  // The shorter central drapes taper to a raised point on both sides of
  // the post at 7.5 pitches. Probe either side of the tip and its shoulders.
  for (const [z, y] of [
    [7 * ironPitch + 0.8242, -0.45825],
    [8 * ironPitch - 0.5322, -0.77351],
  ]) {
    const read = (dz, dy) => profile(z + dz, y + dy - ironDatum(z + dz))
    const peak = Math.min(read(0.005, -0.005), read(-0.005, 0.005))
    assert.ok(peak > Math.max(read(0, -0.1), read(0, 0.1)) + 0.04)
    assert.ok(read(0, -0.075) > read(0, -0.1) + 0.025)
  }
  // Multiple ridges across the shell itself, with real recessed channels.
  for (const z of [0.13, 0.18, 0.23, 0.28]) {
    const ridge = profile(bay - z, -1.69)
    assert.ok(ridge > profile(bay - z - 0.025, -1.69) + 0.007)
    assert.ok(ridge > profile(bay - z + 0.025, -1.69) + 0.007)
  }
})

test('Rol and Léon · room between the two western posts below the drape', () => {
  const scene = new T.Scene()
  bridgeIron(scene)
  scene.updateMatrixWorld()
  const west = scene.children.find(
    (m) => m.layers.isEnabled(underBridge) && m.matrixWorld.elements[0] < 0,
  )
  const {
    index,
    attributes: { position },
  } = west.geometry
  // Intersect the shaft triangles with a scanline in each registered view.
  // Leave out the transverse bracing behind them and the tie across the bay.
  function sections(id, w, h, row) {
    const camera = lens(id)
    const q = new T.Matrix4()
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(west.matrixWorld)
    const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const hits = [[], [], [], []]
    for (let i = 0; i < index.count; i += 3) {
      const j = index.getX(i)
      const k = Math.round(-position.getZ(j) / ironPitch - 11.5)
      if (!hits[k]) continue
      const z = -(11.5 + k) * ironPitch
      const outside = (j) => position.getX(j) < 19.4 || Math.abs(position.getZ(j) - z) > 0.35
      if (outside(j) || outside(index.getX(i + 1)) || outside(index.getX(i + 2))) continue
      for (let v = 0; v < 3; v++)
        points[v].fromBufferAttribute(position, index.getX(i + v)).applyMatrix4(q)
      const y = 1 - (2 * row) / h
      for (let v = 0; v < 3; v++) {
        const a = points[v],
          b = points[(v + 1) % 3]
        if (a.y > y !== b.y > y)
          hits[k].push(((1 + T.MathUtils.lerp(a.x, b.x, (y - a.y) / (b.y - a.y))) * w) / 2)
      }
    }
    return hits.map((xs) => {
      const lo = Math.min(...xs),
        hi = Math.max(...xs)
      return { lo, hi, x: (lo + hi) / 2, width: hi - lo }
    })
  }

  // Rol 751, 17 rows about y3514. The first pair of edges is at the next
  // post up the span. Retain it as a check beyond the two fitted posts.
  const [check, a, b] = sections('751', 8470, 6167, 3514)
  assert.ok(Math.abs(check.width - 99) < 14)
  assert.ok(Math.abs(a.width - 123) < 10 && Math.abs(b.width - 127) < 10)
  assert.ok(Math.abs((b.lo - a.hi) / (b.x - a.x) - 343 / 468) < 0.02)
  assert.ok(Math.abs(b.x - a.x - 468) < 15)
  // Léon x1469,1555,1640. Film and slight skew limit the precision of
  // broadside half-height widths to about a pixel.
  const row = sections('A73764X', 2560, 1899, 1030)
  for (const [i, x, width] of [
    [1, 1469.3, 11.35],
    [2, 1554.8, 11.64],
    [3, 1640.2, 11.92],
  ]) {
    assert.ok(Math.abs(row[i].x - x) < 1)
    assert.ok(Math.abs(row[i].width - width) < 1.1)
  }
})

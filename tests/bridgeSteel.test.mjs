import * as T from 'three'
import { lens } from './galleryRoof.mjs'
import { bridgeCasting, ironPitch, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { ribTop, ribDepth } from '../src/places/bridge/bridgeProfile.ts'
import { bridgePoint, railOffset } from '../src/archive/surveys/bridgeSurvey.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'

test('Rol 751 · the projecting channel foot is below a separate narrow crossing', () => {
  const camera = lens('751')
  const web = new T.Mesh(bridgeCasting(underBridge))
  const ray = new T.Raycaster()
  const channel = [],
    rod = []
  // Native Rol rows. The lip and the narrow rod are clearest at different
  // columns in each bay. Intersect the generated mesh above the rib gap.
  const probes = [
    [11.5, 18.775, 5560, 3538, 18.28, 5620, 3472],
    [12.5, 18.558, 6000, 3726, 18.18, 6044, 3586],
    [13.5, 18.288, 6520, 3959, 17.86, 6570, 3767],
  ]
  for (const [j, x1, u1, v1, x2, u2, v2] of probes) {
    const b = j * ironPitch
    function row(x, z, origin, thickness, u) {
      ray.set(new T.Vector3(x, ribTop(b) + origin, -b - z), new T.Vector3(0, 1, 0))
      const [hit] = ray.intersectObject(web)
      assert.ok(hit)
      ray.set(hit.point.clone().add(new T.Vector3(0, 0.14, 0)), new T.Vector3(0, -1, 0))
      const [opposite] = ray.intersectObject(web)
      assert.ok(opposite)
      assert.ok(Math.abs(opposite.point.y - hit.point.y - thickness) < 0.014)
      const p = bridgePoint((-hit.point.x * railOffset) / 19.78, -hit.point.z)
      const q = new T.Vector3(p.x, (hit.point.y + opposite.point.y) / 2, p.z).project(camera)
      assert.ok(Math.abs((1 + q.x) * 4235 - u) < 5)
      return (1 - q.y) * 3083.5
    }
    channel.push(row(x1, 0.15, 0, 0.037, u1) - v1)
    rod.push(row(x2, 0.072, 0.34, 0.09, u2) - v2)
  }
  const rms = (a) => Math.sqrt(a.reduce((sum, x) => sum + x * x, 0) / a.length)
  assert.ok(rms(channel) < 22)
  assert.ok(rms(rod) < 14)

  // A second pair of glints runs much higher along the bridge. Intersect
  // both flanges where the channel clears the intermediate upright.
  for (const j of [10, 11, 12, 13, 14])
    for (const sign of [-1, 1]) {
      const b = sign * (j * ironPitch + 0.84)
      ray.set(new T.Vector3(19.57, ribTop(b) + 0.05, b), new T.Vector3(0, 1, 0))
      const [lower, upper] = ray.intersectObject(web)
      assert.ok(lower && upper)
      assert.ok(Math.abs(upper.point.y - lower.point.y - 0.1) < 0.015)
    }
})

test('Each longitudinal channel end is seated inside the back of its shaft', () => {
  const web = new T.Mesh(bridgeCasting(underBridge))
  const p = web.geometry.attributes.position,
    index = web.geometry.index.array
  const ends = new Map()
  // Find the long channel faces across the gap, independent of winding.
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (p.getX(a) < 19.3 || p.getX(a) > 19.8 || p.getY(a) > -1.1) continue
    const z = p.getZ(a)
    if (Math.max(Math.abs(z - p.getZ(b)), Math.abs(z - p.getZ(c))) < ironPitch * 0.8) continue
    for (const k of [a, b, c]) {
      const key = p.getZ(k),
        end = ends.get(key) ?? new T.Box3()
      end.expandByPoint(new T.Vector3().fromBufferAttribute(p, k))
      ends.set(key, end)
    }
  }
  assert.equal(ends.size, 12)
  const ray = new T.Raycaster()
  for (const [z, { min }] of ends) {
    // Probe just below the channel to avoid hitting the return lip.
    ray.set(new T.Vector3(19.17, min.y - 0.05, z), new T.Vector3(1, 0, 0))
    const [shaft] = ray.intersectObject(web)
    assert.ok(shaft && min.x - shaft.point.x >= 0.02, 'Channel projects behind shaft at ' + z)
  }
})

test('The bright shoe flares towards the rib and returns below the shaft', () => {
  const web = new T.Mesh(bridgeCasting(underBridge))
  const ray = new T.Raycaster()
  for (let j = 8.5; j <= 14.5; j++)
    for (const sign of [-1, 1]) {
      const z = sign * j * ironPitch
      const top = ribTop(z)
      const face = (y, dz = 0) => {
        ray.set(new T.Vector3(20.32, top + y, z + dz), new T.Vector3(-1, 0, 0))
        const [hit] = ray.intersectObject(web)
        assert.ok(hit && hit.distance < 0.5)
        return hit.point.x
      }
      // Check the splayed central fin and the ledge above its shoulder.
      assert.ok(face(0.072) > face(0.18) + 0.045)
      assert.ok(face(0.265, 0.2) > face(0.19, 0.2) + 0.02)
      // From beneath the lip, an outward-facing return closes the gilt face.
      ray.set(new T.Vector3(20.01, top + 0.003, z), new T.Vector3(0, 1, 0))
      const [lip] = ray.intersectObject(web)
      assert.ok(lip && lip.distance < 0.06 && lip.face.normal.y < -0.65)
      // The foot must intersect even the downhill corner of the inclined rib.
      const b = z + sign * 0.282
      ray.set(new T.Vector3(19.944, ribTop(b) - 0.21, b), new T.Vector3(0, 1, 0))
      const [seat] = ray.intersectObject(web)
      assert.ok(seat && seat.point.y < ribTop(b) - 0.012)
    }
})

test('Rol and Léon · the rib carries three mirrored scrolls per post interval', () => {
  const web = new T.Mesh(bridgeCasting(underBridge))
  const { position } = web.geometry.attributes
  const tips = []
  // Separate the projecting eyes from both the plate and the lower gilt turn.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      b = -position.getZ(i)
    if (b < 39.5 || b > 51.5 || x < 19.99 || Math.abs(y - ribTop(b) + ribDepth(b) * 0.48) > 0.08)
      continue
    const p = bridgePoint((-x * railOffset) / 19.78, b)
    tips.push({ b, point: new T.Vector3(p.x, y, p.z) })
  }
  tips.sort((a, b) => a.b - b.b)
  const eyes = tips.filter(({ b }, i) => !i || b - tips[i - 1].b > 0.12)
  assert.equal(eyes.length, 10)
  assert.ok(Math.abs(eyes[9].b - eyes[0].b - 3 * ironPitch) < 0.03)
  // The two lenses disagree in absolute placement. Bound both the raw
  // registration and the distance between adjacent features.
  for (const [id, w, marks, absolute, spacing] of [
    ['751', 8470, [5216, 5330, 5456, 5589, 5725, 5872, 6020, 6180, 6354, 6531], 20, 4.5],
    ['A73764X', 2560, [1343, 1371, 1401, 1429, 1458, 1485, 1513, 1541, 1570, 1599], 4.5, 1.25],
  ]) {
    const camera = lens(id)
    const errors = eyes.map(({ point }, i) => ((point.clone().project(camera).x + 1) * w) / 2 - marks[i])
    const rms = (values) => Math.sqrt(values.reduce((sum, x) => sum + x * x, 0) / values.length)
    assert.ok(rms(errors) < absolute, id + ' boss registration')
    assert.ok(rms(errors.slice(1).map((e, i) => e - errors[i])) < spacing, id + ' boss spacing')
  }
  // Intersect the crest and both turns through the full assembly, on
  // opposite hands. The lower lip dips under the eye and rises beside it.
  const ray = new T.Raycaster(),
    pitch = ironPitch / 3
  for (const side of [-1, 1]) {
    function sample(u, v) {
      const b = side * pitch * (38.14 + u)
      ray.set(
        new T.Vector3(20.3, ribTop(b) - 0.48 * ribDepth(b) + v * pitch, b),
        new T.Vector3(-1, 0, 0),
      )
      const [hit] = ray.intersectObject(web)
      assert.ok(hit && hit.distance < 0.47)
      return hit.point.x
    }
    assert.ok(sample(0, 0) > sample(-0.08, 0.02) + 0.02)
    assert.ok(sample(-0.08, 0.02) > sample(0.08, 0.02) + 0.03)
    assert.ok(sample(0, -0.16) > sample(0.21, -0.16) + 0.05)
    assert.ok(sample(0.35, -0.13) > sample(0.35, -0.2) + 0.04)
    for (let j = 8.5; j <= 14.5; j++) {
      // In the oblique study the uphill corner poked through the lip.
      const z = side * (j * ironPitch - 0.27)
      ray.set(new T.Vector3(20.4, ribTop(z) - 0.114, z), new T.Vector3(-1, 0, 0))
      const [edge] = ray.intersectObject(web)
      assert.ok(edge && edge.face.normal.y < -0.85, 'Shoe protrudes at ' + z)
    }
  }
})

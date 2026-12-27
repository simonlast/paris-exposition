// Independent check of the shipped topology, after the same shear as the scene.
// Distances are nearest-surface samples. They cannot prove a continuous bound.
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bridgeCasting, underBridge, castingScale } from '../../../src/places/bridge/bridgeIron.ts'
import { bridgePoint } from '../../../src/archive/surveys/bridgeSurvey.ts'
import access from '../../../src/baked/ironAccess.json' with { type: 'json' }
import { lens } from '../../../tests/galleryRoof.mjs'

const u = bridgePoint(castingScale, 0),
  b = bridgePoint(0, 1)
const basis = new T.Matrix3().set(u.x, 0, b.x, 0, 1, 0, u.z, 0, b.z)
const normalMatrix = basis.clone().invert().transpose()
const mask = Buffer.from(access.selection.mask, 'base64')
const keep = Array.from({ length: access.selection.vertices }, (_, i) => i).filter(
  (i) => mask[i >> 3] & (1 << (i & 7)),
)
function build(g, originalIds) {
  const { position, normal, color } = g.attributes
  const world = new T.BufferAttribute(Float64Array.from(position.array), 3).applyMatrix3(basis)
  const mesh = new T.BufferGeometry().setAttribute('position', world).setIndex(g.index)
  const ids = g.index.array
  const keys = []
  for (let i = 0; i < ids.length; i += 3) {
    const tri = [ids[i], ids[i + 1], ids[i + 2]]
    for (const j of tri) assert.ok(j < position.count)
    keys.push((originalIds ? tri.map((j) => originalIds[j]) : tri).join('/'))
  }
  return { tree: new MeshBVH(mesh, { indirect: true }), world, normal, color, ids, keys }
}
const raw = build(bridgeCasting(underBridge, null))
const compiled = build(bridgeCasting(underBridge), keep)
const a = new T.Vector3(),
  c = new T.Vector3()
const report = {}
function stats(key, values, limit) {
  values.sort((a, b) => a - b)
  const n = values.length,
    max = values.at(-1)
  report[key] = {
    n,
    p95: values[Math.ceil(0.95 * n) - 1],
    max,
    over5: values.filter((x) => x > 5).length,
  }
  assert.ok(max <= limit, key + ' maximum ' + max)
}
const angles = []
assert.equal(keep.length, compiled.world.count)
for (const [i, j] of keep.entries()) {
  for (const key of ['world', 'color'])
    assert.ok(a.fromBufferAttribute(raw[key], j).equals(c.fromBufferAttribute(compiled[key], i)), key)
  a.fromBufferAttribute(raw.normal, j).applyMatrix3(normalMatrix)
  c.fromBufferAttribute(compiled.normal, i).applyMatrix3(normalMatrix)
  angles.push((a.angleTo(c) * 180) / Math.PI)
}
// A world-space dot product of .936, allowing for normal quantization.
stats('retained normals (deg)', angles, (Math.acos(0.9359) * 180) / Math.PI)

function compare(from, to, name) {
  const target = new Set(to.keys)
  const v = [],
    centers = [],
    edges = []
  const hit = { point: new T.Vector3() },
    ray = new T.Ray(),
    q = new T.Vector3()
  const mm = (p) => 1000 * to.tree.closestPointToPoint(p, hit).distance
  const t = new T.Triangle(),
    corners = [t.a, t.b, t.c],
    p = new T.Vector3()
  // The western object is a half turn from the positive-X casting. Only
  // this web participates. Other objects can hide more of these points.
  const cameras = [
    ['751', 8470, 6167],
    ['A73764X', 2560, 1899],
  ].map(([id, w, h]) => {
    const camera = lens(id)
    camera.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI))
    camera.updateMatrixWorld()
    return { camera, id, w, h, px: [] }
  })
  for (let i = 0; i < from.world.count; i++) v.push(mm(p.fromBufferAttribute(from.world, i)))
  for (const [i, key] of from.keys.entries()) {
    if (target.has(key)) {
      centers.push(0)
      continue
    } // identical indexed face
    for (let j = 0; j < 3; j++) corners[j].fromBufferAttribute(from.world, from.ids[3 * i + j])
    centers.push(mm(t.getMidpoint(p)))
    for (const { camera, w, h, px } of cameras) {
      q.copy(p).project(camera)
      if (Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) > 1) continue
      ray.set(camera.position, a.subVectors(p, camera.position).normalize())
      const first = from.tree.raycastFirst(ray, T.FrontSide)
      if (!first || Math.abs(first.distance - p.distanceTo(camera.position)) > 0.0001) continue
      c.copy(hit.point).project(camera)
      px.push(Math.hypot(((q.x - c.x) * w) / 2, ((q.y - c.y) * h) / 2))
    }
    for (let j = 0; j < 3; j++) edges.push(mm(p.lerpVectors(corners[j], corners[(j + 1) % 3], 0.5)))
  }
  stats(name + ' vertices (mm)', v, 9.00001)
  stats(name + ' centroids (mm)', centers, 9.00001)
  stats(name + ' changed edge midpoints (mm)', edges, 9.00001)
  for (const { id, px } of cameras)
    console.log(
      name,
      id,
      'visible changed centers',
      px.length,
      'max px',
      Math.max(...px),
      'over 1 px',
      px.filter((x) => x > 1).length,
    )
}
compare(raw, compiled, 'raw to compiled')
compare(compiled, raw, 'compiled to raw')
console.table(report)

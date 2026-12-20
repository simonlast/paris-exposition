// Run node tools/keyAccess.mjs to rebuild visibility at the western key.
// --check verifies both the geometry dependency and bytes without ray tracing.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bridgeIron } from '../src/bridgeIron.ts'
import { keyCasting } from '../src/keyCasting.ts'

const shape = keyCasting()
const scene = new T.Scene()
bridgeIron(scene)
scene.updateMatrixWorld(true)
const range = 0.68
shape.computeBoundingBox()
const bounds = shape.boundingBox.clone().expandByScalar(range + 0.01)

// Bake against the same west iron as the renderer, excluding reflection
// proxies. Keep triangles crossing the box even if no corner is inside.
const triangles = []
function collect(g, matrix) {
  const ps = g.attributes.position,
    ids = g.index.array
  const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const box = new T.Box3()
  for (let i = 0; i < ids.length; i += 3) {
    box.makeEmpty()
    for (let k = 0; k < 3; k++)
      box.expandByPoint(points[k].fromBufferAttribute(ps, ids[i + k]).applyMatrix4(matrix))
    if (bounds.intersectsBox(box)) for (const p of points) triangles.push(p.x, p.y, p.z)
  }
}
collect(shape, new T.Matrix4())
for (const mesh of scene.children) {
  if (mesh.castShadow && mesh.matrixWorld.elements[0] < 0) collect(mesh.geometry, mesh.matrixWorld)
}

const clipped = new T.BufferGeometry()
clipped.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
const { position, normal } = shape.attributes
const fingerprint = createHash('sha256')
  .update(readFileSync(new URL(import.meta.url)))
  .update(clipped.attributes.position.array)
  .update(position.array)
  .update(normal.array)
  .digest('hex')

function bake() {
  const bvh = new MeshBVH(clipped)
  const taps = Array.from({ length: 128 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 128,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996323
    return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  })
  const exposure = Buffer.alloc(position.count)
  const n = new T.Vector3(),
    ray = new T.Ray()
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i).normalize()
    ray.origin.fromBufferAttribute(position, i).addScaledVector(n, 0.001)
    let open = 0,
      total = 0
    for (const dir of taps) {
      const weight = n.dot(dir)
      if (weight <= 0) continue
      ray.direction.copy(dir)
      const h = bvh.raycastFirst(ray, T.DoubleSide, 0.0005, range)
      total += weight
      open += weight * (h ? T.MathUtils.smoothstep(h.distance, 0.006, range) : 1)
    }
    exposure[i] = Math.round(255 * (0.12 + (0.88 * open) / total))
  }
  return exposure
}
const output = new URL('../src/keyAccess.json', import.meta.url)
const check = process.argv[2] === '--check'
assert.equal(process.argv.length, check ? 3 : 2)
const saved = check ? readFileSync(output, 'utf8') : null
const bytes = check ? Buffer.from(JSON.parse(saved).exposure, 'base64') : bake()
assert.equal(bytes.length, position.count)
const digest = createHash('sha256').update(bytes).digest('hex')
const payload =
  JSON.stringify({ fingerprint, digest, exposure: bytes.toString('base64') }, null, 2) + '\n'
if (check) assert.ok(saved === payload, 'Stale key visibility, run node tools/keyAccess.mjs')
else writeFileSync(output, payload)
console.log(
  'West key',
  check ? 'verified' : 'written',
  bytes.length,
  'vertices',
  triangles.length / 9,
  'local blockers',
)

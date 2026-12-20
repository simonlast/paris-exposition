import * as T from 'three'
import { portal } from './stone.ts'
const mesh = portal(new T.Scene(), new T.MeshStandardMaterial())
const {
  attributes: { position, normal },
  index,
} = mesh.geometry
const point = (attribute, i) => new T.Vector3().fromBufferAttribute(attribute, i)
let invalid = 0,
  reversed = 0,
  degenerate = 0
for (let i = 0; i < position.count; i++) {
  if (!(Math.abs(point(normal, i).length() - 1) < 0.0001)) invalid++
}
for (let i = 0; i < index.count; i += 3) {
  const ids = [0, 1, 2].map((j) => index.getX(i + j))
  const [a, b, c] = ids.map((id) => point(position, id))
  const face = b.sub(a).cross(c.sub(a))
  if (!(face.length() > 1e-9)) degenerate++
  if (ids.some((id) => face.dot(point(normal, id)) < 0)) reversed++
}
console.log({ vertices: position.count, triangles: index.count / 3, invalid, reversed, degenerate })
if (invalid + reversed + degenerate) process.exitCode = 1

// Mesh-local coordinates in metres. Use both sides so a flipped face is a failure.
// A hit on a distant backing block must not mask an opening in the front stone.
const local = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
const ray = new T.Raycaster()
const results = new Map()
function probe(label, origin, direction, maxDistance) {
  if (!results.has(label)) results.set(label, { rays: 0, failed: 0 })
  const status = results.get(label)
  status.rays++
  ray.set(new T.Vector3(...origin), new T.Vector3(...direction))
  const hit = ray.intersectObject(local, false)[0]
  if (!hit || hit.distance > maxDistance || hit.face.normal.dot(ray.ray.direction) >= 0) {
    if (!status.failed++) status.first = origin + ' → ' + (hit?.distance.toFixed(4) ?? 'open')
    process.exitCode = 1
  }
}
for (const side of [-1, 1]) {
  for (const x of [0.084, 0.6, 1.6, 2.9, 3.32, 3.34, 4.3, 5.22]) {
    for (const y of [-0.442, -0.438, -0.433, -0.429, -0.427, -0.425, -0.419]) {
      probe('drip', [x * side, y, 1], [0, 0, -1], 1.01)
    }
    if (x < 3.32)
      for (const y of [0.266, 0.27, 0.273, 0.278]) {
        probe('rail footing', [x * side, y, 1], [0, 0, -1], 1)
      }
  }
  for (const y of [-5.94, -5.81, -5.1, -4.82, -4.817, -4.815, -4.8, -4.65, -3.8]) {
    for (const run of [0.08, 0.5, 1.36, 1.48, 1.492, 1.498, 1.504, 1.51, 1.516, 1.54, 2.4, 8, 15.95]) {
      probe('inner wall', [0, y, -run], [side, 0, 0], 2.9)
    }
  }
}
for (let i = 0; i <= 214; i++) {
  probe('support', [0, -5.949 + i * 0.01, -2.13], [-1, 0, 0], 2.65)
}
console.table(Object.fromEntries(results))

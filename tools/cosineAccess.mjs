import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// Visibility of a cosine-weighted hemisphere in local metres. The
// constant floor represents indirect bounce in the deepest folds.
function cosineAccess(receivers, clipped, range) {
  const { position, normal } = receivers.attributes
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

// Include both sides of the light transport, the baker and the recipe.
// The fast check hashes the input triangles and verifies the stored bytes.
export function localVisibility(recipe, name, range, surface, blockers = surface) {
  const hash = createHash('sha256')
    .update(readFileSync(new URL(import.meta.url)))
    .update(readFileSync(new URL(recipe)))
    .update(JSON.stringify(range))
  for (const g of [surface, blockers]) {
    if (g.index) hash.update(g.index.array)
    hash.update(g.attributes.position.array)
  }
  const fingerprint = hash.update(surface.attributes.normal.array).digest('hex')
  const file = new URL('../src/' + name + '.json', import.meta.url)
  const check = process.argv.includes('--check')
  const saved = check ? readFileSync(file, 'utf8') : null
  // BVH construction can reorder the index. Leave the model intact.
  const bytes = check
    ? Buffer.from(JSON.parse(saved).exposure, 'base64')
    : cosineAccess(surface, blockers.clone(), range)
  assert.equal(bytes.length, surface.attributes.position.count)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const payload =
    JSON.stringify({ fingerprint, digest, exposure: bytes.toString('base64') }, null, 2) + '\n'
  if (check)
    assert.ok(payload === saved, 'Stale visibility. Rebuild ' + name + ' with node ' + process.argv[1])
  else writeFileSync(file, payload)
  console.log(name, check ? 'verified' : 'written', bytes.length, 'vertices')
}

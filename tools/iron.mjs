// Offline local visibility for the rail and ironwork, in casting metres.
// Run node tools/iron.mjs to rebuild, --check for a cheap consistency test.
import { compileWeb } from './casting.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'
import { deck } from '../src/world/model.ts'
import { bridgePoint } from '../src/archive/surveys/bridgeSurvey.ts'
import { bridgeCasting, castingLayers, castingScale, underBridge } from '../src/places/bridge/bridgeIron.ts'

// Local samples stop after 65 cm. The deck still cuts out most of
// the hemisphere below the road. Integrate the angular widths of the
// two long openings in the bridge cross section. Approximate the ends
// as infinite and retain a fraction for indirect bounce from the river.
function skylight(x, y, z) {
  const across = x * castingScale
  const gap = Math.max(0, deck(0, bridgePoint(across, z).z) - 0.87 - y)
  if (across >= 20 || !gap) return 1
  const angle = Math.atan2(gap, 20 - across) + Math.atan2(gap, 20 + across)
  const inside = T.MathUtils.smoothstep(20 - across, 0, 0.65) * T.MathUtils.smoothstep(gap, 0, 0.2)
  return 1 - 0.765 * (1 - angle / Math.PI) * inside
}

function bake(shapes) {
  // The reflected proxy sees the same full-resolution occluders as the eye.
  const bvh = new MeshBVH(mergeGeometries([shapes.rail, shapes.web]))
  const ray = new T.Ray()
  const taps = Array.from({ length: 48 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 48,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996323
    return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  })
  function sample(p, n) {
    ray.origin.copy(p).addScaledVector(n, 0.004)
    let flux = 0,
      total = 0
    for (const dir of taps) {
      const cosine = n.dot(dir)
      if (cosine <= 0) continue
      ray.direction.copy(dir)
      const hit = bvh.raycastFirst(ray, T.DoubleSide, 0.0015, 0.65)
      total += cosine
      flux += cosine * (hit ? T.MathUtils.smoothstep(hit.distance, 0.02, 0.65) : 1)
    }
    return (0.18 + 0.82 * (total > 0 ? flux / total : 1)) * skylight(p.x, p.y, p.z)
  }
  function project(shape) {
    const { position, normal } = shape.attributes,
      index = shape.index.array
    const point = (i) => new T.Vector3().fromBufferAttribute(position, i)
    const axis = (i) => new T.Vector3().fromBufferAttribute(normal, i).normalize()
    // A projecting lip may occlude every corner of a broad, open panel.
    // Sample flat triangles >=50 cm² at barycentric (2/3,1/6,1/6) and
    // permutations. Assign each sample to its nearest vertex by area.
    const area = new Float64Array(position.count),
      sum = new Float64Array(position.count)
    for (let j = 0; j < index.length; j += 3) {
      const ids = index.subarray(j, j + 3)
      const tri = new T.Triangle(...Array.from(ids, point))
      const weight = tri.getArea()
      if (weight < 0.005) continue
      const n = axis(ids[0])
      if (ids.some((i) => n.dot(axis(i)) < Math.cos(Math.PI / 180))) continue
      const center = tri.getMidpoint(new T.Vector3())
      for (const i of ids) {
        // If an overlapping trim conceals this site, sample closer
        // to its corner. The 2 cm cutoff matches the fully blocked zone.
        const vertex = point(i)
        const site = vertex.clone().lerp(center, 0.5)
        ray.direction.copy(n)
        for (let step = 0; step < 2; step++) {
          ray.origin.copy(site).addScaledVector(n, 0.004)
          if (!bvh.raycastFirst(ray, T.DoubleSide, 0.0015, 0.02)) break
          site.lerp(vertex, 0.5)
        }
        area[i] += weight
        sum[i] += weight * sample(site, n)
      }
    }
    const values = Buffer.alloc(position.count)
    for (let i = 0; i < position.count; i++) {
      const a = area[i] ? sum[i] / area[i] : sample(point(i), axis(i))
      values[i] = Math.round(255 * a)
    }
    return values.toString('base64')
  }
  return Object.fromEntries(Object.entries(shapes).map(([k, g]) => [k, project(g)]))
}

const output = new URL('../src/baked/ironAccess.json', import.meta.url)
const check = process.argv[2] === '--check'
assert.equal(process.argv.length, check ? 3 : 2, 'Expected only optional --check')
const selection = compileWeb(bridgeCasting(underBridge, null), castingScale)
const shapes = Object.fromEntries(
  castingLayers.map(([k, layer]) => [k, bridgeCasting(layer, selection)]),
)
const data = check ? JSON.parse(readFileSync(output, 'utf8')) : { ...bake(shapes), selection }
if (check) assert.deepEqual(data.selection, selection, 'Stale web. Run npm run iron.')
const source = createHash('sha256').update(readFileSync(new URL(import.meta.url)))
// Include the actual survey profile and transformation used for the
// occluding deck, even when the iron casting itself has not changed.
source.update(
  JSON.stringify([
    castingScale,
    bridgePoint(1, 1),
    Array.from({ length: 141 }, (_, z) => deck(0, z - 70)),
  ]),
)
const asset = createHash('sha256')
for (const [k, g] of Object.entries(shapes)) {
  const { position, normal } = g.attributes
  const field = Buffer.from(data[k], 'base64')
  assert.equal(field.length, position.count, k + ' access count')
  assert.equal(field.toString('base64'), data[k], k + ' invalid encoding')
  source.update(k).update(position.array).update(normal.array).update(g.index.array)
  asset.update(field)
}
const contents =
  JSON.stringify({ ...data, source: source.digest('hex'), asset: asset.digest('hex') }, null, 2) + '\n'
if (check)
  assert.ok(contents === readFileSync(output, 'utf8'), 'Stale iron bake. Run node tools/iron.mjs.')
else writeFileSync(output, contents)
console.log('Ironwork access', check ? 'verified' : 'written')

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { clippedCrown } from '../src/clippedCrown.ts'
import { visibilityAsset } from './visibilityAsset.mjs'

// Isotropic leaf scattering. The canopy turns around its vertical axis
// at planting time. Integrate sky and ground separately, independent of
// rotation. The direct beam is handled by the real-time shadow map.
function crownAccess(g, atlas) {
  const { data, width, height } = PNG.sync.read(atlas)
  const bvh = new MeshBVH(g, { indirect: true })
  const p = g.attributes.position
  const bytes = Buffer.alloc(p.count)
  const samples = 96
  const ray = new T.Ray()
  const directions = Array.from({ length: samples }, (_, i) => {
    const y = (i + 0.5) / samples,
      r = Math.sqrt(1 - y * y),
      phi = i * 2.39996323
    return new T.Vector3(r * Math.sin(phi), y, r * Math.cos(phi))
  })
  function access(sign) {
    let sum = 0
    for (const d of directions) {
      ray.direction.set(d.x, d.y * sign, d.z)
      let trans = 1
      for (const {
        uv: { x, y },
      } of bvh.raycast(ray, T.DoubleSide, 0.001, 2)) {
        // Lower right atlas quadrant is solid wood. Trace through
        // real holes in every other cell, flipping PNG rows to UVs.
        if (x > 0.5 && y < 0.5) {
          trans = 0
          break
        }
        const pixel = Math.floor(x * width) + (height - 1 - Math.floor(y * height)) * width
        if (data[4 * pixel + 3] >= 255 * 0.34) trans *= 0.19
        if (trans < 0.002) break
      }
      sum += trans
    }
    return sum / samples
  }
  for (let i = 0; i < p.count; i++) {
    ray.origin.fromBufferAttribute(p, i)
    // Approximate pale gravel at one third the open sky irradiance.
    const light = access(1) + access(-1) / 3
    bytes[i] = Math.round(255 * Math.min(1, light))
  }
  return bytes
}

const g = clippedCrown()
const atlas = readFileSync(new URL('../public/bridge/foliage.png', import.meta.url))
const fingerprint = createHash('sha256')
  .update(readFileSync(new URL(import.meta.url)))
  .update(atlas)
  .update(g.index.array)
  .update(g.attributes.position.array)
  .update(g.attributes.uv.array)
  .digest('hex')
visibilityAsset('crownSky', fingerprint, g.attributes.position.count, () => crownAccess(g, atlas))

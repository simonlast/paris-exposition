import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { treeTemplate } from '../src/treeTemplate.ts'
import { clippedCrown } from '../src/clippedCrown.ts'
import { visibilityAsset } from './visibilityAsset.mjs'

// Isotropic leaf scattering. The canopy turns around its vertical axis
// at planting time. Integrate sky and ground separately, independent of
// rotation. The direct beam is handled by the real-time shadow map.
function crownAccess(g, samples, range, transmission) {
  const { data, width, height } = PNG.sync.read(atlas)
  const bvh = new MeshBVH(g, { indirect: true })
  const p = g.attributes.position
  const bytes = Buffer.alloc(p.count)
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
      } of bvh.raycast(ray, T.DoubleSide, range * 0.0005, range)) {
        // Lower right atlas quadrant is solid wood. Trace through
        // real holes in every other cell, flipping PNG rows to UVs.
        if (x > 0.5 && y < 0.5) {
          trans = 0
          break
        }
        const pixel = Math.floor(x * width) + (height - 1 - Math.floor(y * height)) * width
        if (data[4 * pixel + 3] >= 255 * 0.34) trans *= transmission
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

const atlas = readFileSync(new URL('../public/bridge/foliage.png', import.meta.url))
function bake(name, shapes, samples, range, transmission) {
  const hash = createHash('sha256')
    .update(readFileSync(new URL(import.meta.url)))
    .update(atlas)
  for (const g of shapes)
    hash.update(g.index.array).update(g.attributes.position.array).update(g.attributes.uv.array)
  visibilityAsset(
    name,
    hash.digest('hex'),
    shapes.reduce((n, g) => n + g.attributes.position.count, 0),
    () => Buffer.concat(shapes.map((g) => crownAccess(g, samples, range, transmission))),
  )
}

bake('crownSky', [clippedCrown()], 96, 2, 0.19)
// Bake both crown layers as a single shadow caster. Each template is
// planted at different rotations. Only the direct beam needs live shadows.
const trees = [0, 1, 2].map((form) =>
  mergeGeometries(
    [false, true].map((fine) => {
      const g = treeTemplate(form, [], fine)
      for (const name of Object.keys(g.attributes))
        if (!['position', 'uv'].includes(name)) g.deleteAttribute(name)
      return g
    }),
  ),
)
bake('treeSky', trees, 64, 15, 0.32)

// Cosine-weighted near-field visibility on the front of a planar support.
// Only the structure in front of the support casts. Keep the sign itself
// wholly geometric. No camera, photographic data, colour or sun are inputs.
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createHash } from 'node:crypto'
import { crc32, deflateSync, inflateSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export function planarSky({ file, width, height, samples, reach, support, occluders, patches = [] }) {
  const size = support.getSize(new T.Vector3())
  const sha = createHash('sha256')
    .update(JSON.stringify({ width, height, samples, reach, support }))
    .update(occluders.attributes.position.array)
  for (const patch of patches) {
    sha.update(JSON.stringify(patch.bounds)).update(patch.occluders.attributes.position.array)
  }
  const signature = sha.digest()
  function bake() {
    const primary = new MeshBVH(occluders)
    // Orthogonal islands in unused atlas space have their own blockers.
    // Avoid projecting a long side wall over an unrelated floor sample.
    const layers = patches.map(({ bounds, occluders }) => ({ bounds, bvh: new MeshBVH(occluders) }))
    const rays = Array.from({ length: samples }, (_, i) => {
      const r = Math.sqrt((i + 0.5) / samples),
        theta = i * 2.39996323
      return new T.Vector3(r * Math.sin(theta), r * Math.cos(theta), Math.sqrt(1 - r * r))
    })
    const pixels = Buffer.alloc((width + 1) * height)
    const ray = new T.Ray()
    for (let y = 0; y < height; y++) {
      ray.origin.y = support.max.y - (size.y * (y + 0.5)) / height
      ray.origin.z = support.max.z + 0.00015
      for (let x = 0; x < width; x++) {
        ray.origin.x = support.min.x + (size.x * (x + 0.5)) / width
        let bvh = primary
        for (const layer of layers) if (layer.bounds.containsPoint(ray.origin)) bvh = layer.bvh
        let sum = 0
        for (const dir of rays) {
          ray.direction.copy(dir)
          const hit = bvh.raycastFirst(ray, T.DoubleSide, 0, reach)
          sum += hit ? T.MathUtils.smoothstep(hit.distance, 0.05, reach) : 1
        }
        pixels[y * (width + 1) + 1 + x] = Math.round((sum * 255) / samples)
      }
    }
    return pixels
  }

  // Single-channel, linear PNG. Keep the geometry signature in an ancillary
  // chunk so CI can reject stale fields without tracing the same rays.
  function chunk(type, bytes) {
    const out = Buffer.alloc(bytes.length + 12)
    out.writeUInt32BE(bytes.length)
    out.write(type, 4)
    bytes.copy(out, 8)
    out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  const header = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', head),
    chunk('viSI', signature),
  ])
  if (process.argv.includes('--check')) {
    const png = readFileSync(file)
    assert.ok(png.subarray(0, header.length).equals(header), 'Stale visibility. Rebuild ' + file + '.')
    const n = png.readUInt32BE(header.length)
    const start = header.length + 8
    assert.equal(inflateSync(png.subarray(start, start + n)).length, height * (width + 1))
  } else {
    const pixels = bake()
    assert.ok(pixels.some((x) => x > 240) && pixels.some((x) => x > 70 && x < 140))
    writeFileSync(
      file,
      Buffer.concat([
        header,
        chunk('IDAT', deflateSync(pixels, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
      ]),
    )
  }
}

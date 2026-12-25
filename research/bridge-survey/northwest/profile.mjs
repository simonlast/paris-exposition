// Offline only. Native silhouette of the installed levels and the one-way
// IGN point-to-triangle check. No rigid adjustment in this test.
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { readFileSync } from 'node:fs'
import { decodeGilding, gildedGroup } from '../../../src/kit/gilding.ts'
import { pylons, rad } from '../../../src/world/model.ts'
import { lens } from '../../../tools/lens.mjs'
const bin = readFileSync(new URL('../../../src/kit/gilding.bin', import.meta.url))
const groups = decodeGilding(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength))
const seat = pylons.find((q) => q.x < 0 && q.z < 0)
const scene = new T.Scene()
gildedGroup(scene, seat.x, seat.h, seat.z, groups)
scene.updateMatrixWorld()

const camera = lens('751')
const c = Math.cos(4.62 * rad),
  s = Math.sin(4.62 * rad)
const scan = readFileSync(new URL('nw.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => {
    const [east, north, height] = row.split(',').map(Number)
    const e = east - 649639.58,
      n = north - 6862845.079
    return new T.Vector3(c * e - s * n, height - 35.02, -s * e - c * n)
  })
for (const placement of scene.children) {
  const g = placement.geometry
  const p = g.attributes.position
  const v = Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(placement.matrixWorld),
  )
  const world = new T.BufferGeometry().setFromPoints(v)
  world.setIndex(g.index.clone())
  const tree = new MeshBVH(world)
  const d = scan.map((pt) => tree.closestPointToPoint(pt).distance).sort((a, b) => a - b)
  console.error(
    'surface metres, median & RMS',
    (d[91] + d[92]) / 2,
    Math.sqrt(d.reduce((r, x) => r + x * x, 0) / d.length),
  )
  const screen = v.map((p) => {
    p.project(camera)
    return [(4235 * (1 + p.x) - 1410) * 2, (3083.5 * (1 - p.y) - 1540) * 2]
  })
  const mask = Buffer.alloc(810 * 790)
  const f = g.index.array
  for (let j = 0; j < f.length; j += 3) {
    const [x, y] = screen[f[j]],
      [u, v] = screen[f[j + 1]],
      [r, t] = screen[f[j + 2]]
    const a = u - x,
      b = v - y,
      c = r - x,
      d = t - y,
      det = a * d - b * c
    if (det >= -1e-7) continue
    const right = Math.min(810, Math.ceil(Math.max(x, u, r)))
    const bottom = Math.min(790, Math.ceil(Math.max(y, v, t)))
    for (let q = Math.max(0, Math.floor(Math.min(y, v, t))); q < bottom; q++) {
      for (let p = Math.max(0, Math.floor(Math.min(x, u, r))); p < right; p++) {
        const dx = p + 0.5 - x,
          dy = q + 0.5 - y
        const j = (dx * d - dy * c) / det,
          k = (dy * a - dx * b) / det
        if (j >= 0 && k >= 0 && j + k <= 1) mask[p + 810 * q] = 1
      }
    }
  }
  process.stdout.write(mask)
}

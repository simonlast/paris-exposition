// One-way distances from the aerial survey to each delivered surface.
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { decodeGilding } from '../../../src/kit/gilding.ts'

const bytes = readFileSync(new URL('../../../src/kit/gilding.bin', import.meta.url))
const { northeast, southeast } = decodeGilding(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
)
for (const [id, pair, scale] of [
  ['ne', northeast, 5.25],
  ['se', southeast, 5.5],
]) {
  const rows = readFileSync(new URL(id + '-high.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number))
    .filter((row) => row[2] > 54.85)
  for (const [name, g] of Object.entries(pair)) {
    const tree = new MeshBVH(g.clone())
    const ds = rows
      .map((row) => {
        const p = new Vector3().fromArray(row, 4).divideScalar(scale)
        return tree.closestPointToPoint(p).distance * scale
      })
      .sort((a, b) => a - b)
    const scores = [0.5, 0.9, 0.95, 1].map((t) => ds[Math.round(t * (ds.length - 1))].toFixed(3))
    console.log(id, name, ds.length, 'p50, p90, p95, max (m)', ...scores)
  }
}

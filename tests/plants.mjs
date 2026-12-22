import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { grove } from '../src/foliage.ts'
import { readTrees, shootFrame } from '../src/treeMesh.ts'

const raw = gunzipSync(readFileSync(new URL('../src/trees.bin', import.meta.url)))
export const grown = readTrees(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
export const everything = new T.Frustum()
for (const plane of everything.planes) plane.constant = 1e4

// Plant a grove without a browser.
export function plot(trees) {
  const t = () => new T.Texture()
  const plants = Object.fromEntries(
    ['trees', 'treeSlopes', 'garden', 'gardenSlopes', 'bark', 'barkSlopes', 'turf'].map((n) => [n, t()]),
  )
  const scene = new T.Scene()
  const advance = grove(scene, { atlas: t(), bark: t(), slopes: t(), plants, trees: grown }, trees)
  return { scene, advance }
}

// World triangles of every drawn instance.
export function* drawn(scene, filter = () => true) {
  const matrix = new T.Matrix4()
  for (const mesh of scene.children) {
    if (!mesh.count || !mesh.visible || !filter(mesh)) continue
    const { index, attributes } = mesh.geometry
    // Sprays repeat for every shoot of each tree.
    const each = mesh.instanceMatrix.meshPerAttribute
    const form = grown[Number(/^Trees (\d)/.exec(mesh.name)?.[1] ?? 0)]
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(Math.floor(i / each), matrix)
      if (each > 1) matrix.multiply(shootFrame(form.shoots[i % each], i % each))
      const points = Array.from({ length: attributes.position.count }, (_, k) =>
        new T.Vector3().fromBufferAttribute(attributes.position, k).applyMatrix4(matrix),
      )
      for (let k = 0; k < index.count; k += 3)
        yield {
          mesh,
          tri: new T.Triangle(
            points[index.getX(k)],
            points[index.getX(k + 1)],
            points[index.getX(k + 2)],
          ),
        }
    }
  }
}

import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { grove } from '../src/plants/foliage.ts'
import { atOnce } from '../src/marquetry/turns.ts'
import { readTrees } from '../src/plants/treeMesh.ts'
import { crownGeometry, leafShape, speciesOf } from '../src/plants/treeCrown.ts'

const raw = gunzipSync(readFileSync(new URL('../src/plants/trees.bin', import.meta.url)))
export const grown = readTrees(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
export const everything = new T.Frustum()
for (const plane of everything.planes) plane.constant = 1e4

// Plant a grove without a browser.
export function plot(trees, renderer) {
  const t = () => new T.Texture()
  const plants = Object.fromEntries(
    ['trees', 'treeSlopes', 'garden', 'gardenSlopes', 'bark', 'barkSlopes', 'turf'].map((n) => [n, t()]),
  )
  const scene = new T.Scene()
  const advance = atOnce(
    grove(scene, { atlas: t(), bark: t(), slopes: t(), plants, trees: grown, renderer }, trees),
  )
  return { scene, advance }
}

// Every leaf of a form as two triangles. The scene reads them from a texture.
const crowns = []
const crown = (form) =>
  (crowns[form] ??= crownGeometry(grown[form], grown[form].count, leafShape('chip', speciesOf(form))))
export const leafy = (mesh) => /^Trees \d+ · (fine|star|fan|hand|chip|pair|plate)$/.test(mesh.name)

// World triangles of every drawn instance. A crown yields all its leaves.
export function* drawn(scene, filter = () => true) {
  const matrix = new T.Matrix4()
  for (const mesh of scene.children) {
    if (!mesh.count || !mesh.visible || !filter(mesh)) continue
    const { index, attributes } = leafy(mesh) ? crown(Number(mesh.name[6])) : mesh.geometry
    const each = mesh.instanceMatrix.meshPerAttribute
    for (let i = 0; i < mesh.count / each; i++) {
      mesh.getMatrixAt(i, matrix)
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

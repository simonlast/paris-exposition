// Local irradiance relative to the unobstructed horizontal sky.
// Run at project root. CIE overcast from pomone-gate, truncated after the first bounce.
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { pomoneGarden } from '../src/places/pomone/pomoneGarden.ts'
import { pomoneSteps as p } from '../src/world/model.ts'
import { flush } from '../src/kit/kit.ts'
const scene = new T.Scene()
pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
flush(scene, null)
scene.updateMatrixWorld()
const g = new T.BufferGeometry(),
  pos = [],
  albedo = [],
  matrix = new T.Matrix4(),
  colour = new T.Color(),
  pt = new T.Vector3()
for (const mesh of scene.children) {
  if (!mesh.isInstancedMesh || mesh.geometry.hasAttribute('bend')) continue
  const a = mesh.geometry.attributes.position,
    idx = mesh.geometry.index
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    colour.setScalar(0.27 / 0.73)
    if (mesh.instanceColor) mesh.getColorAt(i, colour)
    const rho = Math.min(0.72, 0.73 * (0.213 * colour.r + 0.715 * colour.g + 0.072 * colour.b))
    for (let k = 0; k < (idx?.count ?? a.count); k++) {
      pt.fromBufferAttribute(a, idx ? idx.getX(k) : k)
        .applyMatrix4(matrix)
        .applyMatrix4(mesh.matrixWorld)
      pos.push(pt.x, pt.y, pt.z)
      albedo.push(rho)
    }
  }
}
g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
const bvh = new MeshBVH(g)
const n = 4096,
  ray = new T.Ray()
const V = 1 / 6 + 4 / (9 * Math.PI),
  H = 7 / 9,
  r = p.terrace / p.count
// Sky radiance is (1+2h)/3 with h the sine of elevation.
// Upper hemisphere fully open gives H. Distant ground rho=.27.
// Approximate diffuse bounce under unobstructed sky at the hit's cosine.
const flight = scene.children.find((m) => m.geometry?.hasAttribute('skyDiffuse'))
for (let i = 0; i < flight.count; i++) {
  flight.getMatrixAt(i, matrix)
  const top = matrix.elements[13] * 2

  const values = []
  for (let q = 0; q < 3; q++)
    for (let j = 0; j < 7; j++) {
      const h = top - ((q + 0.5) / 3) * (i < p.count ? r : top)
      let sky = 0,
        bounce = 0
      ray.origin.set(-0.5, 0, (j - 3) / 7).applyMatrix4(matrix)
      ray.origin.x -= 0.0001
      ray.origin.y = h
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n,
          a = 2.39996322973 * k
        const d = ray.direction.set(
          -Math.sqrt(1 - u),
          Math.cos(a) * Math.sqrt(u),
          Math.sin(a) * Math.sqrt(u),
        )
        const hit = bvh.raycastFirst(ray, T.DoubleSide, 0.00001)
        if (!hit) {
          if (d.y > 0) sky += (1 + 2 * d.y) / 3
          else bounce += 0.27 * H
        } else {
          const y = hit.face.normal.y * (hit.face.normal.dot(d) > 0 ? -1 : 1)
          bounce += albedo[hit.face.a] * (V * (1 - Math.abs(y)) + H * Math.max(y, 0))
        }
      }
      values.push([sky / (n * H), bounce / (n * H), (sky + bounce) / (n * H)])
    }
  const mean = values.reduce((sum, v) => sum + v[2], 0) / values.length
  console.log(
    i + 1,
    'centre sky, bounce, sum',
    values[10].map((x) => x.toFixed(4)),
    'row mean',
    mean.toFixed(4),
  )
}

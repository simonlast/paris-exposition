// Fewer faces for cloth that is drawn: most of them stay where folds turn or the shade
// changes, and each point that is left keeps the normal and shade of the fine cloth.
import { MeshoptSimplifier } from 'meshoptimizer'
import { openness } from './drape.mjs'
await MeshoptSimplifier.ready

// A finished cloth: shaded, its normals turned to the side that is seen, and thinned.
// out(x, y, z) points to that side; without it, that is the street.
export function dress(mesh, target, out = () => [0, 0, 1]) {
  const cloth = { ...mesh, light: openness(mesh) }
  let front = 0
  for (const { id } of cloth.flat) {
    const way = out(...cloth.P.slice(3 * id, 3 * id + 3))
    for (let q = 0; q < 3; q++) front += cloth.N[3 * id + q] * way[q]
  }
  if (front < 0) {
    cloth.N = cloth.N.map((x) => -x)
    cloth.faces = cloth.faces.map((f) => f.toReversed())
  }
  return thin(cloth, target, 0.004)
}

export function thin(cloth, target, off = 0.02) {
  const { P, N, faces, flat, light } = cloth
  const position = new Float32Array(3 * flat.length),
    extra = new Float32Array(4 * flat.length)
  flat.forEach(({ id }, i) => {
    for (let q = 0; q < 3; q++) {
      position[3 * i + q] = P[3 * id + q]
      extra[4 * i + q] = N[3 * id + q]
    }
    extra[4 * i + 3] = light[id]
  })
  const fine = Uint32Array.from(faces.flatMap((f) => f.slice(2).flatMap((_, i) => [f[0], f[i + 1], f[i + 2]]))) // prettier-ignore
  const [few, error] = MeshoptSimplifier.simplifyWithAttributes(fine, position, 3, extra, 4, [0.35, 0.35, 0.35, 0.35], null, Math.min(fine.length, 3 * target), off) // prettier-ignore
  const index = few.slice()
  const [remap, count] = MeshoptSimplifier.compactMesh(index)
  const kept = Array(count)
  remap.forEach((to, i) => to < count && (kept[to] = flat[i]))
  const corners = Array.from({ length: index.length / 3 }, (_, i) => [...index.slice(3 * i, 3 * i + 3)])
  return { ...cloth, flat: kept, faces: corners, error }
}

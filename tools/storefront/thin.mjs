// Fewer faces for cloth that is drawn: most of them stay where folds turn or the shade
// changes, and each point that is left keeps the normal and shade of the fine cloth.
import { MeshoptSimplifier } from 'meshoptimizer'
await MeshoptSimplifier.ready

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
  const [few, error] = MeshoptSimplifier.simplifyWithAttributes(fine, position, 3, extra, 4, [0.35, 0.35, 0.35, 0.35], null, 3 * target, off) // prettier-ignore
  const index = few.slice()
  const [remap, count] = MeshoptSimplifier.compactMesh(index)
  const kept = Array(count)
  remap.forEach((to, i) => to < count && (kept[to] = flat[i]))
  const corners = Array.from({ length: index.length / 3 }, (_, i) => [...index.slice(3 * i, 3 * i + 3)])
  return { ...cloth, flat: kept, faces: corners, error }
}

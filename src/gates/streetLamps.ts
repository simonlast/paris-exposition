import { Matrix4, Mesh, type Material, type Object3D } from 'three'
import type { Casting, CoursForm } from '../cours/index.ts'
import { Form } from '../cours/form.ts'
import { streetLamp } from './fence.ts'
import { lamps, type Point } from './fencePlan.ts'

// Gas lamps along the two streets beside the esplanade. A48046S shows two in a
// row on the rue Fabert, 27 m apart. The rows go on at that pitch, and the house
// sides stand half a pitch further, which no photograph shows. Lamps on the rue
// de Constantine are 4.2 m high: both of A47114 stand on a kerb at that size.
export const pitch = lamps[2][1] - lamps[3][1]
const row = (x: number, first: number, from: number, to: number, clear: readonly (readonly [number, number])[] = []) => {
  const out: Point[] = []
  for (let z = first - Math.floor((first - from) / pitch) * pitch; z < to; z += pitch)
    if (!clear.some(([a, b]) => z > a && z < b) && !lamps.some((p) => Math.hypot(p[0] - x, p[1] - z) < 8)) out.push([x, z])
  return out
}
export const rows: Partial<Record<CoursForm, Point[]>> = {
  // The fence side stands clear of the gates, the house side of the side streets.
  'Street lamp': [
    ...row(-126, lamps[2][1], 172, 584, [[288, 306], [421, 442]]),
    ...row(-137, lamps[2][1] - pitch / 2, 168, 584, [[287, 304], [428, 441]]),
  ],
  'Tall street lamp': [
    ...row(120.98, lamps[1][1], 104, 584, [[283, 298], [402, 417]]),
    ...row(135.2, lamps[0][1] + pitch / 2, 104, 584, [[286, 299.5], [402.5, 415.5]]),
  ],
}
// Along the moat of the Invalides the posts and their shadows show in the
// photograph from the air, in pairs either side of the gate. So do those of two
// refuges. Their pattern is inferred from the street beside it.
const moat = [5.7, 24.6, 44, 58.4, 76.7, 94.6, 110.5]
const depth = [603.7, 603.7, 603.7, 603.9, 609.6, 615.2, 622]
rows['Tall street lamp']!.push(
  ...moat.flatMap((x, i): Point[] => [
    [x, depth[i]],
    [-3.6 - x, depth[i] + (i > 5 ? 1.5 : 0)],
  ]),
  [-114.4, 608],
  [114.4, 604.1],
)
export const lampForm = (size: number) => () => {
  const f = new Form(84)
  f.at(0, 0, 0, 0, () => streetLamp(f, 0, 0), 0, size)
  return f
}
export function lampRows(scene: Object3D, castings: (name: CoursForm) => Casting[], materials: Record<string, Material>) {
  for (const [name, sites] of Object.entries(rows))
    for (const { finish, geometry, matrix } of castings(name as CoursForm)) {
      for (const [x, z] of sites) {
        const mesh = new Mesh(geometry, materials[finish])
        mesh.name = name + ' · ' + finish
        // On the slabs of the house side, or on the footway along the fence.
        mesh.applyMatrix4(new Matrix4().makeTranslation(x, Math.abs(x) > 130 ? 0.118 : 0, z).multiply(matrix))
        mesh.castShadow = mesh.receiveShadow = finish !== 'pane'
        scene.add(mesh)
      }
    }
}

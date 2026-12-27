import { InstancedMesh, Matrix4, Mesh, type Material, type Object3D } from 'three'
import type { Casting, CoursForm } from '../cours/index.ts'
import { Form } from '../cours/form.ts'
import { streetLamp } from './fence.ts'
import { cityLamp } from '../outer/cityLamp.ts'
import { refuges } from '../../ground/layout.ts'
import { lamps, type Point } from './fencePlan.ts'

// Gas lamps along the two streets beside the esplanade. A48046S shows two in a
// row on the rue Fabert, 27 m apart. The rows go on at that pitch, and the house
// sides stand half a pitch further, which no photograph shows. Lamps on the rue
// de Constantine are 4.2 m high: both of A47114 stand on a kerb at that size.
export const pitch = lamps[2][1] - lamps[3][1]
const row = (
  x: number,
  first: number,
  from: number,
  to: number,
  clear: readonly (readonly [number, number])[] = [],
) => {
  const out: Point[] = []
  for (let z = first - Math.floor((first - from) / pitch) * pitch; z < to; z += pitch)
    if (
      !clear.some(([a, b]) => z > a && z < b) &&
      !lamps.some((p) => Math.hypot(p[0] - x, p[1] - z) < 8)
    )
      out.push([x, z])
  return out
}
// The place at the Pont des Invalides, measured in the air photograph A-144_0024, whose
// camera is solved to a third of a metre. A slim lamp 3.6 m high on the north-west
// corner and one of 4.8 m on the long refuge, the great lamps on the round ones with
// a white hood at 6.9 m, and two thin bare posts of 8 m. The great lamp has the form
// of the one before the Spanish pavilion, which is inferred.
const [west, south] = refuges
export const rows: Partial<Record<CoursForm, Point[]>> = {
  'Great lamp': [
    [west[0], west[1]],
    [south[0], south[1] - 0.2],
  ],
  'Thin post': [
    [-252.3, -85.1],
    [-249.25, -128.1],
  ],
  // The fence side stands clear of the gates, the house side of the side streets.
  'Street lamp': [
    [-263.6, -139.2],
    ...row(-126, lamps[2][1], 172, 584, [
      [288, 306],
      [421, 442],
    ]),
    ...row(-137, lamps[2][1] - pitch / 2, 168, 584, [
      [287, 304],
      [428, 441],
    ]),
  ],
  'Tall street lamp': [
    [-249.75, -131.4],
    ...row(120.98, lamps[1][1], 104, 584, [
      [283, 298],
      [402, 417],
    ]),
    ...row(135.2, lamps[0][1] + pitch / 2, 104, 584, [
      [286, 299.5],
      [402.5, 415.5],
    ]),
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
// Its hood is as high as the bright spot in the photograph.
export function greatLamp() {
  const f = new Form(85)
  f.at(0, 0, 0, 0, () => cityLamp(f, 0, 0), 0, 1.24)
  return f
}
// Shadow and post are thin and end without a lantern or an arm.
export function thinPost() {
  const f = new Form(86)
  f.use('metal', 0x43474a)
  f.lathe(
    0,
    0,
    [
      [0, 0.17],
      [0.04, 0.17],
      [0.07, 0.13],
      [0.9, 0.11],
      [0.94, 0.125],
      [1, 0.125],
      [1.04, 0.085],
      [4.6, 0.075],
      [4.63, 0.088],
      [4.68, 0.088],
      [4.71, 0.062],
      [8, 0.052],
      [8.05, 0.065],
      [8.12, 0.05],
      [8.16, 0],
    ],
    20,
  )
  return f
}
export function lampRows(
  scene: Object3D,
  castings: (name: CoursForm) => Casting[],
  materials: Record<string, Material>,
) {
  for (const [name, sites] of Object.entries(rows))
    for (const { finish, geometry, matrix } of castings(name as CoursForm)) {
      // On the slabs of the house side, or on the footway along the fence.
      const places = sites.map(([x, z]) =>
        new Matrix4()
          .makeTranslation(x, x < -245 && x > -262 ? 0.116 : Math.abs(x) > 130 && z > 0 ? 0.118 : 0, z)
          .multiply(matrix),
      )
      // Clear panes are never joined with other things, so all of a row are drawn at once.
      if (finish === 'pane') {
        const mesh = new InstancedMesh(geometry, materials[finish], places.length)
        mesh.name = name + ' · ' + finish
        // Or district.ts gives the glass, which all pavilions share, a coat of paint.
        mesh.userData.customFinish = true
        places.forEach((at, i) => mesh.setMatrixAt(i, at))
        scene.add(mesh)
        continue
      }
      for (const at of places) {
        const mesh = new Mesh(geometry, materials[finish])
        mesh.name = name + ' · ' + finish
        mesh.applyMatrix4(at)
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
      }
    }
}

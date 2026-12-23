import * as T from 'three'
import { giant } from './carved.ts'
import { Mass } from './mass.ts'
import { middle } from './palaisWalls.ts'

// Every fluted column of the avenue front, all cast from one mould: eight at
// the entrance with two more on the stands, fourteen before each gallery, and
// four round each hollow corner. Heights and places are in palaisPorch.ts and
// palaisWalls.ts.
type Column = { x: number; y: number; z: number; r: number; h: number }
const tall = 19
export const porchFoot = 4.35,
  porchBeam = 20.65,
  wingFoot = 3.95,
  wingBeam = 14.3
// Distance of the columns from the middle: a pair either side of the central
// door, one beside each stand, and one at each end of the stand.
export const near = 4.35,
  far = 7.22,
  last = 16.05,
  outer = 18.9,
  row = -42.15
export const hollows = [
  { x: 5.9, z: 2.2 },
  { x: 2.75, z: 0.85 },
]
// A frame at the hollow corner: x along the front, z towards the street.
export const corner = { x: -51.5, z: -163.4 }

export function columns(): Column[] {
  const all: Column[] = []
  const porch = (d: number, x: number) => {
    for (const s of [-1, 1])
      all.push({ x, y: porchFoot, z: middle + s * d, r: 0.86, h: porchBeam - porchFoot })
  }
  for (const d of [near, far, last]) porch(d, row)
  for (const d of [outer, 32.3]) porch(d, -39.55)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 14; k++)
      all.push({
        x: -44.92,
        y: wingFoot,
        z: middle + s * (90.2 - 3.992 * k),
        r: 0.53,
        h: wingBeam - wingFoot,
      })
    const a = Math.SQRT1_2
    for (const e of [-1, 1])
      for (const p of hollows)
        all.push({
          x: corner.x + (e * p.x + p.z) * a,
          y: wingFoot,
          z: middle + s * (corner.z - middle + (p.z - e * p.x) * a),
          r: 0.53,
          h: wingBeam - wingFoot,
        })
  }
  return all
}
export function columnShape(close: boolean, banded = true) {
  const m = new Mass()
  giant(m, 0, 0, 0, 1, tall, close, banded)
  return m.shape()
}
export function columnPlaces(list = columns()) {
  const at = new T.Matrix4(),
    turn = new T.Quaternion()
  return list.map(({ x, y, z, r, h }) =>
    at.clone().compose(new T.Vector3(x, y, z), turn, new T.Vector3(r, h / tall, r)),
  )
}

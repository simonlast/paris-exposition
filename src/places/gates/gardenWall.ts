import * as T from 'three'
import { Form } from '../cours/form.ts'
import { gardenWall } from './fencePlan.ts'

// The pale wall between the last gateway of the Porte d'Honneur and the Petit Palais. Its
// line is on plan VII, and CNAM-III-5 shows 5 m of it behind the lamp: a stepped coping
// over a deep shadow, a row of narrow slots in groups, and plain panels below. Heights are
// measured there with the solved camera. The rest repeats those 5 m, also round the bend, which the plan draws as a
// curve. Two bills that hang on
// it are left out, as they cannot be read.
const pale = 0xe6decd
const wall = { top: 2.06, thick: 0.18 }
// Foot, head and how far each step of the coping stands out.
const coping = [
  [2.06, 2.14, 0.07],
  [2.14, 2.225, 0.11],
  [2.225, 2.31, 0.15],
]
const slot = { foot: 1.655, head: 1.89, wide: 0.055, apart: 0.192, group: 10 }
const group = 2.18
const deep = 0.15

// The straight lengths of the plan's line stay straight, and what lies between them bends evenly.
function curve() {
  const points = gardenWall.map(([x, z]) => new T.Vector3(x, 0, z))
  const n = points.length
  const beside = (from: T.Vector3, to: T.Vector3) => from.clone().add(to.clone().sub(from).normalize())
  points.splice(n - 1, 0, beside(points[n - 2], points[n - 1]))
  points.splice(1, 0, beside(points[1], points[0]))
  const line = new T.CatmullRomCurve3(points, false, 'centripetal')
  line.arcLengthDivisions = 1000
  return line
}

export function palaceWall() {
  const f = new Form(361)
  const line = curve()
  const long = line.getLength()
  // Metres along the wall, up, and out from its middle towards the street.
  type Spot = [along: number, y: number, out: number]
  const outward = (along: number) => {
    const { x, z } = line.getTangentAt(Math.min(1, Math.max(0, along / long)))
    return new T.Vector3(-z, 0, x)
  }
  const spot = ([along, y, out]: Spot): [number, number, number] => {
    const on = line.getPointAt(Math.min(1, Math.max(0, along / long)))
    const { x, z } = outward(along)
    return [on.x + x * out, y, on.z + z * out]
  }
  // Counter-clockwise seen from the front. `side` 1 faces the street, -1 the garden: those bend.
  // `shade` is how much daylight finds its way to each corner.
  const face = (corners: [Spot, Spot, Spot, Spot], side = 0, shade = [1, 1, 1, 1]) => {
    const at = corners.map(spot)
    const normals = side ? corners.map(([along]) => outward(along).multiplyScalar(side)) : undefined
    const tints = shade.map((k) => {
      const { r, g, b } = new T.Color(pale).multiplyScalar(k)
      return [r, g, b] as [number, number, number]
    })
    for (const [i, j, k] of [
      [0, 1, 2],
      [0, 2, 3],
    ])
      f.tri(at[i], at[j], at[k], normals && [normals[i], normals[j], normals[k]], undefined, [
        tints[i],
        tints[j],
        tints[k],
      ])
  }
  const half = wall.thick / 2
  const front = (s: number, S: number, y: number, Y: number, out: number) =>
    face(
      [
        [s, y, out],
        [S, y, out],
        [S, Y, out],
        [s, Y, out],
      ],
      1,
    )
  const back = (s: number, S: number, y: number, Y: number, out: number) =>
    face(
      [
        [S, y, -out],
        [s, y, -out],
        [s, Y, -out],
        [S, Y, -out],
      ],
      -1,
    )
  const level = (s: number, S: number, y: number, out: number, up: boolean) =>
    up
      ? face([
          [s, y, out],
          [S, y, out],
          [S, y, -out],
          [s, y, -out],
        ])
      : face([
          [s, y, -out],
          [S, y, -out],
          [S, y, out],
          [s, y, out],
        ])

  f.use('plaster', pale)
  const groups = Math.round(long / group)
  const slots = Array.from({ length: groups * slot.group }, (_, i) => {
    const middle = ((Math.floor(i / slot.group) + 0.5) * long) / groups
    return middle + ((i % slot.group) - (slot.group - 1) / 2) * slot.apart
  })
  for (const at of slots) {
    const s = at - slot.wide / 2,
      S = at + slot.wide / 2
    front(s, S, -0.2, slot.foot, half)
    front(s, S, slot.head, wall.top, half)
    // Deep and narrow, so little light gets to its end.
    const [b, y, Y, end] = [half - deep, slot.foot, slot.head, 0.3]
    face(
      [
        [s, y, b],
        [S, y, b],
        [S, Y, b],
        [s, Y, b],
      ],
      1,
      [end, end, end, end],
    )
    const inwards = [1, end, end, 1]
    face(
      [
        [s, y, half],
        [s, y, b],
        [s, Y, b],
        [s, Y, half],
      ],
      0,
      inwards,
    )
    face(
      [
        [S, y, b],
        [S, y, half],
        [S, Y, half],
        [S, Y, b],
      ],
      0,
      [end, 1, 1, end],
    )
    face(
      [
        [s, y, half],
        [S, y, half],
        [S, y, b],
        [s, y, b],
      ],
      0,
      [1, 1, end, end],
    )
    face(
      [
        [s, Y, b],
        [S, Y, b],
        [S, Y, half],
        [s, Y, half],
      ],
      0,
      [end, end, 1, 1],
    )
  }
  // The plain wall between the slots. Every joint is shared, so no crack opens.
  const edges = [0, ...slots.flatMap((at) => [at - slot.wide / 2, at + slot.wide / 2]), long]
  const rows = [-0.2, slot.foot, slot.head, wall.top]
  for (let i = 0; i < edges.length; i += 2)
    for (let k = 1; k < rows.length; k++) front(edges[i], edges[i + 1], rows[k - 1], rows[k], half)
  const steps = Math.round(long / 0.5)
  for (let i = 0; i < steps; i++) {
    const [s, S] = [(i * long) / steps, ((i + 1) * long) / steps]
    back(s, S, -0.2, wall.top, half)
    let above = half
    for (const [y, Y, stands] of coping) {
      const out = half + stands
      front(s, S, y, Y, out)
      back(s, S, y, Y, out)
      // Its underside, as far as it stands out over what is below.
      face(
        [
          [s, y, above],
          [S, y, above],
          [S, y, out],
          [s, y, out],
        ],
        0,
        [0.75, 0.75, 1, 1],
      )
      face(
        [
          [s, y, -out],
          [S, y, -out],
          [S, y, -above],
          [s, y, -above],
        ],
        0,
        [1, 1, 0.75, 0.75],
      )
      above = out
    }
    level(s, S, coping.at(-1)![1], above, true)
  }
  // Both ends.
  for (const [y, Y, out] of [[-0.2, wall.top, half], ...coping.map(([y, Y, o]) => [y, Y, half + o])]) {
    face([
      [0, y, -out],
      [0, y, out],
      [0, Y, out],
      [0, Y, -out],
    ])
    face([
      [long, y, out],
      [long, y, -out],
      [long, Y, -out],
      [long, Y, out],
    ])
  }
  return f
}

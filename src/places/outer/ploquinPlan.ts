// Measures of the garden by the architect Ploquin on the axis of the architects' club: two
// eight-sided lawns end to end between two hedges. The outline is on plan VI of the report, which
// gives it no number. Plate L of volume XI looks along it to the club. Its camera was solved on the
// lawns and the club, and gives the arbours, the urns, the slab and every height. The origin is the
// middle of the garden, x runs away from the club and z to the river. See docs/places/club.md.
export type Point = readonly [x: number, z: number]
export const origin = { x: 171.65, z: -197.8, bearing: 21.5 }

const both = (line: readonly Point[], sx: number, sz: number): Point[] => {
  const out = line.map(([x, z]): Point => [sx * x, sz * z])
  return sx * sz < 0 ? out.reverse() : out
}
const four = (line: readonly Point[]) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => both(line, sx, sz)))
const ends = (line: readonly Point[]) => [-1, 1].map((sx) => both(line, sx, 1))
const sides = (line: readonly Point[]) => [-1, 1].map((sz) => both(line, 1, sz))

export const turf = 0.04
export const lawns = ends([
  [1.1, -0.95],
  [2.8, -2.65],
  [8.35, -2.65],
  [9.95, -1.1],
  [9.95, 1.1],
  [8.35, 2.65],
  [2.8, 2.65],
  [1.1, 0.95],
])
// Round the lawns, with a path a foot or two wide between: a cell at either end and one in the
// middle for a clipped bush, four beds on the corners, four along the sides and two in the waist.
export const cells = [
  ...ends([
    [10.35, -0.62],
    [11.55, -0.62],
    [11.55, 0.62],
    [10.35, 0.62],
  ]),
  [
    [-0.62, -0.62],
    [0.62, -0.62],
    [0.62, 0.62],
    [-0.62, 0.62],
  ] as readonly Point[],
]
export const corners = four([
  [8.7, 3.1],
  [10.6, 0.98],
  [11.55, 0.98],
  [11.55, 2.4],
  [9.75, 4.25],
  [8.7, 4.25],
])
export const borders = four([
  [3.25, 3.15],
  [8.3, 3.15],
  [8.3, 4.25],
  [3.25, 4.25],
])
export const waist = sides([
  [-0.55, 1.08],
  [0.55, 1.08],
  [2.6, 3.15],
  [2.8, 3.6],
  [2.8, 4.25],
  [-2.8, 4.25],
  [-2.8, 3.6],
  [-2.6, 3.15],
])
export const bushes: Point[] = [
  [-10.9, 0],
  [0, 0],
  [10.75, 0],
]
// A low basket of turned pickets full of flowers stands between two round shrubs in every side bed.
export const baskets: Point[] = [-5.78, 5.78].flatMap((x) => [-3.7, 3.7].map((z): Point => [x, z]))
export const basket = { long: 1.95, wide: 0.82, high: 0.42 }
export const shrubs = baskets.flatMap(([x, z]) => [-1, 1].map((e): Point => [x + e * 1.95, z]))
// A white slab lies on the grass of the east cell. The plate is too coarse to say if it was lettered.
export const slab = { x: 11.1, z: -0.1, w: 0.52, d: 0.84 }
// Hoops of wire guard the mouths of the two paths at that end.
export const hoops: Point[] = [
  [11.6, -0.8],
  [11.6, 0.8],
]
// Two arbours of lattice over a bench on either side. The plate shows the southern pair and the edge
// of a northern one, and the plan has the four benches in the same places.
export const arbours = [-1, 1].flatMap((side) => [-5.45, 5.45].map((x) => ({ x, z: side * 8.55, side })))
export const arbour = { wide: 3.1, deep: 0.95, eave: 2.75, top: 3.65, flat: 1.25, panel: 0.28 }
export const bench = { long: 2.1, seat: 0.44, back: 0.92, z: 8.1 }
// White urns on blocks beside them, on the side of the club.
export const urns: Point[] = [
  [3.45, 8.05],
  [-7.45, 8.05],
  [3.45, -8.05],
  [-7.45, -8.05],
]
// Rose hoops between the two southern arbours.
export const arches = [-1.2, 0.55, 2.3].map((x) => ({ x, z: 8.45, r: 0.42, high: 1.9 }))
// Strips of tall flowers before the hedges, open where the benches stand.
export const strips = [-1, 1].flatMap((side) =>
  [
    [-11.7, -7.05],
    [-3.85, 3.85],
    [7.05, 11.8],
  ].map(([a, b]): Point[] => {
    const [p, q] = side < 0 ? [-8.6, -7.45] : [7.35, 8.35]
    return [
      [a, p],
      [b, p],
      [b, q],
      [a, q],
    ]
  }),
)
// Irregular flags behind the northern strip, with room left round the trees.
export const flags: Point[] = [
  [-12, -8.8],
  [13.2, -8.8],
  [13.2, -11.6],
  [-11.6, -11.9],
]
export const wells: readonly (readonly [number, number, number])[] = [
  [-2.75, -12.15, 2.15],
  [7.85, -11.75, 2.15],
]

// No trunk stood on the lawns, the paths or the strips (plate L).
export function clear(x: number, z: number) {
  const a = (origin.bearing * Math.PI) / 180
  const [dx, dz] = [x - origin.x, z - origin.z]
  return (
    Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < 13.3 &&
    Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) < 9.8
  )
}
export function ploquinHit(x: number, z: number, pad: number) {
  const near = (px: number, pz: number, w: number, d: number) =>
    Math.abs(x - px) < w + pad && Math.abs(z - pz) < d + pad
  // The turf is a step of a few centimetres that anyone may walk on; what stands on it is not.
  if (bushes.some(([a, b]) => Math.hypot(x - a, z - b) < 0.45 + pad)) return true
  if (baskets.some(([a, b]) => near(a, b, 2.45, 0.45))) return true
  if (urns.some(([a, b]) => near(a, b, 0.27, 0.27))) return true
  if (arbours.some((a) => near(a.x, a.z, arbour.wide / 2, arbour.deep / 2))) return true
  return strips.some(
    (s) => x > s[0][0] - pad && x < s[1][0] + pad && z > s[0][1] - pad && z < s[2][1] + pad,
  )
}

// Jacques Lambert laid out two gardens that face each other across the
// avenue. Solving six plates together with the plan photograph of 24 May 1925
// puts every mark within half a per cent of the picture height: A45593S and
// A47096S for the eastern garden, A46194S, A46336S, A45547 and A45591S for the
// western one. The two agree to the centimetre when one is turned half round
// into the other. Both are therefore set out once, in local metres:
//   u  away from the axis of the avenue, along +x in the eastern garden
//   v  along the avenue from the middle of the flower stand, +z in the east
// and the western garden is drawn at a bearing of 180 degrees.
// The kerbs beside the avenue are not quite symmetrical: `kerb` is their u.
import { clichyFloor } from '../../ground/clichyFloor.ts'
export type Garden = { name: 'east' | 'west'; x: number; z: number; side: 1 | -1; kerb: number }
export const gardens: Garden[] = [
  { name: 'east', x: -1.05, z: 172.4, side: 1, kerb: 11.6 },
  { name: 'west', x: -1.05, z: 172.4, side: -1, kerb: 10.5 },
]
export const [eastern, western] = gardens
export const place = (g: Garden, u: number, v: number): [x: number, z: number] => [
  g.x + g.side * u,
  g.z + g.side * v,
]
export const locate = (g: Garden, x: number, z: number): [u: number, v: number] => [
  g.side * (x - g.x),
  g.side * (z - g.z),
]

// Outline of the great lawn, as the extent in u at each v. The corners are
// cut, and the avenue side steps back in front of the stand.
export const half = 13.3
const cut = 1.4,
  bay = 1.05
const between = (t: number, a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, t))
export function lawnEdge(v: number, kerb: number): [number, number] {
  const a = Math.abs(v)
  const near = kerb + Math.max(0, a - (half - cut)) + between((4.9 - a) / 0.9, 0, bay)
  return [near, 38.7 - Math.max(0, a - 5.3)]
}
// A second lawn at the northern end in the east, behind the glove pavilion.
// It holds one more shaft. The western one lies to the south.
export const [annexNear, annexFar] = [-22.3, -26.4]
// The aerial photograph shows the eastern grass from x 16.75, right beside the
// steps of the pavilion.
export function annexEdge(v: number, side: 1 | -1): [number, number] {
  if (side < 0) return westAnnex(v)
  return [17.55, 30.3 + annexNear - v]
}
// The western one reaches 1.8 m nearer the street and ends towards the avenue
// in a blunt nose, level with the great lawn. Like its twin it is part of an
// octagon, which runs on behind the shop of Goldscheider. The air photograph
// gives the outline. At ground level here it reads 0.75 m too far west, going
// by the kerbs of the avenue and of the great lawn.
export const westNear = -20.5,
  westFar = -45.9
// South of the shop the lawn turns in along its wall, with a cut corner behind and a
// straight kerb towards the walk by the Louvre (air photograph of 24 May 1925).
export const shopWall = -41.2
function westAnnex(v: number): [number, number] {
  const near = 10.5 + Math.max(0, v + 21.9) + 1.2 * Math.max(0, -23.2 - v)
  // The cut corner is the flower bed before the Copenhagen pavilion, which has
  // its own kerb. See copenhagenSites.ts.
  if (v < annexFar) return [v < shopWall ? 17.2 : 25.2, 37.2 - 1.12 * Math.max(0, -39.4 - v)]
  return [near, 30.5 + 0.946 * Math.max(0, -21.8 - v)]
}
// In the east the second lawn is the southern end of the great octagon that
// wraps the glove pavilion. The aerial photograph of 24 May 1925 gives its
// outline and A45568S the hedge along its south-eastern side.
export const courtFar = -50
export function courtEdge(v: number): [number, number] {
  const far = v > -30.15 ? 30.3 + annexNear - v : v > -38.5 ? 38.15 : 38.15 + (10.5 / 11.5) * (v + 38.5)
  // A walk stays open along the side of the pavilion.
  return [22.3, far]
}

// The round-ended bed between the street and the porch of the glove pavilion.
// Its outline is in the aerial photograph. A47967S, A47096S and A45593S show it
// planted, with a tub like those of the gardens.
export const [cornerFar, cornerNear] = [-28.05, -22.25]
export function cornerEdge(v: number): [number, number] {
  const [near, far] = [11.95, 13.75]
  const t = v - cornerFar,
    s = cornerNear - v
  const round = (d: number, r: number) => (d >= r ? 0 : r - Math.sqrt(r * r - (r - d) * (r - d)))
  return [near + Math.max(round(t, 0.8), round(s, 1.3)), far - Math.max(round(t, 0.8), round(s, 0.45))]
}
// On its line of sight in A47967S, which gives the depth of its near side.
export const cornerTub = { u: 12.9, v: -24.85 }

// The turf climbs from the kerb to the trellis. Each step of the kerb, the
// plinths and the feet of the trellis were read as separate heights. The
// lawn lies 20 cm above the walk (A47096S), level with the street kerb.
const sill = 0.305
const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}
// Towards the court on the far side the lawn and its kerb come down 16.5 cm, so
// the plinth of the kerb stands only 5 to 6 cm above the paving. A45590 and
// A45568S together, at four points; the western garden is taken to match.
// `d` metres in from the far edge, the fence stands 9 cm lower than the crest.
// The court itself lies lower than the avenue beside the eastern garden, and the edge
// of that lawn goes down with it. `within` says whose turf is being laid.
let here: Garden = eastern
export function within<T>(garden: Garden, work: () => T) {
  const before = here
  here = garden
  try {
    return work()
  } finally {
    here = before
  }
}
// Shapes are cut later, on another thread. This keeps the garden they belong to.
export function own<A extends unknown[], T>(work: (...a: A) => T) {
  const garden = here
  return (...a: A) => within(garden, () => work(...a))
}
export function dip(u: number, v: number) {
  if (Math.abs(v) > half + 0.5) return 0
  const far = lawnEdge(Math.max(-half, Math.min(half, v)), 0)[1],
    d = far - u
  const court = here === eastern ? clichyFloor(eastern.x + far, eastern.z + v) : 0
  return (0.165 - court) * (1 - smooth((d - 0.9) / 3.6))
}
export const turf = (u: number, v: number) => mound(u, v) - dip(u, v)
function mound(u: number, v: number) {
  if (u < 14.5 && v < -21) return sill
  // The bank under the shrubs of the annex, level again beyond them. It dies
  // away gently towards the pavilion. A47096S.
  if (v < -half - 2)
    return (
      sill +
      0.36 *
        smooth((annexNear - 0.2 - v) / 1.6) *
        smooth((u - 17.8) / 1.6) *
        smooth((v - annexFar + 5) / 4) *
        smooth((courtEdge(v)[1] - 0.3 - u) / 2)
    )
  // Behind the trellis it falls back to the court of plot 44. A45568S.
  // Where the kerb steps back the climb starts later, clear of the coping.
  const start = 12.25 + 1.1 * between((4.9 - Math.abs(v)) / 0.9, 0, 1)
  const rise = u < 16 ? (3.9 * Math.max(0, u - start)) / (16 - start) : u - 12.1
  const climb = 0.031 * Math.min(11, rise) * (1 - smooth((u - 30.5) / 4))
  return sill + climb * smooth((half - 0.2 - Math.abs(v)) / 2)
}

// Six-sided boxes along the avenue side.
export const tubs = {
  east: [-10.5, -6.6, 6.6, 10.5].map((v) => ({ u: 13.35, v })),
  // Two metres in from the kerb, by A46194S and A45591S together. A fifth
  // stands in the nose of the southern lawn.
  west: [...[-10.6, -7.1, 7.1, 10.6].map((v) => ({ u: 12.5, v })), { u: 13.05, v: -22.1 }],
}
// From the middle to a corner. A corner points along the avenue.
export const tubRadius = 1

// Shafts, with the height of the bud above the paving.
export type Shaft = { u: number; v: number; h: number }
export const tallShaft = 10.1,
  lowShaft = 8
export const shafts: Shaft[] = [
  ...[-5.34, -2.56, 2.56, 5.34].map((v) => ({ u: 23.5, v, h: tallShaft })),
  ...[-10.73, -7.44, 7.44, 10.73].map((v) => ({ u: 21.85, v, h: lowShaft })),
  { u: 21.87, v: -24.75, h: lowShaft },
]
export const solitary = shafts[8]

// The flower stand projects between the inner pair of tall shafts, with
// splayed ends, and a wing fills the gap on either side.
export type LambertPot = { u: number; v: number; y: number; r: number }
type Line = [u: number, v: number][]
export const front: Line = [
  [22.55, -3.05],
  [21.87, -1.75],
  [21.87, 1.75],
  [22.55, 3.05],
]
const ledge = (y: number, line: Line) => ({ y, line })
export const shelves = [
  ledge(2.02, front),
  ledge(2.36, [
    [22.85, -2.5],
    [22.16, -1.45],
    [22.16, 1.45],
    [22.85, 2.5],
  ]),
  ledge(2.7, [
    [22.42, -1.95],
    [22.42, 1.95],
  ]),
  ledge(3.02, [
    [22.65, -1.5],
    [22.65, 1.5],
  ]),
  ledge(3.32, [
    [22.88, -1.0],
    [22.88, 1.0],
  ]),
  ...[-1, 1].flatMap((s) => [
    ledge(2.02, [
      [22.78, s * 3.2],
      [22.78, s * 5.5],
    ]),
    ledge(2.36, [
      [23, s * 3.15],
      [23, s * 4.8],
    ]),
  ]),
]
export const potHeight = 0.2
export const pots: LambertPot[] = shelves.flatMap(({ y, line }) =>
  line.slice(1).flatMap(([u1, v1], k) => {
    const [u0, v0] = line[k]
    const n = Math.floor((Math.hypot(u1 - u0, v1 - v0) - 0.16) / 0.225)
    return Array.from({ length: n + 1 }, (_, i): LambertPot => {
      const t = 0.5 + ((i - n / 2) * 0.225) / Math.hypot(u1 - u0, v1 - v0)
      return {
        u: u0 + (u1 - u0) * t + 0.012 * Math.sin(i * 5.3 + y * 9),
        v: v0 + (v1 - v0) * t + 0.014 * Math.sin(i * 3.7 + v0),
        y: y + potHeight * 0.86,
        r: 0.088,
      }
    })
  }),
)

// Statues before the ends of the hedge. Bronzes in the east (A45593S) and
// white figures in the west. `top` is the height of the plinth.
export const plinths = [
  { u: 19.02, v: -9.1, garden: 'east', name: 'dancer', top: 0.95, w: 1, d: 1.3 },
  { u: 19.02, v: 9, garden: 'east', name: 'mother', top: 1.08, w: 1.36, d: 2 },
  // Turned half round, the northern figure of the western pair comes last.
  // Its place and height come from the cameras of A45591S and A46194S together.
  { u: 19.34, v: 8.79, garden: 'west', name: 'draped', top: 0.86, w: 1.2, d: 1.2 },
  { u: 19.02, v: -9, garden: 'west', name: 'bowl', top: 0.96, w: 1.25, d: 1.25 },
] as const

// Trellis runs: from, to, and the centres of their rosettes along the run. A `level`
// run keeps the height of the southern corner post.
type Run = { a: [number, number]; b: [number, number]; blooms: number[]; level?: boolean }
const seven = Array.from({ length: 7 }, (_, i) => 0.62 + 0.96 * i)
const along = (count: number, pitch = 0.96, first = 0.48) =>
  Array.from({ length: count }, (_, i) => first + pitch * i)
// The front of either end of the great lawn, with a recess round the last shaft. A46194S,
// A45547, A45593S.
const frontRuns = (s: number): Run[] => [
  { a: [21.32, s * 8], b: [21.32, s * 9.92], blooms: [0.48, 1.44] },
  { a: [21.32, s * 9.92], b: [22.65, s * 9.92], blooms: [] },
  { a: [22.65, s * 9.92], b: [22.65, s * 11.2], blooms: [0.64] },
]
// Seven rosettes away from the avenue, then the cut corner of the lawn, and a step back
// round one rosette to the far side. A46194S, A45547, A45568S.
const corner = (s: number): Run[] => [
  ...frontRuns(s),
  { a: [22.65, s * 11.2], b: [29.6, s * 11.2], blooms: seven },
  { a: [34.6, s * 6.15], b: [29.6, s * 11.2], blooms: seven.map((t) => t + 0.09) },
  { a: [34.6, s * 4.8], b: [34.6, s * 6.15], blooms: [0.68] },
  { a: [35.8, s * 4.8], b: [34.6, s * 4.8], blooms: [0.6] },
]
export const trellis = (garden: Garden): Run[] => [
  ...corner(-1),
  // No plate shows the far side of the western garden. It has two corners alike.
  ...(garden.side < 0
    ? [...corner(1), { a: [35.8, 4.8], b: [35.8, -4.8], blooms: along(10) } as Run]
    : southOfCourt),
  // The recess round the solitary shaft, and its own seven. A47096S.
  { a: [22.5, -24], b: [29.25, -24], blooms: seven },
  // It climbs the corner of the lawn in steps, up to the hedge. A45568S.
  { a: [29.25, -24], b: [29.25, -25.4], blooms: [0.7] },
  { a: [29.25, -25.4], b: [30.3, -25.4], blooms: [0.53] },
  { a: [30.3, -25.4], b: [30.3, -26.8], blooms: [0.7] },
  { a: [22.5, -25.7], b: [22.5, -24], blooms: [0.85] },
  { a: [20.78, -25.7], b: [22.5, -25.7], blooms: [0.42, 1.24] },
  { a: [18.6, -25.7], b: [20.78, -25.7], blooms: [0.6, 1.58] },
]
// The far side by the court of Place Clichy, behind the archer. A45590 has a ball on the
// post at both ends and room for eight rosettes. The southern corner stands by the posts
// of A45499S, A47098 and A45590. Its rail runs level though the turf climbs. The run of
// five ends where the sight lines of A45499S and A47098 cross. No plate shows how the
// fence goes on to the front from there, only that it stays out of A47098: inferred.
const southOfCourt: Run[] = [
  ...frontRuns(1),
  { a: [35.8, 2.63], b: [35.8, -4.8], blooms: along(8, 0.93, 0.46) },
  { a: [35.8, 2.63], b: [34.6, 2.63], blooms: [0.6], level: true },
  { a: [34.6, 2.63], b: [34.6, 3.75], blooms: [0.56], level: true },
  { a: [34.6, 3.75], b: [30.6, 7.55], blooms: along(5, 1, 0.76), level: true },
  { a: [30.6, 7.55], b: [22.65, 11.2], blooms: along(9, 0.96, 0.53) },
]

// Trellis and beds close both great lawns, and no plate shows a way in. So that
// one can walk on them, a visitor passes the fence at the step of its corner on
// the far side. That is a choice for walking, not evidence, and the fence looks
// as before. In the west no camera comes near it, in the east only A45499S, from
// 36 m. tools/lawnMap.mjs opens these.
export const lawnGates = gardens.map((g) => {
  const step = g.side > 0 ? 2.63 : 4.8
  return { from: place(g, 35.2, step + 0.87), to: place(g, 35.2, step - 0.83) }
})

export function inLambert(x: number, z: number) {
  if (z < 122 || z > 219 || Math.abs(x) > 39) return false
  // CNAM-II-74 was taken from the grass behind Goldscheider's shop. A strip
  // from there to the edge can be stepped on, so its view can be left.
  if (z > 198.1 && z < 201 && x < -30.7) return false
  for (const g of gardens) {
    const [u, v] = locate(g, x, z)
    if (Math.abs(v) < half + 0.35) {
      const [a, b] = lawnEdge(Math.max(-half, Math.min(half, v)), g.kerb)
      if (u > a - 0.35 && u < b + 0.35) return true
    }
    const [from, to] = g.side > 0 ? [annexFar, annexNear] : [westFar, westNear]
    if (v < to + 0.35 && v > from - 0.35) {
      const [a, b] = annexEdge(v, g.side)
      if (u > a - 0.35 && u < b + 0.35) return true
    }
    if (g.side > 0 && v < cornerNear + 0.35 && v > cornerFar - 0.35) {
      const [a, b] = cornerEdge(Math.max(cornerFar + 0.02, Math.min(cornerNear - 0.02, v)))
      if (u > a - 0.35 && u < b + 0.35) return true
    }
    if (g.side > 0 && v <= annexFar && v > courtFar - 0.35) {
      const [a, b] = courtEdge(v)
      if (u > a - 0.35 && u < b + 0.35) return true
    }
  }
  return false
}

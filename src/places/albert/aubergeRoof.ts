import type { Form, XYZ } from '../cours/form.ts'
import { dormers, flue, river, roof, roofAt, stack, street, wall } from './aubergePlan.ts'
import { crest, gutter, lining, plainTiles, plank } from './bourgeoisRoof.ts'

// The roofs of the inn: rough flat tiles, grey with a little moss, orange boards along the gables,
// a long dormer over the street, two small ones over the river, and an iron flue with a lantern.
export const orange = 0xa35c36
// The boards of the gables had bleached in the sun.
const honey = 0x9a7150
const tiles = [0x827c70, 0x8a8276, 0x79736a, 0x918a7d, 0x807a6d, 0x867e71, 0x736f64, 0x938a7c]
const under = 0x8c4c2c
const lead = 0xb9b3a6
// The hips were bedded in pale mortar, which covers most of their tiles.
const mortar = [0xb9b4a8, 0xaea89a, 0xa49c8e]
const zinc = 0x8d8c86
const { east: E, west: W, eave, ridge, knee, river: low, hip, link } = roof
const far = wall.far

const laid = (f: Form, points: readonly XYZ[]) => plainTiles(f, points, tiles, { wide: 0.17, show: 0.1 })

export function roofs(f: Form) {
  const corner = [8, 11.48] as const
  const A: XYZ[] = [
    [E, eave.y, eave.z],
    [E, street(corner[0]), corner[0]],
    [hip.apex, ridge.y, ridge.z],
    [W, ridge.y, ridge.z],
    [W, eave.y, eave.z],
  ]
  laid(f, A)
  lining(f, A, under, 0.09)
  const B: XYZ[] = [
    [hip.x, hip.y - 0.03, corner[0] - 0.06],
    [hip.apex, ridge.y, ridge.z],
    [hip.x, hip.y - 0.03, corner[1] + 0.06],
  ]
  laid(f, B)
  lining(f, B, under, 0.09)
  const upper: XYZ[] = [
    [E, river(corner[1]), corner[1]],
    [E, river(link.top), link.top],
    [W, river(link.top), link.top],
    [W, ridge.y, ridge.z],
    [hip.apex, ridge.y, ridge.z],
  ]
  laid(f, upper)
  const strip = (from: number, to: number) => {
    const line: XYZ[] = [
      [far, river(to), to],
      [W, river(to), to],
      [W, river(from), from],
      [far, river(from), from],
    ]
    laid(f, line)
    lining(f, line, under, 0.09)
  }
  strip(link.top, knee.z)
  strip(knee.z, low.z)
  // The low roof behind the bourgeois house.
  const at = (z: number) => link.y + link.slope * (z - link.z)
  const C: XYZ[] = [
    [far, at(link.top), link.top],
    [wall.east, at(link.top), link.top],
    [wall.east, link.y, link.z],
    [far, link.y, link.z],
  ]
  laid(f, C)
  lining(f, C, under, 0.09)
  crest(f, [far, at(link.top) - 0.02, link.top], [wall.east, at(link.top) - 0.02, link.top], 0.08, tiles)
  crest(f, [hip.apex, ridge.y, ridge.z], [W, ridge.y, ridge.z], 0.09, tiles)
  for (const z of [corner[0] - 0.03, corner[1] + 0.03])
    crest(f, [hip.x + 0.02, hip.y - 0.01, z], [hip.apex, ridge.y, ridge.z], 0.085, mortar)
  boards(f, corner[0], corner[1])
  eaves(f)
  for (const d of dormers) dormer(f, d)
  chimney(f)
  flueOf(f)
}
// Orange boards along the slopes with a pale strip of lead over them, and the ends of the purlins.
function boards(f: Form, n: number, s: number) {
  const edge = (x: number, a: number, b: number, wide = 0.17, hex = 0xa8603a) => {
    const [p, q]: XYZ[] = [
      [x, roofAt(a), a],
      [x, roofAt(b), b],
    ]
    plank(f, p, q, wide, 0.035, hex, 0.1)
    f.use('stucco', lead)
    // High enough that no corner of a tile pokes through it.
    f.bar([p[0], p[1] + 0.036, p[2]], [q[0], q[1] + 0.036, q[2]], 0.13, 0.112)
  }
  edge(E, eave.z, n + 0.02, 0.085, honey)
  edge(W, eave.z, ridge.z)
  // Pale mortar closes the tiles here, and the orange board begins at the knee (A45622S).
  f.use('stucco', lead)
  f.bar([W, roofAt(ridge.z) - 0.05, ridge.z], [W, roofAt(knee.z) - 0.05, knee.z], 0.15, 0.2)
  edge(W, knee.z, low.z)
  const purlin = (x: number, z: number, y: number, long: number) => {
    f.use('oak', honey, 0.86)
    f.board([1, 0, 0], () => f.box(x, y - 0.34, z, long, 0.2, 0.11, 0.008))
  }
  for (const z of [2.25, 2.85, 4.68, 6.56]) purlin(E - 0.13, z, roofAt(z), 0.42)
  for (const z of [4, 6.5, 13.85, 17.3]) purlin(W + 0.18, z, roofAt(z), 0.42)
  // The level eave of the half hip.
  const y = hip.y - 0.03
  plank(f, [hip.x, y, n - 0.06], [hip.x, y, s + 0.06], 0.1, 0.03, honey, 0.09)
  // The raking edge runs in under the last cap of the hip and closes the corner.
  f.use('stucco', lead)
  f.bar([E, street(n - 0.12) + 0.02, n - 0.12], [hip.x + 0.02, y + 0.03, n - 0.03], 0.13, 0.09)
  plank(f, [E, y - 0.02, n], [hip.x, y - 0.02, n], 0.12, 0.03, honey, 0.09)
  f.at(hip.x, 0, 0, 90, () => gutter(f, [n - 0.1, y, 0.02], [s + 0.1, y, 0.02], 0.06, zinc))
  purlin(hip.x - 0.35, n + 0.16, y + 0.12, 0.62)
  purlin(hip.x - 0.35, s - 0.25, y + 0.12, 0.62)
}
function eaves(f: Form) {
  gutter(f, [W, eave.y - 0.03, eave.z - 0.01], [E + 0.03, eave.y - 0.03, eave.z - 0.01], 0.07, zinc)
  // Red boards and the ends of the rafters under the gutter of the river side.
  const [y, z] = [low.y, low.z]
  f.at(0, 0, 0, 180, () =>
    gutter(f, [-far + 0.45, y - 0.03, -z - 0.01], [-W, y - 0.03, -z - 0.01], 0.075, zinc),
  )
  const fall = (knee.y - low.y) / (low.z - knee.z)
  for (let x = W + 0.3; x < far; x += 0.52)
    plank(f, [x, y - 0.1, z - 0.05], [x, y - 0.1 + fall * 0.63, z - 0.68], 0.1, 0.065, 0x9a6242)
  for (let k = 0; k < 4; k++) {
    const back = z - 0.12 - k * 0.15
    plank(
      f,
      [W, y - 0.115 + fall * (z - back), back],
      [far, y - 0.115 + fall * (z - back), back],
      0.12,
      0.018,
      0x6a3a28,
    )
  }
  gutter(f, [wall.east, link.y - 0.03, link.z - 0.01], [far, link.y - 0.03, link.z - 0.01], 0.06, zinc)
  // Down from the west end of the street gutter, and at the east end of the river side.
  f.use('metal', zinc)
  f.tube(
    [
      [W + 0.3, eave.y - 0.08, eave.z - 0.07],
      [W + 0.3, eave.y - 0.24, eave.z - 0.06],
      [W + 0.25, eave.y - 0.42, eave.z + 0.16],
      [W + 0.13, eave.y - 0.66, wall.north - 0.2],
      [W + 0.1, eave.y - 0.84, wall.north - 0.075],
      [W + 0.1, 0.05, wall.north - 0.075],
    ],
    0.05,
    14,
  )
}
type Dormer = (typeof dormers)[number]
// White cheeks, a low roof with orange edges, and small panes between orange posts.
function dormer(f: Form, d: Dormer) {
  const [l, r] = d.x
  const [y, z] = d.eave
  const rise = 0.25
  // Where the low roof runs into the main one.
  let top = z
  while (y + rise * Math.abs(top - z) < roofAt(top)) top += -d.side * 0.01
  for (let guard = 0; guard < 900 && y + rise * Math.abs(top - z) > roofAt(top); guard++)
    top += -d.side * 0.01
  const Y = y + rise * Math.abs(top - z)
  const [L, R] = [l - d.over, r + d.over]
  const cover: XYZ[] = [
    [R, y, z],
    [L, y, z],
    [L, Y, top],
    [R, Y, top],
  ]
  if (d.side < 0) cover.reverse()
  laid(f, cover)
  // Deep shade lies under these low roofs (A45440).
  lining(f, cover, 0x3c2219, 0.06)
  for (const x of [L, R]) {
    plank(f, [x, y, z], [x, Y, top], 0.1, 0.03, honey, 0.05)
    f.use('stucco', lead)
    f.bar([x, y + 0.035, z], [x, Y + 0.035, top], 0.1, 0.02)
  }
  plank(f, [L, y, z], [R, y, z], 0.1, 0.028, 0x7d4a32, 0.05)
  f.use('oak', honey, 0.86)
  // The river ones have only a short block on each post (A45440).
  const [reach, long, drop] =
    d.side > 0 ? [0.2, 0.3, 0.07] : [Math.abs(z - d.z), Math.abs(z - d.z) + 0.3, 0.17]
  for (const x of [l, r])
    f.board([0, 0, 1], () => f.box(x, y - drop, d.z + (d.side * reach) / 2, 0.09, 0.11, long, 0.006))
  // The cheeks.
  const ceiling = (at: number) => y + rise * Math.abs(at - z) - 0.05
  for (const s of [-1, 1]) {
    const x = s < 0 ? l : r
    const n = 10
    f.use('roughcast', d.side > 0 ? 0xc2beb4 : 0xaaa79f)
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => d.z + ((top - d.z) * k) / n)
      const p: XYZ[] = [
        [x, roofAt(a) - 0.03, a],
        [x, roofAt(b) - 0.03, b],
        [x, Math.max(roofAt(b) - 0.03, ceiling(b)), b],
        [x, Math.max(roofAt(a) - 0.03, ceiling(a)), a],
      ]
      const turn = s * d.side < 0
      if (turn) f.quad(p[3], p[2], p[1], p[0])
      else f.quad(p[0], p[1], p[2], p[3])
    }
  }
  // The front, drawn as seen from outside.
  const foot = roofAt(d.z) + d.sill
  const head = ceiling(d.z) - 0.02
  f.at(d.side < 0 ? r : l, 0, d.z, d.side < 0 ? 180 : 0, () => {
    const long = r - l
    f.use('plaster', 0x1b1916)
    f.quad([0, foot, -0.045], [long, foot, -0.045], [long, head, -0.045], [0, head, -0.045])
    // The river ones stood open: their hatches are dark in A45440.
    if (d.side < 0) {
      f.use('pane', 0x7d898c)
      f.quad([0, foot, -0.03], [long, foot, -0.03], [long, head, -0.03], [0, head, -0.03])
    }
    f.use('oak', orange, 0.8)
    f.board([1, 0, 0], () => {
      f.box(long / 2, foot - 0.09, 0.01, long + 0.04, 0.1, 0.14, 0.008)
      f.box(long / 2, head - 0.05, 0, long, 0.1, 0.09, 0.006)
      if (d.lights > 1) f.box(long / 2, foot + (head - foot) * 0.6, -0.02, long, 0.028, 0.03, 0.004)
    })
    f.board([0, 1, 0], () => {
      for (let i = 0; i <= d.lights; i++) {
        const wide = i % d.lights ? 0.05 : 0.085
        const x = Math.min(long - wide / 2, Math.max(wide / 2, (long * i) / d.lights))
        f.box(x, foot, 0, wide, head - foot, 0.08, 0.005)
      }
    })
  })
}
// A plastered stub, eight iron pipes, and a lantern of pierced plate under a small stone cap.
function chimney(f: Form) {
  const { x, z, top, box, cap } = flue
  const foot = street(z) - 0.4
  const ring = (y: number, h: number): XYZ[] => [
    [x - h, y, z + h],
    [x + h, y, z + h],
    [x + h, y, z - h],
    [x - h, y, z - h],
  ]
  const taper = (y: number, h: number, Y: number, H: number) => {
    const [a, b] = [ring(y, h), ring(Y, H)]
    for (let i = 0; i < 4; i++) f.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
  }
  f.use('roughcast', 0x9f9c95)
  taper(foot, 0.32, top, 0.25)
  f.use('stucco', 0xa9a293)
  const lid = ring(top, 0.25)
  f.quad(lid[0], lid[1], lid[2], lid[3])
  f.use('metal', 0x23262c)
  for (const [i, j] of [
    [-1, -1],
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
  ])
    f.tube(
      [
        [x + i * 0.15, top - 0.02, z + j * 0.15],
        [x + i * 0.12, box[0] + 0.02, z + j * 0.12],
      ],
      0.017,
      10,
    )
  f.use('metal', 0x8b8471)
  f.box(x, box[0], z, 0.46, box[1] - box[0], 0.46, 0.012)
  // Rows of small holes on each side.
  f.use('metal', 0x2e211a)
  for (let s = 0; s < 4; s++)
    f.at(x, 0, z, s * 90, () => {
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 8; j++) {
          const [u, v] = [-0.18 + i * 0.045, box[0] + 0.05 + j * 0.046]
          f.quad(
            [u - 0.012, v - 0.012, 0.2315],
            [u + 0.012, v - 0.012, 0.2315],
            [u + 0.012, v + 0.012, 0.2315],
            [u - 0.012, v + 0.012, 0.2315],
          )
        }
    })
  f.use('stucco', 0xaaa396)
  f.box(x, box[1], z, 0.56, 0.05, 0.56, 0.01)
  taper(box[1] + 0.05, 0.27, cap, 0.05)
  f.use('stucco', 0xaaa396)
  const tip = ring(cap, 0.05)
  f.quad(tip[0], tip[1], tip[2], tip[3])
}

// The white chimney near the west gable. A45619S sees it from the square and A45440 and A45622S from
// the river, over the bakery's stack. Together they give its place: a slab a metre wide and shallow,
// with leaning sides and the edges of its head cut.
function flueOf(f: Form) {
  const { x, z, foot, neck, crown } = stack
  const ring = (y: number, out: number, cut: number): XYZ[] => [
    [x[0] - out, y, z[1] + out],
    [x[1] + out - cut * 0.5, y, z[1] + out],
    [x[1] + out - cut * 0.5, y, z[0] - out + cut],
    [x[0] - out, y, z[0] - out + cut],
  ]
  const rings = [ring(foot, 0.08, 0), ring(neck, 0, 0), ring(crown, 0, 0.16)]
  f.use('roughcast', 0xbab7ae)
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < 4; i++) {
      const [a, b] = [rings[k - 1], rings[k]]
      f.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
    }
  const [a, b, c, d] = rings[2]
  f.quad(a, b, c, d)
}

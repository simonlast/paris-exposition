import { belgique } from './signs/names.ts'
import { inscribe } from './signs/relief.ts'
import * as T from 'three'
import { backedPane, both, box, group, relief } from './kit.ts'

// Upper part of the Belgian hall: the frieze openings, the name panel and the
// stepped crown. Heights and widths come from plate 85 of La Construction
// moderne, 28 February 1926, a front view at about 50 pixels to the metre.
// Depths and the long sides come from the full scan of A47136S.
const face = 0xdad0bf,
  cap = 0xe2dac9,
  bed = 0xcdc3b1,
  shade = 0x6b6257,
  ink = 0x433e38
export const upperHall = {
  half: 5.55,
  front: -1.37,
  back: -15.65,
  // Figures stand in a recess this deep.
  recess: 0.8,
  opening: { half: 3.85, sill: 11, head: 12.42 },
  // The rocks of the middle group come down to the name panel.
  notch: { left: -2.4, right: 2.4, sill: 10.75 },
  sideOpenings: [
    [-2.6, -4.3],
    [-5.3, -11.72],
    [-12.72, -14.42],
  ],
}
const { half, front, back, recess, opening, notch, sideOpenings } = upperHall
const ground = 0x1c1916
const deep = front - back,
  middle = (front + back) / 2

// Block between two corners, so that edges read directly from the plates.
function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) {
  box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, Math.abs(z0 - z1), c)
}
function dentils(
  from: number,
  to: number,
  n: number,
  w: number,
  y: number,
  h: number,
  z: number,
  d: number,
) {
  for (let i = 0; i < n; i++) box(from + ((to - from) * i) / (n - 1), y, z, w, h, d, cap)
}

function frontWall() {
  const { half: o, sill, head } = opening
  const z = front,
    in_ = front - recess
  // Corner pilasters in two steps, then the narrow strip beside the figures.
  for (const s of both) {
    const span = (a: number, b: number, y0: number, y1: number, z0: number, c = face) =>
      block(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, z0, in_, c)
    span(4.4, half, 9.6, 13.2, z)
    span(4.62, 5.28, 9.6, 13.42, z + 0.09)
    span(o, 4.4, 9.6, 12.92, z - 0.05)
    // Hung block and stepped crown of the corner.
    span(4.62, 5.03, 12.52, 13.02, z + 0.27, cap)
    span(4.62, 5.03, 13.06, 13.97, z + 0.24)
    span(5.03, 5.3, 13.06, 13.76, z + 0.14)
    span(5.3, half + 0.05, 13.06, 13.62, z + 0.05)
    span(4.28, 4.62, 13.06, 13.72, z + 0.05)
    // Slit windows under the figures, half hidden by the name panel.
    block(
      Math.min(s * 2.3, s * 3.53),
      Math.max(s * 2.3, s * 3.53),
      9.72,
      10.3,
      z - 0.32,
      z - 0.42,
      shade,
    )
    backedPane(s * 2.94, 9.82, z - 0.3, 1.18, 0.38, 0.03, 0x2b2a28)
    span(2.3, o, 9.6, 9.8, z - 0.05)
    span(3.53, o, 9.8, 10.22, z - 0.05)
    span(2.3, o, 10.22, sill, z - 0.05)
    span(2.3, o, 10.34, sill, z - 0.015)
  }
  block(notch.left, notch.right, 9.6, notch.sill, z - 0.06, in_, face)
  // Name panel with its sunk letters and the device at each end.
  block(-2.35, 2.37, 9.88, 10.75, z + 0.07, z - 0.1, cap)
  inscribe('belgique', belgique, 0.02, 10.205, z + 0.071)
  // The ground behind the figures is almost black in both plates.
  block(-o, o, notch.sill, head + 0.4, in_ + 0.03, in_ - 0.05, ground)
  block(-4.4, 4.4, head, 12.95, z - 0.42, in_ - 0.02, bed)
  dentils(-3.7, 3.68, 11, 0.35, 12.58, 0.21, z - 0.2, 0.5)
  block(-4.4, 4.4, 12.92, 13.17, z + 0.62, in_, face)
  block(-4.46, 4.46, 13.12, 13.2, z + 0.68, z - 0.1, cap)
}

// One long side, x running from one corner to the other.
function sideWall() {
  const { sill, head } = opening
  const at = (z: number) => front - z
  let last = 0
  for (const [a, b] of [...sideOpenings, [back, back]]) {
    block(last, at(a), 9.6, 12.92, 0, -recess, face)
    if (a === back) break
    block(at(a), at(b), 10.72, sill, 0, -recess, face)
    // A lower row of small openings holds ornament that no plate shows clearly.
    block(at(a), at(b), 9.6, 9.98, 0, -recess, face)
    block(at(a), at(b), 9.98, 10.72, -0.28, -recess, bed)
    block(at(a), at(b), sill, head + 0.4, -recess + 0.03, -recess - 0.05, ground)
    block(at(a), at(b), head, 12.95, -0.42, -recess - 0.02, bed)
    const long = at(b) - at(a),
      n = Math.max(2, Math.round(long / 0.72))
    dentils(at(a) + 0.3, at(b) - 0.3, n, 0.34, 12.58, 0.21, -0.2, 0.5)
    last = at(b)
  }
  // This cornice runs on past both corners.
  block(-0.02, deep + 0.02, 12.9, 13.17, 0.62, -recess, face)
  block(-0.06, deep + 0.06, 13.12, 13.2, 0.68, -0.1, cap)
}

// Recessed upper stages, each with its own slab, and the low gilded dome.
// Every edge here was solved from plate 85 and A47136S together: the plate
// alone made this part a metre too low, because it stands so far back.
const gilt = 0x8c7647
function crown() {
  const z = middle - 0.8
  const lower = -4.9,
    upper = -6.2
  // Lower stage with a row of blocks under its slab, on the front.
  box(0, 13.18, z, 7.4, 0.95, 2 * (lower - 0.35 - z), face)
  dentils(-2.86, 2.86, 11, 0.42, 14.06, 0.2, lower - 0.2, 0.42)
  box(0, 14.33, lower - 0.75, 6.36, 0.28, 1.5, face)
  box(0, 14.59, lower - 0.73, 6.44, 0.05, 1.54, cap)
  // Upper stage: slots in threes on the front and both sides.
  box(0, 13.18, z, 6, 2.62, 2 * (upper - z), face)
  const slots = (y: number, out: number, wide: number[], step: number) => {
    wide.forEach((w, i) => {
      const x = (i - 1) * step
      backedPane(x, y, out + 0.01, w, 0.25, 0.04, 0x23211f)
      box(x, y - 0.06, out + 0.03, w + 0.1, 0.06, 0.1, cap)
    })
  }
  group(0, 0, upper, 0, () => {
    slots(14.98, 0, [0.8, 1.08, 0.82], 1.32)
    for (const s of both) backedPane(s * 2.5, 15.46, 0.01, 0.36, 0.15, 0.04, 0x23211f)
  })
  for (const s of both)
    group(s * 3, 0, z, -90 * s, () => {
      slots(15.24, 0, [1, 1.95, 1.4], 1.75)
      // This slab sits higher than the one on the front.
      box(0, 14.92, 0.06, 5.2, 0.27, 0.62, face)
      dentils(-2.4, 2.4, 9, 0.3, 14.62, 0.2, 0.05, 0.36)
      box(0, 15.8, 0.1, 6.3, 0.22, 0.62, face)
      box(0, 16, 0.02, 6.2, 0.45, 0.6, face)
      // A low block closes the parapet at its far end.
      box(-s * 2.75, 16.4, -0.2, 0.62, 0.34, 0.5, cap)
    })
  // The front slab bows out before the dome.
  relief('belgian-bow', bow, 0, 15.62, z, 1, 0.5, 1, face)
  relief('belgian-bow', bow, 0, 16.1, z, 1, 0.06, 1, cap)
  for (const s of both) {
    // Corner piers with three hung blocks, one above the other.
    const x = s * 3.68
    box(x, 13.18, -5.15, 0.6, 2.1, 1.6, face)
    for (const [y, h, out] of [
      [13.62, 0.5, 0.06],
      [14.16, 0.42, 0.12],
      [14.62, 0.62, 0.18],
    ])
      box(x, y, -4.35, 0.66, h, 0.2 + 2 * out, y > 14.5 ? cap : face)
    box(s * 3.12, 13.18, -5.7, 0.5, 2.3, 1, face)
    // Stepped blocks beside the dome, with one dark coffer each.
    box(s * 2.5, 15.8, upper - 0.4, 1.06, 0.42, 0.8, face)
    box(s * 2.44, 16.22, upper - 0.42, 0.62, 0.34, 0.6, shade)
    box(s * 2.95, 15.8, upper - 0.5, 0.34, 0.86, 0.8, face)
    box(s * 2.62, 15.86, upper + 0.02, 0.86, 0.06, 0.12, bed)
  }
  box(0, 15.8, z, 6, 0.25, 2 * (upper - z), 0x8d877b)
  relief('belgian-dome', dome, 0, 16.02, z - 0.35, 1.08, 1.06, 1.08, gilt)
}
// Half a drum's rim, cut straight where it meets the wall.
const bow = () => {
  const r = 3.62,
    a = 0.54
  const shape = new T.Shape()
  shape.absarc(0, 0, r, Math.PI / 2 - a, Math.PI / 2 + a, false)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 28 })
  // Drawn flat, then laid down with its arc towards the avenue (+z).
  g.rotateX(Math.PI / 2).translate(0, 1, 0)
  return g
}
// The rim carries a garland. Both plates show its rhythm of leaves and round
// flowers, about ten pixels high, so the single shapes are inferred.
const dome = () => {
  const around = 288,
    up = 34,
    r = 2.16
  const profile = (t: number): [number, number] =>
    t < 0.12
      ? [r + 0.34 - 2.4 * t, 0.9 * t]
      : t < 0.6
        ? [r + 0.05 - 0.28 * ((t - 0.12) / 0.48) ** 2, 0.11 + 1.25 * (t - 0.12)]
        : [
            (r - 0.23) * Math.cos(((t - 0.6) / 0.4) * 1.571),
            0.71 + 0.95 * Math.sin(((t - 0.6) / 0.4) * 1.571),
          ]
  const g = new T.PlaneGeometry(1, 1, around, up)
  const at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + 0.5,
      t = at.getY(i) + 0.5
    let [rad, y] = profile(t)
    if (t > 0.12 && t < 0.6) {
      const v = ((t - 0.36) / 0.24) * 1.15,
        k = u * 32
      // A round flower, then a pair of leaves on the hanging swag.
      const p = k - Math.floor(k) - 0.5,
        sag = 0.45 * Math.cos(p * 6.283)
      const flower = Math.max(0, 1 - ((p * 3.6) ** 2 + ((v + 0.35) * 1.5) ** 2))
      const q = Math.abs(p) - 0.33
      const leaf = Math.max(0, 1 - ((q * 7 + v * 0.8) ** 2 + ((v - sag * 0.3) * 1.25) ** 2))
      rad += 0.11 * Math.sqrt(flower) + 0.085 * Math.sqrt(leaf)
      if (Math.abs(v) > 1.02) rad += 0.05
    }
    const a = u * 2 * Math.PI
    at.setXYZ(i, -rad * Math.sin(a), y, rad * Math.cos(a))
  }
  g.computeVertexNormals()
  return g
}

export function belgianCrown() {
  // Solid hall below the openings, then a core set back behind them.
  // Its front leaves room for the porch of belgium.ts.
  block(-half, half, 0, 9.6, front - 3.6, back, face)
  // A dark lobby lies behind the porch. Its inner doors are inferred.
  block(-half, half, 7.3, 9.6, front - 1.23, front - 3.6, face)
  for (const s of both)
    block(
      Math.min(s * 4.6, s * half),
      Math.max(s * 4.6, s * half),
      0,
      7.3,
      front - 1.23,
      front - 3.6,
      face,
    )
  block(-4.6, 4.6, 0, 7.3, front - 3.5, front - 3.62, 0x191817)
  for (const x of [-3.1, 0, 3.1])
    for (const s of both) {
      block(x + s * 0.44 - 0.36, x + s * 0.44 + 0.36, 0.95, 3.5, front - 3.44, front - 3.52, 0x2a2119)
      backedPane(x + s * 0.44, 1.9, front - 3.43, 0.46, 1.3, 0.03, 0x100f0d)
    }
  block(-half, half, 8.68, 9.6, front, front - 1.23, face)
  for (const s of both)
    block(Math.min(s * 4.8, s * half), Math.max(s * 4.8, s * half), 0, 8.68, front, front - 1.23, face)
  block(-half + recess, half - recess, 9.6, 13.18, front - recess, back + recess, face)
  block(-half, half, 9.6, 13.18, back + recess, back, face)
  frontWall()
  for (const s of both)
    group(s * half, 0, front, s * -90, () => {
      // The bays repeat in reverse, so the wall can start from either end.
      group(s < 0 ? -deep : 0, 0, 0, 0, sideWall)
    })
  block(-half, half, 13.12, 13.2, front - 0.1, back, cap)
  crown()
}

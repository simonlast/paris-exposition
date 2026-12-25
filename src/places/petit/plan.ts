import type { Point } from '../italy/mould.ts'

// The avenue front of the Petit Palais. x runs along the front towards the
// Seine, z out over the avenue, both from the middle of the dome.
//
// Plan: Girault's ground floor plan with its scale bar. Heights: his square-on
// album photographs of about 1900, scaled by the laser survey and the ridge at
// 21.3 m on the national map. See research/petit-palais.md.
export const site = { x: 55.9, z: -268, bearing: 90 }
export const level = {
  plinth: 1.13,
  gate: 3.7,
  string: 4.2,
  key: 4.32,
  sill: 4.85,
  block: 6,
  base: 6.43,
  capital: 13.95,
  architrave: 14.65,
  frieze: 15.25,
  dentil: 16.08,
  cornice: 17.1,
  parapet: 18.07,
  coping: 19,
  post: 19.3,
}
export const order = { foot: 0.56, neck: 0.49 }
export const wing = {
  first: 13,
  bay: 3.75,
  bays: 9,
  column: 8.63,
  wall: 8,
  glass: 7.05,
  face: 9.15,
  foot: 9.4,
}
export const pavilion = {
  axis: 54.7,
  half: 7.2,
  front: 11,
  step: 11.6,
  breast: 5.45,
  back: -11.9,
  turn: 10.5,
  bow: 2.5,
}
export const porch = { side: 10.35, block: 9.65, front: 15.35, shoulder: 14.5, column: 14.8 }
export const arch = { y: 16.4, cornice: 8, soffit: 7.05, plain: 6.55, band: 5.56, wall: 4.75 }
export const gate = { half: 3.36, impost: 12.4, z: 10.5 }

// The bowed end of a pavilion: radius of its wall and the middle of the curve,
// measured from the pavilion's own axis.
const { turn, bow, half } = pavilion
export const bowRadius = (turn * turn + bow * bow) / (2 * bow)
export const bowCentre = half + bow - bowRadius
const bend = Math.asin(turn / bowRadius)
export const bowed = (s: number, out = 0, n = 18): Point[] =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    // From the back forwards on the left, and round the other way on the right.
    const a = bend * ((2 * i) / n - 1) * -s
    const r = bowRadius + out
    return [s * (pavilion.axis + bowCentre + r * Math.cos(a)), r * Math.sin(a)]
  })
// The quarter hollow between a wing and the porch.
export const hollow = (s: number, z: number, n = 8): Point[] => {
  const r = 2.3
  return Array.from({ length: n + 1 }, (_, i): Point => {
    const a = (Math.PI / 2) * (s < 0 ? i / n : 1 - i / n)
    return [s * (porch.side + r - r * Math.sin(a)), z + r - r * Math.cos(a)]
  })
}
// One line round the whole front at a given face of the wings, left to right.
export function sweep(wingFace: number, proud = 0): Point[] {
  const { axis, half, front, step, breast, back } = pavilion
  const { side, block, front: face, shoulder } = porch
  const left: Point[] = [
    [-axis - half - proud, back],
    ...bowed(-1, proud),
    [-axis - half - proud, front + proud],
    [-axis - breast - proud, front + proud],
    [-axis - breast - proud, step + proud],
    [-axis + breast + proud, step + proud],
    [-axis + breast + proud, front + proud],
    [-axis + half + proud, front + proud],
    [-axis + half + proud, wingFace],
    ...hollow(-1, wingFace).map(([x, z]): Point => [x - proud, z]),
    [-side - proud, shoulder + proud],
    [-block - proud, shoulder + proud],
    [-block - proud, face + proud],
  ]
  return left
}
export const mirror = (path: Point[]): Point[] => path.map(([x, z]): Point => [-x, z]).reverse()

// The arched pediment over each bowed end, in the plane of its chord.
export const pediment = {
  // Middle of the arch and radius of its outer edge.
  y: 17.56,
  r: 4.28,
  from: 0.862,
  to: 1.4,
  // The carved field: its foot, and how far it lies behind the posts.
  foot: 17.64,
  sunk: 0.32,
}

// Where a visitor can go. The steps up to the shut gate can be climbed.
export const stairs = {
  rise: 0.161,
  apron: 5,
  tread: 0.36,
  // The lower steps: half their width, the line of their front and its bow.
  low: { half: 12.1, front: 21.1, chord: 8.5, bulge: 3.9 },
  // The flight, from its foot to the sill of the gate.
  foot: 19,
  long: 7,
  wide: 7.05,
  narrows: 3.55,
}
export const pedestal = { x: 8.05, z: 17.5, half: 1.67, deep: 1.32 }
const local = (x: number, z: number): Point => [Math.abs(z - site.z), site.x - x]
export function petitHeight(x: number, z: number) {
  const [u, v] = local(x, z)
  const { rise, apron, tread, low, foot, long, wide } = stairs
  if (u > low.half || v > low.front + low.bulge || v < 9) return 0
  const swell = u < low.chord ? low.bulge * (1 - (u / low.chord) ** 2) : 0
  const base =
    rise *
    Math.max(0, Math.min(apron, (low.front + swell - v) / tread + 0.5, (low.half - u) / tread + 0.5))
  const t = (foot + 1.2 * Math.max(0, 1 - (u / wide) ** 2) - v) / long
  if (t <= 0 || u > wide - stairs.narrows * Math.min(1, t)) return base
  return base + (level.gate - rise * apron) * Math.min(1, t)
}
export function petitHit(x: number, z: number, r: number) {
  const [u, v] = local(x, z)
  if (v > 22 || v < 0) return false
  if (Math.abs(u - pedestal.x) < pedestal.half + r && Math.abs(v - pedestal.z) < pedestal.deep + r)
    return true
  if (Math.abs(u - pavilion.axis) < pavilion.half + r) return v < pavilion.step + 0.5 + r
  if (u > 10.8 + r) return v < wing.foot + 0.1 + r
  // The foot of the porch steps in towards the gate.
  const way = v > 15.8 + r ? 99 : v > 14.5 ? 6 : v > 13.5 ? 5 : v > 13 ? 4.2 : 3
  return v < 12.2 + r || u > way - r
}

// Slates of the corner domes, foot to platform.
// Rows are [half across, half along the front, height].
export const slopes: [number, number, number][] = [
  [10, 7.0, 18.2],
  [9.95, 7.0, 20.6],
  [9.6, 6.92, 22.4],
  [9.05, 6.6, 24.1],
  [8.1, 5.85, 25.6],
  [7, 4.8, 26.8],
  [6, 3.8, 27.5],
  [5.5, 3.25, 27.75],
]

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
export const wing = { first: 13, bay: 3.75, bays: 9, column: 8.63, wall: 8, glass: 7.05, face: 9.15, foot: 9.4 }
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

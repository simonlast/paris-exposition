import type { P } from '../outer/alsace.ts'

// The bazaar of the Magasins réunis, B 120 on plate IX, in metres of that plate. Notice 00159188
// of the ministry's photo library shows its street corner. The camera was solved against plate IX
// and the larger village plan, which draws the three show windows; most edges then fall within a
// pixel, about 3 cm. The building is a corner cut at 45 degrees, with a stepped upper floor.
//
// The street wall starts at the clog-maker's house. s runs along it to the cut corner and `out`
// stands off it. The river wall leaves the other side of the cut at a right angle, as t.
export const start: P = [52.9, 14]
export const street = { bearing: 145.5, long: 6.7 }
export const cut = { turn: -43, wide: 2.46 }
export const river = { turn: -90, long: 3 }
const rad = Math.PI / 180
type Line = { from: P; bearing: number }
const on =
  ({ from, bearing }: Line) =>
  (x: number, out = 0): P => {
    const [c, s] = [Math.cos(bearing * rad), Math.sin(bearing * rad)]
    return [from[0] + x * c - out * s, from[1] + x * s + out * c]
  }
export const streetLine: Line = { from: start, bearing: street.bearing }
export const alongStreet = on(streetLine)
export const cutLine: Line = { from: alongStreet(street.long), bearing: street.bearing + cut.turn }
export const alongCut = on(cutLine)
export const riverLine: Line = { from: alongCut(cut.wide), bearing: street.bearing + river.turn }
export const alongRiver = on(riverLine)

// The upper floor steps out in two teeth over the street and, as a mirror image, one towards the
// river. Each is a face turned 25 degrees from the wall below it.
export const tooth = { turn: 25, long: 1.72, high: 0.727 }
export const teeth = [2.02, 3.88] as const
const toothLine = (s: number): Line => ({
  from: alongStreet(s, tooth.high + (s < 3 ? 0.1 : -0.04)),
  bearing: street.bearing - tooth.turn,
})
export const toothLines = teeth.map(toothLine)
export const mirrored: Line = { from: alongRiver(1.26, -0.04), bearing: riverLine.bearing + tooth.turn }
// The wall with the name, set back behind the balcony over the door.
export const nameLine: Line = { from: on(toothLines[1])(tooth.long), bearing: cutLine.bearing }
export const nameWide = Math.hypot(
  mirrored.from[0] - nameLine.from[0],
  mirrored.from[1] - nameLine.from[1],
)
export const heights = {
  plinth: 0.65,
  head: 2.66,
  string: [2.66, 3.02],
  frieze: [3.05, 3.68],
  bay: 3.73,
  lip: 4.86,
  eave: 6.58,
  terrace: 7.06,
  rail: 7.98,
  attic: 9.45,
  skirt: 9.9,
  top: 10.42,
} as const
export const sides = { corner: alongRiver(river.long) }
// The back is in no photograph. Its outline is the plan's.
export const back: readonly P[] = [
  sides.corner,
  [51.6, 22.5],
  [51.9, 21.3],
  [54.4, 21.3],
  [54.4, 15.8],
  start,
]
const L = tooth.long
export const upper: readonly P[] = [
  start,
  alongStreet(2.1),
  toothLines[0].from,
  on(toothLines[0])(L),
  toothLines[1].from,
  nameLine.from,
  mirrored.from,
  on(mirrored)(L),
  ...back.slice(0, -1),
]
// The top floor stands back from the terrace, square to the cut corner.
export const attic: readonly P[] = [
  alongStreet(0.02, 0.14),
  alongStreet(1.61, 0.14),
  alongStreet(5.74, -3.71),
  [54.35, 20.45],
  [54.35, 15.85],
]
export const ground: readonly P[] = [
  start,
  alongStreet(street.long),
  alongCut(cut.wide),
  ...back.slice(0, -1),
]

export function bazarHit(x: number, z: number, pad: number) {
  if (x < 45 || x > 55 || z < 13 || z > 24) return false
  let odd = false,
    near = false
  ground.forEach(([a, b], i) => {
    const [c, d] = ground[(i + 1) % ground.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
    const [u, v] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    near ||= Math.hypot(x - a - u * t, z - b - v * t) < pad
  })
  return odd || near
}

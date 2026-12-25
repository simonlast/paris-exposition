import type { BufferGeometry } from 'three'
import { fuse, painted } from '../southKit.ts'
import { poly, rect, type Form, type Pt } from './pen.ts'
import { roman } from './roman.ts'
import { solid } from './solid.ts'
import { strip } from './sticks.ts'

// The two plaques of the diamond cutters' pavilion and the plate by its door,
// all read from A47963. Metres. The plaques are placed from the middle of the
// face, 1925 on four sides and the monogram SD on the other four.
const low = 3.84,
  tan = 0xe4d9bf,
  cut = 0x2d2822
const outline: Pt[] = [
  [-0.09, low + 0.68],
  [-0.18, low + 0.5],
  [-0.18, low + 0.2],
  [-0.09, low],
  [0.09, low],
  [0.18, low + 0.2],
  [0.18, low + 0.5],
  [0.09, low + 0.68],
]
// Turn pixels of an enlarged crop into metres. y runs down in the plate.
const from =
  (x: number, foot: number, scale: number) =>
  (...p: number[][]): Pt[] =>
    p.map(([u, v]) => [(u - x) / scale, low + (foot - v) / scale])
// A curl from radius `r` to `end`, by angles in degrees, y down as in the plate.
const curl = (x: number, y: number, r: number, end: number, a: number, b: number) =>
  Array.from({ length: 37 }, (_, i) => {
    const t = i / 36,
      q = ((a + (b - a) * t) * Math.PI) / 180,
      s = r + (end - r) * t
    return [x + s * Math.cos(q), y + s * Math.sin(q)]
  })

const year = () => {
  const at = from(236, 675, 741)
  return [
    at([140, 334], [156, 327], [154, 400], [151, 480]),
    at(...curl(181, 364, 19, 19, 0, 360).map(([x, y]) => [x, 364 + (y - 364) * 2])),
    at([200, 356], [200, 385], [192, 430], [178, 480]),
    // The 2 begins and the 5 ends in a curl.
    at(...curl(236, 352, 6, 24, 120, 420), [256, 385], [240, 425], [222, 460]),
    at([222, 460], [240, 456], [266, 466]),
    at([336, 303], [318, 316], [302, 312], [293, 350], [287, 392]),
    at([287, 392], ...curl(307, 424, 32, 7, -120, 400)),
  ]
}
const monogram = () => {
  const at = from(702, 655, 819)
  return [
    at(...curl(714, 186, 5, 51, 90, 660)),
    at([640, 225], [662, 262], [755, 455], [777, 500], [784, 540], [775, 578], [748, 602]),
    at(...curl(708, 561, 54, 6, 40, 610)),
    at([692, 270], [785, 445]),
    at([692, 270], [735, 267], [775, 285], [803, 320], [817, 365], [810, 412], [785, 445]),
    at([640, 290], [612, 325], [602, 370], [610, 415], [632, 455], [665, 479], [700, 486], [735, 485]),
  ]
}
export function plaque(kind: 'year' | 'monogram', z: number): BufferGeometry {
  const rim = [...outline, outline[0]]
  const lines = (kind === 'year' ? year() : monogram()).flatMap((p) =>
    strip(p, kind === 'year' ? 0.0115 : 0.009),
  )
  const inside = rim.map(([x, y]): Pt => [x * 0.955, low + 0.34 + (y - low - 0.34) * 0.972])
  return fuse(
    painted(solid([poly(...outline)], z, z + 0.018), tan),
    // The line round the edge is the shade of a small step.
    painted(solid(strip(inside, 0.006), z + 0.017, z + 0.0188), cut),
    painted(solid(lines, z + 0.017, z + 0.0188), cut),
  )
}

export function exitPlate() {
  // A small white enamel plate, black Roman capitals.
  const half = 0.19
  const edges: [string, number, number][] = [
    ['S', -0.142, -0.103],
    ['O', -0.093, -0.041],
    ['R', -0.028, 0.02],
    ['T', 0.026, 0.071],
    ['I', 0.081, 0.093],
    ['E', 0.107, 0.145],
  ]
  const forms: Form[] = edges.flatMap(([c, a, b]) =>
    roman(c, a, b, -0.037, 0.037, { broad: 0.0125, thin: 0.0055, foot: 0.004 }),
  )
  return fuse(
    painted(solid([rect(-half, -0.075, half, 0.075)], 0, 0.006), 0xe9e5da),
    painted(solid(forms, 0.005, 0.0068), 0x1f1d1b),
  )
}

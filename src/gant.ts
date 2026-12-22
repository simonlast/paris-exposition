import { backedPane, beam, both, box, drum, group, oval, relief } from './kit.ts'
import {
  gantCorners,
  gantGlass,
  gantHood,
  gantPainting,
  gantPorch,
  gantProw,
  gantRoof,
  gantTile,
  roofHeight,
} from './gantFace.ts'
import type { Place } from './model.ts'
import { gantName, gantStair } from './signs/gant.ts'
import { inscribe } from './signs/relief.ts'

// A47967S, A47096S, A45593S and La Construction moderne, 4 Oct 1925.
// Long faces look across and away from the avenue. +Z is the rear stair.
// Both autochromes put the walls level with sunlit paving, so the coat is
// near white and only the shop panels hold a trace of buff.
const coffee = 0xe7e1d4,
  plaster = 0xece7dc,
  edge = 0xf4efe5,
  plasterShade = 0xcfc8ba
const ochre = 0xcdbb9a,
  goldLeaf = 0xdcc798,
  paint = 0x9a846e,
  joinery = 0x493c33,
  face = 0xf2ede2,
  coping = 0xb7ab95,
  bar = 0x6b6962

// Pressed tiles between the plinth and the coping. `columns` counts half tiles
// and `first` says whether the leftmost shows the left half.
function tiles(
  x: number,
  y: number,
  columns: number,
  rows: number,
  w: number,
  first = false,
  h = 0.598,
) {
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const left = (i % 2 === 0) === first
      relief(
        'gant-tile-' + left,
        () => gantTile(left),
        x + (i + 0.5) * w,
        y + j * h,
        0.003,
        w,
        h,
        1,
        face,
      )
    }
}

function caseFront(north: boolean) {
  // Thin step lips and gently splayed returns, with the two inner
  // rolls continuing down each side of a deeply recessed window.
  const sill = 0.82,
    head = 1.89
  box(0, 0, 0.264, 4.08, sill, 0.548, plaster)
  box(0, 0, 0.29, 4.123, 0.147, 0.556, plasterShade)
  for (const a of both) {
    box(a * 1.761, sill, 0.268, 0.57, 5.1, 0.552, coffee)
    box(a * 2.025, 0.08, 0.224, 0.25, 5.81, 0.562, coffee, -a * 20)
  }
  backedPane(0, sill, 0.117, 3, head - sill, 0.032, 0x574947)
  for (const a of both) box(a * 1.461, sill, 0.147, 0.041, head - sill, 0.045, goldLeaf)
  for (const y of [sill - 0.005, head - 0.032]) box(0, y, 0.148, 2.964, 0.04, 0.053, goldLeaf)
  box(0, sill, 0.309, 3, 0.034, 0.502, edge)
  box(0, head, 0.263, 3.12, 4.07, 0.549, coffee)
  box(0, 3.664, 0.264, 4.065, 2.259, 0.57, coffee)
  // Five groups of three shallow godrons. Preserve the coloured fields
  // and return the outer groups down the cheek of each display.
  for (let i = -2; i <= 2; i++) {
    const foot = Math.abs(i) === 2 ? sill : head + 0.015
    const x = i * 0.888
    box(x, foot, 0.541, 0.427, 3.672 - foot, 0.012, ochre)
    for (let j = -1; j <= 1; j++) box(x + j * 0.139, foot, 0.549, 0.111, 3.67 - foot, 0.048, coffee)
  }
  for (const [i, w] of [4.13, 3.18, 2.38, 1.62].entries()) {
    const y = 5.89 + i * 0.168
    box(0, y, 0.265, w, 0.178, 0.552, coffee)
    box(0, y + 0.156, 0.278, w + 0.042, 0.023, 0.578, ochre)
  }
  // Milk glass globes stand on the lower steps at the southern end. A47967S.
  for (const [step, u] of [
    [0, 1.82],
    [1, 1.32],
  ]) {
    const y = 6.068 + 0.168 * step
    drum(u, y, 0.33, 0.07, 0.03, ochre, 12)
    oval(u, y + 0.165, 0.33, 0.31, 0.31, 0.31, 0xf6f2e8)
  }
  inscribe('gant', gantName, 0, 3.846, 0.549, edge)
  relief(
    'gant-' + (north ? 'leap' : 'ridge'),
    () => gantPainting(north),
    0,
    3.987,
    0.554,
    1,
    1,
    1,
    paint,
  )
}

function rear() {
  // Four risers between octagonal dies. The temporary cord and the
  // dark doorway are legible in September, the gold inserts in June.
  for (let i = 0; i < 4; i++) {
    const d = 2.12 - i * 0.318
    box(0, i * 0.17, d / 2 - 0.014, 3.054, 0.17, d + 0.032, plasterShade)
  }
  for (const a of both) {
    drum(a * 1.707, 0, 1.892, 0.31, 0.848, plaster, 8)
    // Wall and coping run out to the prow and back.
    // Below the porch roof only the outer face shows.
    relief('gant-prow', gantProw(0, 0.97), a * 1.8, 4, 0, 1, 1, 1, plaster)
    relief('gant-prow-' + a, gantProw(0, 4, a), a * 1.8, 0, 0, 1, 1, 1, plaster)
    relief('gant-prow-cap', gantProw(0.035, 0.1), a * 1.8, 4.97, 0, 1, 1, 1, coping)
  }
  relief('gant-porch', gantPorch, 0, 0, 0, 1, 1, 1, edge)
  box(0, 0.679, 0.013, 1.014, 2.84, 0.057, joinery)
  relief('gant-corners', gantCorners, 0, 2.072, 0.059, 1, 1, 1, goldLeaf)
  backedPane(0, 0.704, 0.041, 0.896, 2.735, 0.027, 0x373133)
  for (const a of both) {
    box(a * 0.466, 0.679, 0.056, 0.018, 2.798, 0.027, goldLeaf)
    beam(0, 1.572, 0.214, a * 0.484, 1.666, 0.223, 0.017, 0.018, ochre)
    box(a * 0.47, 1.636, 0.135, 0.024, 0.052, 0.185, ochre)
  }
  for (const y of [0.686, 3.439]) box(0, y, 0.062, 0.954, 0.025, 0.019, goldLeaf)
}

function entrance() {
  // The other entrance has a square case on the central trumeau, an
  // open stair to either side and a shallow curved hood.
  box(0, 0, 0.655, 2.33, 0.842, 1.32, plaster)
  box(0, 0.837, 0.479, 2.322, 2.906, 0.976, coffee)
  backedPane(0, 0.838, 1.011, 1.075, 1.001, 0.102, 0x564536)
  for (const a of both) {
    box(a * 0.858, 0.838, 1.118, 0.65, 2.838, 0.372, coffee)
    box(a * 0.559, 0.834, 1.075, 0.053, 1.039, 0.162, ochre)
    const x = a * 2.339
    box(x, 0.48, 0.012, 2.742, 3.305, 0.048, joinery)
    for (const b of both) {
      backedPane(x + b * 0.549, 0.681, 0.038, 1.028, 2.882, 0.026, 0x49443b)
      box(x + b * 0.036, 0.681, 0.049, 0.017, 2.915, 0.027, ochre)
    }
    for (let j = 0; j < 4; j++) {
      const d = 1.895 - 0.279 * j
      box(x, j * 0.17, d / 2 - 0.015, 2.322, 0.17, d + 0.038, plasterShade)
    }
    box(a * 3.777, 0.005, 0.217, 0.602, 3.85, 0.487, plaster)
  }
  box(0, 1.836, 1.111, 1.176, 1.863, 0.397, coffee)
  for (let i = -4; i <= 4; i++) box(i * 0.24, 1.86, 1.313, 0.194, 1.27, 0.067, plaster)
  inscribe('gant-stair', gantStair, 0, 3.363, 1.303, edge)
  // One continuous curved soffit and a narrow lip. Leave the slots
  // between the eleven parapet blocks open, as in the avenue oblique.
  relief('gant-hood', gantHood, 0, 3.635, 0, 1, 0.342, 1, coffee)
  relief('gant-hood', gantHood, 0, 3.644, 0.029, 1.005, 0.063, 1.007, ochre)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.138
    box(
      5.782 * Math.sin(a),
      3.965,
      5.782 * Math.cos(a) - 4.08,
      0.735,
      0.764,
      0.339,
      coffee,
      (-a * 180) / Math.PI,
    )
  }
}

export function gant(p: Place) {
  const west = p.w / 2,
    end = p.d / 2
  box(0, 0, 0, p.w, p.h, p.d, plaster)
  box(0, 0.006, 0, p.w + 0.065, 0.179, p.d + 0.065, plasterShade)
  // The coping passes over the tiles but not over the porch.
  box(0, 4.97, -0.1, p.w + 0.09, 0.1, p.d - 0.11, coping)
  for (const a of both) box(a * (west - 0.62), 4.97, end - 0.1, 1.33, 0.1, 0.29, coping)
  // Fit whole tiles between each projecting bay and the corner.
  const side = (end - 5.06) / 6,
    margin = (west - 2.78) / 4
  for (const a of both)
    group(-a * west, 0, 0, 90 * a, () => {
      tiles(-end, 0.185, 6, 8, side)
      tiles(-0.86, 0.185, 5, 8, 0.344)
      tiles(end - 6 * side, 0.185, 6, 8, side)
      for (const b of both) group(b * 2.943, 0, 0, 0, () => caseFront(b * a < 0))
    })
  roof(p.h)
  group(0, 0, end, 0, () => {
    rear()
    tiles(-west, 0.185, 4, 8, margin)
    tiles(2.78, 0.185, 4, 8, margin)
    tiles(-1.45, 0.68, 3, 6, 0.314)
    tiles(0.508, 0.68, 3, 6, 0.314)
  })
  group(0, 0, -end, 180, entrance)
}
// The aerial oblique A-144_0025 looks straight down on it: a glass roof hipped
// at both ends, inside a plain parapet. A45593S and A47096S see its bars rise
// above the garden wall, about 55 cm apart, and give the height of the ridge.
function roof(eaves: number) {
  const { x: X, z: Z, ridge } = gantRoof
  relief('gant-glass', gantGlass, 0, eaves, 0, 1, 1, 1, 0xffffff)
  const strip = (x: number, z: number, u: number, v: number, w: number) => {
    const y = (a: number, b: number) => eaves + roofHeight(a, b) + 0.016
    beam(x, y(x, z), z, u, y(u, v), v, w, 0.03, bar)
  }
  const step = 0.56
  for (const a of both) {
    // On the hips each bar stops where the long side begins.
    for (let i = -6; i <= 6; i++) {
      const u = i * step,
        reach = (1 - Math.abs(u) / X) * (Z - ridge)
      strip(u, a * Z, u, a * (Z - reach), 0.024)
    }
    for (let i = -12; i <= 12; i++) {
      const v = i * step,
        reach = Math.min(1, (Z - Math.abs(v)) / (Z - ridge))
      strip(a * X, v, a * X * (1 - reach), v, 0.024)
    }
    for (const b of both) strip(a * X, b * Z, 0, b * ridge, 0.045)
    // One purlin halfway up.
    strip(-X / 2, (a * (Z + ridge)) / 2, X / 2, (a * (Z + ridge)) / 2, 0.016)
    strip((a * X) / 2, -(Z + ridge) / 2, (a * X) / 2, (Z + ridge) / 2, 0.016)
  }
  strip(0, -ridge, 0, ridge, 0.05)
}

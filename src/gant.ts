import { backedPane, beam, both, box, drum, group, relief } from './kit.ts'
import {
  gantCorners,
  gantHood,
  gantGable,
  gantLeaf,
  gantPainting,
  gantTile,
  gantTitle,
} from './gantFace.ts'
import type { Place } from './model.ts'

// A47967S, A47096S, A45593S and La Construction moderne, 4 Oct 1925.
// Long faces look across and away from the avenue. +Z is the rear stair.
// Both autochromes put the walls level with sunlit paving, so the coat is
// near white and only the shop panels hold a trace of buff.
const coffee = 0xe2d9c8,
  plaster = 0xece7dc,
  edge = 0xf4efe5,
  plasterShade = 0xcfc8ba
const ochre = 0xcdbb9a,
  goldLeaf = 0xdcc798,
  paint = 0x9a846e,
  joinery = 0x493c33,
  tileLine = 0xd8cfbe,
  leafShade = 0xb3a78f
function title(y: number, z: number, scale = 1) {
  relief('gant-title', gantTitle, 0, y, z + 0.009, scale, 1, 1, goldLeaf)
}

// Square pressed tiles between the plinth and the band, nine courses high.
// A47096S resolves the curl, its leaf and the open joints beside the door.
function tiles(x: number, y: number, columns: number, rows: number, w = 0.55, z = 0.004) {
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const left = i % 2 === 0
      const at = [x + i * w, y + j * 0.53, z, w, 0.53, 1] as const
      relief('gant-tile-' + left, () => gantTile(left), ...at, tileLine)
      relief('gant-leaf-' + left, () => gantLeaf(left), ...at, leafShade)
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
  title(3.846, 0.549)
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
    box(a * 2.113, 0, 0.226, 1.248, 4.956, 0.475, plaster)
    box(a * 2.113, 4.95, 0.235, 1.302, 0.065, 0.529, ochre)
    box(a * 1.66, 0, 0.502, 0.414, 3.597, 1.031, edge)
    // Clipped shoulders of the porch and its two supporting cheeks.
    beam(a * 1.503, 3.46, 0.489, a * 0.908, 4.067, 0.489, 1.068, 0.326, edge)
  }
  box(0, 3.933, 0.493, 1.997, 0.327, 1.045, edge)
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
  title(3.363, 1.303, 0.669)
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
  box(0, 5.015, 0, p.w + 0.022, p.h - 5.017, p.d + 0.022, coffee)
  box(0, 4.981, 0, p.w + 0.037, 0.043, p.d + 0.033, ochre)
  for (const a of both)
    relief(
      'gant-gable',
      gantGable,
      0,
      p.h - 0.03,
      a * (end - 0.024),
      west,
      0.541,
      1,
      a > 0 ? coffee : plaster,
      a > 0 ? 0 : 180,
    )
  // Fit whole tiles between each projecting bay and the corner.
  const side = (end - 5.06) / 3,
    rearTile = (west - 2.765) / 2
  const slope = Math.atan2(0.53, west)
  for (const a of both) {
    box(
      (a * west) / 2,
      p.h + 0.206,
      0,
      Math.hypot(west, 0.53) + 0.012,
      0.094,
      p.d - 0.039,
      0x9f9e91,
      0,
      0,
      -a * slope,
    )
    for (let i = -8; i <= 8; i++)
      beam(0, p.h + 0.558, i * 0.854, a * west, p.h + 0.028, i * 0.854, 0.028, 0.038, joinery)
    group(-a * west, 0, 0, 90 * a, () => {
      tiles(-end + 0.02, 0.19, 3, 9, side)
      tiles(-0.825, 0.19, 3, 9)
      tiles(end - 0.02 - 3 * side, 0.19, 3, 9, side)
      for (const b of both) group(b * 2.943, 0, 0, 0, () => caseFront(b * a < 0))
    })
  }
  group(0, 0, end, 0, () => {
    rear()
    tiles(0.02 - west, 0.19, 2, 9, rearTile)
    tiles(2.745, 0.19, 2, 9, rearTile)
    tiles(-1.45, 0.72, 2, 5, 0.465)
    tiles(0.52, 0.72, 2, 5, 0.465)
  })
  group(0, 0, -end, 180, entrance)
}

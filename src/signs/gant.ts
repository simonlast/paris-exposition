import { block, type Cut } from './block.ts'
import { rect, shift, type Form } from './pen.ts'
import type { Sign } from './relief.ts'

// PAVILLON DU GANT, thin square letters that stand well off the plaster and
// throw a dark edge. Edges from A47968S, heights from A47967S. The two L
// are bare uprights, taller than the rest.
const edges: [string, number, number][] = [
  ['P', -1.535, -1.405],
  ['A', -1.355, -1.195],
  ['V', -1.215, -1.06],
  ['I', -1.03, -0.995],
  ['L', -0.932, -0.897],
  ['L', -0.835, -0.8],
  ['O', -0.755, -0.615],
  ['N', -0.51, -0.37],
  ['D', -0.11, 0.03],
  ['U', 0.135, 0.285],
  ['G', 0.585, 0.755],
  ['A', 0.865, 1.035],
  ['N', 1.12, 1.27],
  ['T', 1.36, 1.525],
]
const cut: Cut = {
  s: 0.023,
  t: 0.021,
  corner: 0.02,
  own: {
    L: (_w, h, s) => [rect(0, 0, s, h * 1.5)],
    U: (w, h, s, t) => [rect(0, 0, s, h), rect(w - s, 0, w, h), rect(0, 0, w, t)],
    G: (w, h, s, t) => [
      rect(0, 0, s, h),
      rect(0, 0, w, t),
      rect(0, h - t, w, h),
      rect(w - s, 0, w, h * 0.52),
      rect(w * 0.52, h * 0.52 - t, w, h * 0.52),
    ],
  },
}
const name = (): Form[] => edges.flatMap(([c, l, r]) => block(c, l, r, -0.1, 0.18, cut))
export const gantName = (): Sign => ({ forms: name(), depth: 0.014 })
// Over the stair the same line is narrower. Its size is inferred.
export const gantStair = (): Sign => ({ forms: shift(name(), 0, 0, 0.669, 1), depth: 0.014 })

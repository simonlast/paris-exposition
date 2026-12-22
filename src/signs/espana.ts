import { setLine } from './block.ts'
import { roman } from './roman.ts'
import { arc, line, poly, rect, type Form, type Pt } from './pen.ts'

// ESPAÑA over the porch of the Spanish pavilion, every edge from A45542S with the camera taken
// out. Metres from the axis of the porch, foot of the letters at zero.
const stem = 0.036
const foot = -0.004
const top = 0.262

// A pointed A with its bar low down.
function a(l: number, r: number): Form[] {
  const mid = (l + r) / 2,
    w = 0.042,
    tip = 0.014,
    // Half the width inside the legs at a height.
    inside = (y: number) => ((r - l) / 2 - w) * (1 - (y - foot) / (top - foot - 0.07))
  return [
    poly(
      [l, foot],
      [l + w, foot],
      [mid, top - 0.07],
      [r - w, foot],
      [r, foot],
      [mid + tip, top],
      [mid - tip, top],
    ),
    rect(mid - inside(0.02) - 0.01, 0.022, mid + inside(0.02) + 0.01, 0.062),
  ]
}
function smooth(knots: Pt[], steps: number): Pt[] {
  const at = (i: number) => knots[Math.min(knots.length - 1, Math.max(0, i))]
  const out: Pt[] = []
  for (let i = 0; i < knots.length - 1; i++)
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const go = (k: 0 | 1) =>
        q[k] +
        0.5 *
          t *
          (r[k] -
            p[k] +
            t * (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k] + t * (3 * (q[k] - r[k]) + s[k] - p[k])))
      out.push([go(0), go(1)])
    }
  return [...out, knots[knots.length - 1]]
}

export function espana(): Form[] {
  return [
    // E: three heavy bars, the middle one high and short.
    rect(-0.7, foot, -0.7 + stem, top + 0.006),
    rect(-0.7, 0.218, -0.535, top + 0.006),
    rect(-0.7, 0.142, -0.553, 0.192),
    rect(-0.7, foot, -0.537, 0.046),
    // S: a long slant between two curls, joined to the P.
    line(
      smooth(
        [
          [-0.436, 0.074],
          [-0.456, 0.1],
          [-0.486, 0.092],
          [-0.504, 0.06],
          [-0.49, 0.026],
          [-0.455, 0.012],
          [-0.412, 0.026],
          [-0.38, 0.075],
          [-0.35, 0.146],
          [-0.315, 0.216],
          [-0.27, 0.244],
          [-0.234, 0.226],
          [-0.238, 0.196],
          [-0.264, 0.186],
        ],
        5,
      ),
      stem,
    ),
    // P: a wide bowl that comes a third of the way up from the foot.
    rect(-0.205, foot - 0.008, -0.205 + stem, top),
    [
      [[-0.205, 0.086], [-0.11, 0.086], ...arc(-0.11, 0.174, 0.07, 0.088, -90, 90, 20), [-0.205, top]],
      [[-0.169, 0.216], ...arc(-0.112, 0.174, 0.034, 0.042, 90, -90, 16), [-0.169, 0.132]],
    ],
    ...a(-0.09, 0.172),
    // N, with a straight bar for its tilde.
    rect(0.212, foot, 0.212 + stem, top),
    rect(0.396, foot, 0.396 + stem, top),
    poly([0.212, top], [0.258, top], [0.432, foot], [0.386, foot]),
    rect(0.196, 0.293, 0.43, 0.343),
    ...a(0.45, 0.714),
  ]
}

// BRAVO, ARQUITECTO, MADRID, about the middle of the lines. BRAVO, the last letters of the second
// line and MADRID are read from the museum's large copy of A45542S; the column hides anything
// that stood before them.
export function bravo(): Form[] {
  const cut = { broad: 0.011, thin: 0.005, foot: 0.003 }
  const edges: [string, number, number][] = [
    ['B', -0.135, -0.093],
    ['R', -0.08, -0.028],
    ['A', -0.028, 0.03],
    ['V', 0.026, 0.082],
    ['O', 0.08, 0.135],
  ]
  return [
    ...edges.flatMap(([c, l, r]) => roman(c, l, r, 0.116, 0.226, cut)),
    ...setLine('ARQUITECTO', -0.135, 0.13, 0.05, 0.034, { s: 0.0055 }, 0.25),
    ...setLine('MADRID', -0.115, 0.13, -0.022, 0.042, { s: 0.0075 }, 0.25),
  ]
}

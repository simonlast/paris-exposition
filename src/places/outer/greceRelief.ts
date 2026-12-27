import { Color, Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The seated woman on the stair wall of the Greek house, carved in low relief. Every outline is
// measured on A45553 laid flat: x runs to the west from the middle of the panel, y up from the
// top of its ledge. She sits on a block, wrapped in a mantle that falls from the head down the
// back in one line, with her hands before her above the knee and the skirt hanging to the feet.
// The plate shows no features in the shaded face, so it is left as a plain bowed form. The run of
// the smaller folds is inferred.
type Joint = readonly [x: number, y: number, r: number]
type Line = readonly (readonly [number, number])[]

// Distance to a chain of discs, in parts of the radius there. Under 1 is inside.
function chain(joints: readonly Joint[], x: number, y: number) {
  let best = Infinity,
    round = 0.05
  for (let i = 1; i < joints.length; i++) {
    const [a, b, r] = joints[i - 1],
      [c, d, s] = joints[i]
    const long = (c - a) ** 2 + (d - b) ** 2
    const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / long))
    const own = r + (s - r) * t
    const far = Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t) / own
    if (far < best) [best, round] = [far, own]
  }
  return [best, round] as const
}
// A rounded limb that rises `tall` from the ground. Outside its edge it falls away below zero,
// so that the wall cuts it off along a clean line.
const limb =
  (joints: readonly Joint[], tall: number, from = 0) =>
  (x: number, y: number) => {
    const [t, r] = chain(joints, x, y)
    return t < 1 ? from + tall * Math.sqrt(1 - t ** 2.4) : from - (t - 1) * r * 5
  }
// A flat piece with straight sides and a narrow arris.
const block = (l: number, b: number, r: number, t: number, tall: number) => (x: number, y: number) => {
  const edge = Math.min(x - l, r - x, y - b, t - y)
  // Cut by hand: the faces are not quite true and the edges rubbed round.
  const wave = 0.0006 * Math.sin(17 * x + 9 * y) + 0.0005 * Math.sin(23 * y - 11 * x)
  return Math.min(tall + wave - 0.012 * Math.max(0, 1 - edge / 0.02) ** 2, (edge + wave) * 6)
}
const area = (line: Line, tall: number) => (x: number, y: number) => {
  let within = false,
    near = Infinity
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) within = !within
    const t = Math.min(
      1,
      Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
    )
    near = Math.min(near, Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t))
  })
  return within ? tall * Math.sqrt(1 - (1 - Math.min(1, near / 0.03)) ** 2) : -near * 5
}
const blend = (a: number, b: number, soft: number) => {
  const h = Math.max(0, soft - Math.abs(a - b)) / soft
  return Math.max(a, b) + (h * h * soft) / 4
}

const mantle = limb(
  [
    [-0.17, 0.33, 0.1],
    [-0.238, 0.45, 0.13],
    [-0.268, 0.6, 0.106],
    [-0.266, 0.71, 0.1],
    [-0.25, 0.785, 0.096],
    [-0.215, 0.81, 0.07],
  ],
  0.068,
  0.012,
)
const face = limb(
  [
    [-0.185, 0.79, 0.056],
    [-0.15, 0.745, 0.046],
    [-0.128, 0.707, 0.028],
  ],
  0.026,
  0.012,
)
const breast = area(
  [
    [-0.17, 0.78],
    [-0.1, 0.72],
    [0.02, 0.655],
    [0.13, 0.58],
    [0.19, 0.55],
    [0.165, 0.49],
    [0.04, 0.46],
    [-0.2, 0.42],
  ],
  0.032,
)
const near = limb(
  [
    [-0.215, 0.64, 0.052],
    [-0.125, 0.51, 0.043],
    [-0.06, 0.492, 0.043],
    [0.045, 0.57, 0.03],
    [0.06, 0.588, 0.022],
    [0.098, 0.602, 0.024],
    [0.135, 0.592, 0.012],
  ],
  0.034,
  0.045,
)
const far = limb(
  [
    [-0.06, 0.6, 0.04],
    [0.09, 0.555, 0.034],
    [0.2, 0.555, 0.027],
    [0.225, 0.572, 0.02],
    [0.265, 0.582, 0.022],
    [0.302, 0.57, 0.011],
  ],
  0.028,
  0.012,
)
const thigh = limb(
  [
    [-0.17, 0.35, 0.1],
    [-0.03, 0.365, 0.098],
    [0.12, 0.405, 0.078],
    [0.19, 0.418, 0.062],
  ],
  0.062,
  0.028,
)
const shin = limb(
  [
    [0.185, 0.405, 0.062],
    [0.175, 0.25, 0.052],
    [0.15, 0.08, 0.05],
  ],
  0.042,
  0.022,
)
const skirt = area(
  [
    [-0.2, 0.33],
    [0.2, 0.4],
    [0.236, 0.36],
    [0.232, 0.03],
    [-0.04, 0.025],
    [-0.12, 0.12],
  ],
  0.046,
)
const foot = limb(
  [
    [0.13, 0.03, 0.03],
    [0.24, 0.022, 0.028],
    [0.325, 0.012, 0.017],
  ],
  0.044,
  0.008,
)
const seat = block(-0.42, -0.02, -0.06, 0.332, 0.044)
const ledge = block(-0.42, -0.045, 0.365, 0.002, 0.056)

// Folds: a sharp valley with the cloth swelling on one side of it. Width and depth in metres.
const folds: readonly (readonly [Line, number, number])[] = [
  // The edge of the mantle about the face and down the breast.
  [
    [
      [-0.142, 0.84],
      [-0.16, 0.785],
      [-0.166, 0.73],
      [-0.185, 0.68],
    ],
    0.014,
    0.018,
  ],
  // Long folds from the shoulder round the back into the lap.
  [
    [
      [-0.27, 0.7],
      [-0.312, 0.58],
      [-0.3, 0.45],
      [-0.22, 0.33],
    ],
    0.016,
    0.01,
  ],
  [
    [
      [-0.225, 0.68],
      [-0.262, 0.57],
      [-0.25, 0.46],
      [-0.16, 0.37],
    ],
    0.015,
    0.011,
  ],
  [
    [
      [-0.19, 0.55],
      [-0.2, 0.48],
      [-0.12, 0.41],
      [-0.02, 0.385],
    ],
    0.014,
    0.01,
  ],
  [
    [
      [-0.23, 0.815],
      [-0.27, 0.75],
      [-0.255, 0.69],
    ],
    0.013,
    0.006,
  ],
  // Fingers, no more than parted.
  [
    [
      [0.088, 0.61],
      [0.112, 0.606],
      [0.134, 0.596],
    ],
    0.005,
    0.005,
  ],
  [
    [
      [0.082, 0.598],
      [0.108, 0.594],
      [0.13, 0.585],
    ],
    0.005,
    0.005,
  ],
  [
    [
      [0.252, 0.588],
      [0.28, 0.585],
      [0.3, 0.574],
    ],
    0.005,
    0.004,
  ],
  [
    [
      [0.25, 0.576],
      [0.276, 0.573],
      [0.298, 0.564],
    ],
    0.005,
    0.004,
  ],
  // The sleeve, and cloth that hangs from the far arm.
  [
    [
      [-0.03, 0.565],
      [0.02, 0.6],
      [0.05, 0.64],
    ],
    0.011,
    0.009,
  ],
  [
    [
      [0.09, 0.585],
      [0.13, 0.55],
      [0.15, 0.51],
    ],
    0.011,
    0.008,
  ],
  [
    [
      [-0.2, 0.59],
      [-0.15, 0.565],
      [-0.11, 0.56],
    ],
    0.012,
    0.007,
  ],
  [
    [
      [-0.15, 0.525],
      [-0.115, 0.52],
      [-0.085, 0.53],
    ],
    0.01,
    0.006,
  ],
  // Swags across the thigh and below it.
  [
    [
      [-0.12, 0.44],
      [-0.02, 0.36],
      [0.1, 0.36],
      [0.2, 0.405],
    ],
    0.015,
    0.009,
  ],
  [
    [
      [-0.15, 0.36],
      [-0.05, 0.3],
      [0.07, 0.315],
      [0.17, 0.37],
    ],
    0.015,
    0.01,
  ],
  [
    [
      [-0.13, 0.225],
      [-0.03, 0.2],
      [0.07, 0.235],
      [0.15, 0.32],
    ],
    0.016,
    0.014,
  ],
  [
    [
      [-0.1, 0.15],
      [0, 0.14],
      [0.08, 0.175],
      [0.135, 0.25],
    ],
    0.015,
    0.012,
  ],
  // Straight folds from the knee to the hem.
  [
    [
      [0.215, 0.36],
      [0.212, 0.2],
      [0.2, 0.03],
    ],
    0.012,
    0.01,
  ],
  [
    [
      [0.165, 0.33],
      [0.142, 0.18],
      [0.12, 0.03],
    ],
    0.013,
    0.011,
  ],
  [
    [
      [0.13, 0.27],
      [0.085, 0.14],
      [0.06, 0.03],
    ],
    0.013,
    0.012,
  ],
  [
    [
      [0.09, 0.2],
      [0.035, 0.1],
      [0.01, 0.03],
    ],
    0.013,
    0.012,
  ],
]
// Smooth runs through the points above.
const runs = folds.map(([line, wide, deep]) => {
  const at = (i: number) => line[Math.min(line.length - 1, Math.max(0, i))]
  const points = line.slice(1).flatMap((_, i) =>
    Array.from({ length: 7 }, (_, k) => {
      const t = k / 7,
        [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      return [0, 1].map(
        (m) =>
          0.5 *
          (2 * a[m] +
            (b[m] - p[m]) * t +
            (2 * p[m] - 5 * a[m] + 4 * b[m] - q[m]) * t * t +
            (3 * a[m] - p[m] - 3 * b[m] + q[m]) * t ** 3),
      )
    }),
  )
  return { points: [...points, [...line[line.length - 1]]], wide, deep }
})
function folded(x: number, y: number) {
  let sum = 0
  for (const { points, wide, deep } of runs) {
    let least = Infinity,
      side = 0,
      along = 0
    for (let i = 1; i < points.length; i++) {
      const [[a, b], [c, d]] = [points[i - 1], points[i]]
      const long = Math.hypot(c - a, d - b)
      const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / long ** 2))
      const gap = Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t)
      if (gap < least)
        [least, side, along] = [
          gap,
          ((x - a) * (d - b) - (y - b) * (c - a)) / long,
          (i - 1 + t) / (points.length - 1),
        ]
    }
    if (least > wide * 3.5) continue
    // Shallow where it starts and ends.
    const depth = deep * Math.min(1, 6 * along + 0.15, 6 * (1 - along) + 0.15)
    sum -= depth * Math.exp(-((least / (wide * 0.55)) ** 2))
    if (side > 0) sum += 0.55 * depth * Math.exp(-(((least - wide * 1.25) / wide) ** 2))
  }
  return sum
}
export function height(x: number, y: number) {
  let cloth = blend(breast(x, y), mantle(x, y), 0.012)
  cloth = blend(cloth, blend(skirt(x, y), blend(thigh(x, y), shin(x, y), 0.022), 0.014), 0.014)
  cloth = blend(cloth, near(x, y), 0.01)
  const skin = blend(face(x, y), far(x, y), 0.006)
  let whole = blend(cloth, skin, 0.006)
  if (whole > 0) whole += folded(x, y)
  return Math.max(blend(whole, seat(x, y), 0.016), foot(x, y), ledge(x, y))
}
export function seated(f: Form, colour: number) {
  const step = 0.0065
  const [l, b, w, h] = [-0.44, -0.07, 126, 152]
  const deep = Array.from({ length: (w + 1) * (h + 1) }, (_, k) =>
    Math.max(-0.02, height(l + step * (k % (w + 1)), b + step * Math.floor(k / (w + 1)))),
  )
  const z = (i: number, j: number) =>
    deep[Math.min(h, Math.max(0, j)) * (w + 1) + Math.min(w, Math.max(0, i))]
  const base = new Color(colour)
  const at = (i: number, j: number) => {
    const p: XYZ = [l + step * i, b + step * j, z(i, j)]
    const n = new Vector3(z(i - 1, j) - z(i + 1, j), z(i, j - 1) - z(i, j + 1), 2 * step).normalize()
    // Dust has settled in the hollows.
    const round = (z(i - 3, j) + z(i + 3, j) + z(i, j - 3) + z(i, j + 3)) / 4 - p[2]
    const k = 1 - Math.min(0.3, Math.max(-0.04, round * 14))
    return { p, n, c: [base.r * k, base.g * k, base.b * k * (0.6 + 0.4 * k)] as XYZ }
  }
  f.use('stone', colour)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (Math.max(z(i, j), z(i + 1, j), z(i, j + 1), z(i + 1, j + 1)) <= -0.004) continue
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      f.tri(p.p, q.p, r.p, [p.n, q.n, r.n], undefined, [p.c, q.c, r.c])
      f.tri(p.p, r.p, s.p, [p.n, r.n, s.n], undefined, [p.c, r.c, s.c])
    }
}

// Southwest standard only. Coordinates are local to the shaft, in metres.
// The 751 plate constrains the visible joints. See research/ronde.md for
// stereo observations, vertical registration and unresolved back views.
import type { Foundry, Knot } from './bridgeCandelabrum.ts'
import * as T from 'three'
const { sin, cos } = Math
const tau = 2 * Math.PI
type Pt = [number, number, number]
export function bronzeGroup(b: Foundry, bronze: number, aged: number) {
  const anchors: Record<string, Pt> = {
    '3.head': [-0.361, 4.046, 0.433],
    '3.shoulder1': [-0.632, 3.724, 0.416],
    '3.shoulder-1': [-0.203, 3.75, 0.522],
    '3.hand1': [-0.978, 3.291, 0.201],
    '3.hand-1': [-0.291, 3.746, 0.793],
    '3.knee1': [-0.52, 2.722, 0.646],
    '3.knee-1': [-0.065, 2.787, 0.717],
    '3.ankle1': [-0.419, 2.315, 0.581],
    '3.ankle-1': [0.177, 2.333, 0.596],
    '0.head': [0.875, 4.013, 0.212],
    '0.hand-1': [0.703, 3.436, 0.645],
    '0.knee-1': [0.972, 3.119, 0.199],
    '0.ankle-1': [0.997, 2.69, 0.212],
  }
  const start = b.used
  const pos = (p: Pt, q: Pt, t = 0.5): Pt => p.map((v, i) => v + (q[i] - v) * t) as Pt
  const off = (p: Pt, x: number, y: number, z: number): Pt => [p[0] + x, p[1] + y, p[2] + z]
  const knot = (p: Pt, r: number, d = r): Knot => [...p, r, d]
  const tube = (arr: Knot[], n = 16, col = bronze) => b.sweep(arr, col, b.sides(n))
  const dot = (p: Pt, w: number, h = w, d = w, n = 12, col = bronze) => b.boss(...p, w, h, d, col, n)
  b.yaw = 0
  function figure(
    i: number,
    angle: number,
    tilt: number,
    hip: Pt,
    belly: Pt,
    head: Pt,
    limbs: [Pt, Pt, Pt, Pt, Pt, Pt, Pt, Pt][],
    faceAngle: number,
  ) {
    const local = (p: Pt, x: number, y: number, z: number): Pt =>
      off(p, x * cos(angle) + z * sin(angle), y, z * cos(angle) - x * sin(angle))
    const shoulders = pos(limbs[0][0], limbs[1][0])
    const neck = pos(shoulders, head, 0.54)
    const p = pos(hip, belly, 0.57)
    tube([
      knot(off(hip, 0, -0.118, 0), 0.092),
      knot(hip, 0.228, 0.204),
      knot(p, 0.242, 0.212),
      knot(belly, 0.232, 0.209),
      knot(pos(belly, shoulders, 0.31), 0.213, 0.193),
      knot(pos(belly, shoulders, 0.51), 0.214, 0.173),
      knot(pos(belly, shoulders, 0.77), 0.242, 0.166),
      knot(shoulders, 0.237, 0.164),
      knot(pos(shoulders, neck, 0.41), 0.184, 0.133),
      knot(neck, 0.1, 0.107),
      knot(pos(neck, head, 0.62), 0.107),
    ])
    for (let j = 0; j < 2; j++) {
      const s = j === 0 ? 1 : -1
      const [sh, el, hand, th, knee, ank, toe, bend] = limbs[j]
      const tag = (id: string, t: number, n: number) => b.mark(i + '.' + id + s, t, b.sides(n))
      tag('shoulder', 1, 14)
      tag('hand', 8, 14)
      tube(
        [
          knot(pos(sh, shoulders, 0.61), 0.128),
          knot(sh, 0.113),
          knot(pos(sh, el, 0.19), 0.109),
          knot(pos(sh, el, 0.51), 0.091),
          knot(pos(sh, el, 0.81), 0.084),
          knot(pos(el, pos(sh, hand), 0.085), 0.082),
          knot(pos(el, hand, 0.29), 0.081),
          knot(pos(el, hand, 0.78), 0.058),
          knot(hand, 0.059),
          knot(pos(hand, bend, 0.4), 0.058),
          knot(pos(hand, bend, 0.79), 0.043),
        ],
        14,
      )
      if (b.detail) {
        const mid = pos(hand, bend, 0.48)
        const tangent = new T.Vector3()
          .subVectors(new T.Vector3(...bend), new T.Vector3(...hand))
          .normalize()
        const width = new T.Vector3(-tangent.z, 0, tangent.x).normalize()
        const palm = new T.Vector3().crossVectors(width, tangent).normalize()
        const finger = (pt: Pt, u: number, v: number): Pt => [
          pt[0] + width.x * u + palm.x * v,
          pt[1] + width.y * u + palm.y * v,
          pt[2] + width.z * u + palm.z * v,
        ]
        tube(
          [
            knot(local(hand, 0.021 * s, 0, 0), 0.032),
            knot(local(mid, 0.048 * s, 0.014, 0.021), 0.023),
            knot(local(mid, 0.027 * s, 0.024, 0.043), 0.016),
          ],
          8,
        )
        for (let l = -1; l <= 2; l++) {
          const a = finger(mid, (l - 0.5) * 0.025, 0.044)
          tube(
            [
              knot(finger(hand, (l - 0.5) * 0.019, 0.019), 0.019),
              knot(a, 0.017),
              knot(finger(bend, (l - 0.5) * 0.024, 0.03), 0.014),
              knot(finger(bend, (l - 0.5) * 0.021, 0.001), 0.011),
              knot(finger(pos(hand, bend, 0.85), (l - 0.5) * 0.02, -0.021), 0.008),
            ],
            7,
            bronze,
          )
        }
      }
      const calf = pos(ank, knee, 0.56)
      // The toe, heel, ankle and calf share one continuous surface.
      const heel: Pt = ank[1] < 2.45 ? [ank[0], 2.194, ank[2]] : off(ank, 0, -0.074, 0)
      const toeAxis = pos(heel, toe, 0.45)
      tag('ankle', 4, 16)
      tag('knee', 9, 16)
      tube([
        knot(toe, 0.062, 0.032),
        knot(pos(heel, toe, 0.71), 0.074, 0.046),
        knot(toeAxis, 0.069, 0.05),
        knot(pos(heel, toe, 0.124), 0.073, 0.062),
        knot(ank, 0.074, 0.077),
        knot(pos(ank, knee, 0.14), 0.08),
        knot(pos(ank, knee, 0.34), 0.094),
        knot(calf, 0.113),
        knot(pos(ank, knee, 0.85), 0.109),
        knot(knee, 0.119),
        knot(pos(knee, th, 0.18), 0.121),
        knot(pos(knee, th, 0.43), 0.139),
        knot(pos(knee, th, 0.73), 0.147),
        knot(th, 0.156),
        knot(pos(th, hip, 0.55), 0.156),
        knot(pos(hip, belly, 0.28), 0.151),
      ])
      if (b.detail) {
        const a = Math.atan2(toe[0] - heel[0], toe[2] - heel[2])
        for (let l = 0; l < 5; l++) {
          const u = (l - 2) * 0.027 * s,
            f = 0.023 - 0.004 * l,
            r = 0.022 - 0.0014 * l
          const toePt = (q: number, w: number): Pt =>
            off(
              pos(heel, toe, q),
              u * cos(a) * w + f * sin(a) * w,
              0.001,
              -u * sin(a) * w + f * cos(a) * w,
            )
          tube(
            [
              knot(toePt(0.64, 0.28), r * 1.26),
              knot(toePt(0.84, 0.86), r * 1.2),
              knot(toePt(0.98, 1), r),
              knot(toePt(1.02, 1), r * 0.45),
            ],
            8,
          )
        }
      }
    }
    const face = (x: number, y: number, z: number): Pt => {
      const w = y * cos(tilt) - z * sin(tilt),
        d = z * cos(tilt) + y * sin(tilt)
      return off(
        head,
        x * cos(faceAngle) + d * sin(faceAngle),
        w,
        d * cos(faceAngle) - x * sin(faceAngle),
      )
    }
    b.mark(i + '.head', 4, b.sides(20))
    tube(
      [
        knot(face(0, -0.217, 0.071), 0.055, 0.064),
        knot(face(0, -0.191, 0.051), 0.105, 0.119),
        knot(face(0, -0.145, 0.027), 0.137, 0.152),
        knot(face(0, -0.078, 0.019), 0.165, 0.171),
        knot(head, 0.172, 0.181),
        knot(face(0, 0.069, -0.012), 0.174, 0.191),
        knot(face(0, 0.135, -0.019), 0.155, 0.158),
        knot(face(0, 0.194, -0.016), 0.101, 0.121),
        knot(face(0, 0.216, 0), 0.038),
      ],
      20,
    )
    if (b.detail) {
      tube(
        [
          knot(face(0, 0.018, 0.153), 0.026),
          knot(face(0, -0.039, 0.178), 0.022),
          knot(face(0, -0.069, 0.194), 0.029),
          knot(face(0, -0.086, 0.187), 0.022),
          knot(face(0, -0.091, 0.149), 0.018),
        ],
        12,
      )
      for (const s of [-1, 1]) {
        dot(face(s * 0.156, -0.043, -0.003), 0.03, 0.049, 0.04, 10)
        dot(face(s * 0.081, -0.089, 0.119), 0.065, 0.06, 0.044, 14)
        dot(face(s * 0.025, -0.078, 0.174), 0.021, 0.018, 0.026, 9)
        tube(
          [
            knot(face(s * 0.014, -0.002, 0.159), 0.017),
            knot(face(s * 0.065, 0.014, 0.163), 0.018),
            knot(face(s * 0.119, 0, 0.117), 0.017),
          ],
          9,
        )
        tube(
          [
            knot(face(s * 0.027, -0.036, 0.16), 0.011),
            knot(face(s * 0.05, -0.028, 0.172), 0.011),
            knot(face(s * 0.073, -0.029, 0.165), 0.009),
            knot(face(s * 0.101, -0.037, 0.133), 0.008),
          ],
          7,
          bronze,
        )
      }
      for (const s of [-1, 1])
        tube(
          [
            knot(face(-0.043, -0.124, 0.138), 0.009),
            knot(face(0, -0.124 + 0.01 * s, 0.174), 0.011),
            knot(face(0.043, -0.129, 0.139), 0.008),
          ],
          9,
        )
    }
    // Vary the locks across the brow and around the nape.
    dot(face(0, 0.086, -0.046), 0.19, 0.155, 0.188, 16)
    if (b.detail)
      for (let k = 0; k < 19; k++) {
        const a = (k * tau) / 19
        const end = 0.88 + 0.78 * (1 - cos(a)) + 0.16 * Math.sin(k * 2.14 + i)
        const curls: Knot[] = []
        const bend = sin(k * 2.3 + i * 0.7)
        for (let l = 0; l < 9; l++) {
          const t = l / 8,
            h = end * (0.25 + t * 0.75) + 0.182 * sin(5 * t + k * 1.27),
            r = 0.178 + 0.017 * cos(8 * t + k),
            q = a + 0.32 * sin(t * 6 + k * 1.13) + t * 0.46 * bend
          curls.push(
            knot(
              face(r * sin(h) * sin(q), 0.209 * cos(h), r * sin(h) * cos(q) - 0.013),
              0.024 + 0.024 * sin(t * 3 + 0.06 * k),
            ),
          )
        }
        tube(curls, 9, k % 4 ? aged : bronze)
      }
  }
  const J = (k: string) => anchors[k]
  // Reconcile the outer-surface picks with the shoulder centre.
  anchors['3.shoulder1'] = [-0.666, 3.655, 0.382]
  anchors['3.shoulder-1'] = [-0.229, 3.708, 0.5]
  anchors['3.ankle1'] = [-0.419, 2.275, 0.581]
  anchors['3.knee-1'] = [-0.065, 2.735, 0.717]
  anchors['0.hand-1'] = [0.726, 3.479, 0.645]
  figure(
    3,
    0,
    0.092,
    [-0.343, 3.13, 0.52],
    [-0.355, 3.331, 0.588],
    J('3.head'),
    [
      [
        J('3.shoulder1'),
        [-0.76, 3.419, 0.307],
        J('3.hand1'),
        [-0.49, 3.121, 0.534],
        J('3.knee1'),
        J('3.ankle1'),
        [-0.585, 2.214, 0.651],
        [-1.048, 3.32, 0.173],
      ],
      [
        J('3.shoulder-1'),
        [-0.089, 3.548, 0.746],
        J('3.hand-1'),
        [-0.22, 3.112, 0.57],
        J('3.knee-1'),
        J('3.ankle-1'),
        [0.25, 2.21, 0.713],
        [-0.253, 3.907, 0.56],
      ],
    ],
    0.57,
  )
  figure(
    0,
    1.57,
    0.44,
    [0.653, 3.13, 0.115],
    [0.684, 3.316, 0.148],
    J('0.head'),
    [
      [
        [0.674, 3.691, -0.054],
        [0.701, 3.52, -0.367],
        [0.534, 3.579, -0.766],
        [0.641, 3.118, -0.021],
        [0.786, 2.827, -0.04],
        [0.62, 2.3, -0.124],
        [0.771, 2.213, -0.211],
        [0.498, 3.603, -0.829],
      ],
      [
        [0.643, 3.654, 0.321],
        [0.514, 3.475, 0.517],
        J('0.hand-1'),
        [0.673, 3.121, 0.245],
        J('0.knee-1'),
        J('0.ankle-1'),
        [1.167, 2.635, 0.201],
        [0.717, 3.39, 0.697],
      ],
    ],
    2.04,
  )
  figure(
    2,
    -1.56,
    0.14,
    [-0.509, 3.067, -0.341],
    [-0.475, 3.295, -0.447],
    [-0.586, 3.935, -0.502],
    [
      [
        [-0.465, 3.571, -0.585],
        [-0.756, 3.471, -0.719],
        [-0.797, 3.446, -0.433],
        [-0.476, 3.061, -0.486],
        [-0.531, 2.717, -0.489],
        [-0.426, 2.295, -0.422],
        [-0.57, 2.21, -0.488],
        [-0.741, 3.484, -0.411],
      ],
      [
        [-0.575, 3.596, -0.269],
        [-0.423, 3.753, -0.031],
        [-0.394, 4.192, -0.209],
        [-0.585, 3.069, -0.225],
        [-0.719, 3.084, -0.197],
        [-0.811, 2.566, -0.414],
        [-0.947, 2.471, -0.438],
        [-0.348, 4.268, -0.206],
      ],
    ],
    -1.09,
  )
  figure(
    1,
    3.14,
    0.12,
    [0.037, 3.095, -0.714],
    [0.049, 3.321, -0.753],
    [0.122, 3.93, -0.83],
    [
      [
        [0.276, 3.62, -0.722],
        [0.407, 3.437, -0.679],
        [0.559, 3.371, -0.645],
        [0.179, 3.054, -0.724],
        [0.205, 2.738, -0.832],
        [0.274, 2.32, -0.623],
        [0.274, 2.21, -0.763],
        [0.607, 3.362, -0.641],
      ],
      [
        [-0.182, 3.621, -0.715],
        [-0.373, 3.556, -0.719],
        [-0.63, 3.398, -0.58],
        [-0.083, 3.092, -0.713],
        [-0.349, 2.701, -0.768],
        [-0.438, 2.302, -0.634],
        [-0.412, 2.22, -0.775],
        [-0.692, 3.424, -0.559],
      ],
    ],
    2.78,
  )
  tube(
    [
      knot([-0.324, 4.315, -0.18], 0.019),
      knot([-0.776, 3.442, -0.402], 0.018),
      knot([-0.908, 3.153, -0.471], 0.014),
    ],
    8,
  )
  function garland(p: Pt, q: Pt, mid: Pt) {
    const path: Knot[] = []
    for (let i = 0; i <= 18; i++) {
      const t = i / 18,
        pt = pos(pos(p, mid, t), pos(mid, q, t), t)
      path.push(knot(pt, 0.045 + 0.013 * Math.sin(i * 5)))
      if (!b.detail) continue
      const dx = 0.048 * sin(i * 2.47),
        dz = 0.047 * cos(i * 2.47)
      tube(
        [
          knot(pt, 0.012),
          knot(off(pt, dx, -0.033, dz), 0.04, 0.017),
          knot(off(pt, 1.68 * dx, -0.054, 1.76 * dz), 0.034, 0.018),
          knot(off(pt, 2.1 * dx, -0.073, 1.61 * dz), 0.016, 0.009),
        ],
        8,
        bronze,
      )
      tube(
        [
          knot(pt, 0.013),
          knot(off(pt, -0.84 * dx, 0.019, -0.77 * dz), 0.042, 0.021),
          knot(off(pt, -1.46 * dx, 0.022, -1.5 * dz), 0.041, 0.014),
          knot(off(pt, -1.95 * dx, 0.01, -1.79 * dz), 0.013, 0.01),
        ],
        8,
        aged,
      )
      if (i % 3 === 0) dot(off(pt, -dx, -0.034, -dz), 0.039, 0.039, 0.037, 10, bronze)
    }
    tube(path, 9)
  }
  garland(J('3.hand-1'), J('0.hand-1'), [0.207, 2.67, 0.885])
  garland(J('3.hand1'), [-0.789, 3.462, -0.437], [-0.752, 2.245, 0.067])

  // Garland across the lap under the bent arm in the upstream view.
  garland(J('0.hand-1'), [0.832, 3.157, 0.24], [0.799, 3.072, 0.454])
  {
    b.yaw = 0.88
    const c = 0.98
    tube(
      [
        knot([-0.204, 2.305, 0.371], 0.116),
        knot([-0.112, 2.309, 0.576], 0.14),
        knot([-0.05, 2.282, 0.81], 0.169, 0.149),
        knot([0.02, 2.27, c], 0.149, 0.121),
        knot([0.052, 2.241, c + 0.092], 0.093, 0.052),
        knot([0.057, 2.248, c + 0.119], 0.052, 0.012),
      ],
      16,
    )
    for (const s of [-1, 1]) {
      dot([s * 0.086, 2.352, c], 0.039, 0.039, 0.043)
      dot([s * 0.091, 2.374, c + 0.012], 0.022, 0.023, 0.022, 9, 0x30291e)
      tube(
        [
          knot([s * 0.128, 2.263, 0.875], 0.019),
          knot([s * 0.144, 2.31, 0.903], 0.023),
          knot([s * 0.086, 2.371, 0.922], 0.021),
          knot([0.01, 2.398, 0.894], 0.013),
        ],
        8,
        aged,
      )
      tube(
        [
          knot([s * 0.115, 2.227, c + 0.037], 0.011),
          knot([s * 0.059, 2.228, c + 0.087], 0.012),
          knot([0, 2.229, c + 0.105], 0.01),
        ],
        8,
        0x30291e,
      )
      tube(
        [
          knot([s * 0.063, 2.241, c + 0.051], 0.022),
          knot([s * 0.014, 2.243, c + 0.115], 0.018),
          knot([0, 2.235, c + 0.107], 0.02),
        ],
        7,
      )
      for (let k = 0; k < 5; k++)
        tube(
          [
            knot([s * 0.09, 2.363, 0.812], 0.023),
            knot([s * (0.194 + k * 0.014), 2.273, 0.881 - 0.04 * k], 0.043, 0.024),
            knot([s * (0.237 + 0.013 * k), 2.25, 0.932 - 0.062 * k], 0.035, 0.012),
            knot([s * (0.268 + 0.013 * k), 2.225, 0.931 - 0.064 * k], 0.009),
          ],
          8,
        )
    }
  }
  b.yaw = 0
  // Crab is visible at the front of the bronze in all three observations.
  dot([-0.121, 2.22, 0.754], 0.112, 0.062, 0.087, 13)
  for (const s of [-1, 1]) {
    const stem: Pt = [-0.121 + s * 0.083, 2.24, 0.735]
    tube(
      [
        knot(stem, 0.024),
        knot(off(stem, s * 0.089, 0.015, 0.057), 0.024),
        knot(off(stem, s * 0.087, 0.007, 0.098), 0.038),
        knot(off(stem, s * 0.078, 0.026, 0.128), 0.009),
      ],
      8,
    )
    for (let n = 0; n < 3; n++)
      tube(
        [
          knot(stem, 0.012),
          knot(off(stem, s * 0.05, 0.016, 0.036 - n * 0.039), 0.014),
          knot(off(stem, s * 0.089, -0.076, 0.038 - n * 0.049), 0.008),
        ],
        6,
      )
  }
  // Upright tail and drape visible behind the planted foot in the upstream view.
  b.yaw = 2.17
  tube(
    [
      knot([0.012, 2.21, 0.601], 0.147),
      knot([-0.098, 2.232, 0.791], 0.11, 0.093),
      knot([-0.129, 2.241, 0.976], 0.051, 0.037),
      knot([-0.12, 2.284, 1.061], 0.014),
    ],
    14,
  )
  for (const s of [-1, 1])
    tube(
      [
        knot([-0.128, 2.247, 0.976], 0.041),
        knot([-0.129 + s * 0.068, 2.251, 1.035], 0.071, 0.021),
        knot([-0.129 + s * 0.113, 2.26, 1.094], 0.055, 0.018),
        knot([-0.128 + s * 0.14, 2.261, 1.147], 0.018, 0.01),
      ],
      10,
    )
  b.yaw = 0
  tube(
    [
      knot([0.355, 3.283, -0.175], 0.151),
      knot([0.58, 3.21, -0.283], 0.194, 0.068),
      knot([0.622, 3.125, -0.346], 0.185, 0.104),
      knot([0.565, 3.033, -0.412], 0.132, 0.084),
      knot([0.535, 2.925, -0.451], 0.101, 0.054),
      knot([0.512, 2.816, -0.48], 0.033),
    ],
    15,
  )
  // Tapering twist below the front garland at the shaft.
  tube(
    [
      knot([0.311, 3.359, 0.442], 0.048),
      knot([0.302, 3.25, 0.475], 0.17, 0.061),
      knot([0.282, 3.012, 0.51], 0.211, 0.082),
      knot([0.248, 2.927, 0.522], 0.138, 0.078),
      knot([0.265, 2.722, 0.498], 0.086, 0.055),
      knot([0.275, 2.51, 0.529], 0.014),
    ],
    15,
  )
  // Folds tucked below the garland and turned up at its corner.
  for (let i = -2; i <= 2; i++) {
    const d = i * 0.052
    tube(
      [
        knot([0.31 + d, 3.24, 0.422], 0.031),
        knot([0.334 + d, 3.16, 0.504], 0.054, 0.039),
        knot([0.306 + d, 3.039, 0.611 - 0.016 * i], 0.055, 0.029),
        knot([0.198 + d, 2.957, 0.636 + 0.011 * i], 0.047, 0.03),
        knot([0.251 + d, 2.863, 0.57], 0.042, 0.02),
        knot([0.296 + d, 2.76, 0.515], 0.021, 0.018),
      ],
      10,
      i % 2 ? aged : bronze,
    )
    tube(
      [
        knot([0.441, 3.325, -0.143 + d], 0.039),
        knot([0.552, 3.267, -0.213 + d], 0.058, 0.04),
        knot([0.704, 3.175, -0.34 + d], 0.046, 0.029),
        knot([0.679, 3.085, -0.439 + d], 0.04, 0.025),
        knot([0.57, 2.963, -0.478 + d], 0.028, 0.019),
        knot([0.54, 2.919, -0.424 + d], 0.013),
      ],
      10,
      i % 2 ? bronze : aged,
    )
  }
  for (let v = start + 1; v < b.used; v += 3) b.p[v] = 2.29 + 1.075 * (b.p[v] - 2.034)
}

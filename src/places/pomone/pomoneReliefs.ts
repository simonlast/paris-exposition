// The two gilded reliefs of dancers in Pomone's hall, squared up from the hall
// photograph and traced limb by limb, at 600 units to the metre from the top
// left corner. The figure at the left end of the left panel is cut off by the
// photograph; it repeats its neighbour.
import { clamp, dice, ease, sheet } from '../../kit/southKit.ts'

type Dot = [x: number, y: number, r: number]
// Chains of tapering limbs, then veils drawn as bundles of folds along a line
// of [x, y, half width].
type Dancer = { body: Dot[][]; veils: Dot[][] }
const width = 1414,
  height = 595

const right: Dancer[] = [
  {
    body: [
      [
        [250, 50, 33],
        [262, 98, 15],
        [292, 150, 47],
        [284, 250, 34],
        [190, 315, 60],
        [120, 430, 42],
        [128, 530, 24],
        [116, 575, 14],
      ],
      [
        [190, 315, 56],
        [214, 415, 40],
        [246, 535, 23],
        [290, 572, 11],
      ],
      [
        [262, 135, 20],
        [190, 112, 17],
        [128, 52, 10],
      ],
      [
        [325, 140, 20],
        [382, 142, 16],
        [448, 76, 10],
      ],
    ],
    veils: [
      [
        [125, 66, 14],
        [138, 190, 46],
        [205, 250, 30],
      ],
      [
        [452, 78, 14],
        [430, 205, 44],
        [340, 272, 34],
        [290, 275, 14],
      ],
      [
        [70, 300, 24],
        [30, 440, 34],
        [90, 560, 30],
        [150, 590, 14],
      ],
      [
        [270, 350, 40],
        [370, 420, 52],
        [390, 520, 48],
        [380, 590, 40],
      ],
    ],
  },
  {
    body: [
      [
        [740, 47, 35],
        [742, 94, 16],
        [752, 148, 52],
        [742, 257, 36],
        [686, 350, 58],
        [738, 490, 34],
        [764, 560, 16],
        [772, 584, 11],
      ],
      [
        [686, 350, 54],
        [640, 450, 40],
        [628, 560, 20],
      ],
      [
        [700, 128, 20],
        [612, 138, 17],
        [522, 77, 10],
      ],
      [
        [802, 130, 20],
        [862, 168, 16],
        [957, 102, 9],
      ],
    ],
    veils: [
      [
        [518, 84, 14],
        [550, 196, 34],
        [630, 246, 24],
        [690, 200, 12],
      ],
      [
        [950, 108, 12],
        [882, 196, 34],
        [805, 276, 24],
        [760, 286, 12],
      ],
      [
        [650, 285, 24],
        [548, 370, 50],
        [545, 490, 54],
        [620, 566, 40],
        [690, 585, 22],
      ],
      [
        [770, 440, 20],
        [830, 500, 40],
        [840, 585, 42],
      ],
    ],
  },
  {
    body: [
      [
        [1184, 76, 33],
        [1180, 118, 15],
        [1172, 168, 50],
        [1150, 260, 36],
        [1075, 330, 60],
        [1016, 425, 44],
        [1078, 530, 26],
        [1160, 566, 13],
        [1192, 578, 10],
      ],
      [
        [1132, 142, 20],
        [1088, 92, 16],
        [1030, 62, 10],
      ],
      [
        [1214, 142, 20],
        [1280, 166, 16],
        [1302, 82, 10],
      ],
    ],
    veils: [
      [
        [1035, 70, 14],
        [1030, 190, 34],
        [1050, 260, 24],
      ],
      [
        [1300, 54, 12],
        [1340, 150, 38],
        [1318, 276, 46],
        [1225, 352, 34],
        [1165, 330, 14],
      ],
      [
        [985, 320, 26],
        [955, 440, 40],
        [1020, 550, 34],
        [1130, 588, 18],
      ],
      [
        [1150, 350, 34],
        [1262, 445, 52],
        [1290, 530, 52],
        [1270, 592, 46],
      ],
    ],
  },
]
const runner = (x: number): Dancer => ({
  body: [
    [
      [x + 787, 72, 37],
      [x + 748, 108, 16],
      [x + 704, 152, 52],
      [x + 697, 258, 38],
      [x + 706, 332, 58],
      [x + 806, 374, 50],
      [x + 838, 402, 35],
      [x + 806, 510, 25],
      [x + 787, 570, 14],
      [x + 812, 586, 9],
    ],
    [
      [x + 700, 335, 52],
      [x + 684, 425, 41],
      [x + 674, 484, 30],
      [x + 580, 522, 22],
      [x + 502, 550, 13],
      [x + 512, 590, 9],
    ],
    [
      [x + 670, 122, 20],
      [x + 632, 62, 16],
      [x + 700, 24, 10],
    ],
    [
      [x + 748, 138, 20],
      [x + 842, 142, 15],
      [x + 935, 96, 9],
    ],
  ],
  veils: [
    [
      [x + 655, 128, 12],
      [x + 548, 176, 26],
      [x + 566, 296, 40],
      [x + 650, 366, 20],
    ],
    [
      [x + 930, 100, 12],
      [x + 888, 226, 34],
      [x + 800, 284, 18],
    ],
  ],
})
const left: Dancer[] = [
  runner(-486),
  runner(0),
  {
    body: [
      [
        [1197, 74, 36],
        [1180, 112, 16],
        [1156, 160, 49],
        [1136, 260, 37],
        [1176, 325, 56],
        [1288, 372, 45],
        [1300, 392, 34],
        [1262, 500, 23],
        [1224, 572, 13],
        [1250, 588, 9],
      ],
      [
        [1170, 330, 50],
        [1144, 425, 39],
        [1132, 480, 28],
        [1050, 506, 20],
        [984, 524, 13],
        [974, 580, 9],
      ],
      [
        [1118, 130, 20],
        [1052, 100, 15],
        [988, 46, 9],
      ],
      [
        [1210, 130, 20],
        [1322, 134, 16],
        [1344, 44, 9],
      ],
    ],
    veils: [
      [
        [996, 56, 12],
        [1022, 190, 34],
        [1052, 300, 38],
        [1124, 372, 18],
      ],
      [
        [1356, 50, 12],
        [1378, 180, 32],
        [1330, 300, 34],
        [1262, 330, 14],
      ],
    ],
  },
]

const far = { d: 9, side: 0, along: 0 }
const extents = new WeakMap<Dot[], number[]>()
function extent(chain: Dot[]) {
  let e = extents.get(chain)
  if (!e) {
    e = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, y, r] of chain)
      e = [Math.min(e[0], x - r), Math.min(e[1], y - r), Math.max(e[2], x + r), Math.max(e[3], y + r)]
    extents.set(chain, e)
  }
  return e
}
// Nearest place on a chain: distance as a share of the local radius, and how
// far along and to which side.
function near(chain: Dot[], x: number, y: number) {
  const [x0, y0, x1, y1] = extent(chain)
  if (x < x0 || x > x1 || y < y0 || y > y1) return far
  let best = 9,
    side = 0,
    along = 0
  for (let i = 1; i < chain.length; i++) {
    const [ax, ay, ar] = chain[i - 1],
      [bx, by, br] = chain[i]
    const dx = bx - ax,
      dy = by - ay
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
    const ex = x - ax - t * dx,
      ey = y - ay - t * dy
    const d = Math.hypot(ex, ey) / (ar + (br - ar) * t)
    if (d < best) {
      best = d
      side = Math.sign(dx * ey - dy * ex) * d
      along = i - 1 + t
    }
  }
  return { d: best, side, along }
}
// Round the corners of a hand-drawn line.
function curve(points: Dot[]) {
  const out: Dot[] = []
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
  for (let i = 0; i < points.length - 1; i++)
    for (let k = 0; k < 5; k++) {
      const t = k / 5
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      out.push(
        [0, 1, 2].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ) as Dot,
      )
    }
  out.push(points[points.length - 1])
  return out
}

export function pomoneReliefs(side: number) {
  const dancers = (side < 0 ? left : right).map(({ body, veils }) => {
    const slim = body.map((chain, k) =>
      chain.map(([x, y, r], i): Dot => [x, y, k === 0 && i < 4 ? r : r * (k < 2 ? 0.84 : 0.86)]),
    )
    // Four fingers open from each hand.
    const fingers = slim.slice(2).flatMap((arm) => {
      const [hx, hy] = arm[arm.length - 1],
        [ex, ey] = arm[arm.length - 2]
      const a = Math.atan2(hy - ey, hx - ex)
      return [-0.5, -0.16, 0.18, 0.75].map((turn, i): Dot[] => {
        const l = [17, 20, 18, 12][i]
        return [
          [hx, hy, 5],
          [hx + l * 0.55 * Math.cos(a + turn), hy + l * 0.55 * Math.sin(a + turn), 3.6],
          [hx + l * Math.cos(a + turn * 1.3), hy + l * Math.sin(a + turn * 1.3), 2.4],
        ]
      })
    })
    // Across and down the trunk, for the breasts, navel and the lines of the back.
    const [, neck, chest, waist, hips] = slim[0]
    const down = [waist[0] - neck[0], waist[1] - neck[1]]
    const l = Math.hypot(...down)
    return {
      body: slim.map(curve),
      fingers,
      veils: veils.map(curve),
      chest,
      navel: [waist[0] * 0.6 + hips[0] * 0.4, waist[1] * 0.6 + hips[1] * 0.4],
      over: [-down[1] / l, down[0] / l],
    }
  })
  const roll = dice(side + 40)
  // The ground is worked all over with small leaves and buds.
  const cell = 26
  const buds = new Map<number, [number, number, number, number]>()
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 56; i++)
      buds.set(j * 56 + i, [(i + roll()) * cell, (j + roll()) * cell, 7 + 8 * roll(), roll() * 3.14])
  const ground = (x: number, y: number) => {
    let h = 0
    const I = Math.floor(x / cell),
      J = Math.floor(y / cell)
    for (let j = J - 1; j <= J + 1; j++)
      for (let i = I - 1; i <= I + 1; i++) {
        const b = i >= 0 && i < 56 && buds.get(j * 56 + i)
        if (!b) continue
        const u = (x - b[0]) * Math.cos(b[3]) + (y - b[1]) * Math.sin(b[3]),
          v = (y - b[1]) * Math.cos(b[3]) - (x - b[0]) * Math.sin(b[3])
        const d = Math.hypot(u / b[2], v / (b[2] * 0.55))
        if (d < 1) h = Math.max(h, 0.2 * Math.sqrt(1 - d * d))
      }
    // Bare earth below the feet.
    return side < 0 ? h * ease(455, 430, y) : h * (0.55 + 0.45 * ease(560, 480, y))
  }
  const rise = (px: number, py: number) => {
    const frame = Math.min(px, width - px, py, height - py)
    if (frame < 16) return 0.5 + 0.12 * Math.sin(frame * 0.8)
    let h = ground(px, py)
    for (const { body, fingers, veils, chest, navel, over } of dancers) {
      if (Math.abs(px - body[0][20][0]) > 460) continue
      for (const veil of veils) {
        const { d, side: s, along } = near(veil, px, py)
        if (d > 1) continue
        const edge = Math.sqrt(1 - d * d)
        const folds = 0.5 + 0.5 * Math.cos(s * 12 + along * 0.25)
        h = Math.max(h, 0.2 + 0.2 * edge ** 0.5 + 0.3 * folds * edge ** 0.4)
      }
      let flesh = 0
      for (let i = 0; i < body.length; i++) {
        const { d, side: s, along } = near(body[i], px, py)
        if (d >= 1) continue
        // The trunk is broad and shallow, with a line down the middle and a
        // breast to each side. Limbs are rounder and lie across one another.
        const round = [0.54, 0.46, 0.5, 0.5][i] + 0.4 * Math.sqrt(1 - d * d)
        const trunk = i ? 0 : ease(5, 7, along) * ease(21, 15, along)
        let q = round
        if (trunk) {
          let flat = 0.56 + 0.32 * (1 - d ** 4) ** 0.5
          flat -= 0.045 * Math.exp(-((s / 0.13) ** 2)) * ease(6, 9, along)
          for (const e of [-1, 1]) {
            const b =
              Math.hypot(px - chest[0] - e * 21 * over[0], py - chest[1] - 6 - e * 21 * over[1]) / 20
            if (b < 1) flat += 0.11 * (1 - b * b) ** 0.8
          }
          const n = Math.hypot(px - navel[0], py - navel[1]) / 5
          if (n < 1) flat -= 0.08 * (1 - n)
          q += (flat - q) * trunk
        }
        if (i < 2) q += (1 - trunk) * 0.045 * Math.cos(s * 3.2) * Math.sin(along * 0.9)
        flesh = Math.max(flesh, q)
      }
      for (const f of fingers) {
        if (Math.abs(px - f[0][0]) > 30 || Math.abs(py - f[0][1]) > 30) continue
        const { d } = near(f, px, py)
        if (d < 1) flesh = Math.max(flesh, 0.52 + 0.2 * Math.sqrt(1 - d * d))
      }
      // Hair in close waves.
      const [hx, hy, hr] = body[0][0]
      const hair = Math.hypot(px - hx, py - hy) / (hr * 1.12)
      if (hair < 1 && (py < hy || Math.abs(px - hx) > hr * 0.55))
        flesh = Math.max(flesh, 0.66 + 0.3 * Math.sqrt(1 - hair * hair) + 0.07 * Math.sin(hair * 26))
      // Brow, nose and mouth.
      const fx = (px - hx) / hr,
        fy = (py - hy) / hr
      if (Math.abs(fx) < 0.6 && Math.abs(fy) < 0.9) {
        flesh += 0.12 * Math.exp(-((fx / 0.11) ** 2)) * ease(-0.1, 0.1, fy) * ease(0.42, 0.3, fy)
        flesh -= 0.09 * Math.exp(-(((Math.abs(fx) - 0.3) / 0.16) ** 2) - ((fy - 0.02) / 0.09) ** 2)
        flesh -= 0.07 * Math.exp(-((fx / 0.2) ** 2) - ((fy - 0.55) / 0.05) ** 2)
      }
      h = Math.max(h, flesh)
    }
    return h
  }
  const nu = 540,
    nv = 228
  const deep = 0.085
  // Gilding rubbed bright on the high parts and brown in the hollows.
  const wear = dice(77)
  const g = sheet(
    nu,
    nv,
    (u, v) => {
      return [(u - 0.5) * 2.357, v * 0.992, deep * rise(u * width, (1 - v) * height)]
    },
    (_x, _y, z) => {
      const k = clamp(0.28 + 0.6 * (z / deep) ** 1.4 + 0.16 * (wear() - 0.5))
      const f = (dark: number, bright: number) => Math.round(dark + (bright - dark) * k)
      return (f(0x26, 0x8c) << 16) | (f(0x1c, 0x69) << 8) | f(0x12, 0x3a)
    },
  )
  // Old gold leaf glints along every fold.
  g.name = 'glazed dancers'
  return g
}

import type { Form } from '../cours/form.ts'
import { smooth } from '../jouet/parts.ts'
import type { P } from '../outer/alsace.ts'
import { heights } from './pharmaciePlan.ts'

// The show window by the corner as A45698S has it: a striped board with sawn and painted animals
// and small boxes of remedies before it. Straightened with that plate's camera onto a sheet 24 cm
// behind the front, then traced: metres from the corner, and heights. Up close the plate resolves
// about 5 mm, so nothing smaller is drawn. The ministry's print 00159190 shows the board from the
// front, with nothing in the two holes, and settles what the two outer animals are.
const sheet = -0.24
// The window of the scene is 5 per cent narrower than the one straightened from the plate.
const fit = (x: number) => 0.44 + (x - 0.44) * 0.949
const cream = 0xb7ad95
const leaf = 0x64896d
const deep = 0x3f5d4b
const night = 0x262327
const blue = 0x596f94
const rust = 0x9a6a3a
const slate = 0x8d9088
type Shape = readonly P[]

// The cow was traced on a picture with 3000 dots to the metre.
const cow = (points: Shape): Shape => points.map(([x, y]) => [1.05 + x / 3000, 1.68 - y / 3000])
const round = (points: Shape) => smooth([...points, points[0]], 2, true).slice(0, -1) as unknown as P[]
const oval = (x: number, y: number, a: number, b: number, n = 16): Shape =>
  Array.from({ length: n }, (_, i): P => {
    const t = (i / n) * 2 * Math.PI
    return [x + a * Math.cos(t), y + b * Math.sin(t)]
  })
// A sawn piece. Its outline may run either way round.
function piece(f: Form, points: Shape, colour: number, front: number, thick = 0.004) {
  const area = points.reduce((s, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]
    return s + x * v - u * y
  }, 0)
  const outline = (area < 0 ? [...points].reverse() : points).map(([x, y]) => [fit(x), y])
  f.use('plaster', colour, f.vary(0.02))
  f.slab(outline, sheet + front - thick, thick)
}

export function animals(f: Form, packet: Packet) {
  board(f)
  dappled(f)
  bull(f)
  hound(f)
  goods(f, packet)
}

function board(f: Form) {
  const top = heights.rail + 0.12,
    low = heights.sill
  f.use('oak', 0x6d5b45)
  f.box(1.24, low, sheet - 0.016, 1.92, top - low, 0.018, 0)
  const strip = (a: number, b: number, colour: number, from = low, to = top, front = 0.002) =>
    piece(
      f,
      [
        [a, from],
        [b, from],
        [b, to],
        [a, to],
      ],
      colour,
      front,
      0.003,
    )
  strip(0.29, 2.19, leaf, low, top, 0)
  for (const [a, b] of [
    [0.63, 0.68],
    [0.93, 0.985],
    [1.04, 1.085],
    [1.62, 1.655],
    [1.755, 1.81],
  ])
    strip(a, b, cream)
  for (const [a, b] of [
    [0.68, 0.71],
    [0.888, 0.93],
    [1.81, 1.868],
    [1.9, 1.93],
  ])
    strip(a, b, deep)
  strip(1.868, 1.9, slate)
  strip(1.265, 1.315, cream, low, 1.33)
  strip(1.23, 1.47, night, 1.332, top, 0.004)
  strip(0.85, 0.886, night, 1.258, 1.58, 0.004)
}

// A dappled pig that looks to the left, over a green block.
function dappled(f: Form) {
  const body: Shape = [
    [0.615, 1.46],
    [0.66, 1.475],
    [0.69, 1.498],
    [0.77, 1.515],
    [0.83, 1.525],
    [0.868, 1.5],
    [0.868, 1.3],
    [0.84, 1.285],
    [0.8, 1.24],
    [0.74, 1.222],
    [0.655, 1.22],
    [0.645, 1.25],
    [0.63, 1.34],
    [0.635, 1.42],
  ]
  piece(f, body, cream, 0.03, 0.012)
  for (const [x, y, a, b, colour] of [
    [0.71, 1.455, 0.022, 0.024, blue],
    [0.798, 1.476, 0.02, 0.016, blue],
    [0.836, 1.484, 0.02, 0.018, blue],
    [0.75, 1.39, 0.011, 0.018, blue],
    [0.827, 1.385, 0.017, 0.028, blue],
    [0.76, 1.34, 0.029, 0.033, blue],
    [0.82, 1.33, 0.013, 0.014, 0x6d6b84],
    [0.675, 1.303, 0.01, 0.019, 0x74708c],
    [0.725, 1.285, 0.011, 0.012, 0x6d6b84],
    [0.69, 1.255, 0.017, 0.019, 0x6d8478],
    [0.775, 1.265, 0.025, 0.019, blue],
    [0.665, 1.457, 0.01, 0.011, blue],
    [0.785, 1.425, 0.011, 0.012, 0x7d6470],
    [0.735, 1.49, 0.018, 0.009, 0x7d6c7c],
    [0.665, 1.405, 0.011, 0.019, 0x74789a],
    [0.713, 1.362, 0.008, 0.011, night],
  ])
    piece(f, oval(x, y, a, b), colour, 0.0315, 0.0015)
  f.use('plaster', deep)
  f.tube(
    [
      [fit(0.75), 1.445, sheet + 0.031],
      [fit(0.782), 1.452, sheet + 0.031],
      [fit(0.815), 1.444, sheet + 0.031],
      [fit(0.845), 1.42, sheet + 0.031],
      [fit(0.862), 1.385, sheet + 0.031],
    ],
    0.0022,
    5,
  )
  piece(
    f,
    [
      [0.665, 1.222],
      [0.788, 1.222],
      [0.785, 1.06],
      [0.695, 1.062],
      [0.675, 1.11],
    ],
    0x587f62,
    0.036,
    0.02,
  )
  piece(
    f,
    [
      [0.725, 1.135],
      [0.785, 1.135],
      [0.785, 1.168],
      [0.725, 1.168],
    ],
    cream,
    0.038,
    0.002,
  )
}

// The head of a cow, sawn from board and painted in green and cream.
function bull(f: Form) {
  const out = 0.045
  const part = (points: Shape, colour: number, up = 0, thick = 0.014) =>
    piece(f, round(cow(points)), colour, out + up, thick)
  part(
    [
      [700, 420],
      [960, 385],
      [1240, 330],
      [1300, 430],
      [1290, 560],
      [1240, 610],
      [1260, 680],
      [1360, 730],
      [1375, 800],
      [1310, 860],
      [1295, 960],
      [1255, 1010],
      [1270, 1100],
      [1200, 1170],
      [1110, 1185],
      [1010, 1200],
      [932, 1170],
      [930, 1050],
      [880, 980],
      [800, 920],
      [770, 830],
      [735, 740],
      [722, 680],
      [760, 560],
    ],
    0x6f9374,
  )
  const horn = 0xb8a487
  part(
    [
      [225, 268],
      [262, 262],
      [272, 330],
      [285, 400],
      [340, 445],
      [430, 470],
      [560, 445],
      [690, 400],
      [715, 480],
      [600, 540],
      [480, 556],
      [370, 530],
      [270, 480],
      [215, 410],
      [205, 330],
    ],
    horn,
    0.002,
  )
  part(
    [
      [1225, 255],
      [1340, 215],
      [1430, 150],
      [1490, 95],
      [1503, 35],
      [1548, 35],
      [1555, 110],
      [1520, 200],
      [1440, 262],
      [1330, 300],
      [1235, 320],
    ],
    horn,
    0.002,
  )
  part(
    [
      [690, 375],
      [760, 322],
      [880, 318],
      [1000, 270],
      [1100, 228],
      [1180, 214],
      [1232, 250],
      [1240, 330],
      [1100, 380],
      [960, 402],
      [800, 440],
      [705, 430],
    ],
    0xb3a988,
    0.004,
    0.016,
  )
  // Ears: green outside, dark within, a pale lower rim.
  part(
    [
      [330, 690],
      [430, 612],
      [500, 572],
      [640, 530],
      [790, 490],
      [820, 560],
      [785, 645],
      [680, 645],
      [600, 670],
      [500, 690],
      [400, 692],
    ],
    leaf,
    0.003,
  )
  part(
    [
      [400, 690],
      [500, 688],
      [600, 668],
      [690, 640],
      [735, 660],
      [720, 700],
      [610, 705],
      [510, 722],
    ],
    night,
    0.0035,
  )
  part(
    [
      [325, 692],
      [420, 692],
      [520, 718],
      [620, 690],
      [722, 684],
      [715, 708],
      [640, 738],
      [540, 752],
      [430, 740],
    ],
    0xa3a19f,
    0.005,
  )
  part(
    [
      [1242, 335],
      [1400, 312],
      [1572, 280],
      [1560, 335],
      [1450, 400],
      [1330, 432],
      [1270, 425],
    ],
    0x557a5f,
    0.003,
  )
  part(
    [
      [1305, 432],
      [1440, 400],
      [1500, 385],
      [1410, 450],
      [1330, 475],
    ],
    night,
    0.0035,
  )
  part(
    [
      [1320, 495],
      [1420, 442],
      [1555, 350],
      [1582, 370],
      [1500, 432],
      [1385, 492],
      [1300, 580],
      [1262, 565],
    ],
    0xaaa28a,
    0.005,
  )
  part(
    [
      [1100, 420],
      [1200, 372],
      [1280, 400],
      [1205, 440],
      [1190, 530],
      [1230, 620],
      [1210, 700],
      [1190, 800],
      [1205, 890],
      [1285, 950],
      [1268, 1000],
      [1180, 1020],
      [1115, 1060],
      [1065, 1080],
      [1082, 1145],
      [1000, 1188],
      [936, 1160],
      [925, 1080],
      [960, 1000],
      [1030, 900],
      [1065, 850],
      [1128, 790],
      [1095, 650],
      [1020, 632],
      [962, 625],
      [975, 520],
      [1040, 520],
      [1090, 500],
    ],
    cream,
    0.0015,
    0.004,
  )
  part(
    [
      [835, 500],
      [890, 480],
      [950, 495],
      [968, 560],
      [935, 645],
      [860, 678],
      [790, 668],
      [838, 610],
    ],
    0x8b9a83,
    0.0045,
    0.004,
  )
  part(
    [
      [745, 650],
      [800, 672],
      [880, 672],
      [820, 700],
      [785, 745],
      [812, 795],
      [915, 805],
      [890, 838],
      [805, 836],
      [748, 760],
      [728, 692],
    ],
    0xb5aa8e,
    0.002,
    0.003,
  )
  part(
    [
      [800, 712],
      [868, 688],
      [932, 682],
      [925, 755],
      [850, 772],
      [812, 752],
    ],
    night,
    0.0052,
    0.003,
  )
  piece(f, cow(oval(884, 706, 24, 14)), slate, out + 0.0065, 0.002)
  part(
    [
      [1075, 1082],
      [1150, 1062],
      [1238, 1060],
      [1262, 1108],
      [1180, 1168],
      [1100, 1160],
    ],
    0x567259,
    0.003,
    0.004,
  )
  part(
    [
      [1062, 1078],
      [1098, 1068],
      [1100, 1098],
      [1072, 1120],
    ],
    night,
    0.005,
    0.002,
  )
  // A pale green ball hangs below the muzzle. What it was is not known.
  piece(f, oval(1.45, 1.238, 0.034, 0.031, 24), 0x86a083, 0.05, 0.014)
}

// Two round dark holes with a head in each, and a ram on the right.
function hound(f: Form) {
  for (const x of [1.138, 1.557]) {
    piece(f, oval(x, 1.235, 0.086, 0.086, 40), 0x46493f, 0.0035, 0.002)
    piece(f, oval(x, 1.235, 0.083, 0.083, 40), night, 0.005, 0.002)
  }
  piece(
    f,
    round([
      [1.12, 1.298],
      [1.138, 1.306],
      [1.153, 1.267],
      [1.18, 1.25],
      [1.196, 1.225],
      [1.191, 1.195],
      [1.175, 1.178],
      [1.155, 1.19],
      [1.12, 1.185],
      [1.09, 1.186],
      [1.064, 1.205],
      [1.06, 1.232],
      [1.072, 1.246],
      [1.1, 1.257],
      [1.116, 1.262],
    ]),
    0xaca592,
    0.014,
    0.008,
  )
  piece(f, oval(1.105, 1.243, 0.011, 0.008), 0x78808f, 0.0155, 0.0015)
  piece(f, oval(1.077, 1.208, 0.009, 0.005), night, 0.0155, 0.0015)
  piece(
    f,
    round([
      [1.492, 1.28],
      [1.51, 1.297],
      [1.54, 1.291],
      [1.564, 1.275],
      [1.571, 1.256],
      [1.592, 1.257],
      [1.581, 1.24],
      [1.59, 1.21],
      [1.575, 1.168],
      [1.55, 1.158],
      [1.52, 1.166],
      [1.492, 1.19],
      [1.482, 1.23],
      [1.485, 1.26],
    ]),
    0x8f9186,
    0.014,
    0.008,
  )
  piece(
    f,
    round([
      [1.55, 1.225],
      [1.575, 1.238],
      [1.588, 1.21],
      [1.575, 1.172],
      [1.56, 1.167],
      [1.55, 1.195],
    ]),
    0x8483a6,
    0.0155,
    0.0015,
  )
  piece(f, oval(1.543, 1.238, 0.006, 0.007), night, 0.017, 0.002)
  piece(
    f,
    [
      [1.8, 1.49],
      [1.86, 1.51],
      [1.885, 1.495],
      [1.915, 1.485],
      [1.941, 1.506],
      [1.932, 1.476],
      [1.908, 1.457],
      [1.908, 1.442],
      [1.93, 1.422],
      [1.965, 1.412],
      [1.986, 1.396],
      [1.977, 1.374],
      [1.94, 1.355],
      [1.915, 1.35],
      [1.905, 1.33],
      [1.905, 1.235],
      [1.832, 1.235],
      [1.815, 1.3],
      [1.8, 1.29],
    ],
    0xb9b097,
    0.034,
    0.014,
  )
  piece(
    f,
    [
      [1.801, 1.46],
      [1.801, 1.5],
      [1.83, 1.507],
      [1.845, 1.503],
      [1.862, 1.514],
      [1.886, 1.495],
      [1.88, 1.474],
      [1.856, 1.479],
      [1.838, 1.472],
      [1.82, 1.468],
    ],
    rust,
    0.036,
    0.004,
  )
  piece(
    f,
    round([
      [1.89, 1.428],
      [1.906, 1.443],
      [1.922, 1.432],
      [1.945, 1.414],
      [1.976, 1.403],
      [1.976, 1.385],
      [1.945, 1.364],
      [1.91, 1.366],
      [1.872, 1.376],
      [1.878, 1.386],
      [1.922, 1.39],
      [1.94, 1.4],
      [1.915, 1.414],
    ]),
    0xb08a48,
    0.036,
    0.004,
  )
  piece(f, oval(1.868, 1.363, 0.008, 0.011), night, 0.036, 0.004)
  // The horn curls round on itself.
  f.use('plaster', 0x5e5a48)
  f.tube(
    Array.from({ length: 25 }, (_, i): [number, number, number] => {
      const t = 0.5 + (i / 24) * 5.6
      const r = 1 - 0.012 * i
      return [fit(1.84 + 0.034 * r * Math.cos(t)), 1.386 + 0.044 * r * Math.sin(t), sheet + 0.0345]
    }),
    0.0016,
    5,
  )
}

type Packet = (
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colour?: number,
) => void
// Boxes stacked against the board: from, to, top, depth in front of it, height of one box.
const buff = 0x8d765c
const stacks: readonly (readonly [number, number, number, number, number, number])[] = [
  [0.47, 0.585, 1.1, 0.04, 0.062, cream],
  [0.47, 0.585, 1.24, 0.04, 0.045, cream],
  [0.47, 0.585, 1.36, 0.04, 0.06, 0x9a6845],
  [0.47, 0.585, 1.45, 0.04, 0.045, cream],
  [0.47, 0.585, 1.53, 0.04, 0.04, rust],
  [0.8, 0.868, 1.14, 0.04, 0.05, cream],
  [0.93, 0.99, 1.21, 0.035, 0.05, buff],
  [1.09, 1.165, 1.135, 0.045, 0.05, cream],
  [1.31, 1.435, 1.19, 0.045, 0.045, cream],
  [1.6, 1.67, 1.135, 0.045, 0.045, cream],
  [1.745, 1.81, 1.215, 0.04, 0.05, cream],
  [1.815, 1.905, 1.225, 0.045, 0.085, 0x6d8f72],
  [1.935, 2.14, 1.65, 0.05, 0.076, 0x9c9ba0],
]
function goods(f: Form, packet: Packet) {
  const base = heights.sill + 0.04
  f.use('oak', 0x64896d)
  f.box(1.12, heights.sill, sheet + 0.06, 1.7, base - heights.sill, 0.13, 0.002)
  let last = [0, base]
  for (const [a, b, top, z, h, colour] of stacks) {
    let y = a === last[0] ? last[1] : base
    const deep = 2 * z - 0.012
    while (y < top - h * 0.5) {
      const w = 0.949 * (b - a) * (0.97 + 0.03 * f.random())
      packet(f, fit((a + b) / 2) + 0.004 * (f.random() - 0.5), y, sheet + z, w, h - 0.0015, deep, colour)
      y += h
    }
    last = [a, y]
  }
  packet(f, fit(0.525), last[0] ? 1.533 : base, sheet + 0.04, 0.115, 0.095, 0.06, 0x86a083)
  // One low, uneven row along the glass.
  const colours = [cream, cream, buff, cream, rust, cream, buff, 0xa9a69c]
  for (let x = 0.36; x < 1.9;) {
    const w = 0.038 + 0.04 * f.random(),
      h = 0.024 + 0.018 * f.random()
    if (x > 1.3 && x < 1.4) {
      x += w
      continue
    }
    const n = 1 + Math.floor(2.8 * f.random())
    for (let i = 0; i < n; i++)
      packet(
        f,
        x + w / 2,
        base + i * h,
        -0.145,
        w - 0.003,
        h - 0.001,
        0.032,
        colours[Math.floor(f.random() * colours.length)],
      )
    x += w + 0.003
  }
}

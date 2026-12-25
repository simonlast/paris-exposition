// Curtains, figured glass, parasols, pots and clipped posts of La Maîtrise.
import * as T from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { beam, box, both, drum, group, relief } from '../../kit/kit.ts'
import { clamp, dice, fuse, painted, sheet, vase } from '../../kit/southKit.ts'

type P3 = readonly [x: number, y: number, z: number]
const tone = new T.Color()
export function shade(hex: number, k: number) {
  tone.setHex(hex)
  return new T.Color(clamp(tone.r * k), clamp(tone.g * k), clamp(tone.b * k)).getHex()
}

// Flat facets, each with its own paint and a slight lean, so that neighbours
// catch different parts of the sky. They face +z.
export class Facets {
  private at: number[] = []
  private out: number[] = []
  private paint: number[] = []
  private order: number[] = []
  add(points: readonly P3[], hex: number, leanX = 0, leanY = 0) {
    const n = this.at.length / 3
    const [a, b, c] = points
    const u = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const v = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    const normal = u.cross(v)
    const flip = normal.z < 0
    if (flip) normal.negate()
    normal.normalize()
    normal.x += leanX
    normal.y += leanY
    normal.normalize()
    tone.setHex(hex)
    for (const p of points) {
      this.at.push(...p)
      this.out.push(normal.x * 127, normal.y * 127, normal.z * 127, 0)
      this.paint.push(tone.r * 255 + 0.5, tone.g * 255 + 0.5, tone.b * 255 + 0.5, 255)
    }
    for (let i = 2; i < points.length; i++)
      this.order.push(n, flip ? n + i : n + i - 1, flip ? n + i - 1 : n + i)
  }
  make(name: string) {
    const g = new T.BufferGeometry()
    g.name = name
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.at), 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.out), 4, true))
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.paint), 4, true))
    g.setIndex(this.order)
    return g
  }
}

// Sheer curtains in loose folds seen through a polished pane: one flat sheet
// with the folds in its paint. `parted` leaves dark gaps between the lengths,
// `clear` one gap at a given place, as shares of the width.
type Gap = readonly [from: number, to: number]
function sheer(folds: number, seed: number, parted: number, clear: Gap = [0, 0], white = 170) {
  const r = dice(seed)
  const tones = [0.98, 1, 0.84, 0.58, 0.36, 0.56, 0.82]
  const edges: number[] = [0]
  for (let i = 0; i < folds; i++) edges.push(edges[i] + 0.35 + 1.9 * r() ** 2)
  const stops: [number, number][] = []
  let gap = 0
  for (let i = 0; i < folds; i++) {
    const depth = 0.25 + 0.75 * r()
    if (gap <= 0 && r() < parted) gap = 1 + Math.floor(3 * r())
    gap--
    for (let k = 0; k < tones.length; k++) {
      const u = (edges[i] + ((edges[i + 1] - edges[i]) * k) / tones.length) / edges[folds]
      const open = u > clear[0] && u < clear[1]
      stops.push([u, open ? 0.1 : gap >= 0 ? 0.09 + 0.05 * (k % 3) : 1 - (1 - tones[k]) * depth])
    }
  }
  stops.push([1, 0.9])
  const rows = 5,
    n = stops.length
  const position = new Float32Array(n * rows * 3),
    color = new Uint8Array(n * rows * 4),
    normal = new Int8Array(n * rows * 4),
    index: number[] = []
  for (let j = 0, k = 0; j < rows; j++)
    for (let i = 0; i < n; i++, k++) {
      const v = j / (rows - 1)
      // Folds wander a little towards the hem.
      const u = clamp(stops[i][0] + (1 - v) * 0.006 * Math.sin(i * 0.9 + seed))
      position.set([u - 0.5, v, 0], k * 3)
      const light = stops[i][1] * (0.86 + 0.14 * v) * (0.9 + 0.1 * Math.sin(stops[i][0] * 9 + seed))
      // The glass before it takes about a third of the light.
      color.set([white * light, 0.982 * white * light, 0.918 * white * light, 255], k * 4)
      normal.set([0, 0, 127, 0], k * 4)
      if (i && j) index.push(k - n - 1, k - n, k, k - n - 1, k, k - 1)
    }
  const g = new T.BufferGeometry()
  // The clear pane before it mirrors the trees across the garden, faintly, as in A47095 and
  // A45572S.
  g.name = 'glazed window, sheer'
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setIndex(index)
  return g
}
const lead = 0x25231f
export function frame(w: number, y: number, h: number, t = 0.028, colour = lead, z = 0.03) {
  for (const s of both) {
    box((s * (w - t)) / 2, y, z, t, h, 0.06, colour)
    box(0, s < 0 ? y : y + h - t, z, w - 2 * t, t, 0.058, colour)
  }
}
export function curtained(
  w: number,
  y: number,
  h: number,
  seed: number,
  {
    tint = 0xffffff,
    parted = 0.05,
    bare = false,
    white = 170,
    clear = undefined as Gap | undefined,
  } = {},
) {
  const folds = Math.max(4, Math.round(w * 15))
  relief(
    `maitrise-sheer-${folds}-${seed}`,
    () => sheer(folds, seed, parted, clear, white),
    0,
    y,
    0.012,
    w,
    h,
    1,
    tint,
  )
  // Where no frame shows, only the shadow along the edge of the wall. A45532S.
  if (bare) frame(w, y, h, 0.011, 0x6a655c, 0.02)
  else frame(w, y, h)
}

// The four lights that climb the curved stair, traced from A47095 enlarged five
// times. Points are in pixels of that enlargement, with the edges of each light
// first. The parapet hides the lowest sixth, where the last shapes run on. The
// smallest is seen too far from the side to trace, so it borrows the next one's
// upper part. The glass is grey, with a violet cast, dark shapes and white bars.
const smoke = 0x4b4955,
  dusk = 0x6d6b79,
  rust = 0x86706d,
  milk = 0xc6c7ca
type Traced = {
  edge: [left: number, right: number, top: number, foot: number]
  shapes: [number, number[]][]
}
const third: Traced = {
  edge: [450, 620, 200, 1200],
  shapes: [
    [dusk, [450, 215, 540, 200, 520, 260, 450, 300]],
    [smoke, [490, 275, 530, 262, 560, 330, 535, 350, 492, 318]],
    [milk, [540, 222, 610, 205, 600, 232, 550, 250]],
    [dusk, [560, 260, 620, 250, 620, 330, 585, 310]],
    [smoke, [450, 330, 500, 322, 545, 372, 450, 385]],
    [rust, [560, 385, 600, 380, 596, 412, 566, 412]],
    [dusk, [450, 392, 620, 400, 620, 440, 450, 428]],
    [smoke, [450, 428, 620, 440, 620, 482, 450, 474]],
    [milk, [450, 482, 620, 490, 620, 504, 450, 496]],
    [smoke, [450, 503, 620, 511, 620, 524, 450, 514]],
    [smoke, [450, 560, 490, 575, 552, 640, 540, 655, 450, 636]],
    [milk, [492, 566, 540, 590, 550, 622, 505, 585]],
    [dusk, [450, 650, 545, 668, 560, 700, 450, 690]],
    [smoke, [565, 560, 600, 600, 592, 700, 606, 800, 600, 870, 566, 840, 574, 700]],
    [milk, [604, 590, 620, 585, 620, 650, 608, 660]],
    [smoke, [450, 745, 480, 760, 552, 812, 556, 868, 520, 850, 450, 836]],
    [dusk, [500, 700, 552, 716, 552, 780, 505, 752]],
    [milk, [470, 850, 535, 868, 530, 910, 466, 892]],
    [smoke, [540, 860, 572, 870, 562, 912, 538, 906]],
    [rust, [450, 905, 620, 930, 620, 1040, 450, 965]],
    [milk, [468, 975, 620, 1050, 620, 1068, 466, 990]],
    [rust, [450, 1005, 620, 1080, 620, 1130, 450, 1120]],
    [smoke, [450, 1120, 620, 1130, 620, 1200, 450, 1200]],
  ],
}
const second: Traced = {
  edge: [210, 332, 360, 1230],
  shapes: [
    [dusk, [210, 378, 270, 366, 250, 420, 210, 440]],
    [smoke, [285, 400, 332, 385, 332, 440, 300, 450]],
    [smoke, [210, 430, 262, 428, 332, 446, 332, 466, 210, 458]],
    [milk, [210, 463, 332, 472, 332, 482, 210, 473]],
    [dusk, [240, 500, 300, 490, 290, 560, 250, 540]],
    [smoke, [262, 550, 312, 530, 332, 560, 332, 600, 290, 590]],
    [smoke, [210, 585, 240, 590, 292, 665, 270, 680, 210, 640]],
    [milk, [262, 600, 300, 640, 296, 662, 256, 620]],
    [dusk, [300, 640, 332, 660, 332, 740, 306, 720]],
    [smoke, [210, 690, 252, 700, 300, 770, 280, 790, 210, 750]],
    [milk, [228, 770, 262, 800, 240, 850, 222, 830]],
    [smoke, [262, 805, 332, 820, 332, 890, 290, 870, 244, 850]],
    [milk, [236, 860, 332, 912, 332, 924, 232, 872]],
    [dusk, [210, 890, 262, 905, 300, 960, 210, 950]],
    [smoke, [236, 965, 290, 980, 312, 1030, 262, 1040]],
    [rust, [210, 1030, 332, 1060, 332, 1130, 210, 1110]],
    [smoke, [210, 1110, 332, 1130, 332, 1230, 210, 1230]],
  ],
}
const figured: Traced[] = [
  { edge: [210, 332, 360, 1100], shapes: second.shapes },
  second,
  third,
  {
    edge: [762, 962, 45, 1220],
    shapes: [
      [smoke, [762, 85, 785, 88, 828, 112, 850, 158, 762, 190]],
      [milk, [838, 80, 880, 70, 876, 104, 846, 116]],
      [smoke, [762, 188, 850, 158, 962, 122, 962, 146, 860, 180, 762, 216]],
      [dusk, [762, 226, 830, 206, 962, 186, 962, 214, 862, 236, 762, 258]],
      [
        smoke,
        [
          828, 246, 866, 262, 858, 306, 908, 350, 948, 392, 960, 462, 922, 462, 906, 398, 860, 348, 824,
          318,
        ],
      ],
      [smoke, [914, 290, 942, 252, 962, 258, 960, 312, 926, 318]],
      [smoke, [794, 384, 824, 374, 840, 408, 826, 420, 800, 416]],
      [dusk, [846, 400, 872, 412, 858, 440, 838, 436]],
      [smoke, [762, 454, 962, 466, 962, 548, 762, 530]],
      [milk, [762, 449, 962, 461, 962, 467, 762, 455]],
      [milk, [762, 528, 962, 548, 962, 564, 762, 542]],
      [milk, [858, 440, 864, 442, 821, 528, 814, 526]],
      [milk, [934, 464, 940, 466, 896, 536, 889, 535]],
      [smoke, [762, 612, 800, 618, 890, 642, 884, 664, 762, 640]],
      [milk, [762, 646, 886, 668, 886, 678, 762, 656]],
      [smoke, [762, 668, 800, 674, 934, 706, 940, 744, 860, 730, 762, 702]],
      [dusk, [762, 722, 850, 746, 932, 788, 902, 802, 840, 780, 762, 762]],
      [smoke, [934, 596, 962, 606, 956, 740, 944, 868, 906, 888, 914, 800, 936, 740]],
      [smoke, [906, 850, 944, 868, 902, 922, 832, 988, 794, 1012, 762, 1004, 800, 968]],
      [smoke, [788, 856, 828, 850, 834, 876, 806, 892, 788, 882]],
      [dusk, [762, 900, 790, 896, 800, 940, 762, 964]],
      [milk, [950, 744, 958, 744, 960, 1040, 954, 1040]],
      [milk, [818, 996, 850, 1004, 962, 1050, 962, 1072, 812, 1022]],
      [smoke, [866, 996, 878, 982, 898, 984, 906, 1000, 896, 1016, 876, 1014]],
      [smoke, [916, 1000, 928, 986, 948, 990, 954, 1006, 944, 1022, 924, 1018]],
      [smoke, [762, 1030, 810, 1036, 900, 1072, 762, 1090]],
      [dusk, [762, 1100, 962, 1080, 962, 1130, 762, 1150]],
      [smoke, [762, 1160, 962, 1140, 962, 1220, 762, 1220]],
    ],
  },
]
function ascending(h: number, i: number) {
  const f = new Facets(),
    r = dice(91 + i * 17),
    w = 0.38
  const { edge, shapes } = figured[i]
  const [left, right, top, foot] = edge
  const at = (x: number, y: number, z: number): P3 => [
    w * (clamp((x - left) / (right - left), 0, 1) - 0.5),
    h * clamp((foot - y) / (foot - top), 0, 1),
    z,
  ]
  // The clear ground is leaded in tall uneven quarries.
  for (let y = top; y < foot;) {
    const next = Math.min(foot, y + 60 + 70 * r()),
      split = left + (right - left) * (0.3 + 0.4 * r())
    for (const [a, b] of [
      [left, split],
      [split, right],
    ])
      f.add(
        [at(a, y, 0), at(b, y, 0), at(b, next, 0), at(a, next, 0)],
        shade(0x8f9099, 0.88 + 0.2 * r()),
        0.12 * (r() - 0.5),
        0.12 * (r() - 0.5),
      )
    y = next
  }
  shapes.forEach(([hex, line], k) => {
    const pts: P3[] = []
    for (let j = 0; j < line.length; j += 2) pts.push(at(line[j], line[j + 1], 0.003 + 0.0002 * k))
    f.add(pts, shade(hex, 0.88 + 0.24 * r()), 0.14 * (r() - 0.5), 0.14 * (r() - 0.5))
  })
  return f.make('glazed ascending light')
}
export function ascendingLight(y: number, h: number, i: number) {
  relief('maitrise-ascending-' + i, () => ascending(h, i), 0, y, 0.03, 1, 1, 1, 0xffffff)
  frame(0.4, y, h, 0.022, lead, 0.03)
}
// The tall blue window beside the garden stair, traced from A45532S: a cluster
// of pointed blades round a dark slit, over a fan of shards. Points are in
// pixels of the plate enlarged 5.7 times, from the middle of the window's head.
// The plate is even about the middle, so one half is drawn and turned over.
// Bushes hide the lowest fifth, where the shards are simply run on.
const blades: [tone: number, outline: number[]][] = [
  [0x27304a, [0, 20, 150, 110, 255, 50, 300, 60, 290, 380, 110, 330]],
  [0x35405f, [110, 60, 205, 130, 115, 340]],
  [0x2c3650, [205, 130, 290, 60, 300, 380]],
  [0x3a4568, [110, 330, 300, 380, 300, 640, 180, 700, 120, 560]],
  [0x7d84a0, [205, 135, 115, 340, 130, 700, 180, 480]],
  [0x8a90ab, [205, 135, 180, 480, 290, 630, 300, 380]],
  [0x969cb6, [0, 30, 55, 180, 60, 830, 15, 800, 18, 640, 0, 440]],
  [0x8389a6, [55, 180, 110, 330, 105, 700, 60, 830]],
  [0x05060a, [0, 480, 18, 640, 15, 800, 0, 830]],
  [0x54649a, [180, 490, 135, 700, 175, 650]],
  [0x6470a0, [180, 490, 175, 650, 290, 630]],
  [0x303a54, [290, 650, 175, 660, 140, 740, 240, 830, 300, 800]],
  [0x05060a, [285, 805, 225, 770, 225, 800, 285, 838]],
  [0x59627f, [135, 700, 110, 800, 60, 960, 130, 980]],
  [0x485170, [135, 700, 130, 980, 215, 830]],
  [0x2b3450, [215, 830, 130, 980, 165, 1020, 215, 930]],
  [0x343d58, [215, 840, 300, 810, 317, 880, 215, 940]],
  [0x656f94, [0, 790, 85, 935, 0, 1050]],
  [0x7a84a8, [0, 850, 62, 940, 0, 1035]],
  [0x05060a, [62, 832, 86, 846, 90, 876, 74, 930, 46, 884, 44, 850]],
  [0x3b4663, [85, 935, 130, 980, 65, 1090, 0, 1050]],
  [0x2a3450, [215, 930, 317, 880, 317, 1010, 215, 1080]],
  [0x506390, [217, 1092, 317, 1010, 317, 1200, 215, 1240]],
  [0x05060a, [165, 1020, 210, 1022, 215, 1090, 190, 1105, 168, 1096]],
  [0x05060a, [170, 1112, 215, 1118, 220, 1244, 196, 1262]],
  [0x2a3148, [0, 1040, 65, 1090, 95, 1290, 0, 1250]],
  [0x4a5474, [0, 1060, 30, 1110, 0, 1240]],
  [0x737e9c, [65, 1090, 130, 980, 165, 1100, 180, 1270, 95, 1290]],
  [0x5b6784, [65, 1090, 120, 1130, 95, 1290]],
  [0x05060a, [260, 1250, 317, 1222, 317, 1712, 292, 1712]],
  [0x35425f, [196, 1266, 260, 1252, 292, 1712, 200, 1712]],
  [0x44506f, [95, 1292, 180, 1272, 200, 1712, 130, 1712]],
  [0x5a6685, [0, 1252, 95, 1292, 60, 1712, 0, 1712]],
  [0x39435f, [95, 1292, 130, 1712, 60, 1712]],
]
// Pale lines of lead that cross several pieces.
const leads = [
  [0, 20, 150, 110, 255, 45],
  [120, 55, 205, 130, 300, 380],
  [255, 45, 317, 420],
  [175, 655, 300, 630],
  [300, 600, 165, 770, 100, 960],
  [317, 780, 150, 1010, 60, 1300],
  [317, 870, 215, 935, 130, 990],
  [215, 1088, 317, 1010],
  [196, 1262, 317, 1222],
  [0, 790, 85, 935, 170, 1105],
  [0, 1250, 95, 1292, 200, 1262],
]
function starWindow(w: number, h: number) {
  const f = new Facets(),
    r = dice(411)
  const scale = w / 634
  const at = (x: number, y: number, s: number, z: number): P3 => [
    clamp(s * x * scale, -w / 2, w / 2),
    clamp(h - y * (h / 1712), 0, h),
    z,
  ]
  f.add([at(-317, 0, 1, 0), at(317, 0, 1, 0), at(317, 1712, 1, 0), at(-317, 1712, 1, 0)], 0x10131f)
  for (const s of both) {
    blades.forEach(([tone, line], k) => {
      const pts: P3[] = []
      for (let i = 0; i < line.length; i += 2) pts.push(at(line[i], line[i + 1], s, 0.002 + 0.0001 * k))
      const dark = tone === 0x05060a
      f.add(
        pts,
        shade(tone, dark ? 1 : 0.9 + 0.2 * r()),
        dark ? 0 : 0.1 * (r() - 0.5),
        0.1 * (r() - 0.5),
      )
    })
    for (const line of leads)
      for (let i = 2; i < line.length; i += 2) {
        const [x, y, X, Y] = line.slice(i - 2, i + 2)
        const l = Math.hypot(X - x, Y - y),
          a = (-2.6 * (Y - y)) / l,
          b = (2.6 * (X - x)) / l
        f.add(
          [
            at(x + a, y + b, s, 0.007),
            at(X + a, Y + b, s, 0.007),
            at(X - a, Y - b, s, 0.007),
            at(x - a, y - b, s, 0.007),
          ],
          0x8d96ae,
        )
      }
  }
  return f.make('glazed feathers')
}
export function featherLight(w: number, y: number, h: number) {
  relief('maitrise-star-window', () => starWindow(w, h), 0, y, 0.014, 1, 1, 1, 0xffffff)
  frame(w, y, h, 0.018)
}

// Pots and dishes packed along the glass shelves in A47095 and plate 193.
// Their outlines follow the plates, their glazes are estimates.
type Profile = [number, number][]
const glaze = (body: number, neck: number, top: number) => (_x: number, y: number) =>
  y > top ? neck : shade(body, 0.86 + 0.28 * Math.abs(Math.sin(y * 71)))
function handle(x: number, y: number, r: number, paint: number, tilt = 0) {
  return painted(
    new T.TorusGeometry(r, 0.011, 5, 12, Math.PI * 1.1)
      .rotateZ(-Math.PI * 0.55 + tilt)
      .translate(x, y, 0),
    paint,
  )
}
const ware: (() => T.BufferGeometry)[] = [
  // Full-bodied jar.
  () =>
    vase(
      [
        [0, 0],
        [0.065, 0],
        [0.12, 0.05],
        [0.135, 0.12],
        [0.105, 0.19],
        [0.062, 0.215],
        [0.06, 0.24],
        [0.078, 0.25],
        [0.066, 0.246],
        [0, 0.2],
      ] as Profile,
      18,
      glaze(0x7c5a3c, 0xa88a5e, 0.2),
    ),
  // Low footed bowl.
  () =>
    vase(
      [
        [0, 0],
        [0.05, 0],
        [0.046, 0.022],
        [0.11, 0.06],
        [0.142, 0.115],
        [0.146, 0.125],
        [0.134, 0.115],
        [0.09, 0.062],
        [0, 0.04],
      ] as Profile,
      20,
      glaze(0xcdbf9f, 0x6d4a30, 0.108),
    ),
  // Covered pot with a knob.
  () =>
    vase(
      [
        [0, 0],
        [0.075, 0],
        [0.108, 0.035],
        [0.112, 0.09],
        [0.09, 0.135],
        [0.098, 0.14],
        [0.07, 0.17],
        [0.022, 0.186],
        [0.03, 0.205],
        [0.018, 0.222],
        [0, 0.224],
      ] as Profile,
      18,
      glaze(0x8f8871, 0x5c4a36, 0.137),
    ),
  // Teapot.
  () =>
    fuse(
      vase(
        [
          [0, 0],
          [0.06, 0],
          [0.112, 0.045],
          [0.118, 0.085],
          [0.085, 0.135],
          [0.05, 0.15],
          [0.02, 0.158],
          [0.022, 0.175],
          [0, 0.182],
        ] as Profile,
        18,
        glaze(0x3d4a52, 0x3d4a52, 1),
      ),
      painted(
        new T.CylinderGeometry(0.01, 0.02, 0.12, 8).rotateZ(-0.75).translate(0.145, 0.1, 0),
        0x3d4a52,
      ),
      painted(new T.TorusGeometry(0.075, 0.009, 5, 14, Math.PI).translate(0, 0.135, 0), 0x2a2620),
    ),
  // Tall bottle.
  () =>
    vase(
      [
        [0, 0],
        [0.05, 0],
        [0.072, 0.04],
        [0.076, 0.12],
        [0.048, 0.18],
        [0.024, 0.22],
        [0.022, 0.285],
        [0.034, 0.3],
        [0.024, 0.298],
        [0, 0.26],
      ] as Profile,
      16,
      glaze(0x9a8a62, 0x574028, 0.2),
    ),
  // Jug.
  () =>
    fuse(
      vase(
        [
          [0, 0],
          [0.062, 0],
          [0.092, 0.05],
          [0.09, 0.105],
          [0.058, 0.165],
          [0.066, 0.215],
          [0.055, 0.212],
          [0, 0.15],
        ] as Profile,
        16,
        glaze(0xb6a27a, 0xb6a27a, 1),
      ),
      handle(0.075, 0.13, 0.05, 0xa08c66),
    ),
  // Dish stood on its edge.
  () =>
    painted(
      new T.LatheGeometry(
        (
          [
            [0, 0],
            [0.07, 0.004],
            [0.13, 0.026],
            [0.134, 0.022],
            [0.07, -0.008],
            [0, -0.01],
          ] as Profile
        ).map(([x, y]) => new T.Vector2(x, y)),
        24,
      )
        .rotateX(1.32)
        .translate(0, 0.13, -0.05),
      (x, y) => {
        const q = Math.hypot(x, y - 0.13)
        return q > 0.112 ? 0x54606a : q > 0.075 ? 0xdcd2b8 : q > 0.03 ? 0x9c6a43 : 0xdcd2b8
      },
    ),
]
// Mostly dark, greyish wares in A47095, with a few paler ones among them.
const glazes = [0x6c7780, 0x566068, 0x7d868b, 0x626b72, 0xa9b1b4, 0x4b545c]
function shelfOfPots(w: number, y: number, room: number, seed: number) {
  const r = dice(seed)
  for (let x = -w / 2 + 0.09; x < w / 2 - 0.05;) {
    const k = Math.floor(ware.length * r())
    const size = (0.62 + 0.42 * r()) * Math.min(1.15, room / 0.31)
    const half = 0.105 * size
    if (x + half > w / 2) break
    relief(
      'maitrise-ware-' + k,
      ware[k],
      x + half * 0.6,
      y,
      -0.16 + 0.12 * (r() - 0.5),
      size,
      size * (0.85 + 0.3 * r()),
      size,
      glazes[Math.floor(6 * r())],
      360 * r(),
    )
    x += half * (1.1 + 0.55 * r())
  }
}
// The north porch shows big things: white boxes, a wide bowl and a ribbed crock.
function crock() {
  return painted(
    new T.LatheGeometry(
      Array.from({ length: 29 }, (_, i) => {
        const t = i / 28
        return new T.Vector2(
          (i === 28 ? 0 : 1) * (0.2 + 0.055 * Math.sin(t * 2.7) + 0.007 * Math.cos(i * 2.1)),
          0.5 * t,
        )
      }),
      28,
    ),
    (_x, y) => (y > 0.46 ? 0x8d7c5e : y % 0.09 < 0.02 ? 0xb9ab8c : 0xece5d2),
  )
}
export function showcase(w: number, h: number, seed: number, big = false) {
  // Origin at the middle of the sill, on the face of the wall.
  const gilt = 0xb99654
  box(0, 0, -0.36, w, h, 0.02, big ? 0x3a332a : 0xefe9dc)
  for (const s of both) {
    box(s * (w / 2 - 0.02), 0, 0.012, 0.04, h, 0.045, gilt)
    box(0, s < 0 ? 0 : h - 0.04, 0.012, w - 0.08, 0.04, 0.045, gilt)
    box(s * (w / 2 - 0.008), 0, -0.18, 0.016, h, 0.34, 0xe2dccb)
    box(0, s < 0 ? 0 : h - 0.016, -0.18, w, 0.016, 0.34, 0xe2dccb)
  }
  if (big) {
    // A47206S shows white boxes in a stack at the right and a low pale shape at
    // the left. Lids and the bowl are inferred.
    for (const [x, y, wide, tall, turn, color] of [
      [0.2, 0.03, 0.5, 0.27, 4, 0xf0e9da],
      [0.19, 0.31, 0.44, 0.2, -7, 0xe9dfce],
      [0.43, 0.03, 0.2, 0.17, -12, 0xc99a84],
    ])
      group(x * w, y, -0.19, turn, () => {
        box(0, 0, 0, wide, tall, 0.24, color)
        box(0, tall * 0.72, 0, wide + 0.014, tall * 0.28 + 0.006, 0.254, 0xf4eee1)
      })
    relief('maitrise-ware-1', ware[1], -0.27 * w, 0.03, -0.17, 1.75, 1.5, 1.05, 0xf6efe0)
    relief('maitrise-crock', crock, -0.08 * w, 0.03, -0.24, 0.42, 0.56, 0.36, 0xded3bd)
    return
  }
  const shelves = h > 1.4 ? 4 : 3
  for (let i = 0; i < shelves; i++) {
    const y = 0.03 + (i * (h - 0.06)) / shelves
    if (i) box(0, y - 0.012, -0.19, w - 0.05, 0.012, 0.3, 0xaab3a8)
    shelfOfPots(w - 0.1, y, (h - 0.06) / shelves - 0.05, seed + i * 7)
  }
  box(0.27 * w, 0.03, -0.045, 0.016, h - 0.06, 0.016, gilt)
}

// White parasols with a worked border and a turned finial. Plate 193 and
// A47206S. `deep` gives the bell-shaped ones their long hanging border.
function canopy(deep: boolean) {
  const ribs = 12,
    across = ribs * 6,
    hem = deep ? 0.42 : 0.16
  const radius = (v: number) => (deep ? Math.sin(v * 1.35) * 0.98 : v)
  const cream = 0xf3eee0,
    thread = 0xb7a98a
  const top = sheet(
    across,
    8,
    (u, v) => {
      const a = u * 6.28318,
        sag = Math.abs(Math.sin(u * ribs * Math.PI))
      const r = 0.03 + radius(1 - v) * 0.97 * (1 - 0.035 * sag)
      return [
        r * Math.sin(a),
        (deep ? 0.5 : 0.3) * v ** (deep ? 0.7 : 1.15) - 0.03 * sag * (1 - v),
        r * Math.cos(a),
      ]
    },
    (x, _y, z) => {
      const r = Math.hypot(x, z)
      return r > 0.78 && r < 0.84 ? thread : cream
    },
  )
  // The border hangs in points, with rows of openwork.
  const border = sheet(
    across,
    5,
    (u, v) => {
      const a = u * 6.28318,
        sag = Math.abs(Math.sin(u * ribs * Math.PI)),
        point = 0.8 + 0.2 * Math.abs(Math.cos(u * ribs * 3 * Math.PI))
      const r = (1 - 0.034 * sag) * (deep ? 1 + 0.06 * (1 - v) : 1.002)
      return [r * Math.sin(a), -0.03 * sag - hem * point * (1 - v), r * Math.cos(a)]
    },
    cream,
  )
  const p = border.attributes.position,
    c = border.attributes.color as T.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const column = i % (across + 1),
      row = Math.floor(i / (across + 1))
    const hole = (row === 2 || row === 3) && column % 3 === 1
    if (hole) c.setXYZ(i, 0.6, 0.54, 0.43)
  }
  // Thin white cotton in the sun is nearly as bright from below, as over the end
  // terrace in A47095. So the underside keeps the light of the upper side.
  const back = (g: T.BufferGeometry) => {
    const b = g.clone(),
      ix = b.index!.array
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i]
      ix[i] = ix[i + 1]
      ix[i + 1] = t
    }
    return b
  }
  return fuse(top, border, back(top), back(border))
}
export function parasol(x: number, y: number, z: number, radius: number, pole: number, deep = false) {
  const wood = 0xc9b083
  drum(x, y, z, 0.021, pole + 0.34 * radius, wood, 8)
  drum(x, y, z, 0.16, 0.05, 0x8f8672, 12)
  const crown = y + pole + (deep ? 0.5 : 0.3) * radius
  relief(
    'maitrise-parasol-' + deep,
    () => canopy(deep),
    x,
    y + pole,
    z,
    radius,
    radius,
    radius,
    0xffffff,
    x * 57,
  )
  relief(
    'maitrise-finial',
    () =>
      vase(
        [
          [0, 0],
          [0.045, 0],
          [0.05, 0.03],
          [0.02, 0.05],
          [0.042, 0.09],
          [0.03, 0.13],
          [0.012, 0.15],
          [0.02, 0.17],
          [0, 0.2],
        ] as Profile,
        10,
        0xb08c56,
      ),
    x,
    crown - 0.02,
    z,
    1,
    1,
    1,
    0xffffff,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.2
    beam(
      x,
      y + pole - 0.02,
      z,
      x + Math.sin(a) * radius * 0.55,
      y + pole + 0.1 * radius,
      z + Math.cos(a) * radius * 0.55,
      0.012,
      0.012,
      wood,
    )
  }
}

// Clipped box in a thin band, and the slim round posts at its corners. The
// foliage stands within a few centimetres of the shears.
export function band(x: number, y: number, z: number, w: number, d: number, h: number) {
  const r = dice(Math.round(x * 91 + z * 57 + y * 13) + 7000)
  box(x, y, z, w - 0.08, h - 0.04, d - 0.08, 0x1c2412)
  const tiles: Seedling[] = []
  const side = (long: number, wide: number, at: (u: number, v: number) => P3, normal: P3) => {
    const nu = Math.max(1, Math.round(long / 0.165)),
      nv = Math.max(1, Math.round(wide / 0.15))
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const p = at((i + 0.5 + 0.5 * (r() - 0.5)) / nu - 0.5, (j + 0.5 + 0.3 * (r() - 0.5)) / nv)
        tiles.push({
          x: p[0] - normal[0] * 0.055,
          y: p[1] - normal[1] * 0.055,
          z: p[2] - normal[2] * 0.055,
          size: 0.62 + 0.14 * r(),
          height: 0.55 + 0.16 * r() ** 2,
          turn: r() * 6.3,
          tilt: new T.Vector3(...normal)
            .add(new T.Vector3(0.34 * (r() - 0.5), 0.2 * r(), 0.34 * (r() - 0.5)))
            .normalize(),
          // Dark against the walls and the sky in A45572S and A47206S.
          shade: (normal[1] ? 0.5 : 0.62) + 0.2 * (1 - (p[1] - y) / h),
        })
      }
  }
  for (const s of both) {
    side(d, h, (u, v) => [x + (s * w) / 2, y + v * h, z + u * d], [s, 0, 0])
    side(w, h, (u, v) => [x + u * w, y + v * h, z + (s * d) / 2], [0, 0, s])
  }
  side(w, d, (u, v) => [x + u * w, y + h, z + (v - 0.5) * d], [0, 1, 0])
  grow('box', tiles)
}
export function post(
  x: number,
  y: number,
  z: number,
  h: number,
  radius = 0.17,
  tip = 0.86,
  shade = 0.58,
) {
  const r = dice(Math.round(x * 91 + z * 57) + 9000)
  drum(x, y, z, radius - 0.055, h - 0.05, 0x1a2110, 10, tip)
  const tiles: Seedling[] = []
  const rows = Math.round(h / 0.13),
    n = Math.round((radius * 8) / 0.17)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2 + 0.3 * (r() - 0.5)) * 2 * Math.PI) / n
      const t = (j + 0.5) / rows,
        q = radius * (1 - (1 - tip) * t) - 0.055
      tiles.push({
        x: x + Math.sin(a) * q,
        y: y + t * h,
        z: z + Math.cos(a) * q,
        size: 0.6 + 0.12 * r(),
        height: 0.6 + 0.3 * r(),
        turn: r() * 6.3,
        tilt: new T.Vector3(Math.sin(a), 0.15 * r(), Math.cos(a)).normalize(),
        shade: shade + 0.2 * (1 - t),
      })
    }
  const top = radius * tip
  for (let i = 0; i < Math.max(1, Math.round((top * top) / 0.02)); i++) {
    const a = i * 2.4,
      q = top * 0.8 * Math.sqrt(i / Math.max(1, (top * top) / 0.02))
    tiles.push({
      x: x + q * Math.cos(a),
      y: y + h - 0.05,
      z: z + q * Math.sin(a),
      size: 0.8,
      height: 0.9,
      turn: r() * 6,
      tilt: new T.Vector3(0, 1, 0),
    })
  }
  grow('box', tiles)
}
// A light creeper of small leaves up a post, thin in places, with loose ends.
// Thick under the pergola and thin at the foot, where the wires show through.
// A47095 and A45572S.
export function creeper(x: number, y: number, z: number, w: number, h: number, seed: number) {
  const r = dice(seed)
  const tiles: Seedling[] = []
  const lean = 0.5 * (r() - 0.5)
  for (let t = 0; t < 1; t += 0.045 / h) {
    const wide = w * (0.55 + 0.35 * Math.sin(t * 9 + seed) + 0.35 * t)
    if (r() < 0.05 + 0.62 * (1 - t) ** 1.3) continue
    const u = r() - 0.5
    tiles.push({
      x: x + u * wide + lean * 0.12 * Math.sin(t * 7),
      y: y + t * h,
      z: z + 0.05 * r(),
      size: 0.3 + 0.26 * r(),
      height: 0.45 + 0.5 * r(),
      turn: r() * 6.3,
      tilt: new T.Vector3(1.3 * u + 0.5 * (r() - 0.5), 0.5 * (r() - 0.6), 0.75).normalize(),
      shade: 0.3 * r(),
    })
  }
  grow('box', tiles)
}
// A pale rose tied to a post, over the creeper. A45532S.
export function rambler(x: number, y: number, z: number, h: number, seed: number) {
  const r = dice(seed)
  for (let i = 0; i < 2; i++)
    grow('pillarRose', [
      {
        x: x + 0.12 * (r() - 0.5),
        y,
        z: z + 0.03 * i,
        size: 0.8 + 0.2 * r(),
        height: (h / 2.5) * (i ? 0.7 : 0.98),
        turn: 0.3 * (r() - 0.5),
        colour: [0xf2e6dc, 0xe9c4bd][(seed + i) % 2],
      },
    ])
}
const blush = [0xf2e4da, 0xe9c6bf, 0xf3ece2, 0xe2b2ac]
// The same rose grown full: hanks from the sill to the beam, thickest at the
// top, where they lean out and hang. A45532S.
export function roseColumn(x: number, y: number, z: number, h: number, seed: number) {
  const r = dice(seed)
  const n = Math.round(h * 5)
  grow(
    'wallRose',
    Array.from({ length: n }, (_, i) => {
      const t = i / n
      return {
        x: x + (0.12 + 0.2 * t) * (r() - 0.5) * 2,
        y: y + t * (h - 0.55),
        z: z + 0.06 + 0.1 * t * r(),
        size: 0.62 + 0.35 * t + 0.15 * r(),
        height: 0.62 + 0.25 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.7 * (r() - 0.5), 1, 0.25 + 0.35 * r() * t).normalize(),
        colour: blush[Math.floor(4 * r())],
        shade: 0.15 * r(),
      }
    }),
  )
}
// Shoots lying over the beams, and ends that hang down between them.
export function roseOver(x: number, y: number, z: number, w: number, seed: number) {
  const r = dice(seed)
  grow(
    'wallRose',
    Array.from({ length: Math.round(w * 12) }, (_, i) => {
      const hangs = i % 4 === 3
      return {
        x: x + w * (r() - 0.5),
        y: y - (hangs ? 0.08 : 0),
        z: z + 0.8 * (r() - 0.4),
        size: 0.72 + 0.34 * r(),
        height: hangs ? 0.42 : 0.34 + 0.24 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(r() - 0.5, hangs ? -0.9 : 0.75, 0.8 * (r() - 0.4)).normalize(),
        colour: blush[Math.floor(4 * r())],
      }
    }),
  )
}
// Pale bush roses in a row before a window. A45532S.
export function roseRow(x: number, y: number, z: number, w: number, seed: number) {
  const r = dice(seed)
  const n = Math.round(w * 5)
  grow(
    'troughRose',
    Array.from({ length: n }, (_, i) => ({
      x: x + w * ((i + 0.5 + 0.7 * (r() - 0.5)) / n - 0.5),
      y,
      z: z + 0.12 * (r() - 0.5),
      size: 0.8 + 0.3 * r(),
      height: 0.65 + 0.4 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.4 * (r() - 0.5), 1, 0.35 * r()).normalize(),
      colour: blush[Math.floor(4 * r())],
    })),
  )
}
// Low mixed plants along a trough: leafy sprigs with a few small flowers.
export function windowRow(
  x: number,
  y: number,
  z: number,
  w: number,
  tall: number,
  seed: number,
  flowering = 0.12,
) {
  const r = dice(seed)
  const sprigs: Seedling[] = [],
    blooms: Seedling[] = []
  for (let px = -w / 2 + 0.06; px < w / 2 - 0.04; px += 0.085) {
    const h = tall * (0.6 + 0.3 * Math.sin(px * 2.7 + seed) + 0.45 * r())
    const plant = {
      x: x + px,
      y,
      z: z + 0.14 * (r() - 0.5),
      size: h * 1.25,
      height: h,
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.5 * (r() - 0.5), 1, 0.45 * r()).normalize(),
    }
    if (r() < flowering)
      blooms.push({
        ...plant,
        colour: (flowering > 0.12 ? [0xf0e4da, 0xe8c9c2, 0xdfa9a4] : [0xc65a4a, 0xd98a7c, 0xe6c7b8])[
          Math.floor(3 * r())
        ],
      })
    else sprigs.push(plant)
  }
  grow('privet', sprigs)
  grow('rose', blooms)
}
// A hedge round the edge of a flat roof.
export function rim(x: number, y: number, z: number, w: number, d: number, h: number, t = 0.34) {
  for (const s of both) {
    band(x, y, z + s * (d / 2 - t / 2), w, t, h)
    band(x + s * (w / 2 - t / 2), y, z, t, d - 2 * t, h)
  }
}

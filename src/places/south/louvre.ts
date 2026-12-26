// Studium Louvre, the pavilion of the Grands Magasins du Louvre by Albert
// Laprade. Dimensions come from the joint fit in louvreSites.ts. Seven sides
// repeat the south-east front of A45551 and A45506, and the entrance is on the east.
import { chair as fullSize } from '../../kit/furniture/index.ts'
import { stackedChair } from '../../kit/furniture/stacked.ts'
import { bicycle } from '../../kit/furniture/street.ts'
import * as T from 'three'
import { spread } from '../../kit/signs/block.ts'
import { solid } from '../../kit/signs/solid.ts'
import type { Place } from '../../world/model.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { backedPane, box, drum, finish, group, relief, both, sized } from '../../kit/kit.ts'
import {
  blooms,
  clamp,
  dice,
  ease,
  fuse,
  hewn,
  hedge,
  painted,
  planting,
  sheet,
  slab,
  softSlab,
  turned,
  vase,
  type V3,
} from '../../kit/southKit.ts'
import { ragged } from '../../ground/bank.ts'
import { balls, bannerTop, bedLength, beds, form, lawns, site, turfHeight } from './louvreSites.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf1eee8,
  cream = 0xe7e3db,
  gilt = 0xd8c084,
  iron = 0x2b3338,
  teal = 0x8a9e9f
const { wall, eave, sill, post, capital, edge } = form
const slope = Math.tan(Math.PI / 8)
const middle = (post[0] + post[1]) / 2
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('studium-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// Block capitals as strokes in a unit cell.
type Line = [number, number][]
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 6): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)]
  })
// Square post with three flutes a side, one gilt band and a plain abacus.
function column() {
  const r = (post[1] - post[0]) / 2,
    outline: [number, number][] = []
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2,
      c = Math.cos(a),
      n = Math.sin(a)
    const put = (u: number, v: number) => outline.push([u * c - v * n, u * n + v * c])
    put(-r, r)
    for (const q of [-1, 0, 1]) {
      const m = q * 0.098
      for (const [o, d] of [
        [-0.038, 0],
        [-0.022, 0.022],
        [0.022, 0.022],
        [0.038, 0],
      ])
        put(m + o, r - d)
    }
  }
  // Walk clockwise in plan so the faces look outward.
  const n = outline.length
  const shaft = sheet(
    n * 2 - 1,
    1,
    (u, v) => {
      const k = Math.round(u * (n * 2 - 1)),
        [x, z] = outline[(n * 2 - ((k + 1) >> 1)) % n]
      return [-x, v * 7.2, z]
    },
    (x, _, z) => (Math.max(Math.abs(x), Math.abs(z)) < r - 0.01 ? 0xe2dfd8 : white),
  ).toNonIndexed()
  shaft.computeVertexNormals()
  const roll = dice(39),
    parts = [
      shaft,
      slab(0, 7.18, 0, 0.35, 0.3, 0.35, 0xe4d9bd),
      slab(0, 7.46, 0, 0.45, 0.11, 0.45, white),
    ]
  // Hanging gilt leaves under the abacus.
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        parts.push(
          painted(
            new T.SphereGeometry(0.05, 5, 4)
              .scale(1, 1.25 - 0.35 * j, 0.55)
              .translate((i - 1.5) * 0.1, 7.4 - j * 0.1 - 0.05 * (i % 2), 0.185)
              .rotateY((s * Math.PI) / 2),
            mix(0xb9a270, 0xf0e3bd, roll()),
          ),
        )
  return fuse(...parts)
}

// Lace over gilt glazing bars, three panes across.
const curtainWidth = form.window[1] - form.window[0]
function lace() {
  const w = curtainWidth,
    low = 0.86,
    h = form.head - low
  const cloth = sheet(
    56,
    64,
    (u, v) => [(u - 0.5) * w, low + v * h, 0.006 * Math.sin(u * 82)],
    (x, y) => {
      const spot = noise(x * 34, y * 34)
      return mix(
        0xc3c1b8,
        0xf1eee3,
        clamp(0.55 + 0.16 * Math.sin((x / w + 0.5) * 82 + 1.2) + spot * 0.5 - 0.2),
      )
    },
  )
  const parts = [cloth]
  for (const x of [-0.5, -1 / 6, 1 / 6, 0.5])
    parts.push(slab(x * w * 0.96, low, 0.035, 0.035, h, 0.04, 0xd3c49c))
  for (let i = 0; i < 6; i++)
    parts.push(slab(0, form.head - 0.03 - i * 0.478, 0.037, w, 0.034, 0.04, 0xd3c49c))
  parts.push(
    slab(0, form.head - 0.02, 0.06, w + 0.02, 0.07, 0.1, 0xe2d6b8),
    slab(0, form.head + 0.05, 0.075, w + 0.04, 0.025, 0.13, 0x6d6352),
  )
  const g = fuse(...parts)
  g.name = 'glazed-lace'
  return g
}
// The panel above each window: cream plaster with a few shallow cuts. What they drew
// can't be read, so only the lines that A46181X shows are there, in parts of the panel.
const cuts: Line[] = [
  [
    [0.13, 0.27],
    [0.18, 0.39],
    [0.25, 0.46],
    [0.31, 0.41],
    [0.355, 0.5],
  ],
  [
    [0.35, 0.03],
    [0.365, 0.13],
    [0.355, 0.17],
  ],
  [
    [0.49, 0.42],
    [0.55, 0.51],
    [0.595, 0.6],
  ],
  [
    [0.6, 0.31],
    [0.585, 0.38],
    [0.6, 0.46],
  ],
  [
    [0.63, 0.24],
    [0.605, 0.3],
  ],
  [
    [0.69, 0.52],
    [0.72, 0.68],
  ],
  [
    [0.75, 0.55],
    [0.765, 0.72],
  ],
  [
    [0.85, 0.6],
    [0.88, 0.77],
  ],
  [
    [0.77, 0.07],
    [0.8, 0.16],
  ],
  [
    [0.87, 0.12],
    [0.93, 0.15],
    [0.98, 0.25],
  ],
  [
    [0.18, 0.55],
    [0.19, 0.68],
  ],
]
function overdoor() {
  const w = curtainWidth,
    h = 0.44
  const away = (x: number, y: number) => {
    let near = 1
    for (const line of cuts)
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = [line[i - 1][0] * w, (1 - line[i - 1][1]) * h],
          [bx, by] = [line[i][0] * w, (1 - line[i][1]) * h]
        const t = clamp(
          ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
        )
        near = Math.min(near, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
      }
    return near
  }
  // Raised on one side of a line and falling sharply to it.
  const cut = (x: number, y: number) => ease(0.009, 0, away(x + w / 2, y))
  return sheet(
    110,
    44,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = v * h
      return [x, y, 0.012 - 0.009 * cut(x, y) + 0.005 * noise(x * 6, y * 6)]
    },
    (x, y) => mix(0xefe9dc, 0xb9ae98, 0.32 * cut(x, y)),
  )
}

// Openwork over a corner case, read from A45506 at full size: two crossed bands
// that end in scrolls, a draped garland with a tassel at each end, and a posy
// hanging from its middle, all in pale gilt metal before dark slate glass.
// Each band is a strip with bevelled edges. `line` is in metres on the panel.
function band(line: Line, half: number | ((t: number) => number), deep = 0.022, paint = 0xf1dfb4) {
  const path = new T.CatmullRomCurve3(
    line.map(([x, y]) => new T.Vector3(x, y, 0)),
    false,
    'centripetal',
  )
  const n = line.length * 3
  const at = path.getSpacedPoints(n),
    along = at.map((_, i) =>
      at[Math.min(n, i + 1)]
        .clone()
        .sub(at[Math.max(0, i - 1)])
        .normalize(),
    )
  const profile = [
    [-1, 0.004],
    [-0.94, 0.75],
    [-0.62, 1],
    [0.62, 1],
    [0.94, 0.75],
    [1, 0.004],
  ]
  return sheet(
    n,
    5,
    (u, v) => {
      const i = Math.round(u * n),
        [side, up] = profile[Math.round(v * 5)],
        w = typeof half === 'number' ? half : half(u)
      return [at[i].x - along[i].y * side * w, at[i].y + along[i].x * side * w, up * deep]
    },
    (x, y, z) => mix(z < 0.6 * deep ? 0x9a7f4c : paint, 0xc9ab6b, 0.45 * noise(x * 31, y * 31)),
  )
}
const coil = (x: number, y: number, r: number, from: number, turns: number, s: number): Line =>
  Array.from({ length: 12 }, (_, i) => {
    const t = i / 11,
      a = from + s * turns * 2 * Math.PI * t
    return [x + r * (1 - 0.62 * t) * Math.cos(a), y + r * (1 - 0.62 * t) * Math.sin(a)]
  })
function swag() {
  const w = form.glass * 2 - 0.05,
    h = form.grille[1] - form.grille[0] - 0.05
  const roll = dice(4550)
  const W = w / 2,
    H = h / 2
  const parts: T.BufferGeometry[] = [slab(0, -H, -0.004, w, h, 0.006, 0x434a50)]
  for (const s of both) {
    parts.push(
      slab(s * (W - 0.011), -H, 0.012, 0.024, h, 0.034, 0xeedcb0),
      slab(0, s * (H - 0.012) - 0.012, 0.012, w, 0.024, 0.034, 0xeedcb0),
    )
    const at = (line: Line): Line => line.map(([u, v]) => [s * u * W, v * H])
    // From the scroll at the upper corner over the crown, across the middle and
    // out to the opposite side.
    parts.push(
      band(
        at([
          ...coil(-0.76, 0.52, 0.18, -0.3, 0.9, -1).reverse(),
          [-0.95, 0.62],
          [-0.9, 0.8],
          [-0.72, 0.9],
          [-0.52, 0.86],
          [-0.3, 0.66],
          [0, 0.31],
          [0.35, -0.06],
          [0.62, -0.34],
          [0.97, -0.49],
        ]),
        0.021,
        0.026,
      ),
      // Back from the side to the scroll under the posy.
      band(
        at([
          [0.97, -0.49],
          [0.72, -0.53],
          [0.56, -0.66],
          [0.42, -0.8],
          [0.28, -0.88],
          [0.14, -0.86],
          ...coil(0.19, -0.71, 0.12, -2.2, 0.95, -1).slice(1),
        ]),
        0.017,
        0.024,
      ),
      // Tassel, fuller toward its foot.
      band(
        at([
          [-0.78, 0.3],
          [-0.79, 0.1],
          [-0.79, -0.17],
        ]),
        (t) => 0.026 + 0.018 * t,
        0.03,
        0xe8d3a0,
      ),
    )
  }
  const sag = (u: number): [number, number] => [u * 0.76 * W, (0.34 - 0.39 * (1 - u * u)) * H]
  // Folds of the cloth run the length of the garland.
  for (const [k, half, tone] of [
    [0.055, 0.02, 0xf3e4bd],
    [0, 0.022, 0xe6d09a],
    [-0.055, 0.02, 0xf0dfb2],
  ])
    parts.push(
      band(
        Array.from({ length: 9 }, (_, i) => {
          const u = i / 4 - 1,
            [x, y] = sag(u)
          return [x, y + k * (1.05 - 0.75 * u * u)] as [number, number]
        }),
        (t) => half * (1.35 - 0.75 * (2 * t - 1) ** 2),
        0.034,
        tone,
      ),
    )
  for (let i = 0; i < 46; i++) {
    const v = Math.sqrt((i + 0.5) / 46),
      a = i * 2.39996
    const x = 0.3 * W * v * Math.cos(a),
      y = -0.42 * H + 0.31 * H * v * Math.sin(a)
    const taper = clamp(1.25 + (y + 0.42 * H) / (0.5 * H), 0.45, 1)
    const size = 0.017 + 0.012 * roll()
    parts.push(
      painted(
        new T.SphereGeometry(size, 7, 4)
          .scale(1, 1, 0.7)
          .translate(x * taper, y, 0.026 + 0.022 * (1 - v)),
        mix(0xf4e6c0, 0xb48f4c, 0.6 * roll()),
      ),
    )
  }
  return fuse(...parts)
}
function rimmed(
  w: number,
  h: number,
  nu: number,
  nv: number,
  height: (x: number, y: number) => number,
  ground: number,
) {
  const rise = (x: number, y: number) => Math.sqrt(clamp(height(x, y)))
  const field = sheet(
    nu,
    nv,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = (v - 0.5) * h
      return [x, y, 0.035 * rise(x, y)]
    },
    (x, y) => {
      const r = rise(x, y)
      return r > 0.12 ? mix(0x94713a, 0xe9d28f, clamp(r * 0.9 + 0.2 * noise(x * 40, y * 40))) : ground
    },
  )
  const parts = [field]
  for (const s of both)
    parts.push(
      slab((s * w) / 2, -h / 2, 0.01, 0.022, h, 0.05, 0xd8bd74),
      slab(0, (s * h) / 2 - 0.011, 0.01, w, 0.022, 0.05, 0xd8bd74),
    )
  return fuse(...parts)
}
const caseSide = 8.7085,
  caseHalf = 0.848
// Narrow side of the same grille, a stem with paired leaves.
const flank = Math.hypot(form.bay - caseSide, caseHalf - form.glass)
function stem() {
  const w = flank - 0.03,
    h = form.grille[1] - form.grille[0] - 0.05,
    W = w / 2
  const parts: T.BufferGeometry[] = [slab(0, -h / 2, -0.004, w, h, 0.006, 0x3c4146)]
  for (const s of both)
    parts.push(
      slab(s * (W - 0.01), -h / 2, 0.012, 0.022, h, 0.034, 0xe2cd98),
      slab(0, s * (h / 2 - 0.011) - 0.011, 0.012, w, 0.022, 0.034, 0xe2cd98),
    )
  // Four tiers of curled leaves with a bud between, climbing one stem.
  const tier = h / 4,
    ochre = 0xdcc68e
  parts.push(
    band(
      Array.from(
        { length: 9 },
        (_, i) => [0.006 * Math.sin(i * 1.7), (i / 8 - 0.5) * (h - 0.06)] as [number, number],
      ),
      0.007,
      0.02,
      ochre,
    ),
  )
  for (let k = 0; k < 4; k++) {
    const y = -h / 2 + (k + 0.12) * tier
    for (const s of both) {
      const at = (line: Line): Line => line.map(([u, v]) => [s * u * (W - 0.03), y + v * tier])
      parts.push(
        band(
          at([
            [0, 0],
            [0.42, 0.06],
            [0.84, 0.3],
            [0.82, 0.56],
            [0.5, 0.62],
            [0.42, 0.44],
            [0.6, 0.38],
          ]),
          (t) => 0.007 + 0.011 * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2,
          0.024,
          ochre,
        ),
        band(
          at([
            [0, 0.3],
            [0.22, 0.42],
            [0.3, 0.66],
            [0.16, 0.8],
          ]),
          (t) => 0.004 + 0.012 * Math.sin(Math.PI * t),
          0.022,
          0xe9d8aa,
        ),
        band(
          at([
            [0.86, 0.62],
            [0.7, 0.76],
            [0.5, 0.78],
          ]),
          (t) => 0.003 + 0.009 * Math.sin(Math.PI * t),
          0.018,
          0xcfb679,
        ),
      )
    }
    parts.push(
      painted(
        new T.SphereGeometry(0.022, 8, 6).scale(0.8, 1.35, 0.7).translate(0, y + 0.72 * tier, 0.022),
        0xeedfb6,
      ),
    )
  }
  return fuse(...parts)
}

// A cream blind drawn down behind each pane of a corner case, as in A46181X and
// A45506. It stops short of the frame, so a dark slit stays at both sides and at
// the foot. The painted cloth lies on the polished surface of the glass.
const tilt = Math.atan2(form.bay - caseSide, caseHalf - form.glass)
function blinds() {
  const low = form.plinth + 0.03,
    top = form.grille[0] - 0.02
  const pane = (w: number, gap: number, seed: number) =>
    fuse(cloth(w, gap, seed), slab(0, low, -0.02, w, top - low, 0.012, 0xb9ae99))
  const cloth = (w: number, gap: number, seed: number) =>
    sheet(
      72,
      28,
      // Rows and columns gather at the slits, so their edges stay sharp.
      (u, v) => {
        const lines = [0, gap, gap + 0.004]
        const k = Math.round(u * 72),
          m = Math.min(k, 72 - k)
        const x = m < 3 ? lines[m] : gap + 0.004 + ((w / 2 - gap - 0.004) * (m - 2)) / 34
        const j = Math.round(v * 28)
        const y = j < 3 ? [0, 0.024, 0.028][j] : 0.028 + ((top - low - 0.028) * (j - 2)) / 26
        return [k < 36 ? x - w / 2 : w / 2 - x, low + y, 0]
      },
      (x, y) => {
        const side = w / 2 - Math.abs(x),
          foot = y - low
        if (side < gap + 0.002 || foot < 0.026) return 0x2a2f31
        // Soft pleats and the shade that the frame throws on the cloth.
        const pleat = Math.sin(x * 21 + seed + 0.5 * Math.sin(y * 0.9)) * noise(x * 3 + seed, 0.4)
        const shade = 0.16 * Math.exp((y - top) / 0.09) + 0.1 * Math.exp((gap - side) / 0.03)
        const hem = foot > 0.058 && foot < 0.066 ? 0.1 : 0
        return mix(0xdfdbd3, 0x9d927d, clamp(0.1 + 0.2 * pleat + shade * 2 + hem))
      },
    )
  const parts = [pane(2 * form.glass, 0.022, 0.7).translate(0, 0, form.bay - 0.008)]
  for (const s of both)
    parts.push(
      pane(flank, 0.016, 2 + s)
        .rotateY(s * tilt)
        .translate((s * (caseHalf + form.glass)) / 2, 0, (caseSide + form.bay) / 2 - 0.008),
    )
  const g = fuse(...parts)
  g.name = 'glazed-blinds'
  return g
}

// A turned shape cut to flats, with a crisp line between them.
function facets(profile: [number, number][], sides: number, paint: number) {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < sides; k++) {
    const a = ((k - 0.5) / sides) * 2 * Math.PI,
      b = ((k + 0.5) / sides) * 2 * Math.PI
    parts.push(
      sheet(
        1,
        profile.length - 1,
        (u, v) => {
          const [r, y] = profile[Math.round(v * (profile.length - 1))]
          return [
            r * (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * u),
            y,
            r * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * u),
          ]
        },
        paint,
      ),
    )
  }
  return fuse(...parts)
}
// White vase, its foot at the origin, heaped with cream and gold flowers. The
// heap is one tight dome, wider than the bowl, its heads overlapping, and it hangs
// lower over the rim on one side (A45551, A45560S, A46181X).
function urn() {
  const roll = dice(1925),
    parts: T.BufferGeometry[] = [
      // A bell for a foot, a narrow neck and an egg-shaped cup cut to twelve flats.
      vase(
        [
          [0.27, 0],
          [0.262, 0.07],
          [0.235, 0.14],
          [0.18, 0.2],
          [0.115, 0.235],
          [0.085, 0.26],
        ],
        28,
        0xeeece7,
      ),
      facets(
        [
          [0.085, 0.26],
          [0.17, 0.29],
          [0.26, 0.37],
          [0.325, 0.49],
          [0.36, 0.63],
          [0.375, 0.79],
          [0.375, 0.95],
          [0.34, 0.99],
        ],
        12,
        0xeeece7,
      ),
      // Dark stems and leaves behind the heads.
      vase(
        [
          [0.3, 0.9],
          [0.4, 1.1],
          [0.37, 1.4],
          [0.23, 1.62],
          [0, 1.7],
        ],
        14,
        0x5e4b2b,
      ),
    ]
  const q = new T.Quaternion(),
    up = new T.Vector3(0, 0, 1),
    out = new T.Vector3()
  // Gilded stucco, so every flower is one tight solid head: a disc wound like a shell, a
  // rose with turned petals, a ribbed melon or a daisy with a raised heart. A46181X.
  const head = (size: number, tone: number, heart: number) => {
    const kind = roll(),
      shell = kind < 0.4,
      rose = !shell && kind < 0.65,
      n = rose ? 5 : kind < 0.85 ? 9 : 12,
      phase = roll() * 6.28,
      turns = roll() < 0.5 ? 1 : -1
    const cut = (t: number, a: number) =>
      shell
        ? Math.abs(Math.sin(2.7 * Math.PI * t + (turns * (a + phase)) / 2)) ** 0.7
        : Math.abs(Math.sin(((a + phase) * n + (rose ? 10.4 * t : 0)) / 2)) ** 0.6
    const deep = shell ? 0.2 : rose ? 0.3 : 0.2
    return sheet(
      22,
      shell ? 13 : 7,
      (u, v): V3 => {
        const a = u * Math.PI * 2,
          lobe = 1 - deep * (1 - cut(v, a)) * ease(0.05, 0.3, v) * (shell ? 1 - ease(0.85, 1, v) : 1),
          far = size * Math.sin((v * Math.PI) / 2) ** 0.9 * (shell ? 1 : 0.86 + 0.14 * lobe),
          heartUp = kind > 0.85 && v < 0.3 ? 0.14 * (1 - v) : 0
        return [
          far * Math.cos(a),
          far * Math.sin(a),
          size * (0.85 * Math.cos((v * Math.PI) / 2) ** 0.8 * lobe + heartUp),
        ]
      },
      (x, y) => {
        const t = Math.min(1, Math.hypot(x, y) / size)
        return mix(heart, tone, clamp(0.2 + 0.95 * cut(t, Math.atan2(y, x)) - 0.3 * t ** 4))
      },
      true,
    )
  }
  const count = 104
  for (let i = 0; i < count; i++) {
    const v = (i + 0.5) / count,
      a = i * 2.39996 + roll() * 0.3
    // On one side the heap hangs lower over the bowl. A45551, A46181X.
    const droop = (0.26 * Math.max(0, Math.sin(a + 0.6)) ** 1.6 - 0.02) * (1 - v) ** 2.4
    const y = 0.97 + 0.76 * v ** 0.92 - droop,
      r = 0.425 * (1 + 0.05 * (roll() - 0.5)) * Math.sqrt(1 - (0.985 * v) ** 2.3)
    out.set(Math.sin(a), 0.1 + 1.5 * v * v + 0.3 * (roll() - 0.5), Math.cos(a)).normalize()
    q.setFromUnitVectors(up, out)
    const tone = mix(roll() < 0.35 ? 0xd9c085 : 0xe8d9aa, 0xf2eee3, roll())
    parts.push(
      head(0.088 + 0.058 * roll() ** 1.3, tone, mix(0x7a5f34, tone, 0.12))
        .scale(1, 1, 0.8)
        .applyQuaternion(q)
        .translate(Math.sin(a) * r, y, Math.cos(a) * r),
    )
    // Round fruit fills the gaps between the heads.
    if (i % 2) {
      const b = a + 0.22
      parts.push(
        painted(
          new T.SphereGeometry(0.035 + 0.025 * roll(), 9, 7).translate(
            Math.sin(b) * r * 1.08,
            y + 0.06,
            Math.cos(b) * r * 1.08,
          ),
          mix(0xd2b574, 0xf0e4bf, roll()),
        ),
      )
    }
  }
  return fuse(...parts)
}

// Hanging sign with its curved lower edge, centred, top at the origin.
function sign() {
  const half = 1.285
  const foot = (x: number) => -0.32 - 0.17 * ease(0.95, 0.1, Math.abs(x))
  const face = (back: boolean) =>
    sheet(
      64,
      14,
      (u, v) => {
        const x = (u - 0.5) * 2 * half,
          y = foot(x) * (1 - v)
        return [x, y, back ? -0.03 : 0]
      },
      (x, y) => {
        const rim = Math.min(half - Math.abs(x), -y, y - foot(x))
        if (rim < 0.012) return 0x9c8c64
        // Gilt foliage on brown fills the space around LOUVRE.
        const leaf = noise(x * 34, y * 40)
        return y < -0.2 && leaf > 0.55 ? mix(0x453823, 0x7d6840, leaf) : 0x2f2a22
      },
      back,
    )
  return fuse(face(false), face(true))
}
// One side of the canopy, seen from the wine tower in pc-bridge-end-night: a low
// outer slope, a curb a hand high, then a steeper one up to the lantern. All of
// it is felt in strips. Its battens show from below, and the lines come
// from that camera to about 5 cm.
const curb = { d: 5.7, low: 8.2, high: 8.42 } as const
const outward = (curb.low - edge) / (eave - curb.d),
  inward = 0.42
const height = (d: number) =>
  d > curb.d ? edge + (eave - d) * outward : curb.high + (curb.d - d) * inward
const felt = (x: number, y: number, z: number) => {
  const own = noise(Math.floor(x / 0.78) * 7.1 + (z > curb.d ? 3 : 0), 1)
  const t = 0.3 * own + 0.7 * noise(x * 1.3, z * 0.8 + y)
  // The outer slope is nearly white by day, the inner one a middle grey. IGN D-117_0035,
  // 9 October 1925.
  return z > curb.d ? mix(0xc6c3ba, 0xdedbd2, t) : mix(0x85847f, 0x9c9a94, t)
}
// Brown laths crossed under the roof (A46181X): all over the balcony, and in a small
// square opening of each bay of the eave.
function lattice() {
  const lath = 0x8b7a63,
    parts: T.BufferGeometry[] = []
  const tilt = Math.atan(outward)
  const cross = (x: number, d: number, w: number) =>
    parts.push(slab(x, height(d) - 0.085, d, w, 0.012, 0.034, lath))
  const along = (x: number, from: number, to: number) => {
    const m = (from + to) / 2
    parts.push(
      painted(
        new T.BoxGeometry(0.034, 0.012, (to - from) / Math.cos(tilt))
          .rotateX(tilt)
          .translate(x, height(m) - 0.066, m),
        lath,
      ),
    )
  }
  const near = curb.d + 0.1,
    far = wall - 0.3
  for (let d = near; d < far; d += 0.14) cross(0, d, 2 * d * slope - 0.06)
  for (let i = -24; i <= 24; i++) {
    const x = i * 0.14,
      from = Math.max(near, Math.abs(x) / slope + 0.03)
    if (far - from > 0.1) along(x, from, far)
  }
  for (let i = -6; i < 6; i++) {
    const x = (i + 0.5) * 0.6,
      d = eave - 0.42
    if (Math.abs(x) + 0.2 > (d - 0.12) * slope) continue
    const m = height(d) - 0.06
    parts.push(painted(new T.BoxGeometry(0.38, 0.01, 0.24).rotateX(tilt).translate(x, m, d), 0x23282a))
    for (const q of [-0.18, -0.06, 0.06, 0.18]) along(x + q, d - 0.12, d + 0.12)
    for (const q of [-0.11, 0, 0.11]) cross(x, d + q, 0.38)
  }
  return parts
}
function canopy() {
  const inner = form.drum - 0.05
  const at = (u: number, v: number, lift: number): V3 => {
    const d = inner + (eave - inner) * v
    return [(u - 0.5) * 2 * d * slope, height(d) + lift, d]
  }
  const parts = [
    // Below the roof: slate boards over the eave, darkness over the balcony.
    sheet(
      8,
      36,
      (u, v) => at(u, v, -0.05),
      (_x, _y, z) => (z > wall - 0.05 ? 0x56666a : 0x262a2c),
    ),
    ...lattice(),
    sheet(64, 30, (u, v) => at(u, v, 0.0), felt, true),
    // Each strip laps the next one in a dark line down the slope.
    ...Array.from({ length: 9 }, (_, i) => (i - 4) * 0.78).flatMap((x) =>
      [
        [Math.max(inner, Math.abs(x) / slope), curb.d],
        [Math.max(curb.d + 0.01, Math.abs(x) / slope), eave - 0.05],
      ]
        .filter(([from, to]) => to - from > 0.1)
        .map(([from, to]) =>
          sheet(
            1,
            1,
            (u, v): V3 => {
              const d = from + (to - from) * v
              return [x + (u - 0.5) * 0.035, height(d) + 0.012, d]
            },
            (_x, _y, z) => (z > curb.d ? 0xa3a097 : 0x64625d),
            true,
          ),
        ),
    ),
    // The curb and its pale metal edge.
    slab(0, curb.low - 0.02, curb.d - 0.03, 2 * curb.d * slope, curb.high - curb.low, 0.08, 0x9b988f),
    slab(0, curb.high - 0.02, curb.d - 0.02, 2 * curb.d * slope, 0.035, 0.16, 0xc9c6bb),
  ]
  const half = eave * slope,
    tilt = Math.atan(outward)
  // The eave ends in a band of pale blue panes between teal bars, leaning in,
  // under the dark ends of the laths. A45506, A45551, A46181X.
  const n = 50,
    lean = 0.45
  parts.push(
    painted(
      new T.BoxGeometry(2 * half, 0.15, 0.012).rotateX(lean).translate(0, edge - 0.015, eave - 0.06),
      0xf2f7f2,
    ),
    slab(0, edge - 0.1, eave - 0.075, 2 * half, 0.024, 0.04, 0x7f9c98),
    slab(0, edge + 0.035, eave - 0.02, 2 * half, 0.022, 0.06, 0xefece5),
  )
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * 2 * half
    parts.push(
      painted(
        new T.BoxGeometry(0.026, 0.16, 0.035).rotateX(lean).translate(x, edge - 0.015, eave - 0.05),
        0x75664f,
      ),
      painted(
        new T.BoxGeometry(0.045, 0.035, 0.34).rotateX(tilt).translate(x, edge + 0.075, eave - 0.12),
        i % 2 ? 0x55503f : 0x6a6250,
      ),
    )
  }
  parts.push(
    slab(0, height(eave - 0.2) + 0.055, eave - 0.2, 2 * (eave - 0.2) * slope, 0.03, 0.04, 0xefece5),
  )
  // Rafters square to the side, then the hip on its left edge.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.6,
      from = Math.max(5.7, Math.abs(x) / slope + 0.05),
      to = eave - 0.06
    if (to - from < 0.2) continue
    const m = (from + to) / 2
    parts.push(
      painted(
        new T.BoxGeometry(0.06, 0.15, (to - from) * 1.031)
          .rotateX(tilt)
          .translate(x, height(m) - 0.13, m),
        teal,
      ),
    )
  }
  const long = Math.hypot(1, slope)
  for (const [from, to, fall] of [
    [inner, curb.d, inward],
    [curb.d, eave, outward],
  ]) {
    const m = (from + to) / 2
    parts.push(
      painted(
        new T.BoxGeometry(0.1, 0.2, (to - from) * long)
          .rotateX(Math.atan(fall / long))
          .rotateY(-Math.PI / 8)
          .translate(-m * slope, height(m) - 0.13, m),
        teal,
      ),
    )
  }
  // Plate over the capitals and the inner ring beam.
  parts.push(slab(0, capital, wall - 0.2, 2 * wall * slope, 0.16, 0.2, teal))
  parts.push(slab(0, 7.93, 5.7, 2 * 5.7 * slope, 0.2, 0.14, teal))
  for (const s of both)
    parts.push(
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 0.9, 7.6, 5.7], 0.07, teal),
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 2.36, 7.6, 5.7], 0.09, teal),
    )
  return fuse(...parts)
}
function bar3(a: V3, b: V3, w: number, paint: number) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const g = new T.BoxGeometry(w, from.distanceTo(to), w)
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()),
  )
  return painted(g.translate(...from.add(to).multiplyScalar(0.5).toArray()), paint)
}

// One side of the lantern with three grilles and wreaths under its eave.
function lantern() {
  const { half, pitch, low, top } = form.light,
    d = form.drum,
    out = form.hat
  const parts = [
    slab(0, 9.1, d - 0.1, 2 * d * slope, low - 9.1, 0.2, white),
    slab(0, top, d - 0.1, 2 * d * slope, 0.1, 0.2, white),
  ]
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    const edge = Math.abs(x) > 1,
      from = edge ? pitch + half : pitch / 2 - (pitch / 2 - half),
      to = edge ? d * slope : pitch - half
    parts.push(slab(Math.sign(x) * ((from + to) / 2), low, d - 0.1, to - from, top - low, 0.2, white))
  }
  for (const i of [-1, 0, 1])
    parts.push(
      sheet(
        30,
        44,
        (u, v) => [i * pitch + (u - 0.5) * 2 * half, low + v * (top - low), d - 0.07],
        (x, y) => {
          // Blue six-sided panes in a net of pale ochre bars, smaller brown ones
          // between them, as A45506 shows at full size.
          const u = (x - i * pitch) / half,
            v = (y - low) / (top - low)
          if (Math.abs(u) > 0.9 || v < 0.045 || v > 0.955) return 0xc6b68d
          const row = Math.round(v * 4 - 0.5),
            odd = row & 1,
            across = (u + 1) * 1.5 - (odd ? 0 : 0.5)
          const du = (across - Math.round(across)) * 0.62,
            dv = v * 4 - 0.5 - row
          const hex = Math.max(Math.abs(dv) * 0.95, Math.abs(dv) * 0.5 + Math.abs(du) * 1.25)
          if (hex < 0.25) return mix(0x34507f, 0x5b7aa8, noise(row * 5 + 3 * Math.round(across), i))
          return hex < 0.34 || Math.abs(Math.abs(du) - 0.29) < 0.025 ? 0xb7a478 : 0x4c4333
        },
      ),
    )
  // Soffit wreaths, eight to a side.
  const soffit = form.cap - 0.08
  parts.push(
    sheet(
      96,
      12,
      (u, v) => {
        const r = d + (out - d) * v
        return [(u - 0.5) * 2 * r * slope, soffit, r]
      },
      (x, _, z) => {
        const u = (((x / 0.37 + 0.5) % 1) + 1) % 1
        const r = Math.hypot((u - 0.5) * 0.37, (z - d - 0.33) * 0.62)
        return Math.abs(r - 0.125) < 0.034 ? 0x6f6b45 : 0xe5e2da
      },
    ),
    slab(0, soffit, out - 0.02, 2 * out * slope, 0.1, 0.04, white),
    sheet(
      2,
      9,
      (u, v) => {
        const r = out + (0.72 - out) * v
        return [(u - 0.5) * 2 * r * slope, form.cap + 1.12 * Math.sin(v * 1.5), r]
      },
      0xdad6cd,
    ),
    sheet(
      2,
      1,
      (u, v) => [(u - 0.5) * 1.44 * slope * (1 - v), form.cap + 1.118, 0.72 * (1 - v)],
      0xdad6cd,
    ),
  )
  return fuse(...parts)
}

// The bentwood chair of the terrace, painted cream.
function cane() {
  const chair = stackedChair(2),
    tone = chair.getAttribute('color'),
    c = new T.Color(),
    cream = new T.Color(0xeae6dc)
  for (let i = 0; i < tone.count; i++) {
    c.fromBufferAttribute(tone as T.BufferAttribute, i).lerp(cream, 0.8)
    tone.setXYZ(i, c.r, c.g, c.b)
  }
  return chair
}
const table = () =>
  fuse(
    turned(
      [
        [0.42, -0.28],
        [0.4, -0.02],
        [0.38, 0],
        [0, 0.004],
      ],
      14,
      0xf1efeb,
    ).translate(0, 0.74, 0),
    painted(new T.CylinderGeometry(0.03, 0.2, 0.5, 8).translate(0, 0.25, 0), iron),
    painted(new T.CylinderGeometry(0.015, 0.04, 0.27, 7).translate(0.12, 0.88, 0.05), 0x5c6b52),
  )

const red = [0x9c3340, 0xb5414b, 0x7e2c37, 0xc9525c],
  geranium = [0xd9455a, 0xd98a9c, 0xe6b9c0, 0xb8374a],
  pink = [0xd78fa0, 0xe8c4c8, 0xc96a80],
  pale = [0xeeece8, 0xe9dfe2, 0xe2c9d3]

function frame(half: number, mid: number, top: number) {
  // Five receding steps around an opening, outermost flush with the wall.
  const step = 0.074,
    n = 5,
    low = 0.1
  for (let i = 0; i < n; i++) {
    const inner = half + (n - 1 - i) * step,
      head = top + (n - 1 - i) * step * 1.27,
      z = wall - 0.05 - (i * (form.recess - 0.05)) / n
    for (const s of both)
      box(
        mid + s * (inner + step / 2),
        low,
        z - 0.2,
        step,
        head + step * 1.27 - low,
        0.4,
        i % 2 ? cream : white,
      )
    box(mid, head, z - 0.2, 2 * inner, step * 1.27, 0.4, i % 2 ? cream : white)
  }
}
function ledge() {
  // Between the posts, with a small moulding below.
  box(0, sill[0], wall - 0.45, 2 * post[0], sill[1] - sill[0], 0.9, white)
  box(0, sill[0] - 0.06, wall - 0.5, 2 * post[0], 0.07, 0.94, cream)
  for (const s of both) whole('post', column, s * middle, 0, wall - (post[1] - post[0]) / 2 + 0.02)
}
// A filled trough: clipped length along x with flowers through the leaves.
function border(x: number, y: number, z: number, w: number, h: number, d: number, bloom: number[]) {
  // Dark leaves close the trough and lean over it. A45551.
  heap('foliage', x, z, 0.97 * w, 0.8 * d, {
    y: y - 0.05,
    tall: h / 0.4,
    size: 0.8,
    step: 0.17,
    power: 12,
    lean: 0.6,
    dome: 0.15,
    shade: 0.4,
  })
  heap('pelargonium', x, z, 0.94 * w, 0.85 * d, {
    y: y + 0.12 * h,
    tall: h / 0.38,
    size: 0.85,
    step: 0.17,
    power: 12,
    lean: 0.6,
    colours: bloom,
  })
}
function terrace(k: number) {
  whole('sign', sign, 0, bannerTop, wall - 0.12)
  const y = sill[1]
  // Dark red leaves along the edge, then pink and white pelargoniums in loose
  // clumps with evergreens of different heights between. A45506, A45551.
  const roll = dice(k * 13 + 5)
  heap('claret', 0, wall - 0.17, 4.22, 0.36, {
    y: y - 0.05,
    tall: 1.5,
    size: 1.15,
    step: 0.13,
    power: 12,
    lean: 0.55,
    dome: 0.15,
  })
  // Tall clumps stand between the evergreens, low growth fills the rest. A45551.
  const flowers = [0xb5596a, 0xc98a96, 0xa84a58, 0xd9b0b4]
  for (const [x, w, tall] of [
    [-1.4, 0.8, 2.3],
    [-0.04, 0.9, 2.5],
    [1.34, 0.84, 2.25],
    [-0.72, 0.6, 1.6],
    [0.66, 0.6, 1.7],
    [-1.95, 0.4, 1.6],
    [1.9, 0.4, 1.5],
  ]) {
    heap('foliage', x, wall - 0.4, w + 0.1, 0.44, {
      y,
      tall: 0.8 * tall,
      size: 1.4,
      step: 0.15,
      power: 3,
      lean: 0.6,
      dome: 0.45,
      shade: 0.5,
    })
    heap('pelargonium', x + 0.14 * (roll() - 0.5), wall - 0.42, w, 0.42, {
      y,
      tall: 0.8 * tall + 0.25 * (roll() - 0.5),
      size: 1.45,
      step: 0.19,
      power: 3,
      lean: 0.55,
      dome: 0.45,
      shade: 0.4,
      colours: flowers,
    })
  }
  for (const [i, x] of [-2, -0.75, 0.62, 1.98].entries())
    evergreen(
      x + 0.1 * (roll() - 0.5),
      y,
      wall - 0.44,
      0.26,
      (i % 3 ? 0.95 : 1.12) + 0.16 * roll(),
      roll,
    )
  // Iron rail that rises to a peak twice in each bay, with a small arc under it and a
  // curl at the end. A45551, A46181X.
  whole('rail', railing, 0, y, wall - 0.62)
  // Tables laid with white cloths (A46181X) among pale bentwood chairs (A45506).
  for (const x of [-1.35, 0.1, 1.45]) {
    whole('table', table, x, y, 7.0)
    for (const [u, v, turn] of [
      [0.52, -0.12, 78],
      [-0.5, 0.16, -100],
      [0.08, 0.5, 8],
    ])
      group(x + u + 0.1 * (roll() - 0.5), y, 7.0 + v, turn + 30 * (roll() - 0.5), () =>
        sized(1 / site.scale, () => whole('cane', cane)),
      )
  }
  dining(k)
}
// Loose narrow evergreen in the trough, its shoots all pointing up and out.
function evergreen(x: number, y: number, z: number, r: number, tall: number, roll: () => number) {
  const n = Math.round(78 * tall)
  grow(
    'darkSprig',
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n,
        a = i * 2.39996,
        out = r * Math.min(1, 5 * t + 0.4) * (1 - 0.86 * t) * (0.75 + 0.5 * roll())
      return {
        x: x + 0.8 * out * Math.cos(a),
        y: y + 0.9 * tall * t,
        z: z + 0.8 * out * Math.sin(a),
        size: 0.42 + 0.26 * roll(),
        turn: 6.3 * roll(),
        tilt: new T.Vector3(
          0.75 * Math.cos(a) * (1 - t) + 0.3 * (roll() - 0.5),
          1,
          0.75 * Math.sin(a) * (1 - t),
        ).normalize(),
        shade: 0.25 * roll() * (1 - t),
      } satisfies Seedling
    }),
  )
}
function railing() {
  const paint = 0x5d6c7c,
    top = 0.88,
    low = 0.12,
    run = 2.12,
    peak = run / 3,
    parts = [
      bar3([-run, top, 0], [run, top, 0], 0.034, paint),
      bar3([-run, low, 0], [run, low, 0], 0.024, paint),
    ]
  for (const s of both) {
    parts.push(bar3([s * run, 0, 0], [s * run, top, 0], 0.034, paint))
    const curl = (i: number): V3 => {
      const a = (i / 8) * 4.7,
        r = 0.06 - 0.004 * i
      return [s * (run + r * Math.sin(a)), top - 0.06 + r * Math.cos(a), 0]
    }
    for (let i = 0; i < 8; i++) parts.push(bar3(curl(i), curl(i + 1), 0.02, paint))
    for (const t of both)
      parts.push(bar3([s * peak, top, 0], [s * peak + t * peak, low, 0], 0.024, paint))
    const arc = (i: number): V3 => {
      const a = Math.PI * (0.12 + (0.76 * i) / 10)
      return [s * peak + 0.4 * Math.cos(a), 0.36 + 0.3 * Math.sin(a), 0]
    }
    for (let i = 0; i < 10; i++) parts.push(bar3(arc(i), arc(i + 1), 0.02, paint))
  }
  return fuse(...parts)
}
// The dining room behind the tables, an octagon of glazed fronts round eight piers under
// the lantern. Three photographs taken together put the glazing 5.65 from the middle, its
// broad posts at 1.46 and its corner posts at 2.3, and the piers at 3.3 where two sides
// meet, with arches between. The bay between the broad posts stands open in A45551 and
// A45506. On the south A46181X shows it shut, in four leaves; the other sides follow that.
const room = { glass: 5.65, piers: 3.3, head: 7.47, broad: 1.46, corner: 2.28, curtain: 6.88 }
// An arch between two piers, and the wall over it up to the roof.
function arcade() {
  const half = room.piers * slope,
    open = half - 0.44,
    spring = 6.72,
    deep = 0.36,
    q = new T.Shape()
  q.moveTo(-half, sill[1])
  q.lineTo(-open, sill[1])
  q.lineTo(-open, spring)
  q.absarc(0, spring, open, Math.PI, 0, true)
  q.lineTo(open, sill[1])
  q.lineTo(half, sill[1])
  q.lineTo(half, height(room.piers) - 0.1)
  q.lineTo(-half, height(room.piers) - 0.1)
  q.closePath()
  return painted(hewn(q, deep, 0.01, 14).translate(0, 0, room.piers - deep), (x, y) =>
    mix(0xb7a488, 0xcdbb9e, noise(x * 1.7, y * 1.3)),
  )
}
// Pale cloth on a rod across the lower half of a window, in soft folds.
const cloth = () =>
  sheet(
    40,
    3,
    (u, v): V3 => [u - 0.5, v, 0.03 * Math.sin(u * 47) + 0.012 * Math.sin(u * 19 + 2 * v)],
    (x) => mix(0xd6d4ce, 0xf2f0eb, 0.5 + 0.5 * Math.sin((x + 0.5) * 47)),
    true,
  )
function dining(k: number) {
  const { glass: d, head, broad, corner } = room,
    y = sill[1],
    tall = head - y,
    open = k === 2 || k === 3
  whole('arcade', arcade)
  finish('paint', () => {
    box(0, head, d, 2 * d * slope + 0.04, 0.5, 0.12, teal)
    box(0, y, d, 2 * d * slope, 0.1, 0.1, teal)
    for (const s of both) {
      box(s * broad, y, d, 0.17, tall, 0.13, 0x8b9b97)
      box(s * corner, y, d, 0.08, tall, 0.09, 0xb3b7aa)
    }
    if (open) return
    for (const x of [-0.7, 0, 0.7]) box(x, y, d - 0.05, 0.1, tall, 0.06, 0x8b9b97)
    for (const [low, h] of [
      [y + 0.1, 0.12],
      [head - 0.1, 0.1],
    ])
      box(0, low, d - 0.05, 2 * broad, h, 0.05, 0x8b9b97)
  })
  if (!open)
    for (const x of [-1.05, -0.35, 0.35, 1.05])
      backedPane(x, y + 0.2, d - 0.06, 0.6, tall - 0.3, 0.02, 0x23282a)
  // Half curtains in the windows beside the opening, one drawn and one parted.
  for (const [from, to] of [
    [1.56, 2.24],
    [-2.24, -1.92],
    [-1.74, -1.55],
  ])
    whole(
      'cloth' + (to - from).toFixed(2),
      () => cloth().scale(to - from, room.curtain - y, 1),
      (from + to) / 2,
      y,
      d - 0.12,
    )
  // A hooded lamp stands behind the parted one.
  if (k === 3)
    whole(
      'hood',
      () =>
        fuse(
          painted(new T.CylinderGeometry(0.015, 0.015, 0.6, 8).translate(0, 0.3, 0), 0xc9c2ae),
          turned(
            [
              [0.2, 0.56],
              [0.17, 0.64],
              [0.08, 0.73],
              [0, 0.75],
            ],
            18,
            0x4a4038,
          ),
        ),
      -1.84,
      6.0,
      d - 0.6,
    )
  if (k === 3) whole('stand', () => slab(0, 0, 0, 0.44, 0.9, 0.44, 0x5b4634), -1.84, y, d - 0.6)
}
function front(k: number) {
  const { trough } = form
  for (const s of both) {
    const mid = (s * (form.window[0] + form.window[1])) / 2,
      half = curtainWidth / 2
    frame(half, mid, 4.0)
    whole('lace', lace, mid, 0, wall - form.recess)
    whole('overdoor', overdoor, mid, form.head + 0.03, wall - form.recess)
    // Solid wall under the trough.
    box(mid, 0, wall - 0.3, curtainWidth + 0.7, trough.low + 0.05, 0.44, white)
    const x = (s * (trough.from + trough.to)) / 2,
      w = trough.to - trough.from
    box(x, trough.low, wall - 0.04, w, trough.top - trough.low, 0.37, white)
    border(x, trough.top - 0.04, wall, w - 0.08, 0.5, 0.36, [...pink, 0xb55f8c, 0xc98bb0, 0xa84a6a])
    box(s * 0.95, 4.62, wall - 0.04, 0.17, 0.09, 0.02, 0x6b675c)
  }
  // One broad pilaster between the windows, with three soft ribs. A46181X.
  box(0, 0.1, wall - 0.19, 0.43, 4.75, 0.42, white)
  for (const x of both) box(x * 0.075, 0.1, wall + 0.018, 0.04, 4.75, 0.012, white)
  box(0, 0.1, wall + 0.018, 0.05, 4.75, 0.018, white)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  // Backing block behind the curtains and between the corner cases.
  box(0, 0, 7.55, 2 * post[1] - 0.05, sill[0], 0.92, 0xd4d0c9)
  // To the west the raised walk of the shops comes up to the wall.
  if (k === 5) return
  // A strip of grass along the foot of the wall, in all three plates.
  grassPlot(
    'louvre-foot',
    ragged([
      [-2.95, wall - 0.05],
      [2.95, wall - 0.05],
      [2.95, wall + 0.75],
      [2.6, wall + 1.12],
      [-2.6, wall + 1.12],
      [-2.95, wall + 0.75],
    ]),
    (x, z) => 0.015 + 0.08 * Math.min(1, Math.max(0, (wall + 1.12 - z) / 0.6)),
    { fine: 0.4 },
  )
  // A45551 has only a strip of grass behind the chairs on the east side.
  // To the south-west the raised walk of the shops leaves them 70 cm.
  const near = k === 4 ? 0.34 : 0
  if (k !== 2) hedge(0, 0, wall + 0.62 - near, 4.0, 0.5, 0.46)
  for (const s of both) planting('cone', s * 2.42, 0, wall + 0.72 - near, 0.54, 1.22, 0.54)
}
function entrance() {
  const half = 1.7,
    back = 6.06
  frame(half, 0, 4.06)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  // The doors stand 2.4 m behind the front: in A45506 and A45551 the frame hides
  // the left one. Read from the pier, the right door and the niche in both.
  const deep = wall - 0.3 - back,
    face = back + 0.34
  box(0, 4.05, back + deep / 2, 2 * half, 0.1, deep, cream)
  box(0, 0, back + deep / 2, 2 * half, 0.06, deep, 0xb9ae99)
  for (const s of both) {
    // Side walls with a tall niche, its head cut to three facets.
    whole('niche', niche, s * half, 0, 7.2, s * 90)
    box(s * (half - 0.005), 0, (face + 6.7) / 2, 0.02, 4.1, 6.7 - face, cream)
    box(s * (half - 0.005), 0, (7.7 + wall - 0.3) / 2, 0.02, 4.1, wall - 0.3 - 7.7, cream)
    box(s * (half + 0.77), 0, back + deep / 2, 0.8, sill[0], deep, 0xd4d0c9)
    // Iron and glass doors either side of a mosaic pier. One looks through them
    // into the dark shop, where a few pots catch the light. A45506.
    const mid = s * 0.93,
      door = face
    box(mid, 0.06, back - 0.03, 1.72, 3.36, 0.06, 0x1d232b)
    whole('shop-' + s, () => pots(19 + s), mid, 0.06, back + 0.12)
    finish('paint', () => {
      const navy = 0x232f45
      for (const [q, w] of [
        [-0.72, 0.09],
        [-0.46, 0.028],
        [0.46, 0.028],
        [0.72, 0.09],
      ])
        box(mid + q, 0.06, door, w, 3.34, 0.05, navy)
      for (const y of [0.06, 0.62, 2.3, 3.33]) box(mid, y, door, 1.5, 0.05, 0.045, navy)
      box(mid, 2.72, door - 0.005, 0.9, 0.6, 0.02, 0x1f2838)
    })
    // A45560S reads SORTIE on the left and the start of ENTREE on the right.
    whole(
      s < 0 ? 'sortie' : 'entree',
      () => doorName(s < 0 ? 'SORTIE' : 'ENTREE'),
      mid,
      2.86,
      door + 0.02,
    )
  }
  whole('jamb', jamb, 0, 0.06, face + 0.03)
  whole('valance', valance, 0, 3.42, face)
}
// Pale shells hang in a row over the doors, half hidden by the big letters.
function valance() {
  const parts: T.BufferGeometry[] = [slab(0, 0.1, -0.02, 3.4, 0.55, 0.03, 0xd1ccc2)]
  for (let i = 0; i < 11; i++)
    parts.push(
      sheet(
        20,
        4,
        (u, v): V3 => {
          const a = Math.PI * (1 + u),
            rib = 1 + 0.07 * Math.abs(Math.sin(a * 5))
          return [
            (i - 5) * 0.31 + 0.165 * v * rib * Math.cos(a),
            0.12 + 0.17 * v * rib * Math.sin(a),
            0.07 * (1 - v * v) + 0.01,
          ]
        },
        (x) => mix(0xb9ab8a, 0xeae6de, Math.abs(Math.sin(x * 60))),
        true,
      ),
    )
  return fuse(...parts)
}
const doorName = (name: string) =>
  fuse(
    slab(0, -0.03, -0.01, 0.56, 0.17, 0.02, 0x2c2a26),
    painted(solid(spread(name, 0, 0, 0.48, 0.11, 0.018), -0.002, 0.01), 0xd9b970),
  )
// The pier between the doors is faced with rough glass mosaic in four blocks,
// each with a toothed edge.
function jamb() {
  const w = 0.42,
    nx = 15,
    ny = 118,
    roll = dice(331)
  const parts: T.BufferGeometry[] = [slab(0, 0, -0.17, w - 0.02, 3.3, 0.34, 0xb7a67c)]
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const y = (j / ny) * 3.3,
        block = Math.floor(y / 0.83),
        inside = (y / 0.83) % 1
      if (inside < 0.03) continue
      const edge = i === 0 || i === nx - 1 || inside < 0.07 || inside > 0.965
      const tone = edge
        ? mix(0xe4dfd3, 0xcdb988, roll())
        : mix([0xcfc4a2, 0xd3c285, 0xc9b67c, 0xa3957a][block % 4], 0x857552, 0.7 * roll() * roll())
      const out = 0.005 + 0.022 * roll() ** 1.5
      const q = slab(
        ((i + 0.5 + 0.5 * (j % 2) * (edge ? 0 : 1) + 0.24 * (roll() - 0.5)) / nx - 0.5) * w,
        y + 0.006 * (roll() - 0.5),
        out / 2,
        (w / nx) * (0.72 + 0.3 * roll()),
        (3.3 / ny) * (0.7 + 0.35 * roll()),
        out,
        tone,
      )
      parts.push(q)
    }
  return fuse(...parts)
}
// Shelves with vases behind the glass of a door.
function pots(seed: number) {
  const roll = dice(seed),
    parts: T.BufferGeometry[] = []
  for (const y of [0.66, 1.26, 1.9]) {
    parts.push(slab(0, y, 0, 1.3, 0.02, 0.2, 0x3c4348))
    for (let x = -0.5; x < 0.55; x += 0.17 + 0.12 * roll()) {
      const h = 0.14 + 0.2 * roll(),
        w = 0.035 + 0.035 * roll()
      parts.push(
        turned(
          [
            [w * 0.6, 0],
            [w, h * 0.35],
            [w * 0.9, h * 0.6],
            [w * 0.4, h * 0.85],
            [w * 0.55, h],
          ],
          10,
          [0x6d3a2e, 0x7f7c74, 0x3f4f5a, 0x65583a, 0x8f8a7c][Math.floor(roll() * 5)],
        ).translate(x, y + 0.02, 0),
      )
    }
  }
  return fuse(...parts)
}
function niche() {
  // Seen from inside the porch, facing +z after the bearing is applied.
  const w = 0.62,
    h = 2.6,
    wide = 1.02
  const parts = [
    slab(0, h, 0, wide, 4.1 - h, 0.02, cream),
    slab(0, 0, -0.32, w, h, 0.02, 0x9a8f7a),
    slab(0, 0, -0.16, w, 0.35, 0.3, 0xc7bfae),
  ]
  for (const s of both) {
    parts.push(slab(s * (w / 2 + (wide - w) / 4), 0, 0, (wide - w) / 2, h, 0.02, cream))
    parts.push(slab(s * (w / 2), 0, -0.16, 0.02, h - 0.3, 0.32, 0xcfc6b3))
    const cut = new T.Shape([
      new T.Vector2(s * w * 0.5, h - 0.32),
      new T.Vector2(s * w * 0.5, h),
      new T.Vector2(s * w * 0.22, h),
    ])
    const g = new T.ShapeGeometry(cut).translate(0, 0, 0.01)
    parts.push(painted(g, cream))
  }
  return fuse(...parts)
}

// A corner case on the bisector of two sides, facing +z.
function prism(y: number, h: number, out: number, paint: number, back = 7.9) {
  const s = new T.Shape([
    new T.Vector2(-caseHalf - out, -back),
    new T.Vector2(caseHalf + out, -back),
    new T.Vector2(caseHalf + out, -caseSide - out * 0.4),
    new T.Vector2(form.glass + out * 0.4, -form.bay - out),
    new T.Vector2(-form.glass - out * 0.4, -form.bay - out),
    new T.Vector2(-caseHalf - out, -caseSide - out * 0.4),
  ])
  return painted(
    hewn(s, h, Math.min(0.01, h / 5))
      .rotateX(-Math.PI / 2)
      .translate(0, y, 0),
    paint,
  )
}
function vitrine() {
  const [low, top] = form.grille
  const parts = [
    prism(0, form.plinth, 0.04, white),
    prism(top, sill[0] - top, 0.02, white),
    prism(sill[0] - 0.02, sill[1] - sill[0] + 0.02, 0.13, white),
    prism(low - 0.03, 0.05, -0.02, 0xd6d3cd),
  ]
  // Dark frame lined with gilt.
  const corners: [number, number][] = [
    [-caseHalf, caseSide],
    [-form.glass, form.bay],
    [form.glass, form.bay],
    [caseHalf, caseSide],
  ]
  for (const [x, z] of corners) {
    parts.push(slab(x, form.plinth, z, 0.05, top - form.plinth, 0.05, iron))
    parts.push(slab(x * 0.965, form.plinth, z + 0.008, 0.016, top - form.plinth, 0.05, 0xb79a5e))
  }
  for (let i = 1; i < 4; i++)
    for (const y of [form.plinth, low - 0.02, top - 0.03]) {
      const [a, b] = [corners[i - 1], corners[i]]
      parts.push(bar3([a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], 0.05, iron))
    }
  return fuse(...parts)
}
function corner(k: number) {
  const roll = dice(k * 7 + 2)
  whole('case', vitrine)
  const mid = (form.grille[0] + form.grille[1]) / 2
  whole('swag', swag, 0, mid, form.bay - 0.01)
  for (const s of both)
    whole(
      'stem',
      stem,
      (s * (caseHalf + form.glass)) / 2,
      mid,
      (caseSide + form.bay) / 2 - 0.01,
      (-s * tilt * 180) / Math.PI,
    )
  whole('blinds', blinds)
  const y = sill[1]
  whole('urn', urn, 0, y + 0.06, 8.72, k * 77)
  blooms(0, y - 0.04, 8.95, 1.7, 0.2, 0.3, [...pale, ...pink])
  for (const s of both) {
    blooms(s * 0.72, y - 0.05, 8.72, 0.5, 0.2, 0.36, [...pale, ...pink])
    evergreen(s * 0.72, y, 8.5, 0.25, 0.95 + 0.2 * roll(), roll)
  }
}

// A chair keeps its own size inside the scaled building.
const chair: typeof fullSize = (kind, x, z, facing, y) =>
  group(x, y ?? 0, z, 0, () => sized(1 / site.scale, () => fullSize(kind, 0, 0, facing, 0)))
function garden() {
  lawns.forEach((line, i) => {
    grassPlot('louvre-turf' + i, ragged(line), (x, z) => 0.015 + turfHeight(x, z), { fine: 0.3 })
  })
  // 0.58 m across on the main lawn and 0.66 m on the small one, leaves and all.
  balls.forEach(([x, z], i) => {
    const wide = i < 3 ? 0.43 : 0.49
    planting('ball', x, turfHeight(x, z), z, wide, 1.1 * wide, wide)
  })
  // Two beds flank the entrance walk, white and then dark red.
  for (const [x, z] of beds)
    group(x, 0, z, -45, () => {
      heap('salvia', -0.28 * bedLength, 0, 0.44 * bedLength, 1.15, {
        tall: 1.5,
        size: 1.25,
        step: 0.2,
        dome: 0.15,
        colours: [...pale, 0xe0b4bd],
      })
      heap('salvia', 0.22 * bedLength, 0, 0.56 * bedLength, 1.15, {
        tall: 1.4,
        size: 1.25,
        step: 0.2,
        dome: 0.15,
        colours: red,
      })
    })
  // Chairs along the front wall, on both sides of the south bed, on the walk
  // side of the north one, and loose on the path.
  const roll = dice(506)
  // Positions are in the units of the fit, but a chair keeps its own size.
  const seat = (x: number, z: number, bearing: number) =>
    chair(
      'slat',
      x + (roll() - 0.5) * 0.1,
      z + (roll() - 0.5) * 0.07,
      bearing + 180 + (roll() - 0.5) * 14,
      0,
    )
  for (let i = 0; i < 9; i++) seat(9.4, 1.98 - i * 0.467, -90)
  const row = ([x, z]: number[], side: number, bearing: number) => {
    for (let i = 0; i < 17; i++) {
      const u = (i - 8) * 0.47
      seat(x + (u + side) * Math.SQRT1_2, z + (side - u) * Math.SQRT1_2, bearing)
    }
  }
  row(beds[0], 1.1, -45)
  row(beds[0], -1.1, -45)
  row(beds[1], 1.1, 135)
  // On the gravel at the foot of the lawn. Four by the path, laid down through the
  // camera of A45551, then eight along the front and more round its corner (A45506).
  for (let i = 0; i < 8; i++)
    seat(19.35 - 0.25 * (i / 7) ** 3 + 0.12 * Math.sin(i * 0.9), -4.22 - i * 0.45, -96)
  for (const [x, z, b] of [
    [17.53, 3.4, 8],
    [17.98, 3.03, -12],
    [18.2, 2.68, 14],
    [18.35, 2.1, -84],
    [18.4, -8.8, -170],
    [18.05, -9.05, -175],
    [17.65, -9.2, 178],
    [17.22, -9.4, 172],
    [10.93, 7.02, 200],
    [10.45, 6.7, 170],
  ])
    seat(x, z, b)
  // The bicycle stood by its pedal on the kerb in A45506.
  group(16.9, 0, 4.9, 24, () => sized(1 / site.scale, () => whole('bicycle', bicycle)))
  fountain()
}
// The cast-iron drinking fountain at the foot of A46181X: an arched body with a flared
// foot on a block of stone, a slab behind it and a tin cup on a chain. It looks due west.
function pump() {
  const half = 0.17,
    spring = 0.6,
    deep = 0.24,
    n = 40
  // Half width of the body at a height, and how far the foot spreads.
  const flare = (y: number) => 0.075 * Math.max(0, 1 - y / 0.17) ** 2
  const span = (y: number) =>
    (y < spring ? half : Math.sqrt(Math.max(0, half ** 2 - (y - spring) ** 2))) + flare(y)
  // The outline from the left foot over the head to the right one.
  const rim = (t: number): [number, number, number, number] => {
    const side = 0.36
    if (t < side || t > 1 - side) {
      const s = t < side ? -1 : 1,
        y = (spring * (t < side ? t : 1 - t)) / side
      return [s * span(y), y, s, 0]
    }
    const a = Math.PI * (1 - (t - side) / (1 - 2 * side))
    return [half * Math.cos(a), spring + half * Math.sin(a), Math.cos(a), Math.sin(a)]
  }
  const stain = (x: number, y: number, z: number) =>
    mix(0x3f3c36, 0x6e6759, clamp(0.25 + 0.6 * noise(x * 17 + z * 9, y * 13)))
  const round = 0.028
  const hood = sheet(
    n * 2,
    7,
    (u, v): V3 => {
      const [x, y, nx, ny] = rim(u),
        k = Math.round(v * 7)
      // Straight back from the front, whose edge is rounded over in five steps.
      const a = (Math.min(k, 5) / 5) * (Math.PI / 2),
        inset = round * (1 - Math.sin(a)),
        z = k < 6 ? deep + flare(y) - round * (1 - Math.cos(a)) : k === 6 ? deep * 0.6 : 0
      return [x - nx * inset, y - ny * inset, z]
    },
    stain,
  )
  // The front: a raised band along the edge round a panel of foliage worn past reading.
  const front = sheet(
    40,
    76,
    (u, v): V3 => {
      const y = v * (spring + half - round),
        reach = Math.max(
          0,
          span(y) - round * (y > spring ? 0.4 + (0.6 * half) / Math.max(0.03, span(y)) : 1),
        ),
        x = (u * 2 - 1) * (reach + 0.004)
      const inside = Math.min(half - Math.abs(x), y > spring ? half - Math.hypot(x, y - spring) : 1)
      const panel = ease(0.045, 0.06, inside) * ease(0.3, 0.36, y)
      const leaf = noise(x * 34 + 3, y * 30) ** 2 * 0.034
      return [x, y, deep + flare(y) - 0.0008 - panel * (0.018 - leaf)]
    },
    (x, y, z) => mix(stain(x, y, z), 0x27251f, clamp((deep + flare(y) - z) * 45)),
  )
  const cup = turned(
    [
      [0.034, 0],
      [0.022, 0.085],
      [0, 0.086],
    ],
    12,
    0xc9c8c0,
  )
  return fuse(
    hood,
    front,
    painted(
      new T.SphereGeometry(0.03, 10, 8).translate(0, spring + half + 0.022, deep * 0.55),
      0xb9a878,
    ),
    cup.translate(half + 0.045, 0.23, deep * 0.55),
    painted(
      new T.CylinderGeometry(0.004, 0.004, 0.2, 5).translate(half + 0.03, 0.41, deep * 0.55),
      0x55514a,
    ),
    painted(new T.BoxGeometry(0.05, 0.014, 0.014).translate(half + 0.018, 0.51, deep * 0.55), 0x55514a),
  )
}
function fountain() {
  group(9.84, 0, 10.5, 45, () => {
    whole('pump-stone', () =>
      fuse(
        softSlab(0, 0, -0.14, 0.7, 0.98, 0.28, 0xe8e5de, 0.012),
        softSlab(0, -0.05, 0.2, 0.56, 0.2, 0.4, 0xcfc6b4, 0.015),
        softSlab(0, -0.05, 0.52, 0.56, 0.1, 0.24, 0xa9a294, 0.015),
      ),
    )
    whole('pump', pump, 0, 0.15, 0)
  })
}

export function louvre(p: Place): boolean {
  if (p.ref !== '39') return false
  group(0, 0, 0, site.turn, () =>
    sized(site.scale, () => {
      // Core up to the terrace, then its paved floor.
      drum(0, 0, 0, 6.0 / Math.cos(Math.PI / 8), 4.7, 0xd4d0c9, 8)
      // A ceiling over the round middle of the dining room, below the lantern.
      drum(0, 7.98, 0, (room.piers + 0.05) / Math.cos(Math.PI / 8), 0.12, 0xb7a488, 8)
      drum(0, sill[0] - 0.13, 0, (wall - 0.4) / Math.cos(Math.PI / 8), 0.38, 0xcdc4b1, 8)
      for (let k = 0; k < 8; k++) {
        const face = k * 45
        // Bearing 180 turns +z to the north, so each side faces its compass point.
        group(0, 0, 0, face + 180, () => {
          ledge()
          terrace(k + 1)
          whole('canopy', canopy)
          whole('lantern', lantern)
          if (face === 45) entrance()
          else front(k)
        })
        group(0, 0, 0, face + 180 - 22.5, () => corner(k + 1))
      }
      garden()
    }),
  )
  return true
}

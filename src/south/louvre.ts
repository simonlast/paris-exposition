// Studium Louvre, the pavilion of the Grands Magasins du Louvre by Albert
// Laprade. Dimensions come from the joint fit in louvreSites.ts. Seven sides
// repeat the south-east front of A45551 and A45506, and the entrance is on the east.
import { chair } from '../life/index.ts'
import * as T from 'three'
import { spread } from '../signs/block.ts'
import { solid } from '../signs/solid.ts'
import type { Place } from '../model.ts'
import { heap } from '../flowerBeds.ts'
import { grassPlot } from '../gardens.ts'
import { box, drum, finish, group, relief, both, sized } from '../kit.ts'
import {
  blooms,
  clamp,
  dice,
  ease,
  frieze,
  fuse,
  hedge,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from '../southKit.ts'
import { balls, bedLength, beds, form, site } from './louvreSites.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf4eee0,
  cream = 0xebe3d1,
  gilt = 0xc9a04a,
  iron = 0x2b3338,
  teal = 0xa3b9b6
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
    (x, _, z) => (Math.max(Math.abs(x), Math.abs(z)) < r - 0.01 ? 0xe6dfcf : white),
  ).toNonIndexed()
  shaft.computeVertexNormals()
  const roll = dice(39),
    parts = [
      shaft,
      slab(0, 7.18, 0, 0.35, 0.3, 0.35, 0xd9c48c),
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
            mix(0xa87c2e, 0xe5c878, roll()),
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
    (u, v) => [(u - 0.5) * w, low + v * h, 0.012 * Math.sin(u * 82)],
    (x, y) => {
      const spot = noise(x * 34, y * 34)
      return mix(
        0xb9bdbc,
        0xf1efe8,
        clamp(0.45 + 0.35 * Math.sin((x / w + 0.5) * 82 + 1.2) + spot * 0.55 - 0.2),
      )
    },
  )
  const parts = [cloth]
  for (const x of [-0.5, -1 / 6, 1 / 6, 0.5])
    parts.push(slab(x * w * 0.96, low, 0.035, 0.035, h, 0.04, 0xc7ab6c))
  for (let i = 0; i < 6; i++)
    parts.push(slab(0, form.head - 0.03 - i * 0.478, 0.037, w, 0.034, 0.04, 0xc7ab6c))
  parts.push(
    slab(0, form.head - 0.02, 0.06, w + 0.02, 0.07, 0.1, 0xe2d6b8),
    slab(0, form.head + 0.05, 0.075, w + 0.04, 0.025, 0.13, 0x6d6352),
  )
  const g = fuse(...parts)
  g.name = 'glazed-lace'
  return g
}
// Shallow figures in the panel above each window.
function overdoor() {
  const w = curtainWidth,
    h = 0.44,
    depth = frieze(w, h, 4, 551)
  return sheet(
    72,
    30,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = v * h
      return [x, y, 0.028 * depth(x, y) + 0.004 * noise(x * 20, y * 20)]
    },
    cream,
  )
}

// Openwork over a corner case: crossed scrolls, a garland and hanging tassels.
const spiral = (x: number, y: number, r: number, from: number, turns: number, s: number): Line =>
  Array.from({ length: 13 }, (_, i) => {
    const t = i / 12,
      a = from + s * turns * 6.283 * t
    return [x + r * (1 - 0.75 * t) * Math.cos(a), y + r * (1 - 0.75 * t) * Math.sin(a)]
  })
function swag() {
  const w = form.glass * 2 - 0.05,
    h = form.grille[1] - form.grille[0] - 0.05
  const curves: [Line, number][] = []
  for (const s of both) {
    const at = (l: Line): Line => l.map(([x, y]) => [x * s, y])
    curves.push([at(spiral(0.38, 0.33, 0.1, 1.2, 1.1, -1)), 0.017])
    curves.push([
      at([
        [0.42, 0.42],
        [0.28, 0.4],
        [0.14, 0.31],
        [0, 0.2],
        [-0.16, 0.05],
        [-0.33, -0.08],
        [-0.53, -0.16],
      ]),
      0.02,
    ])
    curves.push([
      at([
        [0.53, -0.16],
        [0.36, -0.22],
        [0.24, -0.32],
        [0.17, -0.44],
      ]),
      0.022,
    ])
    curves.push([at(spiral(0.08, -0.37, 0.07, 3.1, 1, -1)), 0.017])
    curves.push([
      at([
        [0.4, 0.2],
        [0.41, 0.06],
        [0.4, -0.03],
      ]),
      0.036,
    ])
  }
  const reach = (line: Line, x: number, y: number) => {
    let d = 9
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        ux = line[i][0] - ax,
        uy = line[i][1] - ay
      const t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))
      d = Math.min(d, Math.hypot(x - ax - t * ux, y - ay - t * uy))
    }
    return d
  }
  const height = (x: number, y: number) => {
    let r = 0
    for (const [line, half] of curves) r = Math.max(r, 1 - reach(line, x, y) / half)
    // The garland is fullest in the middle.
    const sag = 0.17 - 0.2 * (1 - (x / 0.42) ** 2)
    if (Math.abs(x) < 0.42) {
      const half = 0.035 + 0.045 * (1 - (x / 0.42) ** 2)
      r = Math.max(r, 1 - Math.abs(y - sag) / half - 0.25 * noise(x * 30, y * 30))
    }
    r = Math.max(r, 1 - Math.hypot(x, (y + 0.2) * 0.8) / 0.13 - 0.3 * noise(x * 26, y * 26))
    return Math.max(0, r)
  }
  return rimmed(w, h, 62, 54, height, 0x5e6a72)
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
    h = form.grille[1] - form.grille[0] - 0.05
  return rimmed(
    w,
    h,
    24,
    60,
    (x, y) => {
      const t = (((y + 0.5) * 4) % 1) - 0.5,
        a = Math.abs(x)
      const leaf = 1 - Math.hypot((a - 0.075) / 0.055, (t - 0.1 + a * 1.4) / 0.3)
      const bud = 1 - Math.hypot(a / 0.04, (t + 0.3) / 0.16)
      return Math.max(
        leaf,
        bud,
        1 - a / 0.013,
        1 - Math.abs(a - 0.125 - 0.02 * Math.sin(t * 6.28)) / 0.014,
      )
    },
    0x4a4a3c,
  )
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
        return mix(0xe4dbc7, 0x9d927d, clamp(0.1 + 0.2 * pleat + shade * 2 + hem))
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

// White vase, its foot at the origin, heaped with cream and gold flowers. The
// heap is wider than the bowl, open enough for deep shade between the heads, and
// spills over the rim on one side (A45560S, A46181X).
function urn() {
  const roll = dice(1925),
    parts: T.BufferGeometry[] = [
      vase(
        [
          [0.25, 0],
          [0.25, 0.04],
          [0.2, 0.09],
          [0.12, 0.15],
          [0.085, 0.21],
          [0.1, 0.25],
          [0.16, 0.28],
          [0.27, 0.38],
          [0.35, 0.54],
          [0.385, 0.74],
          [0.385, 0.93],
          [0.4, 0.96],
          [0.4, 0.99],
          [0.36, 1.0],
        ],
        28,
        0xf1ece0,
      ),
      // Dark stems and leaves behind the heads.
      vase(
        [
          [0.3, 0.9],
          [0.4, 1.1],
          [0.38, 1.4],
          [0.25, 1.62],
          [0, 1.68],
        ],
        14,
        0x4d4527,
      ),
    ]
  const q = new T.Quaternion(),
    up = new T.Vector3(0, 0, 1),
    out = new T.Vector3()
  // One open head: rings of cupped petals round a darker heart.
  const head = (size: number, tone: number, heart: number) => {
    const petals: T.BufferGeometry[] = []
    for (const [n, reach, lift, turn] of [
      [6, 1, 0.12, 0],
      [5, 0.72, 0.4, 0.5],
      [3, 0.42, 0.62, 0.2],
    ])
      for (let i = 0; i < n; i++) {
        const a = ((i + turn) / n) * Math.PI * 2 + roll() * 0.3,
          long = size * reach * (0.88 + 0.24 * roll()),
          wide = (size * reach * 4.4) / n
        const c = Math.cos(a),
          s = Math.sin(a)
        petals.push(
          sheet(
            2,
            2,
            (u, v): V3 => {
              const side = (u - 0.5) * wide * (0.45 + 1.1 * v - 0.5 * v * v),
                far = long * v * (1 - 0.16 * (2 * u - 1) ** 2 * v)
              const z = size * (lift * v + 0.55 * v * v * lift + 0.22 * (2 * u - 1) ** 2 * v)
              return [far * c - side * s, far * s + side * c, z]
            },
            (x, y) => mix(heart, tone, clamp((1.5 * Math.hypot(x, y)) / size)),
            true,
          ),
        )
      }
    return fuse(...petals)
  }
  const spill = 2.2
  for (let i = 0; i < 210; i++) {
    const v = (i + 0.5) / 210,
      a = i * 2.39996 + roll() * 0.35
    // The rim hangs lower where the flowers spill over.
    const droop = 0.3 * clamp(Math.cos(a - spill)) * (1 - v) ** 3
    const lump = 1 + 0.09 * Math.sin(a * 3 + 1) * Math.sin(v * 7 + 2) + 0.12 * (roll() - 0.5)
    const y = 0.96 + 0.86 * v ** 0.92 - droop,
      r = 0.53 * lump * Math.sqrt(1 - (0.985 * v) ** 2.3)
    out.set(Math.sin(a), 0.05 + 1.5 * v * v + 0.5 * (roll() - 0.5), Math.cos(a)).normalize()
    q.setFromUnitVectors(up, out)
    const gold = roll()
    const tone = mix(gold < 0.35 ? 0xd2aa58 : 0xe8d6a0, 0xf8f1da, roll())
    parts.push(
      head(0.055 + 0.045 * roll(), tone, mix(0x9a7030, tone, 0.35))
        .applyQuaternion(q)
        .translate(Math.sin(a) * r, y, Math.cos(a) * r),
    )
    // A leaf shows in every third gap.
    if (i % 3 === 0) {
      const b = a + 0.2
      parts.push(
        painted(
          new T.SphereGeometry(0.085, 5, 3)
            .scale(0.42, 1, 0.12)
            .applyQuaternion(q)
            .translate(Math.sin(b) * r * 0.96, y - 0.05, Math.cos(b) * r * 0.96),
          mix(0x4a5226, 0x7d7a3c, roll()),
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
// it is grey felt in strips. Its battens show from below, and the lines come
// from that camera to about 5 cm.
const curb = { d: 5.7, low: 8.2, high: 8.42 } as const
const outward = (curb.low - edge) / (eave - curb.d),
  inward = 0.42
const height = (d: number) =>
  d > curb.d ? edge + (eave - d) * outward : curb.high + (curb.d - d) * inward
const felt = (x: number, y: number, z: number) => {
  const own = noise(Math.floor(x / 0.78) * 7.1 + (z > curb.d ? 3 : 0), 1)
  return mix(0x6b6a66, 0x8c8a84, 0.3 * own + 0.7 * noise(x * 1.3, z * 0.8 + y))
}
function canopy() {
  const inner = form.drum - 0.05
  const at = (u: number, v: number, lift: number): V3 => {
    const d = inner + (eave - inner) * v
    return [(u - 0.5) * 2 * d * slope, height(d) + lift, d]
  }
  const parts = [
    sheet(
      50,
      36,
      (u, v) => at(u, v, -0.05),
      (x, _, z) => {
        const a = (((x * 4.2) % 1) + 1) % 1,
          b = (z * 5) % 1
        return a < 0.4 || b < 0.42 ? 0x6b5946 : 0x3a3f40
      },
    ),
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
            0x55534f,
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
  // Exposed batten ends along the eave.
  const n = 46
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * 2 * half
    parts.push(
      painted(
        new T.BoxGeometry(0.045, 0.035, 0.42).rotateX(tilt).translate(x, edge + 0.045, eave - 0.14),
        i % 2 ? 0x8d7a55 : 0xa8956c,
      ),
    )
  }
  for (const d of [eave - 0.01, eave - 0.2])
    parts.push(slab(0, height(d) + 0.055, d, 2 * d * slope, 0.03, 0.04, 0xf2ecdc))
  parts.push(slab(0, edge - 0.19, eave - 0.03, 2 * half, 0.17, 0.05, 0xc6d4cc))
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
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 0.9, 7.98, 5.7], 0.07, teal),
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 2.36, 7.98, 5.7], 0.09, teal),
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
        22,
        28,
        (u, v) => [i * pitch + (u - 0.5) * 2 * half, low + v * (top - low), d - 0.07],
        (x, y) => {
          const u = (x - i * pitch) / 0.125,
            v = (y - low) / 0.139 - 2.5
          const rim = Math.max(Math.abs(u) / 2, Math.abs(v) / 2.5) > 0.9
          // Interlaced rings around coloured discs.
          const cell = Math.hypot(u - Math.round(u), v - Math.round(v))
          const star = Math.abs(Math.hypot(u, v) - 1.25) < 0.17
          return rim || star || (cell > 0.36 && cell < 0.56)
            ? 0xb99a5c
            : cell < 0.3
              ? (Math.round(u) + Math.round(v)) % 2
                ? 0x53688c
                : 0x3a4a68
              : 0x2f2b2a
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
        return Math.abs(r - 0.125) < 0.034 ? 0x6f6b52 : 0xe9e2d0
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
      0x7b7973,
    ),
    sheet(
      2,
      1,
      (u, v) => [(u - 0.5) * 1.44 * slope * (1 - v), form.cap + 1.118, 0.72 * (1 - v)],
      0x7b7973,
    ),
  )
  return fuse(...parts)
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
      0xf3efe6,
    ).translate(0, 0.74, 0),
    painted(new T.CylinderGeometry(0.03, 0.2, 0.5, 8).translate(0, 0.25, 0), iron),
    painted(new T.CylinderGeometry(0.015, 0.04, 0.27, 7).translate(0.12, 0.88, 0.05), 0x5c6b52),
  )

const red = [0x9c3340, 0xb5414b, 0x7e2c37, 0xc9525c],
  geranium = [0xd9455a, 0xd98a9c, 0xe6b9c0, 0xb8374a],
  pink = [0xd78fa0, 0xe8c4c8, 0xc96a80],
  pale = [0xf1ece2, 0xe9dfe2, 0xe2c9d3]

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
  whole('sign', sign, 0, 7.15, wall - 0.12)
  const y = sill[1]
  border(0, y - 0.02, wall - 0.16, 4.2, 0.42, 0.4, red)
  border(0, y, wall - 0.36, 4.2, 0.7, 0.34, geranium)
  for (let i = 0; i < 5; i++)
    planting('cone', -1.88 + i * 0.94, y, wall - 0.34, 0.48, 0.8 + 0.12 * ((i * k) % 3), 0.42)
  // Iron rail with crossed bars.
  finish('paint', () => {
    box(0, 5.68, wall - 0.62, 4.3, 0.035, 0.035, 0x5c6f86)
    for (let i = 0; i < 4; i++)
      for (const s of both)
        box(-1.61 + i * 1.07, 5.4, wall - 0.62, 1.16, 0.022, 0.022, 0x5c6f86, 0, 0, s * 0.42)
  })
  for (const x of [-1.25, 0.15, 1.4]) {
    whole('table', table, x, y, 7.0)
    chair('slat', x + 0.6, 6.95, 270, y)
    chair('slat', x - 0.62, 7.05, 90, y)
  }
  // Glazed dining room behind the tables.
  const d = 5.6,
    w = 2 * d * slope
  box(0, y, d - 0.2, w, 3.2, 0.1, 0x25282a)
  finish('paint', () => {
    for (const x of [-0.5, -0.27, 0, 0.27, 0.5]) box(x * w * 0.98, y, d - 0.1, 0.1, 3.1, 0.1, 0x4d5a5e)
    box(0, 7.45, d - 0.1, w, 0.09, 0.1, 0x4d5a5e)
  })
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
    border(x, trough.top - 0.04, wall, w - 0.08, 0.42, 0.34, [...pink, ...red])
    box(s * 0.95, 4.62, wall - 0.04, 0.17, 0.09, 0.02, 0x3a3a36)
  }
  for (const x of [-0.045, 0.045]) box(x, 0.1, wall - 0.19, 0.05, 4.75, 0.4, white)
  box(0, 0.1, wall - 0.24, 0.3, 4.75, 0.4, cream)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  // Backing block behind the curtains and between the corner cases.
  box(0, 0, 7.55, 2 * post[1] - 0.05, sill[0], 0.92, 0xd8d0bf)
  // A45551 has only a strip of grass behind the chairs on the east side.
  if (k !== 2) hedge(0, 0, wall + 0.62, 4.0, 0.5, 0.46)
  for (const s of both) planting('cone', s * 2.42, 0, wall + 0.72, 0.54, 1.22, 0.54)
}
function entrance() {
  const half = 1.7,
    back = 7.47
  frame(half, 0, 4.06)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  const deep = wall - 0.3 - back
  box(0, 4.05, back + deep / 2, 2 * half, 0.1, deep, cream)
  box(0, 0, back + deep / 2, 2 * half, 0.06, deep, 0xb9ae99)
  for (const s of both) {
    // Side walls with a tall niche, its head cut to three facets.
    whole('niche', niche, s * half, 0, back + deep / 2, s * 90)
    box(s * (half + 0.42), 0, back + deep / 2, 0.8, sill[0], deep, 0xd8d0bf)
    // Iron and glass doors either side of a gilt panel.
    const mid = s * 0.93
    box(mid, 0.06, back - 0.03, 1.5, 3.3, 0.06, 0x23292e)
    finish('paint', () => {
      for (const q of [-0.72, 0, 0.72]) box(mid + q, 0.06, back + 0.03, 0.07, 3.3, 0.05, 0x2c3e55)
      for (const y of [0.06, 0.75, 1.35, 1.95, 2.55, 3.28])
        box(mid, y, back + 0.03, 1.5, 0.05, 0.05, 0x2c3e55)
    })
    // A45560S reads SORTIE on the left and the start of ENTREE on the right.
    whole(
      s < 0 ? 'sortie' : 'entree',
      () => doorName(s < 0 ? 'SORTIE' : 'ENTREE'),
      mid,
      2.86,
      back + 0.07,
    )
    box(mid + 0.35, 0.95, back + 0.09, 0.03, 1.0, 0.03, 0xe8e2d0, 0, 0, 0.5)
  }
  whole('jamb', jamb, 0, 0.06, back + 0.05)
}
const doorName = (name: string) =>
  fuse(
    slab(0, -0.03, -0.01, 0.56, 0.17, 0.02, 0x2c2a26),
    painted(solid(spread(name, 0, 0, 0.48, 0.11, 0.018), -0.002, 0.01), 0xd9b970),
  )
const jamb = () =>
  sheet(
    12,
    90,
    (u, v) => [(u - 0.5) * 0.34, v * 3.3, 0.03 * noise(u * 5, v * 42) + 0.02],
    (x, y) => mix(0x8d6d36, 0xe0c88e, clamp(noise(x * 24, y * 13) * 1.2)),
  )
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
    new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0),
    paint,
  )
}
function vitrine() {
  const [low, top] = form.grille
  const parts = [
    prism(0, form.plinth, 0.04, white),
    prism(top, sill[0] - top, 0.02, white),
    prism(sill[0] - 0.02, sill[1] - sill[0] + 0.02, 0.13, white),
    prism(low - 0.03, 0.05, -0.02, 0xd9d3c4),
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
    planting('cone', s * 0.72, y, 8.5, 0.46, 0.86, 0.46)
  }
}

// Closed lawn outline in metres east and south of the centre. A strip of gravel
// more than a metre wide runs between them and the kerb (A45551).
const lawns: [number, number][][] = [
  [
    [14.9, 4],
    [12.6, 2.9],
    [11.5, 0.6],
    [11.3, -2.9],
    [14.5, -6.1],
    [17.7, -9],
    [19.4, -8.3],
    [19.9, -5],
    [18.3, -1.7],
    [16.2, 1.5],
  ],
  [
    [9.8, 8.4],
    [12.2, 7.2],
    [14.2, 7.9],
    [14.1, 9.6],
    [14.3, 12],
    [12.6, 13.2],
    [10.4, 11.9],
  ],
]
const rounded = (line: [number, number][]) =>
  new T.CatmullRomCurve3(
    line.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.6,
  )
function turf(line: [number, number][]) {
  const curve = rounded(line)
  const cx = line.reduce((s, p) => s + p[0], 0) / line.length,
    cz = line.reduce((s, p) => s + p[1], 0) / line.length
  return sheet(
    56,
    14,
    (u, v) => {
      const p = curve.getPoint(u % 1)
      const r = v ** 0.8
      return [cx + (p.x - cx) * r, 0.045 * Math.min(1, (1 - v) * 9), cz + (p.z - cz) * r]
    },
    (x, _, z) =>
      mix(0x4f4a34, 0x615a42, clamp(0.55 * noise(x * 1.1, z * 1.1) + 0.55 * noise(x * 7, z * 7))),
  )
}
function garden() {
  lawns.forEach((line, i) => {
    whole('lawn' + i, () => turf(line))
    grassPlot(
      'louvre-turf' + i,
      rounded(line)
        .getPoints(60)
        .slice(0, -1)
        .map((p) => [p.x, p.z] as const),
      () => 0.05,
    )
  })
  for (const [x, z] of balls) planting('ball', x, 0, z, 0.6, 0.66, 0.6)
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
  const seat = (x: number, z: number, bearing: number) =>
    chair(
      'slat',
      x + (roll() - 0.5) * 0.12,
      z + (roll() - 0.5) * 0.08,
      bearing + 180 + (roll() - 0.5) * 14,
      0,
    )
  for (let i = 0; i < 9; i++) seat(9.35, 2.2 - i * 0.53, -90)
  const row = ([x, z]: number[], side: number, bearing: number) => {
    for (let i = 0; i < 14; i++) {
      const u = (i - 6.5) * 0.58
      seat(x + (u + side) * Math.SQRT1_2, z + (side - u) * Math.SQRT1_2, bearing)
    }
  }
  row(beds[0], 1.1, -45)
  row(beds[0], -1.1, -45)
  row(beds[1], 1.1, 135)
  for (const [x, z, b] of [
    [15.5, 4.9, -60],
    [15.95, 4.4, 100],
    [15.05, 5.4, -120],
    [12.2, 6.3, 200],
    [11.6, 6.0, 170],
    [18.5, -3.0, 95],
  ])
    seat(x, z, b)
  fountain()
}
// The cast-iron drinking fountain at the foot of A46181X.
function fountain() {
  group(9.84, 0, 10.5, -8, () => {
    box(0, 0, 0, 0.62, 0.12, 0.85, 0xd9d2c2)
    box(0, 0.12, -0.12, 0.6, 0.86, 0.3, 0xece5d5)
    whole('pump', () =>
      fuse(
        painted(
          new T.CylinderGeometry(0.16, 0.2, 0.62, 14, 1, false, -Math.PI / 2, Math.PI).translate(
            0,
            0.43,
            0.03,
          ),
          0x4c4a44,
        ),
        painted(new T.SphereGeometry(0.17, 14, 7).scale(1, 0.8, 1).translate(0, 0.74, 0.03), 0x57544d),
        painted(new T.SphereGeometry(0.075, 9, 6).translate(0, 0.6, 0.2), 0x6d685c),
        painted(new T.SphereGeometry(0.03, 7, 5).translate(0, 0.92, 0.05), gilt),
      ),
    )
  })
}

export function louvre(p: Place): boolean {
  if (p.ref !== '39') return false
  group(0, 0, 0, site.turn, () =>
    sized(site.scale, () => {
      // Core up to the terrace, then its paved floor.
      drum(0, 0, 0, 7.36 / Math.cos(Math.PI / 8), 4.7, 0xd8d0bf, 8)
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

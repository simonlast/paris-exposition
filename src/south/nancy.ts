// The pavilion of Nancy and the East. A round iron hall opens right through from
// the avenue to the gallery behind it, between four pylons. The frieze of rolling
// mill workers and the slabs on the pylons are casts, placed by nancySites.ts. The
// window ironwork is lifted from A46213S by tools/esplanade_lifts.py. Plate LVIII shows the hall. The
// east front, the south wing and the windows of the short ends repeat what the
// plates show of the west front, the north wing and its corner.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import { lawn } from '../gardens.ts'
import { privets } from './privets.ts'
import { fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'
import { nancyName } from '../signs/provinces.ts'
import { solid } from '../signs/solid.ts'
import { lift, lifted } from './lifts.ts'
import { mix, noise } from './plumet.ts'
import { carved, nancy as N } from './nancySites.ts'
import { cove, coveCorner, coveEnd, coveUnit, scale, scaleUnit } from './nancyWing.ts'

const plaster = 0xece7db,
  rim = 0xd9d3c6,
  iron = 0x5b5a5a,
  strip = 0xb5b2aa,
  dark = 0x37352f
const put = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('nancy-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

type P = [number, number]
// Outline of a square with cut corners, anticlockwise from above.
const cut = (a: number, b: number, c: number): P[] => [
  [-a + c, b],
  [a - c, b],
  [a, b - c],
  [a, -b + c],
  [a - c, -b],
  [-a + c, -b],
  [-a, -b + c],
  [-a, b - c],
]
// Upright walls and a flat top over an outline.
function prism(o: P[], y0: number, y1: number, tone: number, top = tone) {
  const parts = o.map(([x, z], i) => {
    const [X, Z] = o[(i + 1) % o.length]
    return sheet(1, 1, (u, v) => [x + (X - x) * u, y0 + (y1 - y0) * v, z + (Z - z) * u], tone)
  })
  const shape = new T.Shape(o.map(([x, z]) => new T.Vector2(x, -z)))
  parts.push(painted(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y1, 0), top))
  return parts
}

const [pa, pb, ph] = N.pylon,
  [mb, mh] = N.block,
  [oa, oh] = N.opening
const F = N.frieze,
  C = N.columns

function front() {
  const parts: T.BufferGeometry[] = []
  const deep = 3.5
  for (const s of both) {
    // A pylon. The carved slab on it is a cast, placed by nancySites.ts.
    const m = (pa + pb) / 2,
      w = pb - pa
    parts.push(slab(s * m, 0, -deep / 2, w, ph, deep, plaster))
    // Trough of geraniums against its foot, on a plinth.
    parts.push(
      slab(s * 6.86, 0, 0.36, 2.9, 0.82, 0.72, plaster),
      slab(s * 6.86, 0.82, 0.36, 2.96, 0.08, 0.78, rim),
      slab(s * 6.86, 0.9, 0.36, 2.76, 0.01, 0.58, 0x3a2c1f),
      slab(s * 6.86, 0, 0.37, 3, 0.14, 0.8, rim),
    )
    // Reveal of the forecourt, drawn in slightly towards the portal.
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const t = s > 0 ? 1 - u : u
          return [s * (pa - 0.01 - (pa - oa) * t), ph * v, -N.back * t]
        },
        plaster,
      ),
    )
  }
  // Wall over the portal, with the name.
  const half = (mb - oa) / 2
  parts.push(slab(0, oh, -N.back - 0.2, 2 * mb, mh - oh, 0.4, plaster))
  for (const s of both) parts.push(slab(s * (oa + half), 0, -N.back - 0.4, 2 * half, mh, 0.8, plaster))
  return fuse(...parts)
}
const letters = () => painted(solid(nancyName(6.92), 0.002, 0.006), 0xb9b3a7)

// The moulded frame of the frieze. The ironworkers in it are casts, placed by nancySites.ts,
// and the frame is open behind them, because daylight shows through the frieze in A47973.
function friezeFrame() {
  const parts: T.BufferGeometry[] = []
  for (const [y, h] of [
    [F.foot, carved.foot - F.foot],
    [carved.head, F.head - carved.head],
  ])
    parts.push(slab(0, y, -carved.wall, 2 * F.half, h, 0.3, plaster))
  for (const s of both)
    parts.push(
      slab(
        (s * (carved.half + F.half)) / 2,
        F.foot,
        -carved.wall,
        F.half - carved.half,
        F.head - F.foot,
        0.3,
        plaster,
      ),
    )
  for (const y of [F.foot - 0.06, F.head - 0.06])
    parts.push(slab(0, y, -carved.wall, 2 * F.half + 0.1, 0.1, 0.42, plaster))
  // Iron soffit over it, up to the head of the opening.
  parts.push(slab(0, F.head + 0.04, -0.1, 2 * oa, 0.1, 1.9, 0x5f5c57))
  return fuse(...parts)
}

// Riveted jambs of the portal.
function jamb() {
  const parts = [slab(0, 0, -0.7, 0.1, oh, 1.4, dark)]
  for (let i = 0; i < 7; i++) {
    const z = -0.1 - 0.2 * i
    parts.push(slab(-0.06, N.floor, z, 0.03, 4.35, 0.03, iron))
    for (let k = 0; k < 24; k++)
      parts.push(
        painted(
          new T.ConeGeometry(0.036, 0.04, 4, 1, true)
            .rotateZ(Math.PI / 2)
            .translate(-0.095, 0.35 + 0.18 * k, z),
          strip,
        ),
      )
  }
  parts.push(slab(-0.05, 4.6, -0.7, 0.06, 0.12, 1.4, iron))
  return fuse(...parts)
}

// Columns of folded iron sheet with bright fillets, under a studded ring.
function column() {
  const h = F.foot - N.floor,
    parts: T.BufferGeometry[] = []
  const n = 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI,
      b = ((i + 1) / n) * 2 * Math.PI
    const at = (t: number, r: number, y: number): V3 => [Math.sin(t) * r, y, Math.cos(t) * r]
    const e = 0.055
    // A flat facet between two fillets that stand proud of it.
    parts.push(
      sheet(
        1,
        1,
        (u, v) => at(a + e + (b - a - 2 * e) * u, C.r - 0.022, 0.12 + (h - 0.32) * v),
        i % 2 ? 0x63615f : 0x575553,
      ),
      sheet(1, 1, (u, v) => at(a - e + 2 * e * u, C.r, 0.12 + (h - 0.32) * v), strip),
    )
  }
  parts.push(
    turned(
      [
        [C.r + 0.05, 0],
        [C.r + 0.05, 0.1],
        [C.r - 0.03, 0.14],
      ],
      16,
      iron,
    ),
    turned(
      [
        [C.r - 0.04, h - 0.22],
        [C.r + 0.05, h - 0.2],
        [C.r + 0.05, h - 0.08],
        [C.r + 0.02, h],
      ],
      16,
      iron,
    ),
  )
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI
    parts.push(
      slab(Math.sin(a) * (C.r + 0.055), h - 0.16, Math.cos(a) * (C.r + 0.055), 0.03, 0.04, 0.03, strip),
    )
  }
  return fuse(...parts)
}

// One slanting side of the ring over the columns: upright iron bars in a frame.
const apothem = N.front - C.back,
  side = 2 * C.at[0]
function bars() {
  const parts = [slab(0, F.foot, 0, side, F.head - F.foot, 0.05, 0x2f2d2b)]
  for (const z of both) {
    for (const y of [F.foot - 0.04, F.head - 0.1])
      parts.push(slab(0, y, z * 0.05, side + 0.1, 0.13, 0.09, strip))
    for (const s of both)
      parts.push(slab(s * (side / 2 - 0.04), F.foot, z * 0.05, 0.1, F.head - F.foot, 0.09, strip))
    const n = 34
    for (let i = 1; i < n; i++)
      parts.push(slab(side * (i / n - 0.5), F.foot, z * 0.045, 0.05, F.head - F.foot, 0.04, 0x6d6a66))
  }
  return fuse(...parts)
}
// Pierced sheets of the dome, with a few plain ones that glow, as in plate LVIII.
function vault() {
  const parts: T.BufferGeometry[] = []
  const r0 = 5.45,
    top = 4.1,
    y0 = F.head,
    rows = 5,
    n = 24
  const at = (u: number, v: number): V3 => {
    const a = u * 2 * Math.PI,
      t = v * 1.42
    return [Math.sin(a) * r0 * Math.cos(t), y0 + top * Math.sin(t), Math.cos(a) * r0 * Math.cos(t)]
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const plain = (i * 7 + j * 5) % 11 === 0 || (i * 7 + j * 5) % 11 === 4
      parts.push(
        sheet(
          6,
          6,
          (u, v) => at((i + 1 - (0.02 + 0.96 * u)) / n, (j + 0.03 + 0.94 * v) / rows),
          (x, y, z) => {
            if (plain) return 0xd8d2c0
            const s = Math.sin(Math.atan2(x, z) * 60) * Math.sin(y * 24 + (i % 2))
            return mix(0x4d4a45, 0xb4ae9d, 0.32 + 0.4 * Math.max(0, s))
          },
        ),
      )
    }
  // Daylight behind the joints of the sheets.
  parts.push(
    sheet(
      48,
      10,
      (u, v) => at(1 - u, v).map((q, k) => (k === 1 ? q + 0.05 : q * 1.012)) as V3,
      0xb9b5a8,
    ),
  )
  // Ribs.
  for (let i = 0; i < n; i++)
    parts.push(
      sheet(
        1,
        10,
        (u, v) =>
          at((i + 0.018 * (1 - u) - 0.009) / n, v).map((q, k) => (k === 1 ? q - 0.02 : q * 0.995)) as V3,
        0x7c7972,
      ),
    )
  return fuse(...parts)
}
// Ceiling between the ring and the walls, with the round hole for the dome.
function ceiling() {
  const o = new T.Shape(cut(mb - 0.3, mb - 0.3, 0.01).map(([x, z]) => new T.Vector2(x, z)))
  o.holes.push(new T.Path().absarc(0, 0, 5.45, 0, 2 * Math.PI, true))
  return fuse(painted(new T.ShapeGeometry(o, 48).rotateX(Math.PI / 2).translate(0, F.head, 0), 0x66615a))
}
// Glass fountain, measured on A47973: a lobed foot, two drums and an open
// stage of round-headed glass uprights. The uprights stand apart and lean in.
function fountain() {
  const body = 0x55565a,
    ledge = 0x4a4b4f
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [1.68, 0],
        [1.68, 0.05],
        [1.58, 0.08],
      ],
      48,
      0x8f8c84,
    ),
    // A waisted cushion runs up from the lobes to the first drum.
    turned(
      [
        [1.5, 0.28],
        [1.4, 0.36],
        [1.3, 0.42],
        [1.25, 0.5],
        [1.24, 0.54],
        [0.9, 0.55],
      ],
      48,
      0x67666a,
    ),
  ]
  const lobes = 20
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * 2 * Math.PI
    parts.push(
      painted(
        new T.SphereGeometry(0.27, 10, 8).scale(1, 0.56, 1.05).translate(0, 0.2, 1.37).rotateY(a),
        i % 2 ? 0x6b6a6e : 0x626166,
      ),
    )
  }
  const glass = (_x: number, y: number) => mix(0x93979a, 0xc4c8c6, 0.35 + 0.5 * noise(y * 9, 3))
  // Foot of each stage, its height, radius at foot and head, uprights and
  // their height.
  for (const [y, h, r, R, n, tall] of [
    [0.54, 0.74, 0.93, 0.93, 14, 0.62],
    [1.28, 0.8, 0.78, 0.78, 10, 0.61],
    [2.08, 1.4, 0.6, 0.52, 10, 1.34],
  ]) {
    const open = tall > 1
    if (open) {
      parts.push(
        turned(
          [
            [0.3, y],
            [0.3, y + h - 0.35],
          ],
          20,
          body,
        ),
      )
      for (let i = 0; i < 5; i++) {
        const a = ((i + 0.5) / 5) * 2 * Math.PI
        parts.push(slab(Math.sin(a) * 0.42, y, Math.cos(a) * 0.42, 0.09, h - 0.3, 0.09, body))
      }
      parts.push(
        turned(
          [
            [0.34, y + h - 0.4],
            [0.5, y + h - 0.38],
            [0.5, y + h - 0.05],
            [0.56, y + h - 0.03],
            [0.56, y + h],
            [0, y + h + 0.01],
          ],
          28,
          ledge,
        ),
      )
    } else {
      parts.push(
        turned(
          [
            [r - 0.05, y],
            [r - 0.05, y + h - 0.18],
            [r + 0.04, y + h - 0.16],
            [r + 0.06, y + h],
            [0, y + h + 0.005],
          ],
          40,
          body,
        ),
      )
    }
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI,
        w = 0.092
      const tube = new T.CapsuleGeometry(w, tall - w, 4, 10)
        .translate(0, (tall - w) / 2, 0)
        .rotateX(-Math.atan2(r - R, h))
        .translate(0, y, r + 0.02)
        .rotateY(a)
      parts.push(painted(tube, glass))
    }
  }
  return fuse(...parts)
}

// Square block, octagon, drum with its ring of discs, and the low dome.
function crown() {
  const O = N.octagon,
    D = N.drum
  const len = N.front - N.back
  const parts = [
    ...prism(cut(len, mb, 0.001), oh, mh, plaster, 0xcfc9bc),
    ...prism(cut(O.half, O.half, O.cut), mh - 0.02, O.head, plaster, rim),
  ]
  parts.push(
    turned(
      [
        [D.r - 0.16, O.head - 0.1],
        [D.r - 0.16, O.head + 0.1],
        [D.r - 0.05, O.head + 0.1],
        [D.r - 0.05, O.head + 0.16],
        [D.r - 0.12, O.head + 0.16],
        [D.r - 0.12, D.head - 0.18],
        [D.r, D.head - 0.18],
        [D.r, D.head - 0.06],
        [D.r + 0.06, D.head - 0.06],
        [D.r + 0.06, D.head],
        [D.r - 0.25, D.head + 0.05],
      ],
      96,
      plaster,
    ),
    sheet(
      72,
      10,
      (u, v) => {
        const a = u * 2 * Math.PI,
          t = (v * Math.PI) / 2,
          r = (D.r - 0.25) * Math.cos(t)
        return [Math.sin(a) * r, D.head + 0.05 + 0.75 * Math.sin(t), Math.cos(a) * r]
      },
      (x, y, z) => mix(0xd6d1c5, 0xc2bdb0, noise(x * 1.7 + y, z * 1.7)),
    ),
  )
  // Fifty-two sunk squares, each with a raised disc that fills it (A46213S).
  const n = 52,
    m = (O.head + 0.16 + D.head - 0.18) / 2,
    tall = D.head - O.head - 0.38
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI
    const move = (g: T.BufferGeometry) => g.rotateY(a).translate(0, m, 0)
    const b = a + Math.PI / n
    parts.push(
      painted(
        new T.BoxGeometry(0.16, tall, 0.1)
          .translate(0, 0, D.r - 0.07)
          .rotateY(b)
          .translate(0, m, 0),
        plaster,
      ),
      painted(move(new T.PlaneGeometry(0.5, tall).translate(0, 0, D.r - 0.095)), 0x8e887c),
      painted(
        move(
          new T.CylinderGeometry(0.225, 0.235, 0.07, 18)
            .rotateX(Math.PI / 2)
            .translate(0, 0, D.r - 0.07),
        ),
        plaster,
      ),
    )
  }
  return fuse(...parts)
}

// A wing runs from the pylons to the short end, in metres from the middle.
const W = N.wing
const pitch = 1.55,
  light = 1.3,
  sill = 0.83,
  head = 3.08,
  row = -14.96
// The last two metres before the cut corner step back, with one tall window (A46200).
const bay = { from: 21.82, back: 0.15, foot: 0.14 }
const tall: [number, number, number][] = [[-22.485, 1.15, 0]]
// Openings of the long side by their middles and widths.
const openings: [number, number, number][] = [
  ...[-2, -1, 0, 1, 2].map((k) => [row + k * pitch, light, sill] as [number, number, number]),
]
// A wall with openings, its front on z 0. The cornice runs on past an end that turns a corner.
function screen(a: number, b: number, holes: [number, number, number][], ends: [boolean, boolean]) {
  const shift = 0
  const parts: T.BufferGeometry[] = []
  const t = 0.55
  let x = a
  for (const [m, w, foot] of [...holes].sort((p, q) => p[0] - q[0])) {
    const l = m + shift - w / 2,
      r = m + shift + w / 2
    if (l > x + 1e-3) parts.push(slab((x + l) / 2, 0, -t / 2, l - x, W.head - 0.2, t, plaster))
    if (foot)
      parts.push(
        slab((l + r) / 2, 0, -t / 2, w, foot, t, plaster),
        slab((l + r) / 2, foot, -0.24, w, 0.05, 0.56, rim),
      )
    parts.push(slab((l + r) / 2, head, -t / 2, w, W.head - 0.2 - head, t, plaster))
    // Fluted lintel. The tall windows have a string of scales instead.
    for (let i = 0; foot && i < Math.round(w / 0.09); i++)
      parts.push(slab(l + 0.045 + i * 0.09, head, 0.008, 0.05, 0.16, 0.016, rim))
    x = r
  }
  if (b > x + 1e-3) parts.push(slab((x + b) / 2, 0, -t / 2, b - x, W.head - 0.2, t, plaster))
  const m = (a + b) / 2,
    w = b - a
  parts.push(slab(m, 0, 0.02, w + 0.04, 0.16, 0.06, rim), slab(m, 3.84, 0.012, w, 0.035, 0.03, rim))
  const on = 0.37 * Math.tan(Math.PI / 8)
  const l = a - (ends[0] ? on : 0),
    r = b + (ends[1] ? on : 0)
  parts.push(
    slab((l + r) / 2, cove.head - 0.02, 0.06, r - l, 0.205, 0.62, plaster),
    slab((l + r) / 2, cove.head - 0.035, 0.055, r - l, 0.03, 0.57, rim),
    slab((l + r) / 2, W.head - 0.02, 0.05, r - l, 0.04, 0.66, rim),
  )
  return fuse(...parts)
}
// The carved cove over a wall, one pitch after the other.
function coves(a: number, b: number, ends: [boolean, boolean]) {
  const n = Math.round((b - a) / cove.pitch),
    w = (b - a) / n / cove.pitch
  for (let i = 0; i < n; i++)
    relief('nancy-cove', coveUnit, a + i * w * cove.pitch, 0, 0, w, 1, 1, 0xffffff)
  if (ends[0]) put('cove-corner-l', () => coveCorner(-1), a)
  if (ends[1]) put('cove-corner-r', () => coveCorner(1), b)
}
// A tall window in a deep reveal: hammered glass between pale bars, scales round it, and on the
// avenue the bill of A46200. Local x is the middle of the opening.
function tallWindow(m: number, w: number, bill = false) {
  const h = head - bay.foot
  put(
    'tall-window',
    () => {
      const parts = [
        slab(0, 0, -0.275, w, bay.foot, 0.55, rim),
        slab(0, bay.foot, -0.36, w, h, 0.03, 0x23272a),
        slab(0, bay.foot, -0.31, w, 0.045, 0.06, 0xd8d5cb),
        slab(0, head - 0.045, -0.31, w, 0.045, 0.06, 0xd8d5cb),
      ]
      for (const y of [1.65, 2.39]) parts.push(slab(0, y, -0.31, w, 0.04, 0.05, 0xdedbd1))
      for (const x of [-0.36 * w, 0.265 * w])
        parts.push(slab(x, bay.foot, -0.31, 0.035, h, 0.05, 0xdedbd1))
      return fuse(...parts)
    },
    m,
  )
  put('tall-glass', () => lifted([lift('hammered', 0, bay.foot, w, h, -0.34)]), m)
  if (bill) put('bill', () => lifted([lift('bill', -0.025, 1.7, 0.46, 0.57, -0.33)]), m)
  const n = Math.round((w + 0.23) / scale),
    k = (w + 0.23) / n / scale
  for (let i = 0; i < n; i++)
    relief(
      'nancy-scale',
      scaleUnit,
      m - w / 2 - 0.115 + i * k * scale,
      head + 0.0575,
      0,
      k,
      1,
      1,
      0xffffff,
    )
  const up = Math.round(head / scale)
  for (const s of both)
    for (let i = 0; i < up; i++)
      relief(
        'nancy-scale-up-' + s,
        () =>
          scaleUnit()
            .rotateZ((s * Math.PI) / 2)
            .translate(0, s > 0 ? 0 : scale, 0),
        m + s * (w / 2 + 0.0575),
        (i * head) / up,
        0,
        1,
        head / up / scale,
        1,
        0xffffff,
      )
}
// Glass set deep, with a bright bar each way and wrought stems.
const glazing = (holes: [number, number, number][], shift = 0) =>
  lifted(
    holes
      .filter((q) => q[2])
      .flatMap(([m, w, foot]) =>
        both.map((s) =>
          lift(
            'stems',
            m + shift + (s * w) / 4,
            foot,
            w / 2,
            head - foot,
            -0.2,
            s > 0 ? [0, 1] : [1, 0],
          ),
        ),
      ),
  )
function mullions(holes: [number, number, number][], shift = 0) {
  const parts: T.BufferGeometry[] = []
  for (const [m, w, foot] of holes) {
    parts.push(slab(m + shift, foot, -0.23, w, head - foot, 0.03, 0x23272a))
    if (!foot) continue
    parts.push(slab(m + shift, 2.55, -0.165, w, 0.035, 0.05, 0xd8d5cb))
    for (const x of [-0.27, 0.27])
      parts.push(slab(m + shift + x * w, foot, -0.165, 0.03, head - foot, 0.05, 0xd8d5cb))
  }
  return fuse(...parts)
}
const endHoles: [number, number, number][] = [-5.35, -1.8, 1.8, 5.35].map((x) => [x, 1.25, sill])

function wingRoof() {
  // In a frame with the wing running along -z from the middle.
  const a = W.front - 0.1,
    mid = (pb + W.end) / 2,
    half = (W.end - pb) / 2
  const flat: P[] = [
    [-a, half],
    [a, half],
    [a, -half + W.cut],
    [a - W.cut, -half + 0.1],
    [-a + W.cut, -half + 0.1],
    [-a, -half + W.cut],
  ]
  const shape = new T.Shape(flat.map(([x, z]) => new T.Vector2(x, -z)))
  const parts = [
    painted(
      new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, W.head - 0.06, -mid),
      0xbdb7aa,
    ),
  ]
  const w = W.front - W.inset,
    n = W.end - 0.65
  const attic: P[] = [
    [-w, -pb + 0.5],
    [w, -pb + 0.5],
    [w, -n + 1.3],
    [w - 1.3, -n],
    [-w + 1.3, -n],
    [-w, -n + 1.3],
  ]
  parts.push(...prism(attic, W.head - 0.1, W.attic, plaster, 0xb4aea2))
  // Rim of the attic and the ridged skylight read from the air.
  for (let i = 0; i < attic.length; i++) {
    const [x, z] = attic[i],
      [X, Z] = attic[(i + 1) % attic.length],
      l = Math.hypot(X - x, Z - z)
    parts.push(
      painted(
        new T.BoxGeometry(l + 0.1, 0.1, 0.24)
          .rotateY(-Math.atan2(Z - z, X - x))
          .translate((x + X) / 2, W.attic + 0.03, (z + Z) / 2),
        rim,
      ),
    )
  }
  for (const s of both)
    parts.push(
      sheet(
        1,
        1,
        (u, v) => [
          s * 2.8 * (1 - v),
          W.attic + 0.02 + 0.55 * v,
          -mid + (s > 0 ? 1 - 2 * u : 2 * u - 1) * 3,
        ],
        0x9ba4a6,
      ),
    )
  return fuse(...parts)
}

// Two hedges on strips of rough grass between the east front and the walk, with
// the way to the portal left open. A45595S.
function hedges() {
  for (const [a, b] of [
    [N.z - 20.5, N.z - 1.9],
    [N.z + 1.9, N.z + 19.5],
  ]) {
    lawn(33, (a + b) / 2, 1.55, b - a + 1.1)
    privets(32.6, a, b, 1.5)
  }
}

export function nancy() {
  hedges()
  group(N.x, 0, N.z, 0, () => {
    put('crown', crown)
    put('vault', vault)
    put('ceiling', ceiling)
    put('fountain', fountain, 0, N.floor)
    // Floor of the hall with a dark ring round the fountain.
    box(0, 0, 0, 2 * (N.front - N.back) + 0.6, N.floor, 2 * oa, 0xc8c2b4)
    put(
      'floor-ring',
      () =>
        fuse(
          turned(
            [
              [4.35, 0.006],
              [2.1, 0.006],
            ],
            64,
            0x8d8b86,
          ),
          turned(
            [
              [4.5, 0.004],
              [4.36, 0.004],
            ],
            64,
            0x54524e,
          ),
        ),
      0,
      N.floor,
    )
    for (const bearing of [90, 270]) {
      const s = bearing === 90 ? -1 : 1
      group(s * N.front, 0, 0, bearing, () => {
        put('front', front)
        put('letters', letters, 0, 0, -N.back)
        put('frieze-frame', friezeFrame, 0, 0, -F.back)
        for (const i of both) {
          put('jamb', jamb, i * (oa + 0.02), 0, -N.back + (i < 0 ? -1.4 : 0), i < 0 ? 180 : 0)
          for (const u of C.at) put('column', column, i * u, N.floor, -C.back)
          // Seen on the west only. Hedges hide the foot of the east front.
          if (s < 0)
            planting('flowers', i * 6.86, 0.88, 0.36, 2.7, 0.4, 0.55, [0xc4452f, 0xd8d2c4, 0xb93a2a])
        }
      })
    }
    // Slanting sides of the ring, and the side columns.
    for (const a of [45, 135, 225, 315]) {
      const t = (a * Math.PI) / 180,
        r = apothem
      put('bars', bars, -Math.sin(t) * r, 0, Math.cos(t) * r, a)
    }
    for (const s of both) {
      // Ring over the way into each wing, and the dark room beyond it.
      group(0, 0, s * apothem, s > 0 ? 180 : 0, () => {
        put('bars', bars)
        for (const i of both) put('column', column, (i * side) / 2, N.floor, 0)
      })
      box(0, 0, s * (oa + 1.2), 2 * (N.front - 3.6), F.head, 0.1, 0x3b3834)
      for (const i of both) box(i * (N.front - 3.9), 0, s * (oa + 0.6), 0.1, F.head, 1.3, 0x3b3834)
    }
    // Wings north and south.
    for (const s of both)
      group(0, 0, 0, s > 0 ? 180 : 0, () => {
        put('wing-roof', wingRoof)
        const y = W.end - W.cut
        for (const i of both) {
          // Fronts face outwards. The north wing runs along -z.
          const bearing = i > 0 ? 270 : 90
          // On the west front local x runs south, so the wing lies at -x.
          const turned = i > 0
          const flip = (q: [number, number, number][]) =>
            turned ? q.map(([m, w, f]) => [-m, w, f] as [number, number, number]) : q
          const holes = flip(openings)
          const key = turned ? 'east' : 'west'
          group(i * W.front, 0, 0, bearing, () => {
            const [a, b] = turned ? [pb, bay.from] : [-bay.from, -pb]
            put('wing-' + key, () => screen(a, b, holes, [false, false]))
            coves(a, b, [false, false])
            put('cove-end-' + key, () => coveEnd(0.4, turned ? 1 : -1), turned ? b : a)
            put('glass-' + key, () => glazing(holes))
            put('bars-' + key, () => mullions(holes))
          })
          // The bay that steps back, up to where it meets the cut corner.
          group(i * (W.front - bay.back), 0, 0, bearing, () => {
            const far = y + bay.back
            const [a, b] = turned ? [bay.from, far] : [-far, -bay.from]
            const ends: [boolean, boolean] = [!turned, turned]
            put('bay-' + key, () => screen(a, b, flip(tall), ends))
            coves(a, b, ends)
            for (const [m, w] of flip(tall)) tallWindow(m, w, !turned && s < 0)
          })
          const c = W.cut - bay.back,
            l = (c * Math.SQRT2) / 2
          group(i * (W.front - bay.back - c / 2), 0, -(W.end - c / 2), i > 0 ? 225 : 135, () => {
            put('corner', () => screen(-l, l, [[0, 1.15, 0]], [true, true]))
            coves(-l, l, [true, true])
            tallWindow(0, 1.15)
          })
        }
        const e = W.front - W.cut
        group(0, 0, -W.end, 180, () => {
          put('end', () => screen(-e, e, endHoles, [true, true]))
          coves(-e, e, [true, true])
          put('end-glass', () => glazing(endHoles))
          put('end-bars', () => mullions(endHoles))
        })
        box(0, 0, -(pb + W.end) / 2 + 0.3, 2 * W.front - 2.6, 4.5, W.end - pb - 2.6, 0x2c2a28)
      })
  })
}

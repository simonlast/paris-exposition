// What stands round the Cour des Métiers: the theatre on the east, the library
// on the west, the back wall on the street, the two gate shelters and the
// covered walks that curve in from the galleries. Everything is read from the
// air photographs A-145_0002 and A-144_0047, and the faces toward the street
// from the postcard pc-esplanade-general. The doors on the other sides and the
// bars of their windows are inferred.
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { backedPane, beam, both, box, group, relief, sized } from '../../kit/kit.ts'
import { grow } from '../../plants/bedding.ts'
import { dice, fuse, hewn, hedge, painted, sheet, slab, softSlab, type V3 } from '../../kit/southKit.ts'
import {
  axis,
  curve,
  library,
  pergola,
  portico,
  range,
  theatre,
  walkPosts,
  type Block,
} from './courtSites.ts'
import { archKiosk } from './archKiosk.ts'
import { awning } from './galleryEave.ts'
import { sheeted } from './sheeted.ts'
import { guevrekian } from './guevrekian.ts'
import { post } from './longGallery.ts'
import { mix, noise } from './plumet.ts'
import { pitch } from './towerSites.ts'

const plaster = 0xf2efe9,
  cream = 0xe8e3dc,
  pale = 0xfcfaf6,
  plinth = 0xc4baa8,
  gravel = 0x84888b,
  zinc = 0x999da0,
  tin = 0xaeb1b3,
  glass = 0x35424a,
  brown = 0x6d5b45,
  cement = 0xc6c8ca,
  shutter = 0xe9e4da,
  deep = 0.32

// An opening in a wall, from its middle and its foot. Heads are square, or
// curved down on one side like the end lights of the library.
type Hole = {
  x: number
  y: number
  w: number
  h: number
  bars?: number
  rails?: number
  hood?: boolean
  door?: boolean
  round?: -1 | 1
  // A full round head, or a corner cut off on one side.
  arch?: boolean
  cut?: -1 | 1
  // White bars, as in the great window of the library.
  white?: boolean
  // Closed by a pale shutter.
  shut?: boolean
  // An iron grille that stands out before it.
  cage?: boolean
  // No sill outside.
  flush?: boolean
  // Only cut out, to be filled by something else.
  bare?: boolean
}
// Upright bars between flat rails, 17 cm wider than the window on both sides and 20 cm
// before the wall, with a row of small rings near the foot. pc-esplanade-day.
function cage(o: Hole) {
  const iron = 0x5d5c55,
    half = o.w / 2 + 0.17,
    out = 0.2,
    low = o.y - 0.06,
    top = o.y + o.h - (o.arch ? o.w / 2 : 0)
  const parts: T.BufferGeometry[] = []
  const flat = (y: number, h: number) => {
    parts.push(slab(o.x, y, out, 2 * half, h, 0.012, iron))
    for (const s of both) parts.push(slab(o.x + s * half, y, out / 2, 0.012, h, out, iron))
  }
  for (const y of [low, low + 0.12, low + 0.34, top - 0.03]) flat(y, 0.03)
  const n = Math.round((2 * half) / 0.125)
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * 2 * half,
      head = o.arch ? top + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - x * x)) * 0.98 : top
    parts.push(slab(o.x + x, low, out, 0.016, head - low, 0.016, iron))
    if (i < n)
      parts.push(
        painted(
          new T.TorusGeometry(0.045, 0.007, 4, 10).translate(o.x + x + half / n, low + 0.245, out),
          iron,
        ),
      )
  }
  for (const s of both) parts.push(slab(o.x + s * half, low, out / 2, 0.016, top - low, 0.016, iron))
  // The rounded head is one flat bar bent over the uprights.
  if (o.arch)
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * Math.PI
      parts.push(
        painted(
          new T.BoxGeometry(((o.w / 2) * Math.PI) / 14 + 0.004, 0.02, 0.014)
            .rotateZ(a + Math.PI / 2)
            .translate(o.x + (Math.cos(a) * o.w) / 2, top + (Math.sin(a) * o.w) / 2, out),
          iron,
        ),
      )
    }
  return parts
}
// A wall in local x, face at z = 0 and looking toward +z, with real depth.
function wall(key: string, w: number, y0: number, y1: number, holes: Hole[], piers = 0, tone = plaster) {
  relief(
    'side-' + key,
    () => {
      const s = new T.Shape()
      s.moveTo(-w / 2, y0)
      s.lineTo(w / 2, y0)
      s.lineTo(w / 2, y1)
      s.lineTo(-w / 2, y1)
      s.closePath()
      for (const o of holes) {
        // A threshold of 15 mm. Level with the paving it would flicker.
        const p = new T.Path(),
          [l, r, t] = [o.x - o.w / 2, o.x + o.w / 2, o.y + o.h],
          foot = o.y + (o.door ? 0.015 : 0.001)
        p.moveTo(l, foot)
        if (o.arch) {
          p.lineTo(l, t - o.w / 2)
          p.absarc(o.x, t - o.w / 2, o.w / 2, Math.PI, 0, true)
        } else if (o.round === -1) {
          p.lineTo(l, t - o.w)
          p.quadraticCurveTo(l, t, r, t)
        } else if (o.cut === -1) {
          p.lineTo(l, t - o.w * 0.75)
          p.lineTo(l + o.w * 0.75, t)
        } else p.lineTo(l, t)
        if (o.arch) p.lineTo(r, t - o.w / 2)
        else if (o.cut === 1) {
          p.lineTo(r - o.w * 0.75, t)
          p.lineTo(r, t - o.w * 0.75)
        } else if (o.round === 1) {
          p.quadraticCurveTo(r, t, r, t - o.w)
        } else p.lineTo(r, t)
        p.lineTo(r, foot)
        p.closePath()
        s.holes.push(p)
      }
      const parts = [
        painted(
          new T.ExtrudeGeometry(s, { depth: deep, curveSegments: 8, bevelEnabled: false }).translate(
            0,
            0,
            -deep,
          ),
          tone,
        ),
      ]
      for (const o of holes) {
        if (o.bare) continue
        const frame = o.white ? pale : brown
        if (o.shut) {
          // Two painted shutters in a frame, a hand's breadth back, with their gap and hinges.
          const leaf = o.w / 2 - 0.045
          parts.push(slab(o.x, o.y, -0.17, o.w, o.h, 0.04, 0x4c453c))
          for (const [y, h] of [
            [o.y, 0.04],
            [o.y + o.h - 0.04, 0.04],
          ])
            parts.push(slab(o.x, y, -0.12, o.w, h, 0.08, pale))
          for (const i of both) {
            const x = o.x + i * (leaf / 2 + 0.006)
            parts.push(slab(o.x + i * (o.w / 2 - 0.017), o.y, -0.12, 0.034, o.h, 0.08, pale))
            // Three upright boards to a leaf, held by two battens.
            for (const k of [-1, 0, 1])
              parts.push(
                slab(
                  x + (k * leaf) / 3,
                  o.y + 0.046,
                  -0.13,
                  leaf / 3 - 0.005,
                  o.h - 0.092,
                  0.03,
                  shutter,
                ),
              )
            for (const q of [0.16, 0.76])
              parts.push(softSlab(x, o.y + q * o.h, -0.105, leaf - 0.02, 0.06, 0.022, shutter))
          }
          continue
        }
        if (!o.door && !o.white && !o.flush)
          parts.push(softSlab(o.x, o.y - 0.1, 0.03, o.w + 0.24, 0.1, 0.22, pale))
        for (const i of both)
          parts.push(
            softSlab(
              o.x + i * (o.w / 2 - 0.035),
              o.y,
              -0.16,
              0.07,
              o.h - (o.round ? o.w : o.arch ? o.w / 2 : o.cut === i ? 0.75 * o.w : 0),
              0.08,
              frame,
            ),
          )
        if (!o.round && !o.arch && !o.cut)
          parts.push(slab(o.x, o.y + o.h - 0.07, -0.16, o.w, 0.07, 0.08, frame))
        const n = o.bars ?? 1
        for (let i = 1; i < n; i++)
          parts.push(softSlab(o.x + (i / n - 0.5) * o.w, o.y, -0.17, 0.045, o.h, 0.06, frame))
        const m = o.rails ?? 1
        for (let i = 1; i < m; i++)
          parts.push(softSlab(o.x, o.y + (i / m) * o.h, -0.17, o.w, 0.045, 0.06, frame))
        if (o.cage) parts.push(...cage(o))
        if (o.door) parts.push(slab(o.x, o.y, -0.19, o.w, 0.95, 0.07, 0x5a4632))
        if (o.hood)
          parts.push(
            softSlab(o.x, o.y + o.h + 0.1, 0.32, o.w + 0.5, 0.12, 0.66, pale),
            softSlab(o.x, o.y + o.h + 0.02, 0.24, o.w + 0.3, 0.08, 0.46, cream),
          )
      }
      // Flat strips divide a long blank face, under the cornice.
      for (let i = 0; i <= piers; i++)
        if (piers)
          parts.push(softSlab((i / piers - 0.5) * (w - 0.7), y0, 0.05, 0.7, y1 - y0 - 0.3, 0.12, cream))
      return fuse(...parts)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  for (const o of holes)
    if (!o.shut && !o.bare) backedPane(o.x, o.y, -0.25, o.w - 0.02, o.h - 0.02, 0.06, glass)
}
// `foot` is the height of a smooth pale foot that stands out by a finger's breadth.
type Face = { holes?: Hole[]; piers?: number; foot?: number }
// A flat-roofed volume behind its parapet. Walls that run into a neighbour are
// left as the plain core.
function volume(
  key: string,
  b: Block,
  base: number,
  faces: Partial<Record<'n' | 's' | 'e' | 'w', Face>>,
  roof: number | null = gravel,
) {
  const x = (b.x0 + b.x1) / 2,
    z = (b.z0 + b.z1) / 2,
    w = b.x1 - b.x0,
    d = b.z1 - b.z0,
    at = (f: keyof typeof faces) => (faces[f] ? deep - 0.01 : 0)
  const [l, r, n, s] = [b.x0 + at('w'), b.x1 - at('e'), b.z0 + at('n'), b.z1 - at('s')]
  box((l + r) / 2, base, (n + s) / 2, r - l, b.top - 0.1 - base, s - n, plaster)
  for (const [f, run, u, v, turn] of [
    ['s', w, x, b.z1, 0],
    ['w', d, b.x0, z, 90],
    ['n', w, x, b.z0, 180],
    ['e', d, b.x1, z, 270],
  ] as const) {
    const face = faces[f]
    if (!face) continue
    group(u, 0, v, turn, () => {
      // The side walls end just short of the front ones, whose faces they would share.
      wall(key + '-' + f, turn % 180 ? run - 0.03 : run, base, b.top - 0.1, face.holes ?? [], face.piers)
      if (base) return
      // The foot stops at each doorway.
      let from = -run / 2 - 0.05
      for (const o of [
        ...(face.holes ?? []).filter((o) => o.door).sort((a, b) => a.x - b.x),
        undefined,
      ]) {
        const to = o ? o.x - o.w / 2 : run / 2 + 0.05
        if (face.foot) box((from + to) / 2, 0, -0.03, to - from, face.foot, 0.1, pale)
        else box((from + to) / 2, 0, 0.06, to - from, 0.42, 0.14, plinth)
        if (o) from = o.x + o.w / 2
      }
    })
  }
  // Cornice, coping, and the roof sunk a little inside it.
  for (const [y, k, h, tone] of roof === null
    ? [[b.top - 0.12, 0.1, 0.12, cream]]
    : [
        [b.top - 0.52, 0.1, 0.1, cream],
        [b.top - 0.12, 0.16, 0.14, pale],
      ])
    for (const i of both) {
      box(x, y, z + i * (d / 2 - 0.1), w + 2 * k, h, 0.4 + 2 * k - 0.2, tone)
      box(x + i * (w / 2 - 0.1), y, z, 0.4 + 2 * k - 0.2, h, d - 0.2, tone)
    }
  if (roof === null) return
  const [hw, hd, y] = [w / 2 - 0.24, d / 2 - 0.24, b.top - 0.06]
  relief(
    'side-roof-' + key,
    () =>
      sheeted(
        [-hw, 0, hd],
        [hw, 0, hd],
        [hw, 0, -hd],
        [-hw, 0, -hd],
        Math.max(1, Math.round(hw * 2)),
        Math.max(1, Math.round(hd / 2.4)),
        roof,
        w * 7 + d,
      ),
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
  )
}
const row = (n: number, pitch: number, o: Omit<Hole, 'x'>): Hole[] =>
  Array.from({ length: n }, (_, i) => ({ ...o, x: (i - (n - 1) / 2) * pitch }))
const skylight = (x: number, y: number, z: number, w: number, d: number) => {
  box(x, y, z, w + 0.3, 0.18, d + 0.3, cream)
  backedPane(x, y + 0.1, z, w, 0.14, d, 0x4b565a)
  for (let i = 1; i < 4; i++) box(x + (i / 4 - 0.5) * w, y + 0.2, z, 0.05, 0.06, d, brown)
}

function playhouse() {
  const { lobby, annex, crown, body, stage, rear, hall } = theatre
  // The low lobby gives the way in from the garden.
  volume('lobby', lobby, 0, {
    n: { holes: row(3, 1.9, { y: 0, w: 1.3, h: 3, bars: 2, rails: 4, door: true }) },
    w: { holes: row(4, 3.4, { y: 1.2, w: 1.5, h: 2, bars: 3, rails: 3 }) },
  })
  volume('annex', annex, 0, {
    n: { holes: row(3, 3, { y: 0, w: 2.2, h: 4.4, bars: 4, rails: 5, door: true }) },
    e: { holes: row(3, 3.4, { y: 0, w: 2.4, h: 4.4, bars: 4, rails: 5, door: true }) },
    w: { holes: [] },
  })
  volume('crown', crown, annex.top - 0.1, { n: {}, e: {}, w: {} })
  volume('body', body, 0, {
    n: {},
    e: {
      piers: 7,
      holes: [-3, 0, 3].map((i) => ({
        x: (i / 7) * 33.1,
        y: 0,
        w: 1.9,
        h: 2.8,
        bars: 2,
        rails: 4,
        door: true,
        hood: true,
      })),
    },
    w: { piers: 7 },
    s: {},
  })
  volume('stage', stage, body.top - 0.1, { s: {}, e: {}, w: {} })
  volume('rear', rear, 0, {
    s: {
      foot: 0.3,
      // Two rows of eleven small openings, some of them closed on the day, a
      // window at each end and the low hatch for scenery.
      holes: [
        ...[6.02, 3.35].flatMap((y, k) =>
          row(11, 1.99, { y, w: 0.76, h: 0.76, flush: true }).map((o, i) => ({
            ...o,
            x: o.x + 0.45,
            shut: k ? i !== 9 : [0, 6, 8, 9, 10].includes(i),
          })),
        ),
        ...[-9.05, 9.9].map((x) => ({ x, y: 0.8, w: 1.25, h: 0.76, bars: 2, flush: true })),
        { x: 0.4, y: 0.02, w: 4.75, h: 1.35, bars: 4, flush: true },
      ],
    },
    e: { piers: 2, foot: 0.3 },
    w: { foot: 0.3 },
  })
  // A string course under the lower row, and the pale leaves of the door at the west end.
  box((rear.x0 + rear.x1) / 2, 1.74, rear.z1, rear.x1 - rear.x0 + 0.1, 0.1, 0.12, cream)
  for (const s of both) {
    const x = (rear.x0 + rear.x1) / 2 - 9.05 + s * 0.315
    box(x, 0.02, rear.z1, 0.61, 0.78, 0.05, pale)
    box(x, 0.14, rear.z1 + 0.012, 0.43, 0.52, 0.05, cream)
  }
  // The hall rises through the roof with cut corners.
  const top = stage.top
  relief(
    'side-hall',
    () => {
      const ring = (k: number) => {
        const cx = 39.3,
          cz = 548.6
        return new T.Shape(
          hall.map(([x, z]) => new T.Vector2(x + Math.sign(x - cx) * k, -z - Math.sign(z - cz) * k)),
        )
      }
      const layer = (k: number, y: number, h: number, tone: number) =>
        painted(
          hewn(ring(k), h, Math.min(0.015, h / 5))
            .rotateX(-Math.PI / 2)
            .translate(0, y, 0),
          tone,
        )
      return fuse(
        layer(0, body.top - 0.1, top - body.top, plaster),
        layer(0.1, top - 0.52, 0.1, cream),
        layer(0.16, top - 0.12, 0.13, pale),
        layer(-0.4, top - 0.1, 0.14, gravel),
      )
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // Hooded lights under its cornice, three of them seen between the turrets in A45486.
  const lights = (a: [number, number], b: [number, number]) => {
    const run = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.floor((run - 0.8) / 1.35)
    group(
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      180 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 1.35
          backedPane(x, top - 2, 0, 0.9, 0.72, 0.08, glass)
          box(x, top - 2.08, 0.06, 1.06, 0.08, 0.16, pale)
          box(x, top - 1.28, 0.24, 1.1, 0.09, 0.6, pale)
          for (const k of both) box(x + k * 0.49, top - 2, 0.05, 0.08, 0.72, 0.14, cream)
        }
      },
    )
  }
  for (let i = 1; i < 4; i++) lights(hall[i], hall[i + 1])
  lights(hall[0], hall[1])
  lights(hall[4], hall[5])
}

// The pierced rose on the avenue wall: a hub, sixteen petals and a rim.
const rose = () => {
  const parts: T.BufferGeometry[] = []
  const petal = new T.Shape()
  petal.moveTo(0.55, -0.07)
  petal.lineTo(1.22, -0.17)
  petal.quadraticCurveTo(1.42, 0, 1.22, 0.17)
  petal.lineTo(0.55, 0.07)
  petal.closePath()
  const disc = new T.Shape().absarc(0, 0, 1.6, 0, 2 * Math.PI, false)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a)
    disc.holes.push(
      new T.Path(petal.getPoints(5).map((p) => new T.Vector2(p.x * c - p.y * s, p.x * s + p.y * c))),
    )
  }
  disc.holes.push(new T.Path().absarc(0, 0, 0.3, 0, 2 * Math.PI, true))
  parts.push(painted(hewn(disc, 0.2, 0.01, 40), cream))
  parts.push(painted(new T.CircleGeometry(1.5, 40).translate(0, 0, 0.03), 0x2f3436))
  for (const [r, t] of [
    [1.6, 0.07],
    [0.4, 0.05],
  ])
    parts.push(painted(new T.TorusGeometry(r, t, 6, 40).translate(0, 0, 0.19), pale))
  return fuse(...parts)
}
// The pierced panels over the library's door: middle, width and number of holes.
const bands: [number, number, number][] = [
  [-2.33, 1.62, 3],
  [0, 2.6, 5],
  [2.33, 1.62, 3],
]
function books() {
  const { lobby, step, aisle, nave, end } = library
  volume('hall', lobby, 0, {
    n: { holes: row(3, 2.3, { y: 0, w: 1.6, h: 3.1, bars: 2, rails: 4, door: true }) },
    w: { holes: row(4, 3.3, { y: 0.6, w: 2, h: 3.6, bars: 4, rails: 5 }) },
  })
  volume('step', step, lobby.top - 0.1, { w: {}, n: {}, s: {} })
  skylight(-30.9, step.top, 526.9, 4, 4)
  volume('aisle', aisle, 0, {
    n: { holes: [{ x: 5, y: 0, w: 2.2, h: 3, bars: 4, rails: 4, door: true, hood: true }] },
    w: {
      // Local x runs south. Two small windows show in A-144_0047.
      holes: [537.4, 552].map((z) => ({
        x: z - (aisle.z0 + aisle.z1) / 2,
        y: 1.25,
        w: 1.5,
        h: 1.4,
        bars: 2,
        rails: 3,
      })),
    },
  })
  const mid = (nave.z0 + nave.z1) / 2
  const lights = [546, 557.4].flatMap((z) =>
    [-2, -1, 0, 1, 2].map((i): Hole => ({
      x: z - mid + i * 1.5,
      y: 5.5,
      w: 1.28,
      h: 1.9,
      bars: 2,
      rails: 4,
      round: i === -2 ? -1 : i === 2 ? 1 : undefined,
    })),
  )
  volume('nave', nave, aisle.top - 0.1, { w: { holes: lights }, e: { holes: lights }, n: {} }, null)
  volume('end', end, 0, {
    w: { foot: 0.78 },
    e: { foot: 0.78 },
    s: {
      // One great window in six lights with its upper corners cut off, a pierced
      // band across it, and an arched window on each side. Iron cages stand before
      // the lower ones.
      foot: 0.78,
      holes: [
        ...both.flatMap((s): Hole[] => [
          {
            x: s * 5.92 - 0.35,
            y: 0.9,
            w: 1.86,
            h: 2.6,
            bars: 4,
            rails: 5,
            white: true,
            arch: true,
            cage: true,
          },
          { x: s * 2.33 - 0.35, y: 1.9, w: 1.62, h: 2.62, bars: 3, rails: 4, white: true, cage: true },
          {
            x: s * 2.33 - 0.35,
            y: 5.3,
            w: 1.62,
            h: 1.7,
            bars: 3,
            rails: 3,
            white: true,
            cut: s as -1 | 1,
          },
        ]),
        { x: -0.35, y: 0.78, w: 2.6, h: 3.74, bars: 5, rails: 6, white: true, cage: true },
        { x: -0.35, y: 5.3, w: 2.6, h: 1.7, bars: 5, rails: 3, white: true },
        ...bands.map(([x, w]): Hole => ({ x: x - 0.35, y: 4.56, w, h: 0.7, bare: true })),
      ],
    },
  })
  // The band between its two rows: white slabs pierced by a round hole over two slots,
  // and between them a flat hole over a pair of longer ones.
  for (const [x, w, n] of bands)
    relief(
      'side-band-' + n,
      () => {
        const s = new T.Shape([
          new T.Vector2(-w / 2, 0),
          new T.Vector2(w / 2, 0),
          new T.Vector2(w / 2, 0.7),
          new T.Vector2(-w / 2, 0.7),
        ])
        const oval = (u: number, y: number, a: number, b: number) =>
          s.holes.push(new T.Path().absellipse(u, y, a, b, 0, 2 * Math.PI, true, 0))
        const pitch = w / n
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) * pitch - w / 2
          oval(u, 0.44, 0.055, 0.055)
          for (const q of both) oval(u + q * 0.04, 0.25, 0.022, 0.085)
        }
        for (let k = 0; k <= n; k++) {
          const u = k * pitch - w / 2,
            end = k === 0 ? 1 : k === n ? -1 : 0
          oval(u + end * 0.085, 0.59, end ? 0.05 : 0.1, 0.035)
          for (const q of end ? [end] : both) oval(u + q * 0.06, 0.34, 0.016, 0.15)
        }
        return fuse(
          painted(hewn(s, 0.12, 0.006, 8).translate(0, 0, -0.13), pale),
          slab(0, 0, -0.2, w, 0.7, 0.02, 0x3a4044),
        )
      },
      (end.x0 + end.x1) / 2 - 0.35 + x,
      4.56,
      end.z1 + 0.05,
      1,
      1,
      1,
      0xffffff,
    )
  // The rain pipe on the corner beside the cement wall.
  box(end.x1 - 0.12, 0, end.z1 + 0.07, 0.1, end.top - 0.5, 0.1, 0x6f6c64)
  group(end.x0, 4.9, 570.2, 90, () => relief('side-rose', rose, 0, 0, 0, 1, 1, 1, 0xffffff))
  // One hipped roof of metal sheets over the end and the nave, with three low vents on
  // its ridge. pc-esplanade-day.
  relief(
    'side-hip',
    () => {
      const [x0, x1, z0, z1] = [end.x0 - 0.1, end.x1 + 0.1, end.z0, end.z1 + 0.1]
      const y = end.top + 0.03,
        t = nave.top + 0.03,
        ridge = t + 0.75,
        [l, r, m] = [nave.x0 - 0.14, nave.x1 + 0.14, (nave.x0 + nave.x1) / 2],
        n = nave.z0 - 0.14,
        s = z1 - 12.6
      const parts = [
        sheeted([x0, y, z1], [x1, y, z1], [r, t, z0], [l, t, z0], 12, 7, tin, 3),
        sheeted([x0, y, z0], [x0, y, z1], [l, t, z0], [l, t, z0 - 0.02], 6, 3, tin, 5),
        sheeted([x1, y, z1], [x1, y, z0], [r, t, z0 - 0.02], [r, t, z0], 6, 3, tin, 7),
        sheeted(
          [l, t, z0],
          [r, t, z0],
          [m + 0.05, ridge, s - 4],
          [m - 0.05, ridge, s - 4],
          7,
          3,
          tin,
          9,
        ),
        sheeted([r, t, z0], [r, t, n], [m, ridge, n + 5], [m, ridge, s - 4], 10, 4, tin, 11),
        sheeted([l, t, n], [l, t, z0], [m, ridge, s - 4], [m, ridge, n + 5], 10, 4, tin, 13),
        sheeted([r, t, n], [l, t, n], [m - 0.05, ridge, n + 5], [m + 0.05, ridge, n + 5], 7, 3, tin, 15),
      ]
      for (const [z, foot] of [
        [565, t - 0.35],
        [558.5, ridge - 0.45],
        [549, ridge - 0.1],
      ]) {
        parts.push(slab(m, foot - 0.4, z, 4.7, 0.78, 1.8, 0x3f4345))
        // A lid in two shallow slopes over an open side.
        for (const q of both)
          parts.push(
            sheeted(
              [m - 2.6, foot + 0.38, z + q * 1.15],
              [m + 2.6, foot + 0.38, z + q * 1.15],
              [m + 2.6, foot + 0.6, z],
              [m - 2.6, foot + 0.6, z],
              9,
              1,
              zinc,
              z + q,
            ),
          )
      }
      return fuse(...parts)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // An open pergola fills the corner between the lobby and the north door.
  for (const [x, z] of pergola) {
    box(x, 0, z, 0.55, 4.6, 0.55, plaster)
    box(x, 0, z, 0.72, 0.4, 0.72, plinth)
    box(x, 4.5, z, 0.76, 0.14, 0.76, pale)
  }
  for (let i = 1; i < pergola.length; i++) {
    const [a, b] = [pergola[i - 1], pergola[i]]
    beam(a[0], 4.8, a[1], b[0], 4.8, b[1], 0.26, 0.34, cream)
  }
  // Laths run on both diagonals, cut to the edge of the posts and the walls.
  const edge: [number, number][] = [...pergola, [aisle.x0 + 3, aisle.z0], [lobby.x0, aisle.z0]]
  const cross = (c: number, dir: 1 | -1) => {
    const hits: [number, number][] = []
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length],
        u = a[0] - dir * a[1] - c,
        v = b[0] - dir * b[1] - c
      if (u * v < 0)
        hits.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)])
    })
    return hits
  }
  for (const dir of both)
    for (let k = -30; k <= 30; k++) {
      const [a, b] = cross(k * 1.35 - 40 - dir * 526, dir as 1 | -1)
      if (a && b) beam(a[0], 5.05 + 0.1 * dir, a[1], b[0], 5.05 + 0.1 * dir, b[1], 0.09, 0.13, 0xd3cec5)
    }
}

// The long side galleries, their glazed roofs, and the range along the street.
// The postcard shows their roofs rising toward the court, and a plain cement
// wall to the street, lower than the houses at its ends, with three windows.
function ranges() {
  const { inner, outer, from, south, top, eave, court } = range,
    w = outer - inner,
    d = south - from
  for (const s of both)
    box((s * (inner + outer)) / 2, 0, from + d / 2 - 0.2, w - 0.02, eave - 0.1, d - 0.4, plaster)
  box(0, 0, (court + south - 0.4) / 2, 2 * inner + 0.1, eave - 0.1, south - 0.4 - court, plaster)
  // One roof on three sides, hipped at the street corners. Side 1 is the south.
  type Spot = [number, number, number]
  const over = (side: -1 | 0 | 1, along: number, up: number, lift = 0): Spot => {
    const y = eave - 0.12 + (top - eave) * up + lift
    if (side) {
      const x = outer - 0.1 + (inner - outer + 0.1) * up
      return [side * x, y, along]
    }
    return [along, y, south - 0.1 + (court - south + 0.1) * up]
  }
  relief(
    'side-ranges',
    () => {
      const face = (a: Spot, b: Spot, c: Spot, e: Spot, tone: number) =>
        tone === gravel
          ? sheeted(
              a,
              b,
              c,
              e,
              Math.round(new T.Vector3(...a).distanceTo(new T.Vector3(...b)) / 1.3),
              4,
              zinc,
              a[0] + b[0],
            )
          : sheet(1, 1, (u, v) => (v ? (u ? c : e) : u ? b : a), tone)
      const parts = [
        face(
          over(0, -outer + 0.1, 0),
          over(0, outer - 0.1, 0),
          over(0, inner, 1),
          over(0, -inner, 1),
          gravel,
        ),
      ]
      for (const s of both as (-1 | 1)[]) {
        const [a, b, c, e] = [
          over(s, from, 0),
          over(s, south - 0.1, 0),
          over(s, court, 1),
          over(s, from, 1),
        ]
        parts.push(s > 0 ? face(b, a, e, c, gravel) : face(a, b, c, e, gravel))
        // The gable behind the turrets.
        const foot: Spot = [s * inner, eave - 0.2, from]
        parts.push(s > 0 ? face(foot, foot, e, a, plaster) : face(a, e, foot, foot, plaster))
      }
      return fuse(...parts)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // Glazed panels lie on the slope in raised frames.
  const light = (side: -1 | 0 | 1, mid: number, half: number) => {
    const rib = (a: Spot, b: Spot, w: number, h: number, tone: number) =>
      beam(a[0], a[1], a[2], b[0], b[1], b[2], w, h, tone)
    const n = Math.round(half / 0.29)
    relief(
      `side-light${side}${mid.toFixed(1)}`,
      () => {
        const [a, b, c, e] = [
          over(side, mid - half, 0.16, 0.17),
          over(side, mid + half, 0.16, 0.17),
          over(side, mid + half, 0.86, 0.17),
          over(side, mid - half, 0.86, 0.17),
        ]
        return sheet(
          1,
          1,
          (u, v) => (side > 0 ? (v ? (u ? e : c) : u ? a : b) : v ? (u ? c : e) : u ? b : a),
          0xa7afb1,
        )
      },
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    for (const k of [0.16, 0.86])
      rib(over(side, mid - half, k, 0.1), over(side, mid + half, k, 0.1), 0.09, 0.2, tin)
    for (let i = 0; i <= n; i++) {
      const at = mid + (i / n - 0.5) * 2 * half,
        edge = i === 0 || i === n
      rib(
        over(side, at, 0.16, edge ? 0.1 : 0.19),
        over(side, at, 0.86, edge ? 0.1 : 0.19),
        edge ? 0.09 : 0.03,
        edge ? 0.2 : 0.05,
        edge ? tin : 0x878d8f,
      )
    }
  }
  for (const s of both as (-1 | 1)[]) for (let k = 0; k < 5; k++) light(s, 516 + k * 10, 3.4)
  for (const x of [-7.8, 0, 7.8]) light(0, x, 3.5)
  // Copings: on the walls outside, and along the court.
  for (const s of both) {
    box(s * (outer - 0.2), eave - 0.1, from + d / 2 - 0.1, 0.5, 0.3, d - 0.2, pale)
    box(s * inner, top - 0.12, (from + court) / 2, 0.4, 0.3, court - from, pale)
  }
  box(0, top - 0.12, court, 2 * inner + 0.4, 0.3, 0.4, pale)
  group(0, 0, south, 0, () => {
    const run = 2 * outer
    wall('back', run, 0, eave - 0.1, row(3, 3.94, { y: 1.3, w: 2.08, h: 2.08 }), 0, cement)
    // Each window has a smooth surround and a broad sill.
    for (const x of [-3.94, 0, 3.94]) {
      box(x, 1.14, 0.08, 2.9, 0.14, 0.3, cream)
      for (const s of both) box(x + s * 1.21, 1.28, 0, 0.34, 2.1, 0.05, 0xdad7ce)
      box(x, 3.38, 0, 2.76, 0.34, 0.05, 0xdad7ce)
    }
    // The cement is stained: cloudy, with faint runs from the coping and a dark foot.
    relief(
      'side-stains',
      () => {
        const tone = (x: number, y: number) => {
          const cloud = noise(x * 0.35 + 3, y * 0.5),
            run = noise(x * 2.6, y * 0.35 + 9),
            fine = noise(x * 5.3 + 1, y * 4.1)
          const foot = Math.max(0, 1 - y / (0.55 + 0.5 * noise(x * 0.8, 4)))
          return mix(
            mix(
              cement,
              0x9fa1a1,
              0.6 * cloud * cloud + 0.35 * run * run * (0.3 + y / eave) + 0.12 * fine,
            ),
            0x858583,
            0.6 * foot,
          )
        }
        const patch = (x0: number, x1: number, y0: number, y1: number) =>
          sheet(
            Math.ceil((x1 - x0) / 0.16),
            Math.ceil((y1 - y0) / 0.2),
            (u, v) => [x0 + u * (x1 - x0), y0 + v * (y1 - y0), 0.004],
            tone,
          )
        const h = eave - 0.1,
          [low, high] = [1.2, 3.5],
          w = 1.2
        return fuse(
          patch(-run / 2, run / 2, 0, low),
          patch(-run / 2, run / 2, high, h),
          patch(-run / 2, -3.94 - w, low, high),
          patch(-3.94 + w, -w, low, high),
          patch(w, 3.94 - w, low, high),
          patch(3.94 + w, run / 2, low, high),
        )
      },
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    // A row of small blocks under the coping, along the whole street.
    relief(
      'side-blocks',
      () => {
        const n = Math.round(run / 0.34)
        return fuse(
          softSlab(0, 0.12, 0.05, run, 0.05, 0.1, pale),
          ...Array.from({ length: n }, (_, i) =>
            softSlab((i + 0.5 - n / 2) * 0.34, 0, 0.055, 0.17, 0.12, 0.11, pale),
          ),
        )
      },
      0,
      eave - 0.28,
      0.001,
      1,
      1,
      1,
      0xffffff,
    )
    box(0, eave - 0.1, -0.05, run, 0.3, 0.62, pale)
  })
}

const outline = (ring: [number, number][]) => new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
// A pool between low stone kerbs.
function pool(key: string, ring: [number, number][]) {
  relief(
    'side-pool-' + key,
    () => {
      const g = painted(new T.ShapeGeometry(outline(ring)).rotateX(-Math.PI / 2), 0xffffff)
      g.name = 'glazed-water of the side courts'
      return g
    },
    0,
    0.2,
    0,
    1,
    1,
    1,
    0x1a211b,
  )
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    beam(a[0], 0.17, a[1], b[0], 0.17, b[1], 0.46, 0.34, 0xcfccc6)
  })
}
// La Douce France. The pillars carried carved figures, which no plate we hold
// shows closely enough to copy, so they stay plain.
function douceFrance() {
  const { from, to, pool: water } = portico,
    run = Math.hypot(to[0] - from[0], to[1] - from[1]),
    turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  group((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2, turn, () => {
    for (let i = 0; i < 4; i++) {
      const x = (i / 3 - 0.5) * run
      box(x, 0, 0, 1.5, 0.4, 1.1, plinth)
      box(x, 0.4, 0, 1.2, 3.3, 0.8, plaster)
      box(x, 3.7, 0, 1.4, 0.16, 1, pale)
    }
    for (const z of both) box(0, 3.86, z * 0.3, run + 1.5, 0.42, 0.26, plaster)
    for (let k = 0; k <= 16; k++) box((k / 16 - 0.5) * (run + 1.2), 4.28, 0, 0.14, 0.16, 1.3, pale)
  })
  pool('east', water)
  water.forEach((a, i) => {
    const b = water[(i + 1) % water.length]
    if (i === water.length - 1) return
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2,
      out = Math.hypot(x - 52.6, z - 511.6)
    group(
      x + ((x - 52.6) / out) * 0.7,
      0,
      z + ((z - 511.6) / out) * 0.7,
      (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => hedge(0, 0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.75, 0.7),
    )
  })
}

// The same skin with every edge that is longer than `most` along x halved until it is not.
// A board drawn with corners at its ends alone would cut across the bend as a straight
// chord, half a metre inside the tiles. Both faces beside an edge halve it at the same point.
function divided(g: T.BufferGeometry, most: number) {
  const flat = g.index ? g.toNonIndexed() : g,
    names = Object.keys(flat.attributes),
    from = names.map((n) => flat.attributes[n]),
    out = names.map((): number[] => [])
  type Corner = number[][]
  const corner = (i: number): Corner =>
    from.map((a) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)))
  const place = names.indexOf('position')
  const cut = (t: [Corner, Corner, Corner]) => {
    const wide = [0, 1, 2].map((k) => Math.abs(t[k][place][0] - t[(k + 1) % 3][place][0])),
      k = wide.indexOf(Math.max(...wide))
    if (wide[k] <= most) {
      for (const c of t) c.forEach((v, n) => out[n].push(...v))
      return
    }
    const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]],
      m = a.map((v, n) => v.map((q, j) => (q + b[n][j]) / 2))
    cut([a, m, c])
    cut([m, b, c])
  }
  for (let i = 0; i < flat.attributes.position.count; i += 3)
    cut([corner(i), corner(i + 1), corner(i + 2)])
  const fine = new T.BufferGeometry()
  names.forEach((n, i) => {
    // Colours are bytes: read as fractions above, they go back the way they came.
    const { itemSize, normalized } = from[i],
      a = new T.BufferAttribute(
        new (from[i].array.constructor as Float32ArrayConstructor)(out[i].length),
        itemSize,
        normalized,
      )
    out[i].forEach((v, k) => a.setComponent(Math.floor(k / itemSize), k % itemSize, v))
    fine.setAttribute(n, a)
  })
  // Only a shape with an index is drawn with its own paint (`tiered` in kit.ts).
  const whole = mergeVertices(fine)
  whole.name = g.name
  return whole
}
// The gallery's own eave, bent round the corner. The inner run looks toward
// the middle of the curve and the outer one away from it.
function bent(r: number, way: 1 | -1, stretch: number, brown: boolean) {
  const g = divided(awning(1, brown), pitch / 16 + 0.001),
    p = g.attributes.position,
    q = g.attributes.normal,
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) * stretch) / r,
      c = Math.cos(a),
      s = Math.sin(a),
      R = r + way * p.getZ(i)
    p.setXYZ(i, R * s, p.getY(i), way * R * c)
    v.set(q.getX(i), q.getY(i), q.getZ(i))
    q.setXYZ(i, v.x * c + way * v.z * s, v.y, v.z * c - way * v.x * s)
  }
  p.needsUpdate = q.needsUpdate = true
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
// Along the galleries the posts stand on paving. Here they come down in gravel
// beside the road, so each has a low stone under it. No photograph shows one.
const footing = () =>
  fuse(
    softSlab(0, -0.05, 0, 0.72, 0.13, 0.72, (x, _y, z) =>
      Math.max(Math.abs(x), Math.abs(z)) > 0.35 ? 0xa89f8f : plinth,
    ),
    softSlab(0, 0.08, 0, 0.64, 0.035, 0.64, 0xcfc7b8),
  )
function walk(side: number) {
  const { x, z, inner, outer, run, end, rise } = curve,
    kind = side > 0 ? 'east' : 'west',
    spans = 3,
    step = 90 / spans,
    wide = outer - inner
  // Turns and places a piece that is drawn along x, looking away from the centre.
  const at = (px: number, pz: number, angle: number, way: number, fn: () => void) =>
    group(side * px, 0, pz, side * (angle - 90) + (way > 0 ? 0 : 180), fn)
  sized(
    1,
    () => {
      for (const [r, way] of [
        [inner, -1],
        [outer, 1],
      ] as const) {
        const stretch = (r * step * Math.PI) / 180 / pitch
        walkPosts(r).forEach((p, i, all) =>
          at(p.x, p.z, p.angle, way, () => {
            // The curved walk is a tenth lower than the French gallery, as its deck is.
            sized(side > 0 ? 0.9025 : 1, () => post(kind, 0, i))
            if (i < all.length - 1) relief('side-footing', footing, 0, 0, 0, 1, 1, 1, 0xffffff)
          }),
        )
        for (let i = 0; i < spans; i++)
          at(x, z, (i + 0.5) * step, 1, () =>
            relief(
              'side-eave' + way + kind,
              () => bent(r, way, stretch, side > 0),
              0,
              0,
              0,
              1,
              1,
              1,
              0xffffff,
              way > 0 ? 0 : 180,
            ),
          )
        // Straight lengths join the canopy of the wine tower and the wall of the court.
        const eave = (long: number) =>
          relief(
            `side-awning-${kind}${long.toFixed(2)}`,
            () => awning(long / pitch, side > 0),
            0,
            0,
            0,
            1,
            1,
            1,
            0xffffff,
          )
        at(x + r, z - 1.9, 0, way, () => eave(3.8))
        at((x + range.outer) / 2, z + r, 90, way, () => eave(x - range.outer))
      }
      const middle = (inner + outer) / 2
      // The ceiling ends in the heads of the two beams (`beam` in galleryEave.ts), so no sky
      // shows between.
      const under = 5.28
      for (const [y, across, tone] of [
        [under, wide + 0.1, 0xf0ece7],
        [5.86, wide - 0.4, 0x8b857a],
      ]) {
        box(side * (x + middle), y, z - 1.9, across, 0.06, 3.8, tone)
        box((side * (x + range.outer)) / 2, y, z + middle, x - range.outer, 0.06, across, tone)
      }
      // Ceiling and deck.
      relief(
        'side-deck' + side,
        () => {
          const arc = (y: number, a: number, b: number, tone: number, up: boolean) =>
            sheet(
              28,
              1,
              (u, v) => {
                const t = ((90 - u * 90) * Math.PI) / 180,
                  r = a + (b - a) * (up ? v : 1 - v)
                return [side * r * Math.sin(t), y, r * Math.cos(t)]
              },
              tone,
              // The other side is its mirror image, so its faces turn round.
              side < 0,
            )
          return fuse(
            arc(under, inner - 0.05, outer + 0.05, 0xf0ece7, false),
            arc(5.92, inner + 0.6, outer - 0.6, 0x8b857a, true),
          )
        },
        side * x,
        0,
        z,
        1,
        1,
        1,
        0xffffff,
      )
    },
    rise,
    1,
  )
  // A pale trough of flowers runs over each row of posts, held clear of the roof by a
  // block at every post, so that the sky shows under it. A45561S has the inner one on both
  // sides of the front. The air photograph has a second dark line along the outer edge.
  const roll = dice(side + 40)
  for (const [r, way] of [
    [inner + 0.35, -1],
    [outer - 0.35, 1],
  ] as const) {
    const foot = 5.28,
      top = 5.78,
      parts = 13
    for (const p of walkPosts(r))
      at(p.x, p.z, p.angle, way, () => box(0, 5, 0, 0.34, foot - 5, 0.3, 0xe2ded8))
    const length = (long: number) => {
      box(0, foot, 0, long - 0.012, top - foot - 0.07, 0.46, 0xd5d0ca)
      box(0, top - 0.07, 0, long - 0.004, 0.07, 0.54, 0xe2ded8)
      const plants = (n: number, size: number) =>
        Array.from({ length: Math.round(n * long) }, () => {
          const s = size * (0.6 + 0.8 * roll())
          return {
            x: (roll() - 0.5) * long,
            y: top - 0.04,
            z: 0.3 * (roll() - 0.5) + 0.06,
            size: s,
            height: s * (0.7 + 0.8 * roll()),
            turn: 6.3 * roll(),
            tilt: new T.Vector3(0.8 * (roll() - 0.5), 1, 0.7 * roll() - 0.1).normalize(),
            colour: [0xf0dcd8, 0xe3b9b6, 0xe2c98a][Math.floor(roll() * 3)],
          }
        })
      grow('foliage', plants(9, 0.34))
      grow('rose', plants(2, 0.28))
    }
    const each = 90 / parts
    for (let i = 0; i < parts; i++) {
      const t = ((i + 0.5) * each * Math.PI) / 180
      at(x + r * Math.cos(t), z + r * Math.sin(t), (i + 0.5) * each, way, () =>
        length((r * each * Math.PI) / 180),
      )
    }
    at(x + r, z - run / 2, 0, way, () => length(run))
    at((x + range.outer) / 2, z + r, 90, way, () => length(x - range.outer))
  }
  // The walk leads to a side doorway of the court. A45561S shows its pale frame and
  // the steps, and only darkness inside, so it stays closed.
  const wall = range.outer,
    [from, to] = [z + inner + 0.8, z + inner + 3.8],
    mid = (from + to) / 2,
    sill = 0.45
  box(side * (wall + 0.005), sill, mid, 0.03, 3.5, to - from, 0x1c1916)
  for (const k of both) box(side * wall, sill, mid + (k * (to - from)) / 2, 0.24, 3.5, 0.16, pale)
  box(side * wall, sill + 3.5, mid, 0.24, 0.2, to - from + 0.16, pale)
  for (let i = 0; i < 3; i++)
    box(
      side * (wall + (1.05 - 0.3 * i) / 2),
      0,
      mid,
      1.05 - 0.3 * i,
      (sill * (i + 1)) / 3,
      to - from,
      plinth,
    )
  // The last posts stand on blocks as high as the steps.
  for (const r of [inner, outer]) box(side * (wall + 0.38), 0, z + r, 0.76, sill, 0.8, plinth)
}
export function courtSides() {
  playhouse()
  books()
  ranges()
  douceFrance()
  group(-axis, 0, 0, 0, guevrekian)
  archKiosk()
  for (const s of both) walk(s)
}

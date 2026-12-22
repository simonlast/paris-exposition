import { ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2 } from 'three'
import { backedPane, beam, both, box, drum, group, oval, relief } from '../kit.ts'
import { Sheet, type Point } from './sheet.ts'

// La Corne d'Or in June, from A45418 and A45566S, with the arches behind its
// awning from A73765X in May. x runs along the quay towards the bridge and z
// to the river. The rear and the west side repeat what the plates show.
const wall = 0xf0eade,
  bright = 0xf7f2e7,
  shade = 0xcdc5b6,
  timber = 0x6b4b36,
  coral = 0xb8684e,
  cerulean = 0x6a80b0,
  glassy = 0x3a3634,
  foot = -5.95
const east = 6.4,
  west = -9.2,
  front = 13.7,
  mid = (east + west) / 2,
  floor = -1.05

// Four shallow points on the river side. The impost lies 0.62 m below them.
function arcade() {
  const p = new Shape()
  p.moveTo(-1.52, 0)
  p.lineTo(-1.52, 4.2)
  p.lineTo(1.52, 4.2)
  p.lineTo(1.52, 0)
  p.closePath()
  const h = new Path()
  h.moveTo(-1.135, 0.045)
  h.lineTo(1.135, 0.045)
  h.lineTo(1.135, 3.14)
  h.quadraticCurveTo(1.025, 3.45, 0, 3.83)
  h.quadraticCurveTo(-1.025, 3.45, -1.135, 3.14)
  h.closePath()
  p.holes.push(h)
  return new ExtrudeGeometry(p, { depth: 0.32, bevelEnabled: false, curveSegments: 5 })
}
function light(x: number) {
  relief('corne-light', arcade, x, floor, -0.32, 1, 1, 1, wall)
  backedPane(x, floor + 0.03, -0.42, 2.36, 3.9, 0.07, glassy)
  box(x, floor + 2.56, -0.26, 2.31, 0.08, 0.09, timber)
  for (const j of [-1, 0, 1])
    box(x + j * 0.56, floor + 0.04, -0.26, 0.055, 3.6 - Math.abs(j) * 0.24, 0.08, timber)
}

// Bell-shaped cap with its finial, turned from the outline in A45566S.
const cap = () =>
  new LatheGeometry(
    [
      [0.98, 0],
      [0.98, 0.06],
      [0.7, 0.14],
      [0.58, 0.45],
      [0.52, 0.8],
      [0.42, 1.15],
      [0.24, 1.45],
      [0.09, 1.62],
      [0.05, 1.75],
      [0.09, 1.85],
      [0.09, 1.95],
      [0.03, 2.03],
      [0.02, 2.5],
      [0.001, 2.52],
    ].map(([r, y]) => new Vector2(r, y)),
    20,
  )
// Pointed niche low on each face of a shaft.
function niche() {
  const p = new Shape()
  p.moveTo(-0.2, 0)
  p.lineTo(0.2, 0)
  p.lineTo(0.2, 1.15)
  p.quadraticCurveTo(0.16, 1.45, 0, 1.6)
  p.quadraticCurveTo(-0.16, 1.45, -0.2, 1.15)
  p.closePath()
  return new ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: false, curveSegments: 4 })
}
function minaret(x: number) {
  group(x, 0, 12.75, 0, () => {
    box(0, 2.9, 0, 2.16, 2.35, 2.16, wall)
    box(0, 5.12, 0, 2.36, 0.12, 2.36, bright)
    box(0, 5.24, 0, 1.8, 0.24, 1.8, wall)
    box(0, 5.48, 0, 1.52, 2.4, 1.52, wall)
    for (const a of both) for (const b of both) box(a * 0.53, 7.88, b * 0.53, 0.44, 7.9, 0.44, wall)
    // Leaded strips fill the slots between the four piers.
    box(0, 7.88, 0, 0.62, 7.9, 0.62, wall)
    for (const turn of [0, 90, 180, 270])
      group(0, 0, 0, turn, () => {
        backedPane(0, 7.95, 0.56, 0.62, 7.7, 0.05, 0x55585a)
        for (let i = 0; i <= 9; i++) box(0, 7.92 + i * 0.85, 0.6, 0.62, 0.07, 0.06, shade)
        for (const k of both) box(k * 0.12, 7.95, 0.595, 0.025, 7.7, 0.03, 0x8d8f8d)
        relief('corne-niche', niche, 0, 5.75, 0.765, 1, 1, 1, 0x4a4440)
        backedPane(0, 16.42, 0.53, 0.3, 0.5, 0.03, 0x4a4440)
      })
    box(0, 15.78, 0, 1.5, 0.14, 1.5, bright)
    box(0, 15.92, 0, 1.9, 0.14, 1.9, bright)
    box(0, 16.06, 0, 1.38, 0.2, 1.38, wall)
    box(0, 16.26, 0, 1.05, 0.86, 1.05, wall)
    box(0, 17.12, 0, 1.42, 0.12, 1.42, bright)
    relief('corne-cap', cap, 0, 17.24, 0, 1, 1, 1, bright)
  })
}

// Red rail, a thick row of flowers and the blue edge of the terrace.
function band(x0: number, z0: number, x1: number, z1: number) {
  const long = Math.hypot(x1 - x0, z1 - z0)
  group((x0 + x1) / 2, 0, (z0 + z1) / 2, (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, () => {
    box(0, floor - 0.22, -0.02, long + 0.06, 0.2, 0.34, cerulean)
    box(0, -0.52, -0.1, long + 0.04, 0.38, 0.06, coral)
    box(0, -0.16, -0.1, long + 0.1, 0.06, 0.12, coral)
    for (let i = 0; i <= Math.round(long / 1.9); i++) {
      const x = -long / 2 + (i * long) / Math.round(long / 1.9)
      box(x, -0.55, -0.1, 0.12, 0.5, 0.12, coral)
      oval(x, -0.06, -0.1, 0.14, 0.16, 0.14, coral)
    }
    const n = Math.round(long / 0.17)
    for (let i = 0; i < n; i++) {
      const x = -long / 2 + ((i + 0.5) * long) / n
      const a = Math.sin(i * 12.9898) * 43758.5453,
        t = a - Math.floor(a)
      oval(x, floor - 0.05 + 0.1 * t, 0.06, 0.3, 0.26 + 0.12 * t, 0.3, t < 0.5 ? 0x40542f : 0x556a3c)
      if (i % 2 === 0)
        oval(
          x + 0.05,
          floor + 0.12 + 0.2 * t,
          0.14 + 0.05 * t,
          0.15,
          0.13,
          0.13,
          [0xf1e6e2, 0xd98f93, 0xe9c9c6, 0xb8545a][Math.floor(t * 4)],
        )
    }
  })
}

function clad() {
  const s = new Sheet()
  // Awning round two sides, meeting in a mitre over the corner.
  const lean = 1.9,
    top = 3.05,
    low = 1.08
  const cloth = (a: Point, b: Point, c: Point, d: Point, from: number, to: number) => {
    // Cut at every 8 m of ticking.
    const span = (to - from) / 8
    const n = Math.max(6, Math.ceil(span * 8))
    const mix = (p: Point, q: Point, t: number): Point => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ]
    for (let i = 0; i < n; i++) {
      const [t, u] = [i / n, (i + 1) / n]
      const base = (i * span) / n
      const x = base - Math.floor(base + 1e-6)
      const q: Point[] = [mix(a, b, t), mix(a, b, u), mix(d, c, u), mix(d, c, t)]
      const part = [x, 0, Math.min(1, x + span / n), 1]
      s.quad(q, 'awning', part)
      s.quad(
        q.map(([x, y, z]): Point => [x, y - 0.03, z]),
        'shade',
        undefined,
        true,
      )
      // A short plain fall along the lower edge.
      const drop: Point[] = [
        [q[0][0], q[0][1] - 0.16, q[0][2]],
        [q[1][0], q[1][1] - 0.16, q[1][2]],
        q[1],
        q[0],
      ]
      s.quad(drop, 'awning', part)
      s.quad(drop, 'awning', part, true)
    }
  }
  const [xe, xw, zf] = [east + lean, west - lean, front + lean]
  cloth([xw, low, zf], [xe, low, zf], [east, top, front], [west, top, front], 0, xe - xw)
  cloth([xe, low, zf], [xe, low, 4.2], [east, top, 4.2], [east, top, front], 0, zf - 4.2)
  cloth([xw, low, 4.2], [xw, low, zf], [west, top, front], [west, top, 4.2], 0, zf - 4.2)
  for (const [x, X] of [
    [xe, east],
    [xw, west],
  ])
    for (const z of [front, 9.2, 4.3]) beam(X, floor + 2.1, z, x, low - 0.05, z, 0.04, 0.04, timber)
  for (let x = west; x <= east + 0.1; x += 3.12)
    beam(x, floor + 2.1, front, x, low - 0.05, zf, 0.04, 0.04, timber)

  // Terrace on struts, along the river and both sides.
  box(mid, floor - 0.2, 10, east - west + 3.4, 0.2, 11.2, shade)
  band(xw + 0.25, zf - 0.1, xe - 0.2, zf - 0.1)
  band(xe - 0.2, zf - 0.1, xe - 0.2, 4.3)
  band(xw + 0.25, 4.3, xw + 0.25, zf - 0.1)
  for (let x = west + 0.3; x < east; x += 1.88)
    beam(x, -2.7, front, x, floor - 0.25, zf - 0.35, 0.16, 0.13, shade)
  for (let z = 5; z < front; z += 2.1)
    for (const [x, X] of [
      [east, xe - 0.45],
      [west, xw + 0.5],
    ])
      beam(x, -2.7, z, X, floor - 0.25, z, 0.16, 0.13, shade)
  for (const [x, X] of [
    [east, xe - 0.45],
    [west, xw + 0.5],
  ])
    beam(x, -3, front, X, floor - 0.25, zf - 0.35, 0.18, 0.15, shade)
  s.hang()
}

export function corne() {
  group(0, 0, 0, -2, () => {
    // White walls stand down to the quay.
    box(mid, foot, front / 2 - 2, east - west, 5 + 0.02, front + 4 - 0.02, wall)
    box(mid, foot, front / 2 - 2, east - west + 0.12, 0.34, front + 4 + 0.1, shade)
    // One low opening with rounded shoulders in the side towards the bridge.
    for (const [w, h] of [
      [3.6, 1.75],
      [3.3, 1.98],
      [2.8, 2.14],
      [2.1, 2.24],
    ])
      backedPane(east + 0.004, foot + 0.02, 9.7, 0.04 + w * 0.001, h, w, 0x2c2a28)
    // Main storey: arches to the river, pilasters and dark bays at the side.
    box(mid, floor, 6.7, east - west - 0.9, 4.2, 13.1, wall)
    group(mid, 0, front, 0, () => {
      for (let i = 0; i < 4; i++) light((i - 1.5) * 3.04)
      for (const k of both) {
        box(k * 6.94, floor, -0.2, 1.72, 4.2, 0.4, wall)
        backedPane(k * 6.8, floor + 1, 0.012, 0.55, 1.84, 0.03, glassy)
      }
    })
    for (const k of both)
      group(k > 0 ? east : west, 0, 7.9, -90 * k, () => {
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 3.6
          backedPane(x, floor + 0.05, -0.3, 2.5, 2.6, 0.06, glassy)
          for (const e of both) box(x + e * 0.42, floor + 0.05, -0.24, 0.07, 2.6, 0.07, timber)
          box(x, floor + 1.95, -0.24, 2.5, 0.07, 0.07, timber)
          box(x, floor + 2.65, -0.2, 2.5, 1.55, 0.4, wall)
          box(x + 1.8, floor, -0.2, 1.12, 4.2, 0.4, wall)
        }
        box(-5.6, floor, -0.2, 1.8, 4.2, 0.4, wall)
        box(-5.6 + 0.02, floor, -0.2, 1.8, 4.2, 0.36, wall)
      })
    clad()
    // Parapet over the awning, stepped once, and the towers on its corners.
    box(mid, 3.05, front / 2, east - west + 0.1, 0.95, front + 0.1, wall)
    box(mid, 3.9, front / 2, east - west + 0.5, 0.13, front + 0.5, bright)
    for (const [z, w, d] of [[front - 0.12, east - west, 0.3]]) box(mid, 4, z, w, 0.36, d, wall)
    for (const x of [east - 0.15, west + 0.15]) box(x, 4, front / 2, 0.3, 0.36, front, wall)
    minaret(east - 0.75)
    minaret(west + 0.75)
    // Roof garden: clipped trees in tubs under a light roof on thin posts.
    box(mid, 5.95, 7, east - west - 2.4, 0.16, 6.6, bright)
    box(mid, 5.8, 7, east - west - 2.7, 0.16, 6.3, shade)
    for (const x of [east - 1.5, 1.6, mid - 1.6, west + 1.5])
      for (const z of [4.2, 10]) {
        box(x, 4, z, 0.09, 1.85, 0.09, bright)
        for (const k of both) beam(x, 5.35, z, x + k * 0.5, 5.82, z, 0.06, 0.06, bright)
      }
    for (let i = 0; i < 6; i++) {
      const x = east - 1.2 - i * 2.6
      drum(x, 4, 11, 0.24, 0.42, coral, 8, 0.85)
      drum(x, 4.4, 11, 0.03, 0.5, 0x4a3a2a, 5)
      oval(x, 4.75, 11, 0.72, 0.68, 0.72, 0x3f5531)
    }
    // Tall block at the back with three small square lights to the bridge.
    box(mid, floor, -3.2, east - west, 6.4 + 1.2, 14.2, wall)
    box(mid, 3.05, 0.9, east - west + 0.02, 3.65, 6.5, wall)
    box(mid, 6.7, 0.9, east - west + 0.5, 0.15, 7, bright)
    box(mid, 4.4, -6, east - west + 0.4, 0.13, 8.6, bright)
    box(mid, foot, -5.6, east - west, 5, 9.4, wall)
    for (const [x, k] of [
      [east, 1],
      [west, -1],
    ]) {
      for (const z of [0.4, 1.4, 2.4]) {
        backedPane(x + k * 0.012, 5.75, z, 0.04, 0.44, 0.5, glassy)
        box(x + k * 0.03, 5.7, z, 0.07, 0.05, 0.6, bright)
      }
      for (const z of [0.6, 2]) {
        backedPane(x + k * 0.012, 1.55, z, 0.04, 1, 0.62, glassy)
        box(x + k * 0.03, 1.48, z, 0.08, 0.06, 0.74, bright)
      }
    }
    // White boarded fence with cut tops, running on towards La Tamise.
    for (let i = 0; i < 84; i++) {
      const x = east + 0.1 + i * 0.29
      box(x, foot, 5.4, 0.275, 3.2, 0.05, bright)
      box(x, foot + 3.2, 5.4, 0.13, 0.2, 0.05, bright)
      if (i % 14 === 8) oval(x, foot + 3.3, 5.4, 0.3, 0.95, 0.2, bright)
    }
    // Two tall banners by the water.
    const s = new Sheet()
    for (const [x, z, look] of [
      [9.6, 14.6, 'yellow'],
      [15.6, 14.2, 'hull'],
    ] as [number, number, string][]) {
      drum(x, foot, z, 0.07, 9.7, timber, 8, 0.6)
      box(x - 0.24, 2.5, z, 0.62, 0.05, 0.05, timber)
      for (const back of [false, true])
        s.field(
          (u, v) => [x - 0.5 + u * 0.5, -2.6 + v * 5.1, z + 0.1 * Math.sin(v * 7 + u * 2)],
          2,
          10,
          look,
          { back },
        )
    }
    s.hang(true)
  })
}

import { Matrix4 } from 'three'
import { Form, letters, raised, type XYZ } from '../cours/form.ts'
import { block } from '../../kit/signs/block.ts'
import { painting, paper } from '../../kit/paintings.ts'
import { algeriaHall, algeriaPictures, skylights } from './algeriaHall.ts'
import { strip } from './earth.ts'
import { capital } from './capital.ts'
import { pantiles } from './pantiles.ts'
import { creeper } from './creeper.ts'
import { climb, tunisCourt, tunisTiles } from './tunisCourt.ts'
import {
  arcade,
  columns,
  crown,
  dome,
  doorway,
  hall,
  lampPost,
  lancets,
  maghreb,
  palmBeds,
  patio,
  porch,
  porchEnds,
  terrace,
} from './maghrebPlan.ts'
import { candelabrum } from './court.ts'
import { morocDoor, morocSheets } from './marocDoor.ts'

// Algeria, Tunisia and Morocco (A142 on plate XI). The river front follows
// A48005S, A48006S, A45694S, A45444S, A47100 and A47101S. No photograph is
// known of the other three sides: they are plain walls with the plan's openings.
type P2 = readonly [number, number]
const lime = 0xe9e5da
const blue = 0x7b929d
const both = [-1, 1]
const { south, north, west, east, thick } = maghreb

// Outline of an arched opening, foot left, over the top and down.
function arch(x: number, half: number, foot: number, spring: number, peak: number, point = 0, n = 18) {
  const line: number[][] = [
    [x + half, foot],
    [x + half, spring],
  ]
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI,
      s = Math.sin(a)
    // A pointed arch keeps its shoulders and draws up in the middle.
    line.push([
      x + half * Math.cos(a),
      spring +
        (peak - spring) * (point ? (1 - point) * s + point * (1 - Math.abs(Math.cos(a)) ** 1.6) : s),
    ])
  }
  line.push([x - half, spring], [x - half, foot])
  return line
}
const rect = (x: number, w: number, y0: number, y1: number) => [
  [x - w / 2, y0],
  [x + w / 2, y0],
  [x + w / 2, y1],
  [x - w / 2, y1],
]
const slotLine = (x: number, w: number, y0: number, y1: number) => [
  [x - w, y0],
  [x + w, y0],
  [x + w, y1 - 0.12],
  [x + 0.45 * w, y1 - 0.03],
  [x, y1 + 0.05],
  [x - 0.45 * w, y1 - 0.03],
  [x - w, y1 - 0.12],
]

// Casement of dark wood with lozenges, standing back in the wall.
function casement(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  leaves = 2,
  wood = 0x4a3022,
  glazed = true,
) {
  if (glazed) {
    f.use('pane', 0x8f9ba6)
    f.quad(
      [x - w / 2, y, z - 0.02],
      [x + w / 2, y, z - 0.02],
      [x + w / 2, y + h, z - 0.02],
      [x - w / 2, y + h, z - 0.02],
    )
  }
  // Close behind the glass, so that it reads as the even grey of the plates.
  // Without glass the dark of the room shows.
  f.use('plaster', glazed ? 0x6d727a : 0x43464d)
  f.quad(
    [x - w / 2, y, z - 0.05],
    [x + w / 2, y, z - 0.05],
    [x + w / 2, y + h, z - 0.05],
    [x - w / 2, y + h, z - 0.05],
  )
  const leaf = w / leaves
  for (let i = 0; i < leaves; i++) {
    const c = x - w / 2 + leaf * (i + 0.5),
      iw = leaf - 0.11
    f.use('wood', wood, f.vary(0.08))
    for (const e of both) f.box(c + e * (leaf / 2 - 0.03), y, z, 0.055, h, 0.05, 0.005)
    f.box(c, y, z, iw, 0.075, 0.048, 0.005)
    f.box(c, y + h - 0.06, z, iw, 0.06, 0.048, 0.005)
    // Lozenge bars run on through the whole leaf.
    const tall = h - 0.135,
      n = Math.max(2, Math.round(tall / (iw * 1.4))),
      step = tall / n
    f.use('wood', wood, 0.85)
    for (let k = 0; k <= 2 * n; k++) {
      for (const e of both) {
        const y0 = y + 0.075 + (k - 1) * (step / 1) * 0.5,
          a: P2 = [c - (e * iw) / 2, y0],
          b: P2 = [c + (e * iw) / 2, y0 + step]
        const low = y + 0.075,
          top = low + tall
        const cut = (p: P2, q: P2): P2 | undefined => {
          const t =
            p[1] < low ? (low - p[1]) / (q[1] - p[1]) : p[1] > top ? (top - p[1]) / (q[1] - p[1]) : 0
          return t > 1 || t < 0 ? undefined : [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        }
        const p = cut(a, b),
          q = cut(b, a)
        if (p && q && q[1] - p[1] > 0.02)
          f.bar([p[0], p[1], z + 0.004 * e], [q[0], q[1], z + 0.004 * e], 0.014, 0.014)
      }
    }
  }
}

const T = maghreb.tunisia,
  A = maghreb.algeria,
  M = maghreb.morocco
// Windows of Tunisia sit in a frame of tiles, [left, right] from its middle.
const tiled = {
  out: 5.7,
  w: 2.8,
  h: 2.01,
  y: 1.15,
  holes: [
    [-1.155, -0.15],
    [0.118, 1.137],
  ],
  low: 0.265,
  high: 1.745,
}
const plainPair = { out: 5.4, y: 1.5, h: 1.52, w: 0.72, gap: 0.3 }
const halls = [78.95, 97.37] // Algeria's own windows
const hallWindow = { w: 1.12, y: 1.52, h: 1.5 }
const inner = { step: 2.4, w: 1.78, top: 3.2 } // doors under the porch

const thin = 0.2
function frontWall(f: Form) {
  const top: number[][] = []
  for (let u = east; u > west; u -= Math.abs(Math.abs(u - A) - 7) < 0.8 ? 0.03 : 0.8)
    top.push([u, crown(u)])
  const outline = [[west, -0.15], [east, -0.15], ...top, [west, crown(west)]]
  const holes: number[][][] = []
  // The wall is thinner round the arches of the terrace: A45444S shows 20 cm of it there.
  const arches = [-1, 0, 1].map((k) =>
    arch(T + k * arcade.step, arcade.half, arcade.sill, arcade.spring, arcade.peak),
  )
  const recess = [
    [terrace.west, 4.4],
    [T + 3.85, 4.4],
    [T + 3.85, 7.3],
    [terrace.west, 7.3],
  ]
  holes.push(rect(T, 2 * doorway.half, 0.03, doorway.top + 0.04))
  for (const k of [-1, 0, 1]) {
    holes.push(
      arch(M + k * lancets.step, lancets.half, lancets.sill, lancets.spring, lancets.peak, 0.34),
    )
  }
  for (const e of both) {
    holes.push(slotLine(T + e * 5.75, 0.11, 5.27, 5.9), slotLine(M + e * 5.0, 0.1, 5.55, 6.35))
    for (const [a, b] of tiled.holes)
      holes.push(
        [
          [a, tiled.low],
          [b, tiled.low],
          [b, tiled.high],
          [a, tiled.high],
        ].map(([u, v]) => [T + e * tiled.out + u, tiled.y + v]),
      )
    for (const s of both)
      holes.push(
        rect(
          M + e * plainPair.out + (s * (plainPair.w + plainPair.gap)) / 2,
          plainPair.w,
          plainPair.y,
          plainPair.y + plainPair.h,
        ),
      )
  }
  for (const u of halls) holes.push(rect(u, hallWindow.w, hallWindow.y, hallWindow.y + hallWindow.h))
  for (const k of [-1, 0, 1]) holes.push(rect(A + k * inner.step, inner.w, 0.12, inner.top))
  holes.push(rect(M, 2.12, 0.03, 3.33))
  f.use('limewash', lime)
  f.slab(outline, south - thin, thin, [...holes, ...arches], true)
  f.slab(outline, south - thick, thick - thin, [...holes, recess], true)
  // The coping turns over in a soft edge. One strip, so no joint catches the light.
  f.use('limewash', lime, 0.97)
  const rim: P2[] = [
    [south - thick - 0.018, -0.03],
    [south - thick - 0.018, 0.008],
    [south - thick, 0.022],
    [south, 0.022],
    [south + 0.018, 0.008],
    [south + 0.018, -0.03],
  ]
  const flat = top.filter(
    ([u, v], k) =>
      k === 0 ||
      k === top.length - 1 ||
      Math.abs(v - top[k - 1][1]) + Math.abs(top[k + 1][1] - v) > 1e-6,
  )
  flat.push([west, crown(west)])
  for (let i = 1; i < flat.length; i++)
    for (let k = 1; k < rim.length; k++) {
      const at = ([u, v]: number[], [z, up]: P2): XYZ => [u, v + up, z]
      f.quad(
        at(flat[i], rim[k]),
        at(flat[i - 1], rim[k]),
        at(flat[i - 1], rim[k - 1]),
        at(flat[i], rim[k - 1]),
      )
    }
  // Slits are closed a hand behind the front.
  f.use('limewash', 0x4c4a48)
  for (const e of both) {
    f.box(T + e * 5.75, 5.2, south - 0.3, 0.24, 0.85, 0.02)
    f.box(M + e * 5, 5.5, south - 0.3, 0.24, 0.95, 0.02)
  }
}
// The other walls, plain, with the openings of plate XI.
function plainWalls(f: Form) {
  const openings = [62.65, 67.85, 73.15, 79, 97.6, 102.9, 108.6, 113.6]
  f.at(0, 0, north, 180, () => {
    const holes = openings.map((u) => rect(-u, u === 67.85 ? 1.7 : 1.1, 1.52, 3.02))
    f.use('limewash', lime)
    f.slab(
      [
        [-east, -0.15],
        [-west, -0.15],
        [-west, 7.7],
        [-east, 7.7],
      ],
      -thick,
      thick,
      holes,
      true,
    )
    for (const u of openings) casement(f, -u, 1.52, u === 67.85 ? 1.7 : 1.1, 1.5, -0.24)
    f.use('limewash', lime, 0.97)
    f.box(-(west + east) / 2, 7.66, -thick / 2, east - west + 0.03, 0.06, thick + 0.035, 0.015)
    f.use('stone', 0xc9c4b8)
    for (const u of openings) f.box(-u, 1.46, 0.03, u === 67.85 ? 1.86 : 1.26, 0.06, 0.14, 0.01)
  })
  for (const [x, turn, top] of [
    [west, 90, 7.7],
    [east, 270, 8.18],
  ] as const)
    f.at(x, 0, (south + north) / 2, turn, () => {
      const w = (south - north) / 2 - thick,
        holes = [-3.2, 1.2].map((u) => rect(turn === 90 ? u : -u, 1.1, 1.52, 3.02))
      f.use('limewash', lime)
      f.slab(
        [
          [-w, -0.15],
          [w, -0.15],
          [w, top],
          [-w, top],
        ],
        -thick,
        thick,
        holes,
        true,
      )
      for (const u of [-3.2, 1.2]) casement(f, turn === 90 ? u : -u, 1.52, 1.1, 1.5, -0.24)
      f.use('limewash', lime, 0.97)
      f.box(0, top - 0.04, -thick / 2, 2 * w + 0.03, 0.06, thick + 0.035, 0.015)
    })
}
// Flat lead roofs behind the walls, with the open court of Tunisia.
function roofs(f: Form) {
  const y = maghreb.roof
  f.use('zinc', 0x8d8b84)
  const [x0, x1, z0, z1] = [west + 0.3, east - 0.3, north + 0.3, south - 0.3]
  const lid = (a: number, b: number, c: number, d: number, h: number = y) =>
    f.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c])
  lid(patio.x1, hall.x0 - 0.15, z0, z1)
  lid(hall.x1 + 0.15, x1, z0, z1)
  // The hall of Algeria is higher, and has a skylight at each end.
  const high = 7.74,
    [w, e] = skylights
  for (const [a, b] of [
    [hall.x0 - 0.16, w[0]],
    [w[1], e[0]],
    [e[1], hall.x1 + 0.16],
  ])
    lid(a, b, z0, z1, high)
  for (const [a, b, c, d] of skylights) {
    lid(a, b, z0, c, high)
    lid(a, b, d, z1, high)
  }
  lid(x0, terrace.west - 0.1, z0, z1)
  lid(terrace.west - 0.1, patio.x0, z0, terrace.back)
  lid(patio.x0, patio.x1, z0, patio.z0)
  // The dome stands on a low ring over the middle of Algeria's hall.
  f.use('limewash', lime, 1.02)
  const { x, z, r, y: c } = dome
  const line: number[][] = [
    [high, r + 0.05],
    [c - 0.3, r],
  ]
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2)
    line.push([c + r * Math.sin(a) * 1.02, Math.max(0.001, r * Math.cos(a))])
  }
  f.lathe(x, z, line, 56)
  f.use('limewash', lime)
  f.box(x, high, z, 2 * r + 0.7, 0.87, 2 * r + 0.7, 0.03)
}

// One shelf runs the whole front and bows out over the door.
function shelf(
  f: Form,
  c: number,
  from: number,
  to: number,
  y: number,
  h: number,
  depth: number,
  bow: number,
  half: number,
  fall = 0.1,
) {
  const edge: P2[] = []
  const n = 14
  edge.push([from, depth], [c - half, depth])
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n
    edge.push([c + half * t, depth + 0.05 + (bow - depth) * Math.sqrt(Math.max(0, 1 - 0.8 * t * t))])
  }
  edge.push([c + half, depth], [to, depth])
  f.use('limewash', lime)
  const at = ([x, d]: P2, v: number): XYZ => [x, v, south + d]
  const wall = ([x]: P2, v: number): XYZ => [x, v, south - 0.02]
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue
    f.quad(at(a, y), at(b, y), at(b, y + h), at(a, y + h))
    if (b[0] - a[0] > 1e-4) {
      f.quad(at(a, y + h), at(b, y + h), wall(b, y + h + 0.03), wall(a, y + h + 0.03))
      // The underside slopes down to the wall.
      f.quad(wall(a, y - fall), wall(b, y - fall), at(b, y), at(a, y))
    } else {
      // Where the bow begins the two slopes part. Close the slit from both sides.
      for (const [v, w] of [
        [y, y - fall],
        [y + h, y + h + 0.03],
      ]) {
        f.tri(wall(a, w), at(a, v), at(b, v))
        f.tri(wall(a, w), at(b, v), at(a, v))
      }
    }
  }
  for (const [p, s] of [
    [edge[0], 1],
    [edge.at(-1)!, -1],
  ] as const) {
    const q: XYZ[] = [wall(p, y - fall), at(p, y), at(p, y + h), wall(p, y + h + 0.03)]
    s > 0 ? f.quad(q[0], q[1], q[2], q[3]) : f.quad(q[3], q[2], q[1], q[0])
  }
}

function tunisia(f: Form) {
  shelf(f, T, T - 7.45, T + 7.75, 4.02, 0.22, 0.78, 1.15, 1.75)
  // Front of the trough that stands on the shelf, under the three arches.
  f.use('limewash', lime)
  f.box(T, 4.24, south + 0.05, 6.1, 0.3, 0.1, 0.02)
  for (const k of [-1, 0, 1])
    for (const e of both) {
      // Mouldings where each arch springs.
      const x = T + k * arcade.step + e * (arcade.half - 0.02)
      f.box(x, arcade.spring - 0.16, south - thin / 2, 0.07, 0.05, thin + 0.03, 0.01)
      f.box(x, arcade.spring - 0.07, south - thin / 2, 0.06, 0.035, thin + 0.02, 0.008)
    }
  // Terrace behind the arches, which overhangs the court. A white wall with two dark doors closes it to
  // the west (A45444S). Behind it is open: A47100 shows the sky down to the sill. The low wall there is inferred.
  const [a, b, back] = [terrace.west, T + 3.9, -1.75]
  f.use('tile', 0xb9ab98)
  f.quad([a, 4.402, south - thin], [b, 4.402, south - thin], [b, 4.402, back], [a, 4.402, back])
  f.use('limewash', lime)
  f.box((patio.x0 + b) / 2, 4.2, back - 0.1, b - patio.x0, terrace.low - 4.2, 0.2, 0.02)
  // Its west end runs on beside the court.
  f.use('tile', 0xb9ab98)
  f.quad([a, 4.4, back], [patio.x0, 4.4, back], [patio.x0, 4.4, terrace.back], [a, 4.4, terrace.back])
  f.use('limewash', lime)
  f.box(
    (a + patio.x0) / 2,
    4.2,
    terrace.back - 0.1,
    patio.x0 - a + 0.2,
    maghreb.roof + 0.3 - 4.2,
    0.2,
    0.01,
  )
  f.at(a, 0, 0, 90, () =>
    f.slab(
      [
        [terrace.back - 0.2, 4.2],
        [1.02, 4.2],
        [1.02, 7.3],
        [terrace.back - 0.2, 7.3],
      ],
      0,
      0.2,
      [rect(0.5, 0.6, 4.42, 6.25), rect(-2.1, 0.86, 4.42, 6.25)],
      true,
    ),
  )
  f.box(T + 3.95, 4.2, (back + south) / 2 - 0.2, 0.2, terrace.low - 4.2, south - back - 0.2)
  f.box((a + b) / 2, 4.18, (back + patio.z1) / 2, b - a, 0.2, patio.z1 - back)
  f.use('wood', 0x2d211a)
  for (const z of [0.5, -2.1]) f.box(a - 0.14, 4.42, z, 0.05, 1.83, 0.9, 0.004)
  f.use('wood', blue, 0.75)
  for (const z of [0.72, 0.3]) f.box(T, 6.66, z, 7.7, 0.11, 0.075, 0.006)
  for (let u = a + 0.15; u < b; u += 0.29) {
    f.use('wood', blue, 0.8 * f.vary(0.1))
    f.box(u, 6.77, 0.5, 0.055, 0.08, 1.1, 0.005)
  }
  // Posts in dark tubs, one behind the middle of each arch (A47100).
  for (const u of [T - 2, T, T + 1.97]) {
    f.use('plaster', blue, 0.42)
    f.box(u, 4.4, 0.62, 0.085, 2.27, 0.085, 0.008)
    f.use('plaster', 0x3a4047)
    f.box(u, 4.42, 0.62, 0.36, 0.52, 0.34, 0.01)
  }
  f.use('wood', blue, 0.85)
  f.box(T, 5.3, south - 0.13, 6.1, 0.075, 0.06, 0.008)
  // A vine goes up two of the posts and out along the beam (A45444S).
  for (const [u, n] of [
    [T + 2.02, 9],
    [T + 0.05, 6],
    [T - 1.28, 3],
    [T + 0.76, 3],
  ])
    climb(f, u, 0.74, n > 3 ? 4.72 : 4.38, n > 3 ? 1.95 : 2.25, 0.14, n, 26, 0.085)
  // Two glazed jars at the right, one on the sill and one behind it.
  for (const [u, z, k, c, base] of [
    [T + 1.51, 1.12, 0.71, 0x6d7a72, 4.55],
    [T + 1.86, 0.84, 0.74, 0x57544c, 4.6],
  ] as const) {
    f.use('tile', c)
    f.lathe(
      u,
      z,
      [
        [4.4, 0.1],
        [4.46, 0.11],
        [4.7, 0.2],
        [4.92, 0.255],
        [5.06, 0.25],
        [5.2, 0.17],
        [5.27, 0.115],
        [5.36, 0.11],
        [5.4, 0.15],
        [5.41, 0.13],
        [5.36, 0.09],
      ].map(([y, r]) => [base + (y - 4.4) * k, r * k * 0.86]),
      26,
    )
    for (const e of both)
      f.tube(
        [
          [u + e * 0.09 * k, base + 0.92 * k, z],
          [u + e * 0.21 * k, base + 0.94 * k, z],
          [u + e * 0.25 * k, base + 0.84 * k, z],
          [u + e * 0.18 * k, base + 0.68 * k, z],
        ],
        0.014,
        7,
      )
  }
  // Windows in their tile frames.
  for (const e of both)
    for (const [l, r] of tiled.holes) {
      const c = T + e * tiled.out + (l + r) / 2,
        w = r - l
      casement(f, c, tiled.y + tiled.low + 0.06, w - 0.02, tiled.high - tiled.low - 0.08, south - 0.22)
      f.use('limewash', lime)
      f.box(c, tiled.y + tiled.low - 0.03, south - 0.1, w + 0.02, 0.07, 0.26, 0.01)
      for (const s of both)
        f.box(
          c + s * (w / 2 + 0.004),
          tiled.y + tiled.low,
          south + 0.008,
          0.035,
          tiled.high - tiled.low,
          0.03,
          0.006,
        )
      f.box(c, tiled.y + tiled.high - 0.012, south + 0.008, w + 0.04, 0.035, 0.03, 0.006)
    }
  doorOfTunisia(f)
  tunisCourt(f)
}
// Brown posts of the open door, and its boards folded back against the passage.
function doorOfTunisia(f: Form) {
  f.use('wood', 0x5c4238)
  for (const e of both) {
    f.box(T + e * (doorway.half - 0.045), 0.05, south - 0.24, 0.08, doorway.top - 0.03, 0.12, 0.008)
    leafOfTunisia(f, e)
  }
  f.box(T, doorway.top - 0.04, south - 0.24, 2 * doorway.half, 0.07, 0.12, 0.008)
}
// One leaf of that door, 1 m wide. A45444S gives its panels: two broad columns,
// and in them low and tall rows, each second row parted once more.
function leafOfTunisia(f: Form, e: number) {
  const top = 3.17,
    bottom = 0.09,
    rows: [number, number, boolean][] = [
      [0.17, 0.46, true],
      [0.61, 0.91, false],
      [1.06, 2.02, true],
      [2.17, 2.47, false],
      [2.62, 3.06, true],
    ],
    inner = 1.06
  // Laid with its face to the passage. Along the leaf is x, out of it z.
  f.at(T + e * inner, 0, south - 0.85, e > 0 ? 90 : 270, () => {
    const wood = 0x5c4238,
      tone = () => f.use('wood', wood, f.vary(0.05))
    f.use('wood', wood, 0.9)
    f.box(0, bottom, -0.032, 1, top - bottom, 0.036, 0.004)
    const stiles = [
      [-0.5, -0.41],
      [-0.055, 0.055],
      [0.41, 0.5],
    ]
    for (const [a, b] of stiles) {
      tone()
      f.box((a + b) / 2, bottom, 0, b - a, top - bottom, 0.03, 0.005)
    }
    const edges = [bottom, ...rows.flatMap(([a, b]) => [a, b]), top]
    for (const s of both) {
      const c = s * 0.2325,
        w = 0.355
      for (let i = 0; i < edges.length; i += 2) {
        tone()
        f.box(c, edges[i], -0.001, w, edges[i + 1] - edges[i], 0.028, 0.005)
      }
      for (const [a, b, parted] of rows) {
        const fields = parted
          ? [
              [c - w / 2, c - 0.028],
              [c + 0.028, c + w / 2],
            ]
          : [[c - w / 2, c + w / 2]]
        if (parted) f.box(c, a, -0.002, 0.056, b - a, 0.026, 0.005)
        for (const [l, r] of fields) {
          tone()
          // A raised field, sloping to its edge.
          const [x0, x1, y0, y1] = [l + 0.004, r - 0.004, a + 0.004, b - 0.004],
            d = 0.032
          const low = -0.013,
            high = 0.004
          const o: XYZ[] = [
              [x0, y0, low],
              [x1, y0, low],
              [x1, y1, low],
              [x0, y1, low],
            ],
            n: XYZ[] = [
              [x0 + d, y0 + d, high],
              [x1 - d, y0 + d, high],
              [x1 - d, y1 - d, high],
              [x0 + d, y1 - d, high],
            ]
          f.quad(n[0], n[1], n[2], n[3])
          for (let k = 0; k < 4; k++) f.quad(o[k], o[(k + 1) % 4], n[(k + 1) % 4], n[k])
        }
      }
    }
  })
}
// Blue rails before the entrance, and one that parts those who come and go.
function barriers(f: Form) {
  const rail = (a: P2, b: P2) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], 0, a[1], bearing, () => {
      f.use('plaster', blue, 0.86 * f.vary(0.04))
      for (const x of [0, long]) {
        f.box(x, 0, 0, 0.1, 1.03, 0.1, 0.008)
        f.box(x, 1.03, 0, 0.115, 0.03, 0.115, 0.01)
      }
      f.box(long / 2, 0.88, 0, long - 0.1, 0.09, 0.05, 0.006)
      f.box(long / 2, 0.12, 0, long - 0.1, 0.09, 0.05, 0.006)
      const n = Math.round(long / 0.26)
      for (let i = 1; i < n; i++) {
        f.use('plaster', blue, 0.86 * f.vary(0.06))
        f.box((long * i) / n, 0.21, 0, 0.075, 0.67, 0.028, 0.004)
      }
    })
  }
  for (const e of both) {
    const x = T + e * 1.6
    e < 0 ? rail([x, south + 0.12], [x, south + 1.15]) : rail([x, south + 1.15], [x, south + 0.12])
    e < 0
      ? rail([x - 1.75, south + 1.15], [x, south + 1.15])
      : rail([x, south + 1.15], [x + 1.75, south + 1.15])
  }
  f.at(T + 0.08, 0.08, south - 0.05, 90, () => {
    f.use('plaster', blue, 0.86)
    for (const x of [-0.75, 0.75]) {
      f.box(x, 0, 0, 0.09, 1.1, 0.07, 0.006)
      f.box(x, 0, 0, 0.09, 0.06, 0.46, 0.012)
      for (const e of both) f.bar([x, 0.3, e * 0.03], [x, 0.05, e * 0.2], 0.05, 0.05)
    }
    f.box(0, 1.06, 0, 1.7, 0.07, 0.085, 0.01)
    f.box(0, 0.2, 0, 1.45, 0.07, 0.045, 0.006)
    for (let i = 0; i < 12; i++) f.box(-0.66 + 0.12 * i, 0.27, 0, 0.035, 0.79, 0.028, 0.004)
  })
  // Rubber mat, and the two small plates on the door posts.
  cordMat(f, T + 0.72, south + 0.27, 0.66, 0.46, 0.09)
  for (const [x, y, text] of [
    [T - 1.03, 1.66, 'SORTIE'],
    [T + 0.98, 1.78, 'ENTRÉE'],
  ] as const) {
    f.use('plaster', 0xe4e3dc)
    f.box(x, y, south + 0.045, 0.16, 0.17, 0.012, 0.004)
    f.use('plaster', 0x2c2c30)
    letters(f, text, x, y + 0.055, south + 0.053, 0.11, 0.05, 0.0065, 0.002)
  }
}

// Round shaft on a moulded foot, with the leafy capital of Algiers.
function column(f: Form, x: number, z: number) {
  const white = 0xe6e1d4
  f.use('stone', white, f.vary(0.02))
  f.box(x, porch.floor, z, 0.56, 0.09, 0.56, 0.01)
  const y = porch.floor + 0.09
  f.lathe(
    x,
    z,
    [
      [y, 0.265],
      [y + 0.03, 0.275],
      [y + 0.07, 0.265],
      [y + 0.085, 0.235],
      [y + 0.12, 0.215],
      [y + 0.16, 0.225],
      [y + 0.19, 0.2],
      [y + 0.21, 0.18],
      [y + 0.26, 0.166],
      [y + 0.6, 0.163],
      [1.4, 0.158],
      [porch.neck - 0.06, 0.145],
      [porch.neck - 0.05, 0.17],
      [porch.neck - 0.03, 0.178],
      [porch.neck - 0.01, 0.17],
      [porch.neck, 0.148],
    ],
    32,
  )
  capital(f, x, z, porch.neck, porch.impost)
  f.use('limewash', lime)
  f.box(x, porch.impost - 0.004, z, 0.5, 0.03, 0.5, 0.006)
  f.box(x, porch.impost + 0.026, z, 0.56, 0.05, 0.56, 0.01)
  f.box(x, porch.impost + 0.076, z, 0.57, porch.foot - porch.impost - 0.076, 0.57, 0.004)
}
const tilePitch = 0.26
function algeria(f: Form) {
  const { half, z, foot, band, eave, floor } = porch,
    [x0, x1] = porchEnds,
    front = z + half,
    upper = eave - 0.05
  // Marble floor and its step.
  f.use('stone', 0xdcd3c2)
  f.box(A, -0.12, (south + 3.85) / 2, x1 - x0 + 0.72, 0.12 + floor, 3.85 - south, 0.012)
  for (const x of columns) column(f, x, z)
  // River wall over the columns, and the two short ends.
  const { arch: big, side } = porch
  f.use('limewash', lime)
  const holes = [-2, -1, 0, 1, 2].map((k) =>
    arch(A + k * porch.bay, big.half, foot - 0.3, big.spring, big.peak, 0.35, 24),
  )
  const cut = (line: number[][], y: number) => line.map(([a, b]) => [a, Math.max(b, y)])
  // One outline that dips to the imposts, so no hole touches an edge.
  const river: number[][] = [
    [x1, foot],
    [x1, upper],
    [x0, upper],
    [x0, foot],
  ]
  for (let k = 0; k < 5; k++) river.push(...cut(holes[k], foot).reverse())
  f.slab(river, front - 2 * half, 2 * half, [], true)
  const depth = front - south
  for (const [x, turn] of [
    [x0, 90],
    [x1, 270],
  ] as const)
    f.at(x, 0, (front + south) / 2, turn, () => {
      const w = depth / 2,
        s = turn === 90 ? 1 : -1,
        c = s * (side.z - (front + south) / 2)
      // The arch stands from the column's block to a bracket on the house.
      const opening = arch(c, side.half, foot, side.spring, side.peak, 0.35, 24)
      f.use('limewash', lime)
      const wallSide = -s * w,
        columnSide = s * (w - 2 * half + 0.02)
      const lo = Math.min(wallSide, columnSide),
        hi = Math.max(wallSide, columnSide)
      f.slab(
        [[lo, foot], ...opening.slice().reverse(), [hi, foot], [hi, upper], [lo, upper]],
        -2 * half,
        2 * half,
        [],
        true,
      )
      f.box(wallSide + s * 0.1, foot - 0.08, -half, 0.2, 0.08, 2 * half + 0.05, 0.012)
      f.box(wallSide + s * 0.07, foot - 0.15, -half, 0.14, 0.07, 2 * half, 0.012)
    })
  // Small dark tiles edge the bands above and below, and each strip on both sides.
  const rim = (x: number, y: number, w: number, h: number) => {
    const n = Math.max(1, Math.round(Math.max(w, h) / 0.13)),
      up = h > w
    for (let i = 0; i < n; i++) {
      f.use('tile', 0x44464e, f.vary(0.14))
      const [a, b] = up ? [x, y + (h * (i + 0.5)) / n] : [x + (w * (i + 0.5)) / n, y]
      const [q, r] = up ? [w / 2, h / n / 2 - 0.002] : [w / n / 2 - 0.002, h / 2]
      const c = up ? b : b + h / 2,
        d = up ? a + w / 2 : a
      f.quad(
        [d - q, c - r, front + 0.0145],
        [d + q, c - r, front + 0.0145],
        [d + q, c + r, front + 0.0145],
        [d - q, c + r, front + 0.0145],
      )
    }
  }
  for (const y of [band[0] - 0.004, band[1] - 0.02]) rim(x0, y, x1 - x0, 0.024)
  for (const x of columns) {
    for (const e of both)
      rim(
        x + (e * tilePitch) / 4 - (e < 0 ? 0.004 : 0.018) + (e * tilePitch) / 4,
        foot + 0.02,
        0.022,
        band[0] - foot - 0.02,
      )
    rim(x - tilePitch / 2, foot + 0.012, tilePitch, 0.022)
  }
  // White strips frame a sunk field round every arch.
  const relief = (from: number, to: number, y0: number, y1: number, d: number, at: number) => {
    const w = 0.055
    f.box((from + to) / 2, y1 - w, at, to - from, w, d, 0.008)
    f.box(from + w / 2, y0, at, w, y1 - y0 - w, d, 0.008)
    f.box(to - w / 2, y0, at, w, y1 - y0 - w, d, 0.008)
  }
  f.use('limewash', lime, 1.02)
  for (let k = 0; k < 5; k++)
    relief(
      columns[k] + tilePitch / 2 + 0.03,
      columns[k + 1] - tilePitch / 2 - 0.03,
      foot + 0.02,
      band[0] - 0.015,
      0.05,
      front + 0.012,
    )
  // Cornice: two fine beads, then a plain cove under the tiles.
  const run = (y: number, h: number, out: number, tone = 1) => {
    f.use('limewash', lime, tone)
    f.box(A, y, (front + out + south) / 2, x1 - x0 + 2 * out, h, front + out - south, 0.008)
  }
  run(band[1] + 0.015, 0.05, 0.035)
  run(band[1] + 0.27, 0.025, 0.025)
  run(band[1] + 0.4, 0.025, 0.03)
  // Ceiling of the porch.
  f.use('limewash', lime)
  f.quad([x0, 5, south], [x1, 5, south], [x1, 5, front - 2 * half], [x0, 5, front - 2 * half])
  const out = 0.27
  // The cove carries the overhang of the tiles on three sides and hides their beds.
  const cove = Array.from({ length: 6 }, (_, k): P2 => {
    const a = (k / 5) * (Math.PI / 2)
    return [
      0.02 + (out - 0.035) * (1 - Math.cos(a)),
      band[1] + 0.42 + (eave - band[1] - 0.445) * Math.sin(a),
    ]
  })
  for (let k = 1; k < cove.length; k++) {
    const [[a, y], [b, h]] = [cove[k - 1], cove[k]]
    f.use('limewash', lime, 0.97)
    f.quad(
      [x0 - a, y, front + a],
      [x1 + a, y, front + a],
      [x1 + b, h, front + b],
      [x0 - b, h, front + b],
    )
    f.quad([x1 + a, y, front + a], [x1 + a, y, south], [x1 + b, h, south], [x1 + b, h, front + b])
    f.quad([x0 - a, y, south], [x0 - a, y, front + a], [x0 - b, h, front + b], [x0 - b, h, south])
  }
  pantiles(f, {
    left: x0 - out,
    right: x1 + out,
    eave,
    ridge: porch.ridge,
    front: front + out,
    wall: south,
  })
  innerFront(f)
}
// Doors, name and dadoes under the porch, set in small square tiles.
function innerFront(f: Form) {
  const z = south
  const put = (x: number, y: number, w: number, h: number, c: number, up = 0.008) => {
    f.use('tile', c, f.vary(0.1))
    f.quad([x, y, z + up], [x + w, y, z + up], [x + w, y + h, z + up], [x, y + h, z + up])
  }
  const brown = 0x3d3b41,
    cream = 0xaaa595,
    grey = 0x797b79
  const row = (x0: number, x1: number, y: number, h: number, c: number) => {
    const n = Math.round((x1 - x0) / 0.13)
    for (let i = 0; i < n; i++)
      put(x0 + ((x1 - x0) * i) / n + 0.002, y, (x1 - x0) / n - 0.004, h, c, 0.011)
  }
  // Board of tiles over the three doors, laid flat from A48006S. Its right end,
  // the last four letters and the links show through three arches. The rest is
  // hidden by the piers and follows them.
  const [b0, b1] = [A - 4.31, A + 4.31],
    [y0, y1] = [3.41, 4.12]
  put(b0, y0, b1 - b0, y1 - y0, cream, 0.006)
  for (const y of [3.42, 3.538, 3.957, 4.067]) row(b0, b1, y, 0.045, brown)
  for (const e of both)
    for (const o of [4.285, 4.18])
      for (let k = 0; k < 14; k++) put(A + e * o - 0.02, 3.415 + k * 0.05, 0.04, 0.046, brown, 0.0115)
  // Long and short six-sided links in turn, each side of the name.
  const mid = 3.77,
    c = 0.036
  const dash = (x: number, n: number) => {
    for (let i = 0; i < n; i++)
      for (const s of both)
        put(x + (i - n / 2) * c, mid + s * 0.108 - c / 2, c - 0.003, c - 0.001, brown, 0.011)
  }
  const link = (x: number) => {
    dash(x, 7)
    for (const e of both)
      for (const [u, v] of [
        [0.153, 0.076],
        [0.181, 0.038],
        [0.21, 0],
        [0.239, 0.038],
        [0.267, 0.076],
      ])
        for (const s of v ? both : [1])
          put(x + e * u - c / 2, mid + s * v - c / 2, c - 0.003, c - 0.003, brown, 0.011)
  }
  for (const x of [84.38, 85.12, 85.86, 86.6, 87.34, 89.93, 90.67, 91.41]) link(x)
  for (const x of [84.75, 85.49, 86.23, 86.97, 90.3, 91.04, 91.78]) dash(x, 4)
  dash(92.13, 5)
  f.use('plaster', 0x3a2a22)
  const name: [string, number, number][] = [
    ['A', 87.79, 88.03],
    ['L', 88.1, 88.27],
    ['G', 88.34, 88.57],
    ['É', 88.66, 88.87],
    ['R', 88.97, 89.17],
    ['I', 89.24, 89.29],
    ['E', 89.34, 89.5],
  ]
  raised(
    f,
    name.flatMap(([l, x0, x1]) => block(l, x0, x1, 3.635, 0.245, { s: 0.046, t: 0.04 })),
    z + 0.01,
    z + 0.017,
  )
  // Doors: a dark band of tile on each jamb and a brown frame.
  for (const k of [-1, 0, 1]) {
    const x = A + k * inner.step
    for (const e of both) {
      const n = 24
      for (let i = 0; i < n; i++)
        put(
          x + e * (inner.w / 2 + 0.06) - 0.05,
          0.12 + (i * (inner.top - 0.04)) / n,
          0.1,
          (inner.top - 0.04) / n - 0.004,
          i % 2 ? brown : 0x50474a,
          0.01,
        )
    }
    // The openings have no leaves (A48006S). Dark risers mark the shallow steps.
    for (let i = 0; i < 4; i++) {
      f.use('stone', 0xc9c3b5)
      f.box(x, 0.1, z - 0.36 - i * 0.2, inner.w, 0.03 + 0.03 * i, 0.72 - 0.002 * i, 0.006)
      f.use('tile', brown, 0.8)
      f.box(x, 0.1 + 0.03 * i, z - 0.004 - i * 0.2, inner.w - 0.01, 0.022, 0.012)
    }
  }
  // Dado of A48006S in squares of 5.3 cm, fourteen to a repeat: a stepped tree
  // between two posts, and long pointed shields of cream between the posts.
  const dado = (from: number, to: number) => {
    const n = Math.max(1, Math.round((to - from) / 0.742)),
      w = (to - from) / n,
      c = w / 14,
      d0 = 0.1,
      dark = 0x59524c,
      dusk = 0x6e6861,
      slate = 0x777672,
      pale = [0xbeb8a8, 0xc7c1b2, 0xb6b0a1]
    f.use('stone', 0xd5cfbe)
    f.quad(
      [from, d0, z + 0.004],
      [to, d0, z + 0.004],
      [to, d0 + 22.6 * c, z + 0.004],
      [from, d0 + 22.6 * c, z + 0.004],
    )
    const widths = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0]
    const tone = (i: number, j: number) => {
      const s = Math.abs(i)
      if (j >= 21.5) return dark
      if (j < 4) return s <= 3 || j < 3 ? slate : s < 7 || j < 3 ? slate : undefined
      // The tree: whole at its foot, checked above, whole again at the top.
      if (j < widths.length && s <= widths[j]) {
        if (j < 6 || j > 12) return f.random() < 0.3 ? dusk : j < 6 ? slate : dark
        return (i + j) % 2 ? dusk : undefined
      }
      if (s === 5 && j < 18) return j < 17 ? dark : undefined
      if (s === 4 && j === 7) return slate
      if (j === 18 && s <= 5) return dark
      if (j === 19 && s === 6) return dusk
      if (j === 20 && s === 7) return dark
      return undefined
    }
    for (let k = 0; k < n; k++) {
      const x = from + (k + 0.5) * w
      for (let j = 0; j < 22; j++)
        for (let i = -7; i < 7; i++) {
          // The last column belongs to both neighbours, so -7 stands for both.
          const u = x + i * c - c / 2
          const t = tone(i, j)
          if (i === -7 && k === 0) continue
          put(
            u + 0.0015,
            d0 + j * c + 0.0015,
            c - 0.003,
            c - 0.003,
            t ?? pale[Math.floor(f.random() * 3)],
            0.006,
          )
        }
      row(x - w / 2, x + w / 2, d0 + 21.7 * c, 0.9 * c, dark)
    }
    // The shields, one stone each, pointed above and below.
    for (let k = 0; k <= n; k++) {
      const x = from + k * w,
        half = 1.36 * c
      const line = [
        [0, 3.1],
        [half, 4.6],
        [half, 17],
        [0.5 * c, 18.6],
        [0.5 * c, 19.6],
        [-0.5 * c, 19.6],
        [-0.5 * c, 18.6],
        [-half, 17],
        [-half, 4.6],
      ].map(([u, j]) => [Math.min(to, Math.max(from, x + u)), d0 + j * c])
      f.use('tile', 0xc4beaf, f.vary(0.03))
      f.slab(line, z + 0.004, 0.007)
      for (const e of both) {
        if ((k === 0 && e < 0) || (k === n && e > 0)) continue
        // Dark edges follow the shoulders of the shield.
        f.use('tile', dark, f.vary(0.08))
        const q = (u: number, j: number): XYZ => [x + e * u * c, d0 + j * c, z + 0.0125]
        const flat = (a: XYZ, b: XYZ, cc: XYZ, d: XYZ) =>
          e > 0 ? f.quad(a, b, cc, d) : f.quad(d, cc, b, a)
        flat(q(1.42, 17), q(2.4, 17), q(1.55, 18.8), q(0.56, 18.7))
        flat(q(0.1, 3), q(0.75, 3), q(2.1, 4.6), q(1.42, 4.6))
      }
    }
  }
  dado(porchEnds[0] + 0.1, b0 - 0.05)
  // The piers between the openings carry a narrow one: two dark lines and a stepped foot.
  for (const s of both)
    for (let j = 0; j < 23; j++)
      for (let i = -3; i <= 3; i++) {
        const steps = Math.max(0, 4 - Math.floor(j / 2.5)),
          dark = j === 22 || j === 19 || Math.abs(i) < steps
        put(
          A + (s * inner.step) / 2 + (i - 0.5) * 0.053,
          0.1 + j * 0.053,
          0.05,
          0.05,
          dark
            ? f.random() < 0.25
              ? 0x6e6861
              : 0x59524c
            : [0xbeb8a8, 0xc7c1b2, 0xb6b0a1][Math.floor(f.random() * 3)],
          0.008,
        )
      }
}
// Windows either side of the porch, under a curved hood.
function hallWindows(f: Form) {
  for (const u of halls) {
    const { w, y, h } = hallWindow
    casement(f, u, y + 0.04, w - 0.02, h - 0.06, south - 0.2, 2, 0x4a3324)
    f.use('limewash', lime)
    f.box(u, y - 0.03, south - 0.08, w + 0.02, 0.07, 0.24, 0.01)
    // A bead over the window and down its sides.
    f.box(u, y + h + 0.12, south + 0.008, w + 0.5, 0.025, 0.03, 0.006)
    // Hood: thin in front, with a bracket's curve at either end.
    const long = 2.5,
      n = 8
    for (let i = 0; i < n; i++) {
      const s = (t: number): P2 => [
          0.52 * Math.sin((t * Math.PI) / 2),
          4.02 + 0.3 * (1 - Math.cos((t * Math.PI) / 2)),
        ],
        [a, b] = [s(i / n), s((i + 1) / n)]
      f.quad(
        [u - long / 2, a[1] - 0.12, south + a[0] * 0.96],
        [u + long / 2, a[1] - 0.12, south + a[0] * 0.96],
        [u + long / 2, b[1] - 0.12, south + b[0] * 0.96],
        [u - long / 2, b[1] - 0.12, south + b[0] * 0.96],
      )
      for (const e of both) {
        const x = u + (e * long) / 2,
          q: XYZ[] = [
            [x, a[1] - 0.12, south + a[0] * 0.96],
            [x, b[1] - 0.12, south + b[0] * 0.96],
            [x, 4.32, south + b[0] * 0.96],
            [x, 4.32, south + a[0] * 0.96],
          ]
        e > 0 ? f.quad(q[3], q[2], q[1], q[0]) : f.quad(q[0], q[1], q[2], q[3])
      }
    }
    f.box(u, 4.2, south + 0.27, long + 0.06, 0.14, 0.54, 0.014)
  }
}
function morocco(f: Form) {
  morocDoor(f)
  shelf(f, M, M - 6.4, M + 8.35, 4.2, 0.17, 0.82, 1.2, 1.95, 0.01)
  f.use('limewash', lime)
  // Lancets with a dark pane far back, and creeper before them.
  for (const k of [-1, 0, 1]) {
    const x = M + k * lancets.step
    // A48006S shows as much of the side as of the dark, so they are 22 cm deep.
    const z = south - 0.24
    f.use('plaster', 0x474c52)
    f.box(x, lancets.sill - 0.02, z - 0.04, 1.74, 2.36, 0.04)
    f.use('wood', 0x35403f)
    for (const u of [-0.29, 0.29]) f.box(x + u, lancets.sill, z, 0.05, 2.32, 0.04, 0.004)
    for (const y of [5.4, 6.05, 6.7]) f.box(x, y, z, 1.7, 0.045, 0.035, 0.004)
  }
  for (const e of both) {
    const c = M + e * plainPair.out
    for (const s of both) {
      const x = c + (s * (plainPair.w + plainPair.gap)) / 2
      casement(
        f,
        x,
        plainPair.y + 0.03,
        plainPair.w - 0.02,
        plainPair.h - 0.05,
        south - 0.085,
        1,
        0x2b2522,
        false,
      )
      f.use('limewash', lime)
      f.box(x, plainPair.y - 0.03, south - 0.02, plainPair.w + 0.04, 0.06, 0.09, 0.01)
    }
    // A bead runs over the pair and down its outer side.
    const w = 2 * plainPair.w + plainPair.gap + 0.34
    f.use('limewash', lime, 0.98)
    f.box(c, plainPair.y + plainPair.h + 0.2, south + 0.01, w, 0.03, 0.035, 0.006)
    for (const s of both)
      f.box(
        c + (s * (w - 0.03)) / 2,
        plainPair.y - 0.25,
        south + 0.01,
        0.03,
        plainPair.h + 0.45,
        0.035,
        0.006,
      )
    // Brackets of plaster stalactites carry the bow of the shelf.
    bracket(f, M + e * 1.235)
    f.use('limewash', lime)
    f.box(M + e * 1.2, 0, south - 0.01, 0.25, 2.85, 0.05, 0.008)
  }
  f.box(M, 3.52, south + 0.003, 2.14, 0.02, 0.026, 0.008)
  f.use('stone', 0xd2ccbf)
  f.box(M, -0.06, south + 0.42, 3.3, 0.13, 0.95, 0.02)
  cordMat(f, M, south + 0.42, 1.65, 0.62)
}
// Mat of cords laid aslant, pale over a dark ground, bound at the edge (A47101S).
function cordMat(f: Form, x: number, z: number, w: number, d: number, y = 0.07) {
  const pitch = 0.06,
    lean = 1.15
  f.use('weave', 0x35312a)
  f.box(x, y, z, w, 0.011, d, 0.002)
  f.use('weave', 0xaaa493)
  for (const e of both) {
    f.box(x, y, z + (e * d) / 2, w + 0.02, 0.016, 0.018, 0.005)
    f.box(x + (e * w) / 2, y, z, 0.018, 0.016, d, 0.005)
  }
  // Each cord runs from the front edge to the back in a long bow, cut at the sides.
  for (let k = -Math.ceil((lean + 0.2) / pitch); k * pitch < w; k++) {
    const sway = 0.012 * (f.random() - 0.5)
    f.use('plaster', 0xb3ada0, f.vary(0.08))
    const line: XYZ[] = []
    const run = (t: number) => k * pitch + lean * t + 0.16 * (w / 1.65) * Math.sin(Math.PI * t)
    for (let i = 0; i <= 24; i++) {
      const t = i / 24,
        // A cord that leaves the mat within this piece goes right up to its binding.
        from = run(Math.max(0, t - 1 / 24)),
        to = run(Math.min(1, t + 1 / 24)),
        u = Math.min(w, Math.max(0, run(t)))
      if (to > 0 && from < w)
        line.push([x - w / 2 + u, y + 0.0095, z + d / 2 - d * t + sway * Math.sin(5 * t)])
    }
    if (line.length < 2) continue
    f.tube(line, 0.0065, 5)
  }
}
// Bracket of A47101S and A48006S: two cheeks cut to a quarter curve, and between
// them seventeen rolls that hang one over the other. A cove and a slab end it.
function bracket(f: Form, x: number) {
  const w = 0.25,
    cheek = 0.026,
    n = 17,
    [y0, y1] = [3.02, 4.2],
    out = (t: number) => 0.1 + 0.86 * t ** 2.9,
    y = (t: number) => y0 + (y1 - y0) * t
  f.use('limewash', lime)
  const curve: number[][] = []
  for (let i = 0; i <= 20; i++) curve.push([out(i / 20), y(i / 20)])
  f.at(x, 0, south, 90, () => {
    // Out of the wall is now along x.
    const cut = (grow: number) => [[-0.02, y0], ...curve.map(([d, v]) => [d + grow, v]), [-0.02, y1]]
    for (const e of both) f.slab(cut(0.022), e * (w / 2 - cheek / 2) - cheek / 2, cheek, [], true)
    f.slab(cut(-0.012), -w / 2 + cheek, w - 2 * cheek)
  })
  const long = w / 2 - cheek - 0.002
  for (let i = 0; i < n; i++) {
    // Drawn by hand, so none is quite level.
    const lean = 0.009 * (f.random() - 0.5)
    const t = (i + 0.62) / n,
      d = out(t) + 0.004,
      slope = Math.atan2(out(t + 0.02) - out(t - 0.02), y(t + 0.02) - y(t - 0.02)),
      r = Math.min(0.046, ((y1 - y0) / n / Math.cos(slope)) * 0.46)
    // Full below and flattened above, as wet plaster hangs.
    const roll: P2[] = []
    for (let k = 0; k <= 9; k++) {
      const a = -Math.PI * 0.62 + (k / 9) * Math.PI * 1.1
      roll.push([Math.cos(a) * r * 0.62, Math.sin(a) * r * (a < 0 ? 0.8 : 1.15)])
    }
    const at = ([o, v]: P2, side: number): XYZ => [
      x + side * long,
      y(t) + side * lean + v * Math.cos(slope) - o * Math.sin(slope),
      south + d + o * Math.cos(slope) + v * Math.sin(slope),
    ]
    for (let k = 1; k < roll.length; k++)
      f.quad(at(roll[k - 1], -1), at(roll[k - 1], 1), at(roll[k], 1), at(roll[k], -1))
  }
  // Slab, cove, slab.
  const foot: P2[] = [
    [0.15, 3.02],
    [0.15, 2.995],
    [0.142, 2.988],
  ]
  for (let i = 0; i <= 6; i++)
    foot.push([0.135 - 0.06 * Math.sin((i / 6) * Math.PI * 0.5), 2.982 - 0.11 * (i / 6)])
  foot.push([0.09, 2.866], [0.095, 2.85], [0.095, 2.832], [-0.02, 2.832], [-0.02, 3.02])
  f.at(x, 0, south, 90, () =>
    f.slab(
      foot.map((p) => [...p]),
      -w / 2 - 0.012,
      w + 0.024,
      [],
      true,
    ),
  )
}

// Young date palms along Tunisia's front (A45444S), and creepers.
function palm(f: Form, x: number, z: number, h: number) {
  const n = 19
  f.use('wood', 0x4b3c2b)
  f.lathe(
    x,
    z,
    [
      [0, 0.07],
      [0.08, 0.075],
      [0.2, 0.05],
      [0.3, 0.015],
    ],
    10,
    0.12,
    5,
  )
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.5 * f.random(),
      lift = 1 - 0.46 * (i / n) + 0.12 * f.random(),
      long = h * (0.85 + 0.3 * f.random())
    // The stalk rises, then bends under its own weight.
    const stalk: XYZ[] = []
    const m = 12
    for (let k = 0; k <= m; k++) {
      const t = k / m,
        d = long * t * (1 - lift * 0.55) * (0.75 + 0.25 * t),
        y = 0.1 + long * (lift * 1.05 * t - (0.32 + 0.3 * (1 - lift)) * t * t)
      stalk.push([x + d * Math.sin(a), Math.max(0.03, y), z + d * Math.cos(a)])
    }
    if (stalk.some((p) => p[2] < south + 0.04))
      for (const p of stalk) (p as [number, number, number])[2] = Math.max(south + 0.05, p[2])
    f.use('leaf', 0x7d8a55, f.vary(0.1))
    f.tube(stalk, (t) => 0.014 * (1.15 - t), 5)
    const side: XYZ = [Math.cos(a), 0, -Math.sin(a)]
    const pairs = 34
    for (let k = 4; k < pairs; k++) {
      const t = k / pairs,
        s = t * m,
        i0 = Math.min(m - 1, Math.floor(s)),
        q = s - i0,
        p = stalk[i0].map((v, j) => v + (stalk[i0 + 1][j] - v) * q),
        d = stalk[i0 + 1].map((v, j) => v - stalk[i0][j]),
        dl = Math.hypot(d[0], d[1], d[2])
      const len = h * 0.3 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7
      for (const e of both) {
        f.use('leaf', [0x6f8050, 0x5d7046, 0x7f8d5e, 0x68774c][Math.floor(f.random() * 4)], f.vary(0.22))
        const w = 0.011,
          fold = 0.28 + 0.12 * f.random(),
          fwd = 0.75 + 0.25 * f.random()
        const tip: XYZ = [
          p[0] + len * (e * side[0] * 0.72 + (d[0] / dl) * fwd * 0.62),
          p[1] + len * ((d[1] / dl) * 0.5 + fold - 0.12 * f.random()),
          Math.max(south + 0.02, p[2] + len * (e * side[2] * 0.72 + (d[2] / dl) * fwd * 0.62)),
        ]
        const mid = [0, 1, 2].map((j) => p[j] + (tip[j] - p[j]) * 0.45)
        const u: XYZ = [(d[0] / dl) * w, (d[1] / dl) * w, (d[2] / dl) * w]
        const base = p as unknown as XYZ
        f.tri(base, [mid[0] + u[0], mid[1] + u[1], mid[2] + u[2]], tip)
        f.tri(base, tip, [mid[0] - u[0], mid[1] - u[1], mid[2] - u[2]])
      }
    }
  }
}
// Low wire hoops before the planted strip (A48005S, A48006S).
function hoops(f: Form, x0: number, x1: number, z: number) {
  const metal = () => f.use('metal', 0x5b5f58)
  const n = Math.round((x1 - x0) / 0.11),
    w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w
    metal()
    for (const e of both)
      f.bar(
        [x - e * 1.5 * w, 0.02, z + e * 0.004],
        [x + e * 1.5 * w, 0.36, z + e * 0.004],
        0.0055,
        0.0055,
      )
    const line: XYZ[] = []
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI
      line.push([x + 0.85 * w * Math.cos(a), 0.37 + 0.075 * Math.sin(a), z])
    }
    f.tube(line, 0.004, 4)
  }
  metal()
  for (const y of [0.1, 0.37]) f.bar([x0, y, z], [x1, y, z], 0.007, 0.007)
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.7)))
    f.box(x, 0, z - 0.012, 0.03, 0.47, 0.03, 0.004)
}

// Folding chair of the park: two crossed iron frames, slats of varnished beech.
function foldingChair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, 0, z, bearing, () => {
    f.use('metal', 0x5d4a3c)
    for (const e of both) {
      f.tube(
        [
          [e * 0.19, 0.01, 0.22],
          [e * 0.19, 0.43, -0.13],
          [e * 0.185, 0.6, -0.2],
          [e * 0.18, 0.88, -0.25],
        ],
        0.0075,
        6,
      )
      f.tube(
        [
          [e * 0.17, 0.01, -0.25],
          [e * 0.17, 0.43, 0.17],
        ],
        0.0075,
        6,
      )
    }
    for (const [y, d] of [
      [0.1, 0.145],
      [0.1, -0.18],
    ])
      f.bar([-0.18, y, d], [0.18, y, d], 0.011, 0.011)
    for (let i = 0; i < 6; i++) {
      f.use('wood', 0x9c7a54, f.vary(0.12))
      f.box(0, 0.435, 0.17 - i * 0.062, 0.42, 0.016, 0.052, 0.004)
    }
    for (const [y, d] of [
      [0.785, -0.226],
      [0.858, -0.24],
    ]) {
      f.use('wood', 0x9c7a54, f.vary(0.12))
      f.at(0, y, d, 0, () => f.box(0, 0, 0, 0.42, 0.047, 0.014, 0.004), -0.16)
    }
  })
}
export const maghrebFrame = () =>
  new Matrix4().makeRotationY((-maghreb.bearing * Math.PI) / 180).setPosition(maghreb.x, 0, maghreb.z)
export function maghrebPavilion() {
  const f = new Form(142)
  frontWall(f)
  plainWalls(f)
  roofs(f)
  tunisia(f)
  barriers(f)
  for (const bed of palmBeds) strip(f, bed)
  algeria(f)
  algeriaHall(f)
  hallWindows(f)
  morocco(f)
  for (const x of [columns[0] - 1.9, columns[5] + 0.9])
    hoops(f, x - (x > A ? 0 : 0.9), x + (x > A ? 6.5 : 1.2), south + 0.95)
  hoops(f, M + 2, east - 0.2, south + 0.95)
  // Iron chairs of the park, where the plates show them.
  for (const [x, z, turn] of [
    [M - 1.4, south + 0.6, 5],
    [97.6, 6.1, 200],
    [98.3, 5.4, 250],
    [97.1, 5.2, 120],
    [98.9, 6.2, 310],
    // Round the lamp in A45444S, and along the wall of West Africa behind it.
    [67.9, 9.3, 262],
    [68.45, 9.05, 12],
    [65.2, 8.65, 350],
    [68.6, 9.45, 165],
    [56.7, 9.75, 275],
    [69.4, 9.9, 95],
    [65.8, 9.8, 280],
    [66.3, 9.35, 150],
    [40.3, 5.95, 86],
    [39.6, 4.6, 92],
    [39.8, 3.9, 85],
    [43.9, 7.6, 120],
  ])
    foldingChair(f, x, z, turn)
  candelabrum(f, lampPost[0], lampPost[1], 4.95)
  return f
}
export function maghrebGreen() {
  const f = new Form(143)
  for (const [x, h] of [
    [T - 7.35, 1.35],
    [T - 3.74, 1.5],
    [T + 2.1, 1.65],
    [T + 6.1, 1.6],
  ])
    palm(f, x, south + 0.45, h)
  const bow = (c: number, half: number, flat: number, out: number) => (x: number) =>
    flat +
    Math.max(0, out - flat) *
      Math.sqrt(Math.max(0, 1 - 0.8 * ((x - c) / half) ** 2)) *
      (Math.abs(x - c) < half ? 1 : 0)
  // Thin enough to read the name through it, as in A47100. It was fuller in June (A45444S).
  creeper(
    f,
    [
      { from: T - 0.6, to: T - 1.3, spread: 1.9, shoots: 44, drop: 1.6 },
      { from: T + 1.2, to: T + 0.75, spread: 1.5, shoots: 46, drop: 1.4 },
      { from: T + 2.7, to: T + 2.4, spread: 0.7, shoots: 12, drop: 1.7 },
    ],
    4.56,
    4.24,
    south,
    bow(T, 1.75, 0.78, 1.15),
  )
  creeper(
    f,
    [
      { from: M - 1.6, to: M - 1.3, spread: 0.8, shoots: 9, drop: 0.45 },
      { from: M + 0.4, to: M + 0.7, spread: 0.9, shoots: 20, drop: 0.85 },
      { from: M + 2.3, to: M + 2.6, spread: 1.2, shoots: 18, drop: 0.6 },
    ],
    4.8,
    4.37,
    south,
    bow(M, 1.95, 0.82, 1.2),
  )
  return f
}
// Pictures copied from the plates, hung on the walls above.
export function maghrebTiles() {
  const glaze = { glaze: true }
  const shape = (w: number, h: number, hx: number, hy: number): [number, number][] => [
    [-w, 0],
    [-hx, 0],
    [-hx, hy],
    [hx, hy],
    [hx, 0],
    [w, 0],
    [w, h],
    [-w, h],
  ]
  painting('tunis-door', shape(1.3, 3.94, 1.08, 3.2), T, 0.035, south + 0.012, {
    tone: 0x3c4152,
    ...glaze,
  })
  // Round both openings of a window, as one ring with a bridge.
  const [[a, b], [c, d]] = tiled.holes,
    w = tiled.w / 2,
    [lo, hi] = [tiled.low, tiled.high]
  const pane: [number, number][] = [
    [-w, 0],
    [w, 0],
    [w, tiled.h],
    [0, tiled.h],
    [0, hi],
    [c, hi],
    [d, hi],
    [d, lo],
    [c, lo],
    [c, hi - 0.001],
    [0, hi - 0.001],
    [0, hi - 0.002],
    [b, hi - 0.002],
    [b, lo],
    [a, lo],
    [a, hi],
    [-0.001, hi],
    [-0.001, tiled.h],
    [-w, tiled.h],
  ]
  for (const e of both)
    painting('tunis-window', pane, T + e * tiled.out, tiled.y, south + 0.012, {
      tone: 0x3c4152,
      ...glaze,
    })
  morocSheets()
  tunisTiles()
  algeriaPictures()
  // Bands of Algeria's tiles.
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const quad = (at: (u: number, v: number) => XYZ, u0: number, u1: number, v0: number, v1: number) => {
    const k = p.length / 3
    for (const [u, v] of [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ]) {
      p.push(...at(u, v))
      // Whole tiles start from the lower left of each strip.
      uv.push((u - u0) / tilePitch, (v - v0) / tilePitch)
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const { z, half, foot, band } = porch,
    front = z + half + 0.012,
    h = tilePitch / 2
  const river = (u: number, v: number): XYZ => [u, v, front]
  quad(river, porchEnds[0], porchEnds[1], band[0], band[1])
  columns.forEach((x, i) => {
    const o = i === 0 ? -0.13 : i === 5 ? 0.13 : 0
    // Round the corner the pilaster stands at the very edge.
    quad(river, x + o * 0 - h, x + o * 0 + h, foot + 0.02, band[0])
  })
  for (const [x, s] of [
    [porchEnds[0] - 0.012, -1],
    [porchEnds[1] + 0.012, 1],
  ] as const) {
    const end = (u: number, v: number): XYZ => [x, v, s < 0 ? south + u : z + half - u]
    const long = z + half - south
    quad(end, 0, long, band[0], band[1])
    const c = s < 0 ? long - half : half
    quad(end, c - h, c + h, foot + 0.02, band[0])
  }
  paper('algerie-tile', p, uv, index, { tone: 0x4a3a36, ...glaze })
}

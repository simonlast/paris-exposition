// The brick shops west of the avenue. The end pavilion follows A45551, A45506
// and A47963, where its tablet reads GRAN…: the letter pitch fits "Grande
// Tuilerie", a guess. The bays behind it repeat the one seen in A45506 over
// Copenhagen's wall. Doors, backs and the wall's far side are estimated.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Place } from '../../world/model.ts'
import { both, box, group, groundForm, relief } from '../../kit/kit.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { fuse, hedge, painted, planting, slab, turned } from '../../kit/southKit.ts'
import { mix } from './plumet.ts'
import { words } from './gardenPavilions.ts'
import { faience, shops, walk } from './brickSites.ts'
import { sheeted } from './sheeted.ts'
import atlas from './brickAtlas.json' with { type: 'json' }

export const surface = 'patterned brick'
const { floor, bank } = walk
const timber = 0x9c7048,
  stone = 0xd2c9b6,
  black = 0x34302c,
  white = 0xf0eeea
// Each drawing in metres: width, foot and head.
const sheets = { pavilion: [4.6, 2.15, 9.12], bay: [7, 1, 7.1] } as const

const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('boutique-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// Part of a drawing from u0 to u1 and y0 to y1, set down with u0 at x.
function part(
  name: keyof typeof atlas,
  x: number,
  u0: number,
  u1: number,
  y0: number,
  y1: number,
  turn = false,
) {
  const [w, low, high] = sheets[name],
    [a, b, c, d] = atlas[name]
  const g = new T.PlaneGeometry(u1 - u0, y1 - y0).translate(x + (u1 - u0) / 2, (y0 + y1) / 2, 0)
  const { uv } = g.attributes
  for (let i = 0; i < 4; i++) {
    const right = uv.getX(i) > 0.5 !== turn,
      up = uv.getY(i) > 0.5
    uv.setXY(
      i,
      a + ((right ? u1 : u0) / w) * (c - a),
      b + (((up ? y1 : y0) - low) / (high - low)) * (d - b),
    )
  }
  return g
}
function brick(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)
  g.name = surface
  return g
}

const door = 2.35
function endWall() {
  const w = shops.half
  return brick([
    part('pavilion', -w, 0, w - door, 2.15, 9.12),
    part('pavilion', door, 0, w - door, 2.15, 9.12, true),
    part('pavilion', -door, w - door, w, 5.5, 9.12),
    part('pavilion', 0, w - door, w, 5.5, 9.12, true),
  ])
}
// Timber screen: a lattice transom over glazed leaves.
function screen(half: number, head: number, rail: number, foot: number, panes: number, leaves: number) {
  const parts = [
    slab(0, foot, -0.3, 2 * half, head - foot, 0.03, (x, y) =>
      mix(0x1b1d1f, 0x4a5054, 0.16 * (y - foot) + 0.05 * Math.sin(3 * x)),
    ),
    slab(0, rail - 0.06, -0.22, 2 * half, 0.13, 0.12, timber),
    slab(0, head - 0.05, -0.24, 2 * half, 0.05, 0.1, timber),
  ]
  for (const i of both)
    parts.push(slab(i * (half - 0.03), foot, -0.15, 0.06, head - foot, 0.34, 0x8d6338))
  for (let i = 1; i < panes; i++)
    parts.push(slab(half * ((2 * i) / panes - 1), rail, -0.25, 0.028, head - rail, 0.04, timber))
  for (const k of [1, 2])
    parts.push(slab(0, rail + ((head - rail) * k) / 3, -0.25, 2 * half, 0.028, 0.04, timber))
  const w = (2 * half) / leaves
  for (let i = 0; i < leaves; i++) {
    const x = (i + 0.5) * w - half
    for (const s of both)
      parts.push(slab(x + s * (w / 2 - 0.07), foot, -0.22, 0.11, rail - foot, 0.07, timber))
    parts.push(
      slab(x, foot, -0.22, w - 0.1, 0.28, 0.07, timber),
      slab(x + (i % 2 ? -1 : 1) * (w / 2 - 0.1), foot + 1, -0.16, 0.03, 0.16, 0.06, 0x3b352e),
    )
  }
  return fuse(...parts)
}
const lintel = () => fuse(slab(0, 5.5, -0.18, 2 * door, 0.02, 0.36, 0x6f5232))
const name = () => fuse(...words('GRANDE TUILERIE', 0, 7.37, 4.36, 0.28, 0.05, 0xe9dcc0))
function plinth() {
  const w = shops.half - door
  return fuse(
    slab(0, floor, 0.02, w, 2.15 - floor, 0.06, black),
    slab(0, floor, 0.62, w + 0.25, 0.36, 0.9, 0x3b3834),
    slab(0, floor + 0.3, 0.62, w + 0.12, 0.08, 0.78, 0x2c241c),
  )
}
const foot = () => slab(0, 0, 0.02, shops.half - door, 2.15, 0.06, black)
// Stepped brick cornice round a block of the given half sizes.
function cornice(w: number, d: number, y: number, k: number) {
  const parts: T.BufferGeometry[] = []
  const ring = (p: number, foot: number, h: number, tone: number) =>
    parts.push(slab(0, y + foot * k, 0, 2 * (w + p * k), h * k, 2 * (d + p * k), tone))
  ring(0.05, 0, 0.14, 0x55432f)
  ring(0.18, 0.14, 0.08, 0x8a6a45)
  ring(0.32, 0.22, 0.08, 0x4b3a2a)
  ring(0.45, 0.3, 0.09, 0x7a5d3d)
  ring(0.62, 0.39, 0.36, 0xcbbd9f)
  ring(0.66, 0.75, 0.05, 0x8b7f69)
  return fuse(...parts)
}
const baluster = () =>
  turned(
    [
      [0.09, 0],
      [0.09, 0.05],
      [0.05, 0.1],
      [0.095, 0.26],
      [0.075, 0.38],
      [0.045, 0.5],
      [0.08, 0.55],
      [0.08, 0.6],
    ],
    9,
    stone,
  )

function bayWall() {
  const y = floor + 0.25
  return brick([
    part('bay', -3.5, 0, 1.05, y, 7.1),
    part('bay', 2.45, 5.95, 7, y, 7.1),
    part('bay', -0.28, 3.22, 3.78, y, 5.17),
    part('bay', -2.45, 1.05, 5.95, 5.17, 7.1),
  ])
}
function blind(drop: number) {
  // Ochre roller blind behind the glass, as in A45506.
  return painted(new T.PlaneGeometry(2.02, drop).translate(0, 3.7 - drop / 2, -0.27), (_x, y) =>
    mix(0xb98a4d, 0xd9ac69, 0.5 + 0.5 * Math.sin(9 * y)),
  )
}

function gallery() {
  const { half, south, end, north, bay, z } = shops
  // Local z of a site line.
  const at = (q: number) => q - z
  const mid = (south + end) / 2
  box(0, 0, at(mid), 2 * half - 0.8, 9.1, south - end - 0.8, 0x4d463c)
  box(0, 0, at((end + north) / 2), 2 * half - 0.8, 7.1, end - north - 0.1, 0x4d463c)
  whole('cornice', () => cornice(half, (south - end) / 2, 9.1, 1), 0, 0, at(mid))
  whole('long-cornice', () => cornice(half, (end - north) / 2, 7.08, 0.7), 0, 0, at((end + north) / 2))
  // Grey sheets behind a pale rim. An air photograph of 9 October 1925 (IGN D-117_0035)
  // shows no brown.
  const flat = (w: number, d: number, y: number, m: number, n: number) =>
    sheeted([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], m, n, 0xa3a29d, 41 + n)
  whole('roof', () => flat(half + 0.3, (south - end) / 2 + 0.3, 9.905, 5, 5), 0, 0, at(mid))
  whole(
    'long-roof',
    () => flat(half + 0.15, (end - north) / 2 + 0.1, 7.645, 5, 40),
    0,
    0,
    at((end + north) / 2),
  )
  for (const [x, dz, bearing] of [
    [0, (south - end) / 2, 0],
    [half, 0, 270],
    [-half, 0, 90],
    [0, (end - south) / 2, 180],
  ])
    group(x, 0, at(mid) + dz, bearing, () => {
      whole('end', endWall)
      // The gallery roof meets the north side.
      if (bearing === 180) return void box(0, 7, -0.1, 2 * door, 0.5, 0.1, 0x9b7a4c)
      whole('screen', () => screen(door, 5.5, 3.98, floor + 0.12, 13, 4))
      whole('lintel', lintel)
      if (bearing === 270) whole('name', name, 0, 0, 0.02)
      for (const i of both) {
        const m = (i * (shops.half + door)) / 2
        // No terrace runs along the west side, and no photograph shows it. The black foot of the wall
        // goes on to the ground there, without tubs.
        if (bearing === 90) whole('foot', foot, m)
        else whole('plinth', plinth, m)
        if (bearing !== 90)
          for (let k = -2; k <= 2; k++)
            planting(
              'cone',
              m + k * 0.43,
              floor + 0.34,
              0.62,
              0.42,
              0.5 + 0.11 * ((k * k * 3 + (i > 0 ? 1 : 0)) % 4),
              0.42,
            )
      }
    })
  // Bays from the pavilion north. The rose panels fall on 184.9 + 7k.
  const drops = [2.05, 1.5, 2.05, 0.7, 1.1]
  for (let k = 0; k < 14; k++) {
    const q = at(223.4 - bay * k)
    for (const i of both)
      group(i * half, 0, q, i > 0 ? 270 : 90, () => {
        whole('bay', bayWall)
        box(0, 0, -0.02, bay, floor + 0.25, 0.1, black)
        for (const s of both) {
          whole('window', () => screen(1.085, 5.17, 3.75, floor + 0.2, 6, 2), s * 1.365)
          const drop = drops[(k * 2 + (s > 0 ? 1 : 0) + (i > 0 ? 0 : 3)) % drops.length]
          whole('blind' + drop, () => blind(drop), s * 1.365)
        }
      })
  }
  // A half panel closes the row at each end.
  for (const i of both)
    for (const q of [(end + 226.9) / 2, (north + 128.9) / 2])
      box(i * (half - 0.05), 0, at(q), 0.1, 7.1, q > 200 ? end - 226.9 : 128.9 - north, 0xcbb27f)
  box(0, 0, at(north), 2 * half, 7.1, 0.1, 0xcbb27f)
}

// Middle of the pier at the east end of the balustrade.
const pier = -59.5
function terrace() {
  const { half, x, z, south, north } = shops
  const { west, wall, edge, east, top, tread, rise, count, garden, last, wide } = walk
  const at = (q: number) => q - z,
    lx = (q: number) => q - x
  const outline = (points: [number, number][]) =>
    new T.Shape(points.map(([u, v]) => new T.Vector2(lx(u), -at(v))))
  // Up to the backs of the Danish rooms, and past the northern one out to the wide edge.
  const behindDanes: [number, number][] = [
    [edge, 196.6],
    [-52.05, 196.6],
    [-52.05, 182.2],
    [-52.9, 182.2],
    [-52.9, 163],
    [-52.05, 163],
    [-52.05, wide.end],
    [wide.edge, wide.end],
    [wide.edge, north],
  ]
  // No photograph looks down on the walk. The gravel at its foot goes on over it,
  // up to a stone edge at the head of the steps.
  const strew = (name: string, points: [number, number][]) =>
    groundForm(
      'brick-walk-' + name,
      () => new T.ShapeGeometry(outline(points)).rotateX(-Math.PI / 2).translate(0, floor + 0.006, 0),
      0xcdc8c1,
    )
  strew('north', [
    [wall, north],
    [wall, top - 0.34],
    [east - 0.35, top - 0.34],
    [-52.9, 233.7],
    [-52.9, 218],
    [edge, 218],
    ...behindDanes,
  ])
  strew('south', [
    [x - half, south],
    [x - half, garden - 0.3],
    [west - 0.3, garden - 0.3],
    [west - 0.3, top - 0.34],
    [wall, top - 0.34],
    [wall, south],
  ])
  whole('walk', () => {
    const deck = (points: [number, number][]) =>
      painted(
        new T.ExtrudeGeometry(outline(points), {
          depth: floor,
          bevelEnabled: false,
        }).rotateX(-Math.PI / 2),
        (u, _y, v) =>
          mix(0xc9c0ac, 0xd9d5cd, 0.5 + 0.25 * Math.sin(1.7 * u + 0.6 * v) + 0.25 * Math.sin(2.3 * v)),
      )
    const parts = [
      deck([
        [wall - 0.1, north],
        [wall - 0.1, top],
        [east, top],
        [-52.9, 233.5],
        [-52.9, 218],
        [edge, 218],
        ...behindDanes,
      ]),
      deck([
        [x - half, south - 0.1],
        [x - half, garden - 0.3],
        [west, garden - 0.3],
        [west, south - 0.1],
      ]),
    ]
    for (let i = 1; i < count; i++)
      parts.push(
        slab(
          lx((west + east) / 2),
          0,
          at(top + tread * i - tread / 2),
          east - west,
          floor - rise * i,
          tread,
          0xd4d0c8,
        ),
      )
    // The cheek at the foot of the Studium Louvre.
    const side = new T.Shape(
      [
        [0, 0],
        [1.7, 0],
        [1.7, 0.22],
        [0.3, 1],
        [0, 1],
      ].map(([u, v]) => new T.Vector2(-u, v)),
    )
    parts.push(
      painted(
        new T.ExtrudeGeometry(side, { depth: 0.36, bevelEnabled: false })
          .rotateY(Math.PI / 2)
          .translate(lx(east - 0.1), 0, at(top - 0.1)),
        0xdedbd4,
      ),
    )
    return fuse(...parts)
  })
  // Balustrade and its end pier, at the south edge.
  const y = 1.6,
    v = at(garden - 0.17),
    from = last,
    to = pier - 0.56,
    c = lx((from + to) / 2),
    long = to - from
  whole('parapet', () => {
    const parts: T.BufferGeometry[] = []
    const tone = (s: number) => (u: number, h: number, w: number) =>
      mix(
        0xc9c0ac,
        0xe2dfd8,
        0.5 + 0.25 * Math.sin(2.1 * u + s + 3 * h) + 0.25 * Math.sin(6.3 * h + 1.3 * u + w),
      )
    // Coursed base with open joints, a string course, then the plinth of the rail.
    for (const [low, high, deep, len] of [
      [0, 0.56, 0.4, 0.92],
      [0.565, 1.1, 0.38, 0.78],
      [1.17, 1.6, 0.34, 0.86],
    ]) {
      const n = Math.round(long / len)
      for (let i = 0; i < n; i++)
        parts.push(
          slab(
            c + long * ((i + 0.5) / n - 0.5),
            low,
            v,
            long / n - 0.006,
            high - low,
            deep,
            tone(i * 1.9 + low * 7),
          ),
        )
    }
    parts.push(
      slab(c, 1.1, v, long, 0.07, 0.46, tone(1)),
      slab(c, y, v, long, 0.13, 0.36, tone(2)),
      slab(c, y + 0.73, v, long, 0.05, 0.34, tone(4)),
      slab(c, y + 0.78, v, long + 0.02, 0.09, 0.44, tone(3)),
    )
    // Broad end pier in four courses under a flat cap.
    const p = lx(pier)
    for (const [low, high, w] of [
      [0, 0.56, 1.2],
      [0.565, 1.1, 1.18],
      [1.17, 1.72, 1.12],
      [1.725, 2.3, 1.12],
    ])
      parts.push(slab(p, low, v, w, high - low, 0.62, tone(low * 5)))
    parts.push(slab(p, 1.1, v, 1.26, 0.07, 0.7, tone(5)), slab(p, 2.3, v, 1.2, 0.09, 0.7, tone(6)))
    return fuse(...parts)
  })
  for (let u = from + 0.2; u < to - 0.1; u += 0.27) whole('baluster', baluster, lx(u), y + 0.13, v)
  // Grass falls from the walk to the gardens, outside the Danish rooms.
  const fall = (u: number, q: number) => {
    const t = Math.min(1, Math.max(0, (u - lx(edge)) / bank))
    return floor * (1 - t) + 0.05 * Math.sin(Math.PI * t) * (1 + Math.sin(2.1 * q)) + 0.01
  }
  const wideFall = (u: number, q: number) => fall(lx(edge) + ((u - lx(wide.edge)) * bank) / wide.bank, q)
  for (const [a, b, from, deep, height] of [
    [north, wide.way[0], wide.edge, wide.bank, wideFall],
    [wide.way[1], wide.end, wide.edge, wide.bank, wideFall],
    [199.8, 218, edge, bank, fall],
  ] as const)
    grassPlot(
      'brick-bank-' + a,
      [
        [lx(from), at(a)],
        [lx(from + deep), at(a)],
        [lx(from + deep), at(b)],
        [lx(from), at(b)],
      ],
      height,
      { fine: 0.3 },
    )
  // The way down between the two beds.
  groundForm(
    'brick-walk-way',
    () => {
      const [a, b] = wide.way
      const run = new T.PlaneGeometry(Math.hypot(wide.bank, floor) + 0.02, b - a)
        .rotateX(-Math.PI / 2)
        .rotateZ(-Math.atan2(floor, wide.bank))
      return run.translate(lx(wide.edge + wide.bank / 2), floor / 2 + 0.006, at((a + b) / 2))
    },
    0xcdc8c1,
  )
}

export function brickShops(_p: Place) {
  gallery()
  terrace()
  return true
}

const jar = () => {
  const profile: [number, number][] = []
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    profile.push([0.24 + 0.33 * Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.85 + 0.03 * t, 1.42 * t])
  }
  profile.push([0.35, 1.47], [0.35, 1.52], [0.27, 1.5], [0, 1.44])
  return turned(profile, 30, 0xe6e3dd)
}
function bench() {
  const red = 0x8a4a38,
    parts = [
      slab(0, 0.42, 0.16, 1.9, 0.05, 0.42, red),
      slab(0, 0.88, -0.08, 1.9, 0.07, 0.05, red),
      slab(0, 0.36, -0.08, 1.9, 0.06, 0.05, red),
    ]
  for (let i = 0; i <= 14; i++) parts.push(slab(-0.92 + i * 0.1314, 0.4, -0.08, 0.045, 0.5, 0.03, red))
  for (const i of both)
    for (const z of [-0.08, 0.32]) parts.push(slab(i * 0.92, 0, z, 0.07, z < 0 ? 1 : 0.44, 0.07, red))
  return fuse(...parts)
}
// Ledge along the south wall of Copenhagen's pavilion, from A45551.
export function danishLedge() {
  const front = faience.d / 2
  // Ledge with two jars and a bench between them.
  box(-1.9, 0, front + 0.8, 8.6, floor, 1.6, 0xe2dfd9)
  for (const x of [-5.6, -1.3]) {
    whole('jar', jar, x, floor, front + 0.85)
    planting('ball', x, floor + 1.4, front + 0.85, 0.6, 0.5, 0.6)
  }
  whole('bench', bench, -3.45, floor, front + 0.75)
  hedge(-2.6, 0, front + 1.95, 5.6, 0.62, 0.7)
  hedge(1.9, 0, front + 1.5, 2.6, 1.6, 1.5)
  // Steps from the walk down to the garden, along the ledge.
  for (let i = 0; i < 5; i++) box(-7.1 + i * 0.34, 0, front + 2.5, 0.34, floor - i * 0.15, 1.8, 0xdedbd4)
  box(-6.5, 0, front + 3.5, 1.9, 0.5, 0.25, 0xe2dfd9)
}

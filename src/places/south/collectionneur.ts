// Hôtel du Collectionneur by Patout for Ruhlmann. Dimensions come from the joint
// fit in hotelSites.ts. The front and the avenue side are photographed in
// A45579S, A45494 and A46723S, part of the garden side in A47055S, the west side in
// plate 57 of Ruhlmann's album.
import { chair } from '../../kit/furniture/index.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { solid } from '../../kit/signs/solid.ts'
import { letter } from '../../kit/signs/sticks.ts'
import type { Place } from '../../world/model.ts'
import { bush, turfed } from '../../plants/gardens.ts'
import { backedPane, beam, both, box, drum, finish, group, relief, sized } from '../../kit/kit.ts'
import { clamp, dice, figure, fuse, hedge, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { boudoir } from './boudoir.ts'
import { clear } from './laliqueHall.ts'
import { grandSalon } from './grandSalon.ts'
import {
  bathroom,
  bedroom,
  dining,
  frieze,
  grand,
  janniot,
  moved,
  rise,
  salon,
  scale,
  study,
} from './hotelSites.ts'
import plate from './embrace.json' with { type: 'json' }
import { painting } from '../../kit/paintings.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf3f1eb,
  pale = 0xf9f7f2,
  zinc = 0x8f9292,
  iron = 0x25272a
const { half, front, top, back, round, wing, porch, garden } = salon
const { r } = round
const rad = Math.PI / 180
// The same shape for the other hand.
function mirrored(g: T.BufferGeometry) {
  g.scale(-1, 1, 1)
  const index = g.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    index.setX(i, index.getX(i + 1))
    index.setX(i + 1, a)
  }
  return g
}
const whole = (
  key: string,
  make: () => T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  bearing = 0,
  hand = 1,
) =>
  relief(
    'salon-' + key + (hand < 0 ? '-left' : ''),
    hand < 0 ? () => mirrored(make()) : make,
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
    bearing,
  )

// Rooms cut out of the plain body, as limits in x, y and z.
type Room = [x: number, X: number, y: number, Y: number, z: number, Z: number]
let hollows: Room[] = []
// What is left of a block once the rooms are taken out, as smaller blocks.
function carved(block: Room, rooms: Room[]): Room[] {
  const [room, ...rest] = rooms
  if (!room) return [block]
  if ([0, 2, 4].some((k) => room[k] >= block[k + 1] || room[k + 1] <= block[k]))
    return carved(block, rest)
  const left: Room[] = [],
    core = [...block] as Room
  for (const k of [0, 2, 4]) {
    if (room[k] > core[k]) {
      const part = [...core] as Room
      part[k + 1] = core[k] = room[k]
      left.push(part)
    }
    if (room[k + 1] < core[k + 1]) {
      const part = [...core] as Room
      part[k] = core[k + 1] = room[k + 1]
      left.push(part)
    }
  }
  return left.flatMap((part) => carved(part, rest))
}

// A box between two x and two z limits.
const span = (x: number, X: number, y: number, Y: number, z: number, Z: number, c = white) => {
  if (walls && c === white) {
    for (const [a, A, b, B, d, D] of carved([x, X, y, Y, z, Z], hollows))
      walls.push(new T.BoxGeometry(A - a, B - b, D - d).translate((a + A) / 2, (b + B) / 2, (d + D) / 2))
  } else box((x + X) / 2, y, (z + Z) / 2, X - x, Y - y, Z - z, c)
}
// Single boxes have rolled edges, which show as seams where two meet in one
// plane. While this list is open, white parts join into one plain wall.
let walls: T.BufferGeometry[] | undefined
// White wall in one piece with openings [centre, foot, width, height]. One that
// starts at the wall's foot is a doorway.
function cutWall(
  x: number,
  X: number,
  y: number,
  Y: number,
  z: number,
  depth: number,
  holes: [number, number, number, number][],
) {
  const at = (a: number, b: number) => new T.Vector2(a, b)
  const outline = [at(X, y), at(X, Y), at(x, Y), at(x, y)]
  const cuts: T.Path[] = []
  for (const [c, foot, w, h] of holes) {
    const [a, b] = [Math.max(x + 0.001, c - w / 2), Math.min(X - 0.001, c + w / 2)]
    if (foot > y) cuts.push(new T.Path([at(a, foot), at(b, foot), at(b, foot + h), at(a, foot + h)]))
    else outline.push(at(a, y), at(a, y + h), at(b, y + h), at(b, y))
  }
  const shape = new T.Shape(outline)
  shape.holes = cuts
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, z - depth)
  g.setIndex([...Array(g.attributes.position.count).keys()])
  walls!.push(g)
}
// A fresh coat takes hardly any stain: paint without alpha, see paintedStone.ts. A45579S and
// A45494 show the whole house in one clean white.
function fresh(g: T.BufferGeometry) {
  const c = g.attributes.color
  for (let i = 0; i < c.count; i++) c.setW(i, 0)
  return g
}
function joined(key: string, build: () => void) {
  const parts: T.BufferGeometry[] = (walls = [])
  build()
  walls = undefined
  relief('salon-' + key, () => fresh(painted(mergeGeometries(parts), white)), 0, 0, 0, 1, 1, 1, 0xffffff)
}

// Part of the round front, angles in degrees with 0 at the middle.
const arc = (from: number, to: number, y: number, Y: number, out: number, paint: number, n = 0) =>
  sheet(
    n || Math.max(2, Math.ceil((to - from) / 2.5)),
    1,
    (u, v) => {
      const a = (from + (to - from) * u) * rad
      return [out * Math.sin(a), y + (Y - y) * v, out * Math.cos(a)]
    },
    paint,
  )
// Flat ring between two radii, facing up or down.
const shelf = (from: number, to: number, y: number, inner: number, outer: number, up: boolean) =>
  sheet(
    Math.max(2, Math.ceil((to - from) / 2.5)),
    1,
    (u, v) => {
      const a = (from + (to - from) * u) * rad,
        q = up ? outer + (inner - outer) * v : inner + (outer - inner) * v
      return [q * Math.sin(a), y, q * Math.cos(a)]
    },
    up ? pale : white,
  )
// Upright strip between two radii, facing smaller angles when `low` is set.
const side = (a: number, y: number, Y: number, inner: number, outer: number, low: boolean) =>
  sheet(
    1,
    1,
    (u, v) => {
      const q = low ? inner + (outer - inner) * u : outer + (inner - outer) * u
      return [q * Math.sin(a * rad), y + (Y - y) * v, q * Math.cos(a * rad)]
    },
    white,
  )
const reach = 74
// Edge of the hood over the window at c, as angle and radius. Points gather at the rounded ends.
const swell = (c: number, t: number) => {
  const u = 0.5 - 0.5 * Math.cos(t * Math.PI),
    e = Math.min(u, 1 - u)
  return [(c + (u * 2 - 1) * (round.jamb + 0.6)) * rad, r + 0.27 * Math.sqrt(clamp(e / 0.07))]
}
// Its under side and its top.
const hood = (c: number, y: number, up: boolean) =>
  sheet(
    28,
    1,
    (t, v) => {
      const [a, q] = swell(c, t),
        out = up ? q + (r - q) * v : r + (q - r) * v
      return [out * Math.sin(a), y, out * Math.cos(a)]
    },
    up ? pale : white,
  )
function rotunda() {
  const { turn, open, jamb, sill, head } = round
  const parts: T.BufferGeometry[] = []
  // Plain walls between the windows, then the band under the frieze.
  const runs = [
    [-reach, -turn - jamb],
    [-turn + jamb, -jamb],
    [jamb, turn - jamb],
    [turn + jamb, reach],
  ]
  for (const [a, b] of runs) parts.push(arc(a, b, 0, 5.72, r, white))
  parts.push(
    arc(-reach, reach, 5.72, frieze.foot, r + 0.07, white),
    shelf(-reach, reach, 5.72, r, r + 0.07, false),
  )
  parts.push(shelf(-reach, reach, frieze.foot, r - 0.03, r + 0.07, true))
  for (const c of [-turn, 0, turn]) {
    // Deep reveals, a lintel, and the hood that swells over each window.
    parts.push(
      side(c - open, sill, head, r - 0.24, r + 0.07, false),
      side(c + open, sill, head, r - 0.24, r + 0.07, true),
      arc(c - jamb, c + jamb, 0, sill, r + 0.07, white),
      shelf(c - open, c + open, sill, r - 0.24, r + 0.07, true),
      shelf(c - open, c + open, head, r - 0.24, r + 0.12, false),
      sheet(
        28,
        1,
        (t, v) => {
          const [a, q] = swell(c, t)
          return [q * Math.sin(a), head + 0.23 * v, q * Math.cos(a)]
        },
        white,
      ),
      hood(c, head, false),
      hood(c, head + 0.23, true),
    )
    // Fluted jambs, seven channels each.
    for (const s of both)
      parts.push(
        sheet(
          42,
          1,
          (u, v) => {
            const w = c + s * open + (s > 0 ? u : u - 1) * (jamb - open)
            const q = r + 0.07 - 0.02 * Math.abs(Math.sin(u * 7 * Math.PI)) ** 0.6
            return [q * Math.sin(w * rad), sill + (head - sill) * v, q * Math.cos(w * rad)]
          },
          white,
        ),
        side(c + s * jamb, sill, head, r, r + 0.07, s < 0),
      )
  }
  // Fascia over the frieze, then the shallow stepped roof. The wall behind the
  // panels closes the joints beside them.
  parts.push(
    arc(-reach, reach, frieze.foot - 0.04, frieze.top + 0.04, r - 0.03, white),
    arc(-reach, reach, frieze.top, 8.33, r + 0.07, white),
    shelf(-reach, reach, frieze.top, r - 0.03, r + 0.07, false),
  )
  parts.push(
    arc(-reach, reach, 8.3, 8.36, r + 0.12, pale),
    shelf(-reach, reach, 8.3, r, r + 0.12, false),
  )
  const steps = [
    [r + 0.12, 8.36],
    [3.78, 8.62],
    [3.2, 8.86],
    [2.62, 9.1],
    [2.02, 9.36],
    [1.4, 9.64],
    [0.74, 9.9],
  ]
  steps.forEach(([q, y], i) => {
    const [Q, Y] = steps[i + 1] ?? [0, y]
    parts.push(shelf(-90, 90, y, Q, q, true))
    if (Q) parts.push(arc(-90, 90, y, Y, Q, white, 40))
  })
  return fresh(fuse(...parts))
}

// Joseph Bernard's three panels stand between these strips, see `frieze` in
// hotelSites.ts and sculptureSites.ts.
const strips = () => {
  const parts: T.BufferGeometry[] = []
  for (const c of [-24.2, 24.2])
    parts.push(
      arc(c - 1, c + 1, frieze.foot, frieze.top, r + 0.07, white, 2),
      side(c - 1, frieze.foot, frieze.top, r - 0.03, r + 0.07, true),
      side(c + 1, frieze.foot, frieze.top, r - 0.03, r + 0.07, false),
      // Closes the joint between the strip and the edges of the panels.
      arc(c - 1.9, c + 1.9, frieze.foot, frieze.top, r + 0.04, white, 4),
    )
  return fresh(fuse(...parts))
}

// Tall drawn curtains of thin stuff behind dark frames. A45579S: narrow folds, no two alike, that
// run straight from the rail and lean apart towards the floor. The rail lies in the shade.
const gather = (x: number, y: number) => {
  const fall = clamp((2.6 - y) / 1.8) ** 2
  const at = x * (1 - 0.07 * fall) + 0.03 * fall * (noise(x * 3.1, 7) - 0.5)
  const fold =
    0.5 +
    0.34 * Math.sin(at * 124 + 5.2 * noise(at * 5.3, 2)) +
    0.26 * Math.sin(at * 71 + 4.1 * noise(at * 3.7, 5) + 1)
  const broad = noise(at * 6.5, 11 + 0.12 * y) - 0.5
  return mix(0x5c6672, 0xf0f1f2, clamp(0.24 + 0.46 * fold + 0.5 * broad))
}
function glazing() {
  const { open, sill, head } = round
  const q = r - 0.2
  const cloth = sheet(
    200,
    9,
    (u, v) => {
      const a = (u * 2 - 1) * open * rad
      return [q * Math.sin(a), sill + (head - sill) * v, q * Math.cos(a)]
    },
    (x, y) => mix(gather(x, y), 0x262c34, 0.55 * clamp((y - head + 0.75) / 0.6)),
  )
  cloth.name = 'glazed-salon curtain sheer'
  return cloth
}
function sashes() {
  const { open, sill, head } = round
  const q = r - 0.16,
    parts: T.BufferGeometry[] = []
  for (const s of both) parts.push(arc(s * open - 0.75, s * open + 0.75, sill, head, q, iron, 2))
  for (const [y, h] of [
    [sill, 0.06],
    [2.92, 0.055],
    [head - 0.09, 0.09],
  ])
    parts.push(arc(-open, open, y, y + h, q, iron))
  return fuse(...parts)
}

// Entrance leaf in wrought iron, its scrolls catching the light.
const door = () =>
  sheet(
    40,
    96,
    (u, v) => [(u - 0.5) * 1.02, v * 2.95, 0],
    (x, y) => {
      if (Math.abs(x) > 0.47 || y < 0.07 || y > 2.88 || Math.abs(y - 2.2) < 0.03) return 0x15171a
      if (Math.abs(x) < 0.012) return 0x101114
      const u = Math.abs(x) - 0.24,
        cell = y > 2.2 ? 0.34 : 0.26,
        v = ((((y - 0.1) % cell) + cell) % cell) - cell / 2
      const a = Math.atan2(v, u),
        q = Math.hypot(u, v)
      const line = Math.abs(((((q * 13 - a / 6.283) % 1) + 1) % 1) - 0.5)
      return q < cell * 0.55 && line < 0.16 ? 0x77736a : 0x1e2125
    },
  )
const loop = (x: number, y: number, q: number, arcs = Math.PI * 2, turn = 0) =>
  painted(new T.TorusGeometry(q, 0.011, 5, 30, arcs).rotateZ(turn).translate(x, y, 0), iron)
const balconet = () =>
  fuse(
    slab(0, 0.02, 0, 1.3, 0.022, 0.025, iron),
    slab(0, 0.78, 0, 1.34, 0.03, 0.04, iron),
    ...both.flatMap((s) => [
      slab(s * 0.64, 0, 0, 0.03, 0.8, 0.03, iron),
      slab(s * 0.64, 0.77, -0.13, 0.03, 0.03, 0.26, iron),
      slab(s * 0.32, 0, 0, 0.018, 0.78, 0.018, iron),
      loop(s * 0.48, 0.58, 0.13, 4.6, s > 0 ? -1.4 : 0),
      loop(s * 0.48, 0.24, 0.13, 4.6, s > 0 ? 1.6 : 3),
      loop(s * 0.16, 0.24, 0.13, 4.6, s > 0 ? 0 : -1.4),
      loop(s * 0.16, 0.58, 0.13, 4.6, s > 0 ? 3 : 1.6),
    ]),
  )

// The sculptor's name, cut in thin strokes under the top course. Read from A46723S.
function signature() {
  const right = salon.group.w / 2 - 0.022
  const edges = [
    0, 0.026, 0.03, 0.068, 0.075, 0.11, 0.119, 0.152, 0.162, 0.168, 0.174, 0.217, 0.222, 0.255,
  ]
  const forms = [...'JANNIOT'].flatMap((c, i) =>
    letter(c, right - 0.262 + edges[2 * i], right - 0.262 + edges[2 * i + 1], 0, 0.046, 0.0034),
  )
  return painted(solid(forms, -0.001, 0.0025), 0x97917f)
}

// Roof sign: open letters of thin tube in a wire frame.
function sign() {
  const parts: T.BufferGeometry[] = [],
    grey = 0x6c6c64
  const bar = (x: number, y: number, X: number, Y: number, t: number) => {
    const l = Math.hypot(X - x, Y - y)
    parts.push(
      painted(
        new T.BoxGeometry(l + t, t, 0.018)
          .rotateZ(Math.atan2(Y - y, X - x))
          .translate((x + X) / 2, (y + Y) / 2, 0),
        grey,
      ),
    )
  }
  const w = 4.72
  for (const y of [0, 0.43]) bar(-w / 2, y, w / 2, y, 0.018)
  for (let i = 0; i <= 4; i++) bar((i / 4 - 0.5) * w, -0.42, (i / 4 - 0.5) * w, 0.43, 0.014)
  // Each letter between its own edges, read from A45579S.
  const edges = [
    -2.36, -1.84, -1.7, -1.22, -1.1, -0.63, -0.5, -0.05, 0.02, 0.53, 0.62, 1.1, 1.22, 1.72, 1.85, 2.34,
  ]
  const forms = [...'RUHLMANN'].flatMap((c, i) =>
    letter(c, edges[2 * i], edges[2 * i + 1], 0, 0.43, 0.022),
  )
  parts.push(painted(solid(forms, -0.009, 0.009), grey))
  return fuse(...parts)
}
const notice = () => {
  const roll = dice(77)
  const parts = [
    slab(0, 1.12, 0, 0.62, 0.74, 0.03, 0xedeae3),
    slab(-0.3, 0, 0, 0.03, 1.86, 0.03, 0x6d6d62),
    slab(0.3, 0, 0, 0.03, 1.86, 0.03, 0x6d6d62),
    slab(0, 1.74, 0.017, 0.42, 0.045, 0.004, 0x55514a),
  ]
  for (const s of both)
    for (let i = 0; i < 11; i++)
      parts.push(
        slab(
          s * 0.13,
          1.17 + i * 0.045,
          0.017,
          0.1 + 0.11 * roll(),
          0.016,
          0.004,
          i % 4 ? 0x8a8376 : 0xa0604c,
        ),
      )
  return fuse(...parts)
}
// Two lawns with a path between them that ends before the statue: A47981S on the
// ground, and the same outline in the air photograph. x from the centre line, and
// the z of the fit.
type Line = [number, number][]
const lawns: Line[] = [
  [
    [6.4, 304.2],
    [6.2, 301.4],
    [5.5, 299.2],
    [3.4, 296.2],
    [0.98, 296.35],
    [1.17, 301.5],
    [1.2, 305.8],
    [5.3, 305.8],
    [5.3, 304.2],
  ],
  [
    [-1.2, 305.8],
    [-1.2, 301.52],
    [1.17, 301.5],
    [1.15, 300.93],
    [-0.9, 300.9],
    [-1.15, 296.35],
    [-3.7, 296.5],
    [-4.65, 298.4],
    [-5.9, 301.2],
    [-6.3, 304.2],
    [-5.3, 304.2],
    [-5.3, 305.8],
  ],
]
function turf(line: Line) {
  const g = new T.ExtrudeGeometry(new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z))), {
    depth: 0.02,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2)
  return fuse(painted(g, 0x8a8558))
}

// Room for the boudoir in the body of the house, in this file's coordinates.
export const nook = { x: 6.2, north: 315.42, floor: 0.37, top: 3.79, window: 317.33 }
// The round salon, its gallery and the passage from the avenue door.
const { bay } = dining
const north = grand.z + dining.z,
  south = north + dining.d
// The two west windows, in this file's heights and z.
const westLights = [
  { ...dining.window, from: north + dining.window.from, to: north + dining.window.to },
  { ...bay, from: grand.z + bay.from, to: grand.z + bay.to, transom: 0 },
].map((l) => ({
  ...l,
  sill: grand.y + grand.step + l.sill,
  top: grand.y + grand.step + l.top,
}))
function publicRooms(): Room[] {
  const { a, b, y, z, step, gallery: g, passage: p } = grand
  const foot = y + step - 0.01
  return [
    [-a - 0.31, a + 0.31, y - 0.01, y + 7.7, z - b - 0.45, z + b + 0.05],
    [-g.side - 0.1, g.side + 0.1, foot, y + g.ceiling + 0.05, z + 2.7, z + g.back + 0.12],
    [-g.end - 0.08, g.end + 0.08, foot, y + p.high + 0.05, z + 2.3, z + g.low + 0.1],
    [2.9, p.x, foot, y + p.high + 0.05, z + p.north - 0.06, z + p.south + 0.05],
    [p.x - 0.01, half[3] + 0.01, foot, y + p.door.head, z + p.door.near, z + p.door.far],
    [p.boudoir.from, p.boudoir.to, foot, y + p.boudoir.head, z + p.south, z + p.south + 0.2],
    // Dining room and the end of the gallery before it, with their two windows.
    [dining.x - 0.04, dining.x + dining.w + 0.1, foot, foot + 3.9, north - 0.04, south + 0.35],
    [dining.x - 0.04, -g.end + 0.02, foot, foot + 3.05, south, z + bay.south + 0.1],
    // The bedroom, its window and its opening to the passage.
    [
      bedroom.x - 0.03,
      bedroom.x + bedroom.w + 0.03,
      foot,
      foot + 3.5,
      z + bedroom.z - 0.03,
      z + p.north,
    ],
    [
      bedroom.x + bedroom.w,
      half[3] + 0.01,
      foot + bedroom.window.sill,
      foot + bedroom.window.top,
      z + bedroom.z + bedroom.window.at - bedroom.window.half,
      z + bedroom.z + bedroom.window.at + bedroom.window.half,
    ],
    // The bathroom, down to the bottom of its bath, open to the gallery over a kerb.
    [
      bathroom.x - bathroom.w - 0.04,
      bathroom.x + 0.04,
      foot - 0.34,
      foot + 3.05,
      z + g.low - 0.1,
      z + bathroom.z,
    ],
    // The study and its broad opening.
    [study.x - study.wide - 0.05, study.x + 0.04, foot, foot + 3.2, z + 7.0, z + study.z],
    [study.x - study.wide - 0.05, -g.side, foot, foot + 3.05, z + g.low - 0.1, z + 7.1],
    ...westLights.map(({ from, to, sill, top }): Room => [
      -half[3] - 0.01,
      dining.x,
      sill,
      top,
      from,
      to,
    ]),
  ]
}
function masses() {
  hollows = publicRooms()
  const [t1, t2, t3, t4] = top,
    [w1, w2, w3, w4] = half,
    [f1, f2, f3, f4] = front
  // Body behind the porches, then each tier set in from the one below.
  span(-w4, nook.x, 0, t4, f2, back)
  // The south-east corner is hollow: Ruhlmann's boudoir stands behind its window.
  span(nook.x, w4, 0, nook.floor, f2, back)
  span(nook.x, w4, nook.top, t4, f2, back)
  span(nook.x, w4, nook.floor, nook.top, f2, nook.north)
  span(nook.x, w4, nook.floor, nook.top, back - 0.035, back)
  span(w4 - 0.15, w4, nook.floor, nook.top, nook.north, nook.window - 0.6)
  span(w4 - 0.15, w4, nook.floor, nook.top, nook.window + 0.6, back)
  span(w4 - 0.15, w4, nook.floor, 0.5, nook.window - 0.6, nook.window + 0.6)
  span(w4 - 0.15, w4, 3.46, nook.top, nook.window - 0.6, nook.window + 0.6)
  span(-w3, w3, t4, t3, f2, back)
  span(-w2, w2, 0, t2, f2, back)
  span(-w1, w1, t2, t1, f1, 317.72)
  for (const s of both) {
    const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
    span(...q(wing, w4), 0, t4, f3, f2)
    span(...q(wing, w3), t4 - 0.05, t3, f3, f2)
    span(...q(porch, w4), 3.96, t4, f4, f3)
    // Slab canopy, carried back along the side of the house.
    span(...q(porch - 0.3, w4 + 0.3), 3.76, 3.96, f4 - 0.3, f3, pale)
    span(...q(w4, w4 + 0.3), 3.76, 3.96, f3, back, pale)
    // Porch floor, breast wall and the block standing forward of it.
    span(...q(porch - 0.2, w4), 0, 0.5, f4, f3)
    span(...q(porch - 0.2, w4), 0.5, 1.38, f4, f4 + 0.47)
    span(...q(5.45, 7.24), 0, 1.38, 305.6, f4)
    span(...q(5.41, 7.28), 1.38, 1.42, 305.56, f4 + 0.5, pale)
    for (const x of [8.68, 7.3, 5.9])
      walls!.push(new T.CylinderGeometry(0.236, 0.236, 2.38, 28, 1).translate(s * x, 2.57, f4 + 0.24))
    // Thin copings, dark along their shadow line.
    const lip = (x: number, X: number, y: number, z: number, Z: number) => {
      span(...q(x, X), y, y + 0.035, z, Z, zinc)
      span(...q(x, X), y + 0.035, y + 0.06, z - 0.015, Z, pale)
    }
    lip(porch - 0.03, w4 + 0.04, t4, f4 - 0.04, f4 + 0.2)
    lip(w4 - 0.2, w4 + 0.04, t4, f4, back)
    lip(wing - 0.03, w3 + 0.04, t3, f3 - 0.04, f3 + 0.2)
    lip(w3 - 0.2, w3 + 0.04, t3, f3, back)
    lip(3.6, w2 + 0.04, t2, f2 - 0.04, f2 + 0.2)
    lip(w2 - 0.2, w2 + 0.04, t2, f2, back)
    lip(0, w1 + 0.04, t1, f1 - 0.04, f1 + 0.2)
    lip(w1 - 0.2, w1 + 0.04, t1, f1, 317.72)
  }
  // Ledge the round windows stand on.
  span(-porch, porch, 0, round.sill - 0.005, 306.72, f2, white)
  hollows = []
  // The salon's hollow is square and the drum round: this closes the corner between them.
  for (const s of both) span(s > 0 ? 3.78 : -4.2, s > 0 ? 4.2 : -3.78, 0, t2, f2, f2 + 0.16)
}
// The garden front, from A47058S, A47057S and a front view in La Construction
// moderne of 3 January 1926. Tiers climb from a low wall with slit windows to a
// broad dark window half hidden by the entrance block.
const crest = (x: number, X: number, y: number, z: number) => {
  span(x, X, y, y + 0.022, z - 0.3, z + 0.035, zinc)
}
// Projecting ledge, thin at its edge and thicker towards the wall. It runs out
// from x 0 over a wall of the given length, and ends beyond it.
function ledge(long: number, deep: number, inner = false) {
  const out = 0.3,
    high = 0.2,
    lip = 0.045
  const a = inner ? -0.3 : 0,
    b = long + out
  // Plan of the wall and of the edge, turned round the free corners.
  const wall: [number, number][] = [
    [0, -deep],
    [0, 0],
    [long, 0],
    [long, -deep],
  ]
  const edge: [number, number][] = [
    [a, -deep],
    [a, out],
    [b, out],
    [b, -deep],
  ]
  const parts: T.BufferGeometry[] = []
  const face = (p: V3, q: V3, P: V3, Q: V3) =>
    parts.push(sheet(1, 1, (u, v) => p.map((_, i) => (v ? (u ? Q : P) : u ? q : p)[i]) as V3, pale))
  for (let i = 0; i < 3; i++) {
    const [w, W] = [wall[i], wall[i + 1]],
      [e, E] = [edge[i], edge[i + 1]]
    face([w[0], 0, w[1]], [W[0], 0, W[1]], [e[0], high - lip, e[1]], [E[0], high - lip, E[1]])
    face([e[0], high - lip, e[1]], [E[0], high - lip, E[1]], [e[0], high, e[1]], [E[0], high, E[1]])
  }
  face([a, high, out], [b, high, out], [a, high, -deep], [b, high, -deep])
  return fuse(...parts)
}
// A curtained light let into the wall, with the wall's own depth round it.
function light(x: number, y: number, z: number, w: number, h: number) {
  box(x, y, z - 0.16, w, h, 0.02, iron)
  relief('salon-net', net, x, y + 0.02, z - 0.13, (w - 0.03) / 1.02, (h - 0.04) / 2.82, 1, 0xffffff)
}
// Wall from x to X and y to Y with upright openings [centre, foot, width, height].
function pierced(
  x: number,
  X: number,
  y: number,
  Y: number,
  z: number,
  holes: [number, number, number, number][],
) {
  cutWall(x, X, y, Y, z, 0.22, holes)
  for (const [c, foot, w, h] of holes) light(c, foot, z, w, h)
}
const upper = { z: 320.62, top: 6.71, glass: [-2.96, 2.97, 3.0, 6.03] } as const
function gardenSide() {
  const [[w2, z2], [w1, z1], [w0, z0]] = garden
  const slits = [3.8, 4.3, 4.79, 5.29]
  for (const s of both) {
    const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
    // Outer bay. Only the west one has its tall window, as on the plan.
    // The study's windows are open to its own nets.
    if (s < 0) cutWall(-w2, 0.2 - w1, 0, 3.78, z2, 0.17, [[-6.76, 1.13, 0.7, 2.39]])
    else pierced(...q(w1 - 0.2, w2), 0, 3.78, z2, [])
    span(...q(w1 - 0.2, w2), 3.95, 5.07, back - 0.2, z2)
    // On the east side it stops at the boudoir's chimney wall.
    if (s > 0) span(w2 - 0.22, w2, 0, 3.78, back - 0.03, z2)
    else {
      // Its second window looks west, as on the plan; its height is that of the first.
      const [near, far] = study.window.west.map((v) => grand.z + study.z - v).reverse()
      span(-w2, 0.17 - w2, 0, 1.13, back - 0.1, z2)
      span(-w2, 0.17 - w2, 3.52, 3.78, back - 0.1, z2)
      span(-w2, 0.17 - w2, 1.13, 3.52, back - 0.1, near)
      span(-w2, 0.17 - w2, 1.13, 3.52, far, z2)
    }
    whole('ledge-outer', () => ledge(w2 - w1 + 0.2, 0.42), s * (w1 - 0.2), 3.77, z2, 0, s)
    crest(...q(w1 - 0.2, w2 + 0.03), 5.07, z2)
    // Low wall with four slits, its parapet stepping down before the tower.
    const holes = slits.map((x): [number, number, number, number] => [s * x, 1.17, 0.253, 1.1])
    // Thin before the bathroom. Study and bathroom hang their own nets behind the slits.
    if (s > 0) cutWall(w0 - 0.1, w1, 0, 3.04, z1, 0.08, holes)
    else cutWall(-w1, 0.1 - w0, 0, 3.04, z1, 0.17, holes)
    box(s * 4.54, 1.1, z1 + 0.02, 1.96, 0.045, 0.07, pale)
    span(...q(w0 - 0.1, 3.18), 3.0, 3.44, z1 - 0.22, z1)
    crest(...q(w0 - 0.1, 3.2), 3.44, z1)
    span(...q(3.0, 3.18), 3.0, 3.44, upper.z, z1 - 0.2)
    crest(...q(3.18, 4.56), 3.04, z1)
    // On the east side the bathroom's coffered ceiling reaches a little way under this
    // roof and under the block beside it. `clear` and `over` are its edge and its top.
    const clear = s > 0 ? grand.z + bathroom.z - bathroom.cove.z + 0.03 : upper.z - 0.1,
      over = s > 0 ? 3.41 : 3.0
    span(...q(w0 - 0.1, 4.6), 2.86, 2.98, clear, z1 - 0.2, 0xb9b5a8)
    if (s > 0) span(w0 - 0.1, 4.6, over, over + 0.02, upper.z - 0.1, clear + 0.04, 0xb9b5a8)
    if (s > 0) span(w0 - 0.1, 4.6, 2.9, over, clear, clear + 0.04)
    if (s > 0) span(4.55, w1, 3.0, over, clear, z1)
    span(...q(4.55, w1), over, 5.07, upper.z - 0.1, z1)
    whole('ledge-inner', () => ledge(w1 - 4.25, z1 - upper.z, true), s * 4.25, 3.77, z1, 0, s)
    crest(...q(4.52, w1 + 0.03), 5.07, z1)
    span(...q(w1 - 0.2, w1), 0, 3.1, z2 - 0.1, z1)
    // Return of the tier behind.
    span(...q(6.0, 6.12), 4.9, upper.top, back - 0.2, upper.z)
  }
  // The two highest tiers have one plain face to the south under a dark coping. A45522S.
  cutWall(-half[1], half[1], 6.5, top[1], back + 0.006, 0.05, [])
  crest(-half[1] - 0.03, half[1] + 0.03, top[1], back + 0.006)
  crest(-half[0] - 0.03, half[0] + 0.03, top[0], 317.72)
  // Upper wall round the broad window, in one piece.
  const [gx, gX, gy, gY] = upper.glass
  cutWall(-3.18, 3.18, 2.9, upper.top, upper.z, upper.z - back + 0.2, [
    [(gx + gX) / 2, 2.9, gX - gx, gY - 2.9],
  ])
  // Beside it the wall is thin below, over the ceilings of study and bathroom.
  for (const [x, X] of [
    [-6.12, -3.18],
    [3.18, 6.12],
  ]) {
    span(x, X, 3.6, upper.top, back - 0.2, upper.z)
    span(x, X, x > 0 ? 3.41 : 2.9, 3.6, upper.z - 0.2, upper.z)
  }
  crest(-6.15, 6.15, upper.top, upper.z)
  span(-6.1, 6.1, upper.top - 0.06, upper.top + 0.01, back - 0.3, upper.z - 0.2, 0xb9b5a8)
  // The panes are half as bright as the wall in A47058S, and darker in A45522S.
  backedPane((gx + gX) / 2, gy, upper.z - 0.41, gX - gx, gY - gy, 0.02, 0x85878a)
  whole('leading', leading, 0, 0, upper.z - 0.37)
  for (const x of [-1.86, 1.96]) box(x, gy, upper.z - 0.36, 0.05, gY - gy, 0.06, 0x8b8f8c)
  // Entrance block: the middle stands forward of its sides in three shallow steps.
  const lines: [number, number, number][] = [
    [0.72, z0, 5.0],
    [1.13, z0 - 0.045, 5.02],
    [1.57, z0 - 0.09, 5.03],
    [w0, z0 - 0.135, 5.05],
  ]
  const { x: dx, w: dw, top: head } = entrance
  let inner = 0
  for (const [x, z, y] of lines) {
    for (const s of both) {
      const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
      if (inner) span(...q(inner, x), 0, y, z - 0.5, z)
      else if (s > 0) cutWall(-x, x, 0, y, z, 0.5, [[dx, 0, dw, head]])
      crest(...q(inner - 0.02, x + (x === w0 ? 0.03 : 0)), y, z)
    }
    inner = x
  }
  span(-w0, w0, 4.95, 5.0, upper.z, z0 - 0.4, 0xb9b5a8)
  for (const s of both)
    span(
      ...((s > 0 ? [w0 - 0.15, w0] : [-w0, 0.15 - w0]) as [number, number]),
      2.9,
      5.0,
      upper.z,
      z0 - 0.4,
    )
  whole('gate', gate, dx, 0.02, z0 - 0.3)
  backedPane(dx, 0, z0 - 0.42, dw, head, 0.02, 0x34342f)
  walls?.push(embrace(z0 + 0.004))
  whole('entree', entree, 0.01, 2.455, z0)
  for (const s of both) whole('bracket', bracket, s * 1.4, 1.78, z0 - 0.06)
  span(-2.4, 2.4, -0.3, 0.004, z0 - 0.5, z0 + 2.45, 0xc9c3b4)
}
const entrance = { x: -0.055, w: 1.37, top: 2.43 }
// Alabaster lamp with a gilt comb above and a gilt tassel below.
const bracket = () =>
  fuse(
    slab(0, 0.1, 0.1, 0.27, 0.5, 0.2, 0xf1efe9),
    slab(0, 0.6, 0.1, 0.21, 0.025, 0.15, 0xe1dcd2),
    ...[-2, -1, 0, 1, 2].map((i) =>
      slab(i * 0.032, 0.6, 0.12, 0.022, 0.085 - 0.01 * Math.abs(i), 0.08, 0xb99a5c),
    ),
    ...[0, 1, 2].map((i) =>
      painted(
        new T.CylinderGeometry(0.075 - 0.018 * i, 0.06 - 0.02 * i, 0.034, 10).translate(
          0,
          0.082 - 0.034 * i,
          0.1,
        ),
        0xa8854a,
      ),
    ),
  )
// Curved strip of wrought iron lying in the plane of the door.
function scroll(points: [number, number][], w: number, z: number, tone: number, d = 0.018) {
  const n = points.length,
    p: number[] = [],
    index: number[] = []
  points.forEach(([x, y], i) => {
    const [a, b] = points[Math.max(0, i - 1)],
      [c, e] = points[Math.min(n - 1, i + 1)]
    const l = Math.hypot(c - a, e - b) || 1,
      u = ((e - b) / l) * (w / 2),
      v = ((c - a) / l) * (w / 2)
    p.push(x - u, y + v, z, x, y, z + d, x + u, y - v, z)
    if (!i) return
    const k = i * 3
    index.push(k - 3, k - 2, k, k, k - 2, k + 1, k - 2, k - 1, k + 1, k + 1, k - 1, k + 2)
  })
  // Both windings, since mirrored scrolls turn over.
  for (let i = 0, m = index.length; i < m; i += 3) index.push(index[i], index[i + 2], index[i + 1])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  )
  return painted(g, tone)
}
const spiral = (x: number, y: number, r: number, turns: number, from: number, way: number) =>
  Array.from(
    { length: Math.round(turns * 22) + 1 },
    (_, i, a = i / Math.round(turns * 22)): [number, number] => {
      const q = r * (1 - 0.86 * a),
        t = from + way * a * turns * 2 * Math.PI
      return [x + q * Math.cos(t), y + q * Math.sin(t)]
    },
  )
// Pale net behind the slit windows of the garden side.
const net = () => {
  const g = sheet(
    40,
    2,
    (u, v) => [(u - 0.5) * 1.02, v * 2.82, 0],
    (x) => mix(0x7d7a70, 0xd0cec7, clamp(0.55 + 0.4 * Math.sin(x * 41 + 1.7 * Math.sin(x * 9)))),
  )
  g.name = 'glazed-side net'
  return g
}
// Two leaves in wrought iron, traced from A47058S. A great scroll beside a small
// one, both rising from one stem, then the same pair changing sides, every
// 0.79 m. A bud stands on each small scroll. The fountain hides the middle of the
// left leaf and half of the right one, which mirrors it.
function gate() {
  const parts: T.BufferGeometry[] = [],
    W = entrance.w,
    H = entrance.top - 0.02,
    frame = 0x4a4640,
    edge = 0x6a655b,
    wrought = 0xc0b8a6,
    bud = 0xb09f7c
  // Points as [metres outwards from the meeting of the leaves, height].
  type Q = [number, number]
  for (const s of both) {
    const strip = (points: Q[], w: number) => {
      const at = points.map(([u, y]): Q => [s * u, y])
      parts.push(scroll(at, w, 0.012, wrought, 0.016))
    }
    // From the head of its stem over the top and inwards.
    const curl = (
      u: number,
      y: number,
      r: number,
      turns: number,
      out: boolean,
      foot: number,
      w: number,
    ) => {
      const coil = spiral(u, y, r, turns, out ? 0 : Math.PI, out ? 1 : -1)
      const x = coil[0][0]
      strip([[x, foot], [x, (foot + y) / 2], ...coil], w)
    }
    const lotus = (u: number, y: number) => {
      for (const [r, h, wide, tall] of [
        [0.019, -0.028, 1.3, 0.8],
        [0.033, 0, 1.45, 0.62],
        [0.021, 0.022, 1.2, 0.9],
      ])
        parts.push(
          painted(
            new T.SphereGeometry(r, 12, 8).scale(wide, tall, 0.55).translate(s * u, y + h, 0.02),
            bud,
          ),
        )
    }
    for (let k = 0; k < 3; k++) {
      const y = 2.085 - 0.786 * k
      const low = Math.max(0.3, y - 0.2)
      curl(0.217, y, 0.18, 2.25, true, low, 0.02)
      curl(0.526, y - 0.025, 0.098, 1.7, false, low, 0.017)
      lotus(0.518, y + 0.108)
      if (k === 2) continue
      curl(0.427, y - 0.4, 0.176, 2.1, false, y - 0.6, 0.02)
      curl(0.133, y - 0.388, 0.082, 1.6, true, y - 0.6, 0.017)
      curl(0.285, y - 0.51, 0.055, 1.4, true, y - 0.6, 0.014)
      lotus(0.133, y - 0.27)
    }
    // Stiles, rails with a raised edge, and the kicking plate.
    const w = W / 2 - 0.004,
      c = s * (w / 2 + 0.002)
    for (const [u, wide] of [
      [0.022, 0.04],
      [w - 0.03, 0.06],
    ]) {
      parts.push(slab(s * u, 0, 0, wide, H, 0.05, frame))
      parts.push(slab(s * (u + (u < 0.1 ? 0.016 : -0.026)), 0.3, 0.02, 0.01, H - 0.41, 0.03, edge))
    }
    parts.push(
      slab(c, 0, 0, w, 0.3, 0.05, frame),
      slab(c, 0.1, 0.015, w - 0.16, 0.14, 0.03, edge),
      slab(c, 0.292, 0.02, w - 0.08, 0.012, 0.03, edge),
      slab(c, H - 0.11, 0, w, 0.11, 0.05, frame),
      slab(c, H - 0.12, 0.02, w - 0.08, 0.012, 0.03, edge),
    )
  }
  return fuse(...parts)
}
// Lead lines of the broad window. The plates show sprays that climb each end
// light, throwing arcs to both sides with a small boss where they part, and more
// of them, fainter, behind the middle light. Where they are hidden the same
// spray goes on.
function leading() {
  const parts: T.BufferGeometry[] = []
  const lead = 0xc3c4b8
  const line = (points: [number, number][], w: number) => parts.push(scroll(points, w, 0, lead, 0.005))
  const spray = (x: number, from: number, to: number, way: number, wide: number) => {
    const step = 0.52
    for (let y = from, k = 0, s = way; y < to - 0.1; y += step, k++, s = -s) {
      const end = Math.min(to, y + step)
      const bow = (t: number) => x - s * wide * 0.42 * Math.sin(t * Math.PI)
      line(
        Array.from({ length: 9 }, (_, i): [number, number] => [bow(i / 8), y + ((end - y) * i) / 8]),
        0.014,
      )
      for (const [q, reach, lift] of [
        [s, 0.9, 0.5],
        [-s, 0.62, 0.36],
      ]) {
        const arm = Array.from({ length: 12 }, (_, i): [number, number] => {
          const t = i / 11
          return [x + q * wide * reach * Math.sin(t * 1.9), y + lift * (t * 1.25 - 0.55 * t * t)]
        }).filter(([, b]) => b < to)
        if (arm.length > 1) line(arm, 0.01)
      }
      parts.push(painted(new T.CircleGeometry(0.034, 10).translate(x, y, 0.006), lead))
    }
  }
  for (const s of both) {
    spray(s * 2.42, 3.25, 6.0, s, 0.44)
    for (const [x, y] of [
      [1.45, 3.4],
      [0.5, 3.1],
    ])
      spray(s * x, y, 5.98, -s, 0.46)
    // A narrow border runs down each end.
    for (const x of [2.82, 2.87])
      line(
        [
          [s * x, 3.02],
          [s * x, 6.01],
        ],
        0.012,
      )
  }
  return fuse(...parts)
}
// Two dancers in shallow relief. The plates' shading is read as depth, with the
// dark lines cut in. See tools/embrace_relief.py.
function embrace(z: number) {
  const { columns, rows, shades } = plate
  const bytes = Uint8Array.from(atob(shades), (c) => c.charCodeAt(0))
  // The middle of the porch is 1.44 m wide, so the first strip is left out.
  const skip = 3,
    across = columns - 1 - skip,
    left = -0.75 + skip * 0.01
  const g = new T.PlaneGeometry(1.3 - skip * 0.01, 1.96, across, rows - 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const column = skip + (i % (across + 1)),
      row = Math.floor(i / (across + 1))
    const shade = bytes[row * columns + column] / 200
    p.setXYZ(i, left + (column - skip) * 0.01, 4.6 - row * 0.01, z + 0.085 * (shade - 1))
  }
  g.computeVertexNormals()
  return g
}
const entree = () => {
  const forms = [...'ENTREE'].flatMap((c, i) =>
    letter(c, -0.215 + i * 0.073, -0.157 + i * 0.073, 0.03, 0.1, 0.013),
  )
  return fuse(
    slab(0, 0, 0.005, 0.56, 0.13, 0.01, 0xe1dfd9),
    painted(solid(forms, 0.01, 0.016), 0x77756c),
  )
}
// The west side has no door but two windows of different height, the broad one of the
// dining room and a lower one at the end of the gallery (Ruhlmann's album, plate 57).
function westFlank() {
  group(-half[3], 0, 0, 90, () => {
    // Local x runs south here.
    for (const [i, { from, to, sill, top }] of westLights.entries()) {
      const x = (from + to) / 2,
        w = to - from
      for (const q of [-1, 1]) box(x + q * (w / 2 + 0.09), 0.38, 0.035, 0.18, 3.38, 0.07, pale)
      box(x, sill - 0.12, 0.1, w + 0.1, 0.12, 0.24, pale)
      const n = i ? 1 : 3
      for (let k = 0; k < n; k++)
        group(x + ((k + 0.5) / n - 0.5) * w, sill - 0.04, 0.2, 0, () =>
          whole('balconet' + n, () => balconet().scale(w / n / 1.34, 1, 1), 0, 0, 0),
        )
      whole('west pane' + i, () => clear([[0, 0, 0, w - 0.06, top - sill]]), x, sill, -0.1)
      if (!i) continue
      for (const q of [-1, 0, 1]) box(x + q * (w / 2 - 0.03), sill, -0.12, 0.05, top - sill, 0.05, iron)
      box(x, top - 0.05, -0.12, w, 0.05, 0.05, iron)
    }
  })
}
function flank() {
  // Local x runs north on the avenue side. The door is the middle bay.
  group(half[3], 0, 314.84, -90, () => {
    for (const x of [-2.49, 2.49]) {
      whole('pane', () => clear([[0, 0, 0, 1.2, 2.96]]), x, 0.5, 0.02)
      for (const q of [-0.53, 0.53]) box(x + q, 0.5, 0.04, 0.05, 3, 0.05, iron)
      for (const y of [2.28, 3.42]) box(x, y, 0.04, 1.1, 0.05, 0.05, iron)
      for (const q of [-0.72, 0.72]) box(x + q, 0.4, 0.035, 0.16, 3.36, 0.07, pale)
      box(x, 0.34, 0.12, 1.6, 0.12, 0.28, pale)
      whole('balconet', balconet, x, 0.46, 0.24)
    }
    // The leaf stands open into the passage.
    group(0.51, 0, -0.16, 86, () => {
      whole('door', door, -0.51, 0.4, 0.012)
      whole('door', door, -0.51, 0.4, -0.012, 180)
    })
    for (const q of [-0.7, 0.7]) box(q, 0.38, 0.045, 0.16, 3.38, 0.09, pale)
    box(0, 0, 0.55, 2.0, 0.38, 1.1, white)
    box(0, 0, 0.72, 2.6, 0.25, 1.44, white)
    box(0, 0, 0.88, 3.1, 0.125, 1.76, white)
  })
}
function forecourt() {
  // Its top lets the white ledge show (A45579S).
  hedge(0, 0, 306.24, 10.5, 0.7, 0.74)
  for (const s of both) {
    hedge(s * 6.98, 0, 304.85, 3.3, 0.96, 0.8)
    hedge(s * 5.42, 0, 305.6, 0.6, 0.86, 1.1)
    hedge(s * 8.36, 0, 306.0, 0.62, 0.92, 1.5)
  }
  lawns.forEach((line, i) => {
    whole('lawn' + i, () => turf(line), 0, 0, 0)
    turfed(line, () => 0.02)
    // Low wire edging on short pins.
    line.forEach(([x, z], k) => {
      const [X, Z] = line[(k + 1) % line.length]
      if (Math.max(z, Z) > 304.3 || Math.min(z, Z) > 301.4) return
      const n = Math.max(1, Math.round(Math.hypot(X - x, Z - z) / 1.35))
      beam(x, 0.23, z, X, 0.23, Z, 0.014, 0.014, 0x9a9888)
      for (let j = 0; j < n; j++)
        box(x + ((X - x) * j) / n, 0, z + ((Z - z) * j) / n, 0.014, 0.24, 0.014, 0x9a9888)
    })
  })
  for (const [x, z, a] of [
    [7.03, 303.9, 180],
    [8.9, 303.7, 118],
    [-8.2, 303.9, 180],
    [-9.4, 304.2, 205],
  ])
    whole('notice', notice, x, 0, z, a)
  for (const [x, z, a] of [
    [11.3, 310.2, 100],
    [10.9, 311.3, 60],
    [12.1, 311.4, -80],
    [11.6, 309.2, 160],
    [11.4, 313.4, 80],
    [11.6, 314.4, 95],
  ])
    group(x, 0, z, 0, () => sized(1 / scale, () => chair('slat', 0, 0, a + 180, 0), 1 / rise))
  // Three left on the edge of the grass, and low shrubs beside the statue. A47981S.
  for (const [kind, x, z, a] of [
    ['slat', 4.06, 297.4, 165],
    ['slat', 4.49, 297.95, 95],
    ['iron', 4.63, 298.5, 100],
  ] as const)
    group(x, 0, z, 0, () => sized(1 / scale, () => chair(kind, 0, 0, a, 0.045), 1 / rise))
  for (let i = 0; i < 9; i++)
    bush(
      -1.75 - i * 0.24,
      302.5 - i * 0.12 + 0.2 * Math.sin(i * 2.3),
      0.3,
      0.36 + 0.1 * Math.sin(i * 1.7 + 1),
      0.03,
      true,
    )
}

export function collectionneur(_: Place) {
  // From here x is measured from the centre line and z is that of the fit.
  const fit = (fn: () => void) => sized(scale, () => group(0, 0, -salon.z, 0, fn), rise)
  fit(() => {
    // A47058S and A45494 show one even brilliant white, with no joints or stains.
    finish('coat', () => {
      joined('body', masses)
      flank()
      westFlank()
      // Its own sizes come out a tenth too large for the house, see the log.
      group(half[3] - 0.16 - 1.37 * 0.9, nook.floor + 0.01, nook.window + 1.8, 180, () =>
        sized(0.9, boudoir, 0.94),
      )
      joined('garden', gardenSide)
    })
    group(grand.x, grand.y, grand.z, 0, grandSalon)
    group(0, 0, round.z, 180, () => {
      whole('rotunda', rotunda, 0, 0, 0)
      whole('strips', strips, 0, 0, 0)
      for (const a of [-round.turn, 0, round.turn]) {
        whole('curtain', glazing, 0, 0, 0, a)
        whole('sash', sashes, 0, 0, 0, a)
      }
    })
    for (const s of both)
      group(s * 7.18, 0, front[2] - 0.02, 180, () => {
        // Copied from A45579S, A45580S and A45494 by tools/porch.py.
        const [left, right, foot, head] =
          s > 0 ? [-1.285, 1.47, 1.437, 3.138] : [-1.53, 1.237, 1.472, 3.16]
        painting(
          s > 0 ? 'collectionneur-east' : 'collectionneur-west',
          [
            [left, foot],
            [right, foot],
            [right, head],
            [left, head],
          ],
          0,
          0,
          0,
          { tone: 0x857a67, oil: true },
        )
      })
    whole('sign', sign, -0.1, 10.52, 311.5, 180)
    whole('sign', sign, half[0] - 0.12, 10.52, 314.4, -90)
    // The third is read from A45522S, over the garden front.
    whole('sign', sign, -0.1, 10.52, 317.3, 0)
    forecourt()
  })
  const { x, w, d, h } = salon.group,
    z = janniot.z - salon.z - moved.z
  // One plain block under a course of three stones (A46723S).
  finish('coat', () => {
    box(x, 0, z + d / 2, w, h - 0.13, d, pale)
    const cuts = [-0.5, -0.137, 0.197, 0.5]
    for (let i = 0; i < 3; i++) {
      const stone = (cuts[i + 1] - cuts[i]) * (w + 0.01)
      box(
        x + ((cuts[i] + cuts[i + 1]) / 2) * (w + 0.01),
        h - 0.13,
        z + d / 2,
        stone - 0.003,
        0.127,
        d + 0.01,
        pale,
      )
    }
    box(x, h - 0.135, z + d / 2, w - 0.02, 0.12, d - 0.02, 0x9b9384)
  })
  whole('janniotName', signature, x, h - 0.189, z, 180)
  // Janniot's group itself is a cast, set on this block in sculptureSites.ts.
}

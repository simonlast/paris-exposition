// The garden court of the Petit Palais: a half ring of paired granite columns, two
// arched entrances, the court side of the front wing and three basins in the grass.
// Seen from the air and from the map, never from inside.
// Plan: Girault's ground floor, page 17 of his album, read at 9.6 px a metre. Heights:
// pages 59 and 61 to 63, scaled by the pitch of the columns. A-144_0025 shows how the
// court stood on 24 May 1925. See research/petit-palais.md.
//
// Own axes: x towards the Seine, z towards the avenue, both from the middle of the
// ring. Angles count from the middle of the ring, positive towards the Seine.
import * as T from 'three'
import type { XYZ } from '../cours/form.ts'
import { Form } from '../cours/form.ts'
import { along, arc, curve, lobe, run, type Point } from '../italy/mould.ts'
import { sash, weather } from './front.ts'
import { grassGround } from '../../plants/gardens.ts'
import { baluster, crown, hoop, rect, tone, urn, type Mason } from './parts.ts'
import { level } from './plan.ts'

export const court = { x: 72.8, z: -268, turn: -90, columns: 26.3, wall: 31.7, end: 1.9 }
const pitch = 7.4
// The entrances to the galleries, and the columns either side of them.
const entrance = 33.9
const between = [3.7, 11.1, 18.5]
const beyond = [50, 57.4, 64.8, 72.2, 79.6, 87]
const sides = [-1, 1] as const
// Levels: the gravel, the floor of the ring, then up from it.
const gravel = 3.5,
  floor = 4.1,
  pedestal = 5,
  beam = 9.83,
  frieze = 10.4,
  eaves = 11.15,
  top = 12
const granite = 0x7b7a78,
  marble = 0x63686c,
  sand = 0xa9a08c,
  water = 0x1f2a29
const rad = Math.PI / 180

const polar = (r: number, a: number): Point => [r * Math.sin(a * rad), -r * Math.cos(a * rad)]
const round = (
  r: number,
  from: number,
  to: number,
  n = Math.ceil(Math.abs(to - from) / 1.85),
): Point[] => Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n))
// The whole ring, with the straight piece that meets the wing at either end.
const whole = (r: number): Point[] => [[-r, court.end], ...round(r, -90, 90), [r, court.end]]
const face = court.columns - 0.33
const mirror = (path: Point[]): Point[] => path.map(([x, z]): Point => [-x, z]).reverse()

// The court side of the wing, from the Seine to the Champs-Élysées. It is also
// the edge of the flat roof behind.
const flank: Point[] = [
  [25.7, court.end],
  [25.7, 9],
  [11.2, 9],
  [11, 8.3],
  [7.05, 5.4],
  [6.5, 5],
  [6.5, 4],
]
export const courtEdge = (): [number, number][] => {
  const place = ([x, z]: Point): [number, number] => [court.x - z, court.z + x]
  return [...whole(court.wall + 0.3), ...flank, ...mirror(flank)].map(place)
}

// A level surface with holes in it.
function sheet(f: Mason, outline: Point[], y: number, holes: Point[][] = []) {
  const shapes = [outline, ...holes].map((l, i) => {
    const list = l.map(([x, z]) => new T.Vector2(x, z))
    return T.ShapeUtils.isClockWise(list) === i > 0 ? list : list.reverse()
  })
  const points = shapes.flat()
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(shapes[0], shapes.slice(1)))
    f.tri(...([a, c, b].map((i): XYZ => [points[i].x, y, points[i].y]) as [XYZ, XYZ, XYZ]))
}
// A kerb of the given width inside an outline that runs round its middle.
function kerb(f: Mason, outline: Point[], y0: number, y1: number, wide: number) {
  const area = outline.reduce((s, [x, z], i) => {
    const [X, Z] = outline[(i + 1) % outline.length]
    return s + x * Z - X * z
  }, 0)
  const path = area > 0 ? [...outline].reverse() : outline
  run(
    f,
    path,
    [
      [0, y0],
      [0, y1 - 0.02],
      [-0.02, y1],
      [-wide, y1],
      [-wide, y0],
    ],
    true,
  )
}
function shaft(f: Mason, x: number, z: number, y0: number, y1: number, r: number, colour: number) {
  f.use('stone', tone.pale)
  f.box(x, y0, z, r * 2.7, 0.12, r * 2.7)
  f.lathe(
    x,
    z,
    [
      [y0 + 0.12, r * 1.3],
      [y0 + 0.2, r * 1.32],
      [y0 + 0.26, r * 1.12],
      [y0 + 0.32, r * 1.2],
      [y0 + 0.38, r],
    ],
    20,
  )
  f.use('stone', colour)
  const h = y1 - y0 - 0.38 - 0.36
  f.lathe(
    x,
    z,
    Array.from({ length: 7 }, (_, i) => [y0 + 0.38 + (h * i) / 6, r * (1 - 0.14 * (i / 6) ** 1.7)]),
    20,
  )
  f.use('stone', tone.pale)
  const c = y1 - 0.36
  f.lathe(
    x,
    z,
    [
      [c, r * 0.86],
      [c + 0.03, r * 0.95],
      [c + 0.06, r * 0.87],
      [c + 0.14, r * 0.87],
      [c + 0.23, r * 1.2],
    ],
    20,
  )
  f.box(x, c + 0.23, z, r * 2.6, 0.13, r * 2.6)
}
const cornice: Point[] = [
  [0, eaves - 0.06],
  ...curve([0.03, eaves - 0.04], [0.12, eaves + 0.05], -0.2, 3),
  [0.13, eaves + 0.36],
  [0.55, eaves + 0.38],
  [0.55, eaves + 0.58],
  ...curve([0.57, eaves + 0.6], [0.7, top - 0.04], 0.22, 3),
  [0.7, top],
  [0, top + 0.06],
]
function brackets(f: Mason, path: Point[]) {
  f.use('stone', tone.pale)
  along(f, path, eaves + 0.14, 0.12, 0.34, () => {
    f.box(0, 0.02, 0.17, 0.16, 0.2, 0.34)
    lobe(f, 0, 0.03, 0.22, 0.08, 0.09, 0.12, 6, 2)
  })
}

// Everything that runs right round.
export function courtRing() {
  const form = new Form(1902)
  const f = form as unknown as Mason
  const path = whole(face)
  f.use('stone', tone.step)
  // Four steps, which come forward before the entrances.
  const apron = whole(25.55).map(([x, z]): Point => {
    if (z >= 0) return [x, z]
    const off = (Math.abs(Math.atan2(x, -z) / rad) - entrance) / 7.8
    const out = Math.abs(off) < 1 ? 1.5 * Math.sqrt(1 - off * off) : 0
    const k = 1 - out / Math.hypot(x, z)
    return [x * k, z * k]
  })
  run(
    f,
    apron,
    [3, 2, 1, 0].flatMap((i): Point[] => [
      [i * 0.42, floor - (i + 1) * 0.15],
      [i * 0.42, floor - i * 0.15],
    ]),
  )
  // The floor runs back under the ring from the edge of the top step.
  run(f, apron, [
    [0, floor],
    [-2.2, floor + 0.002],
  ])
  run(f, path, [
    [0.6, floor + 0.004],
    [court.columns - court.wall - 0.3, floor + 0.006],
  ])
  f.use('stone', tone.pale)
  run(f, path, [
    [-0.66, beam],
    [0, beam],
    [0, beam + 0.24],
    [0.03, beam + 0.25],
    [0.03, beam + 0.42],
    [0.1, frieze - 0.05],
    [0.1, frieze],
    [0, frieze + 0.01],
  ])
  f.use('stone', tone.low)
  run(f, path, [
    [-5.8, beam + 0.4],
    [-0.6, beam + 0.4],
  ])
  // Between the entrances and beyond them the frieze and cornice stand free.
  const spans = [
    round(face, -entrance + 7.2, entrance - 7.2),
    [...round(face, entrance + 7.2, 90), [face, court.end] as Point],
  ]
  spans.push(mirror(spans[1]))
  for (const span of spans) {
    f.use('stone', tone.wall)
    run(f, span, [
      [0, frieze + 0.01],
      [0, eaves - 0.06],
    ])
    f.use('stone', tone.pale)
    run(f, span, cornice)
    brackets(f, span)
    // The low wall over the cornice.
    f.use('stone', tone.wall)
    run(f, span, [
      [-0.1, top + 0.03],
      [-0.1, top + 0.42],
      [-0.06, top + 0.44],
      [-0.06, top + 0.52],
      [-0.5, top + 0.53],
      [-0.5, top],
    ])
  }
  f.use('metal', tone.lead)
  run(f, path, [
    [-0.3, top + 0.05],
    [-5.8, top + 0.95],
  ])
  // The wall of the galleries, plain up to its cornice and balustrade.
  const wall = whole(court.wall)
  f.use('stone', tone.low)
  run(f, wall, [
    [0, floor],
    [0, top + 0.85],
  ])
  f.use('stone', tone.wall)
  run(f, wall, [
    [0, top + 0.8],
    [0, 15.9],
  ])
  f.use('stone', tone.pale)
  run(f, wall, [
    [0, 15.9],
    [0.05, 15.92],
    [0.12, 16.1],
    [0.12, 16.5],
    [0.5, 16.55],
    [0.5, 16.85],
    [0.62, 17.05],
    [0.62, level.cornice],
    [-0.3, level.cornice + 0.08],
  ])
  run(f, wall, [
    [-0.05, level.cornice],
    [-0.05, level.parapet - 0.1],
    [0, level.parapet - 0.06],
    [0, level.parapet],
    [-0.34, level.parapet + 0.001],
    [-0.34, level.cornice],
  ])
  run(f, wall, [
    [-0.34, level.coping - 0.17],
    [0.03, level.coping - 0.17],
    [0.03, level.coping - 0.03],
    [0, level.coping],
    [-0.34, level.coping + 0.001],
    [-0.34, level.coping - 0.17],
  ])
  // Balusters between the pedestals of the urns, over the columns and on past the
  // entrances at the same spacing.
  const half = court.wall * Math.tan((pitch / 2) * rad)
  for (const [a, share] of [...between, ...beyond]
    .map((a) => [a, 1])
    .concat([26.4, 34.25, 42.1].map((a) => [a, 1.07])))
    for (const s of sides)
      f.at(...wheel(court.wall + 0.17, s * a), () => {
        f.use('stone', tone.pale)
        f.box(0, level.parapet, 0, 0.9, 0.78, 0.36)
        for (let i = 0; i < 6; i++)
          for (const q of sides) baluster(f, q * (0.62 + i * ((half * share - 0.62) / 5.6)), 0)
        urn(f, 0, 0, 0, level.coping - 0.55)
      })
  // Panels of grey marble in the frieze.
  f.use('stone', marble)
  const panels = [0, 7.4, 14.8, 22, 46, 53.7, 61.1, 68.5, 75.9, 83.3]
  for (const a of panels)
    for (const s of a ? sides : ([1] as const))
      f.at(...wheel(face, s * a), () =>
        f.slab(
          rect(
            a === 22 || a === 46 ? -0.6 : -0.95,
            frieze + 0.14,
            a === 22 || a === 46 ? 0.6 : 0.95,
            eaves - 0.16,
          ),
          0.015,
          0.03,
        ),
      )
  weather(form)
  return form
}
const wheel = (r: number, a: number): [number, number, number, number] => {
  const [x, z] = polar(r, a)
  return [x, 0, z, a]
}

// One pair of columns with what stands over it, up to the vase on the roof.
export function courtPair() {
  const form = new Form(1903)
  const f = form as unknown as Mason
  f.use('stone', tone.wall)
  f.box(0, floor, 0, 1.58, pedestal - floor - 0.1, 0.84, 0.01)
  f.use('stone', tone.pale)
  f.box(0, pedestal - 0.1, 0, 1.66, 0.1, 0.92, 0.01)
  for (const s of sides) shaft(f, s * 0.38, 0, pedestal, beam, 0.29, granite)
  // A shell among leaves on the frieze.
  const z = 0.33
  f.use('stone', tone.pale)
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI
    lobe(f, 0.2 * Math.cos(a), frieze + 0.3 + 0.2 * Math.sin(a), z, 0.09, 0.09, 0.12, 6, 2)
    lobe(f, 0.4 * Math.cos(a), frieze + 0.24 + 0.32 * Math.sin(a), z, 0.12, 0.1, 0.07, 6, 2)
  }
  lobe(f, 0, frieze + 0.28, z, 0.13, 0.14, 0.17, 8, 3)
  // The die over the cornice and four vases of flowers with garlands between them.
  f.box(0, top, z - 0.32, 0.72, 0.95, 0.5, 0.01)
  f.box(0, top + 0.95, z - 0.32, 0.86, 0.1, 0.62, 0.01)
  for (const s of sides) {
    const x = s * 1.12
    f.lathe(
      x,
      z - 0.32,
      [
        [top + 0.52, 0.12],
        [top + 0.58, 0.07],
        [top + 0.66, 0.16],
        [top + 0.82, 0.2],
        [top + 0.9, 0.13],
        [top + 0.96, 0.19],
      ],
      12,
    )
    for (let i = 0; i < 5; i++)
      lobe(
        f,
        x + 0.09 * Math.cos(i * 1.26),
        top + 1.02 + 0.05 * (i % 2),
        z - 0.34 + 0.09 * Math.sin(i * 1.26),
        0.08,
        0.1,
        0.08,
        6,
        2,
      )
    for (const [from, to] of [
      [0.38, 0.95],
      [1.29, 1.7],
    ])
      for (let i = 0; i <= 6; i++) {
        const t = i / 3 - 1
        lobe(
          f,
          s * (from + ((to - from) * i) / 6),
          top + 0.86 - 0.16 * (1 - t * t),
          z - 0.25,
          0.06,
          0.05 + 0.03 * (1 - t * t),
          0.08,
          5,
          2,
        )
      }
  }
  weather(form)
  return form
}

// An entrance to the galleries (pages 62 and 63): two piers with a column on either
// side, and an arched gable round an open circle.
export function courtArch() {
  const form = new Form(1904)
  const f = form as unknown as Mason
  const pier = 2.75
  for (const s of sides) {
    f.use('stone', tone.wall)
    f.box(s * pier, floor, 0.05, 1.18, pedestal - floor, 1.15, 0.012)
    f.box(s * pier, pedestal, 0.05, 1.05, beam - pedestal, 1, 0.012)
    f.use('stone', tone.pale)
    f.box(s * pier, beam - 0.34, 0.05, 1.15, 0.34, 1.1, 0.012)
    for (const x of [1.78, 3.72]) {
      f.use('stone', tone.wall)
      f.box(s * x, floor, 0, 0.84, pedestal - floor, 0.84, 0.012)
      shaft(f, s * x, 0, pedestal, beam, 0.29, granite)
    }
    // The entablature breaks forward over the pier.
    const step: Point[] = [
      [s * pier - 0.62, 0.2],
      [s * pier - 0.62, 0.62],
      [s * pier + 0.62, 0.62],
      [s * pier + 0.62, 0.2],
    ]
    f.use('stone', tone.pale)
    run(f, step, [
      [0, beam],
      [0, beam + 0.42],
      [0.08, frieze - 0.04],
      [0.08, frieze],
      [0, frieze + 0.01],
      [0, eaves - 0.06],
    ])
    run(f, step, cornice)
    f.use('stone', marble)
    f.slab(rect(s * pier - 0.2, frieze + 0.16, s * pier + 0.2, eaves - 0.18), 0.635, 0.03)
    f.use('stone', tone.pale)
    f.box(s * pier, top, 0.15, 1.1, 0.9, 1)
    f.box(s * pier, top + 0.9, 0.15, 1.24, 0.12, 1.14)
  }
  // The gable stands on the piers. Its circle is open to the gallery.
  const middle = 10.9,
    reach = 2.35,
    eye = 11.42
  const open = arc(0, eye, 0.92, 0, 2 * Math.PI, 28).slice(0, -1)
  const low = Math.asin((frieze - middle) / reach)
  const shield = arc(0, middle, reach, low, Math.PI - low, 30)
  f.use('stone', tone.wall)
  f.slab(shield, -0.3, 0.62, [open])
  f.use('stone', tone.pale)
  hoop(
    f,
    middle,
    [
      [2.95, -0.55],
      [2.95, 0.95],
      [2.85, 1.02],
      [2.72, 1],
      [2.68, 0.72],
      [2.45, 0.66],
      [2.4, 0.42],
      [2.2, 0.32],
    ],
    0.33,
    Math.PI - 0.33,
    30,
  )
  for (let i = 0; i < 15; i++) {
    const a = 0.42 + ((Math.PI - 0.84) * i) / 14
    lobe(f, 2.55 * Math.cos(a), middle + 2.55 * Math.sin(a), 0.62, 0.1, 0.1, 0.26, 6, 2)
  }
  hoop(
    f,
    eye,
    [
      [1.28, 0.32],
      [1.26, 0.42],
      [1.1, 0.48],
      [0.95, 0.42],
      [0.92, 0.3],
      [0.92, -0.3],
    ],
    0,
    2 * Math.PI,
    36,
  )
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 2 * Math.PI
    lobe(f, 1.12 * Math.cos(a), eye + 1.12 * Math.sin(a), 0.44, 0.08, 0.08, 0.08, 6, 2)
  }
  // The barrel of the gable runs back into the roof.
  f.use('metal', tone.lead)
  hoop(
    f,
    middle,
    [
      [2.93, -2.6],
      [2.93, -0.5],
    ],
    0.33,
    Math.PI - 0.33,
    20,
  )
  weather(form)
  return form
}

// The court side of the front wing, with the porch under the dome (pages 53 to 57).
export function courtFront() {
  const form = new Form(1905)
  const f = form as unknown as Mason
  const porch: Point[] = [
    [11.2, 9],
    [11, 8.3],
    [7.05, 5.4],
    [6.5, 5],
    [6.5, 4],
  ]
  for (const s of sides) {
    const way = (path: Point[]) => (s > 0 ? path : mirror(path))
    f.use('stone', tone.wall)
    run(f, way(porch), [
      [0.12, gravel],
      [0.12, gravel + 1.4],
      [0, gravel + 1.45],
      [0, level.architrave],
    ])
    run(
      f,
      way([
        [25.7, court.end],
        [25.7, 9],
      ]),
      [
        [0, gravel],
        [0, level.architrave],
      ],
    )
    // The wall that ends the ring.
    run(
      f,
      way([
        [court.wall + 0.3, court.end],
        [25.6, court.end],
      ]),
      [
        [0, floor],
        [0, level.parapet],
      ],
    )
    run(
      f,
      way([
        [25.7, 10],
        [11.2, 10],
      ]),
      [
        [0.1, gravel],
        [0.1, pedestal],
        [0, pedestal + 0.02],
        [0, 11.2],
      ],
    )
    // Four columns before three tall windows, under an entablature of their own.
    const line = way([
      [25.7, 8.25],
      [11.05, 8.25],
    ])
    f.use('stone', tone.pale)
    run(f, line, [
      [-1.8, 11],
      [0, 11],
      [0, 11.4],
      [0.08, 11.5],
      [0.02, 11.55],
      [0.02, 11.95],
      [0.4, 12.05],
      [0.45, 12.25],
      [-0.8, 12.35],
    ])
    f.use('stone', tone.wall)
    run(
      f,
      way([
        [25.7, 9],
        [11.2, 9],
      ]),
      [
        [0, 12.2],
        [0, level.architrave],
      ],
    )
    for (const x of [25.2, 23.9, 20.2, 16.4, 12.8, 11.7]) {
      f.use('stone', tone.wall)
      f.box(s * x, gravel, 8.85, 1.25, pedestal - gravel, 1.25, 0.012)
      shaft(f, s * x, 8.85, pedestal, 11, 0.44, tone.pale)
    }
    for (const x of [22.05, 18.3, 14.6])
      f.at(s * x, 0, 10, 180, () =>
        sash(f, rect(-1.25, 5.4, 1.25, 10.7), 0.03, { up: [-0.42, 0.42], across: [6.6, 8, 9.4] }),
      )
    // The balustrade over the wing.
    const rail = way([
      [25.7, 9.3],
      [11.6, 9.3],
    ])
    f.use('stone', tone.pale)
    run(f, rail, [
      [0, level.cornice],
      [0, level.parapet],
      [-0.34, level.parapet + 0.001],
      [-0.34, level.cornice],
    ])
    run(f, rail, [
      [-0.34, level.coping - 0.17],
      [0.03, level.coping - 0.17],
      [0.03, level.coping - 0.03],
      [-0.34, level.coping + 0.001],
      [-0.34, level.coping - 0.17],
    ])
    for (let i = 0; i < 4; i++) {
      const x = 23.9 - i * 3.75
      f.use('stone', tone.pale)
      f.box(s * x, level.parapet, 9.47, 0.9, 0.78, 0.36)
      urn(f, s * x, 9.47, 180, level.coping - 0.55)
      if (i < 3) for (let k = 0; k < 11; k++) baluster(f, s * (x - 0.65 - k * 0.245), 9.47)
    }
  }
  crown(f, [...flank, ...mirror(flank)])
  // The porch: an arch between columns under a pediment.
  f.at(0, 0, 4, 180, () => {
    const spring = 10.9,
      half = 2.95
    const hole = [[-half, gravel], [half, gravel], ...arc(0, spring, half, 0, Math.PI, 24)]
    f.use('stone', tone.wall)
    f.slab(rect(-6.5, gravel, 6.5, level.architrave), -0.8, 0.8, [hole])
    f.use('stone', tone.pale)
    hoop(
      f,
      spring,
      [
        [half + 0.62, 0],
        [half + 0.6, 0.12],
        [half + 0.35, 0.16],
        [half + 0.05, 0.1],
        [half, 0],
        [half, -0.8],
      ],
      0,
      Math.PI,
      28,
    )
    for (const s of sides)
      for (const z of [-1.1, -2.6]) shaft(f, s * 2.55, z, gravel + 1.5, spring, 0.4, granite)
    for (const s of sides) f.box(s * 2.55, gravel + 0.6, -1.85, 1.1, 0.9, 2.6)
    // Side walls of the porch and its ceiling.
    f.use('stone', tone.low)
    for (const s of sides) f.box(s * 3.55, gravel, -2.1, 0.5, spring + half - gravel, 2.7)
    f.box(0, spring + half, -2.1, 7.6, 0.3, 2.7)
    f.use('glass', tone.dark)
    f.slab(rect(-3.3, gravel + 0.6, 3.3, spring + half), -3.4, 0.02)
    f.use('stone', tone.step)
    for (let i = 0; i < 4; i++)
      f.lathe(
        0,
        0,
        [
          [gravel, 4.3 - i * 0.42],
          [gravel + (i + 1) * 0.15, 4.3 - i * 0.42],
          [gravel + (i + 1) * 0.15, 0.01],
        ],
        40,
      )
    // Tympanum and raking cornice.
    const foot = level.cornice + 0.02,
      wide = 7.35,
      peak = foot + 2.7
    f.use('stone', tone.wall)
    f.slab(
      [
        [-wide + 0.5, foot],
        [wide - 0.5, foot],
        [0, peak - 0.25],
      ],
      -0.5,
      0.55,
    )
    // Its roof runs back to the drum of the dome.
    f.use('metal', tone.lead)
    for (const s of sides) {
      const eave = (z: number): XYZ => [s * wide, foot + 0.3, z],
        crest = (z: number): XYZ => [0, peak + 0.3, z]
      if (s > 0) f.quad(eave(0.2), eave(-9), crest(-9), crest(0.2))
      else f.quad(eave(-9), eave(0.2), crest(0.2), crest(-9))
    }
    f.use('stone', tone.pale)
    const lean = Math.atan2(peak - foot, wide)
    for (const s of sides) {
      const long = Math.hypot(wide, peak - foot)
      const n = [s * Math.sin(lean), Math.cos(lean)]
      const at = (t: number, up: number, z: number): XYZ => [
        s * wide * (1 - t) + n[0] * up,
        foot + (peak - foot) * t + n[1] * up,
        z,
      ]
      const bar = (lo: number, hi: number, z0: number, z1: number) => {
        const [a, b, c, d] = [at(0, lo, z1), at(1, lo, z1), at(1, hi, z1), at(0, hi, z1)]
        const [A, B, C, D] = [at(0, lo, z0), at(1, lo, z0), at(1, hi, z0), at(0, hi, z0)]
        const q = (p: XYZ, r: XYZ, t: XYZ, u: XYZ) => (s > 0 ? f.quad(p, u, t, r) : f.quad(p, r, t, u))
        q(a, b, c, d)
        q(d, c, C, D)
        q(A, B, b, a)
        q(D, C, B, A)
        q(A, a, d, D)
      }
      bar(-0.1, 0.18, -0.6, 0.45)
      bar(0.18, 0.42, -0.6, 0.85)
      for (let i = 1; i < long / 0.42; i++) {
        const [x, y] = at((i * 0.42) / long, 0.02, 0)
        f.box(x, y - 0.06, 0.48, 0.2, 0.17, 0.44)
      }
    }
  })
  weather(form)
  return form
}

// The three beds: grass with a basin in the middle of each.
const span = (r: number, from: number, to: number) => round(r, from, to)
const beds = [
  {
    lawn: [...span(8.6, -19.5, 19.5), polar(19.7, 28), ...span(21.8, 20.8, -20.8), polar(19.7, -28)],
    basin: [...span(12.3, -22, 22), polar(16.6, 25.2), ...span(18.4, 17.4, -17.4), polar(16.6, -25.2)],
  },
  ...sides.map((s) => {
    const turn = (l: Point[]) => l.map(([x, z]): Point => [s * x, z])
    return {
      lawn: turn([
        polar(9.4, 46.7),
        polar(9.6, 60),
        polar(10.4, 80),
        polar(11.6, 97),
        ...span(21.5, 93.6, 46.8),
        polar(19.7, 40),
      ]),
      basin: turn([...span(12.7, 46.4, 68.6), ...span(18.7, 71.4, 51.4), polar(16.6, 43.1)]),
    }
  }),
]
export function courtLawns() {
  beds.forEach(({ lawn }, i) => grassGround(`petit-court-${i}`, lawn, () => gravel + 0.07))
}

// Gravel, the kerbs of the basins and what grows round them.
export function courtGarden() {
  const form = new Form(1906)
  const f = form as unknown as Mason
  const ground: Point[] = [...span(24.6, -90, 90), [25.7, 0], [25.7, 9.9], [-25.7, 9.9], [-25.7, 0]]
  f.use('stone', sand)
  sheet(
    f,
    ground,
    gravel,
    beds.map((b) => b.lawn),
  )
  for (const { lawn, basin } of beds) {
    f.use('stone', 0x5d5140)
    kerb(f, lawn, gravel - 0.05, gravel + 0.07, 0.05)
    f.use('stone', tone.pale)
    kerb(f, basin, gravel, gravel + 0.36, 0.42)
    f.use('glass', water)
    sheet(f, basin, gravel + 0.2)
    // Low shrubs, scattered as the air photograph shows them.
    const area = (p: Point, l: Point[]) => {
      let odd = false
      l.forEach(([x, z], i) => {
        const [X, Z] = l[(i + 1) % l.length]
        if (z > p[1] !== Z > p[1] && p[0] < ((X - x) * (p[1] - z)) / (Z - z) + x) odd = !odd
      })
      return odd
    }
    const near = (p: Point, l: Point[]) =>
      Math.min(
        ...l.map(([x, z], i) => {
          const [X, Z] = l[(i + 1) % l.length]
          const t = Math.max(
            0,
            Math.min(1, ((p[0] - x) * (X - x) + (p[1] - z) * (Z - z)) / ((X - x) ** 2 + (Z - z) ** 2)),
          )
          return Math.hypot(p[0] - x - t * (X - x), p[1] - z - t * (Z - z))
        }),
      )
    const xs = lawn.map(([x]) => x),
      zs = lawn.map(([, z]) => z)
    for (let i = 0; i < 260; i++) {
      const p: Point = [
        Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * form.random(),
        Math.min(...zs) + (Math.max(...zs) - Math.min(...zs)) * form.random(),
      ]
      if (
        Math.hypot(p[0], p[1] + 20.1) < 1.6 ||
        !area(p, lawn) ||
        area(p, basin) ||
        near(p, lawn) < 0.85 ||
        near(p, basin) < 0.7
      )
        continue
      form.ball(
        p[0],
        gravel + 0.2,
        p[1],
        0.22 + 0.25 * form.random(),
        170,
        [0x2c3a1c, 0x54682f, 0x46592b],
        0.07,
        0.85,
      )
    }
  }
  f.use('stone', tone.pale)
  // The round basin at the head of the middle one.
  f.lathe(
    0,
    -20.1,
    [
      [gravel, 0.95],
      [gravel + 0.42, 0.95],
      [gravel + 0.44, 0.72],
      [gravel + 0.2, 0.7],
    ],
    28,
  )
  return form
}

export const petitCourt = [
  { name: 'Petit Palais ring', at: 0, r: 0 },
  { name: 'Petit Palais court front', at: 0, r: 0 },
  { name: 'Petit Palais garden', at: 0, r: 0 },
  ...sides.map((s) => ({ name: 'Petit Palais entrance', at: s * entrance, r: court.columns })),
  ...[...between, ...beyond].flatMap((a) =>
    sides.map((s) => ({ name: 'Petit Palais columns', at: s * a, r: court.columns })),
  ),
] as {
  name:
    | 'Petit Palais ring'
    | 'Petit Palais court front'
    | 'Petit Palais garden'
    | 'Petit Palais entrance'
    | 'Petit Palais columns'
  at: number
  r: number
}[]
export const petitCourtFrame = ({ at, r }: { at: number; r: number }) => {
  const [x, z] = polar(r, at)
  return new T.Matrix4()
    .makeRotationY(court.turn * rad)
    .setPosition(court.x, 0, court.z)
    .multiply(new T.Matrix4().makeRotationY(-at * rad).setPosition(x, 0, z))
}

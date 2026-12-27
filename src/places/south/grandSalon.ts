// Ruhlmann's round grand salon in the Hôtel du Collectionneur, with the gallery
// behind its columns. Six photographs of 1925 were solved together for their
// cameras and for the room; A47059S and A47060S give the colours. The list of
// photographs is in research/sources/esplanade.json under collectionneur-salon.
// Local frame: origin on the floor in the middle of the room, x east, z south.
// Angles run from the north window, east positive. Heights are metres above
// the salon floor, which lies one step below the gallery.
import * as T from 'three'
import { both, drum, finish, group, relief } from '../../kit/kit.ts'
import { paintedForm, painting, paper } from '../../kit/paintings.ts'
import { solid } from '../../kit/signs/solid.ts'
import { letter } from '../../kit/signs/sticks.ts'
import { clamp, ease, fuse, painted, sheet, slab, sown, turned, type V3 } from '../../kit/southKit.ts'
import { diningRoom } from './diningRoom.ts'
import { bathRoom } from './bathroom.ts'
import { bathroom, bedroom, dining, grand, study } from './hotelSites.ts'
import { bedroomRoom } from './bedroom.ts'
import { studyRoom } from './study.ts'
import { clear } from './laliqueHall.ts'
import { cloud, mix, shade } from './plumet.ts'
import { salonFurniture } from './salonFurniture.ts'

const { a, b, step, frieze, cornice, frame, plinth, dome, panel, windows, opening } = grand
const rad = Math.PI / 180
export const put = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('grand-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)
export const named = (name: string, g: T.BufferGeometry) => {
  g.name = name
  return g
}
// Point of the oval, moved inward.
const ring = (t: number, off = 0): [number, number] => [
  (a - off) * Math.sin(t * rad),
  -(b - off) * Math.cos(t * rad),
]
// Stand a group on the wall at an angle, its z into the room.
export function onWall(t: number, off: number, fn: () => void) {
  const [x, z] = ring(t)
  const nx = -Math.sin(t * rad) / a,
    nz = Math.cos(t * rad) / b,
    l = Math.hypot(nx, nz)
  group(x + (nx / l) * off, 0, z + (nz / l) * off, Math.atan2(-nx, nz) / rad, fn)
}
const gilt = 0xa9987a,
  pale = 0xd9d5cb,
  white = 0xe6e2d8
const curve = (
  from: number,
  to: number,
  y: number,
  Y: number,
  off: number | ((u: number) => number),
  paint: number | ((x: number, y: number, z: number) => number),
  n = Math.max(2, Math.ceil(Math.abs(to - from) / 2.5)),
  out = false,
) =>
  sheet(
    n,
    1,
    (u, v) => {
      const [x, z] = ring(from + (to - from) * u, typeof off === 'number' ? off : off(u))
      return [x, y + (Y - y) * v, z]
    },
    paint,
    out,
  )
// Flat strip of the oval between two insets, facing down or up.
const lip = (
  from: number,
  to: number,
  y: number,
  inner: number,
  outer: number,
  paint: number,
  up = false,
) =>
  sheet(
    Math.max(2, Math.ceil(Math.abs(to - from) / 2.5)),
    1,
    (u, v) => {
      const [x, z] = ring(
        from + (to - from) * u,
        up ? inner + (outer - inner) * v : outer + (inner - outer) * v,
      )
      return [x, y, z]
    },
    paint,
  )
// Upright flutes as a small depth along the wall.
const flutes = (count: number, deep: number) => (u: number) =>
  deep * Math.abs(Math.sin(u * count * Math.PI)) ** 0.7

const half = (panel.to - panel.from) / 2
// Stretches of wall as angle ranges on the east side; the west repeats them.
const runs: [number, number][] = [
  [windows.half, windows.side - windows.wide],
  [windows.side + windows.wide, panel.from],
  [panel.from, panel.to],
  [panel.to, opening.silk],
]
const flat = (t: number): [number, number] => {
  const p = ring(panel.from),
    q = ring(panel.to),
    u = (t - panel.from) / (panel.to - panel.from)
  return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]
}

// ------------------------------------------------------------------ silk
// Woven by Cornille after Henri Stéphany. The repeat was traced from the piece
// in the Art Institute of Chicago; its size and height from the photographs.
const repeat = { w: 1.09, h: 1.09 * (1496 / 1024), basket: 3.72 }
// The part of the east panel that stands behind the marble of the hearth.
const hole = [0.17, 0.83]
const sides = [
  [panel.from, panel.from + 2 * half * hole[0]],
  [panel.from + 2 * half * hole[1], panel.to],
]
function silk() {
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (const s of both)
    runs.forEach(([from, to], k) => {
      const fire = s > 0 && k === 2
      const n = fire ? 3 : k === 2 ? 1 : 10
      const line = Array.from({ length: n + 1 }, (_, i) => {
        const t = from + (to - from) * (fire ? [0, ...hole, 1][i] : i / n)
        const [x, z] = k === 2 ? flat(t) : ring(t)
        return [x * s, z]
      })
      if (s < 0) line.reverse()
      const long = line.reduce(
        (l, p, i) => (i ? l + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0),
        0,
      )
      let run = 0
      const first = points.length / 3
      line.forEach((p, i) => {
        if (i) run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
        for (const y of [plinth, frieze]) {
          points.push(p[0], y, p[1])
          uv.push(0.5 + (run - long / 2) / repeat.w, 0.33 + (y - repeat.basket) / repeat.h)
        }
        if (!i) return
        const q = first + 2 * i
        if (fire && i === 2) return
        index.push(q - 2, q, q - 1, q, q + 1, q - 1)
      })
      if (!fire) return
      // Behind the marble the silk stops short, or it would hang in the fire.
      const [p, q] = [first + 2, first + 4]
      const low = [p, q].map((j) => {
        points.push(points[3 * j], 1, points[3 * j + 2])
        uv.push(uv[2 * j], 0.33 + (1 - repeat.basket) / repeat.h)
        return points.length / 3 - 1
      })
      index.push(low[0], low[1], p + 1, low[1], q + 1, p + 1)
    })
  paper('salon-silk', points, uv, index, { tone: 0x8f8d90, oil: true })
}

// ----------------------------------------------------------------- shell
const stripes = (
  key: string,
  y: number,
  Y: number,
  pitch: number,
  deep: number,
  tone: number,
  ranges: [number, number][],
) =>
  put(key, () =>
    named(
      'indoors',
      fuse(
        ...ranges.map(([from, to]) => {
          const long = (Math.abs(to - from) * rad * (a + b)) / 2
          const count = Math.max(1, Math.round(long / pitch))
          return curve(from, to, y, Y, flutes(count, deep), tone, count * 6)
        }),
      ),
    ),
  )
const all = (list: [number, number][]) =>
  list.flatMap(([from, to]) => [
    [from, to],
    [-to, -from],
  ]) as [number, number][]
function mouldings() {
  const parts: T.BufferGeometry[] = []
  const silks = all(runs)
  for (const [from, to] of silks) {
    // Nothing of the foot runs through the hearth.
    const foot = from === panel.from ? sides : [[from, to]]
    for (const [q, Q] of foot)
      parts.push(
        curve(q, Q, plinth - 0.03, plinth + 0.012, 0.03, pale),
        lip(q, Q, plinth + 0.012, 0, 0.03, pale, true),
        curve(q, Q, plinth + 0.012, plinth + 0.04, 0.012, gilt),
      )
    parts.push(
      curve(from, to, frieze - 0.03, frieze, 0.014, gilt),
      curve(from, to, frieze, frieze + 0.012, 0.03, pale),
    )
  }
  // The gilt band under the dome breaks at the taller window frames.
  const bands: [number, number][] = [
    [windows.half, windows.side - windows.wide],
    [windows.side + windows.wide, 180],
  ]
  for (const [from, to] of all(bands))
    parts.push(
      curve(from, to, cornice - 0.055, cornice, 0.06, 0x8d7444),
      lip(from, to, cornice - 0.055, 0, 0.06, 0x7c663c),
      curve(from, to, cornice, cornice + 0.02, 0.045, 0x5f4c2e),
    )
  // Gilt edges at the ends of every stretch of silk.
  for (const s of both)
    for (const [k, t] of [
      runs[0][0],
      runs[0][1],
      runs[1][0],
      runs[1][1],
      runs[2][1],
      runs[3][1],
    ].entries()) {
      const [x, z] = ring(s * t, 0.008)
      parts.push(
        slab(0, plinth, 0, k === 5 ? 0.05 : 0.018, frieze - plinth, 0.024, gilt)
          .rotateY(-Math.atan2(-Math.sin(s * t * rad) / a, Math.cos(t * rad) / b))
          .translate(x, 0, z),
      )
    }
  return named('indoors', fuse(...parts))
}
function windowFrame(wide: number) {
  // A gilt surround that stands proud of the silk and breaks into the dome.
  const w = 0.075,
    d = 0.09
  const parts = [slab(0, frame - w, d / 2 - 0.02, 2 * wide, w, d, gilt)]
  for (const s of both) {
    parts.push(slab(s * (wide - w / 2), 0, d / 2 - 0.02, w, frame, d, gilt))
    parts.push(slab(s * (wide - w - 0.008), 0, d / 2 + 0.012, 0.016, frame - w, 0.02, 0x8d7444))
  }
  return named('indoors', fuse(...parts))
}
// Grey silk curtains, close at the top and held apart below, over a bright net.
// fra01_ruhlmann_02f shows them from near by: some seven deep folds to a side,
// each of its own width, that wander on their way down and crush a little below.
function curtains(wide: number) {
  const top = frame - 0.03,
    w = wide - 0.075
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    const hang = (u: number, v: number) => {
      const y = 0.015 + (top - 0.015) * v
      const inner = w * (0.02 + 0.6 * ease(top, 1.1, y) ** 1.35)
      const q = s > 0 ? u : 1 - u
      const own = q * 5 + s * 3.1
      const turn = 6.8 * q + 0.75 * cloud(own, 0.4) + 0.3 * cloud(own * 1.7, y * 0.45 + 9)
      const wave = Math.sin(turn * Math.PI * 2)
      // Broad fronts and narrow hollows.
      const fold = 1 - 2 * (0.5 - 0.5 * wave) ** 1.7
      const deep = 0.02 + 0.034 * cloud(own * 1.3 + 7, y * 0.3) * (0.5 + 0.5 * ease(top, 3.4, y))
      const small = 0.006 * Math.sin(turn * 17 + 2 * cloud(own, y)) * ease(top, 3, y)
      const crush = 0.012 * (cloud(q * 9, y * 13) - 0.5) * ease(1.5, 0.3, y)
      return {
        at: [
          s * (inner + (w - inner) * q),
          y,
          -0.03 + 0.05 * ease(4.35, 4.65, y) + deep * fold + small + crush,
        ] as V3,
        fold,
      }
    }
    const folds: number[] = []
    let k = 0
    parts.push(
      sheet(
        150,
        40,
        (u, v) => {
          const { at, fold } = hang(u, v)
          folds.push(fold)
          return at
        },
        (x, y) => {
          const near = Math.abs(x) / w,
            f = folds[k++]
          return shade(
            0x7e7f84,
            0.8 + 0.2 * f + 0.1 * (cloud(x * 14, y * 0.8) - 0.5) - 0.12 * ease(0.9, 1, near),
          )
        },
      ),
    )
  }
  return named('indoors', fuse(...parts))
}
const net = (wide: number) =>
  named(
    'lit net',
    sheet(
      110,
      90,
      (u, v) => [
        (u * 2 - 1) * (wide - 0.06),
        0.01 + (frame + 0.18) * v,
        -0.14 + 0.008 * Math.sin(u * 160),
      ],
      (x, y) =>
        shade(
          0xa9a79f,
          0.86 +
            0.07 * Math.sin(x * 74 + 1.4 * Math.sin(x * 23)) +
            0.07 * cloud(x * 9, y * 0.4) +
            0.03 * (y / 5) -
            // The bar of the window and the green of the garden show through.
            0.2 * Math.exp(-(((y - 2.36) / 0.035) ** 2)) -
            0.3 * (1 - ease(0.7, 1.7, y + 0.16 * cloud(x * 4, 3))),
        ),
    ),
  )
function openings() {
  for (const t of [-windows.side, 0, windows.side]) {
    const w = t ? windows.wide : windows.half
    const [p, q] = [ring(t - w), ring(t + w)]
    const wide = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2
    const key = t ? 'side' : 'north'
    // Stand on the chord, so that both edges meet the silk.
    group((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]) / rad, () => {
      put('frame-' + key, () => windowFrame(wide))
      put('curtain-' + key, () => curtains(wide))
      put('net-' + key, () => net(wide))
    })
  }
}
// The dome by Louis Rigal. Its two halves are alike, turned about the lamp.
function vault() {
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const [nu, nv] = [96, 26]
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const t = -180 + (360 * i) / nu,
        p = (90 * j) / nv
      const c = Math.cos(p * rad)
      points.push(
        a * c * Math.sin(t * rad),
        cornice - 0.02 + dome * Math.sin(p * rad),
        -b * c * Math.cos(t * rad),
      )
      uv.push((t + 15) / 180, p / 90)
      if (!i || !j) continue
      const d = j * (nu + 1) + i
      index.push(d - nu - 2, d - nu - 1, d, d - nu - 2, d, d - 1)
    }
  paper('salon-dome', points, uv, index, { tone: 0x3d241c, oil: true })
}

// Plain backs behind the silk and over the dome, which keep the sun out.
const shell = () =>
  fuse(
    // Open behind the three windows, or no day comes in through the nets.
    ...[
      [-opening.edge, -windows.side - windows.wide],
      [-windows.side + windows.wide, -windows.half],
      [windows.half, windows.side - windows.wide],
      [windows.side + windows.wide, opening.edge],
    ].map(([from, to]) => curve(from, to, -0.05, cornice, -0.2, white, 15)),
    curve(opening.edge, 360 - opening.edge, frieze + 0.03, cornice, -0.2, white, 20),
    sheet(
      60,
      14,
      (u, v) => {
        const [t, p] = [(-180 + 360 * u) * rad, 90 * v * rad]
        const c = Math.cos(p)
        return [
          (a + 0.2) * c * Math.sin(t),
          cornice + (dome + 0.12) * Math.sin(p),
          -(b + 0.2) * c * Math.cos(t),
        ]
      },
      white,
    ),
  )

// ----------------------------------------------------------------- floor
function carpet() {
  // One quarter was joined from four photographs. The other three are the same.
  const wide = 3.053,
    deep = 3.718,
    edge = 0.965
  const points: number[] = [0, 0.014, 0],
    uv: number[] = [0, 1],
    index: number[] = []
  const n = 96
  for (const q of [0.5, 1])
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2
      const x = q * edge * wide * Math.sin(t),
        z = q * edge * deep * Math.cos(t)
      points.push(x, 0.014, z)
      uv.push(x / wide, 1 + z / deep)
    }
  for (let i = 0; i < n; i++) {
    const p = 1 + i,
      q = n + 2 + i
    index.push(0, p, p + 1, p, q, q + 1, p, q + 1, p + 1)
  }
  paper('salon-carpet', points, uv, index, { tone: 0x5d6478, mirror: true })
  put('carpet edge', () => {
    const rim = (q: number, y: number, Q: number, Y: number, paint: number) =>
      sheet(
        n,
        1,
        (u, v) => {
          const t = u * Math.PI * 2,
            k = q + (Q - q) * v
          return [k * wide * Math.sin(t), y + (Y - y) * v, k * deep * Math.cos(t)]
        },
        paint,
      )
    return fuse(
      rim(edge + 0.004, 0, edge, 0.014, 0x3b3f4c),
      rim(edge, 0.0145, edge - 0.006, 0.015, 0xb7b1a2),
    )
  })
}
// Oak floor, stained grey, its strips laid across the room.
const floor = () =>
  sheet(
    110,
    120,
    (u, v) => {
      // The sheet's square is drawn out to fill the oval.
      const x = u * 2 - 1,
        z = 1 - v * 2
      return [a * x * Math.sqrt(1 - (z * z) / 2), 0, b * z * Math.sqrt(1 - (x * x) / 2)]
    },
    (x, _y, z) => {
      const strip = Math.floor(z / 0.09)
      const n = Math.sin(strip * 91.7 + Math.floor((x + 9 + (strip % 5) * 0.31) / 1.1) * 47.3) * 43758.5
      return shade(0x77726b, 0.86 + 0.2 * (n - Math.floor(n)) + 0.04 * cloud(x * 3, z * 40))
    },
  )

// ------------------------------------------------- columns and the gallery
const { ceiling, door, back, side, soffit } = grand.gallery
function galleryShell() {
  const plaster = (x: number, y: number, z: number) =>
    shade(white, 0.985 + 0.008 * cloud(x * 0.4 + z, y * 0.3))
  const parts: T.BufferGeometry[] = []
  const wall = (x: number, X: number, y: number, Y: number, z: number, Z: number) =>
    parts.push(slab((x + X) / 2, y - 0.002, (z + Z) / 2, X - x + 0.004, Y - y + 0.004, Z - z, plaster))
  // Broad pilasters where the silk ends, then the band over the openings.
  for (const s of both) {
    parts.push(
      curve(
        ...((s > 0 ? [opening.silk, opening.edge] : [-opening.edge, -opening.silk]) as [number, number]),
        0,
        frieze,
        0,
        plaster,
        2,
      ),
    )
    // The solid pier behind it, cut square across the wall.
    const line = [128, 130, 132, 134, 136, opening.edge].map((t) => ring(t, t < 133 ? -0.05 : -0.01))
    line.push(ring(opening.edge, -0.42), [3.35, 3.26], [3.35, 2.4])
    const pier = new T.Shape(line.map(([x, z]) => new T.Vector2(s * x, -z)))
    const g = new T.ExtrudeGeometry(pier, { depth: ceiling, bevelEnabled: false }).rotateX(-Math.PI / 2)
    g.deleteAttribute('uv')
    parts.push(painted(g, white))
  }
  parts.push(
    lip(opening.edge - 0.5, 360 - opening.edge + 0.5, frieze, -0.3, 0, white),
    curve(opening.edge - 0.5, 360 - opening.edge + 0.5, frieze, ceiling, -0.3, plaster, 24, true),
  )
  const top = soffit + step
  // East and west walls of the high bay over the low openings.
  for (const s of both) {
    const q = (m: number, M: number) => (s > 0 ? [m, M] : [-M, -m]) as [number, number]
    wall(...q(side, side + 0.2), top, ceiling, 3.2, back)
    // Square pier at the end of each opening.
    wall(...q(side, side + 0.32), 0, top, back - 0.32, back)
  }
  // South wall: the wide shallow light over the doors and two deeper ones.
  const { half: w, sill, low, head, inner } = grand.gallery.light
  wall(-inner, inner, step, sill, back, back + 0.1)
  for (const s of both) {
    const q = (m: number, M: number) => (s > 0 ? [m, M] : [-M, -m]) as [number, number]
    wall(...q(inner, w), step, low, back, back + 0.1)
    wall(...q(w, side), step, ceiling, back, back + 0.1)
    // The low bays beside, closed at the foot of the bath and the study.
    // The west one opens into the study, the east one over a kerb into the bathroom.
    if (s > 0) {
      const { low, end } = grand.gallery
      const middle = bathroom.x - bathroom.w / 2
      const [m0, m1] = [middle - bathroom.bath.open, middle + bathroom.bath.open]
      wall(side, m0, step, top + 0.3, low, low + 0.08)
      wall(m1, end, step, top + 0.3, low, low + 0.08)
      wall(m0, m1, step + bathroom.soffit, top + 0.3, low, low + 0.08)
    }
  }
  wall(-w, w, head, ceiling, back, back + 0.1)
  // Its ceiling stops at the round wall, so that none of it shows in the dome.
  const start = opening.edge - 0.5
  const cover = Array.from({ length: 25 }, (_, i) => ring(start + ((360 - 2 * start) * i) / 24, -0.28))
  cover.push([-side - 0.1, cover[24][1]], [-side - 0.1, back + 0.1], [side + 0.1, back + 0.1])
  cover.push([side + 0.1, cover[0][1]])
  const lid = new T.ExtrudeGeometry(new T.Shape(cover.map(([x, z]) => new T.Vector2(x, -z))), {
    depth: 0.05,
    bevelEnabled: false,
  })
  lid
    .rotateX(-Math.PI / 2)
    .translate(0, ceiling, 0)
    .deleteAttribute('uv')
  parts.push(painted(lid, white))
  // West end of the gallery, open toward the dining room between its piers.
  const { bay } = dining
  const [corner, line, out] = [dining.x + dining.w, dining.z + dining.d, dining.x]
  wall(out - 0.05, study.x - study.wide + 0.02, step, top + 0.3, bay.south, bay.south + 0.1)
  wall(out - 0.05, -side, top + 0.2, top + 0.25, line + 0.3, back)
  wall(corner, -side, top + 0.2, top + 0.25, 2.3, line + 0.3)
  wall(out - 0.06, out, step, top + 0.3, line, bay.from)
  wall(out - 0.06, out, step, top + 0.3, bay.to, bay.south)
  wall(out - 0.06, out, step, step + bay.sill, bay.from, bay.to)
  wall(out - 0.06, out, step + bay.top, top + 0.3, bay.from, bay.to)
  // Its side of the piers and of the beam is white like the rest.
  for (const [a, b] of dining.piers)
    wall(out + a + 0.002, out + b - 0.002, step, top + 0.3, line + 0.296, line + 0.34)
  wall(out, corner, step + dining.head, top + 0.3, line + 0.003, line + 0.34)
  wall(corner, corner + 0.12, step, top + 0.3, 3.2, line + 0.34)
  for (const s of both) {
    const q = (m: number, M: number) => (s > 0 ? [m, M] : [-M, -m]) as [number, number]
    if (s > 0) wall(...q(side, grand.gallery.end + 0.05), top + 0.2, top + 0.25, 2.3, back)
  }
  wall(corner, -3.3, step, top + 0.3, 3.1, 3.2)
  // Passage from the avenue door.
  const { x, north, south, high } = grand.passage
  // Its north wall opens into the bedroom.
  const [m0, m1] = bedroom.mouth.at.map((v) => bedroom.x + v)
  wall(3.3, m0, step, high, north - 0.06, north)
  // Behind it, over the joint with the bedroom's wall, where a hairline of day came through.
  wall(bedroom.x - 0.4, m0 - 0.1, step, high, north - 0.1, north - 0.05)
  wall(m1, x, step, high, north - 0.06, north)
  wall(m0, m1, step + bedroom.mouth.high, high, north - 0.06, north)
  wall(side + 0.1, x, high, high + 0.05, north, south + 0.02)
  // Its south wall leaves the boudoir's doorway open.
  const { from, to, head: lintel } = grand.passage.boudoir
  wall(grand.gallery.end, from, step, high, south, south + 0.05)
  wall(to, x, step, high, south, south + 0.05)
  wall(from, to, lintel, high, south, south + 0.05)
  wall(grand.gallery.end, grand.gallery.end + 0.06, step, high, south, grand.gallery.low)
  // Inner face of the avenue wall round the door.
  const { near, far, head: tall } = grand.passage.door
  wall(x, x + 0.05, step, high, north, near)
  wall(x, x + 0.05, step, high, far, south)
  wall(x, x + 0.05, tall, high, near, far)
  return named('indoors', fuse(...parts))
}
function galleryFloor() {
  const stone = (x: number, _y: number, z: number) => {
    const joint = Math.min(Math.abs(((x * 2 + 100) % 1) - 0.5), Math.abs(((z * 2 + 100) % 1) - 0.5))
    return shade(0xb9b2a4, (joint < 0.006 ? 0.88 : 0.96) + 0.06 * cloud(x * 4, z * 4))
  }
  const tuft = (x: number, _y: number, z: number) =>
    shade(0x5f554c, 0.8 + 0.22 * cloud(x * 5, z * 60) + 0.1 * Math.sin(z * 260))
  const flatOn = (
    x: number,
    X: number,
    z: number,
    Z: number,
    y: number,
    paint: typeof stone,
    nu: number,
    nv: number,
  ) => sheet(nu, nv, (u, v) => [x + (X - x) * u, y, Z + (z - Z) * v], paint)
  const { x, north, south } = grand.passage
  const { end, low } = grand.gallery
  // The step follows the oval between the two pilasters.
  const from = opening.edge,
    to = 360 - opening.edge
  const inner = 0.52
  return fuse(
    sheet(
      48,
      1,
      (u, v) => {
        const [X, Z] = ring(from + (to - from) * u, inner)
        return v ? [X * 1.2, step, back] : [X, step, Z]
      },
      stone,
      true,
    ),
    curve(from, to, 0, step, inner, 0xaaa394, 48),
    flatOn(2.45, x + 0.4, north, south + 0.3, step - 0.002, stone, 60, 20),
    flatOn(2.45, side, south - 0.2, back, step - 0.002, stone, 8, 24),
    flatOn(side, end, south - 0.2, bathroom.z - bathroom.bath.back + 0.01, step - 0.002, stone, 26, 18),
    flatOn(-end, -2.4, 2.4, back, step - 0.002, stone, 24, 30),
    flatOn(dining.x - 0.05, -end, dining.z + dining.d + 0.3, back, step - 0.002, stone, 20, 24),
    // Long coarse runners of dark wool lie over the stone (ruhlmann-1925-51).
    flatOn(2.7, x - 0.35, north + 0.42, south - 0.3, step + 0.012, tuft, 90, 90),
    flatOn(dining.x + 0.6, end - 0.4, 4.95, low - 0.3, step + 0.014, tuft, 140, 110),
  )
}
function column() {
  const r = opening.column.r
  return named(
    'indoors',
    fuse(
      turned(
        [
          [r + 0.012, 0],
          [r + 0.012, 0.05],
          [r, 0.05],
          [r, frieze - 0.03],
          [r + 0.012, frieze - 0.03],
          [r + 0.012, frieze],
        ],
        48,
        white,
      ),
    ),
  )
}
const highNet = (w: number, h: number) =>
  named(
    'lit high net',
    sheet(
      70,
      2,
      (u, v) => [(u - 0.5) * w, h * v, 0.02 * Math.sin(u * 70)],
      (x, y) =>
        shade(0xaaa69b, 0.8 + 0.12 * Math.sin(x * 34 + Math.sin(x * 11)) + 0.08 * cloud(x * 6, y)),
      true,
    ),
  )

// ------------------------------------------------------------- the names
// Read from ruhlmann-1925-10 and -11 together. Each shows what the column hides
// in the other; the few letters hidden in both are left out.
const lines: [left: [string, number][], right: string][] = [
  [
    [
      ['LES SCULPTEURS', 0.45],
      ['J.BERNARD.', 1],
    ],
    'BOURDELLE.DEJEAN',
  ],
  [[['DESPIAU.FOUCAULT.', 1]], 'HAIRON.JEANNIOT'],
  [
    [
      ['EVE', 0.5],
      ['LE BOURGEOIS.', 1],
    ],
    'POMPON',
  ],
  [
    [
      ['TEMPORAL.', 1],
      ['LES PEINTRES', 0.45],
      ['BON', 1],
    ],
    'DUPAS',
  ],
  [[['GAUDISSARD.JAULMES.', 1]], 'MARRET.REBOUSSIN'],
  [[['RIGAL.RUDNICKI.', 1]], 'STEPHANY.L.VOGUET'],
  [
    [
      ['LES DECORATEURS', 0.45],
      ['E.BRANDT.', 1],
    ],
    'BOILEAU',
  ],
  [[['CARRIERE.JALLOT.', 1]], 'JOURDAIN.RAPIN'],
  [
    [
      ['RUHLMANN.', 1],
      ['LES CERAMISTES', 0.45],
    ],
    'DECOEUR.LENOBLE',
  ],
  [
    [
      ['MAYODON.', 1],
      ['L ORFEVRE', 0.45],
      ['PUIFORCAT', 1],
    ],
    '',
  ],
  [
    [
      ['LINOSSIER.', 1],
      ['LE VERRIER', 0.45],
      ['DECORCHEMONT', 1],
    ],
    '',
  ],
  [[['LEGRAIN.KIEFFER.', 1]], ''],
]
const widths: Record<string, number> = {
  I: 0.02,
  '.': 0.14,
  ' ': 0.3,
  J: 0.34,
  E: 0.4,
  F: 0.38,
  L: 0.38,
  M: 0.72,
  O: 0.6,
  C: 0.52,
  D: 0.54,
  G: 0.56,
  N: 0.54,
  A: 0.62,
  V: 0.58,
  U: 0.5,
  R: 0.46,
  B: 0.44,
  P: 0.42,
  S: 0.42,
  T: 0.5,
}
// ------------------------------------------------------- cases in the gallery
// ruhlmann-1925-51 shows tall cases on dark plinths at the west end, with bowls
// and vases on glass shelves. The pots are too small in it to be named: these
// are plain stoneware shapes of the time.
const showcase = { w: 1.7, d: 0.42, foot: 0.24, head: 1.98 }
function caseFrame(w: number = showcase.w) {
  const { d, foot, head } = showcase
  const dark = 0x1c1a18
  const parts = [
    slab(0, 0, 0, w + 0.05, 0.1, d + 0.05, dark),
    slab(0, 0.1, 0, w, foot - 0.1, d, 0x282421),
    slab(0, head, 0, w, 0.025, d, 0x8d8a82),
  ]
  for (const x of both)
    for (const z of both)
      parts.push(
        slab(x * (w / 2 - 0.009), foot, z * (d / 2 - 0.009), 0.018, head - foot, 0.018, 0x8d8a82),
      )
  return named('glazed case', fuse(...parts))
}
function casePots() {
  const parts: T.BufferGeometry[] = []
  const pot = (x: number, y: number, r: number, h: number, kind: number, tone: number) => {
    const line: [number, number][] =
      kind === 0 // open bowl on a small foot
        ? [
            [0.36, 0],
            [0.36, 0.1],
            [0.62, 0.25],
            [0.88, 0.6],
            [1, 1],
            [0.95, 1],
            [0.8, 0.6],
            [0, 0.2],
          ]
        : kind === 1 // full round vase
          ? [
              [0.45, 0],
              [0.8, 0.18],
              [1, 0.48],
              [0.86, 0.78],
              [0.5, 0.92],
              [0.54, 1],
              [0.46, 1],
              [0.4, 0.9],
            ]
          : [
              [0.6, 0],
              [0.72, 0.3],
              [0.95, 0.72],
              [0.9, 0.9],
              [0.7, 1],
              [0.62, 0.97],
            ]
    const fine = new T.CatmullRomCurve3(line.map(([q, u]) => new T.Vector3(q * r, u * h, 0)))
    parts.push(
      turned(
        fine.getPoints(28).map((p) => [Math.max(0, p.x), p.y] as [number, number]),
        36,
        (px, py, pz) => shade(tone, 0.86 + 0.16 * cloud((px + pz) * 40, py * 26)),
      ).translate(x, y, 0.01),
    )
  }
  const clay = [0x6f5f4c, 0x8f8a7a, 0x4b5550, 0x77503c, 0xa59b86, 0x39404a]
  for (const [i, y] of [0.25, 0.71, 1.15, 1.56].entries())
    for (let k = 0; k < 4; k++) {
      const n = i * 4 + k,
        kind = (n * 5 + i) % 3
      pot(
        -0.57 + k * 0.38 + 0.05 * Math.sin(n * 2.7),
        y,
        kind === 0 ? 0.105 : 0.075,
        kind === 0 ? 0.085 : 0.17 + 0.04 * Math.sin(n),
        kind,
        clay[(n * 7 + i) % 6],
      )
    }
  return named('glazed pots', fuse(...parts))
}
// Bindings stood up behind the glass, as ruhlmann-1925-50 shows them. Their covers are
// too coarse there to copy, so they stay plain.
function caseBooks() {
  const parts: T.BufferGeometry[] = []
  const covers = [0x2c2a2d, 0x57322a, 0xb7ad97, 0x3a4149, 0x7d6a4c, 0x8f8b80]
  for (const [i, y] of [0.25, 0.71, 1.15, 1.56].entries())
    for (let k = 0; k < 3; k++) {
      const n = i * 3 + k,
        h = 0.2 + 0.05 * Math.abs(Math.sin(n * 2.3)),
        w = h * (0.72 + 0.08 * Math.sin(n * 5.1))
      const book = fuse(
        slab(0, 0, 0.012, w, h, 0.004, covers[(n * 5 + i) % 6]),
        slab(0.004, 0.004, 0, w - 0.01, h - 0.008, 0.02, 0xcfc6b0),
        slab(0, 0, -0.012, w, h, 0.004, covers[(n * 5 + i) % 6]),
        slab(-w / 2, 0, 0, 0.004, h, 0.028, covers[(n * 5 + i) % 6]),
      )
      parts.push(
        book
          .rotateX(-0.2)
          .rotateY(0.5 * Math.sin(n * 1.9))
          .translate(-0.33 + k * 0.33, y + 0.006, -0.02),
      )
    }
  return named('glazed books', fuse(...parts))
}
function cases() {
  const { gallery } = grand
  const { d, foot, head } = showcase
  for (const [x, z, turn, w] of [
    [-4.0, 3.43, 0, 1.12],
    [-7.82, dining.bay.south - 0.24, 180, 1.45],
  ])
    group(x, step, z, turn, () => {
      const books = w < 1.2
      const kind = books ? 'book case' : 'case'
      put(kind, () => caseFrame(w))
      put(kind + ' goods', books ? caseBooks : casePots)
      put(kind + ' glass', () =>
        clear([
          [0, foot, d / 2 - 0.004, w - 0.03, head - foot],
          [-w / 2 + 0.004, foot, 0, d - 0.03, head - foot, -Math.PI / 2],
          [w / 2 - 0.004, foot, 0, d - 0.03, head - foot, Math.PI / 2],
        ]),
      )
      put(kind + ' shelves', () =>
        named(
          'glazed shelves',
          fuse(
            ...[0.7, 1.14, 1.55].map((y) => slab(0, y - 0.003, 0, w - 0.03, 0.008, d - 0.04, 0xa9b3ae)),
          ),
        ),
      )
    })
}
function names() {
  const cap = 0.082,
    pitch = 0.112,
    long = 1.74
  const forms: ReturnType<typeof letter>[] = []
  const write = (text: string, x: number, y: number, h: number, draw = true) => {
    for (const c of text) {
      const w = (widths[c] ?? 0.48) * h
      if (draw && c === '.') forms.push(letter('I', x + 0.02 * h, x + 0.11 * h, y, 0.1 * h, 0.09 * h))
      else if (draw && c !== ' ') forms.push(letter(c, x, x + w, y, h, 0.075 * h))
      x += w + 0.17 * h
    }
    return x
  }
  lines.forEach(([left, right], i) => {
    const y = -i * pitch - (i > 5 ? 0.02 : 0)
    let x = 0
    for (const [text, size] of left) x = write(text, x, y, cap * size) + 0.02
    if (right) write(right, long - write(right, 0, 0, cap, false), y, cap)
  })
  return painted(solid(forms.flat(), 0, 0.0015), 0x6d675c)
}

// ----------------------------------------------------- Edgar Brandt's doors
// Drawn from the square photograph ealp_0_248 on a grid of its own pixels.
const px = 1 / 595
const iron = (x: number, y: number, z: number) =>
  mix(0x1d1b19, 0x6b604d, clamp(0.25 + 0.9 * z * 20 + 0.35 * cloud(x * 30, y * 30)))
const wire = (points: [number, number][], r: number, steps = points.length * 5) => {
  const line = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x * px, -y * px, 0)))
  return painted(new T.TubeGeometry(line, steps, r * px, 6), iron)
}
// Spiral from its rim to its eye. Angles in degrees, y down as in the photograph.
const curl = (
  x: number,
  y: number,
  r: number,
  from: number,
  sweep: number,
  eye = 0.35,
): [number, number][] =>
  Array.from({ length: 14 }, (_, i) => {
    const t = i / 13,
      q = r * (1 - (1 - eye) * t ** 1.4),
      g = (from + sweep * t) * rad
    return [x + q * Math.cos(g), y + q * Math.sin(g)]
  })
const flip = (list: [number, number][]) => list.map(([x, y]) => [-x, y] as [number, number])
// A ribbed ribbon along a line.
// Cast work shows the same face to the gallery and to the salon.
const twoFaced = (g: T.BufferGeometry) => {
  const back = g.clone().scale(1, 1, -1)
  const i = back.getIndex()!
  for (let k = 0; k < i.count; k += 3) {
    const q = i.getX(k)
    i.setX(k, i.getX(k + 1))
    i.setX(k + 1, q)
  }
  return fuse(g, back)
}
function ribbon(points: [number, number][], w: number, pitch: number) {
  const line = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x * px, -y * px, 0)))
  const long = line.getLength(),
    n = Math.round(long / (pitch * px)) * 4
  return twoFaced(
    sheet(
      n,
      2,
      (u, v) => {
        const p = line.getPointAt(u),
          t = line.getTangentAt(u)
        const q = (v - 0.5) * w * px
        return [
          p.x - t.y * q,
          p.y + t.x * q,
          0.004 + 0.008 * Math.abs(Math.sin((u * n * Math.PI) / 4)) * (v === 0.5 ? 1 : 0.4),
        ]
      },
      (_x, _y, z) => mix(0x3a342b, 0xb3a583, ease(0.005, 0.011, z)),
    ),
  )
}
const fan = (x: number, y: number, w: number, h: number) =>
  twoFaced(
    sheet(
      28,
      3,
      (u, v) => {
        const g = (u - 0.5) * 1.1
        return [
          (x + Math.sin(g) * w * (0.18 + 0.82 * v)) * px,
          (-y + h * v * (0.85 + 0.15 * Math.cos(g * 2))) * px,
          0.004 + 0.008 * Math.abs(Math.sin(u * 7 * Math.PI)) * v,
        ]
      },
      (_x, _y, z) => mix(0x3b342a, 0xa99a78, ease(0.004, 0.012, z)),
    ),
  )
const bead = (x: number, y: number, w: number, h: number) =>
  slab(x * px, -(y + h / 2) * px, 0.018, w * px, h * px, 0.012, 0x8f8266)
function cell() {
  const parts: T.BufferGeometry[] = []
  const main: [number, number][] = [
    [-160, 95],
    [-178, 82],
    [-172, 58],
    [-145, 52],
    [-118, 72],
    [-92, 140],
    [-62, 235],
    [-30, 305],
    [0, 340],
    [45, 372],
    [100, 390],
    [152, 372],
    [184, 318],
    [172, 262],
    [128, 232],
    [84, 250],
    [66, 292],
    [84, 328],
    [116, 330],
    [132, 308],
  ]
  for (const f of [(p: [number, number][]) => p, flip]) {
    parts.push(
      wire(f(main), 4.2, 90),
      wire(
        f([
          [118, 232],
          [104, 205],
          [108, 170],
          [128, 148],
          [152, 150],
          [166, 172],
          [158, 192],
          [142, 188],
        ]),
        3,
      ),
      wire(
        f([
          [108, 170],
          [100, 150],
          [86, 145],
        ]),
        2.4,
      ),
      wire(
        f([
          [118, 66],
          [96, 40],
          [100, 12],
          [124, 0],
          [150, 10],
          [152, 34],
          [134, 40],
        ]),
        3,
      ),
      fan(f([[146, 142]])[0][0], 142, 26, 26),
      wire(
        f([
          [0, 60],
          [22, 44],
          [30, 28],
          [44, 30],
        ]),
        2.6,
      ),
    )
  }
  parts.push(
    ribbon(
      [
        [-112, 74],
        [-92, 40],
        [-62, 20],
        [-30, 14],
        [0, 6],
        [30, 14],
        [62, 20],
        [92, 40],
        [112, 74],
      ],
      17,
      10,
    ),
    fan(0, 58, 24, 40),
    fan(0, 330, 40, 72),
  )
  return named('cast iron', fuse(...parts))
}
// The figures were traced from the same photograph into flat tones.
function plaques() {
  const plate = (
    x: number,
    y: number,
    w: number,
    h: number,
    u: number,
    v: number,
    U: number,
    V: number,
    shape: [number, number][],
  ) => {
    const g = new T.ShapeGeometry(new T.Shape(shape.map(([p, q]) => new T.Vector2(p, q))))
    const at = g.attributes.position,
      uv = g.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const [p, q] = [at.getX(i), at.getY(i)]
      uv.setXY(i, u + (U - u) * p, v + (V - v) * q)
      at.setXYZ(i, (x + (p - 0.5) * w) * px, (-y + (q - 0.5) * h) * px, 0.006)
    }
    return g
  }
  const cast = (g: T.BufferGeometry) => {
    const back = g.clone().rotateY(Math.PI)
    const at = back.attributes.position
    const mid = (g.computeBoundingBox(), g.boundingBox!.min.x + g.boundingBox!.max.x)
    for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + mid)
    for (const side of [g, back]) paintedForm('salon-dancers', side, 0x4a4234, 0.5)
  }
  const shield: [number, number][] = [
    [0.36, 0],
    [0.64, 0],
    [0.9, 0.68],
    [0.99, 0.79],
    [0.84, 0.86],
    [0.8, 0.985],
    [0.2, 0.985],
    [0.16, 0.86],
    [0.01, 0.79],
    [0.1, 0.68],
  ]
  for (let c = 0; c < 2; c++)
    for (let r = 0; r < 3; r++)
      cast(
        plate(
          c ? 212 : -212,
          170 + 395 * r + 46,
          160,
          200,
          c / 4,
          1 - (r + 1) / 3,
          (c + 1) / 4,
          1 - r / 3,
          shield,
        ),
      )
  const crest: [number, number][] = [
    [0.33, 0.17],
    [0.6, 0.17],
    [0.97, 0.52],
    [0.8, 0.58],
    [0.7, 0.72],
    [0.6, 0.8],
    [0.36, 0.8],
    [0.28, 0.72],
    [0.17, 0.58],
    [0.03, 0.52],
  ]
  cast(plate(0, -230, 340, 266, 0.5, 1 - 300 / 720, 1, 1, crest))
}
function doorFrame() {
  const dark = 0x1f1d1b
  const parts: T.BufferGeometry[] = []
  const bar = (x: number, y: number, X: number, Y: number, d = 0.04, tone = dark) =>
    parts.push(slab(((x + X) / 2) * px, -Y * px, 0, (X - x) * px, (Y - y) * px, d, tone))
  // Stiles, rails, and the ribbed bead round the pair of leaves.
  for (const s of both) {
    const q = (m: number, M: number) => (s > 0 ? [m, M] : [-M, -m]) as [number, number]
    const side = (m: number, M: number, y: number, Y: number, d?: number) => {
      const [p, P] = q(m, M)
      bar(p, y, P, Y, d)
    }
    side(425, 445, -50, 1260, 0.06)
    side(400, 425, -30, 1220)
    side(2, 22, -30, 1220)
    side(2, 425, 1190, 1250)
    side(2, 425, -30, 0)
    for (let y = -40; y < 1250; y += 12) parts.push(bead(s * 436, y, 16, 8))
    for (let y = 6; y < 1190; y += 14) for (const x of [396, 27]) parts.push(bead(s * x, y, 6, 8))
    for (let x = 34; x < 392; x += 14) for (const y of [4, 1186]) parts.push(bead(s * x, y, 8, 6))
  }
  bar(-450, -72, 450, -50, 0.07)
  for (let x = -440; x < 445; x += 12) parts.push(bead(x, -50, 7, 18))
  bar(-420, -96, 420, -76, 0.05, 0x3a342b)
  // The pale lever handle.
  for (const e of both) parts.push(slab(0.075, -742 * px, e * 0.035, 0.1, 0.018, 0.016, 0xb9ae95))
  // Crest: the scalloped ribbon and the scrolls under it.
  const outline: [number, number][] = [
    [-385, -128],
    [-400, -165],
    [-372, -172],
    [-352, -140],
    [-372, -108],
    [-335, -118],
    [-312, -170],
    [-300, -230],
  ]
  const lobes: [number, number][] = [
    [-268, -262],
    [-240, -300],
    [-205, -318],
    [-190, -352],
    [-150, -372],
    [-122, -392],
    [-72, -400],
    [-30, -420],
    [0, -416],
  ]
  const left = [...outline, ...lobes]
  parts.push(ribbon([...left, ...flip(left).reverse().slice(1)], 26, 17))
  for (const f of [(p: [number, number][]) => p, flip])
    parts.push(
      wire(
        f([
          [-10, -110],
          [70, -160],
          [140, -230],
          [200, -258],
          [262, -240],
          [296, -180],
          [280, -122],
          [232, -102],
          [180, -120],
          [164, -160],
          [190, -196],
          [226, -188],
          [232, -160],
        ]),
        4,
        80,
      ),
      wire(f(curl(150, -300, 46, 150, 420, 0.3)), 4),
      wire(f(curl(92, -352, 42, 120, 400, 0.3)), 4),
      wire(f(curl(34, -362, 28, 60, 380, 0.3)), 3.4),
      wire(f(curl(100, -146, 34, -40, 380, 0.3)), 3.4),
      wire(f(curl(322, -124, 22, 180, 360, 0.3)), 3),
      wire(f(curl(154, -122, 20, 0, 360, 0.3)), 3),
      fan(f([[226, -210]])[0][0], -210, 34, 34),
    )
  parts.push(fan(0, -118, 60, 46))
  return named('cast iron', fuse(...parts))
}
function wing() {
  // A fixed panel beside the doors, its stem of shells between ribbed strips.
  const dark = 0x1f1d1b,
    w = 205,
    h = 1030
  const parts: T.BufferGeometry[] = []
  const bar = (x: number, y: number, X: number, Y: number, d = 0.035) =>
    parts.push(slab(((x + X) / 2) * px, -Y * px, 0, (X - x) * px, (Y - y) * px, d, dark))
  bar(0, 0, 16, h + 60)
  bar(w - 16, 0, w, h + 60)
  bar(0, 0, w, 24)
  bar(0, h, w, h + 60)
  for (const x of [38, w - 38]) {
    bar(x - 8, 24, x + 8, h, 0.012)
    for (let y = 28; y < h; y += 15) parts.push(bead(x, y, 13, 9))
  }
  for (let x = 14; x < w - 10; x += 9) parts.push(bead(x, -8, 5, 14))
  const c = w / 2
  for (let i = 0; i < 8; i++) {
    const y = 70 + i * 122
    parts.push(fan(c, y + 58, 30, 62), fan(c, y + 88, 10, 30))
    for (const s of both) {
      const f = (p: [number, number][]) => p.map(([x, z]) => [c + s * x, y + z] as [number, number])
      parts.push(
        wire(
          f([
            [4, 96],
            [14, 70],
            [30, 58],
            [46, 66],
            [50, 84],
            [38, 92],
          ]),
          2.6,
        ),
        wire(
          f([
            [6, 100],
            [28, 96],
            [46, 112],
            [44, 138],
            [26, 146],
            [14, 134],
            [22, 122],
          ]),
          2.8,
        ),
        wire(
          f([
            [26, 60],
            [40, 40],
            [52, 44],
          ]),
          2.2,
        ),
      )
    }
  }
  // Its crown of a shell and curled leaves.
  parts.push(fan(c, -14, 52, 88))
  for (const s of both)
    for (const [x, y] of [
      [58, 66],
      [78, 78],
      [92, 84],
    ])
      parts.push(
        ribbon(
          [
            [c + s * 30, -12],
            [c + s * (x - 18), -y + 34],
            [c + s * (x - 8), -y + 4],
            [c + s * (x + 6), -y + 6],
          ],
          8,
          6,
        ),
      )
  return named('cast iron', fuse(...parts))
}
function doors() {
  const { z } = door
  group(0, step + 1262 * px, z, 180, () => {
    put('door frame', doorFrame)
    for (let c = 0; c < 2; c++)
      for (let r = 0; r < 3; r++) put('door cell', cell, (c ? 212 : -212) * px, -395 * r * px)
    plaques()
    // The wings fold a little toward the columns.
    for (const s of both)
      group(s * 447 * px, -200 * px, 0, s > 0 ? 14 : 166, () => put('door wing', wing))
  })
}

// ------------------------------------------------------- the marble hearth
// Peach blossom marble, taken from A47059S at its real size. The sample holds, side
// by side across, the piece under the painting, the piece over it and the right leg,
// each 2.05 m long at most. The long side of a face follows the length of the sample.
const beams = [
  [0.742, 0.995],
  [0.478, 0.732],
]
const upright = { from: 0.005, to: 0.468, foot: 0.522 }
export function marble(x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
  const g = new T.BoxGeometry(w, h, d)
  const uv = g.attributes.uv
  const sides = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ]
  sides.forEach(([m, n], face) => {
    const long = Math.max(m, n),
      short = Math.min(m, n)
    const chance = Math.abs(x * 3.7 + z * 2.9 + y * 1.3 + face * 0.37) % 1
    const leg = short > 0.2 && long < 1.1
    const [p, q] = leg ? [upright.from, upright.to] : beams[Math.floor(chance * 7) % 2]
    const wide = (q - p) * Math.min(1, short / (leg ? 0.27 : 0.15)),
      along = leg ? 0.995 - upright.foot : Math.min(0.99, long / 2.05)
    const du = p + (q - p - wide) * chance,
      dv = leg ? upright.foot : 0.005 + (0.99 - along) * chance
    for (let i = face * 4; i < face * 4 + 4; i++) {
      const [s, t] = m > n ? [uv.getY(i), uv.getX(i)] : [uv.getX(i), uv.getY(i)]
      uv.setXY(i, du + s * wide, dv + t * along)
    }
  })
  if (tilt) {
    // Legs and hood lean out toward their top.
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (p.getY(i) / h + 0.5) * tilt)
    g.computeVertexNormals()
  }
  paintedForm('salon-marble', g.translate(x, y + h / 2, z), 0xaaa7a6, 0.32)
}
function hearth() {
  const [x, z] = flat((panel.from + panel.to) / 2)
  group(x, 0, z, 90, () => {
    // Local x runs from north to south, z into the room.
    const left = -0.93,
      right = 0.885,
      foot = 1.16,
      top = 2.985
    painting(
      'perruches',
      [
        [left, foot],
        [right, foot],
        [right, top],
        [left, top],
      ],
      0,
      0,
      0.045,
      { tone: 0x8a8480, oil: true },
    )
    const m = 0.105
    marble((left + right) / 2, top, 0.05, right - left + 2 * m, 0.17, 0.1)
    marble((left + right) / 2, top + 0.17, 0.05, 1.32, 0.045, 0.09)
    marble((left + right) / 2, 1.05, 0.06, right - left + 2 * m, foot - 1.05, 0.12)
    for (const [e, s] of [
      [left, -1],
      [right, 1],
    ])
      marble(e + (s * m) / 2, foot, 0.05, m, top - foot, 0.1)
    // Shelf with its beaded edge, and the leaning legs.
    marble(-0.045, 0.985, 0.12, 2.02, 0.065, 0.24)
    marble(-0.045, 0.83, 0.1, 1.9, 0.155, 0.2)
    for (const s of both) marble(-0.045 + s * 0.83, 0, 0.085, 0.27, 0.985, 0.17, 0.05)
    put('hearth', firebox)
  })
}
function firebox() {
  const parts: T.BufferGeometry[] = []
  const c = -0.045
  const luck = (i: number, j: number) => {
    const n = Math.sin(i * 12.99 + j * 78.2) * 43758.5
    return n - Math.floor(n)
  }
  // Thin bricks laid one by one on a pale bed of mortar: `at` gives a place on the wall
  // from metres along it and up it, `lift` how far it stands forward.
  const laid = (at: (a: number, b: number, lift: number) => V3, back: boolean, a: number, b: number) => {
    parts.push(sheet(8, 8, (u, v) => at(u * a, v * b, 0), 0x9a9083, back))
    return (from: number, to: number, low: number, high: number, tone: number) => {
      if (to - from < 0.008) return
      parts.push(
        sheet(
          1,
          1,
          (u, v) => at(from + (to - from) * u, low + (high - low) * v, 0.0025),
          shade(0x9c7f6a, tone),
          back,
        ),
      )
    }
  }
  for (const s of both) {
    const deep = Math.hypot(0.13, 0.44)
    // The cheek runs from the marble back to the screen, away from the middle at its front.
    const lay = laid(
      (a, b, lift) => [
        c + s * (0.695 - (0.13 * a) / deep - (lift * 0.44) / deep),
        b,
        0.16 - (0.44 * a) / deep + (lift * 0.13) / deep,
      ],
      s > 0,
      deep,
      0.8,
    )
    for (let row = 0; row < 29; row++)
      for (let k = -1; k < 4; k++) {
        const from = (k + (row % 2) / 2 + 0.12 * luck(row, k)) * 0.125
        lay(
          Math.max(0.002, from),
          Math.min(deep - 0.002, from + 0.119),
          row * 0.0275 + 0.003,
          row * 0.0275 + 0.0245,
          0.62 + 0.4 * luck(k + 9, row + s),
        )
      }
  }
  // Two courses of upright bricks across the head, sloping back.
  const slope = Math.hypot(0.14, 0.13)
  const stand = laid(
    (a, b, lift) => [c - 0.695 + a, 0.69 + (b * 0.14) / slope - lift, 0.02 + (b * 0.13) / slope + lift],
    false,
    1.39,
    slope,
  )
  for (let k = 0; k < 53; k++) {
    const cut = slope * (0.42 + 0.16 * luck(k, 3))
    const from = k * 0.0262 + 0.0015
    stand(from, from + 0.0232, 0.002, cut - 0.0015, 0.7 + 0.55 * luck(k, 1))
    stand(from, from + 0.0232, cut + 0.0015, slope - 0.002, 0.7 + 0.55 * luck(k, 2))
  }
  parts.push(
    // The dark screen of upright pipes at the back.
    sheet(
      120,
      1,
      (u, v) => [c + (u - 0.5) * 1.13, 0.75 * v, -0.27 + 0.03 * Math.abs(Math.sin(u * 13 * Math.PI))],
      (_x, _y, z) => mix(0x141312, 0x3b3835, ease(-0.27, -0.245, z)),
    ),
    slab(c, 0, -0.02, 1.4, 0.02, 0.5, 0x6d655b),
    ...Array.from({ length: 92 }, (_, i) =>
      slab(-1.045 + 0.022 * i, 0.972, 0.24, 0.013, 0.013, 0.012, 0xc9c3ba),
    ),
    // Bronze lamp over the picture.
    painted(
      new T.CylinderGeometry(0.032, 0.032, 1.42, 16).rotateZ(Math.PI / 2).translate(-0.18, 3.225, 0.17),
      0x3a3631,
    ),
    ...both.map((s) =>
      painted(
        new T.CylinderGeometry(0.008, 0.008, 0.2, 8)
          .rotateX(Math.PI / 2)
          .translate(-0.18 + s * 0.4, 3.22, 0.09),
        0x3a3631,
      ),
    ),
  )
  return fuse(...parts)
}

export function grandSalon() {
  finish('coat', () => {
    silk()
    vault()
    carpet()
    put('floor', floor)
    put('shell', shell)
    const plain = all(runs).flatMap(([from, to]) => (from === panel.from ? sides : [[from, to]])) as [
      number,
      number,
    ][]
    stripes('plinth', 0, plinth - 0.03, 0.05, -0.008, pale, plain)
    stripes('frieze', frieze + 0.012, cornice - 0.05, 0.09, -0.02, 0xdcd8cd, [
      ...all([[windows.half, windows.side - windows.wide]]),
      [windows.side + windows.wide, 360 - windows.side - windows.wide],
    ])
    put('mouldings', mouldings)
    openings()
    put('gallery', galleryShell)
    put('gallery floor', galleryFloor)
    for (const s of both) {
      const { x, z } = opening.column
      put('column', column, s * x, step, z)
    }
    const { half: w, sill, low, head, inner } = grand.gallery.light
    put('high net', () => highNet(2 * inner, head - sill), 0, sill, back + 0.04)
    for (const s of both)
      put('side net', () => highNet(w - inner, head - low), (s * (w + inner)) / 2, low, back + 0.04)
    group(side - 0.001, 4.03, 5.2, 90, () => put('names', names))
  })
  doors()
  cases()
  hearth()
  salonFurniture()
  group(dining.x, step, dining.z, 0, diningRoom)
  group(bedroom.x, step, bedroom.z, 0, bedroomRoom)
  group(study.x, step, study.z, 180, studyRoom)
  group(bathroom.x, step, bathroom.z, 180, bathRoom)
}

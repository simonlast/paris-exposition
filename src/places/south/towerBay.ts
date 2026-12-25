// One face of a Plumet tower: the tall wall, and the glazed restaurant bay
// between two planted balconies. A45489 and A45415 see the same face from both
// sides, which fixes its depth: the glass stands 0.8 m before the shafts and
// curves back until it meets them.
import * as T from 'three'
import { both, group } from '../../kit/kit.ts'
import { dice, fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { grow, type Seedling, type Species } from '../../plants/bedding.ts'
import { cloud, lamps, mix, plate, shade, sweep } from './plumet.ts'
import { e, r, s } from './towerShaft.ts'

const wall = 0xf3efea,
  pale = 0xf7f5f0,
  timber = 0x82786a,
  lintel = 0x9c9384,
  frame = 0x333d42,
  dark = 0x4f483d
const g = s - e
// Centres of the four posts and of the three bays between them.
export const columns = [-4.07, -1.33, 1.33, 4.07]
const bays = [-2.7, 0, 2.7]
// Outline of the glass: half-width, front, back and corner radius.
const bay = { b: 5.1, f: 9.38, back: 7.5, r: 0.92 }
const turnX = bay.b - bay.r,
  turnZ = bay.f - bay.r
const front = 8.05
type Paint = Parameters<typeof sheet>[3]
type Line = [out: number, y: number][]
const round = (profile: Line, paint: Paint, corner = 12) =>
  sweep(bay.b, bay.f, bay.back, bay.r, profile, paint, corner)
const floor = (out: number, y: number, up: boolean, paint: number) =>
  plate(bay.b + out, bay.f + out, bay.back, bay.r + out, y, up, paint)

// Points every `step` metres along the outline, pushed out by `out`, with the
// bearing that each one faces. The ends stop where the shafts begin.
function along(out: number, step: number) {
  const list: { x: number; z: number; face: number }[] = []
  const R = bay.r + out,
    arc = (Math.PI / 2) * R,
    side = turnZ - (s + r) + 0.12,
    half = turnX + arc + Math.max(0, side)
  const n = Math.round((2 * half) / step)
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 2 * half - half,
      m = Math.sign(t) || 1,
      d = Math.abs(t)
    if (d < turnX) list.push({ x: t, z: bay.f + out, face: 0 })
    else if (d < turnX + arc) {
      const a = (d - turnX) / R
      list.push({ x: m * (turnX + R * Math.sin(a)), z: turnZ + R * Math.cos(a), face: m * a })
    } else list.push({ x: m * (bay.b + out), z: turnZ - (d - turnX - arc), face: (m * Math.PI) / 2 })
  }
  return list
}
const string = (out: number, y: number, step: number, size: number, paint?: number) =>
  lamps(
    along(out, step).map(({ x, z }): V3 => [x, y, z]),
    size,
    paint,
  )

// The curved line of a bracket, y against depth.
const swell = (t: number): [number, number] => {
  const p = [
    [8.16, 15.4],
    [8.2, 16.9],
    [8.62, 17.9],
    [9.42, 18.62],
  ]
  const a = (1 - t) ** 3,
    b = 3 * t * (1 - t) ** 2,
    c = 3 * t * t * (1 - t),
    d = t ** 3
  return [0, 1].map((k) => a * p[0][k] + b * p[1][k] + c * p[2][k] + d * p[3][k]) as [number, number]
}

export function faceShell() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The tall wall, with three openings between fluted piers.
  const w = 0.818
  const edges = [-g, ...bays.flatMap((c) => [c - w, c + w]), g]
  for (let i = 0; i < edges.length; i += 2)
    add(slab((edges[i] + edges[i + 1]) / 2, 6, front - 0.3, edges[i + 1] - edges[i], 9.4, 0.6, wall))
  add(slab(0, 6, front - 0.3, 2 * g, 3.28, 0.6, wall))
  add(slab(0, 15.33, front - 0.3, 2 * g, 4.3, 0.6, wall))
  for (const c of bays) {
    for (const i of both) {
      for (let k = 0; k < 3; k++)
        add(
          slab(
            c + i * (w + 0.09 + k * 0.13),
            9,
            front + 0.03 - k * 0.012,
            0.075,
            6.65 + 0.12 * k,
            0.13 - 0.03 * k,
            pale,
          ),
        )
      add(slab(c + i * (w - 0.03), 9.28, front - 0.15, 0.06, 6.05, 0.3, shade(wall, 0.85)))
    }
    add(slab(c, 15.36, front + 0.02, 2 * w + 0.5, 0.16, 0.2, pale))
    add(slab(c, 9.08, front + 0.06, 2 * w + 0.35, 0.18, 0.3, pale))
    // Carved tablet over each window.
    add(slab(c, 16.05, front + 0.01, 2.05, 0.95, 0.06, shade(wall, 0.95)))
    for (const y of [16.02, 16.96]) add(slab(c, y, front + 0.04, 2.2, 0.07, 0.12, pale))
    for (const i of both) add(slab(c + i * 1.07, 16.02, front + 0.04, 0.07, 1, 0.12, pale))
    // A thin raised line with a canted foot frames each tablet, as in A45415.
    const ring: [number, number][] = [
      [-0.93, 16.78],
      [0.93, 16.78],
      [0.93, 16.36],
      [0.52, 16.2],
      [-0.52, 16.2],
      [-0.93, 16.36],
    ]
    for (const [i, [x, y]] of ring.entries()) {
      const [X, Y] = ring[(i + 1) % 6]
      const bar = new T.BoxGeometry(Math.hypot(X - x, Y - y) + 0.03, 0.03, 0.03).rotateZ(
        Math.atan2(Y - y, X - x),
      )
      add(painted(bar.translate(c + (x + X) / 2, (y + Y) / 2, front + 0.05), shade(wall, 0.8)))
    }
  }
  // Ribbon of small square lights below the restaurant.
  add(
    slab(0, 17.7, front + 0.04, 2 * g, 0.13, 0.14, pale),
    slab(0, 18.7, front + 0.04, 2 * g, 0.12, 0.14, pale),
  )
  for (const x of ribbon) {
    for (const i of both) add(slab(x + i * 0.335, 17.83, front + 0.03, 0.09, 0.87, 0.1, pale))
    for (const y of [17.83, 18.61]) add(slab(x, y, front + 0.03, 0.6, 0.1, 0.1, pale))
  }
  // Four curved brackets carry the bay, each cut with three flutes.
  const curve = 14
  for (const x of columns) {
    const q = new T.Shape()
    q.moveTo(7.9, 15.4)
    for (let i = 0; i <= curve; i++) q.lineTo(...swell(i / curve))
    q.lineTo(9.62, 18.72)
    q.lineTo(9.62, 19.03)
    q.lineTo(7.9, 19.03)
    q.closePath()
    // Shape x runs outward: swap it onto z.
    const b = new T.ExtrudeGeometry(q, { depth: 0.38, bevelEnabled: false })
      .translate(0, 0, -0.19)
      .rotateY(-Math.PI / 2)
    add(painted(b.translate(x, 0, 0), wall))
    for (const k of [-1, 0, 1])
      add(
        sheet(
          1,
          curve,
          (u, v): V3 => {
            const [z, y] = swell(v)
            return [x + k * 0.105 + (u - 0.5) * 0.022, y - 0.006 * v, z + 0.008]
          },
          shade(wall, 0.84),
        ),
      )
    add(slab(x, 18.8, 9.55, 0.42, 0.23, 0.3, wall))
  }
  // Lower balcony. Dark figured panels line its underside.
  add(floor(0.5, 19.02, false, 0x8d867a))
  for (const [x, w] of [
    [-2.7, 2.2],
    [0, 2.2],
    [2.7, 2.2],
    [-4.75, 0.9],
    [4.75, 0.9],
  ]) {
    const n = Math.round(w * 14)
    add(
      sheet(
        n,
        16,
        (u, v): V3 => [x + (u - 0.5) * w, 19, 8.1 + 1.3 * v],
        (X, _y, z) => {
          const a = Math.sin((X - x) * 13) * Math.sin(z * 13) + 0.6 * Math.sin((X - x) * 26 + z * 9)
          return a > 0.25 ? 0x827c72 : 0x47443f
        },
      ),
    )
  }
  // Three fine rolls with a dark quirk between them, then a ragged tile edge.
  const quirk = 0x5f594f
  let out = 0.48
  add(
    ...round(
      [
        [0.44, 19.02],
        [out, 19.02],
        [out, 19.07],
      ],
      pale,
    ),
  )
  for (const y of [19.09, 19.27, 19.45]) {
    add(
      ...round(
        [
          [out - 0.03, y - 0.02],
          [out - 0.03, y + 0.005],
        ],
        quirk,
      ),
    )
    const roll: Line = [0, 1, 2, 3, 4].map((i) => [
      out + 0.055 * Math.sin((i * Math.PI) / 4),
      y + (0.15 * i) / 4,
    ])
    add(
      ...round(roll, pale),
      ...round(
        [
          [out, y + 0.15],
          [out - 0.03, y + 0.16],
        ],
        pale,
      ),
    )
    out += 0.045
  }
  for (const [i, { x, z, face }] of along(out + 0.01, 0.142).entries()) {
    const t = cloud(i * 1.7, 4)
    const tile = new T.BoxGeometry(0.139, 0.08, 0.05).rotateX(-0.3 - 0.1 * t).rotateY(face)
    add(painted(tile.translate(x, 19.645 + 0.006 * t, z), mix(0xe5e2dc, 0xc6bdad, t)))
  }
  add(floor(0.6, 19.6, true, 0x54483a))
  add(
    string(0.52, 18.99, 0.19, 0.048),
    string(0.545, 19.255, 0.19, 0.026),
    string(0.59, 19.435, 0.19, 0.026),
  )
  // A pale dado runs under the glass, with a wire rail before it.
  add(
    ...round(
      [
        [0.02, 19.55],
        [0.02, 20.36],
        [0.06, 20.38],
        [0.06, 20.46],
        [-0.1, 20.46],
      ],
      0xe0ddd7,
    ),
  )
  add(
    ...round(
      [
        [0.33, 20.27],
        [0.35, 20.27],
        [0.35, 20.29],
        [0.33, 20.29],
      ],
      0xd5d3cd,
    ),
  )
  for (const { x, z } of along(0.34, 1.35)) add(slab(x, 19.6, z, 0.018, 0.68, 0.018, 0xc9c3b5))
  // Lintel and hollow soffit, dying into the shafts at both ends.
  add(
    ...round(
      [
        [-0.1, 22.08],
        [0.05, 22.08],
        [0.05, 22.26],
      ],
      timber,
    ),
    ...round(
      [
        [0.05, 22.26],
        [0.1, 22.28],
        [0.1, 22.34],
        [0.2, 22.4],
        [0.36, 22.46],
        [0.6, 22.5],
      ],
      lintel,
    ),
  )
  for (const x of columns) {
    add(
      slab(x, 19.6, bay.f, 0.3, 2.68, 0.26, timber),
      slab(x, 19.6, bay.f + 0.14, 0.12, 2.5, 0.04, shade(timber, 1.08)),
    )
    // The head of each post tapers forward under the roof edge.
    for (let k = 0; k < 5; k++)
      add(
        slab(
          x,
          22.02 + k * 0.092,
          bay.f + 0.14 + k * 0.055,
          0.2 + k * 0.035,
          0.1,
          0.2 + k * 0.11,
          shade(timber, 1.05),
        ),
      )
  }
  // Jambs where the curved lights meet the shafts.
  for (const i of both) add(slab(i * (bay.b + 0.06), 20.4, s + r - 0.03, 0.22, 1.75, 0.3, timber))
  // Thin lamplit edge of the roof, then the terrace.
  add(
    ...round(
      [
        [0.6, 22.5],
        [0.66, 22.52],
        [0.7, 22.57],
        [0.7, 22.62],
      ],
      pale,
    ),
    ...round(
      [
        [0.67, 22.62],
        [0.67, 22.645],
      ],
      quirk,
    ),
  )
  add(
    ...round(
      [
        [0.7, 22.645],
        [0.71, 22.7],
        [0.66, 22.75],
        [0.1, 22.83],
      ],
      pale,
    ),
    floor(0.15, 22.82, true, 0xcfc4ae),
  )
  add(string(0.68, 22.49, 0.16, 0.038))
  add(
    ...round(
      [
        [0.1, 22.8],
        [0.1, 23.38],
        [0.14, 23.4],
        [0.14, 23.48],
        [-0.04, 23.48],
        [-0.04, 22.8],
      ],
      wall,
    ),
  )
  add(
    ...round(
      [
        [0.04, 23.66],
        [0.065, 23.66],
        [0.065, 23.685],
        [0.04, 23.685],
      ],
      0xd5d3cd,
    ),
  )
  for (const { x, z, face } of along(0.1, 1.37)) {
    add(painted(new T.BoxGeometry(0.2, 0.66, 0.2).rotateY(face).translate(x, 23.15, z), pale))
    add(slab(x, 23.48, z - 0.05 * Math.cos(face), 0.03, 0.2, 0.03, 0xd5d3cd))
  }
  // The upper room is dark timber, with a pale cheek beside each shaft.
  add(slab(0, 22.8, 7.95, 2 * g, 0.62, 0.3, 0x5d5243), slab(0, 25.12, 7.95, 2 * g, 0.32, 0.4, dark))
  for (const i of both) add(slab(i * 4.76, 22.8, 7.75, 1, 2.5, 0.4, 0xd5d2cc))
  for (const x of columns)
    add(slab(x, 23.3, 8.14, 0.22, 2.05, 0.2, dark), slab(x, 25.2, 8.1, 0.14, 0.2, 1.1, 0x3d382f))
  for (const x of bays) {
    add(slab(x, 24.5, 8.12, 2.44, 0.09, 0.1, dark))
    for (let k = -1; k <= 1; k++) add(slab(x + k * 0.61, 23.4, 8.12, 0.075, 1.75, 0.1, dark))
  }
  add(
    slab(0, 25.2, 8.5, 2 * g + 0.04, 0.17, 0.12, 0x35312a),
    slab(0, 25.36, 8.25, 2 * g, 0.03, 0.5, 0x2b2822),
  )
  add(
    lamps(
      Array.from({ length: 60 }, (_, i): V3 => [(i - 29.5) * 0.173, 25.19, 8.565]),
      0.026,
    ),
  )
  for (let i = 0; i <= 22; i++) {
    const b = new T.BoxGeometry(0.055, 0.1, 2.2).rotateX(-0.2).translate((i - 11) * 0.462, 25.53, 7.95)
    add(painted(b, 0x38332b))
  }
  return fuse(...parts)
}
const ribbon = bays.flatMap((c) => [c - 0.76, c, c + 0.76]).concat([-4.76, 4.76])

export const pane = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  paint: (u: number, v: number) => number,
  nu = 1,
  nv = 1,
) =>
  sheet(
    nu,
    nv,
    (u, v): V3 => [x + (u - 0.5) * w, y + v * h, z],
    (X, Y) => paint((X - x) / w + 0.5, (Y - y) / h),
  )

// Lines of the leads of one tall window, from the middle of its sill.
function leads() {
  const lines: [number, number][][] = []
  const line = (n: number, at: (t: number) => [number, number]) =>
    lines.push(Array.from({ length: n + 1 }, (_, k) => at(k / n)))
  const bars = [0.25, 1.65, 3.1, 4.55, 6.05]
  for (const y of bars.slice(0, 4)) line(1, (t) => [1.6 * t - 0.8, y])
  for (const i of both) line(1, (t) => [i * 0.68, 6.05 * t])
  for (let k = 0; k < 4; k++) {
    const y = bars[k],
      h = bars[k + 1] - y
    for (const i of both) {
      // Three stems from one root, the outer ones bending most.
      for (const [reach, tall, bend] of [
        [0.16, 0.7, 1.3],
        [0.4, 0.78, 1.7],
        [0.66, 0.62, 1.5],
      ])
        line(9, (t) => [i * (0.03 + reach * t ** bend), y + h * tall * Math.sin((t * Math.PI) / 2)])
      // The tallest stem rolls inwards into a scroll.
      line(16, (t) => {
        const a = 0.2 + 5.4 * t,
          q = 0.17 * (1 - 0.72 * t)
        return [i * (0.26 + q * Math.cos(a)), y + h * 0.78 + q * Math.sin(a)]
      })
      // A leaf curls out to the border.
      line(8, (t) => [i * (0.68 - 0.3 * Math.sin(t * Math.PI) ** 0.8), y + h * (0.12 + 0.4 * t)])
    }
    line(12, (t) => [0.5 * Math.cos(Math.PI * t), y + h * (0.86 + 0.11 * Math.sin(Math.PI * t))])
  }
  return lines
}

export function faceGlass() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // Leaded windows, nearly flush with the wall. A46215S shows deep blue glass
  // under pale leads: sprays of stems that open upwards into scrolls, one above
  // the other, with cross bars about 0.25, 1.65 and 3.1 m above the sill.
  const set = front - 0.08
  for (const c of bays) {
    add(
      pane(
        c,
        9.28,
        set,
        1.6,
        6.05,
        (u, v) => {
          const t = cloud(u * 5 + c, v * 13)
          return mix(
            mix(0x2b333f, 0x434f60, t),
            0x66737f,
            0.35 * cloud(u * 17 - c, v * 44) * (1 - 0.6 * v),
          )
        },
        12,
        44,
      ),
    )
    for (const line of leads())
      add(
        sheet(
          line.length - 1,
          1,
          (u, v): V3 => {
            const k = Math.round(u * (line.length - 1)),
              [x, y] = line[k]
            const [X, Y] = line[Math.min(k + 1, line.length - 1)],
              [q, w] = line[Math.max(k - 1, 0)]
            const n = ((v - 0.5) * 0.02) / Math.hypot(X - q, Y - w)
            return [c + x - (Y - w) * n, 9.28 + y + (X - q) * n, set + 0.012]
          },
          0x6f7b84,
        ),
      )
  }
  const dim = (u: number, v: number) => mix(0x1c2325, 0x434f51, v * v + 0.2 * u)
  for (const x of ribbon)
    add(
      pane(x, 17.93, front + 0.03, 0.58, 0.68, dim),
      slab(x, 18.27, front + 0.04, 0.56, 0.025, 0.025, frame),
    )
  const blind = (u: number, v: number) => mix(0xd5d4d0, 0xb9bab4, 0.7 * v + 0.3 * u),
    room = (_u: number, v: number) => mix(0x1a1d1d, 0x302e29, v)
  // Three wide sashes: small lights with pale blinds, large ones onto the room.
  // The third is hung the other way up.
  const foot = 20.46,
    rail = 21.36,
    head = 22.08,
    w = 2.44
  for (const [i, c] of bays.entries()) {
    const over = i === 2
    add(
      pane(c, foot, bay.f - 0.09, w, rail - foot, over ? blind : room),
      pane(c, rail, bay.f - 0.05, w, head - rail, over ? room : blind),
    )
    const [y, h, Y, H] = over
      ? [foot, rail - foot, rail, head - rail]
      : [rail, head - rail, foot, rail - foot]
    for (let k = -1; k <= 1; k++) add(slab(c + k * 0.6, y, bay.f - 0.03, 0.04, h, 0.05, frame))
    if (over) add(slab(c, Y, bay.f - 0.02, 0.05, H, 0.05, 0x9a9a92))
    for (const v of [foot, rail - 0.03, head - 0.05]) add(slab(c, v, bay.f, w, 0.06, 0.08, frame))
    for (const j of both) add(slab(c + j * (w / 2 - 0.04), foot, bay.f, 0.09, head - foot, 0.08, frame))
  }
  // Curved corner lights, from the last post round to the shaft.
  for (const i of both) {
    const at = (a: number, R: number): [number, number] => [
      i * (turnX + R * Math.sin(a)),
      turnZ + R * Math.cos(a),
    ]
    const arc = (R: number, y: number, Y: number, paint: Paint, a0 = 0.02, a1 = Math.PI / 2) =>
      add(
        sheet(
          12,
          1,
          (u, v): V3 => {
            const [x, z] = at(a0 + (a1 - a0) * (i > 0 ? u : 1 - u), R)
            return [x, y + (Y - y) * v, z]
          },
          paint,
        ),
      )
    arc(bay.r - 0.08, foot, rail, 0xd2d1cd)
    arc(bay.r - 0.05, rail, head, 0xc6c6be)
    for (const y of [foot, rail - 0.03, head - 0.06]) arc(bay.r, y, y + 0.065, frame)
    const post = (a: number, y: number, Y: number, w: number) => {
      const [x, z] = at(a, bay.r - 0.02)
      add(painted(new T.BoxGeometry(w, Y - y, 0.06).rotateY(i * a).translate(x, (y + Y) / 2, z), frame))
    }
    post(0.1, foot, head, 0.08)
    post(0.72, rail, head, 0.04)
    post(1.42, foot, head, 0.08)
  }
  // Upper windows, some blinds down.
  for (const [i, c] of bays.entries())
    for (let k = 0; k < 4; k++) {
      const x = c + (k - 1.5) * 0.61,
        open = [0b0100, 0b0100, 0b1100][i] & (1 << k)
      add(pane(x, 23.42, 8.08, 0.56, 1.08, blind), pane(x, 24.55, 8.08, 0.56, 0.57, open ? room : blind))
    }
  const q = fuse(...parts)
  q.name = 'glazed window, tower'
  return q
}

// Plants of both balconies. A45415: a close band of rust and salmon flowers
// over dark leaves below, and thin dry trails climbing down the parapet above.
export function facePlants(terrace: boolean) {
  const roll = dice(97)
  const row = (kind: Species, out: number, step: number, at: (i: number, face: number) => Seedling) =>
    grow(
      kind,
      along(out, step).map(({ x, z, face }, i) => {
        const q = at(i, face)
        return { ...q, x: x + q.x, z: z + q.z, turn: q.turn ?? 6.3 * roll() }
      }),
    )
  const jog = (k: number) => k * (roll() - 0.5)
  const rust = [0xb5683f, 0xc98a62, 0x9c4a32, 0xcf9a78, 0xa85c3a]
  row('bedding', 0.42, 0.2, () => ({
    x: jog(0.12),
    y: 19.6,
    z: jog(0.16),
    size: 0.55 + 0.2 * roll(),
    height: 0.5 + 0.4 * roll() ** 2,
    colour: rust[Math.floor(roll() * rust.length)],
    shade: 0.2 + 0.4 * roll(),
  }))
  row('pelargonium', 0.5, 0.42, () => ({
    x: jog(0.2),
    y: 19.58,
    z: jog(0.1),
    size: 0.7 + 0.3 * roll(),
    height: 0.6 + 0.35 * roll(),
    colour: rust[Math.floor(roll() * rust.length)],
    shade: 0.2 + 0.4 * roll(),
  }))
  if (terrace) return
  // Uneven clumps on the parapet, each trailing to its own length.
  for (const { x, z, face } of along(0.12, 0.33)) {
    const thick = 0.5 + 0.5 * Math.sin(x * 2.1 + 1.3 * Math.sin(x * 0.9))
    group(x, 0, z, (-face * 180) / Math.PI, () => {
      if (roll() < 0.25 + 0.55 * thick)
        grow('bedding', [
          {
            x: jog(0.2),
            y: 23.42,
            z: jog(0.08),
            size: 0.4 + 0.25 * roll(),
            height: 0.3 + 0.35 * roll(),
            turn: 6.3 * roll(),
            colour: 0xa88f7c,
            shade: 0.5,
          },
        ])
      // Dry canes hang over the front, some to the foot of the parapet.
      for (let k = 0; k < 2; k++)
        if (roll() < 0.1 + 0.6 * thick)
          grow('bedding', [
            {
              x: jog(0.3),
              y: 23.45,
              z: 0.02,
              size: 0.5 + 0.3 * roll(),
              height: 0.7 + 0.5 * thick * roll(),
              turn: 6.3 * roll(),
              tilt: new T.Vector3(jog(0.9), -0.15 - 0.5 * roll(), 0.8).normalize(),
              colour: 0x9d8a78,
              shade: 0.6,
            },
          ])
    })
  }
}

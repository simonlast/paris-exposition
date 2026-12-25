// The Copenhagen porcelain works: two rooms with bowed glass fronts under thin
// roofs, and a terrace between them. CNAM-II-74 shows the south pavilion from
// the garden, plate 137 of La Construction moderne (31 May 1925) shows it from
// the front, and its plates of the interior show the ceiling, the tables and
// the block in the middle. The article names the colours: pearl grey walls,
// apple green doors, dark grey plinths and stairs, a bright blue band, gilt
// letters and crowns. Inferred: the backs, the way from the terrace to the
// shops, and which piece of porcelain stands where. The north pavilion, shown
// only at a distance, repeats the south one and is named after its faience.
import { mast } from '../../kit/flags/mast.ts'
import * as T from 'three'
import type { Place } from '../../world/model.ts'
import { both, group, relief } from '../../kit/kit.ts'
import {
  ball,
  blend,
  dice,
  ease,
  block,
  fuse,
  hedge,
  limb,
  model,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  without,
  type Paint,
  type V3,
} from '../../kit/southKit.ts'
import { cinerariaBand, earth, pottedCinerarias } from '../../plants/flowerBeds.ts'
import { grassGround, turfed } from '../../plants/gardens.ts'
import { bar, clear } from './diamantaires.ts'
import { mix, noise } from './faience.ts'
import { letter } from '../../kit/signs/sticks.ts'
import { solid } from '../../kit/signs/solid.ts'
import { beds, bow, danes, deck, jars, outline, pane, seats, stand, table } from './copenhagenSites.ts'

const { back, half, corner, floor, rise, glass, wall, side, tread, top, stair, platform } = danes
const pearl = 0xdcdbd4,
  smooth = 0xe4e2da,
  dark = 0x4b4c4e,
  shadow = 0x2f3032,
  white = 0xeae9e5,
  green = 0x7c9650,
  blue = 0x1f58a8,
  gilt = 0xd3a13c,
  copper = 0xb87446,
  iron = 0x24262a
const roof = 5.62,
  soffit = 5.46,
  ceiling = 5.0,
  sill = 1.16,
  head = 4.86
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0, size = 1) =>
  relief('danish-' + key, make, x, y, z, size, size, size, 0xffffff, bearing)
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
// A strip that follows a curve in plan, from v0 to v1, facing the avenue.
const strip = (
  line: (v: number) => number,
  v0: number,
  v1: number,
  y0: number,
  y1: number,
  n: number,
  paint: Paint,
) => sheet(n, 1, (u, t) => [line(v1 - u * (v1 - v0)), y0 + t * (y1 - y0), v1 - u * (v1 - v0)], paint)
// Level surface between two curves. It faces up, or down as a ceiling.
const level = (
  y: number,
  from: (v: number) => number,
  to: (v: number) => number,
  v0: number,
  v1: number,
  n: number,
  paint: Paint,
  down = false,
) =>
  sheet(
    n,
    1,
    (u, t) => {
      const v = v0 + u * (v1 - v0)
      return [from(v) + t * (to(v) - from(v)), y, v]
    },
    paint,
    down,
  )
// Upright boards cut to a sharp ridge, from one plan point to another.
function flutes(
  a: [number, number],
  b: [number, number],
  y0: number,
  y1: number,
  pitch: number,
  tone: number,
) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz),
    n = Math.max(1, Math.round(l / pitch)),
    out = [-dz / l, dx / l]
  const parts: T.BufferGeometry[] = []
  const at = (t: number, deep: number): [number, number] => [
    a[0] + dx * t + out[0] * deep,
    a[1] + dz * t + out[1] * deep,
  ]
  const face = (p: [number, number], q: [number, number]) =>
    sheet(
      1,
      1,
      (u, v) => [p[0] + (q[0] - p[0]) * u, y0 + (y1 - y0) * v, p[1] + (q[1] - p[1]) * u],
      tone,
      true,
    )
  for (const i of range(n)) {
    const m = at((i + 0.5) / n, pitch * 0.24)
    parts.push(face(at(i / n, 0), m), face(m, at((i + 1) / n, 0)))
  }
  return parts
}

// The roof is brushed white, worn grey in streaks. An air photograph of 9 October 1925
// (IGN D-117_0035) shows both roofs like that.
const whitewash = (edge: (v: number) => number, wide: number) => [
  sheet(
    56,
    44,
    (u, t) => {
      const v = -wide + 0.05 + u * 2 * (wide - 0.05),
        rear = back - 0.1
      return [rear + t * (edge(v) - 0.04 - rear), roof + 0.004, v]
    },
    (x, _y, v) => {
      const streak = noise(x * 0.35 + 9, v * 2.6),
        cloud = noise(x * 0.7, v * 0.6 + 5)
      return mix(
        0xe6e4dc,
        0xa9a8a2,
        Math.max(0, Math.min(1, 1.9 * (0.55 * streak + 0.45 * cloud) - 0.62)),
      )
    },
  ),
]
// Walls, roof and floor. The side at +v has the door to the terrace.
function shell() {
  const parts: T.BufferGeometry[] = []
  const edge = (v: number) => bow(v),
    rear = () => back - 0.14
  const wide = half + 0.14
  parts.push(
    level(roof, rear, edge, -wide, wide, 48, 0x8f8d86),
    ...whitewash(edge, wide),
    // The underside of the roof keeps the sun out of the room.
    level(soffit, rear, edge, -wide, wide, 48, 0x55575a, true),
    strip(edge, -wide, wide, soffit, roof - 0.045, 48, 0xb9b8b1),
    strip((v) => edge(v) + 0.03, -wide, wide, roof - 0.045, roof, 48, shadow),
    level(roof - 0.045, edge, (v) => edge(v) + 0.03, -wide, wide, 48, shadow, true),
    level(roof, edge, (v) => edge(v) + 0.03, -wide, wide, 48, 0x6c6b67),
  )
  const long = corner - back + 0.14
  for (const e of both) {
    parts.push(slab(back - 0.14 + long / 2, soffit, e * (wide - 0.02), long, 0.12, 0.04, 0xb9b8b1))
    parts.push(slab(back - 0.14 + long / 2, roof - 0.045, e * wide, long, 0.045, 0.06, shadow))
  }
  parts.push(slab(back - 0.14, soffit, 0, 0.04, roof - soffit, wide * 2, 0xb9b8b1))
  // Blind wall, wall with the door, and the back with its tall window.
  // Each is one plate, so no seam shows.
  const plate = (a: number, b: number, hole?: [number, number, number, number]) => {
    const shape = new T.Shape()
    shape.moveTo(a, 0).lineTo(b, 0).lineTo(b, soffit).lineTo(a, soffit)
    if (hole) {
      const [l, r, low, high] = hole
      const gap = new T.Path()
      gap.moveTo(l, low).lineTo(l, high).lineTo(r, high).lineTo(r, low)
      shape.holes.push(gap)
    }
    return new T.ExtrudeGeometry(shape, { depth: wall, bevelEnabled: false })
  }
  parts.push(
    painted(plate(back, corner).translate(0, 0, -half), smooth),
    painted(
      plate(back, corner, [side.from, side.to, floor, side.head]).translate(0, 0, half - wall),
      smooth,
    ),
    painted(
      plate(-half, half, [-0.48, 0.48, 1.75, 4.55])
        .rotateY(-Math.PI / 2)
        .translate(back + wall, 0, 0),
      smooth,
    ),
  )
  // Piers: the room's side wall comes forward to the bow and turns along it in
  // two fluted faces with a dark gap.
  for (const e of both) {
    const face = (v: number): [number, number] => [bow(v) - 0.12, e * v]
    const run = (a: number, b: number) => {
      for (const i of range(4)) {
        const p = face(a + ((b - a) * i) / 4),
          q = face(a + ((b - a) * (i + 1)) / 4)
        parts.push(
          ...(e > 0 ? flutes(q, p, 0, soffit, 0.1, pearl) : flutes(p, q, 0, soffit, 0.1, pearl)).map(
            flip,
          ),
        )
      }
    }
    run(glass.half, 6.13)
    run(6.24, half)
    const inner = bow(glass.half) - 0.12
    parts.push(
      slab(
        (inner + glass.end - 0.1) / 2,
        0,
        e * (glass.half + 0.03),
        inner - glass.end + 0.1,
        soffit,
        0.06,
        pearl,
      ),
      slab(bow(6.18) - 0.45, 0, e * 6.185, 0.1, soffit, 0.14, shadow),
      slab(bow(6.13) - 0.27, 0, e * 6.12, 0.3, soffit, 0.02, 0x8f8f8b),
      slab(bow(6.24) - 0.27, 0, e * 6.25, 0.3, soffit, 0.02, 0x8f8f8b),
      slab((bow(half) + corner) / 2 - 0.12, 0, e * (half - 0.02), 0.16, soffit, 0.04, pearl),
    )
  }
  // Sharp-ribbed plinth under the glass, and the band over it.
  const n = 130
  parts.push(
    sheet(
      n * 2,
      1,
      (u, t) => {
        const v = glass.half * (1 - 2 * u)
        return [pane(v) + (Math.round(u * n * 2) % 2 ? 0.055 : 0.03), t * (sill - 0.04), v]
      },
      dark,
    ),
    strip((v) => pane(v) + 0.09, -glass.half, glass.half, sill - 0.04, sill, 32, white),
    level(
      sill,
      (v) => pane(v) - 0.05,
      (v) => pane(v) + 0.09,
      -glass.half,
      glass.half,
      32,
      white,
    ),
    strip((v) => pane(v) + 0.03, -glass.half, glass.half, head, soffit, 48, blue),
    strip((v) => pane(v) + 0.05, -glass.half, glass.half, head - 0.02, head + 0.03, 48, white),
    level(
      head - 0.02,
      (v) => pane(v) - 0.05,
      (v) => pane(v) + 0.05,
      -glass.half,
      glass.half,
      48,
      white,
      true,
    ),
  )
  // Low wooden walk along the foot of the bow.
  const walk = (v: number) => bow(v) + 0.3
  parts.push(
    strip(walk, -half, half, 0, 0.16, 48, dark),
    level(
      0.16,
      (v) => Math.min(pane(v), bow(v)) - 0.1,
      walk,
      -half,
      half,
      48,
      (x, _y, z) => mix(0x5b5c5d, 0x727270, noise(x * 3, z * 9)),
    ),
  )
  for (const e of both) parts.push(slab(bow(half) - 0.05, 0, e * (half - 0.02), 0.7, 0.16, 0.04, dark))
  return fuse(...parts)
}
// Turn a face round.
function flip(g: T.BufferGeometry) {
  const i = g.index!.array
  for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]
  const n = g.attributes.normal.array
  for (let k = 0; k < n.length; k++) n[k] = -n[k]
  return g
}

// Upright lines of the glazing: three panes to a bay, the door bay by itself.
const mullions = [1.25, 3.68]
const uprights = [
  1.25,
  1.25 + 2.43 / 3,
  1.25 + 4.86 / 3,
  3.68,
  3.68 + 2.21 / 3,
  3.68 + 4.42 / 3,
  glass.half,
]
const rows = [1.57, 1.97, 2.37, 2.77, 3.17, 3.57, 3.97, 4.45]
function glazing() {
  const parts: T.BufferGeometry[] = []
  for (const e of both) {
    for (const v of uprights) {
      const wide = mullions.includes(v)
      const w = wide ? 0.1 : v === glass.half ? 0.05 : 0.022
      parts.push(
        slab(
          pane(v),
          sill,
          e * (v === glass.half ? v - 0.025 : v),
          wide ? 0.12 : 0.04,
          head - sill,
          w,
          white,
        ),
      )
    }
    for (const y of rows)
      for (let i = 1; i < uprights.length; i++)
        parts.push(
          bar(
            [pane(uprights[i - 1]), y, e * uprights[i - 1]],
            [pane(uprights[i]), y, e * uprights[i]],
            0.022,
            white,
            0.022,
          ),
        )
    // The narrow side light by the door.
    for (const y of rows.slice(0, 7)) parts.push(slab(pane(1.1), y, e * 1.17, 0.022, 0.022, 0.12, white))
  }
  return fuse(...parts)
}
const panel = (a: V3, b: V3, y0: number, y1: number) => {
  // Seen from outside, a is on the left.
  const p = [a, b, b, a].map((q, i) => [q[0], i < 2 ? y0 : y1, q[2]])
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 1, 2, 0, 2, 3].flatMap((i) => p[i]),
      3,
    ),
  )
  g.computeVertexNormals()
  painted(g, 0xe7e6e2)
  g.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      range(12).map((i) => (i % 2 ? -99 : 0)),
      2,
    ),
  )
  return g
}
function sheets() {
  const parts: T.BufferGeometry[] = []
  const line = [...uprights].reverse()
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    parts.push(panel([pane(a), 0, a], [pane(b), 0, b], sill, head))
    parts.push(panel([pane(b), 0, -b], [pane(a), 0, -a], sill, head))
  }
  parts.push(panel([pane(1), 0, 1.25], [pane(1), 0, -1.25], 4.12, head))
  for (const e of both) {
    const [a, b] = e > 0 ? [1.25, 1.06] : [-1.06, -1.25]
    parts.push(panel([pane(1.1), 0, a], [pane(1.1), 0, b], sill, 4.12))
    const [c, d] = e > 0 ? [0.83, 0.13] : [-0.13, -0.83]
    parts.push(panel([door + 0.01, 0, c], [door + 0.01, 0, d], 1.4, 3.8))
  }
  // Tall window at the back, seen from both sides.
  parts.push(panel([back + 0.08, 0, 0.48], [back + 0.08, 0, -0.48], 1.75, 4.55))
  return clear(parts)
}
const door = pane(0) + 0.02
// Apple green door with two glazed leaves and slanting copper rods.
function entrance() {
  const parts = [
    slab(door, 4.0, 0, 0.16, 0.12, 2.12, green),
    slab(door + 0.05, floor - 0.02, 0, 0.3, 0.05, 2.12, dark),
  ]
  for (const e of both) {
    parts.push(slab(door, sill, e * 1.0, 0.16, 4.0 - sill, 0.12, green))
    for (const v of [0.075, 0.885])
      parts.push(slab(door, sill, e * v, 0.055, 2.82, v < 0.5 ? 0.13 : 0.1, green))
    parts.push(slab(door, sill, e * 0.48, 0.055, 0.24, 0.78, green))
    parts.push(slab(door, 3.78, e * 0.48, 0.055, 0.2, 0.78, green))
    parts.push(slab(door, 2.62, e * 0.48, 0.05, 0.04, 0.78, green))
    for (const i of range(6)) {
      const y = 1.42 + i * 0.2
      parts.push(bar([door - 0.05, y + 0.62, e * 0.14], [door - 0.05, y, e * 0.82], 0.022, copper))
    }
    // Handle.
    parts.push(bar([door + 0.07, 2.12, e * 0.075], [door + 0.07, 2.42, e * 0.075], 0.02, gilt))
    for (const y of [2.14, 2.4])
      parts.push(bar([door, y, e * 0.075], [door + 0.07, y, e * 0.075], 0.014, gilt))
  }
  return fuse(...parts)
}
// Six dark risers and thin iron handrails that curl at the foot.
function stairs() {
  const parts: T.BufferGeometry[] = []
  const board: Paint = (x, y, z) => mix(0x56575a, 0x707070, noise(x * 2 + y * 7, z * 1.6))
  for (const i of range(5)) {
    const front = i ? top + i * tread : top,
      y = floor - i * rise
    const from = i ? front - tread : door - 0.05
    parts.push(
      slab((from + front) / 2 - 0.02, 0, 0, front - from - 0.02, y - 0.05, stair * 2 - 0.04, 0x3d3e40),
    )
    parts.push(
      slab((from + front) / 2 + 0.015, y - 0.05, 0, front - from + 0.03, 0.05, stair * 2, board),
    )
  }
  const from = top + 4 * tread
  parts.push(
    slab(
      (from + platform.front) / 2 - 0.5,
      0,
      0,
      platform.front - from + 1,
      rise - 0.05,
      platform.half * 2 - 0.04,
      0x3d3e40,
    ),
  )
  parts.push(
    slab(
      (from + platform.front) / 2 - 0.5,
      rise - 0.05,
      0,
      platform.front - from + 1.04,
      0.05,
      platform.half * 2,
      board,
    ),
  )
  for (const e of both) {
    const v = e * (stair - 0.04),
      last = top + 4 * tread - 0.05
    const line = (points: [number, number][], w: number) => {
      for (let i = 1; i < points.length; i++)
        parts.push(
          bar([points[i - 1][0], points[i - 1][1], v], [points[i][0], points[i][1], v], w, iron),
        )
    }
    const slope = -rise / tread
    line(
      [
        [door + 0.12, floor + 0.98],
        [last, floor + 0.98 + slope * (last - door - 0.12)],
      ],
      0.026,
    )
    line(
      [
        [last, rise],
        [last, floor + 0.98 + slope * (last - door - 0.12)],
      ],
      0.026,
    )
    line(
      [
        [last - 0.12, rise * 2],
        [last - 0.12, floor + 1.05 + slope * (last - door - 0.12)],
      ],
      0.016,
    )
    // The inner rod leaves the top rail, drops and runs to the foot.
    line(
      range(15).map((i) => {
        const t = i / 14,
          x = door + 0.2 + t * (last - door - 0.2)
        const high = floor + 0.96 + slope * (x - door - 0.12),
          low = floor + 0.22 + slope * (x - door - 0.12)
        return [x, high + (low - high) * ease(0.12, 0.5, t)]
      }),
      0.016,
    )
  }
  return fuse(...parts)
}

// Thin gilt capitals, each turned to the curve of the band. The left half of
// the porcelain name, as far as ROYALE and a round letter past the middle, was
// read from CNAM-II-74 and plates 137 and 138 of La Construction moderne.
// Centred at the measured pitch, only the full name of the factory fits it.
const broad: Record<string, number> = { A: 0.5, M: 0.47, O: 0.45, C: 0.4, U: 0.39, N: 0.4, G: 0.42 }
function name(text: string) {
  const pitch = 0.214,
    h = 0.18,
    parts: T.BufferGeometry[] = []
  const wide = (c: string) => (c === 'I' ? 0.5 : c === ' ' ? 1.4 : c === 'M' ? 1.15 : 1)
  const total = [...text].reduce((s, c) => s + wide(c), 0) * pitch
  let at = total / 2
  for (const c of text) {
    const w = wide(c) * pitch,
      v = at - w / 2
    at -= w
    if (c === ' ') continue
    const reach = pitch * (broad[c] ?? 0.33) * (c === 'I' ? 0.5 : 1)
    const turn = Math.PI / 2 + Math.atan((pane(v + 0.05) - pane(v - 0.05)) / 0.1)
    parts.push(
      painted(solid(letter(c, -reach, reach, 0, h, 0.019), 0, 0.02), gilt)
        .rotateY(turn)
        .translate(pane(v) + 0.045, 5.02, v),
    )
  }
  return fuse(...parts)
}
// Thin rail along the roof, on supports of three rods opening like a fan.
function crest() {
  const parts: T.BufferGeometry[] = []
  const at = (v: number, y: number, out = 0): V3 => [bow(v) - 0.04 + out, y, v]
  const n = 20,
    step = (half * 2) / n
  for (const i of range(n + 1)) {
    const v = -half + i * step
    if (i < n)
      for (const k of range(2))
        parts.push(
          bar(
            at(v + (k * step) / 2, roof + 0.175),
            at(v + ((k + 1) * step) / 2, roof + 0.175),
            0.012,
            0x6d6a5e,
          ),
        )
    if (i === n / 2) continue
    for (const e of [-1, 0, 1]) {
      parts.push(bar(at(v, roof - 0.02), at(v + e * 0.035, roof + 0.09), 0.011, 0x6d6a5e))
      parts.push(bar(at(v + e * 0.035, roof + 0.09), at(v + e * 0.075, roof + 0.175), 0.011, 0x6d6a5e))
    }
  }
  return fuse(...parts)
}
// The mark of the works: three waves in a frame, and the crown over them.
function crown() {
  const parts: T.BufferGeometry[] = []
  const x = bow(0) - 0.02
  const rod = (a: [number, number], b: [number, number], w = 0.014) =>
    parts.push(bar([x, a[1], a[0]], [x, b[1], b[0]], w, gilt))
  for (const e of both) rod([e * 0.18, roof], [e * 0.18, roof + 0.18])
  for (const y of [0.01, 0.18]) rod([-0.18, roof + y], [0.18, roof + y])
  for (const y of [0.05, 0.09, 0.13])
    for (const i of range(18)) {
      const v = (k: number) => -0.18 + k * 0.02
      const w = (k: number) => roof + y + 0.012 * Math.sin((k * Math.PI) / 3)
      rod([v(i), w(i)], [v(i + 1), w(i + 1)], 0.011)
    }
  for (const e of [-1, -0.5, 0, 0.5, 1]) {
    const points = range(5).map((i): [number, number] => {
      const t = i / 4
      return [e * (0.09 + 0.1 * t * t), roof + 0.18 + t * (0.17 - 0.05 * e * e)]
    })
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], 0.022 - i * 0.002)
    const [v, y] = points[4]
    parts.push(painted(new T.SphereGeometry(0.018, 8, 6).translate(x, y + 0.01, v), gilt))
  }
  rod([-0.03, roof + 0.4], [0.03, roof + 0.4])
  rod([0, roof + 0.35], [0, roof + 0.44])
  return fuse(...parts)
}
// The royal arms over the door: a quartered shield held by two wild men with
// clubs, each with a wreath of leaves at the head and the waist.
function arms() {
  const skin = 0xcfae8c,
    leaf = 0x5d7a3c
  const man = (e: number) => {
    const s = 0.62 / 1.75
    const at = (u: number, v: number, w: number): V3 => [e * 0.33 + e * u * s, v * s, w * s]
    const body = blend(
      0.02,
      limb(at(-0.1, 0.05, 0), at(-0.09, 0.85, 0), 0.024, 0.034),
      limb(at(0.13, 0.05, 0.04), at(0.08, 0.85, 0), 0.024, 0.034),
      limb(at(0, 0.92, 0), at(0, 1.36, 0), 0.05, 0.062),
      limb(at(-0.18, 1.38, 0), at(-0.36, 1.12, 0.06), 0.02, 0.017),
      limb(at(-0.36, 1.12, 0.06), at(-0.44, 1.36, 0.04), 0.017, 0.014),
      limb(at(0.18, 1.38, 0), at(0.33, 1.1, 0.03), 0.02, 0.017),
      limb(at(0.33, 1.1, 0.03), at(0.42, 0.9, 0.1), 0.017, 0.014),
      ball(at(0, 1.64, 0.02), 0.038, [0.9, 1.15, 1]),
      limb(at(0, 1.5, 0.08), at(0, 1.36, 0.12), 0.024, 0.014),
    )
    return model(
      body,
      at(-0.75 * e, -0.05, -0.3).map((q, i) => (i ? q : e * 0.33 - 0.22)) as V3,
      [e * 0.33 + 0.22, 0.66, 0.1],
      58,
      (_x, y) => (y > 0.505 && y < 0.56 ? 0x6e5136 : skin),
    )
  }
  const parts: T.BufferGeometry[] = []
  for (const e of both) {
    parts.push(man(e))
    // Club held upright on the outside.
    parts.push(
      turned(
        [
          [0.026, 0],
          [0.034, 0.05],
          [0.022, 0.2],
          [0.013, 0.36],
          [0, 0.37],
        ],
        8,
        0x7c5836,
      ).translate(e * 0.485, 0, 0.04),
    )
    for (const [y, r, n] of [
      [0.335, 0.066, 12],
      [0.61, 0.045, 10],
    ])
      for (const i of range(n)) {
        const a = (i / n) * Math.PI * 2
        parts.push(
          painted(
            new T.OctahedronGeometry(0.02)
              .scale(0.8, 1.4, 0.7)
              .rotateZ(0.5 * Math.sin(i * 2.4))
              .translate(e * 0.33 + r * Math.cos(a), y - 0.01 * (i % 2), 0.01 + r * Math.sin(a) * 0.8),
            i % 3 ? leaf : mix(leaf, gilt, 0.35),
          ),
        )
      }
  }
  const shape = (r: number) => {
    const s = new T.Shape()
    s.moveTo(-r, 0.06)
      .lineTo(-r, 0.42)
      .quadraticCurveTo(-r * 0.5, 0.45, 0, 0.41)
    s.quadraticCurveTo(r * 0.5, 0.45, r, 0.42)
      .lineTo(r, 0.06)
      .quadraticCurveTo(r * 0.5, 0.045, 0, 0.015)
    s.quadraticCurveTo(-r * 0.5, 0.045, -r, 0.06)
    return s
  }
  parts.push(
    painted(
      new T.ExtrudeGeometry(shape(0.2), {
        depth: 0.05,
        bevelEnabled: false,
        curveSegments: 6,
      }).translate(0, 0, -0.02),
      gilt,
    ),
  )
  // Quarters: gold with blue lions, red and blue, each a low raised field.
  const field = (x: number, y: number, w: number, h: number, tone: number) =>
    parts.push(slab(x, y, 0.034, w, h, 0.01, tone))
  field(-0.095, 0.25, 0.17, 0.15, 0xd8b04e)
  field(0.095, 0.25, 0.17, 0.15, 0xd8b04e)
  field(-0.095, 0.075, 0.17, 0.15, 0x2d5aa0)
  field(0.095, 0.075, 0.17, 0.15, 0xa8322c)
  for (const x of [-0.095, 0.095])
    for (const i of range(3)) {
      const y = 0.275 + i * 0.045
      parts.push(
        painted(new T.SphereGeometry(0.02, 8, 5).scale(2.1, 0.55, 0.5).translate(x, y, 0.042), 0x2a4f93),
      )
      parts.push(
        painted(new T.SphereGeometry(0.011, 6, 5).translate(x - 0.045, y + 0.012, 0.043), 0x2a4f93),
      )
    }
  for (const i of range(3))
    parts.push(
      painted(
        new T.SphereGeometry(0.018, 8, 5).scale(1, 0.8, 0.5).translate(-0.14 + i * 0.045, 0.15, 0.042),
        gilt,
      ),
    )
  parts.push(
    painted(new T.SphereGeometry(0.03, 8, 6).scale(1.2, 1, 0.4).translate(0.095, 0.15, 0.04), 0xd7d5cf),
  )
  field(0, 0.075, 0.018, 0.33, 0xe6e4df)
  field(0, 0.23, 0.36, 0.018, 0xe6e4df)
  // Royal crown on the shield.
  for (const i of range(7)) {
    const x = (i - 3) * 0.032
    parts.push(bar([x * 0.8, 0.43, 0.01], [x * 1.1, 0.5, 0.01], 0.016, gilt))
    parts.push(painted(new T.SphereGeometry(0.012, 6, 5).translate(x * 1.1, 0.51, 0.01), gilt))
  }
  parts.push(slab(0, 0.42, 0.01, 0.17, 0.022, 0.05, gilt))
  for (const e of both)
    for (const i of range(4)) {
      const p = (t: number): V3 => [
        e * 0.095 * Math.cos((t * Math.PI) / 2),
        0.5 + 0.07 * Math.sin((t * Math.PI) / 2),
        0.01,
      ]
      parts.push(bar(p(i / 4), p((i + 1) / 4), 0.014, gilt))
    }
  parts.push(painted(new T.SphereGeometry(0.017, 8, 6).translate(0, 0.585, 0.01), gilt))
  return fuse(...parts)
}

// Inside. White and grey boards laid as a chequer, on the flat of the ceiling.
function vault() {
  const parts: T.BufferGeometry[] = []
  const w = 0.12,
    l = 0.56
  const m = Math.round((half * 2 - wall * 2) / w)
  for (const i of range(m)) {
    const v = -half + wall + i * w
    const end = pane(Math.min(glass.half, Math.max(Math.abs(v), Math.abs(v + w)))) - 0.02
    for (let k = 0, x = back + wall; x < end; k++, x += l) {
      const g = new T.PlaneGeometry(Math.min(l, end - x), w)
        .rotateX(Math.PI / 2)
        .translate(x + Math.min(l, end - x) / 2, ceiling, v + w / 2)
      parts.push(painted(g, (i + k) % 2 ? 0xe2e1dd : 0xa7a7a3))
    }
  }
  return fuse(...parts)
}
function room() {
  const parts: T.BufferGeometry[] = []
  const inner = half - wall,
    west = back + wall
  // Dark boards, with rugs between paler runs.
  const rug = (x: number, v: number) => {
    const a = Math.abs(v)
    if (a > 1.35 && a < 5.6 && x < -42.6 && x > -50.6 && !(a > 3.35 && a < 3.6)) return true
    return false
  }
  parts.push(
    sheet(
      60,
      1,
      (u, t) => {
        const v = -inner + 2 * inner * u
        return [west + t * (pane(Math.min(glass.half, Math.abs(v))) - 0.02 - west), floor, v]
      },
      0x6b6b69,
    ),
  )
  for (const e of both)
    for (const [a, b] of [
      [1.35, 3.35],
      [3.6, 5.6],
    ])
      parts.push(
        sheet(
          1,
          40,
          (u, t) => [-50.6 + 8 * t, floor + 0.008, e * a + (e * b - e * a) * (e > 0 ? u : 1 - u)],
          (x) => (rug(x, 2) ? mix(0x3f4044, 0x4c4d50, noise(x * 9, a)) : dark),
        ),
      )
  // Lining: cream panels veined with gold above, dark cases behind the tables.
  const lining = 0xe4e0d5
  const roll = dice(1925)
  // Wandering gold veins on a panel, laid as thin ribbons a hair before it.
  const veins = (at: (u: number, v: number) => V3, w: number, h: number) => {
    for (const _ of range(Math.round(w * h * 2.4))) {
      let u = roll() * w,
        v = roll() * h,
        way = roll() * 6.28,
        last: [V3, V3] | undefined
      const thick = 0.004 + 0.006 * roll()
      for (const i of range(9 + Math.floor(roll() * 14))) {
        const l = 0.03 + 0.05 * roll(),
          wide = thick * (0.5 + roll()) * (1 - i / 24)
        way += (roll() - 0.5) * 1.5
        const du = Math.cos(way),
          dv = Math.sin(way) * 0.7
        const side = (a: number, b: number): [V3, V3] => [
          at(a - dv * wide, b + du * wide),
          at(a + dv * wide, b - du * wide),
        ]
        const [a, b] = [u + l * du, v + l * dv]
        if (a < 0.01 || b < 0.01 || a > w - 0.01 || b > h - 0.01) break
        const [p, q] = last ?? side(u, v),
          next = side(a, b)
        parts.push(sheet(1, 1, (s, t) => (t ? (s ? next[0] : p) : s ? next[1] : q), 0xb98f3f))
        last = next
        u = a
        v = b
      }
    }
  }
  const case_ = 0x45464a
  for (const e of both) {
    const a = 0.62,
      b = inner
    parts.push(
      sheet(
        1,
        1,
        (u, t) => [west + 0.34, 3.35 + t * (ceiling - 3.35), e > 0 ? b - u * (b - a) : -a - u * (b - a)],
        lining,
      ),
    )
    veins((u, v) => [west + 0.343, 3.35 + v, e > 0 ? b - u : -a - u], b - a, ceiling - 3.35)
    parts.push(slab(west + 0.02, floor, (e * (a + b)) / 2, 0.02, 3.4 - floor, b - a, case_))
    parts.push(slab(west + 0.17, 3.3, (e * (a + b)) / 2, 0.36, 0.06, b - a, pearl))
    for (const v of [a, (a + b) / 2, b - 0.06])
      parts.push(slab(west + 0.17, floor, e * v, 0.36, ceiling - floor, 0.12, pearl))
  }
  // The blind side and the door side, lined in pearl grey.
  const skin = (e: number, x0: number, x1: number, y0: number, y1: number) =>
    parts.push(
      sheet(
        10,
        4,
        (u, t) => [
          e > 0 ? x1 + (x0 - x1) * u : x0 + (x1 - x0) * u,
          y0 + t * (y1 - y0),
          e * (inner - 0.01),
        ],
        y0 > 3 ? lining : 0xcecdc9,
      ),
    )
  skin(-1, west, corner, floor, 3.35)
  skin(-1, west, corner, 3.35, ceiling)
  skin(1, west, side.from, floor, 3.35)
  skin(1, side.to, corner, floor, 3.35)
  skin(1, west, corner, 3.35, ceiling)
  for (const e of both)
    veins(
      (u, v) => [e > 0 ? corner - u : west + u, 3.35 + v, e * (inner - 0.013)],
      corner - west,
      ceiling - 3.35,
    )
  // Block in the middle, in three pale panels edged with grey.
  parts.push(
    slab(-46.5, floor, 0, 2.8, 0.06, 1.9, dark),
    slab(-46.5, floor + 0.06, 0, 2.8, 0.86, 1.9, 0xb9b6ac),
  )
  parts.push(slab(-46.5, floor + 0.92, 0, 2.86, 0.035, 1.96, 0x8b8a86))
  for (const v of range(3))
    parts.push(slab(-45.09, floor + 0.1, (v - 1) * 0.63, 0.015, 0.78, 0.6, 0xdad8d1))
  for (const e of both)
    for (const x of range(4))
      parts.push(slab(-47.55 + x * 0.7, floor + 0.1, e * 0.955, 0.67, 0.78, 0.015, 0xdad8d1))
  // Tall ribbed pedestal of the bust before the window, and two low ones.
  const post = (x: number, v: number, w: number, h: number, tone: number) => {
    parts.push(slab(x, floor, v, w - 0.02, h, w - 0.02, tone))
    const c = w / 2
    parts.push(
      ...flutes([x + c, v + c], [x + c, v - c], floor, floor + h, 0.05, tone).map(flip),
      ...flutes([x + c, v - c], [x - c, v - c], floor, floor + h, 0.05, tone).map(flip),
      ...flutes([x - c, v + c], [x + c, v + c], floor, floor + h, 0.05, tone).map(flip),
    )
  }
  post(-48.6, 0, 0.42, 2.35, 0xb5b3aa)
  for (const e of both) post(-50, e * 1.75, 0.4, 0.95, 0xc6c3b8)
  // Tables with grey cloths along the walls.
  const desk = (x: number, v: number, w: number, d: number, long: 'x' | 'v') => {
    parts.push(slab(x, floor + 0.74, v, w, 0.04, d, 0x9b9b98))
    parts.push(slab(x, floor + 0.62, v, w - 0.06, 0.12, d - 0.06, pearl))
    const n = Math.max(2, Math.round((long === 'x' ? w : d) / 1.7))
    for (const i of range(n + 1))
      for (const e of both) {
        const t = (i / n - 0.5) * ((long === 'x' ? w : d) - 0.2)
        const p = long === 'x' ? [x + t, v + e * (d / 2 - 0.08)] : [x + e * (w / 2 - 0.08), v + t]
        parts.push(slab(p[0], floor, p[1], 0.07, 0.64, 0.07, 0x8f8e8a))
      }
  }
  desk((west + 0.95 - 43.4) / 2, -inner + table.d / 2, -43.4 - west - 0.95, table.d, 'x')
  desk((-47.6 - 43.4) / 2, inner - table.d / 2, 4.2, table.d, 'x')
  for (const e of both)
    desk(
      west + 0.36 + table.back / 2 - 0.18,
      (e * (0.8 + inner)) / 2,
      table.back - 0.36,
      inner - 0.8,
      'v',
    )
  // Counter behind the glass, with a low cloth hung in folds at its back.
  for (const e of both) {
    const v = (t: number) => e * (1.12 + t * (glass.half - 1.2))
    parts.push(
      sheet(16, 1, (u, t) => [pane(v(u)) - 0.06 - t * 0.62, sill - 0.01, v(u)], 0xc9c6bd, e < 0),
      sheet(
        150,
        3,
        (u, t) => {
          const q = u * 34
          return [
            pane(v(u)) - 0.68 - 0.035 * Math.sin(q * 2.1) - 0.02 * Math.sin(q * 5.3 + 1),
            sill + t * 0.86,
            v(u),
          ]
        },
        (_x, _y, z) => mix(0x6d6a63, 0x8f8c84, noise(z * 4, 2)),
        e > 0,
      ),
      sheet(24, 1, (u, t) => [pane(v(u)) - 0.72, floor + t * 0.9, v(u)], 0x6a6761, e < 0),
      bar(
        [pane(v(0)) - 0.68, sill + 0.88, v(0)],
        [pane(v(0.5)) - 0.68, sill + 0.88, v(0.5)],
        0.02,
        copper,
      ),
      bar(
        [pane(v(0.5)) - 0.68, sill + 0.88, v(0.5)],
        [pane(v(1)) - 0.68, sill + 0.88, v(1)],
        0.02,
        copper,
      ),
    )
  }
  return fuse(...parts)
}
// Lamps: small upturned cones that make a gilt crown on the ceiling.
const lamp = () => {
  const parts: T.BufferGeometry[] = []
  for (const i of range(6)) {
    const a = (i / 6) * Math.PI * 2
    parts.push(
      painted(
        new T.ConeGeometry(0.035, 0.16, 8, 1, false)
          .rotateX(Math.PI)
          .translate(0.09 * Math.cos(a), -0.1, 0.09 * Math.sin(a)),
        gilt,
      ),
    )
  }
  parts.push(painted(new T.CylinderGeometry(0.12, 0.13, 0.03, 18).translate(0, -0.015, 0), gilt))
  parts.push(painted(new T.SphereGeometry(0.045, 12, 8).translate(0, -0.08, 0), 0xfff3d2))
  return fuse(...parts)
}

// Porcelain. Pale grey-blue glazes with underglaze painting, as the works sold.
const body = 0xe9ecec,
  cobalt = 0x3f5f92
type Look = 'mist' | 'blue' | 'crackle' | 'celadon'
const glaze =
  (look: Look, h: number, seed: number): Paint =>
  (x, y, z) => {
    const a = Math.atan2(z, x),
      t = y / h
    if (look === 'crackle') {
      const c = Math.min(
        Math.abs(noise(a * 6 + seed, y * 30) - 0.5),
        Math.abs(noise(a * 11 + 9, y * 52 + seed) - 0.5),
      )
      return mix(0xe0ddd6, 0x9d907a, 0.5 * ease(0.06, 0.015, c))
    }
    if (look === 'celadon')
      return mix(0xb9cbbb, 0x8da999, 0.6 * noise(a * 2 + seed, y * 7) + 0.3 * (1 - t))
    if (look === 'mist') {
      const cloud = mix(body, 0xa9bccb, 0.75 * ease(0.65, 0.05, t) + 0.15 * noise(a * 1.5 + seed, y * 5))
      // Reeds and a bird's wing, painted soft under the glaze.
      const reed =
        ease(0.42, 0.5, noise(a * 9 + 3 * y, seed + y * 2.2)) *
        ease(0.75, 0.3, t) *
        ease(-0.2, 0.5, Math.cos(a - seed))
      return mix(cloud, 0x5f7f92, 0.55 * reed)
    }
    // Blossoms of five petals in staggered rows, with curled leaves between.
    let flower = 0
    const rows = Math.max(2, Math.round(h / 0.11)),
      row = t * rows
    for (const j of [Math.floor(row - 0.5), Math.floor(row + 0.5)]) {
      const k = (a / (2 * Math.PI) + 0.1 * j + 0.13 * seed) * 5,
        n = Math.round(k)
      const du = (k - n) * 1.15,
        dv = (row - j - 0.5 + 0.12 * Math.sin(n * 2.1 + j)) * 1.15
      const d = Math.hypot(du, dv),
        petal = 0.3 + 0.1 * Math.cos(5 * Math.atan2(dv, du) + j)
      flower = Math.max(
        flower,
        ease(petal, petal - 0.05, d) * (0.55 + 0.45 * ease(0.1, 0.22, d)),
        0.75 * ease(0.07, 0.03, Math.abs(Math.hypot(Math.abs(du) - 0.5, dv - 0.12) - 0.2)),
      )
    }
    const band = ease(0.012, 0.004, Math.min(Math.abs(t - 0.1), Math.abs(t - 0.86), Math.abs(t - 0.82)))
    return mix(body, cobalt, Math.min(1, flower * ease(0.12, 0.16, t) * ease(0.8, 0.76, t) + band))
  }
const curve = (points: [number, number][], n = 28): [number, number][] =>
  new T.SplineCurve(points.map((p) => new T.Vector2(...p)))
    .getPoints(n)
    .map((p) => [Math.max(0, p.x), p.y])
// Height, then the profile as radius and height in shares of it.
const forms: [number, [number, number][]][] = [
  // Tall shouldered vase, round jar, slender bottle, baluster vase, beaker.
  [
    0.52,
    [
      [0.13, 0],
      [0.16, 0.03],
      [0.24, 0.35],
      [0.31, 0.68],
      [0.25, 0.86],
      [0.13, 0.94],
      [0.17, 1],
    ],
  ],
  [
    0.36,
    [
      [0.2, 0],
      [0.24, 0.03],
      [0.44, 0.34],
      [0.46, 0.55],
      [0.33, 0.84],
      [0.22, 0.93],
      [0.25, 1],
    ],
  ],
  [
    0.62,
    [
      [0.1, 0],
      [0.13, 0.03],
      [0.17, 0.2],
      [0.15, 0.45],
      [0.07, 0.72],
      [0.055, 0.9],
      [0.09, 1],
    ],
  ],
  [
    0.42,
    [
      [0.16, 0],
      [0.18, 0.04],
      [0.27, 0.45],
      [0.3, 0.7],
      [0.2, 0.88],
      [0.22, 1],
    ],
  ],
  [
    0.24,
    [
      [0.24, 0],
      [0.26, 0.05],
      [0.3, 0.5],
      [0.36, 0.92],
      [0.38, 1],
    ],
  ],
]
const looks: Look[] = ['mist', 'blue', 'crackle', 'celadon']
const pot = (form: number, look: number, x: number, y: number, z: number, size = 1) =>
  whole(
    `pot-${form}-${look}`,
    () => {
      const [h, p] = forms[form]
      const fine = looks[look] === 'blue' || looks[look] === 'crackle'
      const out = curve(
        p.map(([r, t]) => [r * h, t * h]),
        fine ? 64 : 28,
      )
      const lip = out[out.length - 1]
      return vase(
        [
          [0, 0],
          ...out,
          [lip[0] - 0.008, lip[1] + 0.002],
          [lip[0] - 0.014, lip[1] - 0.02],
          [0, h * 0.8],
        ],
        fine ? 88 : 36,
        glaze(looks[look], h, form * 2.3 + look),
      )
    },
    x,
    y,
    z,
    (x * 977 + z * 463) % 360,
    size,
  )
// A dish on its stand, leaning back and facing +z.
const dish = (look: number) => () => {
  const r = 0.2
  const p: [number, number][] = [
    ...range(13).map((i): [number, number] => [(r * 0.62 * i) / 12, 0.012]),
    [r * 0.68, 0.017],
    ...range(6).map((i): [number, number] => [r * (0.74 + 0.052 * i), 0.024 + 0.0036 * i]),
    [r + 0.004, 0.038],
    [r * 0.72, 0.006],
    [r * 0.4, 0],
    [0, 0],
  ]
  const g = vase([...p].reverse(), 72, (x, _y, z) => {
    const q = Math.hypot(x, z) / r,
      a = Math.atan2(z, x)
    if (look) {
      const rim = ease(0.72, 0.78, q)
      const scale = rim * ease(0.1, 0.6, Math.sin(a * 24) * Math.sin(q * 60))
      const spray = ease(0.56, 0.7, noise(x * 26 + 4, z * 26)) * ease(0.62, 0.45, q)
      return mix(body, cobalt, Math.min(1, scale * 0.7 + spray + ease(0.02, 0.008, Math.abs(q - 0.73))))
    }
    // A sail on pale water, the works' usual picture.
    const sky = mix(0xdbe3e6, 0x9db4c4, ease(0.03, -0.14, z * -1 + 0.03))
    const sail = z > -0.1 && z < 0.03 && Math.abs(x + 0.015) < (z + 0.1) * 0.42
    return sail && q < 0.7 ? 0xf4f2ea : mix(sky, 0x7f9bb0, 0.5 * ease(0.75, 0.95, q))
  })
  return fuse(
    g.rotateX(Math.PI / 2 - 0.2).translate(0, r + 0.02, 0),
    bar([-0.07, 0, 0.05], [-0.07, 0.03, 0.05], 0.012, 0x5a4634),
    bar([0.07, 0, 0.05], [0.07, 0.03, 0.05], 0.012, 0x5a4634),
    bar([0, 0, -0.1], [0, 0.2, -0.02], 0.012, 0x5a4634),
    bar([-0.07, 0.006, 0.06], [0, 0.006, -0.1], 0.012, 0x5a4634),
    bar([0.07, 0.006, 0.06], [0, 0.006, -0.1], 0.012, 0x5a4634),
  )
}
const tureen = () =>
  fuse(
    vase(
      curve(
        [
          [0.07, 0],
          [0.075, 0.015],
          [0.06, 0.03],
          [0.13, 0.08],
          [0.15, 0.13],
          [0.155, 0.135],
        ],
        14,
      ),
      28,
      glaze('blue', 0.16, 4),
    ),
    vase(
      curve(
        [
          [0.158, 0.135],
          [0.13, 0.17],
          [0.07, 0.2],
          [0.02, 0.212],
          [0.016, 0.225],
          [0.024, 0.24],
          [0, 0.25],
        ],
        14,
      ),
      28,
      glaze('blue', 0.3, 1),
    ),
    painted(new T.TorusGeometry(0.03, 0.008, 6, 12).translate(0.17, 0.11, 0), cobalt),
    painted(new T.TorusGeometry(0.03, 0.008, 6, 12).translate(-0.17, 0.11, 0), cobalt),
  )
// Two of the animals the works was known for: a sea gull and a polar bear.
const gull = () =>
  model(
    blend(
      0.02,
      ball([0, 0.075, 0], 0.045, [2, 1, 1]),
      limb([0.06, 0.09, 0], [0.095, 0.135, 0], 0.026, 0.02),
      ball([0.105, 0.145, 0], 0.025),
      limb([0.12, 0.145, 0], [0.155, 0.135, 0], 0.009, 0.003),
      limb([-0.05, 0.085, 0], [-0.17, 0.095, 0], 0.024, 0.006),
      limb([0, 0.04, 0], [0, 0.0, 0], 0.03, 0.05),
    ),
    [-0.19, 0, -0.07],
    [0.17, 0.19, 0.07],
    46,
    (x, y) => (y < 0.03 ? 0xc9d2d2 : x > 0.13 ? 0xc9a55a : y > 0.09 && x < 0.04 ? 0x8fa3af : 0xf0f1ee),
  )
const bear = () =>
  model(
    blend(
      0.035,
      limb([-0.09, 0.13, 0], [0.07, 0.14, 0], 0.065, 0.058),
      limb([0.09, 0.15, 0], [0.17, 0.18, 0], 0.042, 0.034),
      limb([0.17, 0.185, 0], [0.225, 0.165, 0], 0.03, 0.017),
      ...[-1, 1].flatMap((e) => [
        limb([0.075 + 0.02 * e, 0.1, 0.035 * e], [0.08 + 0.035 * e, 0.012, 0.035 * e], 0.032, 0.025),
        limb([-0.1 + 0.02 * e, 0.1, 0.035 * e], [-0.1 - 0.03 * e, 0.012, 0.035 * e], 0.034, 0.025),
        ball([0.165, 0.222, 0.022 * e], 0.01),
      ]),
    ),
    [-0.18, -0.02, -0.1],
    [0.26, 0.26, 0.1],
    52,
    (x, y) => (x > 0.235 ? 0x4a5258 : mix(0xe4e9ea, 0xf5f5f1, y * 5)),
  )
// The king's bust, dark against the window as in the plate of the interior.
const bust = () => {
  const head = without(
    blend(
      0.012,
      ball([0, 0.415, -0.006], 0.092, [0.84, 1.06, 1.05]),
      ball([0, 0.355, 0.03], 0.066, [0.88, 1.12, 0.88]),
      limb([-0.034, 0.425, 0.078], [0.034, 0.425, 0.078], 0.011),
      limb([0, 0.418, 0.088], [0, 0.378, 0.107], 0.007, 0.013),
      ...both.flatMap((e) => [
        limb([0.004 * e, 0.36, 0.097], [0.036 * e, 0.352, 0.08], 0.01, 0.005),
        ball([0.077 * e, 0.392, -0.002], 0.021, [0.45, 1.25, 0.8]),
      ]),
      limb([-0.012, 0.337, 0.086], [0.012, 0.337, 0.086], 0.007),
    ),
    blend(
      0.01,
      ball([0.032, 0.405, 0.096], 0.014, [1.25, 0.8, 1]),
      ball([-0.032, 0.405, 0.096], 0.014, [1.25, 0.8, 1]),
    ),
  )
  // Neck, collar and a chest cut away in a curve below the shoulders.
  const chest = without(
    blend(
      0.05,
      ball([0, 0.16, -0.005], 0.13, [1.45, 0.78, 0.78]),
      limb([0, 0.2, -0.01], [0, 0.33, 0], 0.062, 0.052),
    ),
    blend(0.02, block([0.31, 0.02, 0], [0.16, 0.16, 0.3]), block([-0.31, 0.02, 0], [0.16, 0.16, 0.3])),
  )
  const collar = limb([0, 0.255, -0.002], [0, 0.268, 0], 0.064)
  const field = blend(0.012, head, chest, collar, limb([0, 0.02, 0], [0, 0.08, 0], 0.075, 0.045))
  return model(
    (x, y, z) => Math.max(field(x, y, z), 0.002 - y),
    [-0.22, -0.02, -0.14],
    [0.22, 0.54, 0.15],
    130,
    (x, y) => mix(0x5e5a52, 0x837c6f, noise(x * 11, y * 13)),
  )
}

// Goods in one window and on the tables, from the plates where they show.
function goods(twin: number, s: number) {
  const roll = dice(43 + twin)
  const plate = (look: number, x: number, y: number, v: number, bearing: number, size = 1) =>
    whole('dish-' + look, dish(look), x, y, v, bearing, size)
  // The window from its south end to the door, then the other half.
  const at = (v: number, deep = 0.28) => pane(v) - deep
  const shelf = sill
  for (const e of both) {
    const place = (v: number, fn: (x: number, v: number) => void) => fn(at(e * v), e * v)
    place(5.45, (x, v) => whole('gull', gull, x, shelf, v, 60 * e))
    place(5.05, (x, v) => pot(1, twin, x, shelf, v, 0.95))
    place(4.35, (x, v) => pot(2, e > 0 ? 0 : 3, x, shelf, v, 1.15))
    place(3.95, (x, v) => pot(3, e > 0 ? 1 : 2, x, shelf, v))
    place(3.35, (x, v) => whole('bear', bear, x, shelf, v, 90 - 30 * e, 1.05))
    place(2.85, (x, v) => plate(0, x, shelf, v, -90, 1.12))
    place(2.35, (x, v) => whole('gull', gull, x, shelf, v, 250))
    place(2.05, (x, v) => pot(4, 1 - twin, x, shelf, v, 0.9))
    place(1.6, (x, v) => plate(1, x, shelf, v, -90, 1.12))
  }
  const deskTop = floor + 0.78
  // On the block: four large vases, a wide bowl and a great crackled jar.
  const slabTop = floor + 0.955
  for (const e of both) {
    pot(1, 0, -45.6, slabTop, e * 0.66, 1.45)
    pot(0, twin ? 1 : 0, -46.6, slabTop, e * 0.62, 1.25)
    pot(3, 0, -50, floor + 0.95, e * 1.75, 0.95)
  }
  pot(4, 2, -45.45, slabTop, 0, 0.75)
  pot(1, 2, -47.35, slabTop, 0, 2.1)
  whole('bust', bust, -48.6, floor + 2.35, 0, -90)
  // Along the walls.
  const lay = (x: number, v: number, bearing: number) => {
    const k = Math.floor(roll() * 9)
    if (k < 4) pot(k, Math.floor(roll() * 4), x, deskTop, v, 0.62 + 0.4 * roll())
    else if (k < 6) plate(k - 4, x, deskTop, v, bearing, 0.8 + 0.3 * roll())
    else if (k < 7) whole('tureen', tureen, x, deskTop, v, bearing + 20 * roll())
    else if (k < 8) whole('gull', gull, x, deskTop, v, bearing + 90 * roll())
    else whole('bear', bear, x, deskTop, v, bearing + 60 * roll())
  }
  for (let x = -50.7; x < -43.6; x += 0.42 + 0.2 * roll())
    lay(x, s * (-half + wall + 0.3 + 0.25 * roll()), s > 0 ? 180 : 0)
  for (let x = -47.4; x < -43.6; x += 0.42 + 0.2 * roll())
    lay(x, s * (half - wall - 0.3 - 0.25 * roll()), s > 0 ? 0 : 180)
  for (const e of both) {
    for (let v = 1.1; v < 6.7; v += 0.42 + 0.2 * roll())
      lay(back + wall + 0.75 + 0.2 * roll(), e * v, -90)
    // Three plates over each case, one above two.
    for (const v of [2.3, 5.2])
      for (const [dv, y, s] of [
        [-0.34, 2.45, 0.7],
        [0, 2.62, 0.85],
        [0.34, 2.45, 0.7],
      ])
        plate(1 - twin, back + wall + 0.12, y, e * v + dv, -90, s)
  }
}

// The south pavilion is the north one mirrored.
const mirrored = (make: () => T.BufferGeometry) => () => {
  const g = make().scale(1, 1, -1)
  const i = g.index!.array
  for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]
  return g
}
// Two green leaves of four panes, folded back outside against the wall, and
// the small mask over the door. Faces +z.
function sideDoor() {
  const w = (side.to - side.from) / 2,
    parts: T.BufferGeometry[] = []
  for (const e of both) {
    parts.push(slab(e * (w + 0.02), floor, 0.01, 0.1, side.head - floor + 0.05, 0.1, green))
    const x = e * (w + 0.06 + w / 2),
      z = 0.09
    for (const v of [-1, 1])
      parts.push(
        slab(x + v * (w / 2 - 0.05), floor + 0.03, z, 0.1, side.head - floor - 0.05, 0.045, green),
      )
    for (const i of range(5))
      parts.push(slab(x, floor + 0.03 + i * 0.49, z, w, i ? 0.05 : 0.14, 0.045, green))
    parts.push(slab(x, floor + 0.05, z, w - 0.1, side.head - floor - 0.1, 0.012, 0xaebcc0))
  }
  parts.push(slab(0, side.head, 0.01, 2 * w + 0.14, 0.1, 0.1, green))
  parts.push(slab(0, floor - 0.01, 0, 2 * w + 0.1, 0.03, 0.3, dark))
  parts.push(
    model(
      blend(
        0.02,
        ball([0, 3.8, 0.02], 0.1, [0.8, 1.15, 0.7]),
        limb([0, 3.82, 0.09], [0, 3.77, 0.105], 0.01, 0.017),
        limb([-0.04, 3.845, 0.075], [0.04, 3.845, 0.075], 0.012),
        limb([-0.03, 3.725, 0.075], [0.03, 3.725, 0.075], 0.011),
        ball([0, 3.93, 0.01], 0.06, [1.3, 0.7, 0.7]),
      ),
      [-0.15, 3.62, -0.05],
      [0.15, 4.02, 0.16],
      34,
      0x8c8474,
    ),
  )
  return fuse(...parts)
}
const flowerpot = () =>
  turned(
    [
      [0, 0],
      [0.068, 0],
      [0.09, 0.15],
      [0.102, 0.15],
      [0.104, 0.19],
      [0.09, 0.19],
      [0.088, 0.165],
      [0, 0.165],
    ],
    16,
    (_x, y) => (y > 0.16 && y < 0.17 ? 0x3a2c20 : 0xa8623f),
  )
// The terrace: pale slabs, two flights of tiled steps, dark blocks between.
function terrace() {
  const parts: T.BufferGeometry[] = []
  const { north, south, back: rear, front, tread: go, blocks } = deck
  const roll = dice(4343)
  const mid = (north + south) / 2
  parts.push(slab((rear + front) / 2, 0, mid, front - rear, floor - 0.02, south - north, 0x8f8a7d))
  const tile = 0.48
  const nx = Math.round((front - rear) / tile),
    nz = Math.round((south - north) / tile)
  const w = (front - rear) / nx,
    d = (south - north) / nz
  for (const i of range(nx))
    for (const k of range(nz)) {
      const tone = mix(0xc9c1ae, 0xb3aa97, roll())
      const x = rear + (i + 0.5) * w,
        z = north + (k + 0.5) * d
      const y = floor - 0.003 * roll()
      parts.push(
        sheet(1, 1, (u, v) => [x + (u - 0.5) * (w - 0.008), y, z - (v - 0.5) * (d - 0.008)], tone),
      )
    }
  const flights = [
    [blocks[0][1], blocks[1][0]],
    [blocks[1][1], blocks[2][0]],
  ]
  for (const [a, b] of flights)
    for (const i of range(5)) {
      const y = floor - (i + 1) * rise,
        x = front + (i + 0.5) * go
      parts.push(slab(x, 0, (a + b) / 2, go, y - 0.012, b - a, 0x8d8778))
      const n = Math.round((b - a) / 0.3)
      for (const k of range(n)) {
        const z = a + ((k + 0.5) * (b - a)) / n,
          l = (b - a) / n - 0.008
        parts.push(slab(x + 0.008, y - 0.06, z, go + 0.016, 0.06, l, mix(0xcfc6b2, 0xb4a892, roll())))
        parts.push(
          slab(x + 0.002, y - rise + 0.008, z, go, rise - 0.075, l, mix(0xc6bba5, 0xa99c86, roll())),
        )
      }
    }
  // Risers under the terrace's own edge.
  for (const [a, b] of flights) {
    const n = Math.round((b - a) / 0.3)
    for (const k of range(n))
      parts.push(
        slab(
          front - 0.02,
          floor - rise + 0.008,
          a + ((k + 0.5) * (b - a)) / n,
          0.06,
          rise - 0.012,
          (b - a) / n - 0.008,
          mix(0xc6bba5, 0xa99c86, roll()),
        ),
      )
  }
  const end = front + 5 * go
  for (const [a, b] of blocks) {
    parts.push(slab((front + end) / 2, 0, (a + b) / 2, end - front, floor - 0.05, b - a, dark))
    parts.push(
      slab(
        (front + end) / 2 - 0.02,
        floor - 0.05,
        (a + b) / 2,
        end - front + 0.08,
        0.05,
        b - a + 0.04,
        0x67686a,
      ),
    )
  }
  // Two steps up from the shops, at the back.
  const [g0, g1] = deck.hedge.gap
  parts.push(slab(rear - 0.2, 0, (g0 + g1) / 2, 0.4, 0.935, g1 - g0, 0xc0b7a3))
  // The strip between the shops' walk and the rooms, level with the walk.
  parts.push(slab(-52.98, 0, mid, 0.84, 0.745, south - north, 0xa8a08e))
  for (const m of danes.zs)
    parts.push(slab((-53.4 + back) / 2 - 0.02, 0, m, back + 53.4, 0.745, half * 2, 0xa8a08e))
  // Soil under the hedge.
  for (const [a, b] of [
    [north, g0],
    [g1, south],
  ]) {
    parts.push(slab(deck.hedge.x + deck.hedge.d / 2, floor, (a + b) / 2, 0.05, 0.12, b - a, 0xbfb6a3))
    parts.push(slab(deck.hedge.x, floor, (a + b) / 2, deck.hedge.d, 0.08, b - a, 0x4a3d2e))
    parts.push(slab(rear - 0.2, 0, (a + b) / 2, 0.4, 1.0, b - a, 0xa8a08e))
  }
  // Thin iron rails on the blocks.
  const post = (x: number, z: number) =>
    parts.push(bar([x, floor, z], [x, floor + 0.86, z], 0.018, iron))
  const run = (a: V3, b: V3) => {
    for (const y of [0.42, 0.86])
      parts.push(bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.014, iron))
  }
  for (const [a, b] of blocks) {
    const x0 = front + 0.1,
      x1 = end - 0.06
    const [p, q] = [a + 0.08, b - 0.08]
    for (const z of [p, q]) {
      post(x0, z)
      post(x1, z)
      run([x0, floor, z], [x1, floor, z])
    }
    run([x1, floor, p], [x1, floor, q])
  }
  return fuse(...parts)
}
const plinth = () => {
  const c = 0.19,
    parts: T.BufferGeometry[] = [
      slab(0, 0, 0, 0.36, 0.86, 0.36, dark),
      slab(0, 0.86, 0, 0.46, 0.045, 0.46, 0x5a5b5e),
    ]
  for (const [a, b] of [
    [
      [c, c],
      [c, -c],
    ],
    [
      [c, -c],
      [-c, -c],
    ],
    [
      [-c, -c],
      [-c, c],
    ],
    [
      [-c, c],
      [c, c],
    ],
  ] as [[number, number], [number, number]][])
    parts.push(...flutes(a, b, 0, 0.86, 0.076, dark).map(flip))
  return fuse(...parts)
}
// Standing woman in a long robe, holding a bowl before her. The plate gives
// only her outline: a dark small head, narrow shoulders and straight folds.
const robed = () => {
  const skull = without(
    blend(
      0.014,
      ball([0, 1.3, 0.005], 0.07, [0.88, 1.12, 1.02]),
      ball([0, 1.262, 0.028], 0.046, [0.85, 1.05, 0.9]),
      limb([0, 1.302, 0.076], [0, 1.272, 0.087], 0.005, 0.009),
      limb([-0.014, 1.247, 0.067], [0.014, 1.247, 0.067], 0.007),
      ball([0, 1.33, -0.06], 0.045, [1, 0.9, 1]),
      limb([0, 1.13, -0.005], [0, 1.24, 0], 0.042, 0.038),
    ),
    blend(
      0.01,
      ball([0.027, 1.299, 0.074], 0.0165, [1.25, 0.72, 1]),
      ball([-0.027, 1.299, 0.074], 0.0165, [1.25, 0.72, 1]),
    ),
  )
  const dress = blend(
    0.05,
    limb([0, 0.03, 0], [0, 0.6, 0], 0.165, 0.125),
    limb([0, 0.62, 0], [0, 0.82, 0], 0.125, 0.1),
    limb([0, 0.86, 0], [0, 1.03, 0.005], 0.1, 0.108),
    limb([-0.115, 1.09, -0.005], [0.115, 1.09, -0.005], 0.047),
    ...both.map((e) => ball([0.05 * e, 1.0, 0.075], 0.05)),
  )
  // Wide sleeves, forearms level, both hands under a shallow bowl.
  const sleeves = blend(
    0.03,
    ...both.flatMap((e) => [
      limb([0.142 * e, 1.07, 0], [0.165 * e, 0.86, 0.03], 0.041, 0.046),
      limb([0.165 * e, 0.86, 0.03], [0.1 * e, 0.88, 0.19], 0.043, 0.028),
      limb([0.1 * e, 0.885, 0.19], [0.055 * e, 0.89, 0.23], 0.02, 0.018),
    ]),
  )
  const bowl = without(
    ball([0, 0.955, 0.23], 0.085, [1, 0.62, 1]),
    block([0, 1.0, 0.23], [0.2, 0.04, 0.2]),
  )
  const whole = blend(0.02, skull, dress, sleeves)
  return model(
    (x, y, z) => {
      const a = Math.atan2(x, z)
      const deep = 0.013 * ease(0.86, 0.5, y) + 0.003 * ease(1.12, 1.0, y)
      const fold = deep * (Math.sin(a * 13 + 0.9 * Math.sin(y * 4)) + 0.4 * Math.sin(a * 29 + 1))
      return Math.min(whole(x, y, z) + fold, bowl(x, y, z))
    },
    [-0.28, 0, -0.24],
    [0.28, 1.42, 0.34],
    150,
    (x, y, z) =>
      y > 1.225 &&
      z < 0.045 - 0.3 * Math.max(0, 1.3 - y) + 0.35 * Math.max(0, y - 1.335) &&
      Math.abs(x) < 0.11
        ? 0x7a6652
        : mix(0xd5d2cb, 0xb7ad98, noise(x * 9 + z * 5, y * 3)),
  )
}
const jar = () =>
  fuse(
    vase(
      curve([
        [0.1, 0],
        [0.12, 0.02],
        [0.2, 0.14],
        [0.225, 0.27],
        [0.17, 0.41],
        [0.1, 0.46],
        [0.11, 0.48],
      ]),
      32,
      glaze('blue', 0.48, 9),
    ),
    vase(
      curve(
        [
          [0.12, 0.48],
          [0.11, 0.52],
          [0.05, 0.56],
          [0.018, 0.575],
          [0.03, 0.6],
          [0, 0.625],
        ],
        14,
      ),
      24,
      glaze('blue', 0.9, 2),
    ),
  )
function garden() {
  const parts: T.BufferGeometry[] = []
  const wood = 0x5b5148
  const seat = (z: number, e: number) => {
    for (const x of [-0.18, 0, 0.18]) parts.push(slab(0, 0.42, z + x * 0.85, 1.4, 0.03, 0.14, wood))
    for (const y of [0.62, 0.76]) parts.push(slab(0, y, z + e * 0.24, 1.4, 0.09, 0.03, wood))
    for (const x of [-0.62, 0.62]) {
      parts.push(
        slab(x, 0, z - e * 0.18, 0.05, 0.42, 0.05, wood),
        slab(x, 0, z + e * 0.22, 0.05, 0.86, 0.05, wood),
      )
      parts.push(slab(x, 0.36, z, 0.04, 0.06, 0.4, wood))
    }
  }
  seat(-0.8, -1)
  seat(0.8, 1)
  for (const x of range(5)) parts.push(slab(0, 0.7, (x - 2) * 0.125, 1.3, 0.035, 0.118, 0xd5d3cd))
  for (const x of both)
    for (const z of both) parts.push(slab(x * 0.56, 0, z * 0.24, 0.055, 0.7, 0.055, 0xd5d3cd))
  return fuse(...parts)
}
const pedestal = () => {
  const c = 0.27,
    parts: T.BufferGeometry[] = [slab(0, 0, 0, c * 2 - 0.02, 1.46, c * 2 - 0.02, 0x8f8f8c)]
  for (const [a, b] of [
    [
      [c, c],
      [c, -c],
    ],
    [
      [c, -c],
      [-c, -c],
    ],
    [
      [-c, -c],
      [-c, c],
    ],
    [
      [-c, c],
      [c, c],
    ],
  ] as [[number, number], [number, number]][])
    parts.push(...flutes(a, b, 0, 1.46, 0.09, 0xa09f9b).map(flip))
  return fuse(...parts)
}

// A line `by` metres to the side on which the beds lie.
const inwards = (line: [number, number][], by: number) =>
  line.map(([x, z], i): [number, number] => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x + ((b[1] - a[1]) / l) * by, z - ((b[0] - a[0]) / l) * by]
  })
// Low stone kerbs of the beds, along the path only.
function borders() {
  const parts: T.BufferGeometry[] = []
  const roll = dice(74)
  for (const { kerb: edge } of beds) {
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 1.1)),
        turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      for (const k of range(n)) {
        const t = (k + 0.5) / n
        const stone = new T.BoxGeometry(l / n - 0.008 + (k === n - 1 ? 0.1 : 0), 0.24, 0.26)
        parts.push(
          painted(
            stone
              .rotateY(turn)
              .translate(a[0] + (b[0] - a[0]) * t, 0.01 + 0.006 * roll(), a[1] + (b[1] - a[1]) * t),
            mix(0xcecbc4, 0xbdb5a3, roll()),
          ),
        )
      }
    }
  }
  return fuse(...parts)
}

// One pavilion, with its side door at +v, or mirrored with it at -v.
function pavilion(z: number, s: number, twin: number) {
  const sided = (key: string, make: () => T.BufferGeometry) =>
    s > 0 ? whole(key + '-n', make) : whole(key + '-s', mirrored(make))
  group(0, 0, z, 0, () => {
    sided('shell', shell)
    sided('room', room)
    whole('vault', vault)
    whole('glazing', glazing)
    whole('sheets', sheets)
    whole('entrance', entrance)
    whole('stairs', stairs)
    whole('crest', crest)
    whole('crown', crown)
    whole('arms', arms, pane(1) + 0.06, 4.12, 0, -90)
    whole('name-' + twin, () =>
      name(
        twin
          ? 'LA MANUFACTURE ROYALE DE PORCELAINE DE COPENHAGUE'
          : 'LA MANUFACTURE DE FAIENCES DE COPENHAGUE',
      ),
    )
    for (const x of [-49.5, -45.5]) for (const v of [-4.4, 0, 4.4]) whole('lamp', lamp, x, ceiling, v)
    whole('side', sideDoor, (side.from + side.to) / 2, 0, s * half, s > 0 ? 0 : 180)
    // The Danish flag with its swallow tail on white poles, CNAM-II-74.
    mast(
      { height: 4.05, foot: 0.045, tip: 0.028, colour: white, end: 'ball', endColour: gilt, cleat: 0.7 },
      twin ? -42.45 : -44.9,
      roof,
      twin ? 6.95 : -6.95,
      { kind: 'swallow', design: 'denmark', drop: 0.1 },
    )
    // Pots of flowers at the stairs and by the piers.
    // A crowd of cinerarias against the stairs and one or two by each pier.
    const pots: { x: number; z: number; radius: number }[] = []
    const roll = dice(97 + twin)
    for (const e of both) {
      const n = e * s < 0 ? 15 : 8
      for (const i of range(n)) {
        const v = e * (platform.half + 0.12 + 0.145 * i + 0.05 * roll())
        pots.push({
          x: pane(v) + 0.2 + (i % 2) * 0.2 + 0.05 * roll(),
          z: v,
          radius: 0.078 + 0.018 * roll(),
        })
      }
      for (const i of range(2)) {
        const v = e * (5.5 - 0.17 * i)
        pots.push({ x: pane(v) + 0.22 + 0.2 * i, z: v, radius: 0.09 })
      }
    }
    for (const p of pots) whole('flowerpot', flowerpot, p.x, 0.16, p.z, 0, p.radius / 0.1)
    pottedCinerarias(
      pots.map(({ x, z, radius }) => ({
        x,
        z,
        y: 0.16 + 1.6 * radius,
        size: 0.86 + 3.4 * (radius - 0.078) + 0.22 * roll(),
      })),
    )
    goods(twin, s)
  })
}
export function copenhague(p: Place) {
  const south = p.z > 170
  group(-p.x, 0, -p.z, 0, () => {
    pavilion(danes.zs[south ? 1 : 0], south ? -1 : 1, south ? 1 : 0)
    if (south) return
    // The terrace and the bed before the south pavilion belong to the first.
    whole('terrace', terrace)
    whole('plinth', plinth, -45.45, floor, 172.55)
    whole('robed', robed, -45.45, floor + 0.905, 172.55, -78)
    for (const [i, [x, z]] of jars.entries()) {
      whole('plinth', plinth, x, floor, z)
      whole('jar', jar, x, floor + 0.905, z, i * 140, i ? 1.25 : 1)
    }
    whole('garden', garden, seats.x, floor, seats.z)
    const [g0, g1] = deck.hedge.gap
    for (const [a, b] of [
      [deck.north, g0],
      [g1, deck.south],
    ])
      hedge(deck.hedge.x, floor + 0.08, (a + b) / 2, deck.hedge.d - 0.12, 0.72, b - a - 0.1)
    whole('borders', borders)
    for (const [i, bed] of beds.entries()) {
      const line = outline(bed),
        { edge, lawn } = bed
      // Turned inwards, the band of flowers takes the outer metre.
      const strip = [...edge, ...inwards(edge, 1.05).reverse()]
      const level = () => 0.1
      grassGround('danish-lawn-' + i, line, level)
      turfed(line, level, { trim: true, bare: [strip] })
      earth(strip, 0.08)
      const [[ax, az], [bx, bz]] = i ? lawn : [lawn[1], lawn[0]]
      const far = Math.hypot(bx - ax, bz - az)
      const clear = (x: number, z: number) =>
        Math.abs((bx - ax) * (z - az) - (bz - az) * (x - ax)) / far > 0.24
      cinerariaBand(edge, 1.05, { y: 0.11, keep: clear, gaps: i ? 0.2 : 0.06 })
      // More of them stand behind the kerb of the southern bed, across a strip of
      // grass. Both plates.
      if (i)
        cinerariaBand(
          [
            [-34.5, 193.65],
            [-32.4, 193.45],
          ].reverse() as [number, number][],
          0.5,
          { y: 0.1 },
        )
    }
    whole('pedestal', pedestal, stand.x, 0, stand.z)
    whole('flowerpot', flowerpot, stand.x, 1.46, stand.z, 0, 1.6)
    planting('ball', stand.x, 1.72, stand.z, 0.55, 0.5, 0.55)
  })
  return true
}

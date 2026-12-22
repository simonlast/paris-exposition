import { Form, type XYZ } from '../cours/form.ts'
import { rect, wall, type P } from '../outer/alsace.ts'
import { chair, table } from '../outer/autricheGarden.ts'
import { sash } from '../outer/bretagne.ts'
import { shrub } from '../outer/shrub.ts'
import { benches, lowerQuay, restaurant as plan } from './quay.ts'

// The restaurant of the French village and the benches beside it, in the frame of plate IX. The
// plan gives walls, openings, posts and gates. Two views from the air give the flat roof over the
// whole terrace, the attic, both towers, the white blinds, the pale pillar and the round tables
// along the rail. Colours, frames and mouldings are inferred and kept plain, and the doors are shut.
const render = 0xdcd5c5
const trim = 0xe8e2d4
const paint = 0x3f5a4a
const { floor } = lowerQuay
const { l, r, n, m, hall, terrace, roof, attic } = plan
const deck = terrace.y

export function villageRestaurant() {
  const f = new Form(128)
  base(f)
  walls(f)
  roofs(f)
  towers(f)
  rail(f)
  street(f)
  furnish(f)
  rows(f)
  return f
}

// The terrace stands on a rendered wall over the lower quay.
function base(f: Form) {
  const { l: L, r: R, s: S } = terrace
  f.use('stone', 0xbdb5a4)
  f.box((L + R) / 2, -0.12, (n + S) / 2, R - L, deck + 0.12, S - n, 0.012)
  // Tiles of cement, .5 m wide.
  f.use('stone', 0x8d8678)
  for (let x = L + 0.5; x < R - 0.1; x += 0.5) {
    const from = x < l || x > r ? n : x < hall.l || x > hall.r ? m : hall.s
    f.box(x, deck - 0.004, (from + S) / 2, 0.006, 0.0055, S - from)
  }
  for (let z = n + 0.5; z < S; z += 0.5) {
    const run = z > hall.s ? [[L, R]] : z > m ? [[L, hall.l], [hall.r, R]] : [[L, l], [r, R]]
    for (const [a, b] of run) f.box((a + b) / 2, deck - 0.004, z, b - a, 0.0055, 0.006)
  }
  const side = (x: number, z: number, bearing: number, long: number, marks: number[]) =>
    f.at(x, 0, z, bearing, () => {
      f.use('roughcast', render)
      f.box(long / 2, floor - 0.1, -0.15, long, -floor + 0.02, 0.3)
      f.use('stone', 0xa9a190)
      f.box(long / 2, floor - 0.1, -0.13, long, 0.5, 0.36, 0.01)
      f.use('stone', trim)
      f.box(long / 2, -0.08, -0.14, long + 0.04, 0.24, 0.38, 0.012)
      f.use('roughcast', render, 0.98)
      for (const k of marks) f.box(k, floor + 0.38, -0.12, 0.42, -floor - 0.46, 0.34, 0.01)
    })
  side(L, S, 0, R - L, plan.front.map((x) => x - L))
  side(L, 28.62, 90, S - 28.62, plan.sides.slice(1).map((z) => z - 28.62))
}

// Rendered walls with the openings of the plan. `from` and `to` run to the right as one faces them.
function face(f: Form, x: number, z: number, bearing: number, from: number, to: number, windows: P[], doors: P[], high = false) {
  f.at(x, 0, z, bearing, () => {
    const [b, t] = [deck + (high ? 1.7 : 0.32), deck + 3.1]
    const holes = [...windows.map(([p, q]) => rect(p, b, q, t)), ...doors.map(([p, q]) => rect(p, deck, q, high ? deck + 2.3 : t))]
    f.use('roughcast', render)
    wall(f, rect(from, -0.05, to, roof.y - 0.2), 0, 0.26, holes)
    for (const [p, q] of windows) {
      f.use('stone', trim)
      f.box((p + q) / 2, b - 0.08, 0.01, q - p + 0.14, 0.08, 0.2, 0.01)
      sash(f, [p, b, q, t], -0.09, { lights: Math.max(1, Math.round((q - p) / 0.75)), cols: 1, rows: high ? 2 : 4, colour: paint, curtain: high ? 0 : 0.42 })
    }
    for (const [p, q] of doors) {
      const top = high ? deck + 2.3 : t
      if (!high) {
        sash(f, [p, deck, q, top], -0.09, { lights: 2, cols: 1, rows: 4, colour: paint, curtain: 0.5 })
        continue
      }
      // A plain boarded door.
      f.use('wood', paint)
      f.box((p + q) / 2, deck, -0.14, q - p, top - deck, 0.05)
      for (let e = p + 0.12; e < q; e += 0.12) {
        f.use('wood', paint, f.vary(0.1))
        f.box(e - 0.055, deck + 0.02, -0.11, 0.112, top - deck - 0.04, 0.02, 0.004)
      }
      f.use('metal', 0x8a7a55)
      f.box(q - 0.14, deck + 1.02, -0.085, 0.03, 0.12, 0.03, 0.006)
    }
    f.use('stone', 0xb4ac9b)
    for (const [p, q] of gaps(from, to, doors)) f.box((p + q) / 2, deck - 0.02, 0.012, q - p, 0.28, 0.05, 0.008)
  })
}
function gaps(from: number, to: number, doors: P[]): P[] {
  const out: P[] = []
  let a = from
  for (const [p, q] of [...doors].sort((i, j) => i[0] - j[0])) {
    out.push([a, p])
    a = q
  }
  out.push([a, to])
  return out
}
function walls(f: Form) {
  // The dining hall: five wide bays, the middle one with the door.
  face(f, 0, hall.s, 0, hall.l, hall.r, [[35.05, 37.25], [38.2, 40.3], [44.2, 46.25], [47.2, 49.35]], [[41.2, 43.2]])
  face(f, hall.l, 0, 90, m, hall.s, [], [])
  face(f, hall.r, 0, -90, -hall.s, -m, [], [])
  // The two stairs beside it, each with a door to the terrace.
  face(f, 0, m, 0, l, hall.l, [], [[32.4, 33.3]], true)
  face(f, 0, m, 0, hall.r, r, [], [[50.9, 51.75]], true)
  // Kitchens at the back, with high windows towards the street.
  face(f, l, 0, 90, n, m, [], [[31.75, 32.75]], true)
  face(f, r, 0, -90, -m, -n, [], [[-32.75, -31.75]], true)
  face(f, 0, n, 180, -r, -l, [[-52, -51.05], [-48.75, -47.85], [-45.3, -44.05], [-40.35, -38.95], [-36.4, -35.45], [-33.5, -32.45]], [], true)
}

function roofs(f: Form) {
  const { l: L, r: R, n: N, s: S, y, bow } = roof
  // A thin slab with a boarded soffit, its edge a deep pale fascia.
  const plate: number[][] = [[L, -S], [bow[0], -S], [bow[0], -bow[2]], [bow[1], -bow[2]], [bow[1], -S], [R, -S], [R, -N], [L, -N]]
  const flat = (y0: number, thick: number) =>
    f.at(0, y0, 0, 0, () => {
      const at = (p: number[], h: number): XYZ => [p[0], h, -p[1]]
      const parts = [[L, bow[0], N, S], [bow[0], bow[1], N, bow[2]], [bow[1], R, N, S]]
      for (const [a, b, c, d] of parts) {
        f.quad([a, thick, d], [b, thick, d], [b, thick, c], [a, thick, c])
        f.quad([a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d])
      }
      for (let i = 0; i < plate.length; i++) {
        const [p, q] = [plate[i], plate[(i + 1) % plate.length]]
        f.quad(at(p, 0), at(q, 0), at(q, thick), at(p, thick))
      }
    })
  f.use('plaster', trim)
  flat(y - 0.42, 0.34)
  f.use('zinc', 0xcfcdc5)
  flat(y - 0.08, 0.08)
  // Standing seams run down to the eaves.
  f.use('zinc', 0xc2c0b8)
  for (let x = L + 0.4; x < R; x += 0.62) {
    const s = x > bow[0] && x < bow[1] ? bow[2] : S
    f.box(x, y, (hall.s + s) / 2 - 0.02, 0.025, 0.03, s - hall.s)
  }
  for (const [a, b] of [[L, l], [r, R]]) for (let z = N + 0.4; z < hall.s; z += 0.62) f.box((a + b) / 2, y, z, b - a - 0.04, 0.03, 0.025)
  // Beams of the veranda from the wall to the rail.
  f.use('plaster', trim, 0.97)
  for (const x of plan.front) f.box(x, y - 0.62, (hall.s + S) / 2, 0.2, 0.22, S - hall.s, 0.01)
  for (const z of plan.sides) for (const [a, b] of [[L + 0.1, l], [r, R - 0.1]]) f.box((a + b) / 2, y - 0.62, z, b - a, 0.22, 0.2, 0.01)
  // Copings of the kitchen walls, which stand a little over the roof.
  for (const x of [l + 0.13, r - 0.13]) {
    f.use('roughcast', render)
    f.box(x, y, (n + m) / 2, 0.28, 0.42, m - n, 0.01)
    f.use('stone', trim)
    f.box(x, y + 0.42, (n + m) / 2, 0.38, 0.08, m - n + 0.1, 0.01)
  }
  // The attic: glazing all round between slim piers, under a slab that stands out.
  const { l: a, r: b, s, n: back, step, y: top } = attic
  const line = (x: number, z: number, bearing: number, long: number) =>
    f.at(x, 0, z, bearing, () => {
      const bays = Math.max(1, Math.round(long / 1.56)),
        w = long / bays
      const holes = Array.from({ length: bays }, (_, i) => rect(i * w + 0.12, y + 0.62, (i + 1) * w - 0.12, top - 0.62))
      f.use('roughcast', render)
      wall(f, rect(0, y - 0.05, long, top - 0.35), 0, 0.2, holes)
      for (const [p, q, u, v] of holes.map((h) => [h[0][0], h[0][1], h[2][0], h[2][1]])) sash(f, [p, q, u, v], -0.06, { lights: 2, cols: 1, rows: 2, frame: 0.05, colour: paint })
    })
  line(a, s, 0, b - a)
  line(a, step[1], 90, s - step[1])
  line(b, s, -90, s - back)
  line(step[0], step[1], 180, step[0] - a)
  line(step[0], back, 90, step[1] - back)
  line(b, back, 180, b - step[0])
  const cap = (o: number, h: number, thick: number) => {
    f.box((a + b) / 2, h, (step[1] + s) / 2, b - a + 2 * o, thick, s - step[1] + 2 * o, 0.012)
    f.box((step[0] + b) / 2, h, (back + step[1]) / 2 - o, b - step[0] + 2 * o, thick - 0.004, step[1] - back, 0.012)
  }
  f.use('plaster', trim)
  cap(0.3, top - 0.36, 0.2)
  cap(0.45, top - 0.16, 0.12)
  f.use('zinc', 0xcfcdc5)
  cap(0.42, top - 0.04, 0.04)
}

// Square towers over the two stairs, open at the top behind a parapet.
function towers(f: Form) {
  const [z0, z1] = plan.towerZ,
    top = plan.towerY,
    z = (z0 + z1) / 2,
    d = z1 - z0
  for (const [a, b] of plan.towers) {
    const x = (a + b) / 2,
      w = b - a
    f.use('roughcast', render)
    f.box(x, roof.y - 0.05, z, w, top - 0.5 - roof.y, d, 0.02)
    for (const e of [-1, 1]) {
      f.box(x + (e * (w - 0.2)) / 2, top - 0.56, z, 0.2, 0.5, d, 0.01)
      f.box(x, top - 0.56, z + (e * (d - 0.2)) / 2, w - 0.4, 0.5, 0.2, 0.01)
      f.use('stone', trim)
      f.box(x + (e * (w - 0.2)) / 2, top - 0.06, z, 0.3, 0.08, d + 0.1, 0.01)
      f.box(x, top - 0.06, z + (e * (d - 0.2)) / 2, w - 0.4, 0.08, 0.3, 0.01)
      f.use('roughcast', render)
    }
  }
}

// Posts, rail and the blinds let down on the west side.
function rail(f: Form) {
  const { l: L, r: R, s: S } = terrace
  const high = roof.y - 0.42
  const post = (x: number, z: number) => {
    f.use('wood', paint)
    f.box(x, deck, z, 0.13, high - deck, 0.13, 0.01)
    f.box(x, deck, z, 0.2, 0.12, 0.2, 0.01)
    f.box(x, high - 0.3, z, 0.19, 0.1, 0.19, 0.01)
  }
  for (const x of plan.front.filter((x) => x !== 34.4)) post(x, S - 0.12)
  for (const x of [L + 0.12, R - 0.12]) for (const z of [...plan.sides, S - 0.12]) post(x, z)
  // The pale pillar that reaches down to the quay.
  f.use('plaster', 0xf1ede2)
  f.box(34.4, floor - 0.1, S + 0.06, 0.46, high - floor + 0.1, 0.46, 0.015)
  const run = (x: number, z: number, bearing: number, marks: number[]) =>
    f.at(x, 0, z, bearing, () => {
      for (let i = 1; i < marks.length; i++) {
        const [a, b] = [marks[i - 1], marks[i]]
        f.use('wood', 0xe6e1d4)
        f.box((a + b) / 2, deck + 0.92, 0, b - a, 0.07, 0.11, 0.012)
        f.use('metal', paint)
        f.box((a + b) / 2, deck + 0.1, 0, b - a, 0.03, 0.03)
        const k = Math.round((b - a) / 0.13)
        for (let j = 1; j < k; j++) f.box(a + ((b - a) * j) / k, deck + 0.12, 0, 0.016, 0.8, 0.016)
      }
    })
  run(0, S - 0.12, 0, [L + 0.12, ...plan.front, R - 0.12])
  run(L + 0.12, 0, 90, [27.8, ...plan.sides, S - 0.12])
  run(R - 0.12, 0, -90, [-(S - 0.12), ...[...plan.sides].reverse().map((z) => -z), -27.8])
  // White blinds in three bays, let down to breast height.
  const bays = [...plan.sides.slice(1), S - 0.12]
  for (let i = 1; i < bays.length; i++)
    f.at(L + 0.02, 0, 0, 90, () => {
      const [a, b] = [bays[i - 1] + 0.14, bays[i] - 0.14],
        steps = 26,
        low = 1.36 + 0.05 * i
      const at = (e: number, y: number): XYZ => {
        const q = (high - 0.1 - y) / (high - low)
        return [a + (b - a) * e, y, 0.02 + 0.12 * Math.sin(Math.PI * q) + 0.018 * q * Math.sin(e * 23 + i * 2)]
      }
      for (let e = 0; e < steps; e++)
        for (let y = 0; y < 8; y++) {
          const [y0, y1] = [low + ((high - 0.1 - low) * y) / 8, low + ((high - 0.1 - low) * (y + 1)) / 8]
          f.use('leaf', 0xece7da, 0.97 + 0.03 * Math.sin(e * 1.3))
          f.quad(at(e / steps, y0), at((e + 1) / steps, y0), at((e + 1) / steps, y1), at(e / steps, y1))
          f.quad(at((e + 1) / steps, y0), at(e / steps, y0), at(e / steps, y1), at((e + 1) / steps, y1))
        }
      f.use('wood', 0xcfc7b4)
      f.box((a + b) / 2, low - 0.03, 0.02, b - a, 0.04, 0.03, 0.006)
      f.tube([[a, high - 0.07, 0.03], [b, high - 0.07, 0.03]], 0.05, 8)
    })
}

// The parapet along the street, the two gates and the walled yard of the kitchens.
function street(f: Form) {
  const parapet = (a: number, b: number, z: number) => {
    f.use('stone', 0xbcb39f)
    f.box((a + b) / 2, -0.1, z, b - a, 0.4, 0.42, 0.012)
    for (let x = a; x < b - 0.05; ) {
      const w = Math.min(b - x, 1.3 + 0.5 * f.random())
      f.use('stone', 0xc3b9a4, f.vary(0.05))
      f.box(x + w / 2, 0.3, z, w - 0.006, 0.36, 0.47, 0.01)
      x += w
    }
  }
  const { gates, yard } = plan
  parapet(yard.r + 0.1, gates[1][0] - 0.2, 26.8)
  parapet(gates[1][1] + 0.2, lowerQuay.east + 0.2, 26.8)
  for (const [i, [a, b]] of gates.entries()) {
    const z = i ? 26.8 : 25.8
    for (const x of [a - 0.12, b + 0.12]) {
      f.use('roughcast', render)
      f.box(x, -0.1, (z + n) / 2 - 0.1, 0.24, 1.2, n - z + 0.3, 0.01)
      f.use('stone', trim)
      f.box(x, 1.1, (z + n) / 2 - 0.1, 0.34, 0.08, n - z + 0.4, 0.012)
    }
    f.use('stone', 0xb4ac9b)
    f.box((a + b) / 2, -0.1, (z + n) / 2 + 0.05, b - a, deck + 0.1, n - z + 0.1, 0.012)
  }
  // Rendered walls round the yard, higher than a man, with one shut door.
  const screen = (x: number, z: number, bearing: number, long: number) =>
    f.at(x, 0, z, bearing, () => {
      f.use('roughcast', render, 0.98)
      f.box(long / 2, -0.1, 0, long, 2.3, 0.2)
      f.use('stone', trim)
      f.box(long / 2, 2.2, 0, long + 0.1, 0.08, 0.32, 0.012)
    })
  screen(yard.r, yard.n, 180, yard.r - yard.l - 0.25)
  screen(yard.r, n, -90, n - yard.n)
  screen(yard.l + 0.12, yard.n, 90, n - yard.n)
  f.at(36.8, 0, yard.n - 0.11, 180, () => {
    f.use('wood', paint)
    f.box(0, -0.05, 0, 1.06, 2.05, 0.05)
    for (let e = -0.44; e < 0.5; e += 0.125) {
      f.use('wood', paint, f.vary(0.1))
      f.box(e, 0, 0.03, 0.118, 1.95, 0.02, 0.004)
    }
  })
  for (const [a, b] of [[terrace.l, gates[0][0]], [gates[1][1], terrace.r]]) {
    f.use('roughcast', render)
    f.box((a + b) / 2, -0.1, n + 0.1, b - a, 1.2, 0.2)
    f.use('stone', trim)
    f.box((a + b) / 2, 1.1, n + 0.1, b - a, 0.08, 0.3, 0.01)
  }
}

// Tables with white cloths along the rail, and evergreens on the quay between them.
function furnish(f: Form) {
  const S = terrace.s
  const marks = [28.6, 30.3, ...plan.front.slice(1, -1), 52.6, 54.6, 56.2]
  marks.forEach((x, i) => {
    const e = i === 2 ? 0.75 : 0
    table(f, x + e, deck, S - 0.72, 0)
    chair(f, x + e - 0.74, deck, S - 0.78 + 0.1 * f.random(), 90 + 14 * (f.random() - 0.5))
    chair(f, x + e + 0.74, deck, S - 0.78 + 0.1 * f.random(), -90 + 14 * (f.random() - 0.5))
  })
  for (const x of [36.1, 39.3, 42.3, 45.3, 48.4, 51.4, 54.3])
    shrub(f, { x: x + 0.2 * f.random(), z: S + 0.72, y: floor, rx: 0.98 + 0.2 * f.random(), rz: 0.66, h: 1.9 + 0.4 * f.random(), square: 2.3, leaf: 0.055 })
}

// Eight rows of benches on a platform, with steps from the quay at both ends.
function rows(f: Form) {
  const { l: L, r: R, s: S, y, seats, steps } = benches
  const N = lowerQuay.wall
  f.use('stone', 0xb9b09d)
  f.box((L + R) / 2, floor - 0.1, (N + S) / 2, R - L, y - floor + 0.1, S - N, 0.015)
  const [w, rise, going] = [steps.out, (y - floor) / steps.count, (steps.s - steps.n) / steps.count]
  for (const x of [L - w / 2, R + w / 2]) {
    for (let i = 0; i < steps.count; i++) {
      f.use('stone', 0xbdb4a2, f.vary(0.04))
      const z = steps.n + i * going
      f.box(x, floor - 0.1, (z + S) / 2, w, (i + 1) * rise + 0.1 - (i === steps.count - 1 ? 0.004 : 0), S - z, 0.01)
    }
  }
  const mid = (seats[0] + seats[1]) / 2,
    long = seats[1] - seats[0]
  for (const z of benches.rows) {
    for (const [d, k] of [[-0.02, 0.17], [0.17, 0.17]]) {
      // Each plank in three lengths.
      for (let i = 0; i < 3; i++) {
        f.use('wood', 0xa89a80, f.vary(0.09))
        f.box(seats[0] + ((i + 0.5) * long) / 3, y + 0.41, z + d + 0.085, long / 3 - 0.008, 0.04, k, 0.006)
      }
    }
    for (let i = 0; i <= 6; i++) {
      const x = mid + ((i - 3) * (long - 0.5)) / 6
      f.use('wood', 0x8d8068, f.vary(0.08))
      f.box(x, y, z + 0.16, 0.07, 0.41, 0.3, 0.008)
    }
  }
}

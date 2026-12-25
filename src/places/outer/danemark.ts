import { Form, type XYZ } from '../cours/form.ts'
import {
  arm,
  brick,
  course,
  door,
  flare,
  half,
  head,
  high,
  light,
  low,
  nosing,
  sill,
  stair,
} from './danemarkPlan.ts'

// The Danish pavilion by Kay Fisker: a tall cross with four low blocks in its corners, all in
// courses of dark bricks set on end between courses of white stone. Plate II-73 shows one door
// and two sides, A47119S the opposite corner. The plan turns by half round its middle, so the
// other two sides are the same. Inside is hidden behind shut doors, which are inferred.
const clay = 0x74604f
const chalk = 0xddd5c4
const joint = 0x8f8678
const slab = 0xcdc5b4
const iron = 0x2c2a29

export function danemark() {
  const f = new Form(79)
  for (const turn of [0, 180])
    f.at(0, 0, 0, turn, () => {
      south(f)
      east(f)
      corners(f)
      platform(f)
    })
  roofs(f)
  return f
}

type Hole = { l: number; r: number; from: number; to: number }
// The brick material draws its own bond in metres of texture. Turned a quarter, one of its
// courses becomes one brick on end. The rows of that bond are staggered, so only the part that
// lies inside a brick in every row is used, see finish 9 in cours/materials.ts.
const pitch = 0.064
const [grainA, grainB] = [0.134, 0.206]
// A wall on z = 0 of the frame between two places along it and two courses.
function wall(f: Form, l: number, r: number, from: number, to: number, hole?: Hole) {
  for (let k = from; k < to; k++) {
    const y = k * course
    const spans: [number, number][] =
      hole && k >= hole.from && k < hole.to
        ? [
            [l, hole.l],
            [hole.r, r],
          ]
        : [[l, r]]
    for (const [a, b] of spans) {
      if (b - a < 0.01) continue
      const u = Math.floor(f.random() * 900)
      const [p, q] = [((a - l) / pitch + u) * 0.055, ((b - l) / pitch + u) * 0.055]
      f.use('brick', clay, f.vary(0.05))
      f.quad(
        [a, y, 0],
        [b, y, 0],
        [b, y + brick, 0],
        [a, y + brick, 0],
        [grainA, p, grainA, q, grainB, q, grainB, p],
      )
      // White stone, a finger's breadth proud, with fine upright joints.
      const [y0, y1, out] = [y + brick, y + course, 0.009]
      const n = Math.max(1, Math.round((b - a) / 0.235))
      f.use('stone', joint, 0.8)
      f.quad([a, y0, 0], [b, y0, 0], [b, y0, out], [a, y0, out])
      f.quad([a, y1, out], [b, y1, out], [b, y1, 0], [a, y1, 0])
      f.quad([a, y0, out - 0.003], [b, y0, out - 0.003], [b, y1, out - 0.003], [a, y1, out - 0.003])
      for (let i = 0; i < n; i++) {
        const [s, t] = [
          a + ((b - a) * i) / n + (i ? 0.0015 : 0),
          a + ((b - a) * (i + 1)) / n - (i < n - 1 ? 0.0015 : 0),
        ]
        f.use('stone', chalk, f.vary(0.055))
        f.quad([s, y0, out], [t, y0, out], [t, y1, out], [s, y1, out])
      }
    }
  }
}
// Both cheeks and the head of a deep opening. The frame lies on the face of the wall.
function reveal(f: Form, h: Hole, deep: number) {
  f.at(h.l, 0, 0, -90, () => wall(f, 0, deep, h.from, h.to))
  f.at(h.r, 0, 0, 90, () => wall(f, -deep, 0, h.from, h.to))
  const y = h.to * course
  f.use('stone', chalk, 0.92)
  f.quad([h.l, y, -deep], [h.r, y, -deep], [h.r, y, 0], [h.l, y, 0])
}
// The long side. The arm of the cross is flush with it and has one tall window, deep in the wall.
function south(f: Form) {
  f.at(0, 0, half.z, 0, () => {
    const h = { l: -light.half, r: light.half, from: light.sill, to: head }
    wall(f, -half.x, half.x, 0, low, h)
    wall(f, -arm.x, arm.x, low, high, h)
    reveal(f, h, light.deep)
    const [b, t, z] = [h.from * course, h.to * course, -light.deep]
    f.use('stone', slab)
    f.box(0, b - 0.02, z / 2, 2 * light.half - 0.01, 0.05, light.deep - 0.02, 0.006)
    // Iron window: three lights wide and twelve high.
    f.use('glass', 0x1d2322)
    f.quad([h.l, b, z], [h.r, b, z], [h.r, t, z], [h.l, t, z])
    f.use('metal', iron)
    for (let i = 0; i <= 3; i++)
      f.box(h.l + (i * (h.r - h.l)) / 3, b, z + 0.03, i % 3 ? 0.028 : 0.07, t - b, 0.05, 0.004)
    for (let i = 0; i <= 12; i++)
      f.box(0, b + (i * (t - b - 0.04)) / 12, z + 0.03, h.r - h.l, i % 12 ? 0.028 : 0.06, 0.045, 0.004)
  })
}
// The short side with the door.
function east(f: Form) {
  f.at(half.x, 0, 0, -90, () => {
    const h = { l: -door.half, r: door.half, from: sill, to: head }
    wall(f, -half.z, half.z, 0, low, h)
    wall(f, -arm.z, arm.z, low, high, h)
    reveal(f, h, door.deep)
    const [b, t, z] = [h.from * course, h.to * course, -door.deep]
    // Iron angles guard both edges of the brickwork.
    f.use('metal', 0xb9b4a8)
    for (const s of [-1, 1]) {
      f.box(s * (door.half + 0.012), b, 0.012, 0.02, t - b, 0.012)
      f.box(s * (door.half - 0.004), b, -0.015, 0.012, t - b, 0.03)
    }
    f.use('stone', slab)
    f.box(0, b - 0.06, z / 2, 2 * door.half, 0.06, door.deep, 0.004)
    // Two dark leaves under a fixed panel of the same boards.
    f.use('wood', 0x3a2f28)
    f.box(0, b, z - 0.03, 2 * door.half, t - b, 0.04)
    const over = b + 2.55
    for (const s of [-1, 1]) {
      const n = 5
      for (let i = 0; i < n; i++) {
        const w = (door.half - 0.1) / n
        f.use('wood', 0x43362d, f.vary(0.1))
        f.box(s * (0.02 + w * (i + 0.5)), b + 0.02, z + 0.005, w - 0.006, over - b - 0.06, 0.03, 0.004)
        f.box(s * (0.02 + w * (i + 0.5)), over + 0.06, z + 0.005, w - 0.006, t - over - 0.1, 0.03, 0.004)
      }
      f.use('metal', 0x9a7d4b)
      f.box(s * 0.09, b + 1.02, z + 0.05, 0.022, 0.24, 0.022, 0.006)
    }
    f.use('wood', 0x35291f)
    f.box(0, over, z + 0.02, 2 * door.half, 0.06, 0.06, 0.006)
    for (const s of [-1, 1]) f.box(s * (door.half - 0.04), b, z + 0.02, 0.08, t - b, 0.06, 0.006)
    // Small plate at the height of the eye.
    f.use('metal', 0xd8d2c2)
    f.box(4.98, 11 * course + 0.005, 0.012, 0.27, 0.1, 0.012, 0.004)
    f.use('metal', 0x35302b)
    f.box(4.78, 11 * course - 0.002, 0.016, 0.1, 0.112, 0.02, 0.01)
  })
}
// Sides of the arms above the four low blocks.
function corners(f: Form) {
  f.at(0, 0, arm.z, 0, () => wall(f, arm.x, half.x, low, high))
  f.at(0, 0, -arm.z, 180, () => wall(f, -half.x, -arm.x, low, high))
  f.at(arm.x, 0, 0, -90, () => wall(f, -half.z, -arm.z, low, high))
  f.at(-arm.x, 0, 0, 90, () => wall(f, arm.z, half.z, low, high))
}
// Flat roofs behind a low edge of the last course.
function roofs(f: Form) {
  const [t0, t1] = [low * course, high * course]
  const rim = 0.36
  const flat = (l: number, r: number, n: number, s: number, top: number, open: number) => {
    f.use('stone', 0x9d978b, f.vary(0.05))
    const y = top - 0.24
    f.quad([l, y, s], [r, y, s], [r, y, n], [l, y, n])
    f.use('stone', chalk, 0.96)
    // Bits: north, east, south, west edges that have a rim.
    if (open & 1) f.box((l + r) / 2, y, n + rim / 2 + 0.02, r - l - 0.024, 0.24, rim)
    if (open & 2) f.box(r - rim / 2 - 0.02, y, (n + s) / 2, rim, 0.24, s - n - 0.024)
    if (open & 4) f.box((l + r) / 2, y, s - rim / 2 - 0.02, r - l - 0.024, 0.24, rim)
    if (open & 8) f.box(l + rim / 2 + 0.02, y, (n + s) / 2, rim, 0.24, s - n - 0.024)
  }
  const [x, z] = [half.x, half.z]
  flat(arm.x, x, arm.z, z, t0, 6)
  flat(-x, -arm.x, arm.z, z, t0, 12)
  flat(arm.x, x, -z, -arm.z, t0, 3)
  flat(-x, -arm.x, -z, -arm.z, t0, 9)
  flat(-arm.x, arm.x, arm.z, z, t1, 14)
  flat(-arm.x, arm.x, -z, -arm.z, t1, 11)
  flat(arm.x, x, -arm.z, arm.z, t1, 7)
  flat(-x, -arm.x, -arm.z, arm.z, t1, 13)
  flat(-arm.x, arm.x, -arm.z, arm.z, t1, 0)
}
// The raised floor before the door and the stair down one side. Here x is the distance from the
// wall and z the place along it, so the stair falls towards negative z.
function platform(f: Form) {
  const { out, end, steps } = stair
  // Where the front edge of a step meets the outer edge.
  const reach = (k: number, lip = 0) => {
    let d = 2
    for (let i = 0; i < 20; i++) d = flare(nosing(k, d) - lip)
    return d
  }
  f.at(half.x, 0, 0, 0, () => {
    // Long slabs with a rubbed edge, each a course high and proud of the shadow under it. Plate
    // II-73 shows no upright joint in them.
    const face = 0.142
    const layer = (k: number, base: number) => {
      const top = k === steps ? 0.05 : (sill - k) * course
      const y = Math.max(base, top - face)
      const lip = k === steps ? 0 : 0.03
      // The outline of the slab on its open sides, from the wall along the front, then the edge.
      const line: [number, number][] = []
      const far = reach(k, lip)
      for (let i = 0; i <= 6; i++) line.push([(far * i) / 6, nosing(k, (far * i) / 6) - lip])
      const from = nosing(k, far) - lip
      for (let i = 1; i <= 26; i++) {
        const s = from + ((end - from) * i) / 26
        line.push([flare(s) + 0.02, s])
      }
      line.push([out * 0.5, end], [0, end])
      f.use('stone', slab, f.vary(0.05))
      for (let i = 1; i < line.length; i++) {
        const [[d0, s0], [d1, s1]] = [line[i - 1], line[i]]
        const long = Math.hypot(d1 - d0, s1 - s0) || 1
        // Into the slab, for the rubbed edge.
        const [u, v] = [(-0.014 * (s1 - s0)) / long, (0.014 * (d1 - d0)) / long]
        f.quad([d1, y, s1], [d0, y, s0], [d0, top - 0.014, s0], [d1, top - 0.014, s1])
        f.quad(
          [d1, top - 0.014, s1],
          [d0, top - 0.014, s0],
          [d0 + u, top, s0 + v],
          [d1 + u, top, s1 + v],
        )
        // The top, as a fan of strips back to the wall.
        f.quad(
          [d1 + u, top, s1 + v],
          [d0 + u, top, s0 + v],
          [0, top, Math.max(s0, nosing(k, 0))],
          [0, top, Math.max(s1, nosing(k, 0))],
        )
        if (k === steps) continue
        // Underside of the edge and the shaded joint below.
        f.quad([d0, y, s0], [d1, y, s1], [d1 + 3 * u, y, s1 + 3 * v], [d0 + 3 * u, y, s0 + 3 * v])
        f.use('stone', 0x8d8475)
        f.quad(
          [d1 + 3 * u, y - course + face, s1 + 3 * v],
          [d0 + 3 * u, y - course + face, s0 + 3 * v],
          [d0 + 3 * u, y, s0 + 3 * v],
          [d1 + 3 * u, y, s1 + 3 * v],
        )
        f.use('stone', slab)
      }
    }
    for (let k = 0; k <= steps; k++) layer(k, 0)
    rail(f)
  })
}
// Thin iron rail: a level run along the platform, then down beside the steps.
function rail(f: Form) {
  const { end, start, steps, tread } = stair
  const top = sill * course
  const at = (s: number, y: number): XYZ => [flare(s) - 0.09, y, s]
  // The last post stands on the first full step.
  const foot = nosing(steps - 1, 3) + 0.3
  const [from, high0, high1] = [start + 0.75, top + 0.9, course + 0.95]
  const height = (s: number) =>
    s > from ? high0 : high0 + ((high1 - high0) * (from - s)) / (from - foot)
  f.use('metal', iron)
  f.tube(
    [
      at(end - 0.1, high0),
      at(1.2, high0),
      at(from, high0),
      at((from + foot) / 2, height((from + foot) / 2)),
      at(foot, high1),
    ],
    0.014,
    8,
  )
  f.tube([at(end - 0.1, high0), [0.02, high0, end - 0.1]], 0.014, 8)
  for (const [s, k] of [
    [end - 0.1, 0],
    [from + 0.1, 0],
    [start - 1.5 * tread, 2],
    [foot, steps - 1],
  ] as const) {
    const y = top - k * course
    f.tube([at(s, y), at(s, height(s))], 0.011, 8)
    f.lathe(
      flare(s) - 0.09,
      s,
      [
        [y, 0.034],
        [y + 0.008, 0.034],
        [y + 0.012, 0.014],
      ],
      10,
    )
  }
}

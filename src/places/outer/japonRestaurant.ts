import { Form, type XYZ } from '../cours/form.ts'
import { crest, post, rail, ridge, tiles } from '../cours/japan.ts'
import { chair, parasol, table } from './autricheGarden.ts'
import { shrub } from './shrub.ts'
import { gap, hall, hallRoof, kiosk, parasols, pentRoof, shrubs, terrace } from './japonPlan.ts'

// The Japanese restaurant over the river path. Its walls stand on the plan and its roofs in one
// view from the air: a hipped roof with a raised ridge, a pale lean-to on the west and a square
// kiosk whose flat eaves run far out round a small steep cap. No photograph shows a wall close up,
// so posts, plaster and boards follow the house of the same builders on the avenue.
const timber = 0x7d6547
const boards = 0xab9a7d
const lime = 0xe9e3d3
const stone = 0xb9ad99

export function japonRestaurant() {
  const f = new Form(62)
  platform(f)
  dining(f)
  hallTop(f)
  leanTo(f)
  pavilion(f)
  garden(f)
  return f
}

// The deck stands on posts over the low quay.
function platform(f: Form) {
  const { l, r, n, s } = terrace
  f.use('stone', 0xc2b8a4)
  f.box((l + r) / 2, -0.3, (n + s) / 2, r - l, 0.31, s - n, 0.012)
  f.use('stone', stone)
  f.box((l + r) / 2, -0.55, s - 0.14, r - l, 0.4, 0.36, 0.015)
  for (const x of [l + 0.14, r - 0.14]) f.box(x, -0.55, (n + s) / 2 + 2, 0.36, 0.4, s - n - 4, 0.015)
  f.use('wood', 0x4b4034)
  for (let x = l + 0.5; x < r; x += 3.1) {
    f.box(x, -0.62, (3 + s) / 2, 0.24, 0.32, s - 3.4)
    for (const z of [4.4, 8, 11.6, s - 0.6]) f.box(x, -6.1, z, 0.26, 5.5, 0.26, 0.01)
  }
  // A fence of bamboo along the drop, on the west side and by the river.
  const fence = (x0: number, z0: number, long: number, turn: number) =>
    f.at(x0, 0, z0, turn, () => {
      const bays = Math.round(long / 1.8)
      for (let i = 0; i <= bays; i++) post(f, (i * long) / bays, 0, 1.06, 0, 0.1)
      rail(f, 0, long, 0.98, 0, 0.07, 0.08)
      rail(f, 0, long, 0.2, 0, 0.06, 0.05)
      f.use('wood', 0xb8a47a)
      for (let x = 0.12; x < long; x += 0.115) {
        f.use('wood', 0xb8a47a, f.vary(0.12))
        f.tube(
          [
            [x, 0.06, 0.03],
            [x, 0.94, 0.03],
          ],
          0.014,
          5,
        )
      }
    })
  fence(l + 0.06, s - 0.1, gap.r - l - 0.1, 0)
  fence(l + 0.06, n + 0.3, s - n - 0.4, 90)
  fence(r - 0.06, gap.n, s - gap.n, 90)
  fence(r - 0.06, gap.n, gap.r - r, 0)
}

// White plaster between dark posts over a boarded foot.
function wall(f: Form, x: number, z: number, turn: number, long: number, bays: number) {
  f.at(x, 0, z, turn, () => {
    f.use('plaster', lime)
    f.box(long / 2, 0.9, 0, long, 1.9, 0.08)
    f.use('wood', timber, 0.85)
    f.box(long / 2, 0, 0, long, 0.9, 0.09)
    for (let i = 0; i <= bays; i++) post(f, 0.07 + (i * (long - 0.14)) / bays, 0, 2.78, 0, 0.15)
    for (let i = 0; i < bays * 5; i++) {
      f.use('wood', timber, f.vary(0.16))
      for (const e of [-1, 1]) f.box(((i + 0.5) * long) / bays / 5, 0.12, e * 0.05, 0.035, 0.76, 0.02)
    }
    for (const y of [0.86, 1.86, 2.66]) rail(f, 0, long, y, 0, 0.1, 0.13)
    rail(f, 0, long, 0, 0, 0.14, 0.16)
  })
}

function dining(f: Form) {
  const { r, s, stub } = hall
  wall(f, 0, 0.08, 0, r, 6)
  wall(f, r - 0.08, 0, 90, s, 8)
  wall(f, 0.08, 0, 90, stub, 1)
  wall(f, 0.08, s - stub, 90, stub, 1)
  wall(f, 0, s - 0.08, 0, 1.8, 1)
  wall(f, r - 1.5, s - 0.08, 0, 1.5, 1)
  // Open sides under a lintel, with a low rail towards the river.
  for (const z of [4.4, 7.6, 10.8]) post(f, 0.08, 0, 2.78, z, 0.16)
  f.at(0.08, 0, stub, 90, () => rail(f, 0, s - 2 * stub, 2.5, 0, 0.18, 0.15))
  for (const x of [3.2, 5.4, 7.6]) post(f, x, 0, 2.78, s - 0.08, 0.16)
  rail(f, 1.8, r - 1.5, 2.5, s - 0.08, 0.18, 0.15)
  for (const y of [0.12, 0.45, 0.78]) rail(f, 1.8, r - 1.5, y, s - 0.08, y > 0.7 ? 0.08 : 0.05, 0.08)
  // The posts marked inside the walls on the plan.
  for (const x of [1.6, 9]) for (const z of [1.4, 13.7]) post(f, x, 0, 3.4, z, 0.2)
  // Matted floor and a boarded ceiling below the roof.
  f.use('wood', 0x9b8460)
  f.box(r / 2, 0.01, s / 2, r - 0.3, 0.02, s - 0.3)
  f.use('wood', 0x2f281f)
  for (let x = 0.95; x < r; x += 0.95) f.box(x, 0.03, s / 2, 0.02, 0.002, s - 0.3)
  f.use('wood', boards, 0.85)
  f.box(r / 2, 2.8, s / 2, r, 0.03, s)
  f.use('wood', timber)
  for (let z = 0.6; z < s; z += 0.95) f.box(r / 2, 2.72, z, r - 0.2, 0.08, 0.07)
}

// A hipped roof over a rectangle: four slopes of tiles, hips and boarded eaves.
function hipped(f: Form, l: number, r: number, n: number, s: number, eave: number, slope: number) {
  const half = (r - l) / 2
  const run = Math.min(half, (s - n) / 2)
  const [w, d] = [r - l, s - n]
  const side = (long: number): [number, number][] =>
    long > 2 * run + 0.02
      ? [
          [0, 0],
          [long, 0],
          [long - run, run],
          [run, run],
        ]
      : [
          [0, 0],
          [long, 0],
          [long / 2, run],
        ]
  f.at(l, eave, s, 0, () => tiles(f, side(w), slope))
  f.at(r, eave, n, 180, () => tiles(f, side(w), slope))
  f.at(l, eave, n, 90, () => tiles(f, side(d), slope))
  f.at(r, eave, s, -90, () => tiles(f, side(d), slope))
  const top = eave + run * slope
  for (const [x, z, a, b] of [
    [l, n, 1, 1],
    [r, n, -1, 1],
    [l, s, 1, -1],
    [r, s, -1, -1],
  ] as const) {
    ridge(f, [x + a * 0.08, eave + 0.07, z + b * 0.08], [x + a * run, top + 0.05, z + b * run], 0.8)
    crest(f, [x + a * 0.06, eave + 0.09, z + b * 0.06], (Math.atan2(a, -b) * 180) / Math.PI, 0.62)
  }
  return { run, top }
}
// A pale boarded border below the tiles and white-tipped rafters under it.
function eaves(
  f: Form,
  l: number,
  r: number,
  n: number,
  s: number,
  y: number,
  deep: number,
  slope: number,
) {
  const [w, d] = [r - l, s - n]
  const row = (x: number, z: number, turn: number, long: number) =>
    f.at(x, y, z, turn, () => {
      const at = (e: number, v: number, h: number): XYZ => [e, v * slope + h, -v]
      const n = Math.round(long / 0.3)
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i * long) / n, ((i + 1) * long) / n - 0.006]
        const c = (e: number) => Math.min(long - deep, Math.max(deep, e))
        const lift = (i % 2) * 0.012
        f.use('wood', boards, f.vary(0.1))
        f.quad(at(a, 0, lift), at(b, 0, lift), at(c(b), deep, lift), at(c(a), deep, lift))
        f.quad(at(a, 0, lift - 0.03), at(b, 0, lift - 0.03), at(b, 0, lift), at(a, 0, lift))
      }
      f.use('wood', timber, 0.9)
      f.quad(at(deep, deep, -0.05), at(long - deep, deep, -0.05), at(long, 0, -0.04), at(0, 0, -0.04))
      f.box(long / 2, -0.15, -0.06, long - 0.1, 0.12, 0.05)
      for (let e = 0.15; e < long; e += 0.38) {
        const reach = Math.max(0.12, Math.min(deep, e, long - e) - 0.08)
        f.use('wood', timber)
        f.bar([e, -0.1, -0.03], [e, -0.1 + reach * slope, -reach], 0.055, 0.07)
        f.use('stone', 0xf4f0e4)
        f.box(e, -0.14, -0.022, 0.058, 0.075, 0.012)
      }
    })
  row(l, s, 0, w)
  row(r, n, 180, w)
  row(l, n, 90, d)
  row(r, s, -90, d)
}
function hallTop(f: Form) {
  const { l, r, n, s, eave, slope } = hallRoof
  const edge = 0.75
  eaves(f, l, r, n, s, eave - 0.05, edge + 0.1, slope * 0.8)
  const { run, top } = hipped(f, l + edge, r - edge, n + edge, s - edge, eave + 0.36, slope)
  // The raised ridge with its light side to the west lets the smoke out.
  const x = (l + r) / 2
  const [a, b] = [n + edge + run - 0.9, s - edge - run + 0.9]
  f.use('wood', boards, 1.1)
  f.box(x, top - 0.6, (a + b) / 2, 1.3, 0.95, b - a, 0.01)
  f.use('wood', timber)
  for (let z = a + 0.1; z < b; z += 0.13)
    for (const e of [-1, 1]) f.box(x + e * 0.66, top - 0.1, z, 0.03, 0.42, 0.045)
  const rise = 0.42
  f.at(x - 1.05, top + 0.36, a - 0.3, 90, () =>
    tiles(
      f,
      [
        [0, 0],
        [b - a + 0.6, 0],
        [b - a + 0.6, 1.05],
        [0, 1.05],
      ],
      rise,
    ),
  )
  f.at(x + 1.05, top + 0.36, b + 0.3, -90, () =>
    tiles(
      f,
      [
        [0, 0],
        [b - a + 0.6, 0],
        [b - a + 0.6, 1.05],
        [0, 1.05],
      ],
      rise,
    ),
  )
  const crown = top + 0.36 + 1.05 * rise
  f.use('plaster', lime)
  for (const [z, turn] of [
    [b + 0.02, 0],
    [a - 0.02, 180],
  ] as const)
    f.at(x, 0, z, turn, () =>
      f.slab(
        [
          [-0.7, top + 0.3],
          [0.7, top + 0.3],
          [0, crown - 0.06],
        ],
        0,
        0.04,
        [],
        true,
      ),
    )
  ridge(f, [x, crown + 0.02, a - 0.3], [x, crown + 0.02, b + 0.3], 0.85)
  crest(f, [x, crown + 0.08, b + 0.32], 0, 0.75)
  crest(f, [x, crown + 0.08, a - 0.32], 180, 0.75)
}
// The pale roof between the hall and the kiosk.
function leanTo(f: Form) {
  const { l, r, n, s } = pentRoof
  const [low, high] = [2.35, 2.78]
  const count = Math.round((s - n) / 0.24)
  for (let i = 0; i < count; i++) {
    const [a, b] = [n + (i * (s - n)) / count, n + ((i + 1) * (s - n)) / count - 0.008]
    f.use('wood', 0xc4b596, f.vary(0.08))
    const h = (i % 2) * 0.014
    f.quad([l, low + h, a], [l, low + h, b], [r, high + h, b], [r, high + h, a])
    f.quad(
      [r, high + h - 0.03, a],
      [r, high + h - 0.03, b],
      [l, low + h - 0.03, b],
      [l, low + h - 0.03, a],
    )
    f.quad([l, low + h - 0.03, a], [l, low + h - 0.03, b], [l, low + h, b], [l, low + h, a])
  }
  for (let z = n + 0.15; z < s; z += (s - n - 0.3) / 4 - 0.001) {
    post(f, l + 0.35, 0, low, z, 0.12)
    f.use('wood', timber)
    f.bar([l + 0.05, low - 0.08, z], [r, high - 0.09, z], 0.07, 0.1)
  }
  f.at(l + 0.35, 0, n, 90, () => rail(f, 0, s - n, low - 0.12, 0, 0.12, 0.1))
}

// The square kiosk with a bench in each corner round a hearth.
function pavilion(f: Form) {
  const { half, corner, eaves: out, cap } = kiosk
  f.at(kiosk.x, 0, kiosk.z, 0, () => {
    f.use('stone', 0xb3a78f)
    f.box(0, 0, 0, 2 * half + 0.3, 0.03, 2 * half + 0.3, 0.01)
    for (const turn of [0, 90, 180, 270])
      f.at(0, 0, 0, turn, () => {
        for (const e of [-1, 1]) {
          post(f, e * (half - 0.08), 0, 2.72, half - 0.08, 0.17)
          post(f, e * (half - corner), 0, 2.72, half - 0.08, 0.12)
          const [a, b] = e < 0 ? [-half, corner - half] : [half - corner, half]
          for (const y of [0.42, 0.62, 0.82]) rail(f, a, b, y, half - 0.08, 0.05, 0.05)
          f.use('wood', 0x9a7f58)
          f.box((a + b) / 2, 0.38, half - 0.36, corner, 0.05, 0.42, 0.008)
          for (const x of [a + 0.12, b - 0.12]) f.box(x, 0, half - 0.36, 0.06, 0.38, 0.34)
        }
        rail(f, -half, half, 2.52, half - 0.08, 0.16, 0.14)
      })
    f.use('stone', 0x9a9284)
    f.lathe(
      0,
      0,
      [
        [0, 1],
        [0.42, 1],
        [0.44, 0.96],
        [0.44, 0.62],
        [0.3, 0.56],
        [0.3, 0],
      ],
      32,
    )
    // Wide, nearly flat eaves of boards, then the steep tiled cap.
    eaves(f, -out, out, -out, out, 2.62, out - cap + 0.15, 0.17)
    f.use('wood', timber, 0.9)
    f.box(0, 2.72, 0, 2 * half, 0.04, 2 * half)
    const { top } = hipped(f, -cap, cap, -cap, cap, 2.98, 0.72)
    f.use('tile', 0x7f7f7e)
    f.lathe(
      0,
      0,
      [
        [top - 0.05, 0.3],
        [top + 0.12, 0.3],
        [top + 0.16, 0.18],
        [top + 0.3, 0.2],
        [top + 0.44, 0.12],
        [top + 0.58, 0],
      ],
      16,
    )
  })
}

function garden(f: Form) {
  parasols.forEach(([x, z], i) => {
    parasol(f, x, 0.01, z, 20 * i, 0xeee9dc)
    table(f, x + 0.04, 0.01, z + 0.02, 31 * i)
    for (let k = 0; k < 3; k++) {
      const a = 0.9 * i + (k * 2 * Math.PI) / 3
      chair(f, x + 0.92 * Math.sin(a), 0.01, z + 0.92 * Math.cos(a), (a * 180) / Math.PI + 180)
    }
  })
  shrubs.forEach(([x, z, r], i) =>
    shrub(f, {
      x,
      z,
      rx: r,
      rz: r * 0.92,
      h: 1.35 * r,
      square: 2.1,
      crown: 0.8,
      foot: 0.8,
      leaf: 0.06,
      density: 700,
      colours:
        i % 2 ? [0x2c3d23, 0x3a4d2c, 0x4a5f37, 0x5b7043] : [0x33452a, 0x435633, 0x54683e, 0x667b4b],
    }),
  )
}

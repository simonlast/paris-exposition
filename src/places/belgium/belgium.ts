import { mast } from '../../kit/flags/mast.ts'
import * as T from 'three'
import { belgianCrown, upperHall } from './belgianCrown.ts'
import { belgianGarden } from './belgianGarden.ts'
import { belgianGround } from './belgianGround.ts'
import { both, box, backedPane, drum, group, relief, sized } from '../../kit/kit.ts'
import { belgianSteps } from '../../world/model.ts'
import { visitStand } from '../cours/visitStand.ts'

// A47136S, A47137S, A45555. Local z = 0 is the face of the three
// portals. Depth increases into the plot along -z. See research/belgium.py.
const face = 0xd8d3cb,
  cap = 0xe1ddd6,
  bed = 0xcac5bc
const iron = 0x433e38
// Every piece is drawn in the units of A47136S alone, which cannot tell size from
// distance. A47136S, plates 85 and 86 of La Construction moderne, the slanted air
// photograph and plan VII together give the metres: width, height and depth.
const inMetres = {
  porch: [0.77, 0.807, 0.87],
  wings: [0.77, 0.807, 0.895],
  hall: [upperHall.wide, upperHall.high, upperHall.deep],
  galleries: [0.75, 0.807, 0.895],
  tower: [0.876, 0.865, 0.83],
} as const
const fitted = ([wide, high, deep]: readonly [number, number, number], fn: () => void) =>
  sized(wide, fn, high, deep)
function entrance() {
  const { count, tread, rise, stepWidth, foot } = belgianSteps
  for (let i = 0; i < count; i++) {
    const length = foot - i * tread
    box(0, i * rise, (length - 2.4) / 2, stepWidth, rise, length + 2.4, 0xa19d97)
  }
  const top = count * rise
  // Low walls close the ends of the steps and hold the beds along the wings.
  const { cheek } = belgianSteps
  for (const side of both) {
    const x = side * (stepWidth / 2 + cheek.width / 2)
    box(x, 0, foot - 0.36, cheek.width, cheek.height, 0.72, face)
    box(
      x,
      0,
      (foot - 0.72 + cheek.back) / 2,
      cheek.width - 0.3,
      cheek.height - 0.05,
      foot - 0.72 - cheek.back,
      face,
    )
    box(
      x,
      cheek.height - 0.05,
      (foot + cheek.back) / 2,
      cheek.width - 0.24,
      0.07,
      foot - cheek.back,
      cap,
    )
  }
  fitted(inMetres.porch, () => portico(top / inMetres.porch[1]))
}

// The three openings, measured on plate 85 (across and up) and on the full
// scan of A47136S (depth). Four flat pilasters stand 20 cm before the wall.
// Each opening has a lining set back a hand's breadth, with a deep lintel, and
// a second row of piers repeats the plan inside the porch.
function portico(floor: number) {
  const span = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, c = face) =>
    box((a + b) / 2, y0, (z0 + z1) / 2, Math.abs(b - a), y1 - y0, Math.abs(z0 - z1), c)
  const wall = -0.12,
    lining = -0.21,
    inside = -0.72,
    second = -1.5,
    doors = -1.96,
    eaves = 8.68,
    edge = 4.9
  const bays = [
    { mid: -3.1, half: 0.93, head: 7.14, beam: 8.02, inner: 6.66, teeth: 4 },
    { mid: 0, half: 1.3, head: 7.52, beam: 8.05, inner: 7.03, teeth: 6 },
    { mid: 3.1, half: 0.93, head: 7.14, beam: 8.02, inner: 6.66, teeth: 4 },
  ]
  const ends = [-edge, ...bays.flatMap(({ mid, half }) => [mid - half, mid + half]), edge]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [ends[2 * i], ends[2 * i + 1]]
    // Wall pier, its two linings, the pilaster and a low foot round them.
    span(a + (i ? 0.075 : 0), b - (i < 3 ? 0.075 : 0), floor, eaves, wall, inside)
    if (i) span(a, a + 0.09, floor, eaves, lining, inside - 0.02)
    if (i < 3) span(b - 0.09, b, floor, eaves, lining, inside - 0.02)
    const x = i % 3 ? Math.sign(i - 1.5) * 1.78 : Math.sign(i - 1.5) * 4.5
    span(x - 0.2, x + 0.2, floor, 9.55, 0.08, wall - 0.1)
    span(x - 0.235, x + 0.235, floor, floor + 0.62, 0.115, wall - 0.05)
    span(a + (i ? -0.025 : 0), b + (i < 3 ? 0.025 : 0), floor, floor + 0.6, wall + 0.02, inside - 0.03)
    // The same piers again at the back of the porch.
    span(i ? a : -edge, i < 3 ? b : edge, floor, eaves, second, doors)
  }
  for (const { mid, half, head, beam, inner, teeth } of bays) {
    const [a, b] = [mid - half, mid + half]
    span(a - 0.075, b + 0.075, beam, eaves, wall, inside)
    span(a, b, head, beam, lining, inside)
    // The shadow line under the wall plane, seen above every lintel.
    span(a, b, beam - 0.02, beam, wall - 0.03, inside)
    span(a, b, inner, eaves, second, doors)
    // Projecting blocks under the cornice, on a narrow ledge.
    const from = mid - half - 0.06,
      wide = 2 * half + 0.12
    span(from, from + wide, eaves, eaves + 0.07, wall + 0.05, inside)
    span(from, from + wide, eaves + 0.07, 9.1, wall - 0.09, inside)
    for (let k = 0; k < teeth; k++) {
      const x = from + 0.16 + ((wide - 0.32) * k) / (teeth - 1)
      span(x - 0.155, x + 0.155, 8.76, 8.96, 0.03, wall - 0.1, cap)
    }
    // No photograph shows a leaf or a frame in these openings, only darkness.
    // belgianCrown.ts closes them further in.
  }
  span(-edge, edge, 0, floor, -2.6, -4.9, 0xa19d97)
  // Ceiling of the porch, then the cornice that passes behind the pilasters
  // and turns both corners.
  span(-edge, edge, 8.3, eaves, inside, second)
  for (const s of both) span(s * (edge - 0.5), s * edge, floor, eaves, inside, second)
  span(-edge, edge, 9.08, 9.34, 0.03, -1.4)
  span(-edge - 0.09, edge + 0.09, 9.08, 9.34, -0.17, -1.4)
  span(-edge - 0.05, edge + 0.05, 9.32, 9.4, 0.055, -1.4, cap)
  // Steps in the parapet, one behind each pilaster.
  for (const x of [-4.5, -1.78, 1.78, 4.5]) span(x - 0.36, x + 0.36, 9.4, 9.5, -0.04, -0.9)
  // Flank of the porch: a sunk channel holds a ladder of flat blocks.
  for (const s of both) {
    const out = (d: number) => s * (edge + d)
    span(out(0), out(0.07), floor, 9.08, wall, -0.64)
    span(out(0), out(0.07), floor, 9.08, -1.06, -1.4)
    span(out(0), out(0.1), floor, floor + 0.6, wall + 0.02, -1.4)
    for (let i = 0; i < 12; i++)
      span(out(-0.02), out(0.17), floor + 0.72 + i * 0.65, floor + 1.17 + i * 0.65, -0.7, -1, cap)
    span(out(-0.02), out(0.006), floor + 0.6, 9.08, -0.64, -1.06, bed)
    for (const z of [-0.34, -0.84, -1.24])
      span(out(-0.1), out(0.24), 8.74, 8.95, z + 0.13, z - 0.13, cap)
  }
}

function hall() {
  fitted(inMetres.hall, () => {
    belgianCrown()
    link()
  })
  fitted(inMetres.wings, () => {
    for (const k of both) wing(k)
  })
}

const wingPlan = { inner: 5.45, half: 10.05, front: -1.7, back: -10.75 }
// Low wing on each side, with deep piers between three windows. Heights come
// from plate 85 and depths from the long side seen in A47136S. The far wing is
// only visible from the front, so its flank repeats the near one.
function wing(k: number) {
  const { inner, half, front, back } = wingPlan,
    bays = 3,
    pier = 0.45
  const wall = half - 0.75,
    top = 9.55,
    long = front - back
  const mid = (front + back) / 2
  // From the hall out to the window wall, along the avenue front.
  const span = (a: number, b: number, y: number, z: number, h: number, d: number, c: number) =>
    box((k * (a + b)) / 2, y, z, b - a, h, d, c)
  span(inner, wall, 0, mid - 0.1, 9.4, long - 0.2, face)
  // Corner pier with its stepped head.
  span(8.6, 9.5, 0, front - 0.05, 9.62, 0.9, face)
  span(8.86, 9.22, 9.4, front + 0.02, 0.62, 0.86, face)
  span(8.92, 9.16, 9.86, front - 0.05, 0.32, 0.6, cap)
  // Front field: sunk panel, window, dentils and slab.
  span(6.2, 8.6, 0.6, front - 0.17, 0.12, 0.2, bed)
  span(6.2, 6.42, 2.3, front - 0.17, 5.9, 0.13, face)
  span(8.28, 8.6, 2.3, front - 0.17, 5.9, 0.13, face)
  span(6.42, 8.28, 7.17, front - 0.17, 1.03, 0.13, face)
  span(6.42, 6.72, 2.3, front - 0.2, 4.87, 0.1, cap)
  span(7.98, 8.28, 2.3, front - 0.2, 4.87, 0.1, cap)
  tallLight(k * 7.38, front - 0.2, true)
  slab(k * 7.3, 8.35, front - 0.1, 2.9, 4)
  span(6.35, 8.28, 8.72, front - 0.2, 0.52, 0.3, face)
  span(6.75, 7.9, 9.24, front - 0.28, 0.2, 0.3, cap)
  group(k * wall, 0, front - 0.1, -90 * k, () => {
    // Local x runs along the flank, z outwards.
    const pitch = (long - 0.1 - pier) / bays
    for (let i = 0; i <= bays; i++) {
      const x = k * (pier / 2 + i * pitch)
      box(x, 0, 0.375, pier, top, 0.75, face)
      box(x, top, 0.3, pier - 0.12, 0.13, 0.62, cap)
      if (i === bays) continue
      const m = x + (k * pitch) / 2,
        w = pitch - pier
      tallLight(m, 0)
      slab(m, 8.35, 0, w + 0.02, 3)
      box(m, 7.16, 0.02, w - 0.5, 0.06, 0.08, bed)
      for (const s of both) box(m + s * (w / 2 - 0.25), 4.5, 0.02, 0.05, 2.7, 0.08, bed)
      box(m, 8.72, -0.06, w, 0.72, 0.34, face)
      box(m - k * 0.5, 9.05, 0.18, 0.5, 0.6, 0.24, face)
    }
  })
  // Two slabs step up behind the flank and carry the flag.
  span(inner, 7.62, 9.4, -7.7, 1.2, 3, face)
  span(inner, 8, 10.6, -7.6, 0.26, 3.1, face)
  span(inner, 8.05, 10.84, -7.6, 0.07, 3.2, cap)
  span(inner, 7.4, 10.86, -8.1, 0.55, 2.4, face)
  span(inner, 8.1, 9.4, -9.95, 0.62, 1.5, face)
  span(inner, 8.45, 10.02, -10, 0.24, 2.2, cap)
  flag(k * 7.26, 11.41, -8.75)
}
function slab(x: number, y: number, z: number, length: number, n: number) {
  box(x, y, z + 0.17, length, 0.24, 0.66, face)
  box(x, y + 0.235, z + 0.18, length + 0.06, 0.07, 0.72, cap)
  for (let i = 0; i < n; i++)
    box(x + length * ((i + 0.5) / n - 0.5), y - 0.27, z + 0.1, 0.33, 0.19, 0.4, cap)
}
// Window with a raised surround. Its grille steps in towards the head in five
// stages, read from the three sunlit windows of A47136S. The two windows of the
// front also have a post at each side, tied to the grille (plate 85).
function tallLight(x: number, z: number, posts = false) {
  const w = 0.78,
    y = 1.5,
    h = 2.72,
    o = w / 2
  for (const s of both) box(x + s * (o + 0.12), 1.05, z + 0.06, 0.24, h + 0.8, 0.24, cap)
  box(x, y + h, z + 0.06, w, 0.35, 0.24, cap)
  box(x, 1.05, z + 0.06, w, 0.45, 0.24, cap)
  // Two casements stand behind the wall, dark in every photograph.
  backedPane(x, y, z + 0.02, w, h, 0.03, 0x23211e)
  box(x, y, z + 0.045, 0.07, h, 0.05, 0x4d443a)
  for (const s of both) box(x + s * (o - 0.03), y, z + 0.045, 0.06, h, 0.05, 0x4d443a)
  const thin = 0.016,
    front = z + 0.13
  const up = (at: number, from: number, to: number) => {
    for (const s of both) box(x + s * at, y + from * h, front, thin, (to - from) * h, thin, iron)
  }
  const across = (at: number, from: number, to: number) => {
    for (const s of both)
      box(x + (s * (from + to)) / 2, y + at * h - thin, front, to - from + thin, thin, thin, iron)
  }
  up(0.04, 0, 0.53)
  across(0.53, 0, 0.04)
  up(0.04, 0.65, 0.78)
  across(0.78, 0.04, 0.13)
  up(0.13, 0.78, 0.88)
  across(0.88, 0, 0.13)
  up(0.1, 0, 0.65)
  across(0.65, 0.04, 0.1)
  up(0.17, 0, 0.79)
  up(0.24, 0, 0.79)
  across(0.79, 0.13, 0.24)
  up(0.31, 0, 0.66)
  up(0.36, 0, 0.56)
  across(0.66, 0.24, 0.31)
  across(0.56, 0.31, 0.36)
  across(0.07, 0, 0.38)
  if (!posts) return
  const out = z + 0.27
  for (const s of both) {
    const u = x + s * (o + 0.11)
    box(u, y + 0.16, out, 0.045, 1.36, 0.045, iron)
    for (const v of [y + 0.2, y + 1.38]) {
      box(u, v, out, 0.095, 0.13, 0.095, iron)
      box(u - s * 0.12, v + 0.05, out - 0.05, 0.24, 0.022, 0.022, iron)
      box(u, v + 0.05, out - 0.12, 0.022, 0.022, 0.24, iron)
    }
    drum(u, y + 1.52, out, 0.026, 0.16, iron, 8, 0.1)
    drum(u, y + 0.02, out, 0.008, 0.14, iron, 8, 3)
  }
  box(x, y - 0.13, out - 0.06, 0.13, 0.13, 0.1, iron)
}
// A long flag, limp beside a tall pole, as on both dates (A47136S, A48040S). It is
// nearly black there: in still air the black at the pole covers the other two.
function flag(x: number, y: number, z: number) {
  drum(x, y, z, 0.3, 0.12, cap, 12)
  drum(x, y + 0.12, z, 0.2, 0.34, bed, 10, 0.7)
  mast({ height: 7.5, foot: 0.06, tip: 0.035, colour: 0x4a4540, cleat: 1.2 }, x, y + 0.4, z, {
    kind: 'limp',
    design: 'belgium',
    drop: 0.04,
    // Furled by its own weight to a strip 55 cm wide that almost reaches the block.
    stretch: [1.13, 0.55],
    begin: x > 0 ? 18.6 : 27.4,
  })
}
// Two pieces between the hall and the rear block, each with two rows of pierced
// ornament on its sides. Plate 86 of La Construction moderne and A47136S show the
// sides; the air photographs give the widths, and that the first is the higher.
function link() {
  for (const { half, top, front, back } of [
    { half: 6.45, top: 10.6, front: -12.2, back: -15.9 },
    { half: 4.35, top: 9.05, front: -15.8, back: -24.1 },
  ]) {
    const mid = (front + back) / 2,
      long = front - back
    box(0, 0, mid, 2 * half, top, long, face)
    // Grey felt, darker than the walls from the air.
    box(0, top, mid, 2 * half - 0.6, 0.05, long, 0x8d877b)
    for (const k of both)
      group(k * half, 0, mid, -90 * k, () => {
        slab(0, top - 0.03, -0.1, long, Math.round(long / 0.62))
        const n = Math.round((long - 1.5) / 0.58),
          step = (long - 1.5) / n
        for (const [y, lean] of [
          [top - 1.42, 1],
          [top - 2.35, 0],
        ]) {
          box(0, y, 0, long - 1.4, 0.68, 0.03, 0x5b5348)
          for (let i = 0; i < n; i++)
            for (const s of lean ? both : [k])
              box((i + 0.5 - n / 2) * step, y + 0.01, 0.03, 0.12, 0.74, 0.07, cap, 0, 0, s * 0.62)
        }
      })
  }
}

// The rear tower, measured on A47136S. Four flat pilasters run up each long
// side, through the slab and past the parapet. Stepped crowns carry the bronze
// groups by Marcel Wolfers, which stand in src/kit/sculptureSites.ts.
const drawnTower = { half: 7, front: -33.43, back: -39.95 }
function belfry() {
  const { half, front, back } = drawnTower
  const mid = (front + back) / 2,
    deep = front - back
  box(0, -0.3, mid, 2 * half, 23.2, deep, face)
  for (const a of [0, 180])
    group(0, 0, mid, a, () =>
      group(0, 0, deep / 2, 0, () => {
        const posts = [-6.16, -2.45, 2.45, 6.16]
        posts.forEach((x, i) => {
          box(x, 12.4, 0.02, 0.58, 12.5 - (i % 3 ? 0 : 0.2), 0.26, face)
          box(x + 0.02, 24.6, -0.06, 0.34, 0.32, 0.24, cap)
          if (i === 3) return
          const from = x + 0.29,
            wide = posts[i + 1] - x - 0.58,
            m = from + wide / 2
          box(m, 22.86, 0.12, wide, 0.26, 0.66, cap)
          const n = i === 1 ? 7 : 5
          for (let k = 0; k < n; k++) {
            const u = from + (wide * (k + 0.5)) / n
            box(u, 22.08, 0.05, 0.36, 0.7, 0.42, cap)
            // A shallower second row runs below.
            box(u, 21.42, 0.02, 0.36, 0.3, 0.2, face)
          }
          box(m, 23.12, -0.12, wide, 1.42, 0.3, face)
          box(m, 23.4, 0.02, wide - 1.1, 0.72, 0.2, face)
          // One slit to a bay, on a small bracket.
          backedPane(m, 16.65, 0.005, 0.34, 2.72, 0.03, 0x2b2824)
          for (const s of both) box(m + s * 0.2, 16.6, 0.02, 0.06, 2.82, 0.08, cap)
          box(m, 15.6, 0.1, 0.95, 0.14, 0.3, cap)
        })
        for (const s of both) {
          // Corner bay, with a slab that reaches out past both faces.
          box(s * 6.98, 22.9, 0.02, 1.06, 0.26, 1.3, cap)
          box(s * 6.72, 22.1, 0.05, 0.36, 0.72, 0.4, cap)
          // Steps climb from the corner to the group and down again.
          for (const [u, w, top, d] of [
            [6.75, 0.6, 23.7, 1.2],
            [6.3, 0.62, 24.5, 1.4],
            [5.85, 0.5, 25.1, 1.6],
            [5.42, 0.44, 25.9, 1.7],
            [5.05, 0.36, 26.5, 1.7],
            [3.55, 0.36, 26.5, 1.7],
            [3.2, 0.4, 25.8, 1.5],
            [2.86, 0.36, 25, 1.3],
          ])
            box(s * u, 22.9, -1.1 - d / 2, w, top - 22.9, d, u % 0.7 > 0.35 ? cap : face)
          box(s * 4.3, 22.9, -1.7, 1.3, 1.75, 1.6, face)
          box(s * 4.3, 22.9, -2.6, 1.3, 3.2, 0.6, face)
        }
      }),
    )
  for (const s of both)
    group(s * half, 0, mid, -90 * s, () => {
      box(0, 22.88, 0.1, deep + 0.8, 0.27, 1, cap)
      for (let k = 0; k < 10; k++)
        box((deep * (k + 0.5)) / 10 - deep / 2, 22.12, 0.04, 0.32, 0.7, 0.4, cap)
      box(0, 23.12, -0.1, deep, 0.95, 0.3, face)
      // Two shallow channels are the only marks on the end walls.
      for (const u of [-0.5, 0.5]) box(u, 12.4, 0.005, 0.12, 10.4, 0.03, bed)
      for (const [u, w, top] of [
        [0, 1.2, 25.4],
        [0.85, 0.5, 24.9],
        [-0.85, 0.5, 24.9],
        [1.35, 0.5, 24.4],
        [-1.35, 0.5, 24.4],
      ])
        box(u, 23, -0.55, w, top - 23, 0.9, face)
    })
  // Low gabled roof with a boarded end towards the avenue: straw in the sun of A46150S and
  // A46151S, dark on the damp autumn day of A47136S. This is between the two.
  box(0, 22.9, mid - 0.4, 5.8, 3.2, 5.3, 0x8a7b5f)
  for (const s of both) {
    const run = 3.13,
      rise = 0.95
    box(
      (s * run) / 2,
      26.55,
      mid - 0.4,
      Math.hypot(run, rise),
      0.1,
      5.8,
      0x918265,
      0,
      0,
      -s * Math.atan2(rise, run),
    )
  }
  relief('belgian-gable', gable, 0, 26.05, mid + 2.24, 1, 1, 1, 0x84765b)
  // Lapped boards over the end wall and up into the gable.
  for (let k = 0; k < 14; k++) {
    const y = 24.3 + k * 0.19
    const reach = Math.min(2.9, ((26.93 - y - 0.19) / 0.9) * 2.9)
    if (reach < 0.15) break
    box(0, y, mid + 2.27, 2 * reach, 0.2, 0.05, [0x84765b, 0x8f8063, 0x796c54][(k * 5) % 3], -0.09)
  }
}
const gable = () => {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-2.9, 0, 0, 2.9, 0, 0, 0, 0.9, 0], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2))
  g.computeVertexNormals()
  return g
}
// Low galleries between the hall and the rear block, and that block, which stands on
// the ground: plate 86 of La Construction moderne shows its side through a bare tree.
// The north side is read from the air photograph D-117_0035.
const single = (u: number) => {
  backedPane(u, 1.85, 0, 0.66, 2.4, 0.03, 0x2b2926)
  for (const k of both) box(u + k * 0.38, 1.8, 0.03, 0.1, 2.52, 0.14, cap)
  box(u, 4.25, 0.03, 0.66, 0.1, 0.14, cap)
}
function galleries() {
  const { half, front, back, height } = { half: 8.9, front: -10.75, back: -24, height: 5.45 }
  const mid = (front + back) / 2,
    long = front - back
  box(0, 0, mid, 2 * half, height, long, face)
  box(0, height, mid, 2 * half + 0.5, 0.22, long + 0.5, cap)
  box(0, height + 0.2, mid, 2 * half - 0.5, 0.3, long - 0.4, face)
  box(0, height + 0.5, mid, 2 * half - 0.9, 0.05, long - 0.8, 0x8d877b)
  group(half, 0, front, -90, () => {
    const start = 1.9
    for (let i = 0; i < 3; i++) {
      const u = start + 0.4 + i * 1.25
      single(u)
      if (i < 2) box(u + 0.625, 1.45, 0.06, 0.1, 3.3, 0.18, cap)
    }
    box(start + 1.65, 1.42, 0.06, 3.5, 0.16, 0.24, cap)
    // A sunk field with a ledge, meant for a climber or a poster.
    const p = start + 6.1
    box(p, 3.86, 0.05, 3, 0.09, 0.16, cap)
    box(p, 1.36, 0.05, 3, 0.14, 0.2, cap)
    for (const k of both) box(p + k * 1.46, 1.45, 0.04, 0.09, 2.45, 0.13, cap)
  })
  group(-half, 0, front, 90, () => {
    for (let i = 0; i < 4; i++) {
      const u = -(1.9 + i * 2.62)
      single(u)
      box(u, 1.7, 0.05, 0.95, 0.12, 0.2, cap)
    }
  })
  // The upper block, with its slab, blocks and stepped parapet.
  const h = 8,
    [z0, z1] = [-24, -33.4]
  const m = (z0 + z1) / 2,
    d = z0 - z1
  // This block is taller against its width than the parts before it.
  const top = 13.2
  box(0, 0, m, 2 * h, top, d, face)
  // Five tall lights on either side, close under the slab, over a long ledge.
  for (const k of both)
    group(k * h, 0, m, -90 * k, () => {
      for (let i = 0; i < 5; i++) {
        const u = -k * 0.6 + (i - 2) * 1.21
        backedPane(u, 5.27, 0, 0.78, 5.35, 0.03, 0x2b2926)
        for (const s of both) box(u + s * 0.45, 5.2, 0.03, 0.12, 5.5, 0.14, cap)
        box(u, 10.62, 0.03, 0.78, 0.1, 0.14, cap)
        box(u, 5.1, 0.05, 1.02, 0.14, 0.2, cap)
      }
      box(-k * 0.6, 4.25, 0.07, 7, 0.16, 0.24, cap)
    })
  for (const [w, a, out] of [
    [2 * h, 0, d / 2],
    [d, 90, h],
    [d, -90, h],
  ])
    group(0, 0, m, a, () =>
      group(0, 0, out, 0, () => {
        box(0, top - 0.03, 0.1, w + 0.9, 0.25, 0.9, cap)
        const n = Math.round(w / 0.8)
        for (let i = 0; i < n; i++)
          box(((i + 0.5) / n - 0.5) * w, top - 0.33, 0.06, 0.34, 0.24, 0.42, cap)
        box(0, top + 0.22, -0.2, w - 0.1, 0.86, 0.3, face)
        box(0, top + 0.45, -0.1, w * 0.5, 0.9, 0.3, face)
        for (const s of both) {
          box(s * (w / 2 - 0.5), top + 0.22, -0.28, 0.72, 1.32, 0.6, face)
          box(s * (w / 2 - 1.1), top + 0.22, -0.24, 0.5, 1.05, 0.45, cap)
        }
      }),
    )
  box(0, top, m, 2 * h - 0.4, 0.35, d - 0.4, 0x8d877b)
}

export function belgium() {
  const { tower } = belgianSteps
  group(-belgianSteps.front, 0, 0, 90, () => {
    hall()
    entrance()
    fitted(inMetres.galleries, galleries)
    group(0, 0, tower.front - drawnTower.front * inMetres.tower[2], 0, () =>
      fitted(inMetres.tower, belfry),
    )
    belgianGarden()
    belgianGround()
    visitStand()
  })
}

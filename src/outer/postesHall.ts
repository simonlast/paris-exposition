import { Form, type XYZ } from '../cours/form.ts'
import { deck, facing } from '../albert/tousShell.ts'
import { gap, skin } from '../albert/mairieSkin.ts'
import type { P } from './alsace.ts'
import {
  bays,
  benches,
  chest,
  counter,
  door,
  floor,
  hall,
  inside,
  north,
  offset,
  outside,
  posts,
  room,
} from './postesPlan.ts'
import { backing, iron, lights, openings, reveal, windowsOf } from './postes.ts'
import type { Pane } from './postesGlass.ts'

// The public hall, from notice 00159151, taken from the south wall. It shows the counter on the west
// side, the writing room to the north and the desks under the east windows. The woods and the colour
// of the walls are inferred. What is behind the counter was not photographed and stays shut.
const wood = 0x7a5236
const dark = 0x3d291d
const pale = 0xb8ad97
type Hole = readonly [number, number, number, number]

export function postesHall() {
  const f = new Form(890)
  f.use('stone', 0xb3a997)
  deck(f, inside, floor - 0.06, floor)
  deck(
    f,
    [
      [-7.05, wayWest.to],
      [-7.3, wayWest.to],
      [-7.3, wayWest.from],
      [-7.05, wayWest.from],
    ],
    floor - 0.06,
    floor - 0.001,
  )
  walls(f)
  ceiling(f)
  bar(f)
  screen(f)
  desks(f)
  deskEnd(f)
  papers(f)
  booths(f)
  writing(f)
  for (const [x, z, turn] of benches) f.at(x, floor, z, (turn * 180) / Math.PI, () => bench(f))
  return f
}
// Veneer up to 4.75 m: level bands below, slanting figure above, cut round every opening.
function veneer(f: Form, long: number, holes: readonly Hole[]) {
  const cut = (stops: number[], from: number, to: number) =>
    [...new Set([from, ...stops.filter((v) => v > from && v < to), to].map((v) => +v.toFixed(3)))].sort(
      (a, b) => a - b,
    )
  const free = (x: number, y: number) => !holes.some(([l, r, b, t]) => x > l && x < r && y > b && y < t)
  const edges = (k: 0 | 2) => holes.flatMap((h) => [h[k], h[k + 1]])
  const lay = (y0: number, y1: number, step: number, up: number, level: boolean) => {
    const rows = cut(
      Array.from({ length: 12 }, (_, i) => y0 + i * up),
      y0,
      y1,
    )
    const n = Math.max(1, Math.round(long / step))
    rows.slice(1).forEach((top, j) => {
      const foot = rows[j]
      const cols = cut(
        Array.from({ length: n }, (_, i) => (long * i) / n),
        0,
        long,
      )
      cols.slice(1).forEach((r, i) => {
        const l = cols[i]
        // Bands of darker figure alternate, as the plate shows beside the opening to the north.
        f.use('oak', wood, (level && j % 2 ? 0.86 : 1.02) + 0.1 * (f.random() - 0.5))
        const xs = cut(edges(0), l, r),
          ys = cut(edges(2), foot, top)
        const way: XYZ = level ? [1, 0, 0] : i % 2 ? [0.77, 0.64, 0] : [-0.77, 0.64, 0]
        f.board(way, () => {
          for (let a = 1; a < xs.length; a++)
            for (let b = 1; b < ys.length; b++) {
              const [x0, x1, v0, v1] = [xs[a - 1], xs[a], ys[b - 1], ys[b]]
              if (free((x0 + x1) / 2, (v0 + v1) / 2))
                f.quad([x0, v0, 0], [x1, v0, 0], [x1, v1, 0], [x0, v1, 0])
            }
        })
      })
    })
  }
  lay(floor, room.head, 0.92, 0.349, true)
  lay(room.head, room.band, 1.15, room.band - room.head, false)
  // Skirting, and a moulding on top.
  const run = (y: number, h: number, out: number, tone: number) => {
    f.use('oak', dark, tone)
    let from = 0
    const spans = holes.filter(([, , b, t]) => b < y + h && t > y).sort((a, b) => a[0] - b[0])
    f.board([1, 0, 0], () => {
      for (const [l, r] of [...spans.map((h) => [h[0], h[1]]), [long, long]]) {
        if (l - from > 0.02) f.box((from + l) / 2, y, out / 2, l - from, h, out, 0.006)
        from = r
      }
    })
  }
  run(floor, 0.2, 0.03, 1)
  run(room.band - 0.02, 0.05, 0.035, 1.1)
}
const frame = (f: Form, [l, r, y0, y1]: Hole, w = 0.09, out = 0.04) => {
  f.use('oak', dark)
  f.board([0, 1, 0], () => {
    for (const x of [l - w / 2, r + w / 2])
      f.box(x, y0, out / 2 - 0.01, w, y1 - y0 + w, out + 0.02, 0.008)
  })
  f.board([1, 0, 0], () => f.box((l + r) / 2, y1, out / 2 - 0.01, r - l, w, out + 0.02, 0.008))
}
export const wayNorth = { from: -3.8, to: -0.85, head: 3.5 }
const wayWest = { from: -3.1, to: 4.35, head: 3.1 }
const cabinDoors = [-4.05, -2.95, -1.92, -0.98, -0.02]
function walls(f: Form) {
  inside.forEach((b, i) => {
    const a = inside[(i + 1) % 8]
    const [A, B] = [outside[(i + 1) % 8], outside[i]]
    // From the room the left end is the far end of the outer side.
    facing(f, a, b, (long) => {
      const wide = Math.hypot(B[0] - A[0], B[1] - A[1])
      const panes = windowsOf(i, wide).map((pane): Pane =>
        pane.map(([x, y]): [number, number] => [long / 2 - (x - wide / 2), y]).reverse(),
      )
      const holes: Hole[] = []
      const m = long / 2
      if (i === 1 || i === 3) holes.push([m - 0.9, m + 0.9, 0, door.head + 0.06])
      if (i === 2) for (const z of bays.z) holes.push([eastX(z) - 0.8, eastX(z) + 0.8, 1.2, 3.06])
      if (i === 5) holes.push([m - 1.1, m + 1.1, 0, 3])
      if (i === 4) holes.push([wayNorth.from - a[0], wayNorth.to - a[0], 0, 3.9])
      if (i === 6) holes.push([a[1] - wayWest.to, a[1] - wayWest.from, 0, wayWest.head])
      if (i === 0) for (const x of cabinDoors) holes.push([a[0] - x - 0.36, a[0] - x + 0.36, 0, 2.45])
      veneer(f, long, holes)
      skin(
        { f, curve: () => 0, tone: (x, y) => 1 + 0.03 * Math.sin(x * 1.7 + i) * Math.sin(y * 1.3) },
        'plaster',
        pale,
        gap(0, long, room.band, room.ceiling + 0.02),
        panes.flatMap(openings),
      )
      backing(f, panes.flatMap(openings), room.band, room.ceiling)
      const deep = (i % 2 ? 0.5 : room.wall) - 0.17
      for (const pane of panes) {
        f.use('plaster', pale, 0.96)
        reveal(f, pane, deep)
      }
      if (i === 1 || i === 3) frame(f, [m - 0.9, m + 0.9, floor, door.head + 0.06])
      if (i === 5) staff(f, m)
      if (i === 4) toNorth(f, wayNorth.from - a[0], wayNorth.to - a[0])
      if (i === 0) for (const x of cabinDoors) cabin(f, a[0] - x)
      if (i === 2) for (const z of bays.z) niche(f, eastX(z))
    })
  })
}
// Along the east wall, seen from the room, north is on the left.
const eastX = (z: number) => z - inside[3][1]
// The way to the writing room, under a pale board. Its lettering cannot be read, so it is blank.
function toNorth(f: Form, l: number, r: number) {
  const back = -(room.wall + 0.02)
  f.use('oak', wood, 0.9)
  f.board([0, 1, 0], () => {
    f.quad([l, floor, 0], [l, floor, back], [l, 3.5, back], [l, 3.5, 0])
    f.quad([r, floor, back], [r, floor, 0], [r, 3.5, 0], [r, 3.5, back])
  })
  f.use('stone', 0xb3a997)
  f.quad([l, floor, 0], [r, floor, 0], [r, floor, back], [l, floor, back])
  f.use('plaster', 0xe2dac8)
  f.box((l + r) / 2, 3.5, back / 2, r - l, 0.4, -back - 0.02, 0.006)
  frame(f, [l, r, floor, 3.9], 0.07, 0.03)
}
// The dark opening in the north-west corner, shut by a pair of plain doors.
function staff(f: Form, x: number) {
  f.use('oak', wood, 0.72)
  for (const e of [-1, 1]) {
    f.board([0, 1, 0], () => {
      f.box(x + e * 0.55, floor, -0.13, 1.1, 2.72, 0.04, 0.004)
      for (const k of [0.06, 1.03]) f.box(x + e * k, floor, -0.1, 0.12, 2.72, 0.03, 0.005)
    })
    f.board([1, 0, 0], () => {
      for (const y of [floor, floor + 0.95, 2.88]) f.box(x + e * 0.55, y, -0.1, 0.86, 0.12, 0.03, 0.005)
    })
  }
  f.use('metal', 0x9a8656)
  for (const e of [-1, 1]) f.box(x + e * 0.06, 1.3, -0.075, 0.02, 0.15, 0.03, 0.005)
  f.use('oak', wood, 0.8)
  for (const e of [-1, 1]) {
    const s = x + e * 1.1
    if (e < 0) f.quad([s, floor, 0], [s, floor, -0.15], [s, 3, -0.15], [s, 3, 0])
    else f.quad([s, floor, -0.15], [s, floor, 0], [s, 3, 0], [s, 3, -0.15])
  }
  f.quad([x - 1.1, 3, -0.15], [x + 1.1, 3, -0.15], [x + 1.1, 3, 0], [x - 1.1, 3, 0])
  frame(f, [x - 1.1, x + 1.1, floor, 3], 0.08, 0.035)
}
// Five doors to the telephones. Only the plan shows them, so they are plain and shut.
function cabin(f: Form, x: number) {
  const hole: Hole = [x - 0.36, x + 0.36, floor, 2.45]
  f.use('oak', wood, 0.95)
  f.board([0, 1, 0], () => {
    f.box(x, floor, -0.05, 0.72, 2.14, 0.04, 0.004)
    for (const e of [-1, 1]) f.box(x + e * 0.31, floor, -0.022, 0.1, 2.14, 0.024, 0.005)
  })
  f.board([1, 0, 0], () => {
    for (const y of [floor, floor + 0.95, 2.35]) f.box(x, y, -0.022, 0.52, 0.1, 0.024, 0.005)
  })
  f.use('metal', 0x9a8656)
  f.box(x + 0.31, 1.32, 0.005, 0.02, 0.13, 0.03, 0.005)
  frame(f, hole, 0.06, 0.03)
}
function booths(f: Form) {
  // Numbers over the cabins are not known. A plain rail joins their heads.
  const [b, a] = [inside[0], inside[1]]
  facing(f, a, b, (long) => {
    f.use('oak', dark)
    f.board([1, 0, 0], () => f.box(long / 2, 2.62, 0.02, long - 0.1, 0.07, 0.05, 0.008))
  })
}
// A window stands deep in a wooden niche that widens into the room, under a sloping hood.
function niche(f: Form, x: number) {
  const [far, half, wide] = [hall.e - room.wall - 3.46, bays.half - 0.012, 0.8]
  const [lo, hi, y0, y1] = [bays.sill + 0.012, bays.head - 0.012, 1.2, 3.06]
  for (const e of [-1, 1]) {
    f.use('oak', wood, e < 0 ? 0.95 : 1.04)
    const line: XYZ[] = [
      [x + e * wide, y0, 0],
      [x + e * half, lo, far],
      [x + e * half, hi, far],
      [x + e * wide, y1, 0],
    ]
    f.board([0, 1, 0], () => {
      if (e < 0) f.quad(line[0], line[1], line[2], line[3])
      else f.quad(line[1], line[0], line[3], line[2])
    })
  }
  f.use('oak', wood, 0.85)
  f.board([1, 0, 0], () => {
    f.quad([x - wide, y0, 0], [x + wide, y0, 0], [x + half, lo, far], [x - half, lo, far])
    f.quad([x - half, hi, far], [x + half, hi, far], [x + wide, y1, 0], [x - wide, y1, 0])
  })
  // Hood: a slab that leans out from the wall, with its cheeks.
  const [w, out] = [wide + 0.1, 0.42]
  f.use('oak', wood, 1.12)
  f.board([1, 0, 0], () => {
    f.quad([x - w, 3.12, out], [x + w, 3.12, out], [x + w, 3.62, 0], [x - w, 3.62, 0])
    f.quad([x - w, 3.05, 0], [x + w, 3.05, 0], [x + w, 3.08, out], [x - w, 3.08, out])
    f.quad([x - w, 3.08, out], [x + w, 3.08, out], [x + w, 3.12, out], [x - w, 3.12, out])
  })
  f.tri([x + w, 3.05, 0], [x + w, 3.62, 0], [x + w, 3.1, out])
  f.tri([x - w, 3.05, 0], [x - w, 3.1, out], [x - w, 3.62, 0])
}
// The desk under the windows: a shelf with a ledge behind, panels between the places, and blotters.
function desks(f: Form) {
  const [north, south] = [-1.5, 4.5]
  facing(f, [2.83, north], [2.83, south], (long) => {
    f.use('oak', dark, 1.1)
    f.board([1, 0, 0], () => {
      f.box(long / 2, 1.06, 0.3, long, 0.04, 0.6, 0.008)
      f.box(long / 2, 1.1, 0.07, long, 0.07, 0.14, 0.008)
      f.box(long / 2, 0.92, 0.56, long, 0.14, 0.03, 0.006)
      f.box(long / 2, floor, 0.03, long, 0.76, 0.03, 0.004)
    })
    const places = 5
    for (let i = 0; i <= places; i++) {
      const x = 0.03 + ((long - 0.06) * i) / places
      f.use('oak', wood)
      f.board([0, 1, 0], () => f.box(x, floor, 0.28, 0.045, 0.76, 0.5, 0.006))
      if (i === places) continue
      const m = x + (long - 0.06) / places / 2
      f.use('drugget', 0xbdb39c)
      f.at(m + 0.05 * (f.random() - 0.5), 1.1, 0.36, 4 * (f.random() - 0.5), () => {
        f.box(0, 0, 0, 0.5, 0.008, 0.36, 0.002)
        f.use('drugget', 0x4a4438)
        for (const e of [-1, 1]) f.box(e * 0.235, 0.006, 0, 0.04, 0.006, 0.36, 0.002)
      })
      // Ink well and pen.
      f.use('glaze', 0xd8d2c2)
      f.lathe(m + 0.36, 0.1, [
        [1.17, 0],
        [1.17, 0.032],
        [1.205, 0.03],
        [1.21, 0.014],
        [1.2, 0],
      ])
    }
  })
}
// The desk ends in a stout post.
function deskEnd(f: Form) {
  f.use('oak', dark)
  f.board([0, 1, 0], () => {
    f.box(2.53, floor, -1.56, 0.56, 0.86, 0.14, 0.012)
    f.box(2.3, floor, -1.56, 0.15, 1.02, 0.18, 0.016)
  })
  f.box(2.3, 1.33, -1.56, 0.19, 0.05, 0.22, 0.014)
}
function papers(f: Form) {
  const { x, z } = chest
  f.at(x, floor, z, 12, () => {
    f.use('oak', dark, 1.05)
    f.board([1, 0, 0], () => {
      f.box(0, 0.07, 0, 0.68, 0.38, 0.44, 0.01)
      f.box(0, 0.45, 0, 0.74, 0.03, 0.5, 0.008)
    })
    for (const u of [-0.29, 0.29]) for (const v of [-0.17, 0.17]) f.box(u, 0, v, 0.05, 0.08, 0.05, 0.006)
    f.use('drugget', 0xcfc7b4)
    f.at(0.04, 0.481, 0.05, -9, () => f.box(0, 0, 0, 0.32, 0.006, 0.2, 0.002))
  })
}
const pairs = (line: readonly P[], fn: (a: P, b: P, i: number) => void) =>
  line.slice(1).forEach((b, i) => fn(line[i], b, i))
// Boards stand between dark posts, under a thin top.
function bar(f: Form) {
  const top = 1.12
  pairs(counter, (a, b, i) =>
    facing(f, a, b, (long) => {
      const stops = [0, ...(i === 1 ? posts.map((z) => a[1] - z) : [long / 2]), long]
      f.board([0, 1, 0], () => {
        stops.slice(1).forEach((r, k) => {
          const l = stops[k] + 0.04
          const n = Math.max(2, Math.round((r - l) / 0.115)),
            w = (r - 0.04 - l) / n
          for (let m = 0; m < n; m++) {
            f.use('oak', wood, 0.84 + 0.2 * f.random())
            f.box(l + w * (m + 0.5), floor + 0.13, -0.02, w - 0.003, top - floor - 0.24, 0.03, 0.005)
          }
        })
        f.use('oak', dark)
        for (const x of stops) f.box(x, floor, -0.015, 0.075, top - floor - 0.03, 0.09, 0.01)
      })
      f.board([1, 0, 0], () => {
        f.box(long / 2, floor, -0.01, long, 0.13, 0.07, 0.008)
        f.box(long / 2, top - 0.13, -0.012, long, 0.09, 0.06, 0.006)
        // Behind the boards, so that nothing shines through between them.
        f.box(long / 2, floor, -0.05, long, top - floor - 0.05, 0.02, 0)
      })
    }),
  )
  f.use('glaze', 0x35241a)
  const [front, back] = [offset(counter, 0.05), offset(counter, -0.6)]
  pairs(front, (a, b, i) => deck(f, [a, b, back[i + 1], back[i]], top - 0.035, top))
  // Two lamps with globes stand on it between slender posts.
  for (const z of [3.9, 1.36]) {
    const x = -4.12
    f.use('metal', 0x8b7c55)
    for (const e of [-1, 1]) f.box(x, top, z + e * 0.1, 0.028, 0.5, 0.028, 0.005)
    f.box(x, top + 0.49, z, 0.09, 0.045, 0.32, 0.008)
    f.box(x, top, z, 0.14, 0.02, 0.34, 0.006)
    f.use('glaze', 0xe8e2d2)
    globe(f, x, top + 0.63, z, 0.1)
  }
}
const globe = (f: Form, x: number, y: number, z: number, r: number) =>
  f.lathe(
    x,
    z,
    Array.from({ length: 13 }, (_, i) => {
      const t = -Math.PI / 2 + (Math.PI * i) / 12
      return [y + r * Math.sin(t), Math.max(0, r * Math.cos(t))]
    }),
    18,
  )
// Glazed doors close the offices behind the counter. Over each stands a pane with cut corners.
function screen(f: Form) {
  const x = -7.12
  facing(f, [x, wayWest.to], [x, wayWest.from], (long) => {
    f.use('glass', 0x6f6f64)
    f.quad(
      [0, floor, -0.12],
      [long, floor, -0.12],
      [long, wayWest.head, -0.12],
      [0, wayWest.head, -0.12],
    )
    const n = 8,
      w = long / n
    for (let k = 0; k < n; k++) {
      const [l, r, m] = [k * w, (k + 1) * w, (k + 0.5) * w]
      const rect = (a: number, b: number, c: number, d: number) => [
        [a, b],
        [c, b],
        [c, d],
        [a, d],
      ]
      const [a, b, c, d] = [m - 0.35, 2.22, m + 0.35, 2.72]
      const pane = [
        [a + 0.15, b],
        [c - 0.15, b],
        [c, b + 0.13],
        [c, d - 0.13],
        [c - 0.15, d],
        [a + 0.15, d],
        [a, d - 0.13],
        [a, b + 0.13],
      ]
      f.use('oak', wood, 0.72 + 0.08 * f.random())
      f.board([0, 1, 0], () => {
        f.slab(rect(l, floor, r, wayWest.head), -0.1, 0.05, [rect(m - 0.29, 1.25, m + 0.29, 2.02), pane])
        f.box(m, floor + 0.14, -0.045, 0.56, 0.68, 0.02, 0.008)
      })
      f.use('oak', dark)
      f.board([1, 0, 0], () => f.box(m, 2.07, -0.04, w, 0.09, 0.07, 0.008))
      f.board([0, 1, 0], () => f.box(m, 1.25, -0.085, 0.03, 0.77, 0.03, 0.004))
    }
    f.use('oak', dark)
    f.board([0, 1, 0], () => {
      for (const p of [-0.06, 2 * w, 4 * w, 6 * w, long + 0.06])
        f.box(p, floor, -0.04, 0.16, wayWest.head - floor, 0.2, 0.01)
    })
  })
  frameWest(f)
}
function frameWest(f: Form) {
  facing(f, [-7.08, wayWest.to], [-7.08, wayWest.from], (long) => {
    f.use('oak', dark)
    f.board([1, 0, 0], () => {
      f.box(long / 2, wayWest.head, 0.01, long + 0.2, 0.1, 0.06, 0.008)
      f.box(long / 2, wayWest.head - 0.04, -0.13, long + 0.1, 0.2, 0.24, 0)
    })
  })
}
// A flat rim, a moulding, and a shallow recess with eight sides.
function ceiling(f: Form) {
  const y = room.ceiling
  const [w, e, n, s, c] = [-5.5, 1.15, -5.7, 6.8, 1.75]
  const eight = (by: number, high: number): XYZ[] => {
    const k = c - by * (2 - Math.SQRT2)
    const [W, E, N, S] = [w + by, e - by, n + by, s - by]
    return [
      [W + k, high, S],
      [E - k, high, S],
      [E, high, S - k],
      [E, high, N + k],
      [E - k, high, N],
      [W + k, high, N],
      [W, high, N + k],
      [W, high, S - k],
    ]
  }
  const wall: XYZ[] = inside.map(([x, z]) => [x, y, z])
  const band = (A: XYZ[], B: XYZ[], tone: number) => {
    f.use('plaster', pale, tone)
    A.forEach((a, i) => {
      const j = (i + 1) % 8
      f.quad(a, B[i], B[j], A[j])
    })
  }
  const steps: [XYZ[], number][] = [
    [eight(0, y), 1],
    [eight(0, y - 0.05), 0.95],
    [eight(0.09, y - 0.05), 1.05],
    [eight(0.13, y + 0.02), 1],
    [eight(0.13, y + 0.16), 0.92],
    [eight(0.2, y + 0.2), 1],
  ]
  let last = wall
  for (const [ring, tone] of steps) {
    band(last, ring, tone)
    last = ring
  }
  f.use('plaster', pale, 0.9)
  f.at(
    0,
    y + 0.2,
    0,
    0,
    () =>
      f.slab(
        last.map(([x, , z]) => [x, z]),
        0,
        0,
      ),
    Math.PI / 2,
  )
}
// The room to write in: plain walls, two broad windows, a long table with chairs.
function writing(f: Form) {
  const y1 = 4.1
  const t = 0.2
  const line: P[] = [
    [0.25, hall.n - 0.02],
    [0.3, -8.83],
    [1.0, -9.48],
    [1.0, -11.61],
    [0.22, -12.26],
    [0.22, -13.4 + t],
    [-7.2, -13.4 + t],
    [-7.2, hall.n - 0.02],
  ]
  f.use('stone', 0xb3a997)
  deck(f, line, floor - 0.06, floor)
  f.use('plaster', pale, 0.95)
  f.at(
    0,
    y1,
    0,
    0,
    () =>
      f.slab(
        line.map(([x, z]) => [x, z]),
        0,
        0,
      ),
    Math.PI / 2,
  )
  const loop = [...line, line[0]]
  pairs(loop, (b, a, i) =>
    facing(f, a, b, (long) => {
      const outer = north[i]
      // Openings in the outer wall, measured from its other end.
      const shift = Math.hypot(b[0] - outer[0], b[1] - outer[1])
      const holes: Hole[] =
        i === 7
          ? [[wayNorth.from + 7.2, wayNorth.to + 7.2, floor - 0.1, 3.9]]
          : i === 2 || i === 5
            ? (lights['n' + i] ?? []).map(([l, r, u, v]): Hole => {
                const off = i === 5 ? t : Math.min(shift, 0.1)
                return [long - (r - off), long - (l - off), u, v]
              })
            : []
      skin(
        { f, curve: () => 0, tone: () => 1 },
        'plaster',
        pale,
        gap(0, long, 1.45, y1),
        holes.map(([l, r, u, v]) => gap(l, r, u, v)),
      )
      f.use('oak', wood, 0.9)
      const free = holes.filter(([, , u]) => u < 1)
      const spans = free.length
        ? [
            [0, free[0][0]],
            [free[0][1], long],
          ]
        : [[0, long]]
      for (const [l, r] of spans) {
        const n = Math.max(1, Math.round((r - l) / 0.9))
        for (let k = 0; k < n; k++) {
          const [p, q] = [l + ((r - l) * k) / n, l + ((r - l) * (k + 1)) / n]
          f.use('oak', wood, 0.92 + 0.1 * f.random())
          f.board([0, 1, 0], () => f.quad([p, floor, 0], [q, floor, 0], [q, 1.45, 0], [p, 1.45, 0]))
        }
        f.use('oak', dark)
        f.board([1, 0, 0], () => f.box((l + r) / 2, 1.42, 0.015, r - l, 0.06, 0.05, 0.006))
      }
      for (const [l, r, u, v] of holes) {
        if (u < 1) continue
        f.use('plaster', pale, 0.95)
        reveal(
          f,
          [
            [l, u],
            [r, u],
            [r, v],
            [l, v],
          ],
          0.05,
        )
      }
    }),
  )
  // Table along the windows, and its chairs. The plate shows their dark backs in a row.
  f.use('oak', dark, 1.1)
  f.board([1, 0, 0], () => {
    f.box(-2.9, floor + 0.7, -12.62, 6.2, 0.045, 0.72, 0.008)
    f.box(-2.9, floor + 0.6, -12.3, 6, 0.1, 0.03, 0.005)
  })
  f.board([0, 1, 0], () => {
    for (let k = 0; k < 5; k++)
      for (const z of [-12.92, -12.33]) f.box(-5.85 + 1.475 * k, floor, z, 0.06, 0.7, 0.06, 0.008)
  })
  for (let k = 0; k < 10; k++)
    f.at(
      -5.6 + 0.58 * k + 0.05 * (f.random() - 0.5),
      floor,
      -12.12 + 0.05 * f.random(),
      8 * (f.random() - 0.5),
      () => chair(f),
    )
}
function chair(f: Form) {
  f.use('oak', dark)
  f.board([0, 1, 0], () => {
    for (const x of [-0.19, 0.19]) {
      f.box(x, 0, -0.19, 0.035, 0.43, 0.035, 0.006)
      f.bar([x, 0, 0.21], [x, 0.45, 0.19], 0.035)
      f.bar([x, 0.45, 0.19], [x, 0.88, 0.25], 0.033)
    }
  })
  f.board([1, 0, 0], () => {
    f.box(0, 0.43, 0, 0.43, 0.035, 0.42, 0.01)
    for (const y of [0.18, 0.24]) f.box(0, y, 0.2, 0.36, 0.022, 0.022, 0.005)
    f.at(0, 0, 0.235, 0, () => {
      f.box(0, 0.52, -0.012, 0.4, 0.34, 0.024, 0.01)
    })
  })
}
// A bench of thin slats on curved iron feet, like those of the gardens.
function bench(f: Form) {
  const w = 1.2
  const seat: [number, number][] = [
    [-0.27, 0.4],
    [-0.2, 0.43],
    [-0.12, 0.425],
    [-0.04, 0.415],
    [0.04, 0.405],
    [0.12, 0.41],
  ]
  const back: [number, number][] = [
    [0.17, 0.47],
    [0.19, 0.54],
    [0.212, 0.61],
    [0.234, 0.68],
    [0.256, 0.75],
    [0.28, 0.82],
  ]
  f.use('oak', 0x5a4632)
  f.board([1, 0, 0], () => {
    for (const [z, y] of seat) f.box(0, y, z, w, 0.02, 0.05, 0.006)
    for (const [z, y] of back) f.at(0, y, z, 0, () => f.box(0, -0.022, 0, w, 0.045, 0.018, 0.006), -0.28)
  })
  f.use('metal', iron)
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) {
    const run = (line: number[][]) =>
      f.tube(
        line.map(([z, y]): XYZ => [x, y, z]),
        0.014,
        8,
      )
    run([
      [-0.36, 0.012],
      [-0.31, 0.03],
      [-0.26, 0.14],
      [-0.27, 0.28],
      [-0.28, 0.39],
      [-0.12, 0.41],
      [0.1, 0.395],
      [0.17, 0.44],
      [0.29, 0.86],
    ])
    run([
      [0.1, 0.395],
      [0.13, 0.26],
      [0.2, 0.12],
      [0.3, 0.02],
      [0.36, 0.012],
    ])
  }
  f.bar([-w / 2 + 0.1, 0.16, 0.18], [w / 2 - 0.1, 0.16, 0.18], 0.016)
}

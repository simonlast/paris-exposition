// The court of the Société des artistes décorateurs, between the two southern
// halls of the French gallery, with the door of class 7. A47983 shows its front
// from the side, A47965S from the opposite wall. The air photograph of 24 May
// 1925 gives the lawns, the marble slabs and the places of the statues.
// Everything is in true metres: x runs east from the middle of the hall, z south
// from the face of the front.
import * as T from 'three'
import { heartBed } from '../../plants/flowerBeds.ts'
import { lawn } from '../../plants/gardens.ts'
import { streetLamp } from '../honour/street.ts'
import { both, group, relief } from '../../kit/kit.ts'
import { painting, paper } from '../../kit/paintings.ts'
import { dice, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { dutchGrille, plainLights } from './dutchFront.ts'
import { classe } from '../../kit/signs/classe.ts'
import { solid } from '../../kit/signs/solid.ts'
import { cloud, mix, shade } from './plumet.ts'
import { slatHut } from './slatHut.ts'
import { decorators } from './towerSites.ts'

const { north, south, slabs, plinths, figures, fences } = decorators
const plaster = 0xf3efea,
  gilt = 0xd2bb86

// Measured in both plates at once, to about 5 cm.
const door = -0.17,
  gap = 1.47,
  head = 4.53,
  jamb = 2.09,
  panelAt = 4.96,
  carving = 0.75,
  step = 1.02,
  field = 1.28,
  top = 4.12,
  edge = 8.83

// The same front closes both courts of the French gallery (A47983, A46158S). It differs
// in the dado, in the foot of its two pictures and in where the wall ends on each side.
type Front = {
  // Top of the dado, and foot of the pictures.
  base: number
  shelf: number
  // Ends of the wall, west and east of the middle.
  ends: readonly [number, number]
  // A pier under each picture, or a recess down to the seat.
  pier: boolean
  dado: (x: number, y: number, z: number) => number
}
const ours: Front = {
  base: 1.1,
  shelf: 1.44,
  ends: [-edge, edge],
  pier: true,
  dado: (x, y, z) => footing(x, y, z),
}

// Rain runs down the plaster in fine streaks from the coping (A47983).
const streaked = (x: number, y: number) =>
  mix(
    plaster,
    0xb3a896,
    0.55 * cloud(x * 9, y * 0.5) * cloud(x * 2.3 + 4, y * 0.9) + 0.1 * cloud(x * 31, y * 5),
  )
const footing = (x: number, y: number, z: number) =>
  mix(0xece8e3, 0xd2cec7, 0.7 * cloud(x * 3 + z, y * 2.4) + 0.3 * cloud(x * 17, y * 15))

// A slab with a long underside that slopes up to a thin edge.
function hood(x: number, half: number, y: number, reach: number) {
  const across = (u: number) => x + half * (2 * u - 1)
  const parts = [
    sheet(
      24,
      6,
      (u, v): V3 => [across(u), y + 0.1 * v, 0.02 + (reach - 0.02) * v],
      (X, _y, z) => shade(streaked(X, z * 6), 0.97),
    ),
    slab(x, y + 0.1, reach - 0.02, 2 * half, 0.17, 0.04, streaked),
    sheet(
      24,
      4,
      (u, v): V3 => [across(u), y + 0.27 + 0.05 * v, reach * (1 - v)],
      (X, _y, z) => mix(plaster, 0xa79c8a, 0.7 * cloud(X * 4, z * 7)),
    ),
  ]
  // Both ends, wound to face outward.
  for (const i of both)
    parts.push(
      sheet(
        1,
        1,
        (u, v): V3 => {
          const t = i > 0 ? 1 - u : u
          return [x + i * half, y + 0.1 * t + v * (0.32 - 0.15 * t), reach * t]
        },
        plaster,
      ),
    )
  return parts
}

function front({ base, shelf, ends, pier, dado }: Front = ours) {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The wall stands in columns, so that the doorway and both recesses are open.
  const roof = (x: number) => (Math.abs(x) > 7.4 ? 9.4 : 11.75 - (Math.abs(x) / 7.4) * 2.25)
  const [west, east] = ends
  const cuts = [
    west,
    -7.4,
    door - panelAt - field,
    door - panelAt + field,
    door - gap,
    0,
    door + gap,
    door + panelAt - field,
    door + panelAt + field,
    7.4,
    east,
  ]
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]],
      mid = (a + b) / 2
    const from =
      Math.abs(mid - door) < gap ? head : Math.abs(Math.abs(mid - door) - panelAt) < field / 2 ? top : 0
    const n = Math.max(2, Math.round((b - a) * 9))
    add(
      sheet(
        n,
        50,
        (u, v): V3 => {
          const x = a + (b - a) * u
          return [x, from + (roof(x + (u ? -0.001 : 0.001)) - from) * v, 0]
        },
        streaked,
      ),
      // The coping, bright from the air.
      sheet(
        2,
        1,
        (u, v): V3 => {
          const x = a + (b - a) * u
          return [x, roof(x + (u ? -0.001 : 0.001)), 0.06 - 0.42 * v]
        },
        0xf7f5f0,
      ),
    )
  }
  for (const x of [west + 0.01, east - 0.01]) add(slab(x, 0, -0.18, 0.02, 9.4, 0.36, plaster))
  // On the porch side the wall steps out on a corbel, to close the end of the hall's eave.
  if (pier)
    for (let k = 0; k < 3; k++)
      add(
        slab(
          west - 0.07 * (k + 1),
          7.76 + 0.09 * k,
          -0.18,
          0.14,
          1.64 - 0.09 * k,
          0.36 - 0.004 * k,
          streaked,
        ),
      )
  // Back of the wall, open behind the door.
  for (const i of both) {
    const a = i < 0 ? west : east,
      b = door + i * gap
    add(slab((a + b) / 2, 0, -0.35, Math.abs(a - b), 9.4, 0.02, 0x9d9384))
  }
  add(slab(door, head, -0.35, 2 * gap, 9.4 - head, 0.02, 0x9d9384))
  // A short length of the same hood turns the eastern corner.
  add(...hood(8.25, 0.68, 7.86, 0.72))
  for (const i of both) {
    const X = door + i * panelAt
    // Rough footing, a little proud of the wall, up to the frames.
    const band = (a: number, b: number) =>
      add(slab((a + b) / 2, 0, 0.045, Math.abs(b - a), base, 0.09, dado))
    const reach = pier ? step : carving
    band(door + i * jamb, X - i * reach)
    band(X + i * reach, i < 0 ? west : east)
    // The frame falls back to the carving in two steps.
    for (const e of both) {
      add(slab(X + e * ((field + step) / 2), base, -0.13, field - step, top - base, 0.14, streaked))
      add(slab(X + e * ((step + carving) / 2), 0, -0.2, step - carving, top, 0.14, streaked))
    }
    add(slab(X, top - 0.02, -0.12, 2 * field, 0.03, 0.26, shade(plaster, 0.93)))
    // The carved slab rests on a pier that stands out as far as the footing.
    if (pier) {
      add(slab(X, 0, -0.03, 2 * carving + 0.06, shelf - 0.05, 0.26, footing))
      add(slab(X, shelf - 0.05, -0.02, 2 * carving + 0.12, 0.05, 0.32, plaster))
    } else add(slab(X, 0, -0.08, 2 * carving, shelf, 0.106, dado))
    add(slab(X, shelf, -0.08, 2 * carving, top - shelf, 0.1, 0xd5d0ca))
    // Flat pilaster and small plate beside the door.
    const w = jamb - gap
    add(slab(door + i * (gap + w / 2), 0, 0.035, w, 5.43, 0.07, streaked))
    add(slab(door + i * (gap + w / 2), 0, 0.06, w + 0.02, base, 0.12, dado))
    add(slab(door + i * 1.8, 1.72, 0.085, 0.4, 0.22, 0.03, 0xe1ddd7))
    add(slab(door + i * gap, 0.2, -0.17, 0.03, head - 0.2, 0.34, shade(plaster, 0.92)))
  }
  add(slab(door, head, 0.035, 2 * gap, 5.43 - head, 0.07, streaked))
  add(slab(door, head - 0.01, -0.17, 2 * gap, 0.03, 0.34, shade(plaster, 0.92)))
  // One deep slab for a hood. Its long underside slopes up to a thin edge, over a
  // low band (A47983).
  add(slab(door, 5.27, 0.095, 4.62, 0.13, 0.19, streaked))
  add(...hood(door, 2.38, 5.4, 0.8))
  // One low step as broad as the door case, its edge worn round (A47983, A47965S).
  add(
    sheet(
      24,
      14,
      (u, v): V3 => {
        const t = Math.min(1, v * 2),
          back = Math.max(0, v * 2 - 1),
          worn = 0.012 * cloud(u * 9, 3) * (1 - back)
        return [
          door + 2.1 * (2 * u - 1),
          0.05 + (0.15 - worn) * Math.sin((t * Math.PI) / 2) ** 0.7,
          1.05 - 0.05 * (1 - Math.cos((t * Math.PI) / 2)) - 1.05 * back,
        ]
      },
      (x, _y, z) => mix(0xe0dbd4, 0xbdb2a0, 0.8 * cloud(x * 3, z * 4)),
    ),
    slab(door, 0, 0, 2 * gap, 0.196, 0.5, 0xd3cfc7),
  )
  for (const i of both) add(slab(door + i * 2.09, 0, 0.51, 0.02, 0.19, 1.0, 0xc9beac))
  return fuse(...parts)
}
// The door, straight off A47983: three bays under the grille. The middle leaf is shut
// and stands in the sun, with a notice behind its glass. The two others are swung
// back into the dark of the room.
const oak = 0xd0bd9e,
  worn = 0xac987c,
  sill = 0.2,
  rail = 2.66,
  posts = [-1.47, -0.6, 0.5, 1.47]
const grain = (tone: number) => (x: number, y: number, z: number) =>
  mix(
    shade(tone, 0.9 + 0.2 * cloud((x + z) * 38, y * 1.4)),
    0x9a876b,
    0.55 * cloud((x - z) * 11 + 3, y * 2.6) * cloud(x * 60, y * 3),
  )
// One leaf, w wide from x = 0: a row of four small panes over a large one with
// panes down both sides, a dark metal hand plate behind a brass pull, and a plain panel.
function leaf(w: number, tone: number, notice = false) {
  const parts: T.BufferGeometry[] = [],
    wood = grain(tone),
    h = rail - sill - 0.03
  const add = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z: number,
    d: number,
    c: Parameters<typeof slab>[6],
  ) => parts.push(slab((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, d, c))
  const stile = 0.085
  add(0, stile, sill, sill + h, 0, 0.055, wood)
  add(w - stile, w, sill, sill + h, 0, 0.055, wood)
  add(stile, w - stile, sill, 0.33, 0, 0.055, wood)
  add(stile, w - stile, sill + h - 0.1, sill + h, 0, 0.055, wood)
  // The panel shows its upright grain, so it is laid in narrow strips of their own tone.
  const strips = 26,
    vein = dice(Math.round(tone % 9973))
  for (let k = 0; k < strips; k++) {
    const x = stile + ((w - 2 * stile) * k) / strips
    const own = mix(shade(tone, 0.86 + 0.2 * vein()), 0x8f7a5c, 0.45 * vein() * vein())
    for (let q = 0; q < 4; q++)
      add(
        x,
        x + (w - 2 * stile) / strips,
        0.33 + q * 0.1625,
        0.4925 + q * 0.1625,
        -0.006,
        0.03,
        (X, y) => shade(own, 0.92 + 0.12 * cloud(X * 6, y * 5)),
      )
  }
  add(stile, w - stile, 0.98, 1.04, 0.004, 0.06, wood)
  add(stile, w - stile, 1.6, 1.68, 0.002, 0.058, wood)
  // The hand plate is ribbed upright.
  const plate = (x: number) => (Math.floor(x * 70) % 2 ? 0x4b433a : 0x5d5347)
  const n = 24
  for (let k = 0; k < n; k++) {
    const x = stile + ((w - 2 * stile) * (k + 0.5)) / n
    parts.push(slab(x, 1.04, k % 2 ? -0.004 : 0.002, (w - 2 * stile) / n, 0.56, 0.02, plate(k / 70)))
  }
  const [y0, y1, a, b] = [1.68, sill + h - 0.1, stile, w - stile]
  const side = 0.15,
    low = y1 - 0.2
  add(a, b, low - 0.022, low, 0, 0.04, wood)
  for (const x of [a + side, b - side]) add(x - 0.011, x + 0.011, y0, low - 0.02, 0, 0.04, wood)
  for (let k = 1; k < 4; k++) {
    const x = a + ((b - a) * k) / 4
    add(x - 0.011, x + 0.011, low, y1, 0, 0.04, wood)
    const y = y0 + ((low - 0.02 - y0) * k) / 4
    for (const i of both) {
      const c = i < 0 ? a + side / 2 : b - side / 2
      add(c - side / 2, c + side / 2, y - 0.011, y + 0.011, 0, 0.04, wood)
    }
  }
  add(a, b, y0, y1, -0.006, 0.006, (x, y) =>
    notice ? mix(0x5a5f60, 0x84898a, cloud(x * 4, y * 3)) : 0x474b4a,
  )
  // The outer leaves have small panes all over.
  if (!notice) {
    add(w / 2 - 0.011, w / 2 + 0.011, y0, low, 0, 0.04, wood)
    for (let k = 1; k < 4; k++) {
      const y = y0 + ((low - 0.02 - y0) * k) / 4
      add(a, b, y - 0.011, y + 0.011, 0, 0.04, wood)
    }
  }
  if (notice)
    parts.push(
      painted(
        new T.BoxGeometry(0.21, 0.42, 0.003).rotateZ(-0.06).translate(w * 0.5, 1.93, 0.014),
        0xeae7e0,
      ),
    )
  // Brass pull on two brackets and iron hinges.
  for (const y of [1.15, 1.5]) add(0.1, 0.15, y, y + 0.03, 0.05, 0.06, 0xa79a7c)
  parts.push(
    painted(new T.CylinderGeometry(0.012, 0.012, 0.52, 8).translate(0.125, 1.33, 0.085), 0x9a8a63),
  )
  for (const y of [0.36, 1.32, 2.3]) add(w - 0.012, w + 0.03, y, y + 0.17, 0.02, 0.05, 0x4a4238)
  return parts
}
function classDoor(paint = oak, dark = worn) {
  const parts: T.BufferGeometry[] = [],
    z = -0.07,
    wood = grain(paint)
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(slab(door, rail - 0.03, z, 2 * gap, 0.12, 0.12, wood))
  for (const [k, x] of posts.entries())
    add(
      slab(door + x + (k ? (k > 2 ? -0.035 : 0) : 0.035), sill, z - 0.02, 0.07, rail - sill, 0.11, wood),
    )
  add(
    ...leaf(posts[2] - posts[1] - 0.07, paint, true).map((g) =>
      g.translate(door + posts[1] + 0.035, 0, z + 0.02),
    ),
  )
  // The outer leaves, hinged on the jambs and pushed back into the room.
  add(
    ...leaf(0.86, dark)
      .map((g) =>
        g
          .scale(-1, 1, 1)
          .rotateY(-1.42)
          .translate(door + posts[0] + 0.09, 0, z - 0.06),
      )
      .map(turnedOver),
  )
  add(
    ...leaf(0.86, dark).map((g) =>
      g
        .translate(-0.86, 0, 0)
        .rotateY(-1.36)
        .translate(door + posts[3] - 0.09, 0, z - 0.06),
    ),
  )
  // The unlit lobby behind.
  const deep = -4.2,
    wide = 3.8,
    high = head + 0.5,
    span = -0.37 - deep,
    mid = (deep - 0.37) / 2
  add(
    slab(door, sill, deep, wide, high - sill, 0.05, 0x564d42),
    slab(door, sill - 0.03, mid, wide, 0.03, span, 0x5b5146),
    slab(door, high, mid, wide, 0.04, span, 0x4a443c),
  )
  for (const i of both) add(slab(door + (i * wide) / 2, sill, mid, 0.05, high - sill, span, 0x51493f))
  return fuse(...parts)
}
// Mirroring a form turns its faces inside out; put them back.
function turnedOver(g: T.BufferGeometry) {
  const index = g.index
  if (index)
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i)
      index.setX(i, index.getX(i + 2))
      index.setX(i + 2, a)
    }
  return g
}

// The plaster of the front, lifted off A47983 and repeated by turning it over.
function trowelled({ base, shelf, ends, pier }: Front = ours) {
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const sheetOf = (x0: number, x1: number, y0: number, a: number, b: number, z: number, float = 1) => {
    const n = points.length / 3
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x1, b],
      [x0, a],
    ]) {
      points.push(x, y, z)
      uv.push((x * float) / 6.4, (y * float) / 5.2)
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const roof = (x: number) => (Math.abs(x) >= 7.4 ? 9.4 : 11.75 - (Math.abs(x) / 7.4) * 2.25)
  const [z, y] = [0.006, base]
  for (const i of both) {
    const X = door + i * panelAt
    const strips: [number, number, number][] = [
      [door + i * jamb, X - i * field, y],
      [X - i * field, X + i * field, top],
      [X + i * field, i * 7.4, y],
    ]
    for (const [p, q, from] of strips) {
      const [a, b] = [Math.min(p, q), Math.max(p, q)]
      sheetOf(a, b, from, roof(a), roof(b), z)
    }
    sheetOf(
      Math.min(i * 7.4, i < 0 ? ends[0] : 7.4),
      Math.max(i * 7.4, i < 0 ? -7.4 : ends[1]),
      y,
      9.4,
      9.4,
      z,
    )
    const w = door + i * gap,
      o = door + i * jamb
    sheetOf(Math.min(w, o), Math.max(w, o), y, 5.43, 5.43, 0.076)
    // The footing is as pale but floated smooth, without a mark of the comb (A47983).
    if (!pier) continue
    const foot = (p: number, q: number, z: number, high = base) =>
      sheetOf(Math.min(p, q), Math.max(p, q), 0, high, high, z, 0.08)
    foot(o, X - i * step, 0.095)
    foot(X + i * step, ends[i < 0 ? 0 : 1], 0.095)
    foot(w, o + i * 0.01, 0.125)
    foot(X - carving - 0.03, X + carving + 0.03, 0.105, shelf - 0.05)
  }
  sheetOf(door - gap, door + gap, head, 5.43, 5.43, 0.076)
  for (const [a, b] of [
    [door - jamb, 0],
    [0, door + jamb],
  ])
    sheetOf(a, b, 5.43, roof(a), roof(b), z)
  paper('court-plaster', points, uv, index, { tone: 0xdad5cd, mirror: true })
}

// Two rows of thin pale gilt letters, flat on the plaster.
const title = (tone = 0xeadfbd) => {
  const g = solid(classe(), 0.069, 0.082)
  return painted(g.translate(door - gap, head, 0), tone)
}

function paving() {
  const roll = dice(4798),
    parts: T.BufferGeometry[] = []
  for (let z = 0.3; z < south - 0.3; z += 0.62)
    for (let x = -edge; x < edge;) {
      const w = Math.min(0.62 + 0.55 * roll(), edge - x + 0.01)
      // Dust hides the slabs so well that the plate hardly shows where one ends (A47983).
      const tone = shade(mix(0xd3cdc4, 0xc6bfb3, roll()), 0.98 + 0.03 * roll())
      parts.push(
        slab(x + w / 2, 0, z + 0.3, w - 0.004, 0.05 + 0.001 * roll(), 0.616, (X, _y, Z) =>
          shade(
            tone,
            0.8 +
              0.12 * cloud(X * 0.7, Z * 0.9) +
              0.12 * cloud(X * 3.1, Z * 2.7) +
              0.08 * cloud(X * 13, Z * 11),
          ),
        ),
      )
      x += w
    }
  parts.push(slab(0, 0, south / 2, 2 * edge, 0.0485, south, 0xc6beb1))
  return fuse(...parts)
}

// One metre of low fence: iron posts, wire woven in diamonds and small hoops on top.
function wire() {
  const parts: T.BufferGeometry[] = [],
    iron = 0x969084,
    high = 0.34
  const thread = (a: V3, b: V3, w: number) => {
    const [x, y] = [b[0] - a[0], b[1] - a[1]]
    const g = new T.BoxGeometry(w, Math.hypot(x, y), w).rotateZ(-Math.atan2(x, y))
    return painted(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), iron)
  }
  parts.push(slab(-0.5, 0, 0, 0.02, high + 0.07, 0.02, 0x77726a))
  for (const y of [0.05, high]) parts.push(slab(0, y, 0, 1, 0.006, 0.006, iron))
  for (let k = -5; k < 16; k++)
    for (const i of both) {
      // Cut every slanting wire at the ends of the bay.
      const from = -0.5 + k / 16,
        run = high - 0.05
      const a = Math.max(-0.5, from),
        b = Math.min(0.5, from + run)
      if (b - a < 0.02) continue
      parts.push(
        thread([i * a, 0.05 + a - from, 0.002 * i], [i * b, 0.05 + b - from, 0.002 * i], 0.0035),
      )
    }
  for (let k = 0; k < 10; k++)
    parts.push(
      painted(new T.TorusGeometry(0.05, 0.0025, 3, 7, Math.PI).translate((k - 4.5) / 10, high, 0), iron),
    )
  return fuse(...parts)
}
function run(points: readonly (readonly [number, number])[]) {
  for (let k = 1; k < points.length; k++) {
    const [[a, b], [c, d]] = [points[k - 1], points[k]]
    const long = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(long))
    group(0, 0.05, 0, 0, () => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        group(a + (c - a) * t, 0, b + (d - b) * t, (Math.atan2(d - b, c - a) * 180) / Math.PI, () =>
          relief('decorators-wire', wire, 0, 0, 0, long / n, 1, 1, 0xffffff),
        )
      }
    })
  }
}

// Plinth of one pale block. The figures belong to the statues' own work.
const plinth = () =>
  fuse(
    slab(0, 0, 0, 1, 1, 1, (x, y, z) =>
      mix(0xedeae5, 0xcdc4b4, 0.4 * cloud(x * 4 + z * 3, y * 5) + (y < 0.1 ? 0.2 : 0)),
    ),
  )
const marble = () =>
  fuse(
    ...[0, 1, 2, 3].map((k) =>
      slab(0, 0, (k - 1.5) / 4, 1, 1, 0.246, (x, _y, z) =>
        mix(0xfbf8f1, 0xd0cdc9, 0.6 * cloud(x * 5 + k * 3, z * 9)),
      ),
    ),
  )
// Dark boxes on the lawns, tipped towards the statues. Probably floodlights.
const lamp = () =>
  fuse(
    painted(new T.BoxGeometry(0.3, 0.24, 0.26).rotateX(-0.5).translate(0, 0.17, 0), 0x97999a),
    painted(new T.BoxGeometry(0.24, 0.18, 0.012).rotateX(-0.5).translate(0, 0.234, 0.114), 0xaaaca9),
  )
const column = () =>
  fuse(
    turned(
      [
        [0.26, 0],
        [0.25, 0.3],
        [0.235, 2.4],
        [0.2, 4.55],
        [0.27, 4.66],
        [0.42, 4.84],
      ],
      20,
      0xd5d2cc,
    ),
    slab(0, 4.84, 0, 0.95, 0.26, 0.95, 0xe0dcd7),
  )

// A long bed with blunt ends whose edge swells between the clumps.
const scallop = (x: number, z: number, a: number, b: number) =>
  Array.from({ length: 40 }, (_, k): [number, number] => {
    const t = (k * Math.PI) / 20,
      full = 0.93 + 0.07 * Math.cos(10 * t)
    const round = (c: number) => Math.sign(c) * Math.abs(c) ** 0.7
    return [x + a * full * round(Math.cos(t)), z + b * full * round(Math.sin(t))]
  })
function garden() {
  const white = 0xffffff
  relief('decorators-paving', paving, 0, 0, 0, 1, 1, 1, white)
  for (const [x, z, w, d] of slabs) relief('decorators-marble', marble, x, 0.05, z, w, 0.095, d, white)
  for (const [x, z, w, h, d, y] of plinths) relief('decorators-plinth', plinth, x, y, z, w, h, d, white)
  for (const { x, z, foot, height, facing, blocks } of figures) {
    const c = Math.cos((facing * Math.PI) / 180),
      n = Math.sin((facing * Math.PI) / 180)
    for (const [u, v, w, d] of blocks)
      relief(
        'decorators-plinth',
        plinth,
        x + u * c + v * n,
        foot,
        z - u * n + v * c,
        w,
        height,
        d,
        0xdfe2e3,
        -facing,
      )
  }
  for (const [a, b, c, d] of [
    [-7.75, 3.7, -2.88, 15.4],
    [-2.88, 3.7, -2.44, 6],
    [-2.88, 11.95, -2.3, 15.4],
    [3, 0.4, 8.5, 6],
    [2.42, 1.4, 3, 4.6],
    [3, 11.5, 8.5, 17.6],
    [2.42, 12.7, 3, 16.4],
  ])
    lawn((a + c) / 2, (b + d) / 2, c - a, d - b, 0.09)
  for (const f of fences) run(f)
  // Long low lozenges of pale leaves, scalloped along the edge, each with a dark red
  // heart. The western lawn is drawn from both plates laid out flat, which agree to
  // about 10 cm; the rows in the south of it and the eastern lawns follow the same step.
  const beds: [number, number, number, number][] = [
    ...[4.35, 5.95, 7.6, 9.4, 11.3, 13.05, 14.7].map((z): [number, number, number, number] => [
      -6.6,
      z,
      0.34,
      0.6,
    ]),
    ...[5.05, 6.65, 8.35, 10.55, 12.4, 14.1].map((z): [number, number, number, number] => [
      -5.6,
      z,
      0.38,
      0.62,
    ]),
    [-3.6, 4.32, 0.52, 0.26],
    [-4.35, 5.05, 0.4, 0.64],
    [-4.2, 8.95, 0.62, 0.42],
    [-4.1, 12.85, 0.62, 0.42],
    [-4.2, 14.2, 0.62, 0.42],
    ...[6.45, 7.85, 9.75, 11.35, 13.1, 14.5].map((z): [number, number, number, number] => [
      -3.32,
      z,
      0.34,
      0.58,
    ]),
  ]
  for (const [from, y0, y1] of [
    [0, 0.92, 5.1],
    [11.1, 12.02, 17],
  ])
    beds.push(
      [4.2, y0, 0.85, 0.36],
      [6, y0, 0.85, 0.36],
      [7.6, from + 1.6, 0.38, 0.62],
      [7.6, from + 3, 0.38, 0.62],
      [7.6, from + 4.4, 0.38, 0.62],
      [6, y1, 0.85, 0.36],
      [4.2, y1, 0.85, 0.36],
      [3.5, from + 3.7, 0.36, 0.6],
      [3.5, from + 2.3, 0.36, 0.6],
    )
  for (const [x, z, a, b] of beds)
    heartBed(scallop(x, z, a + 0.05, b + 0.1), {
      grass: 0,
      band: 0.28,
      y: 0.05,
      pale: true,
      low: 0.8,
    })
  for (const [x, z, turn] of [
    [-6.05, 9.95, 60],
    [-6.2, 6.4, 60],
    [3.0, 3.1, 330],
  ])
    relief('decorators-lamp', lamp, x, 0.1, z, 0.8, 0.8, 0.8, white, turn)
  relief('decorators-column', column, 15.66, 0, 6.2, 1, 1, 1, white)
  streetLamp(11.2, 0.35)
  relief('decorators-hut', slatHut, 0, 0, 0, 1, 1, 1, white)
}

const dullLights = () =>
  fuse(
    slab(0, 0, 0, 1, 1, 0.01, (x, y) =>
      mix(shade(0x5d6260, 0.75 + 0.35 * cloud(x * 5, y * 4)), 0x7d827e, 0.5 * cloud(x * 40, y * 26)),
    ),
  )
function doorway(kind: Front = ours, red = false) {
  trowelled(kind)
  relief(
    red ? 'first-court-door' : 'decorators-door',
    () => (red ? classDoor(0x8a4632, 0x6d3a2b) : classDoor()),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // The grille and its glass are those of the Dutch front, a size smaller.
  const w = gap / 1.615,
    foot = rail + 0.09,
    h = (head - foot) / (5.32 - 3)
  const seat = [door - 0.09 * w, head - 5.32 * h, 0.075, w, h, w, 0xffffff] as const
  relief('decorators-grille', dutchGrille, ...seat)
  // Behind the bars of the first court stands dull grey glass, dark under the head.
  if (red) relief('first-court-lights', dullLights, door, foot, -0.2, 2 * gap, head - foot, 1, 0xffffff)
  else relief('decorators-glass', plainLights, ...seat)
}
// The front of the first eastern court (A46158S). Its heights are those of the other
// one times 1.107, as on the whole porch. A high cement dado runs under both pictures,
// each picture stands in a recess down to the seat, the letters are red-brown and the
// woodwork is painted red. Zero is the middle of the wall. The right-hand picture is
// hidden but for a strip, so its place stays plain.
export const firstFront = { rise: 1.107, middle: 51.65, panels: [door - panelAt, door + panelAt] }
const cement = (x: number, y: number, z: number) =>
  mix(0xd0cec9, 0xb3ada0, 0.6 * cloud(x * 2.2 + z, y * 1.7) + 0.3 * cloud(x * 15, y * 13) * cloud(x, 7))
const first: Front = {
  base: 1.62 / firstFront.rise,
  shelf: 1.88 / firstFront.rise,
  // From the porch's wall to the back of the hall.
  ends: [43.4 - firstFront.middle, 60.8 - firstFront.middle],
  pier: false,
  dado: cement,
}
export function classFront(signed: boolean) {
  // Seen from the other hall the two ends change places.
  const kind = signed ? first : { ...first, ends: [-first.ends[1], -first.ends[0]] as const }
  const name = signed ? 'first-court-front' : 'first-court-facing'
  relief(name, () => front(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
  doorway(kind, true)
  if (!signed) return
  relief('first-court-title', () => title(0x8a4a34), 0, 0, 0, 1, 1, 1, 0xffffff)
  painting(
    'first-court',
    [
      [-carving, first.shelf],
      [carving, first.shelf],
      [carving, top - 0.03],
      [-carving, top - 0.03],
    ],
    door - panelAt,
    0,
    -0.022,
    { tone: 0xb5a28b },
  )
}
// The dark board with the same two lines that hangs from the inner beam of the gallery,
// on the axis of Gréber's garden (A47960S). It reads toward the avenue.
const hanging = () =>
  fuse(
    slab(0, 0, 0, 4.05, 0.64, 0.03, 0x4a4146),
    painted(solid(classe(), 0, 0.006).scale(1.13, 1.13, 1).translate(-1.66, 0.0, 0.017), 0xd9cfae),
    ...both.map((s) => slab(s * 1.6, 0.64, 0, 0.02, 0.25, 0.02, 0x4a4146)),
  )
export function decoratorsCourt(middle: number) {
  group(43.37, 3.96, 449.3, 90, () => relief('decorators-board', hanging, 0, 0, 0, 1, 1, 1, 0xffffff))
  group(middle, 0, north, 0, () => {
    relief('decorators-front', () => front(), 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('decorators-title', () => title(), 0, 0, 0, 1, 1, 1, 0xffffff)
    doorway()
    garden()
  })
  // No plate shows the opposite wall, which must have matched this one.
  group(middle, 0, north + south, 180, () => {
    relief('decorators-front', () => front(), 0, 0, 0, 1, 1, 1, 0xffffff)
    doorway()
  })
}

// The Lalique pavilion, the review Art et Décoration with Rouard and Puiforcat,
// Süe et Mare's Musée d'Art contemporain and the Maison Fontaine.
// The first three follow plates XXXIII, XL and XLVIII of the 1925 report, seen
// from one side each. Backs repeat the seen fronts. The colours are guesses from
// grey plates. The Maison Fontaine follows 00158892 and A47177.
import { avenueLamp } from '../honour/street.ts'
import { chair } from '../../kit/furniture/index.ts'
import * as T from 'three'
import type { Place } from '../../world/model.ts'
import { lawn } from '../../plants/gardens.ts'
import {
  backedPane,
  beam,
  both,
  box,
  drum,
  finish,
  glass,
  group,
  groundForm,
  relief,
} from '../../kit/kit.ts'
import { spread } from '../../kit/signs/block.ts'
import * as signs from '../../kit/signs/report.ts'
import { solid } from '../../kit/signs/solid.ts'
import {
  blooms,
  clamp,
  fuse,
  hedge,
  painted,
  planting,
  sheet,
  slab,
  vase,
  type Paint,
  type V3,
} from '../../kit/southKit.ts'
import { hangPane } from '../bridge/shops/shopPanes.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import { greberGarden } from './greberGarden.ts'
import { museumGarden } from './jardins.ts'
import { mix, noise, shade } from './plumet.ts'
import { laliqueDining } from './laliqueDining.ts'
import { clear, laliqueHall, leaf } from './laliqueHall.ts'
import {
  border,
  court,
  fontaine,
  lalique,
  laliqueInside,
  lamps,
  musee,
  outline,
  revue,
} from './gardenPavilionSites.ts'

const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('garden-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// Black paint of the review's signs.
const ink = 0x2f2a26
// Letters in one line of the given length, foot at y, face at z = 0.
export const words = (
  text: string,
  x: number,
  y: number,
  length: number,
  h: number,
  line: number,
  tone: number,
) => [painted(solid(spread(text, x, y, length, h, line), -0.004, 0), tone)]

// Flat roof or terrace over a convex outline given clockwise from above.
const cap = (points: [number, number][], tone: number) => {
  const n = points.length,
    p = new Float32Array(points.flatMap(([x, z]) => [x, 0, z]))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  const index: number[] = []
  for (let i = 2; i < n; i++) index.push(0, i, i - 1)
  g.setIndex(index)
  g.computeVertexNormals()
  // Whichever way the outline turns, the roof faces the sky.
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    g.setIndex(index)
    g.computeVertexNormals()
  }
  return painted(g, tone)
}
// Run a builder on each wall: x along it, z outward, origin at its middle.
function walls(points: [number, number][], build: (length: number, i: number) => void) {
  points.forEach(([x, z], i) => {
    const [X, Z] = points[(i + 1) % points.length]
    // Points run clockwise seen from the south, so outward is to the right.
    const bearing = (Math.atan2(z - Z, x - X) * 180) / Math.PI
    group((x + X) / 2, 0, (z + Z) / 2, bearing, () => build(Math.hypot(X - x, Z - z), i))
  })
}
const seats = (list: [number, number, number][]) => {
  for (const [x, z, a] of list) chair('slat', x, z, a + 180, 0)
}

// ---------------------------------------------------------------- Lalique
const cement = 0xcfccc7,
  grey = 0x8d877c,
  blockGlass = 0xdde6e1,
  blockDeep = 0x94a8a4,
  iron = 0x2a2e2f,
  dusk = 0x1b2123

// Long and short pressed glass blocks under each cornice.
function frieze(length: number, y: number, z: number, h: number, pitch: number) {
  const n = Math.max(1, Math.round(length / pitch)),
    p = length / n
  finish('paint', () => {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * p - length / 2
      box(x - p * 0.14, y, z, p * 0.56, h, 0.05, blockGlass)
      box(x + p * 0.34, y, z, p * 0.18, h, 0.05, blockDeep)
    }
  })
}
// A post or rail of the entrance built from alternating blocks.
function string(x: number, y: number, z: number, length: number, up: boolean, w: number) {
  const pitch = 0.42,
    n = Math.max(1, Math.round(length / pitch)),
    p = length / n
  finish('paint', () => {
    for (let i = 0; i < n; i++)
      for (const [o, s, c] of [
        [0.31, 0.56, blockGlass],
        [0.81, 0.32, blockDeep],
      ]) {
        const t = (i + o) * p
        if (up) box(x, y + t - (s * p) / 2, z, w, s * p, 0.12, c)
        else box(x - length / 2 + t, y, z, s * p, w, 0.12, c)
      }
  })
}
// Leaded panes: slim glass bars over dark glazing.
function panes(x: number, y: number, z: number, w: number, h: number, across: number, up: number) {
  backedPane(x, y, z - 0.05, w, h, 0.04, dusk)
  finish('paint', () => {
    for (let i = 1; i < across; i++) box(x - w / 2 + (i * w) / across, y, z, 0.05, h, 0.05, blockDeep)
    for (let j = 1; j < up; j++) box(x, y + (j * h) / up - 0.025, z, w, 0.05, 0.05, blockGlass)
  })
}
// Four strips round an open middle, given from edge to edge.
function hoop(
  [x0, x1, z0, z1]: [number, number, number, number],
  y: number,
  h: number,
  wide: number,
  tone: number,
) {
  box((x0 + x1) / 2, y, z1 - wide / 2, x1 - x0, h, wide, tone)
  box((x0 + x1) / 2, y, z0 + wide / 2, x1 - x0, h, wide, tone)
  for (const x of [x0 + wide / 2, x1 - wide / 2])
    box(x, y, (z0 + z1) / 2, wide, h, z1 - z0 - 2 * wide, tone)
}
// Glazed lantern over the hall, unseen in any photograph: iron bars and clear panes.
function skylight() {
  const w = 7.2
  return fuse(
    ...Array.from({ length: 13 }, (_, i) => {
      const x = -w / 2 + (i * w) / 12
      return slab(x, 0, 0, 0.04, 0.05, w, 0x8e918c)
    }),
    ...[-1, -0.33, 0.33, 1].map((k) => slab(0, 0.01, (k * w) / 2, w, 0.05, 0.05, 0x8e918c)),
  )
}
function frosted() {
  // One face to the sky. A slab would weaken the day twice in the light bake.
  const g = painted(new T.PlaneGeometry(7.3, 7.3).rotateX(-Math.PI / 2).translate(0, 0.03, 0), 0xa4aaa4)
  g.name = 'lit frosted'
  return g
}
function pavilionLalique() {
  const L = lalique,
    W = L.wing,
    I = laliqueInside,
    D = I.dining
  const { half, depth, floor, door } = L
  const span = 2 * (half + W.out),
    mid = -W.back - W.depth / 2
  const deep = 0.5,
    t = I.wall
  const sill = floor + L.plinth,
    head = floor + I.opening.head
  // Walls from the ground up, with their plinth. Nothing stands inside them.
  const wall = (x: number, z: number, w: number, d: number, top: number, from = 0) => {
    if (!from) finish('stone', () => box(x, 0, z, w + 0.05, sill, d + 0.05, grey))
    const y = from || sill
    finish('plaster', () => box(x, y, z, w, top - y, d, cement))
  }
  finish('stone', () => {
    box(0, 0, -depth / 2, 2 * half - 0.1, floor - 0.004, depth - 0.1, grey)
    box(0, 0, mid, span - 0.1, floor - 0.004, W.depth - 0.1, grey)
    box(0, 0, -depth - D.depth / 2, 2 * D.half + 0.3, floor - 0.004, D.depth + 0.3, grey)
  })
  // Behind the plaster of the hall, whose back wall stands a hand nearer the dining room.
  const rear = 0.28
  // The hall. Its entrance wall stands round the glazed front.
  for (const s of both) {
    const w = half - door.half
    wall((s * (half + door.half)) / 2, -deep / 2, w, deep, L.top)
    const x = s * (half - t / 2),
      [a, b] = [mid + I.opening.side, mid - I.opening.side]
    wall(x, (a - deep) / 2, t, -deep - a, L.top)
    wall(x, (b - depth) / 2, t, b + depth, L.top)
    wall(x, mid, t, 2 * I.opening.side, L.top, head)
    wall((s * (half + I.opening.back)) / 2, -depth + rear / 2, half - I.opening.back, rear, L.top)
  }
  wall(0, -depth + rear / 2, 2 * I.opening.back, rear, L.top, floor + I.opening.tall)
  finish('plaster', () => {
    box(0, door.top, -deep / 2, 2 * door.half, L.top - door.top, deep, cement)
    // Roof, open over the glass ceiling. Inferred: the room was lit from above.
    hoop([-half + 0.1, half - 0.1, -depth + 0.1, -0.1], 7.5, 0.3, 1.2, cement)
  })
  finish('stone', () =>
    hoop([-half - L.lip, half + L.lip, -depth - L.lip, L.lip], L.soffit, 0.13, L.lip + 0.2, cement),
  )
  whole('lalique-skylight', skylight, 0, 7.82, -depth / 2)
  // Frosted panes under its bars, which let the day through to the ceiling.
  whole('lalique-frosted', frosted, 0, 7.8, -depth / 2)
  // The wings, each with a wall of three doors at its end.
  for (const s of both) {
    const [a, b] = [half - 0.02, half + W.out]
    for (const z of [-W.back - 0.15, -W.back - W.depth + 0.15])
      wall((s * (a + b)) / 2, z, b - a, 0.3, W.top)
    for (const z of both) wall(s * (b - 0.15), mid + z * 2.3, 0.3, 0.64, W.top)
    wall(s * (b - 0.1), mid, 0.2, 3.97, W.top, floor + 3.42)
    finish('plaster', () =>
      box((s * (a + b)) / 2, 4.1, mid, b - a, W.top - 0.2 - 4.1, W.depth - 0.1, cement),
    )
    finish('stone', () =>
      box((s * (a + b + W.lip)) / 2, W.soffit, mid, b - a + W.lip, 0.13, W.depth + 2 * W.lip, cement),
    )
  }
  // The dining room behind the hall, on the plan of the report. No photograph
  // shows it from outside. Its height is that of the wings, inferred.
  {
    const [w, d] = [D.half + D.wall, D.depth + D.wall]
    for (const s of both) wall(s * (D.half + D.wall / 2), -depth - d / 2, D.wall, d, D.top)
    const back = -depth - D.depth - D.wall / 2,
      { half: g, pitch, sill: low, head: high } = D.window
    for (const x of both) {
      wall((x * (pitch + g + w)) / 2, back, w - pitch - g, D.wall, D.top)
      wall((x * pitch) / 2, back, pitch - 2 * g, D.wall, D.top)
    }
    for (const x of [-1, 0, 1]) {
      finish('stone', () => box(x * pitch, 0, back, 2 * g, sill, D.wall + 0.05, grey))
      finish('plaster', () => {
        box(x * pitch, sill, back, 2 * g, floor + low - sill, D.wall, cement)
        box(x * pitch, floor + high, back, 2 * g, D.top - floor - high, D.wall, cement)
      })
      // The etched panes from outside: dull white under the reflections.
      backedPane(x * pitch, floor + low, back - 0.03, 2 * g, high - low, 0.02, 0xb9c0ba)
    }
    finish('plaster', () => box(0, 4.75, -depth - D.depth / 2, 2 * w - 0.1, 0.5, D.depth + 0.4, cement))
    finish('stone', () =>
      box(0, D.soffit, -depth - (d + W.lip) / 2, 2 * (w + W.lip), 0.13, d + W.lip, cement),
    )
    group(0, 0, -depth - d, 180, () => frieze(2 * w - 0.1, D.soffit - 0.19, 0.03, 0.13, 0.5))
    for (const s of both)
      group(s * w, 0, -depth - d / 2, s * -90, () => frieze(d - 0.1, D.soffit - 0.19, 0.03, 0.13, 0.5))
  }
  group(0, floor, -depth / 2, 0, laliqueHall)
  group(0, floor, -depth, 0, laliqueDining)
  for (const b of [0, 180])
    group(0, 0, b ? -depth : 0, b, () => frieze(2 * half - 0.1, L.soffit - 0.25, 0.03, 0.17, 0.66))
  for (const s of both)
    group(s * half, 0, -depth / 2, s * -90, () => frieze(depth - 0.1, L.soffit - 0.25, 0.03, 0.17, 0.66))
  // Entrance. Glass blocks on iron posts and rails, with the leaves between them
  // clear, so the hall shows through.
  const z = -0.38,
    foot = floor,
    rail = 3.5,
    top = 4.8
  finish('paint', () => {
    for (const x of [-2.5, -1.18, 1.18, 2.5]) box(x, foot, z - 0.09, 0.32, door.top - foot, 0.1, iron)
    for (const y of [rail - 0.05, top - 0.06])
      box(0, y, z - 0.09, 2 * door.half, door.top - top, 0.1, iron)
    // The frame against the wall, which the posts and rails stand in.
    for (const s of both) box(s * (door.half - 0.05), foot, z - 0.1, 0.12, door.top - foot, 0.14, iron)
    box(0, door.top - 0.12, z - 0.1, 2 * door.half, 0.14, 0.14, iron)
  })
  for (const x of [-2.5, -1.18, 1.18, 2.5]) {
    string(x, foot + 0.12, z, door.top - foot - 0.2, true, 0.19)
    finish('stone', () => box(x, foot, z, 0.3, 0.2, 0.2, grey))
  }
  for (const [x, w] of [
    [-1.84, 1.1],
    [0, 2.14],
    [1.84, 1.1],
  ]) {
    string(x, rail, z, w, false, 0.17)
    if (x) string(x, top, z, w, false, 0.24)
    for (const [y, h, rows] of [
      [foot + 0.01, rail - foot - 0.06, 6],
      [rail + 0.24, top - rail - 0.3, 2],
    ])
      for (const u of x ? [x] : [-0.51, 0.51]) {
        const w = x ? 1.0 : 1.01
        whole(
          'lalique-leaf' + rows + w,
          () => leaf(w, h, 2, rows, 0.05, rows > 2 ? 0.12 : 0.05),
          u,
          y,
          z - 0.03,
        )
        whole('lalique-light' + rows, () => clear([[0, 0.06, 0, w - 0.1, h - 0.1]]), u, y, z - 0.03)
      }
  }
  whole('lalique-name', () => painted(solid(signs.lalique(), -0.02, 0), 0xf0eee8), 0, top, z + 0.06)
  // Side doors of the wings, three leaves under a glass lintel.
  for (const s of both)
    group(s * (half + W.out), 0, mid, s * -90, () => {
      frieze(W.depth - 0.1, W.soffit - 0.19, 0.03, 0.13, 0.5)
      // Iron round the three doors, which stand further in.
      finish('paint', () => {
        for (const x of [-1.89, -0.61, 0.61, 1.89]) box(x, floor, -0.08, 0.17, 3.42, 0.14, iron)
        box(0, floor + I.leaf.head, -0.08, 3.9, 3.42 - I.leaf.head, 0.14, iron)
      })
      for (const x of [-0.61, 0.61]) string(x, floor + 0.05, 0, I.leaf.head - 0.1, true, 0.11)
      frieze(3.7, 3.56, 0.0, 0.2, 0.42)
      finish('stone', () => {
        box(0, 0, 0.75, 4.6, floor - 0.02, 1.5, grey)
        box(0, 0, 1.68, 2.6, floor / 2, 0.36, grey)
      })
    })
  for (const [x, v, b] of [
    [-1, -W.back, 0],
    [1, -W.back, 0],
    [-1, -W.back - W.depth, 180],
    [1, -W.back - W.depth, 180],
  ])
    group(x * (half + W.out / 2), 0, v, b, () => frieze(W.out - 0.1, W.soffit - 0.19, 0.03, 0.13, 0.5))
  // Stoneware terrace by Sèvres with a flight let into its front.
  const S = L.steps,
    run = 1.35
  finish('stone', () => {
    box(0, 0, (S.front - run) / 2, 2 * S.side, floor, S.front - run, grey)
    for (const s of both)
      box((s * (S.side + S.half)) / 2, 0, S.front - run / 2, S.side - S.half, floor, run, grey)
    box(0, floor - 0.03, (S.front - run) / 2, 2 * S.side + 0.04, 0.05, S.front - run + 0.04, 0xb5aea0)
    for (const s of both)
      box(
        (s * (S.side + S.half)) / 2,
        floor - 0.03,
        S.front - run / 2 + 0.01,
        S.side - S.half + 0.04,
        0.05,
        run + 0.02,
        0xb5aea0,
      )
    for (let k = 1; k < 4; k++)
      box(
        0,
        0,
        S.front - run + 0.2 * k * 1.12,
        2 * S.half,
        floor * (1 - k / 4),
        0.45 * k,
        k % 2 ? 0xa79f91 : grey,
      )
  })
  // Cones in the two re-entrant corners, over a kerbed strip.
  for (const s of both) {
    planting('cone', s * (half + 1.55), 0.1, -1.05, 0.8, 3.3, 0.8)
    box(s * (half + W.out / 2), 0, -1.1, W.out - 0.1, 0.16, 1.9, 0x4a3b2a)
  }
  // A dark round bush grows beside the left cone only. CNAM-II-33.
  leafyMound('darkSprig', [-half - 2.45, 0.08, -0.95], [0.8, 0.8, 0.75], 33)
  // Low pale rail from the terrace toward the gallery.
  finish('paint', () => {
    const a = [4.98, 4.05],
      b = [9.1, -2.9]
    beam(a[0], 0.42, a[1], b[0], 0.42, b[1], 0.04, 0.04, 0xe5e2db)
    for (let i = 0; i <= 4; i++)
      box(a[0] + ((b[0] - a[0]) * i) / 4, 0, a[1] + ((b[1] - a[1]) * i) / 4, 0.05, 0.42, 0.05, 0xe5e2db)
  })
  seats([
    [-9.3, 0.6, 40],
    [-9.9, 1.2, 80],
    [8.6, 0.2, -20],
    [9.4, 0.5, 30],
  ])
}

// ------------------------------------------------------ Art et Décoration
const chalk = 0xebe8e2,
  ebony = 0x232021,
  pale = 0xf0eee9
// What the report's plate XL shows behind the panes of four windows. The other
// walls appear in no photograph and get the blind and a side curtain alone.
type Show = 'pots' | 'charger' | 'pair' | 'cloth' | 'plain'
// Shop front of a wall: dark piers edged white, with a deep window between them.
function shopWall(
  length: number,
  bays: number,
  from = -length / 2,
  to = length / 2,
  shows: readonly Show[] = [],
) {
  const { base, shop } = revue
  const mid = (from + to) / 2,
    w = to - from,
    p = w / bays
  finish('stone', () => box(mid, 0, -0.02, w, base - 0.1, 0.3, 0x3a3532))
  finish('paint', () => {
    box(mid, base - 0.1, 0, w, 0.32, 0.26, pale)
    box(mid, shop - 0.12, 0.02, w, 0.13, 0.3, ebony)
    for (let i = 0; i < w / 0.5; i++)
      box(from + 0.25 + i * 0.5, shop - 0.09, 0.175, 0.24, 0.05, 0.02, pale)
    for (let i = 0; i <= bays; i++) {
      const x = from + i * p,
        edge = i === 0 ? 1 : i === bays ? -1 : 0
      box(x + edge * 0.13, base + 0.1, 0.02, 0.24, shop - base - 0.2, 0.26, ebony)
      for (const s of both)
        if (edge !== -s)
          box(x + edge * 0.13 + s * 0.19, base + 0.1, 0.03, 0.12, shop - base - 0.2, 0.28, pale)
    }
  })
  for (let i = 0; i < bays; i++) {
    // The end piers stand a little inside the corners of the building.
    const l = from + i * p + (i ? 0.24 : 0.37),
      r = from + (i + 1) * p - (i < bays - 1 ? 0.24 : 0.37),
      g = r - l,
      show = shows[i] ?? 'plain'
    whole(`shop-${show}-${g.toFixed(2)}`, () => shopWindow(g, show), (l + r) / 2, base + 0.21, 0)
    // The broad windows of Rouard are glazed in two panes.
    if (show === 'pots' || show === 'charger')
      finish('paint', () => box((l + r) / 2, base + 0.21, -0.01, 0.025, shop - base - 0.31, 0.03, ebony))
    hangPane((l + r) / 2, (base + 0.21 + shop - 0.11) / 2, -0.01, g, shop - base - 0.32)
  }
}
// How deep a window is. The corners of the building leave no room for more.
const alcove = 0.72
// A gathered white blind over the upper part, curtains, and goods on a dark floor.
// Sizes are measured on the plate against the height of the window. Its colours are
// inferred, because the plate is black and white.
function shopWindow(w: number, show: Show) {
  const h = revue.shop - revue.base - 0.31,
    d = alcove,
    e = w / 2
  const dim = (_x: number, y: number, z: number) =>
    mix(0x4a4038, 0x231f1c, clamp(0.35 - z / d + 0.15 * (y / h)))
  const wall = (a: V3, along: V3, up: V3) =>
    sheet(3, 4, (u, v) => [0, 1, 2].map((i) => a[i] + along[i] * u + up[i] * v) as V3, dim)
  // Cotton hangs in soft folds of uneven width, from 6 to 25 cm.
  const folds = (x: number, y: number, k: number) => {
    const at = x * k + 0.35 * Math.sin(y * 2.1 + x * 3)
    return noise(at, 0.4 * y + w * 7) * 1.3 + 0.5 * noise(at * 2.7 + 9, y * 0.7) - 0.9
  }
  const cloth = (tone: number, k: number) => (x: number, y: number) =>
    mix(shade(tone, 0.84), tone, clamp(0.5 + 0.9 * folds(x, y, k)))
  const parts = [
    wall([-e, 0, -d], [w, 0, 0], [0, h, 0]),
    wall([-e, 0, 0], [0, 0, -d], [0, h, 0]),
    wall([e, 0, -d], [0, 0, d], [0, h, 0]),
    wall([-e, 0, 0], [w, 0, 0], [0, 0, -d]),
    wall([-e, h, -d], [w, 0, 0], [0, 0, d]),
    // Blind, in soft uneven folds, its foot not quite level.
    sheet(
      64,
      8,
      (u, v) => {
        const x = (u - 0.5) * (w - 0.04)
        const foot = 0.59 * h + 0.015 * Math.sin(x * 4 + w) + 0.012 * folds(x, 0, 9)
        // Gathered at the rail, it opens out towards its foot.
        const y = foot + v * (h - foot)
        return [x, y, -0.1 + 0.045 * folds(x, y, 7) * (1 - 0.35 * v)]
      },
      cloth(0xf1eee7, 7),
    ),
  ]
  // A curtain from u to v of the width, hung `z` behind the pane and drawn in at the top.
  const curtain = (from: number, to: number, foot: number, top: number, z: number, lean = 0) =>
    parts.push(
      sheet(
        40,
        8,
        (u, v) => {
          const width = (to - from) * w * (1 - lean * v)
          const x = from * w + u * width
          const y = foot + v * (top - foot)
          return [x - e, y, z + 0.06 * folds(x - e, y, 12)]
        },
        cloth(0xeeeae0, 12),
      ),
    )
  const pot = (u: number, y: number, z: number, tone: Paint, line: [number, number][]) =>
    parts.push(vase(line, 28, tone).translate(u * w - e, y, z))
  // A block for a piece to stand on.
  const block = (u: number, z: number, wide: number, tall: number, tone: number) =>
    parts.push(slab(u * w - e, 0, z, wide, tall, wide * 0.8, tone))
  const coal = 0x24211f,
    cream = 0xd9d2c0,
    ash = 0x9d978a
  // A round vase with a small lip, a little lower than it is wide.
  const globe = (r: number): [number, number][] => [
    ...Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = 0.45 + (i / 12) * 2.25
      return [r * Math.sin(a), 0.86 * r * (Math.cos(0.45) - Math.cos(a))]
    }),
    [r * 0.42, r * 1.63],
    [r * 0.5, r * 1.72],
  ]
  const tall = (r: number, y: number): [number, number][] => [
    [r * 0.55, 0],
    [r * 0.62, 0.03 * y],
    [r * 0.92, 0.3 * y],
    [r, 0.55 * y],
    [r * 0.86, 0.75 * y],
    [r * 0.45, 0.9 * y],
    [r * 0.42, 0.96 * y],
    [r * 0.5, y],
  ]
  // A dish on edge, its hollow towards the street.
  const dish = (u: number, y: number, z: number, r: number, rim: number, well: number, share: number) =>
    parts.push(
      vase(
        [
          [r * 0.5, -0.02],
          [r * 0.97, 0.044],
          [r, 0.056],
          [r * 0.94, 0.05],
          [r * (share + 0.06), 0.016],
          [r * share, 0.004],
          [0.001, 0],
        ],
        40,
        (x, _y, q) => (Math.hypot(x, q) < r * (share + 0.03) ? well : rim),
      )
        .rotateX(Math.PI / 2 - 0.16)
        .translate(u * w - e, y, z),
    )
  if (show === 'pots') {
    curtain(0, 0.17, 0, 0.6 * h, -0.2, 0.25)
    pot(0.25, 0, -0.42, coal, tall(0.15, 0.84))
    block(0.42, -0.34, 0.24, 0.09, cream)
    pot(0.42, 0.09, -0.34, ash, [
      [0.09, 0],
      [0.1, 0.02],
      [0.1, 0.24],
      [0.13, 0.32],
      [0.12, 0.33],
    ])
    block(0.6, -0.48, 0.26, 0.44, coal)
    pot(0.6, 0.44, -0.48, cream, globe(0.12))
    block(0.8, -0.34, 0.22, 0.08, cream)
    pot(0.8, 0.08, -0.34, ash, tall(0.085, 0.36))
  } else if (show === 'charger') {
    curtain(0, 0.17, 0, 0.6 * h, -0.2, 0.2)
    pot(0.3, 0, -0.4, coal, tall(0.17, 0.66))
    // Its pale upper part, read as a cup that opens out of the dark neck.
    pot(0.3, 0.65, -0.4, cream, [
      [0.06, 0],
      [0.066, 0.05],
      [0.088, 0.13],
      [0.118, 0.2],
      [0.112, 0.202],
    ])
    for (const [u, r, z] of [
      [0.48, 0.1, -0.3],
      [0.59, 0.12, -0.36],
      [0.69, 0.085, -0.26],
    ])
      pot(u, 0, z, u > 0.55 && u < 0.6 ? cream : ash, [
        [r * 0.5, 0],
        [r * 0.55, 0.02],
        [r, 0.17],
        [r * 0.96, 0.21],
        [r * 0.9, 0.2],
      ])
    block(0.8, -0.52, 0.3, 0.36, coal)
    dish(0.8, 0.54, -0.5, 0.19, cream, 0x3b3530, 0.36)
  } else if (show === 'pair') {
    curtain(0, 0.25, 0.42, 1.0, -0.3)
    curtain(0.52, 0.8, 0.42, 1.0, -0.3)
    for (const [u, r] of [
      [0.12, 0.1],
      [0.72, 0.09],
    ]) {
      block(u, -0.22, 0.2, 0.34, coal)
      pot(u, 0.34, -0.22, cream, globe(r))
    }
    dish(0.44, 0.2, -0.24, 0.2, ash, 0x8b8579, 0.55)
  } else if (show === 'cloth') {
    curtain(0, 0.72, 0, 0.56 * h, -0.34, 0.08)
    block(0.28, -0.16, 0.5, 0.36, coal)
  } else curtain(0, 0.17, 0, 0.6 * h, -0.2, 0.2)
  return fuse(...parts)
}
// The square hall of the review: middle and depth behind the entrance wall.
const square = { z: -8.55, w: 9.94, d: 8.4, ledge: 6.85, top: 8.75 }
function review() {
  const { half, shop, wing, shoulder, hall, soffit, roof, over, base, door } = revue
  walls(outline, (length, i) => {
    const front = i === outline.length - 1
    if (front) return
    finish('plaster', () => box(0, shop, -0.15, length + 0.02, wing - shop, 0.3, chalk))
    finish('paint', () => box(0, wing - 0.06, -0.13, length + 0.12, 0.1, 0.42, ebony))
    finish('plaster', () => box(0, 0, -0.12 - alcove, length - 0.7, shop, 0.2, 0x6c6358))
    // Shop windows on the streets and, by pc-esplanade-night, on the garden side.
    // Only the wall toward the gallery is plain, which is a guess.
    if (i === 2) finish('plaster', () => box(0, 0, -0.12, length, shop, 0.24, chalk))
    else
      shopWall(length, i === 4 ? 3 : i % 2 ? 1 : 2, undefined, undefined, i ? [] : ['pots', 'charger'])
    if (i === 0 || i === 6) {
      const left = i === 0
      whole(
        left ? 'rouard' : 'puiforcat',
        () => painted(solid(signs.maker(left ? 'ROUARD' : 'PUIFORCAT'), -0.02, 0), ink),
        0,
        0,
        0.006,
      )
    }
  })
  const flat = outline.map(([x, z]): [number, number] => [x - court.x, z - court.z])
  whole('review-roof', () => cap(flat, 0x5f5c55), court.x, wing - 0.05, court.z)
  // Hedges on the closed sides, and a round shrub by each back corner. Plan II.
  hedge(court.x - court.half - 0.9, 0, court.z, 0.75, 1.15, 10.4)
  hedge(court.x - 0.2, 0, court.z - court.half - 0.75, 4.8, 1.05, 0.6)
  for (const s of both)
    planting('ball', court.x + s * 4.85, 0, court.z - court.half - 0.8, 0.95, 0.95, 0.95)
  group(revue.x, 0, revue.z, revue.bearing, () => {
    // Entrance wall, stepped at the shoulders, round a tall doorway.
    finish('plaster', () => {
      for (const s of both) {
        box((s * (half + door.half)) / 2, shop, -0.15, half - door.half, door.top - shop, 0.3, chalk)
        box((s * (half + door.half)) / 2, 0, -0.12 - alcove, half - door.half, shop, 0.2, 0x6c6358)
      }
      box(0, door.top, -0.15, 2 * half, shoulder - door.top, 0.3, chalk)
      box(0, shoulder, -0.15, 2 * hall, soffit - shoulder, 0.3, chalk)
      box(0, 6.5, -2.5, 2 * hall, soffit - 6.5, 4.4, chalk)
      box(0, wing - 0.1, -2.2, 2 * hall, 6.6 - wing, 4.3, chalk)
      // The square hall behind it, with a dark ledge below its attic.
      box(0, wing - 0.1, square.z, square.w, square.ledge - wing + 0.1, square.d, chalk)
      box(0, square.ledge, square.z, square.w, square.top - square.ledge, square.d, chalk)
      // Low parapet round the sunk roof, bright on the air photograph.
      for (const s of both) {
        box(s * (square.w / 2 - 0.14), square.top, square.z, 0.28, 0.24, square.d, chalk)
        box(0, square.top, square.z + s * (square.d / 2 - 0.14), square.w - 0.56, 0.24, 0.28, chalk)
      }
    })
    finish('paint', () => {
      box(0, soffit, (over - 4.2) / 2, 2 * (hall + over), roof - soffit, over + 4.2, ebony)
      box(-0.5, square.ledge, square.z + 0.02, square.w + 1.12, 0.26, square.d + 0.12, ebony)
      box(0, square.top, square.z, square.w - 0.56, 0.03, square.d - 0.56, 0x5f5c55)
    })
    for (const s of both)
      shopWall(0, 1, s > 0 ? door.half : -half, s > 0 ? half : -door.half, [s > 0 ? 'cloth' : 'pair'])
    // Doorway: a black band laid with staggered white bricks.
    const w = 0.44
    finish('paint', () => {
      for (const s of both) box(s * (door.half - w / 2), base, 0.02, w, door.top - base, 0.34, ebony)
      box(0, door.top - w, 0.02, 2 * door.half, w, 0.34, ebony)
      const brick = (x: number, y: number, up: boolean) =>
        box(x, y, 0.2, up ? 0.09 : 0.21, up ? 0.21 : 0.09, 0.02, pale)
      for (let j = 0; j < 17; j++)
        for (const s of both)
          for (const q of [-1, 0, 1])
            brick(s * (door.half - w / 2) + q * 0.115, base + 0.06 + j * 0.265 + (q ? 0 : 0.13), true)
      for (let j = -8; j <= 8; j++)
        for (const q of [-1, 0, 1])
          brick(j * 0.265 + (q ? 0 : 0.13), door.top - w / 2 - 0.045 + q * 0.115, false)
    })
    whole('review-hall', hallway, 0, base, 0)
    whole('review-name', () => painted(solid(signs.review(), -0.02, 0), ink), 0, 0, 0.006)
    finish('stone', () => {
      for (let k = 0; k < 3; k++)
        box(
          0,
          0,
          0.55 + 0.17 * k,
          5.4 + 0.35 * k,
          base * (1 - k / 3),
          1.1 + 0.34 * k,
          k % 2 ? 0xd4d0c9 : 0xe2dfd9,
        )
    })
    // Pale drums with clipped box either side of the door.
    for (const s of both) {
      finish('stone', () => {
        drum(s * 2.55, base, 0.7, 0.3, 0.95, 0xd5d2cc, 18)
        drum(s * 2.55, base, 0.7, 0.34, 0.08, 0xb7ab93, 18)
        drum(s * 2.55, base + 0.9, 0.7, 0.33, 0.07, 0xb7ab93, 18)
      })
      planting('box', s * 2.55, base + 0.9, 0.7, 0.56, 0.5, 0.56)
      planting('cone', s * (half + 0.15), 0, 0.95, 1.1, 3.8, 1.1)
    }
    seats([
      [-3.6, 2.6, 150],
      [-2.4, 3.1, 200],
      [-6.8, 3.4, 30],
      [-8.4, 3.0, 300],
      [-9.2, 4.0, 190],
      [-7.6, 4.6, 100],
      [4.6, 2.3, 160],
      [6.3, 1.4, 60],
    ])
  })
}
// Dim entrance hall behind the doorway, with a hanging above the doors.
function hallway() {
  const w = 1.98,
    h = 4.36,
    d = 1.9
  const shade = (x: number, y: number, z: number) =>
    mix(0x57493c, 0x1d1916, Math.min(1, -z / d) * 0.8 + 0.12 * noise(x * 3, y * 3))
  const wall = (a: V3, b: V3, up: V3, n = 6) =>
    sheet(n, n, (u, v) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u + up[i] * v) as V3, shade)
  return fuse(
    wall([-w, 0, 0.1], [-w, 0, -d], [0, h, 0]),
    wall([w, 0, -d], [w, 0, 0.1], [0, h, 0]),
    wall([-w, 0, -d], [w, 0, -d], [0, h, 0]),
    wall([-w, h, -d], [w, h, -d], [0, 0, d + 0.1]),
    wall([-w, 0, 0.1], [w, 0, 0.1], [0, 0, -d - 0.1]),
    // Patterned hanging over a pair of dark panelled doors.
    sheet(
      40,
      24,
      (u, v) => [(u - 0.5) * 2 * w, h - 1.5 + v * 1.5, -0.5],
      (x, y) => {
        const a = Math.abs(((x * 1.6 + y * 1.1 + 40) % 1) - 0.5),
          b = Math.abs(((x * 1.6 - y * 1.1 + 40) % 1) - 0.5)
        return Math.min(a, b) < 0.09 ? 0x8b8374 : 0x4d463d
      },
    ),
    slab(0, 0, -d + 0.04, 2 * w, h - 1.4, 0.05, 0x2a211a),
    ...[-1.45, -0.5, 0.5, 1.45].map((x) => slab(x, 0.15, -d + 0.08, 0.8, h - 1.75, 0.05, 0x3a2e23)),
    slab(0, 0.1, -d + 0.13, 0.05, h - 1.6, 0.03, 0x8a713f),
  )
}

// -------------------------------------------------- Musée d'Art contemporain
const lime = 0xe9e5dd,
  shadeline = 0xa79b86
const corners = (half: number, cut: number): [number, number][] => {
  const k = half - cut
  return [
    [half, k],
    [k, half],
    [-k, half],
    [-half, k],
    [-half, -k],
    [-k, -half],
    [k, -half],
    [half, -k],
  ]
}
// Cut-cornered block: two crossed boxes and four corner slabs.
function block(half: number, cut: number, y: number, h: number, tone: number, hollow = false) {
  const k = half - cut - (hollow ? 0.16 : 0)
  box(0, y, 0, 2 * half, h, 2 * k, tone)
  box(0, y, 0, 2 * k, h, 2 * half, tone)
  if (hollow) return
  for (const a of [45, 135, 225, 315])
    group(0, 0, 0, a, () => {
      box(0, y, (2 * half - cut) / Math.SQRT2 - 0.8, Math.SQRT2 * cut, h, 1.6, tone)
    })
}
// The museum's corners are hollow: a short return at the end of each wall, then a
// quarter circle that curves in toward the dome, and the cornice with it. Its middle
// lies `mid` from the centre of the house. 00158873, plate XLVIII, 00158872.
const hollow = (() => {
  const { half, cut, ear } = musee,
    r = cut - ear
  return { r, mid: Math.SQRT2 * (half - ear) - r }
})()
// Height over the middle of the curve at x, `out` from the wall, in the frame of a corner.
const curve = (x: number, out = 0) => hollow.r - Math.sqrt((hollow.r - out) ** 2 - x * x)
// The museum's outline, `out` from its walls, with its middle first for a fan of triangles.
const hollowed = (out: number): [number, number][] => {
  const { half, ear, cut } = musee,
    c = half - ear,
    r = cut - ear - out
  const ring: [number, number][] = []
  for (const turn of [0, 1, 2, 3])
    for (let i = -1; i <= 13; i++) {
      const a = (Math.PI / 2) * (i / 12)
      let x = i < 0 ? half - cut + out : i > 12 ? half + out : c - r * Math.cos(a),
        z = i < 0 ? half + out : i > 12 ? half - cut + out : c - r * Math.sin(a)
      for (let t = 0; t < turn; t++) [x, z] = [z, -x]
      ring.push([x, z])
    }
  return [[0, 0], ...ring, ring[0]]
}
function corner() {
  const { string: line, soffit, top } = musee,
    { r } = hollow
  const render = (x: number, y: number) => mix(0xeae6df, 0xdfdad1, noise(x * 1.9 + 5, y * 1.3))
  const crest = () => 0xefece5
  const open = 1.15,
    head = 3.54
  // A piece of the hollow wall between two places along it, by angle, so facets stay even.
  const face = (from: number, to: number, y: number, Y: number, out: number, tone: typeof render) => {
    const a = Math.asin(from / (r - out)),
      b = Math.asin(to / (r - out))
    return sheet(
      Math.max(4, Math.round((b - a) * 24)),
      4,
      (u, v): V3 => {
        const x = (r - out) * Math.sin(a + (b - a) * u)
        return [x, y + (Y - y) * v, curve(x, out)]
      },
      tone,
    )
  }
  const end = (out: number) => (r - out) * Math.SQRT1_2
  // From one line to another, both along the curve.
  const between = (from: (x: number) => V3, to: (x: number) => V3, tone: number) =>
    sheet(
      28,
      1,
      (u, v): V3 => {
        const a = from(2 * u - 1),
          b = to(2 * u - 1)
        return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * v) as V3
      },
      tone,
    )
  const over = end(-0.03),
    lip = end(0.14)
  const along =
    (w: number, y: number, out: number) =>
    (t: number): V3 => {
      const x = (r - out) * Math.sin(t * Math.asin(w / (r - out)))
      return [x, y, curve(x, out)]
    }
  const peak = Math.SQRT2 * (musee.half - musee.cut + 0.14) - hollow.mid
  return fuse(
    ...both.map((s) => face(s < 0 ? -over : open, s < 0 ? -open : over, 0, soffit, -0.03, render)),
    face(-open, open, head, soffit, -0.03, render),
    // The reveal of the door narrows inward.
    ...both.map((s) => {
      const front: [number, number] = [s * open, curve(open, -0.03)],
        back: [number, number] = [s * 1.03, -0.09]
      const [p, q] = s < 0 ? [front, back] : [back, front]
      return sheet(
        1,
        4,
        (u, v): V3 => {
          const x = p[0] + (q[0] - p[0]) * u,
            deep = s < 0 ? u : 1 - u
          return [x, v * (head - 0.1 * deep), p[1] + (q[1] - p[1]) * u]
        },
        s < 0 ? 0xd6d0c5 : 0xe4dfd7,
      )
    }),
    between((t) => [t * 1.03, head - 0.1, -0.09], along(open, head, -0.03), 0xbdb5a7),
    // Cornice: underside, face and top.
    between(along(over, soffit, -0.06), along(lip, soffit, 0.14), 0xcfc9be),
    face(-lip, lip, soffit, top, 0.14, crest),
    between(along(lip, top, 0.14), () => [0, top, peak], 0xd9d4ca),
    ...Array.from({ length: 34 }, (_, i) => {
      const a = ((i - 16.5) / 34) * (Math.PI / 2),
        q = r - 0.02
      return painted(
        new T.BoxGeometry(0.055, 0.055, 0.08)
          .rotateY(-a)
          .translate(q * Math.sin(a), soffit - 0.028, r - q * Math.cos(a)),
        lime,
      )
    }),
  )
}
function dome() {
  const { dome: r, top, crown } = musee
  const foot = top + 0.1,
    rise = crown - foot
  const at = (a: number, t: number, lift: number): V3 => {
    const c = Math.cos(t),
      s = Math.sin(t)
    return [(r * c + lift * c) * Math.sin(a), rise * s + lift * s, (r * c + lift * c) * Math.cos(a)]
  }
  const lead = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z),
      streak = noise(a * 13 + 9, y * 0.7 + 3),
      t = y / rise
    return mix(mix(0xcbc7b9, 0x98948a, streak), 0x6f6c63, 0.45 * noise(x * 1.3, z * 1.3) * (1.2 - t))
  }
  const parts = [sheet(56, 12, (u, v) => at(u * Math.PI * 2, (v * Math.PI) / 2, 0), lead)]
  // One lap joint goes round, and hangs a little between the seams. Plate XLVIII
  // and A45504S show no second one.
  const seams = 28,
    lap = 0.56
  const sag = (u: number) => 0.022 * Math.abs(Math.sin(u * seams * Math.PI))
  for (let i = 0; i < seams; i++)
    parts.push(
      sheet(
        4,
        3,
        (u, v) => {
          const k = Math.round(v * 3),
            around = (i + u) / seams
          return at(
            around * Math.PI * 2,
            lap - sag(around) + [-0.006, -0.006, 0.014, 0.06][k],
            [0, 0.045, 0.05, 0][k],
          )
        },
        (_x, _y, _z) => 0x9d9684,
      ),
    )
  // Seams climb from the foot to the crown, a heavy roll and a thin one by turns.
  for (let i = 0; i < seams; i++) {
    const a = (i / seams) * Math.PI * 2,
      heavy = i % 2 === 0,
      w = heavy ? 0.075 : 0.022,
      high = heavy ? 0.085 : 0.04
    parts.push(
      sheet(
        5,
        10,
        (u, v) => {
          const t = v * 1.43,
            k = Math.round(u * 5)
          const o = ([-1, -0.9, -0.35, 0.35, 0.9, 1][k] * w) / (r * Math.max(0.12, Math.cos(t)))
          return at(a + o, t, [0, 0.6, 1, 1, 0.6, 0][k] * high)
        },
        (_x, y) => mix(0xbab3a0, 0x8d8777, noise(i * 3.7, y * 1.9)),
      ),
    )
  }
  // A low cap of eight folded leaves closes the crown.
  parts.push(
    sheet(
      64,
      4,
      (u, v) => {
        const a = u * Math.PI * 2,
          fold = Math.abs(Math.cos(4 * a)),
          k = Math.round(v * 4)
        const out = [0.62 + 0.2 * fold, 0.6 + 0.24 * fold, 0.52, 0.3, 0][k]
        return [
          out * Math.sin(a),
          rise + [-0.14, 0.1 + 0.1 * fold, 0.15 + 0.05 * fold, 0.22, 0.24][k],
          out * Math.cos(a),
        ]
      },
      (x, y) => mix(0xa9a28f, 0x7f796a, noise(x * 4, y * 6)),
    ),
  )
  return fuse(...parts)
}
// The Fontaine house has a lower dome than its twin, a slice of a ball on a pale ring.
// Nine points of its outline and four of its foot in A47177 fix it to about 5 cm. The
// seams stand 7.5 degrees apart there, and every third one is a broad roll.
const lowDome = { x: 0.2, r: 5.19, foot: 5.38, crown: 8.52 }
function shell() {
  const { r, foot, crown } = lowDome,
    rise = crown - foot,
    ball = (r * r + rise * rise) / (2 * rise),
    end = Math.asin(r / ball),
    seams = 48,
    lap = 0.715
  // From the crown, t 0, to the foot, t 1.
  const at = (a: number, t: number, lift: number): V3 => {
    const b = t * end,
      l = ball + lift
    return [l * Math.sin(b) * Math.sin(a), l * Math.cos(b) - ball + rise, l * Math.sin(b) * Math.cos(a)]
  }
  const tone = (k: number) => 0.5 + 0.5 * Math.sin(k * 12.9 + 4.1 * Math.sin(k * 3.3))
  const lead = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z),
      k = Math.floor((a * seams) / (2 * Math.PI) + 0.001)
    return mix(
      mix(0xd0ccbf, 0xb4b0a4, 0.7 * tone(k) + 0.3 * noise(a * 40, y * 0.5)),
      0x8f8b80,
      0.35 * noise(x * 1.7, z * 1.7 + y),
    )
  }
  const parts: T.BufferGeometry[] = []
  // Each sheet of the lower ring lies under the one above, whose edge hangs unevenly.
  const edge = (k: number, u: number) =>
    lap +
    0.006 * (tone(k + 0.4) - 0.5) +
    0.01 * (u - 0.5) * (tone(k * 1.7) - 0.2) +
    0.007 * Math.sin(u * Math.PI)
  for (let k = 0; k < seams; k++) {
    const turn = (u: number) => ((k + u) / seams) * 2 * Math.PI
    parts.push(
      sheet(4, 5, (u, v) => at(turn(u), 1 - v * (1 - lap + 0.03), 0), lead),
      sheet(4, 7, (u, v) => at(turn(u), Math.max(0.002, edge(k, u) * (1 - v)), 0.035), lead),
      sheet(4, 1, (u, v) => at(turn(u), edge(k, u) + 0.002 * (1 - v), 0.035 * v), 0x7d796e),
      // The foot stands out over the ring.
      sheet(4, 1, (u, v) => at(turn(u), 1, -0.07 * (1 - v)), 0x8a867b),
    )
    const broad = k % 3 === 0,
      w = broad ? 0.075 : 0.022,
      high = broad ? 0.04 : 0.03,
      a = turn(0)
    parts.push(
      sheet(
        5,
        12,
        (u, v) => {
          const t = 1 - 0.95 * v,
            i = Math.round(u * 5),
            o =
              ([-1, -0.8, -0.3, 0.3, 0.8, 1][i] * w * Math.min(1, 0.35 + t)) / (ball * Math.sin(t * end))
          return at(a + o, t, [-0.01, 0.65, 1, 1, 0.65, -0.01][i] * high + (t < lap ? 0.035 : 0))
        },
        (_x, y) => mix(broad ? 0xd9d5c9 : 0xb9b4a7, 0xa09b8f, noise(k * 3.7, y * 1.9)),
      ),
    )
  }
  return fuse(...parts)
}
// Panel in a frame on either side of the museum's name, pale like the wall and the letters
// (A45504S). Its carving can't be read at 23 pixels, so it is left plain.
const panel = () =>
  fuse(
    slab(0, -0.53, 0, 1.06, 1.06, 0.02, 0xc2b9a9),
    slab(0, -0.49, 0.004, 0.98, 0.98, 0.02, (x, y) => mix(0xc6bdae, 0xddd6ca, noise(x * 5, y * 5))),
  )
function contemporary() {
  domed(true)
  hedge(-musee.half - 0.95, 0, 0, 0.75, 1.15, 9.4)
  // Hedge, flowers and turf between the building and the avenue.
  group(musee.half, 0, 0, 0, () => {
    const { from, to, out, kerb } = border
    const mid = (from + to) / 2,
      long = to - from,
      inner = out - 0.45,
      wide = kerb - inner
    finish('plain', () => box(inner + wide / 2, 0, mid, wide, 0.05, long, 0x66743c))
    lawn(inner + wide / 2, mid, wide, long, 0.053)
    hedge(out, 0, mid, 0.8, 1.25, long)
    for (let z = from + 0.7; z < to - 0.3; z += 1.45)
      blooms(out + 1, 0.02, z, 1.0, 0.34, 1.35, [0xedeae3, 0xe0dacf])
    // One yew. The sight lines of A45504S and plate XLVIII cross there.
    planting('cone', out + 1.03, 0, -3.1, 1.05, 4.25, 1.05)
  })
}
// The eight-sided walls, cornice and lead dome that both houses share.
const plain = 0xeeece7
function domed(museum: boolean) {
  const { half, cut, string: line, soffit, top } = musee
  finish('plaster', () => {
    if (museum) {
      block(half - 0.02, cut, 0, 1.1, 0xdcd7cc, true)
      block(half, cut - 0.02, 1.1, line - 1.1, lime, true)
      block(half + 0.02, cut, line, soffit - line, lime, true)
      // Up here the cornice covers the wall, so its sides may reach the curve.
      block(half + 0.14, cut - 0.16, soffit, top - soffit, 0xefece5, true)
    } else {
      // The wall lies back between plain uprights. Over it a flat band, then a fascia
      // on a small fillet (A47177 and the front).
      block(half - 0.05, cut - 0.05, 0, line, 0xe4dfd4)
      block(half, cut, line, soffit - line, plain)
      block(half + 0.06, cut + 0.025, soffit - 0.16, 0.16, plain)
      block(half + 0.14, cut + 0.05, soffit, top - soffit, plain)
    }
  })
  if (museum) whole('musee-roof-hollow', () => cap(hollowed(-0.3), 0x6d685e), 0, top + 0.03, 0)
  else whole('musee-roof', () => cap(corners(7.3, 3.1), 0x6d685e), 0, top + 0.09, 0)
  if (museum) {
    finish('zinc', () => drum(0, top, 0, musee.dome + 0.28, 0.13, 0x6d685e, 40))
    whole('musee-dome', dome, 0, top + 0.1, 0)
  } else {
    finish('plaster', () => drum(lowDome.x, top, 0, lowDome.r - 0.16, lowDome.foot - top, lime, 64))
    whole('fontaine-dome', shell, lowDome.x, lowDome.foot, 0)
  }
  for (const [i, bearing] of [0, 90, 180, 270].entries())
    group(0, 0, 0, bearing, () => {
      const long = 2 * (half - cut)
      if (!museum) return plainSide(i === 1, i < 2)
      group(0, 0, half, 0, () => {
        finish('stone', () => {
          box(0, line - 0.02, 0.01, long, 0.035, 0.03, shadeline)
          box(0, 1.08, 0, long, 0.03, 0.02, shadeline)
          for (const s of both) box(s * (long / 2 - 0.62), 1.1, 0, 0.025, line - 1.12, 0.012, shadeline)
          for (let k = 0; k < 90; k++)
            box((k - 44.5) * (long / 90), soffit - 0.055, 0.04, 0.06, 0.055, 0.08, lime)
        })
        for (const s of both) whole('panel', panel, s * 2.78, 2.31, 0.03)
        whole('sue-et-mare', () => painted(solid(signs.museum(), -0.03, 0), 0xb3aa9a), 0, 0, 0.004)
      })
      // The return at either end of the wall stands a little proud of the hollow.
      finish('plaster', () => {
        const { ear } = musee
        for (const s of both) {
          for (const [y, Y, out, tone] of [
            [0, 1.1, -0.02, 0xdcd7cc],
            [1.1, line, 0, lime],
            [line, soffit, 0.02, lime],
          ])
            box(
              s * (long / 2 - 0.0575),
              y,
              half + (out - ear) / 2,
              0.205 + 2 * out,
              Y - y,
              ear + out,
              tone,
            )
          box(s * (long / 2 + 0.05), line - 0.02, half - ear / 2, 0.02, 0.035, ear + 0.02, shadeline)
          for (let k = 0; k < 7; k++)
            box(s * (long / 2 + 0.07), soffit - 0.055, half - 0.05 - k * 0.11, 0.08, 0.055, 0.06, lime)
        }
      })
      // The corner to the right of this wall. Both toward the avenue have doors
      // (plate XLVIII, A45504S). The two behind are assumed to match.
      group(0, 0, 0, 45, () => {
        group(0, 0, hollow.mid, 0, () => {
          finish('plaster', () => whole('musee-corner', corner))
          whole('musee-door', doorway)
        })
      })
    })
}
// Bronze doors in the hollow wall, over two steps that stand before it.
function doorway() {
  const w = 1.03,
    h = 3.44,
    th = 0.27
  const bronze = 0x7f6c48
  return fuse(
    slab(0, 0, 0.7, 3.54, 0.13, 1.9, 0xdfdad2),
    slab(0, 0.13, 0.5, 2 * w + 0.2, th - 0.13, 1.5, 0xe6e1da),
    slab(0, th, -0.16, 2 * w, h - th, 0.04, 0x15191a),
    // Both leaves are pale ribbed glass under a dark head. A45504S.
    ...both.map((s) => slab((s * w) / 2, th + 0.1, -0.13, w - 0.16, h - th - 0.5, 0.03, 0x7f8c93)),
    ...[-w + 0.05, -0.05, 0.05, w - 0.05].map((x) => slab(x, th, -0.1, 0.07, h - th, 0.07, bronze)),
    ...[th, h - 0.36, h - 0.07].map((y) => slab(0, y, -0.1, 2 * w, 0.07, 0.06, bronze)),
    slab(0.17, 1.2, -0.05, 0.03, 0.5, 0.05, 0xb0904f),
  )
}

// ------------------------------------------------------------ Maison Fontaine
// The same eight sides and size as the museum across the avenue, under a lower dome. The ministry's
// photograph 00158892 (340 pixels, link only) shows the front to the avenue: a plain
// raised middle with dark doors, a sunk panel left and right of it, a round lamp on each
// cut corner, clipped hedges with flowers before them and a slender cypress. Lines of
// black letters stood on both panels. They can't be read, so the panels are bare.
// A47177 shows the garden side. The other two sides are inferred to match that.
const front = { middle: 1.93, panel: 3.88, door: 1.115, head: 3.24, sill: 0.27, frame: 0.19, gap: 1.5 }
// In the frame of a side that faces +z.
function plainSide(entrance: boolean, lit: boolean) {
  const { half, cut, string: line, soffit } = musee
  const k = half - cut
  const pier = (from: number, to: number, top: number) =>
    box((from + to) / 2, 0, half - 0.03, to - from, top, 0.06, plain)
  finish('plaster', () => {
    for (const s of both) pier(Math.min(s * front.panel, s * k), Math.max(s * front.panel, s * k), line)
    if (entrance) {
      const { middle, door, head } = front
      for (const s of both)
        box((s * (middle + door)) / 2, 0, half + 0.01, middle - door, soffit - 0.05, 0.14, plain)
      box(0, head, half + 0.01, 2 * door, soffit - 0.05 - head, 0.14, plain)
    } else pier(-front.middle, front.middle, line)
    // The cut corner to the right, flush with the uprights.
    group(0, 0, 0, 45, () =>
      box(0, 0, (2 * half - cut) / Math.SQRT2 - 0.04, Math.SQRT2 * cut, line, 0.08, plain),
    )
  })
  if (entrance) whole('fontaine-door', fontaineDoor, 0, 0, half)
  if (lit)
    group(0, 0, 0, 45, () => whole('fontaine-lamp', cornerLamp, 0, 2.95, (2 * half - cut) / Math.SQRT2))
}
// Two glazed leaves under a fixed light with the name in it, in a moulded frame.
function fontaineDoor() {
  const { door: w, head: h, sill, frame } = front
  const metal = 0x34302a,
    glassy = (x: number, y: number) => mix(0x14171a, 0x23282b, noise(x * 1.7, y * 1.3 + 4))
  const light = 2.42
  return fuse(
    slab(0, 0, 0.02, 2 * w, sill, 0.3, 0xd9d2c4),
    ...both.map((s) => slab(s * (w + frame / 2), sill, 0.1, frame, h - sill, 0.05, 0xf4f0e6)),
    slab(0, h, 0.1, 2 * (w + frame), 0.16, 0.05, 0xf4f0e6),
    slab(0, h + 0.16, 0.12, 2 * (w + frame) + 0.12, 0.06, 0.1, 0xe9e4d8),
    slab(0, sill, -0.02, 2 * w, h - sill, 0.02, glassy),
    ...[-w + 0.035, -0.04, 0.04, w - 0.035].map((x) =>
      slab(x, sill, 0.01, 0.06, light - sill, 0.05, metal),
    ),
    ...[sill, light, h - 0.05].map((y) => slab(0, y, 0.012, 2 * w, 0.05, 0.05, metal)),
    ...both.map((s) => slab(s * 0.13, 1.1, 0.05, 0.03, 0.5, 0.04, 0x8d7a4c)),
    ...words('FONTAINE', 0, light + 0.24, 1.84, 0.35, 0.04, 0x8f9290).map((g) =>
      g.translate(0, 0, 0.006),
    ),
  )
}
// A shallow round lamp of dark metal. Its rim and pale middle are all that can be seen.
function cornerLamp() {
  const g = new T.LatheGeometry(
    [
      [0, 0.17],
      [0.09, 0.165],
      [0.15, 0.13],
      [0.17, 0.115],
      [0.21, 0.13],
      [0.24, 0.1],
      [0.24, 0.05],
      [0.17, 0],
    ]
      .map(([x, y]) => new T.Vector2(x, y))
      .reverse(),
    32,
  ).rotateX(Math.PI / 2)
  return fuse(painted(g, (x, y) => (Math.hypot(x, y) < 0.14 ? 0x6f6c63 : 0x2e2b27)))
}
function house() {
  domed(false)
  const { half } = musee
  // Hedges left and right of the way in. The flowers before them belong to the avenue (flowerBeds.ts).
  group(0, 0, 0, 90, () => {
    const { gap } = front,
      out = half + 1.15,
      kerb = half + 2.75
    for (const s of both) {
      const from = gap,
        to = 6.9,
        mid = (s * (from + to)) / 2
      hedge(mid, 0, out, to - from, 1.28, 0.75)
    }
    planting('cone', -4.65, 0, out + 0.35, 0.8, 4.2, 0.8)
    groundForm(
      'fontaine-path',
      () =>
        new T.PlaneGeometry(2.6, kerb - half)
          .rotateX(-Math.PI / 2)
          .translate(0, 0.045, (half + kerb) / 2),
      0xcbc4b8,
    )
  })
  // A hedge on the side of the gallery, as plan III draws it.
  hedge(half + 0.95, 0, 0, 0.75, 1.15, 7.4)
}

export function gardenPavilions(p: Place): boolean {
  if (p.ref === '10') {
    avenueLamp(lamps.east.x - p.x, lamps.east.z - p.z)
    group(lalique.x - p.x, 0, lalique.z - p.z, lalique.bearing, pavilionLalique)
  } else if (p.ref === '11') {
    avenueLamp(lamps.west.x - p.x, lamps.west.z - p.z)
    group(-p.x, 0, -p.z, 0, review)
  } else if (p.ref === '12') {
    house()
    group(-p.x, 0, -p.z, 0, greberGarden)
  } else if (p.ref === '13') {
    contemporary()
    group(-p.x, 0, -p.z, 0, museumGarden)
  } else return false
  return true
}

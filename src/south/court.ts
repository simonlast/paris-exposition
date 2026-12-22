import { chair } from '../life/index.ts'
import { grow, type Seedling } from '../bedding.ts'
import { heartBed } from '../flowerBeds.ts'
import { ledge, turfed } from '../gardens.ts'
import * as T from 'three'
import { ExtrudeGeometry, Path, Shape } from 'three'
import type { Place } from '../model.ts'
import { backedPane, beam, both, box, drum, group, oval, relief, sized } from '../kit.ts'
import { blooms, dice, ease, fuse, painted, planting, sheet, slab, turned, vase } from '../southKit.ts'
import { bronzes, braid, crafts, jar, niche, prism, stagger } from './courtArt.ts'
import { painting } from '../paintings.ts'
import { axis as middle, frames, front, range, yard } from './courtSites.ts'
import { gateLeaf } from './courtGate.ts'
import { courtSides } from './courtSides.ts'
import { lalique } from './lalique.ts'

// A dark leafy band that hangs over the face of its trough, with hardly a
// flower. A45486.
const trail = (y: number, long: number) =>
  ledge(0, y, -0.42, long, { depth: 0.7, rise: 0.5, drop: 1, flowers: 'salmon', bloom: 0.04 })

const plaster = 0xfaf4e8,
  shade = 0xeae1d0,
  pale = 0xfffaf0,
  tan = 0xb3a791,
  iron = 0x33312e,
  bulb = 0xfffdf4
const { axis } = front

function seat(x: number, y: number, z: number, bearing: number) {
  chair('slat', x, z, bearing + 180, y)
}
// Electric lamps along a cornice. Two rows, one standing and one hanging.
function lamps(x: number, y: number, z: number, run: number, pitch = 0.3, size = 1) {
  const n = Math.round(run / pitch)
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * run
    relief(
      'court-bulb',
      () =>
        vase(
          [
            [0.001, 0],
            [0.036, 0.03],
            [0.04, 0.06],
            [0.018, 0.12],
          ],
          6,
          0xffffff,
        ),
      u,
      y - 0.12 * size,
      z,
      size,
      size,
      size,
      bulb,
    )
  }
}
const fluted = () => {
  // Square pier with three soft flutes a side.
  const at = (u: number) => {
    const s = Math.floor(u * 4) % 4,
      t = (u * 4) % 1
    const x = (t - 0.5) * 0.96,
      d =
        0.5 -
        0.035 * Math.abs(Math.sin(t * Math.PI * 3)) ** 0.6 -
        0.05 * ease(0.44, 0.5, Math.abs(t - 0.5))
    const c = [1, 0, -1, 0][s],
      n = [0, 1, 0, -1][s]
    return [x * c + d * n, d * c - x * n]
  }
  return fuse(sheet(72, 1, (u, v) => [at(u % 1)[0], v, at(u % 1)[1]], 0xffffff))
}
function column(x: number, z: number, y: number, h: number, tone = plaster) {
  relief('court-pier', fluted, x, y, z, 0.46, h, 0.46, tone)
  box(x, y, z, 0.52, 0.16, 0.52, shade)
  box(x, y + h - 0.55, z, 0.53, 0.05, 0.53, shade)
  box(x, y + h - 0.16, z, 0.56, 0.16, 0.56, pale)
}
const oct = Math.PI / 8,
  arris = 1 / Math.cos(oct)
function shaft(x: number, y: number, z: number, r: number, h: number, tone: number, sides = 8) {
  const make = () =>
    prism(
      [
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      sides,
      0xffffff,
      Math.PI / sides,
    )
  relief('court-prism' + sides, make, x, y, z, r, h, r, tone)
}
function turret(x: number) {
  const { turretZ: z, turret: a, rim, cap, eave } = front
  shaft(x, 0, z, a * arris, eave - 0.9, plaster)
  shaft(x, 0, z, (a + 0.05) * arris, 0.62, tan)
  shaft(x, eave - 0.95, z, (a - 0.04) * arris, 1, shade)
  // Lampshade soffit with fine slats, fascia of three mouldings, plain cap.
  relief(
    'court-shade',
    () =>
      prism(
        [
          [a - 0.02, 0.36],
          [rim - 0.06, 0.58],
          [rim, 0.58],
          [rim, 0.68],
          [rim - 0.06, 0.7],
          [rim - 0.06, 0.76],
          [rim + 0.02, 0.8],
          [rim + 0.02, 0.88],
          [rim - 0.05, 0.93],
          [a, 1.02],
        ].map(([r, y]) => [r * arris, y] as [number, number]),
        8,
        0xffffff,
        oct,
      ),
    x,
    eave - 0.98,
    z,
    1,
    1,
    1,
    shade,
  )
  shaft(x, eave, z, (a + 0.02) * arris, cap - eave, plaster)
  shaft(x, cap - 0.05, z, (a + 0.045) * arris, 0.08, pale)
  for (let i = 0; i < 8; i++)
    group(x, 0, z, i * 45, () => {
      const w = 0.828 * a
      relief('court-stagger', stagger, 0, eave - 1.78, a + 0.01, w * 0.8, 1.2, 1, 0xffffff)
      for (const s of both) box(s * w * 0.46, eave - 1.9, a + 0.01, w * 0.09, 1.35, 0.05, plaster)
      box(0, eave - 1.92, a + 0.02, w * 1.02, 0.08, 0.09, shade)
      relief('court-braid', braid, 0, eave - 2.36, a + 0.01, w * 0.96, 0.36, 1, 0xffffff)
      const run = 0.828 * rim
      lamps(0, eave - 0.33, rim + 0.03, run, 0.2)
      for (let j = 0; j < 7; j++)
        oval(((j + 0.5) / 7 - 0.5) * run, eave - 0.03, rim - 0.06, 0.065, 0.08, 0.065, bulb)
      for (let j = 0; j < 11; j++) {
        const u = (j / 10 - 0.5) * 0.94
        beam(u * w, eave - 0.6, a + 0.03, u * run, eave - 0.42, rim - 0.05, 0.028, 0.035, 0xb7ab95)
      }
    })
}
const gate = () => {
  // Bronze grille: a border of glass squares, a lit panel and barred leaves.
  const W = 3.3,
    H = 5.4,
    parts = [slab(0, 0, -0.06, W, H, 0.04, 0x17191a)],
    metal = 0x2c2a27,
    lens = 0x8d9190
  const cell = W / 9
  for (let j = 0; j < 14; j++)
    for (const s of both) {
      const y = 0.08 + (j * (H - 0.1)) / 14
      parts.push(slab(s * (W / 2 - cell / 2), y + 0.05, 0.01, cell * 0.72, 0.25, 0.05, lens))
    }
  for (let i = 1; i < 8; i++)
    for (const y of [H - 0.36, 3.22, 2.86])
      parts.push(slab((i - 4) * cell, y, 0.01, cell * 0.66, 0.25, 0.05, lens))
  parts.push(slab(0, 3.95, 0.02, 1.7, 0.72, 0.04, 0x565e60))
  for (const y of [3.62, 4.78]) parts.push(slab(0, y, 0.02, 1.9, 0.2, 0.05, 0x24221f))
  for (const s of both) parts.push(slab(s * 1.02, 3.75, 0.02, 0.16, 1.1, 0.05, 0x3b3a37))
  for (const y of [2.78, 3.5, H - 0.42]) parts.push(slab(0, y, 0.02, W - 2 * cell, 0.045, 0.08, metal))
  for (let i = -9; i <= 9; i++)
    parts.push(slab(i * 0.132, 0.05, 0.03, i ? 0.03 : 0.08, 2.72, 0.05, 0x4a4742))
  for (const s of both) parts.push(slab(s * 0.6, 1.95, 0.05, 0.42, 0.42, 0.03, 0x6d6f6c))
  return fuse(...parts)
}
function doorway(x: number, seed: number) {
  const { wall: z, door: half, doorTop, lip, inner, outer, floor } = front
  const reach = (outer - inner) / 2,
    out = half + 0.42
  for (const s of both) {
    box(x + (s * (reach + out)) / 2, 0, z + 0.5, reach - out, lip, 1, plaster)
    // Three fluted steps into the opening.
    for (let i = 0; i < 4; i++) {
      const u = out - 0.055 - i * 0.105
      drum(x + s * u, floor, z + 0.16 + i * 0.17, 0.085, doorTop - floor, i % 2 ? shade : pale, 10)
      box(x + s * (u + 0.09), floor, z + 0.34 + i * 0.17, 0.2, doorTop - floor, 0.3, shade)
    }
  }
  box(x, doorTop, z + 0.5, out * 2, lip - doorTop, 1, plaster)
  box(x, doorTop - 0.02, z + 0.9, out * 2, 0.16, 0.9, shade)
  relief(
    'court-gate',
    gate,
    x,
    floor,
    z + 0.86,
    (2 * half) / 3.3,
    (doorTop - floor) / 5.4,
    1,
    0xffffff,
    180,
  )
  relief(
    'court-crafts' + seed,
    () => crafts(seed),
    x,
    6.236,
    z - 0.03,
    3.756 / 3.94,
    1.393 / 1.45,
    1,
    0xffffff,
    180,
  )
  // Lip, lamps and the flower trough above it.
  const run = reach * 2 - 2.2
  box(x, lip - 0.04, z - 0.1, run, 0.1, 0.72, shade)
  box(x, lip + 0.05, z - 0.14, run + 0.06, 0.08, 0.84, pale)
  group(x, 0, z - 0.5, 180, () => {
    lamps(0, lip - 0.02, 0, run, 0.26)
    trail(lip + 0.5, run - 0.3)
  })
  box(x, lip + 0.13, z + 0.34, run, 0.66, 0.5, shade)
  box(x, 0, 509.6, 5.6, floor, 1.6, 0xd5cbb8)
  // Steps up between the planters.
  for (let i = 0; i < 3; i++) box(x, 0, 507.95 + 0.2 * i, 5.6, 0.12 * (i + 1), 1.9 - 0.4 * i, 0xd5cbb8)
}
const bench = () => {
  const c = 0xffffff,
    parts = [slab(0, 0, 0.42, 1.72, 0.42, 0.75, 0xe0d8c8), slab(0, 0.42, 0.45, 1.7, 0.07, 0.8, c)]
  for (const s of both) {
    const p = new Shape()
    p.moveTo(-0.42, 0)
      .lineTo(0.42, 0)
      .lineTo(0.42, 0.62)
      .absarc(0.24, 0.62, 0.18, 0, Math.PI / 2, false)
      .lineTo(-0.42, 0.8)
      .closePath()
    const g = new ExtrudeGeometry(p, { depth: 0.24, bevelEnabled: false, curveSegments: 5 })
    g.rotateY(-Math.PI / 2).translate(s * 0.97 + 0.12, 0, 0.45)
    parts.push(painted(g, c))
  }
  // Fish-scale carving on the back.
  parts.push(
    sheet(
      40,
      12,
      (u, v) => {
        const a = (u * 7 + (Math.floor(v * 4) % 2) / 2) % 1,
          b = (v * 4) % 1
        return [(u - 0.5) * 1.3, 0.55 + v * 0.42, 0.05 + 0.03 * Math.abs(Math.hypot(a - 0.5, b) - 0.35)]
      },
      0xd9d0bf,
    ),
  )
  return fuse(...parts)
}
function planter(x: number) {
  // Front face and corners measured on A45561S.
  const front = 507.4,
    back = 509.7,
    z = (front + back) / 2,
    d = back - front
  box(x, 0, z, 2.74, 1, d, 0xbdb5a5)
  box(x, 0.98, z, 2.78, 0.1, d + 0.04, 0xcfc7b7)
  box(x, 1.05, z, 2.46, 0.04, d - 0.3, 0x4b3d2c)
  relief('court-bench', bench, x, 0, front, 0.98, 0.92, 1, 0xd9d2c4, 180)
  // Clipped tight, about a metre wide and two high over the kerb (A45486).
  planting('cone', x, 1.02, front + 0.85, 1, 2, 0.98)
  const petals = [0xd9714c, 0xcf5f3d, 0xb9c49a, 0x9fae80]
  for (const s of both) blooms(x + s * 0.82, 1.06, front + 0.95, 0.9, 0.42, 1.2, petals)
  blooms(x, 1.06, front + 0.42, 2.4, 0.4, 0.6, petals)
}
function peristyle() {
  const { columnZ: z, pairs, pilaster, head, floor } = front
  const half = pilaster + 0.5
  // Wide pale paving, a stair along the whole front.
  box(axis, 0, (526.4 + 510.1) / 2, 2 * half, floor, 526.4 - 510.1, 0xa39884)
  for (let i = 0; i < 3; i++) box(axis, 0, 509.95 - 0.42 * i, 2 * half, 0.3 - 0.1 * i, 0.44, 0xd5cbb8)
  // One row of paired columns. Behind them the hall is dark, with a wide view
  // through to the court between two solid cabinets.
  box(axis, head, z, 2 * half, 0.7, 0.62, plaster)
  for (const s of both) {
    for (const x of pairs) column(axis + s * x, z, floor, head - floor)
    box(axis + s * (pilaster + 0.1), floor, z, 0.95, head - floor, 0.5, plaster)
    box(axis + s * (pilaster - 0.42), floor, z, 0.14, head - floor, 0.42, shade)
    for (const [c, w] of [
      [4.9, 3.1],
      [15.3, 3],
    ]) {
      box(axis + s * c, floor, 523, w, head - floor, 7.6, 0x564a3c)
      box(axis + s * c, floor, 523, w + 0.06, 1.1, 7.66, 0x3c3229)
      box(axis + s * c, floor + 1.1, 523, w + 0.1, 0.07, 7.7, 0x86734f)
      box(axis + s * c, head - 0.25, 523, w + 0.12, 0.12, 7.72, 0x7b6d58)
      // Framed cases sunk in the face toward the avenue.
      box(axis + s * c, floor + 1.35, 519.17, w * 0.72, 2.2, 0.08, 0x7a6748)
      backedPane(axis + s * c, floor + 1.43, 519.14, w * 0.66, 2.04, 0.08, 0x30353a)
      box(axis + s * c, floor, 526.85, w + 0.1, head - floor, 0.12, 0xcfc4b0)
    }
  }
  box(axis, head - 0.1, 526.6, 2 * half, 0.8, 0.62, 0xd3c8b4)
  box(axis, 5.7, 518.6, 2 * half, 0.16, 15.4, 0x5f5649)
  for (const x of [...pairs, 9])
    for (const s of both) box(axis + s * x, head + 0.16, 519, 0.4, 0.46, 15.5, 0x6d6454)
  for (let k = 0; k < 5; k++) box(axis, head + 0.3, 516.2 + k * 1.4, 2 * half, 0.3, 0.22, 0x665d4e)
  // End walls: a brown dado under ochre plaster, and a pair of closed doors.
  for (const s of both) {
    const x = axis + s * (half + 0.02)
    box(x, floor, 519.4, 0.2, 5.2, 15.6, 0x5d5142)
    box(x - s * 0.1, floor, 519.4, 0.12, 1.15, 15.6, 0x43382d)
    box(x - s * 0.13, floor + 1.15, 519.4, 0.1, 0.07, 15.6, 0x7c6a49)
    for (const v of [515.6, 519, 522.4]) box(x - s * 0.12, floor + 1.6, v, 0.06, 2.6, 2.3, 0x3a322a)
  }
  // Entablature, lamps, trough and trailing plants.
  box(axis, head + 0.7, z - 0.3, 2 * half - 0.2, 0.09, 1.9, shade)
  box(axis, head + 0.79, z - 0.36, 2 * half - 0.2, 0.1, 2.05, pale)
  group(axis, 0, z - 1.36, 180, () => {
    lamps(0, head + 0.7, 0, 2 * half - 0.4, 0.27)
    trail(head + 1.2, 2 * half - 0.9)
  })
  box(axis, head + 0.86, z - 0.2, 2 * half - 0.4, 0.5, 0.8, 0xc9c0b0)
  // The hall roof stands back behind the trough.
  // The roofs of the Invalides show over it in A45486, which fixes its height.
  box(axis, 6, 520.6, 2 * half, 1.87, 12.9, plaster)
  box(axis, 7.79, 520.6, 2 * half + 0.04, 0.12, 13.4, shade)
  box(axis, 7.9, 520.6, 2 * half + 0.1, 0.09, 13.6, pale)
  group(axis, 0, 513.8, 180, () => lamps(0, 7.83, 0, 2 * half, 0.4))
  for (const x of pairs)
    for (const s of both) {
      box(axis + s * x, 7.97, 520.6, 0.42, 0.42, 12.4, shade)
      box(axis + s * x, 8.37, 520.6, 0.24, 0.12, 11.6, pale)
    }
}
// The ceiling of the canopy. Beams and lip were measured on A46172S along the ribs
// of two piers. Next to the wall, A47125S, A47127S and A47131S together give a
// carved cornice that leans out to `cove`, a narrow face, and then a ceiling almost
// flat to a rounded beam at `rail`. It runs on to a second at `brow` and ends in a
// plain strip at the lip.
const cove = 0.52,
  rail = 3.2,
  brow = 4.45
const ceiling = (z: number) =>
  z < rail ? 5.95 + 0.026 * (z - cove) : z < brow ? 6.02 + 0.19 * (z - rail) : 6.257 + 0.42 * (z - brow)
const rib = () => {
  // One bracket, bowed near the wall and straight from the first beam on.
  const p = new Shape()
  const under = (z: number) => 5.86 + 0.18 * (z - rail) - 0.36 * (1 - ease(0, 2.9, z)) ** 1.5
  p.moveTo(0, under(0))
  for (let i = 1; i <= 20; i++) p.lineTo((i / 20) * brow, under((i / 20) * brow))
  for (const z of [brow, rail, 0]) p.lineTo(z, ceiling(z) + 0.05)
  p.closePath()
  const g = new ExtrudeGeometry(p, {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
  })
  g.rotateY(-Math.PI / 2).translate(0.1, 0, 0)
  return painted(g, 0xffffff)
}
// Flat panels between the ribs and the two beams. Every panel has two fine
// mouldings round it. `run` is the length of the wall, `at` the piers along it.
function coffers(run: number, at: number[]) {
  const { canopy } = yard,
    half = (z: number) => run / 2 + yard.cut - z
  const cloth = (from: number, to: number) =>
    sheet(
      24,
      3,
      (u, v) => {
        const z = from + v * (to - from)
        return [(2 * u - 1) * half(z), ceiling(z), z]
      },
      (x, _, z) => (Math.sin(x * 9.1 + z * 4) * Math.sin(x * 2.3 - z * 7) > 0.7 ? 0xf8f2e6 : 0xfffaf0),
    )
  const parts = [cloth(cove, rail), cloth(rail, brow), cloth(brow, canopy)]
  // A bar along the run, resting on the slope at depth z.
  const bar = (x0: number, x1: number, z: number, w: number, h: number, tone: number, sink = 0) => {
    const g = slab((x0 + x1) / 2, ceiling(z) - h + sink, z, x1 - x0, h, w, tone)
    return g
  }
  // And one across it, from z0 to z1.
  const cross = (x: number, z0: number, z1: number, w: number, h: number, tone: number) => {
    const long = Math.hypot(z1 - z0, ceiling(z1) - ceiling(z0)),
      g = slab(0, -h, 0, w, h, long, tone)
    return g
      .rotateX(-Math.atan2(ceiling(z1) - ceiling(z0), z1 - z0))
      .translate(x, (ceiling(z0) + ceiling(z1)) / 2, (z0 + z1) / 2)
  }
  parts.push(
    bar(-half(rail), half(rail), rail, 0.22, 0.17, 0xf6efe1),
    bar(-half(brow) + 0.05, half(brow) - 0.05, brow, 0.16, 0.1, 0xf6efe1),
    bar(-half(brow + 0.1), half(brow + 0.1), brow + 0.1, 0.03, 0.05, 0xc9bfa9),
  )
  const edges = [-half(0) + 0.35, ...at.flatMap((c) => [c - 0.83, c + 0.83]), half(0) - 0.35].sort(
    (p, q) => p - q,
  )
  for (let i = 0; i + 1 < edges.length; i++)
    for (const [near, far] of [
      [cove, rail - 0.11],
      [rail + 0.11, brow - 0.08],
    ]) {
      const left = edges[i] + 0.12,
        right = edges[i + 1] - 0.12
      for (const [inset, w, h, tone] of [
        [0.11, 0.05, 0.03, 0xe2d8c4],
        [0.24, 0.028, 0.018, 0xd2c7b0],
      ]) {
        const z0 = near + inset,
          z1 = far - inset,
          x0 = Math.max(left + inset, -half(z1)),
          x1 = Math.min(right - inset, half(z1))
        if (x1 - x0 < 0.3 || z1 - z0 < 0.2) continue
        parts.push(
          bar(x0, x1, z0, w, h, tone),
          bar(x0, x1, z1, w, h, tone),
          cross(x0, z0, z1, w, h, tone),
          cross(x1, z0, z1, w, h, tone),
        )
      }
    }
  // The cornice in section, from the head of the paintings to the ceiling.
  const section = [
    [0.03, 5.5],
    [0.03, 5.64],
    [0.05, 5.645],
    [0.065, 5.665],
    [0.05, 5.685],
    [0.085, 5.69],
    [0.095, 5.71],
    [0.09, 5.722],
    [0.12, 5.735],
    [0.5, 5.885],
    [cove, 5.89],
    [cove, 5.955],
  ]
  for (let i = 0; i + 1 < section.length; i++) {
    const [z0, y0] = section[i],
      [z1, y1] = section[i + 1]
    parts.push(
      sheet(
        2,
        1,
        (u, v) => {
          const z = z0 + v * (z1 - z0)
          return [(2 * u - 1) * half(z), y0 + v * (y1 - y0), z]
        },
        () => 0xfdf8ec,
      ),
    )
  }
  return fuse(...parts)
}
// One repeat of the carving on the cornice: three roses, and between the clusters a
// bud with crossed blades. It is the mean of thirty repeats in A47127S, A47131S and
// A47169S, which lifts it out of the grain. The turns inside a rose are seen in only a
// few of them, so their number is inferred. x along the wall, y up the slope.
const rosette = { step: 0.585, rise: 0.4 }
const roses = () => {
  const { step, rise } = rosette
  const blade = (x: number, y: number, a: [number, number], b: [number, number], w: number) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      long = Math.hypot(dx, dy),
      t = ((x - a[0]) * dx + (y - a[1]) * dy) / long ** 2,
      off = Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / long,
      wide = w * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))
    return off < wide ? 0.012 * (1 - (off / wide) ** 2) + 0.005 * Math.min(1, off / 0.01) : 0
  }
  const rose = (x: number, y: number, r: number) => {
    const q = Math.hypot(x, y) / r
    if (q > 1) return 0
    const turn = Math.sin(6.2832 * (2.6 * q - Math.atan2(y, x) / 6.2832))
    return 0.024 * Math.sqrt(1 - q ** 4) + 0.0045 * turn * (1 - q ** 3)
  }
  const high = (u: number, y: number) => {
    // The cluster stands in the middle of the piece, half a bud at either end.
    const x = Math.abs(u),
      e = x - step / 2
    const cluster = Math.max(
      rose(u + 0.092, y + 0.08, 0.098),
      rose(u - 0.092, y + 0.08, 0.098),
      rose(u, y - 0.078, 0.104),
    )
    const bud = Math.max(0, 1 - Math.abs(e) / 0.066 - Math.abs(y + 0.055) / 0.075)
    return Math.max(
      cluster,
      0.02 * Math.min(1, bud * 3) -
        (Math.abs(y + 0.03 + 0.9 * Math.abs(e)) < 0.008 && bud > 0.1 ? 0.007 : 0),
      blade(e, y, [0.03, -0.13], [-0.13, 0.15], 0.02),
      blade(-e, y, [0.03, -0.13], [-0.13, 0.15], 0.02),
      blade(e, y, [0.0, -0.02], [-0.07, 0.165], 0.022),
      blade(-e, y, [0.0, -0.02], [-0.07, 0.165], 0.022),
    )
  }
  // Up the slope of the cornice, facing down and out.
  const long = Math.hypot(0.38, 0.15),
    c = 0.38 / long,
    q = 0.15 / long
  return sheet(
    46,
    32,
    (u, v) => {
      const x = (u - 0.5) * step,
        y = (v - 0.5) * rise,
        h = high(x, y) + 0.001
      return [x, 5.81 + y * q - h * c, 0.31 + y * c + h * q]
    },
    (x, y, z) => (high(x, (z - 0.31) * c + (y - 5.81) * q) > 0.003 ? 0xfffaf0 : 0xeee6d5),
  )
}
// One side of the cloister in its own frame: wall along x, court toward +z.
// The side toward the avenue has the same piers with nothing between them.
function cloister(run: number, murals: string[], key: string) {
  const { canopy } = yard,
    open = !murals[0]
  if (!open) {
    box(0, 0.4, 0.02, run, 1.56, 0.12, 0xe4dccb)
    box(0, 1.92, 0.05, run, 0.08, 0.2, shade)
  }
  box(0, open ? 5.6 : 0.4, -0.12, run, open ? 1 : 6.2, 0.2, shade)
  const spots = Array.from({ length: murals.length + 1 }, (_, i) =>
    // The open side keeps clear of the photographer's place in A46172S.
    open && i % 3 ? (i * 2 - 3) * yard.pier : -run / 2 + 2.09 / 2 + (i * (run - 2.09)) / murals.length,
  )
  // Mitred at the corners where the two canopies meet.
  relief('court-ceiling' + (open ? 'N' : ''), () => coffers(run, spots), 0, 0, 0, 1, 1, 1, 0xfffdf9)
  const clusters = Math.floor((run + 2 * yard.cut - 1) / rosette.step)
  for (let i = 0; i < clusters; i++)
    relief('court-roses', roses, (i - (clusters - 1) / 2) * rosette.step, 0, 0, 1, 1, 1, 0xfffdf9)
  relief(
    'court-lip' + key,
    () => {
      const l = run / 2 + yard.cut - canopy,
        r = run / 2 + yard.cut - canopy,
        mid = (r - l) / 2
      return fuse(
        slab(mid, 6.5, canopy, l + r, 0.12, 0.16, 0xe8decb),
        slab(mid, 6.62, canopy + 0.03, l + r, 0.2, 0.24, 0xffffff),
        slab(mid, 6.82, canopy + 0.08, l + r, 0.07, 0.36, 0xffffff),
      )
    },
    0,
    0,
    0,
    1,
    1,
    1,
    pale,
  )
  const span = run + 2 * (yard.cut - canopy)
  lamps(0, 6.52, canopy + 0.02, span, 0.2, 0.55)
  // Flat canopy roof, and a blind attic standing just behind the wall line.
  const l = run / 2 + yard.cut + 0.6,
    r = run / 2 + yard.cut + 0.6,
    mid = (r - l) / 2
  box(mid, 6.68, canopy / 2 - 0.4, l + r, 0.1, canopy + 0.4, plaster)
  box(mid, 6.3, -0.76, l + r, 2.6, 0.5, plaster)
  box(mid, 8.88, -0.74, l + r, 0.12, 0.62, shade)
  const piers = murals.length + 1,
    pier = 2.09,
    w = (run - piers * pier) / murals.length
  let x = -run / 2
  for (let i = 0; i < piers; i++) {
    const c = spots[i]
    relief('court-niche', niche, c, 0.4, 0, pier / 1.9, 0.97, 1, 0xffffff)
    for (const s of both) relief('court-rib', rib, c + s * 0.83, 0, 0.02, 1, 1, 1, 0xfbf5ea)
    box(c, 0.4, 0.5, 0.95, 0.12, 0.8, 0xe5dccb)
    box(c, 0.5, 0.42, 0.5, 2.14, 0.44, pale)
    relief('court-bronze' + (i % 2), bronzes[i % 2], c, 2.69, 0.4, 1, 1, 1, 0x4a4238, i * 24 - 30)
    x += pier
    if (open) box(c, 0.4, -0.2, 0.9, 5.3, 0.5, plaster)
    const m = murals[i]
    if (!m) {
      x += w
      continue
    }
    const q = x + w / 2,
      half = w / 2 - 0.05
    // Oil on canvas, glued to the wall, with its patterned border.
    painting(
      m,
      [
        [-half, 0],
        [half, 0],
        [half, 3.57],
        [-half, 3.57],
      ],
      q,
      1.96,
      0.035,
      { tone: 0x8d8371, oil: true },
    )
    // Bronze rail with a lower bar, turned ends and thin posts.
    for (const [y, z] of [
      [1.9, 1],
      [1.52, 1],
    ] as const)
      box(q, y, z, w, 0.045, 0.045, iron)
    for (const s of both) oval(q + (s * w) / 2, 1.9, 1, 0.11, 0.11, 0.11, iron)
    // Four posts, as in the straight views of each panel (A47127S, A47131S).
    for (const u of [-0.5, -1 / 6, 1 / 6, 0.5]) drum(q + u * w, 0.4, 1, 0.024, 1.55, iron, 6)
    x += w
  }
}
const flat = (points: [number, number][], h: number, tone: number) => {
  const g = new ExtrudeGeometry(
    new Shape(points.map(([x, y]) => new Shape().moveTo(x, y).currentPoint.clone())),
    { depth: h, bevelEnabled: false },
  )
  g.rotateX(-Math.PI / 2)
  return painted(g, tone)
}
// The hedges of the court are dark, glossy and loosely cut, with single leaves
// standing off the outline (A46166S, A47172), so they are cherry laurel and not box.
function laurel(x: number, z: number, w: number, d: number) {
  const roll = dice(Math.round(x * 71 + z * 13)),
    foot = 0.1,
    h = 0.98
  box(x, foot, z, w - 0.16, h - 0.1, d - 0.16, 0x10150b)
  const tufts: Seedling[] = []
  const put = (u: number, y: number, v: number, nx: number, ny: number, nz: number) => {
    // The cut wanders by a few centimetres along the hedge.
    const swell = 0.035 * Math.sin(u * 2.7 + v * 1.9) + 0.03 * Math.sin(u * 6.1 - v * 4.3 + y * 5)
    tufts.push({
      x: x + u + nx * (swell - 0.05),
      y: foot + y + ny * (swell - 0.05),
      z: z + v + nz * (swell - 0.05),
      size: 0.85 + 0.35 * roll(),
      height: 0.75 + 0.55 * roll() + (roll() < 0.06 ? 0.45 : 0),
      turn: roll() * 6.3,
      tilt: new T.Vector3(
        nx + 0.6 * (roll() - 0.5),
        ny + 0.7 + 0.2 * roll(),
        nz + 0.6 * (roll() - 0.5),
      ).normalize(),
      shade: Math.min(0.8, 0.42 + 0.3 * (1 - y / h) + 0.25 * roll() ** 2),
    })
  }
  const dense = 52
  for (let i = 0; i < w * d * dense; i++) put((roll() - 0.5) * w, h, (roll() - 0.5) * d, 0, 1, 0)
  for (const s of both) {
    for (let i = 0; i < w * h * dense; i++) put((roll() - 0.5) * w, roll() * h, (s * d) / 2, 0, 0, s)
    for (let i = 0; i < d * h * dense; i++) put((s * w) / 2, roll() * h, (roll() - 0.5) * d, s, 0, 0)
  }
  grow('laurelSprig', tufts)
}
// One side of the pool's rim, laid in small stones: rows of blue drops in white
// outlines on ochre, grey and pale green, then a gilt line and a white zigzag a
// step lower. Drawn from A47125S and A47122S at full size.
function mosaic(seed: number) {
  const roll = dice(seed * 77 + 41),
    t = Math.tan(oct),
    [inner, step, outer] = [2.73, 2.81, 3.16],
    ground = [0xb7ab82, 0xc9c19e, 0xa9b4a8, 0xd6d2bf, 0x9aa9ad, 0xbfae7c, 0xc4c3b0]
  const lift = (r: number) => (r < step ? -0.1 : -0.062 + ((r - step) / (outer - step)) * 0.115)
  // [distance from the middle, half length, half width, shift] of every row.
  const rows = [
    [3.135, 0.045, 0.055, 0.5],
    [3.05, 0.056, 0.05, 0],
    [2.985, 0.034, 0.028, 0.5],
    [2.925, 0.026, 0.044, 0],
    [2.865, 0.02, 0.042, 0.5],
  ]
  const pitch = 0.2
  const drops = (x: number, r: number) => {
    let near = 9
    for (const [at, long, wide, shift] of rows) {
      const u = (x / pitch + shift + 100) % 1,
        dx = (u - 0.5) * pitch,
        d = (r - at) / long
      // Broad toward the edge of the pool, pointed toward the water.
      const w = wide * (d > 0 ? 1 : 1 + 0.55 * d)
      near = Math.min(near, Math.hypot(d, dx / Math.max(0.004, w)))
    }
    return near
  }
  const paint = (x: number, r: number) => {
    if (r < inner + 0.008) return 0x73839a
    if (r < step - 0.012) {
      const k = Math.abs(((((x / 0.052) % 1) + 1) % 1) - 0.5) * 2
      return k > (r - inner - 0.008) / (step - inner - 0.02) ? 0x71819b : 0xe4e1d2
    }
    if (r < step + 0.012) return 0xa39268
    if (r > outer - 0.014) return 0x3e4658
    const d = drops(x, r)
    if (d < 0.78) return roll() < 0.5 ? 0x64748f : 0x7383a0
    if (d < 1.2) return 0xe9e6d8
    // Loose arcs of one colour run round the drops.
    return ground[Math.floor(d * 5 + 1.6 * roll()) % ground.length]
  }
  const n = 210,
    m = 34
  const level = (v: number) => inner + v * (outer - inner)
  return sheet(
    n,
    m,
    (u, v) => {
      const r = level(v)
      return [(u - 0.5) * 2 * r * t, lift(r), r]
    },
    (x, _, z) => paint(x, z),
    true,
  )
}
// Narrow brown stones laid in rows inside the hedges, with a broad pale band
// round the pool. A47125S.
function paving() {
  const roll = dice(471),
    parts: T.BufferGeometry[] = [],
    reach = yard.hedge - 0.32,
    long = 0.62,
    deep = 0.24
  for (let j = 0; j < (2 * reach) / deep; j++) {
    const v = -reach + (j + 0.5) * deep,
      push = roll()
    for (let i = -1; i < (2 * reach) / long; i++) {
      const u = -reach + (i + 0.5 + push) * long
      if (Math.abs(u) > reach - long / 2) continue
      if (Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * Math.SQRT1_2) < 3.5) continue
      const g = slab(
        u,
        0,
        v,
        long - 0.008,
        0.016 + 0.004 * roll(),
        deep - 0.008,
        [0xa08d74, 0x94826b, 0xab987d, 0x9a866a, 0x8d7c67][Math.floor(roll() * 5)],
      )
      parts.push(g)
    }
  }
  parts.push(
    turned(
      [
        [3.6 / Math.cos(oct), 0.03],
        [3.1 / Math.cos(oct), 0.03],
      ],
      8,
      0xe6decd,
      oct,
    ),
    turned(
      [
        [3.6 / Math.cos(oct), 0],
        [3.6 / Math.cos(oct), 0.03],
      ],
      8,
      0xe6decd,
      oct,
    ),
  )
  return fuse(...parts)
}
// Read from A46172S, where one stands 8 m from the camera: a hexagonal pillar
// with a carved band, a capital of dark glazed heads, a broad hexagonal tray cut
// with scales round its rim, and a smooth dome with a beaded foot and a knob.
function tray() {
  const hex = Math.PI / 6,
    flat = Math.cos(hex)
  const six = (points: [number, number][], tone: number) => prism(points, 6, tone, hex)
  const parts = [
    six(
      [
        [0.43, 0],
        [0.43, 0.42],
        [0.37, 0.46],
      ],
      0xe4d9c5,
    ),
    six(
      [
        [0.37, 0.46],
        [0.37, 1.46],
        [0, 1.461],
      ],
      0xe9dfcc,
    ),
    // Under the tray, sloping out to the rim.
    six(
      [
        [0.42, 1.66],
        [0.5, 1.68],
        [1.0, 1.82],
        [1.04, 1.86],
        [1.04, 2.07],
        [1.0, 2.1],
        [0, 2.105],
      ],
      0xece3d2,
    ),
    turned(
      [
        [0.3, 1.44],
        [0.24, 1.55],
        [0.3, 1.67],
      ],
      12,
      0x4a4238,
    ),
    vase(
      [
        [0.47, 2.1],
        [0.47, 2.125],
        [0.42, 2.14],
        [0.4, 2.2],
        [0.355, 2.29],
        [0.27, 2.37],
        [0.16, 2.42],
        [0.07, 2.435],
        [0.055, 2.45],
        [0.085, 2.47],
        [0.085, 2.49],
        [0.04, 2.51],
        [0.045, 2.545],
        [0.06, 2.57],
        [0.045, 2.6],
        [0.001, 2.615],
      ],
      32,
      0xb3a893,
    ),
  ]
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2
    parts.push(
      painted(
        new T.SphereGeometry(0.018, 5, 4).translate(0.465 * Math.sin(a), 2.135, 0.465 * Math.cos(a)),
        0xbab09b,
      ),
    )
  }
  // Glazed heads under the tray, each a fluted bulb with a pale brow.
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI / 3) + hex
    parts.push(
      vase(
        [
          [0.05, 0],
          [0.085, 0.03],
          [0.1, 0.09],
          [0.08, 0.16],
          [0.1, 0.2],
          [0.02, 0.21],
        ],
        10,
        (x, y) => (y > 0.15 || Math.sin(Math.atan2(x, 0.05) * 9 + y * 30) > 0.75 ? 0xb9ac92 : 0x2d2620),
      ).translate(0.29 * Math.sin(a), 1.45, 0.29 * Math.cos(a)),
    )
  }
  // Scales on the rim, and the same band cut round the head of the pillar.
  const scales = (r: number, y: number, rows: number, high: number, n: number) => {
    const side = (2 * r * Math.tan(hex)) / 1,
      apothem = r
    for (let f = 0; f < 6; f++)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const w = side / n,
            x = (i + 0.5 + 0.5 * (j % 2) - n / 2) * w
          if (Math.abs(x) > side / 2 - w * 0.4) continue
          parts.push(
            painted(
              new T.CylinderGeometry(w * 0.5, w * 0.56, 0.02, 9, 1, false, 0, Math.PI)
                .rotateX(Math.PI / 2)
                .rotateZ(-Math.PI / 2)
                .scale(1, high / (w * 0.6), 1)
                .translate(x, y + (rows - 1 - j) * high + high, apothem + 0.004 * (j % 2))
                .rotateY(f * (Math.PI / 3)),
              j % 2 ? 0xe6dcc8 : 0xf0e8d8,
            ),
          )
        }
  }
  scales(1.04 * flat, 1.87, 3, 0.062, 8)
  scales(0.37 * flat, 1.24, 2, 0.05, 4)
  return fuse(...parts)
}
// The basin at its foot, in the frame where the hedge corner lies at -x, -z.
function pool() {
  const rim = 0.2,
    parts: T.BufferGeometry[] = []
  const plate = (outline: [number, number][], holes: [number, number][][]) => {
    const p = new Shape()
    outline.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z)))
    p.closePath()
    for (const h of holes) {
      const q = new Path()
      h.forEach(([x, z], i) => (i ? q.lineTo(x, -z) : q.moveTo(x, -z)))
      q.closePath()
      p.holes.push(q)
    }
    const g = new ExtrudeGeometry(p, {
      depth: rim - 0.015,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelOffset: -0.015,
      bevelSegments: 1,
    })
    return painted(g.rotateX(-Math.PI / 2), (x, _y, z) =>
      Math.sin(x * 23) * Math.sin(z * 19) > 0.55 ? 0xe2d7c2 : 0xeee6d6,
    )
  }
  const hole: [number, number][] = [
    [-1.55, -0.62],
    [-2.0, -0.62],
    [-2.42, -0.28],
    [-2.42, 0.02],
    [-1.55, 0.02],
  ]
  const round: [number, number][] = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + (i * Math.PI) / 4
    return [0.84 * Math.cos(a), 0.84 * Math.sin(a)]
  })
  const bend: [number, number][] = [
    [-1.2, -1.0],
    [-1.0, -1.2],
  ]
  parts.push(
    plate(
      [
        [-2.9, 0.42],
        [-2.9, -0.55],
        [-2.45, -1.0],
        ...bend,
        [-1.0, -2.45],
        [-0.55, -2.9],
        [0.42, -2.9],
        [0.42, -1.05],
        [0.95, -0.55],
        [0.95, 0.45],
        [0.45, 0.95],
        [-0.55, 0.95],
        [-1.05, 0.42],
      ],
      [hole, hole.map(([x, z]) => [z, x] as [number, number]), round],
    ),
  )
  return fuse(...parts)
}
const poolWater = () => {
  const g = fuse(
    slab(-1.98, 0, -0.3, 1, 0.09, 0.75, 0xffffff),
    slab(-0.3, 0, -1.98, 0.75, 0.09, 1, 0xffffff),
    slab(0, 0, 0, 1.7, 0.09, 1.7, 0xffffff),
  )
  g.name = 'glazed-water court'
  return g
}
function garden() {
  const { centre: z, half } = yard,
    inside = yard.hedge - 0.3
  // The basin is sunk through the garden floor, so the slab leaves it open.
  const hole = 3.35,
    ground = 0xc3ad8d
  for (const t of both) {
    box(axis + (t * (inside + hole)) / 2, 0, z, inside - hole, 0.28, 2 * inside, ground)
    box(axis, 0, z + (t * (inside + hole)) / 2, 2 * hole, 0.28, inside - hole, ground)
  }
  relief(
    'court-well',
    () => {
      const p = new Shape()
      p.moveTo(-hole, -hole).lineTo(hole, -hole).lineTo(hole, hole).lineTo(-hole, hole).closePath()
      const q = new Path()
      for (let i = 0; i < 8; i++) {
        const c = 3.37 * Math.cos(oct * (2 * i + 1)),
          d = 3.37 * Math.sin(oct * (2 * i + 1))
        if (i) q.lineTo(c, d)
        else q.moveTo(c, d)
      }
      q.closePath()
      p.holes.push(q)
      const g = new ExtrudeGeometry(p, { depth: 0.28, bevelEnabled: false })
      return painted(g.rotateX(-Math.PI / 2), ground)
    },
    axis,
    0,
    z,
    1,
    1,
    1,
    0xffffff,
  )
  // Three long shallow steps go down from the walk to a strip round the hedges.
  // A46172S gives their edges and shows the pillars standing on that strip.
  const cream = [0xe9dfcc, 0xe3d8c3, 0xeee5d4, 0xddd1bb, 0xe6dbc7]
  const ring = (inner: number, outer: number, top: number, wide: number, long: number) => {
    for (const s of both)
      for (const along of [true, false]) {
        const reach = along ? outer : inner,
          n = Math.round((2 * reach) / long),
          m = Math.max(1, Math.round((outer - inner) / wide)),
          d = (outer - inner) / m
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const u = ((i + 0.5) / n - 0.5) * 2 * reach,
              v = s * (inner + (j + 0.5) * d),
              l = (2 * reach) / n
            box(
              axis + (along ? u : v),
              0,
              z + (along ? v : u),
              (along ? l : d) - 0.003,
              top - 0.0025 * ((i * 5 + j * 3) % 4),
              (along ? d : l) - 0.003,
              cream[(i * 7 + j * 3 + (along ? 2 : 0) + (s > 0 ? 1 : 0)) % 5],
            )
          }
      }
  }
  ring(yard.steps[2], half + 0.05, 0.4, 1.1, 1.65)
  ring(yard.steps[1], yard.steps[2] + 0.02, 0.3, 1, 1.9)
  ring(yard.steps[0], yard.steps[1] + 0.02, 0.2, 1, 1.9)
  ring(yard.hedge - 0.32, yard.steps[0] + 0.02, yard.strip, 0.7, 1.1)
  const edge = yard.hedge
  relief('court-paving', paving, axis, 0.28, z, 1, 1, 1, 0xffffff)
  // The garden's floor runs on under the gates to a pale sill. A47172.
  const sill = [inside, yard.hedge + yard.sill]
  for (const s of both)
    for (const along of [true, false]) {
      const at = (s * (sill[0] + sill[1])) / 2,
        deep = sill[1] - sill[0],
        wide = 2 * yard.gate + 0.4
      box(
        axis + (along ? 0 : at),
        0,
        z + (along ? at : 0),
        along ? wide : deep,
        0.29,
        along ? deep : wide,
        0xe2d8c5,
      )
    }
  for (const s of both) {
    for (const t of both) {
      // They run on to the corners and stand on the lower strip outside.
      laurel(axis + s * yard.row[0], z + t * edge, yard.row[1], 0.84)
      laurel(axis + s * edge, z + t * yard.row[0], 0.84, yard.row[1])
      // Low planted kites between the pale stone paths.
      group(axis, 0.28, z, s > 0 ? (t > 0 ? 180 : 90) : t > 0 ? 270 : 0, () => {
        // One kite and its mirror image across the diagonal channel.
        const kite = (k: number): [number, number][] => [
          [1 + k, 4.5 + k],
          [1 + k, 7.85 - k],
          [7 - 2.4 * k, 7.85 - k],
          [3.2, 3.7 + 1.5 * k],
        ]
        const twin = (k: number) =>
          kite(k)
            .map(([x, y]) => [y, x] as [number, number])
            .reverse()
        for (const f of [kite, twin])
          turfed(
            f(0.2).map(([x, y]) => [x, -y] as const),
            () => 0.105,
            { tile: 0.3 },
          )
        relief(
          'court-bed',
          () => {
            return fuse(
              ...[kite, twin].flatMap((f) => [flat(f(0), 0.07, 0xe6dcc9), flat(f(0.2), 0.1, 0x62753a)]),
            )
          },
          0,
          0,
          0,
          1,
          1,
          1,
          0xffffff,
        )
        const lawn = [
          [1.2, -4.7],
          [1.2, -7.65],
          [6.52, -7.65],
          [3.2, -4],
        ] as const
        heartBed(lawn, { y: 0.1 })
        heartBed(
          lawn.map(([x, z]) => [-z, -x] as const),
          { y: 0.1 },
        )
        group(0, 0, 0, 45, () => {
          for (const q of both) box(q * 0.24, 0, -6.5, 0.22, 0.1, 6, 0xe6dcc9)
          box(0, 0.01, -6.5, 0.28, 0.03, 6, 0x4d5a5a)
          shaft(0, 0, -yard.jar, 0.41, 0.1, pale)
          shaft(0, 0.08, -yard.jar, 0.345, 0.404, pale)
          // Dark stepped foot, then the jar. Each corner has its own pattern.
          shaft(0, 0.484, -yard.jar, 0.31, 0.03, 0x3a3632)
          shaft(0, 0.514, -yard.jar, 0.2, 0.035, 0x3a3632)
          const corner = s < 0 ? (t < 0 ? 'SE' : 'NE') : t < 0 ? 'SW' : 'NW'
          relief(
            'court-jar' + corner,
            () => jar(corner),
            0,
            0.545,
            -yard.jar,
            0.87,
            0.955,
            0.87,
            0xffffff,
          )
        })
      })
    }
    for (const t of both) {
      if (t > 0) {
        relief('court-hedge-gate', gateLeaf, axis, 0.28, z + s * edge, 1, 1, 1, 0xffffff)
        relief('court-hedge-gate', gateLeaf, axis, 0.28, z + s * edge, 1, 1, 1, 0xffffff, 180)
        relief('court-hedge-gate', gateLeaf, axis + s * edge, 0.28, z, 1, 1, 1, 0xffffff, 90)
        relief('court-hedge-gate', gateLeaf, axis + s * edge, 0.28, z, 1, 1, 1, 0xffffff, 270)
      }
      // A drinking fountain between each jar and its corner, in a low angular
      // basin that follows both hedges round.
      relief('court-tray', tray, axis + s * yard.tray, yard.strip, z + t * yard.tray, 1, 1, 1, 0xffffff)
      relief(
        'court-pool',
        pool,
        axis + s * yard.tray,
        yard.strip,
        z + t * yard.tray,
        1,
        1,
        1,
        0xffffff,
        s > 0 ? (t > 0 ? 180 : 270) : t > 0 ? 90 : 0,
      )
      relief(
        'court-pool-water',
        poolWater,
        axis + s * yard.tray,
        yard.strip,
        z + t * yard.tray,
        1,
        1,
        1,
        0x141c1d,
        s > 0 ? (t > 0 ? 180 : 270) : t > 0 ? 90 : 0,
      )
    }
  }
  // Octagonal basin with a mosaic margin, and the pylon of four gilt reliefs.
  relief(
    'court-basin',
    () => {
      return fuse(
        ...Array.from({ length: 8 }, (_, i) => mosaic(i).rotateY((i * Math.PI) / 4)),
        // The face above the water: blue dashes between two gilt lines.
        ...Array.from({ length: 8 }, (_, i) =>
          sheet(
            110,
            6,
            (u, v) => [(u - 0.5) * 2 * 2.735 * Math.tan(oct), -0.1 - 0.1 * v, 2.735],
            (x, y) => {
              const v = (-0.1 - y) / 0.1
              if (v < 0.17 || v > 0.83) return 0xa8986f
              return Math.abs((x / 0.19) % 1) > 0.16 && v > 0.32 && v < 0.68 ? 0x7d8a99 : 0xcfcdbd
            },
          ).rotateY((i * Math.PI) / 4),
        ),
        turned(
          [
            [2.962, -0.18],
            [2.962, -0.3],
          ],
          8,
          0x5a5a4c,
          oct,
        ),
        turned(
          [
            [3.41, 0],
            [3.41, 0.07],
          ],
          8,
          0xe5dccb,
          oct,
        ),
      )
    },
    axis,
    0.28,
    z,
    1,
    1,
    1,
    0xffffff,
  )

  relief(
    'court-water',
    () => {
      const g = prism(
        [
          [1, 0],
          [0, 0.001],
        ],
        8,
        0xffffff,
        oct,
      )
      g.name = 'glazed-water court'
      return g
    },
    axis,
    0.1,
    z,
    2.95,
    1,
    2.95,
    0x141c1d,
  )
  // Pylon widths and levels as fitted. The four faces stand 2 cm proud of the core.
  for (const [y, w, h] of [
    [0.05, 1.04, 0.36],
    [0.41, 0.92, 0.13],
    [0.54, 0.82, 0.43],
    [0.97, 0.77, 0.09],
    [1.06, 0.62, 1.72],
    [2.78, 0.62, 0.08],
    [2.86, 0.51, 0.05],
  ] as const)
    box(axis, y, z, w, h, w, pale)
  drum(axis, 2.91, z, 0.35, 0.07, pale, 4, 0.05)
  for (let i = 0; i < 4; i++)
    group(axis, 0, z, i * 90, () => {
      // The frame of the carving, which itself stands in src/sculptureSites.ts.
      for (const q of both) box(q * 0.275, 1.06, 0.33, 0.09, 1.72, 0.11, pale)
      for (const [y, h] of [
        [1.06, 0.1],
        [2.67, 0.11],
      ])
        box(0, y, 0.33, 0.47, h, 0.11, pale)
      box(0.325, 1.06, 0.325, 0.07, 1.72, 0.07, pale)
    })
}
function corners() {
  for (const s of both)
    for (const t of both) {
      // A round floodlight on each inner corner of the canopy.
      const x = axis + s * (yard.half - yard.canopy - 0.1),
        z = yard.centre + t * (yard.half - yard.canopy - 0.1)
      box(x, 6.85, z, 0.55, 0.28, 0.55, pale, 45)
      drum(x, 7.13, z, 0.06, 0.24, iron, 6)
      oval(x, 7.55, z, 0.5, 0.5, 0.5, 0xd8d5c6)
      // The four canted doorways.
      const m = yard.half - yard.cut / 2,
        bearing = t > 0 ? (s > 0 ? 135 : 225) : s > 0 ? 45 : 315
      group(axis + s * m, 0, yard.centre + t * m, bearing, () => {
        const w = yard.cut * Math.SQRT2
        box(0, 0.4, 0.1, w, 5, 0.2, 0x2b2622)
        box(0, 5.1, 0.25, w, 1.3, 0.3, shade)
        box(0, 0.4, 0.26, 0.34, 4.7, 0.24, 0x4b4138)
        for (const q of both) {
          for (let i = 0; i < 9; i++) box(q * (0.45 + i * 0.17), 0.4, 0.24, 0.025, 1.6, 0.03, iron)
          box(q * 1.15, 1.5, 0.24, 1.5, 0.05, 0.05, iron)
          box(q * 1.15, 2.3, 0.22, 1.35, 1.7, 0.03, 0x4a3b30)
        }
      })
    }
}
function forecourt() {
  // Folding chairs left about the steps in both June exposures.
  for (const [x, z, a] of [
    [26.2, 508.3, 200],
    [25.3, 508.4, 170],
    [33, 506.6, 150],
    [32.2, 507.4, 230],
    [24.7, 505.7, 120],
    [23.8, 504.6, 40],
    [21.9, 504.2, 300],
    [15.2, 508.2, 190],
    [14.1, 507.4, 80],
    [6, 508.2, 185],
    [4.8, 507.9, 160],
    [-5.8, 508.3, 200],
    [-8.2, 507.6, 90],
    [-12.4, 508.2, 175],
    [-22.8, 508.4, 180],
    [-24.6, 508.3, 160],
  ])
    seat(x, z < 508.5 && Math.abs(x) < 17 && z > 508 ? 0.02 : 0, z, a)
}
export function court(p: Place): boolean {
  if (p.ref === '9') {
    lalique()
    // On the grass inside the low iron edging, A45486.
    for (const [x, z, a] of [
      [-8.4, -2.88, 60],
      [-7.44, -4.44, 100],
      [-6.24, -5.76, 20],
      [-4.32, -8.4, 350],
      [-2.04, -8.52, 14],
      [0.48, -8.46, 182],
      [1.8, -8.52, 350],
      [4.08, -8.34, 40],
      [5.28, -6.9, 220],
      [6.24, -6.0, 300],
      [7.08, -5.04, 24],
      [8.52, -3.12, 120],
      [8.46, -1.2, 80],
    ])
      seat(x, 0.05, z, a)
    return true
  }
  // The theatre, library and wings are drawn with the court they enclose.
  if (p.ref !== '1') return true
  group(-p.x, 0, -p.z, 0, () => {
    solved(frames.front, () => {
      const { inner, outer } = front
      for (const s of both) {
        for (const t of [inner, outer]) {
          turret(axis + s * t)
          planter(axis + s * (t + 0.33))
        }
        doorway(axis + (s * (inner + outer)) / 2, s > 0 ? 17 : 29)
      }
      peristyle()
      forecourt()
    })
    solved(frames.yard, () => {
      // The garden was solved with its walls a quarter turn back.
      group(axis, 0, yard.centre, 90, () => group(-axis, 0, -yard.centre, 0, garden))
      corners()
      // The tip of the Invalides dome stands over the first wall in A46172S, and
      // a wine tower and the theatre over the second in A47172.
      const side = 2 * (yard.half - yard.cut)
      group(axis, 0, yard.south, 180, () =>
        cloister(side, ['enseignement', 'architecture', 'mobilier'], 'S'),
      )
      group(axis + yard.half, 0, yard.centre, 90, () =>
        cloister(side, ['transports', 'sports', 'rue'], 'E'),
      )
      group(axis - yard.half, 0, yard.centre, -90, () =>
        cloister(side, ['theatre', 'parure', 'jardins'], 'W'),
      )
      group(axis, 0, yard.north, 0, () => cloister(side, ['', '', ''], 'N'))
    })
    group(middle, 0, 0, 0, () => {
      passage()
      courtSides()
    })
  })
  return true
}
// Draw in the solved units of courtSites.ts, landing in true metres.
function solved(f: { k: number; z0: number; z: number }, fn: () => void) {
  group(middle - axis * f.k, 0, f.z - f.k * f.z0, 0, () => sized(f.k, fn))
}
// The covered bay between the hall and the garden, on square piers.
function passage() {
  const from = 523.4,
    to = 530.2,
    w = 2 * range.inner,
    z = (from + to) / 2
  box(0, 0, z, w, 0.345, to - from, 0xa39884)
  box(0, 5.15, z, w, 0.3, to - from, 0xe4dccb)
  box(0, 5.45, z, w, 0.12, to - from + 0.4, plaster)
  for (const s of both) {
    box(s * (w / 2 + 0.05), 0.35, z, 0.2, 4.9, to - from, shade)
    for (const x of [3.9, 11.2]) box(s * x, 4.75, z, 0.4, 0.4, to - from, shade)
  }
}

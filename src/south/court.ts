import { leaves } from './leaves.ts'
import { turfed } from '../gardens.ts'
import * as T from 'three'
import { ExtrudeGeometry, Path, Shape } from 'three'
import type { Place } from '../model.ts'
import { backedPane, beam, both, box, drum, group, oval, relief, sized } from '../kit.ts'
import {
  blooms,
  dice,
  ease,
  fuse,
  hedge,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
} from '../southKit.ts'
import { bronzes, braid, crafts, jar, muse, niche, prism, stagger } from './courtArt.ts'
import { painting } from '../paintings.ts'
import { frames, front, range, yard } from './courtSites.ts'
import { courtSides } from './courtSides.ts'
import { lalique } from './lalique.ts'

const plaster = 0xfaf4e8,
  shade = 0xeae1d0,
  pale = 0xfffaf0,
  tan = 0xb3a791,
  iron = 0x33312e,
  bulb = 0xfffdf4
const { axis } = front

const chair = () => {
  const wood = 0xb58648,
    bars = [0, 1, 2, 3].map((i) => slab(0, 0.44, -0.16 + i * 0.105, 0.4, 0.018, 0.075, wood))
  const back = [0.68, 0.8].map((y) => slab(0, y, -0.25, 0.4, 0.07, 0.02, wood))
  const legs = both.flatMap((s) =>
    [1, -1].map((k) => {
      const g = slab(0, -0.32, 0, 0.018, k > 0 ? 0.62 : 1, 0.026, 0x6b5a3d)
      g.rotateX(k * 0.52)
      g.translate(s * 0.19, k > 0 ? 0.3 : 0.29, 0)
      return g
    }),
  )
  return fuse(...bars, ...back, ...legs)
}
// A trough's plants along x, from its front edge at z down over the face.
function hanging(run: number, y: number, z: number) {
  const n = Math.round(run / 0.46)
  for (let i = 0; i < n; i++) {
    const k = (i * 0.618) % 1
    leaves(
      'hanging',
      ((i + 0.5) / n - 0.5) * run,
      y,
      z,
      0.95 + 0.25 * k,
      k > 0.5 ? 6 : -7,
      0.75 + 0.5 * k,
    )
  }
}
function seat(x: number, y: number, z: number, bearing: number) {
  relief('court-chair', chair, x, y, z, 1, 1, 1, 0xffffff, bearing)
}
// Electric lamps along a cornice. Two rows, one standing and one hanging.
function lamps(x: number, y: number, z: number, run: number, pitch = 0.3) {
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
      y - 0.12,
      z,
      1,
      1,
      1,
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
    hanging(run - 0.3, lip + 0.79, -0.66)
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
  planting('cone', x, 0.95, front + 0.85, 1.5, 2.25, 1.35)
  planting('cone', x, 1.05, front + 0.85, 1.15, 2.45, 1.05, [], 50)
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
    hanging(2 * half - 0.9, head + 1.36, -0.72)
  })
  box(axis, head + 0.86, z - 0.2, 2 * half - 0.4, 0.5, 0.8, 0xc9c0b0)
  // The hall roof stands back behind the trough.
  box(axis, 6, 520.6, 2 * half, 2.1, 12.9, plaster)
  box(axis, 8.02, 520.6, 2 * half + 0.04, 0.12, 13.4, shade)
  box(axis, 8.13, 520.6, 2 * half + 0.1, 0.09, 13.6, pale)
  group(axis, 0, 513.8, 180, () => lamps(0, 8.06, 0, 2 * half, 0.4))
  for (const x of pairs)
    for (const s of both) {
      box(axis + s * x, 8.2, 520.6, 0.42, 0.42, 12.4, shade)
      box(axis + s * x, 8.6, 520.6, 0.24, 0.12, 11.6, pale)
    }
}
const rib = () => {
  // One bracket under the canopy, thickening toward the wall.
  const p = new Shape()
  p.moveTo(0, 5.15)
  for (let i = 0; i <= 9; i++) {
    const t = i / 9
    p.lineTo(t * 4.86, 5.15 + 1.26 * Math.sin((t * Math.PI) / 2) ** 0.8)
  }
  p.lineTo(4.86, 6.6)
  for (let i = 9; i >= 0; i--) p.lineTo((i / 9) * 4.86, soffit(i / 9) + 0.04)
  p.closePath()
  const g = new ExtrudeGeometry(p, { depth: 0.24, bevelEnabled: false })
  g.rotateY(-Math.PI / 2).translate(0.12, 0, 0)
  return painted(g, 0xffffff)
}
const sunk = (t: number) =>
  (t > 0.09 && t < 0.13) || (t > 0.45 && t < 0.55) || (t > 0.87 && t < 0.91) ? 1 : 0
const soffit = (t: number) => 5.6 + 0.97 * Math.sin((t * Math.PI) / 2)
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
  // Mitred at the corners where the two canopies meet.
  relief(
    'court-soffit' + key,
    () =>
      sheet(
        2,
        50,
        (u, v) => {
          const l = run / 2 + yard.cut - v * canopy,
            r = run / 2 + yard.cut - v * canopy
          return [-l + u * (l + r), soffit(v) - sunk(v) * 0.05, v * canopy]
        },
        // Painted shadow lines beside each long moulding.
        (_x, _y, z) =>
          sunk(z / canopy)
            ? 0xffffff
            : sunk(z / canopy - 0.02) || sunk(z / canopy + 0.02)
              ? 0xa2927a
              : 0xe9dfcc,
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    // Cooler than the plaster, which gets warm light back from the paving.
    0xe4eaf4,
  )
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
  lamps(0, 6.6, canopy + 0.2, span, 0.3)
  // Flat canopy roof, and a blind attic standing just behind the wall line.
  const l = run / 2 + yard.cut + 0.6,
    r = run / 2 + yard.cut + 0.6,
    mid = (r - l) / 2
  box(mid, 6.68, canopy / 2 - 0.4, l + r, 0.1, canopy + 0.4, plaster)
  box(mid, 6.3, -0.76, l + r, 2.85, 0.5, plaster)
  box(mid, 9.13, -0.74, l + r, 0.12, 0.62, shade)
  const piers = murals.length + 1,
    pier = 2.09,
    w = (run - piers * pier) / murals.length
  let x = -run / 2
  for (let i = 0; i < piers; i++) {
    // The open side keeps clear of the photographer's place in A46172S.
    const c = open && i % 3 ? (i * 2 - 3) * yard.pier : x + pier / 2
    relief('court-niche', niche, c, 0.4, 0, pier / 1.9, 0.97, 1, 0xffffff)
    for (const s of both) relief('court-rib', rib, c + s * 0.83, 0, 0.1, 1, 1, 1, 0xf0e7d6)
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
const leaf = () => {
  // Pierced garden gate, 1.3 by 0.95.
  const c = 0xffffff,
    parts = [
      slab(0, 0, 0, 1.3, 0.05, 0.04, c),
      slab(0, 0.9, 0, 1.3, 0.05, 0.04, c),
      slab(0, 0.76, 0, 1.3, 0.03, 0.03, c),
    ]
  for (const s of both) parts.push(slab(s * 0.63, 0, 0, 0.05, 0.98, 0.05, c))
  for (let i = -8; i <= 8; i++) parts.push(slab(i * 0.072, 0.78, 0, 0.014, 0.13, 0.02, c))
  for (const s of both)
    for (const t of both) {
      const g = slab(0, -0.28, 0, 0.045, 0.56, 0.03, c)
      g.rotateZ(s * 0.86).translate(s * t * -0.21 * t, 0.42 + t * 0.17, 0)
      parts.push(g)
    }
  for (let i = -2; i <= 2; i++) parts.push(slab(i * 0.09, 0.3, 0, 0.02, 0.24, 0.02, c))
  return fuse(...parts)
}
const flat = (points: [number, number][], h: number, tone: number) => {
  const g = new ExtrudeGeometry(
    new Shape(points.map(([x, y]) => new Shape().moveTo(x, y).currentPoint.clone())),
    { depth: h, bevelEnabled: false },
  )
  g.rotateX(-Math.PI / 2)
  return painted(g, tone)
}
function garden() {
  const { centre: z, half } = yard,
    north = z - half,
    south = z + half
  // The basin is sunk through the garden floor, so the slab leaves it open.
  const hole = 2.98,
    ground = 0xc3ad8d
  for (const t of both) {
    box(axis + (t * (half + hole)) / 2, 0, (north + south) / 2, half - hole, 0.28, south - north, ground)
    const end = t > 0 ? south - z : z - north
    box(axis, 0, z + (t * (end + hole)) / 2, 2 * hole, 0.28, end - hole, ground)
  }
  relief(
    'court-well',
    () => {
      const p = new Shape()
      p.moveTo(-hole, -hole).lineTo(hole, -hole).lineTo(hole, hole).lineTo(-hole, hole).closePath()
      const q = new Path()
      for (let i = 0; i < 8; i++) {
        const c = 2.95 * Math.cos(oct * (2 * i + 1)),
          d = 2.95 * Math.sin(oct * (2 * i + 1))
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
  // Raised walk around a slightly lower garden.
  const walk = yard.hedge + 0.7
  for (const s of both) {
    box(
      axis + (s * (half + walk)) / 2,
      0,
      (north + south) / 2,
      half - walk,
      0.4,
      south - north,
      0xd0bd9f,
    )
    const end = s > 0 ? south - z : z - north
    box(axis, 0, z + (s * (end + walk)) / 2, 2 * walk, 0.4, end - walk, 0xd0bd9f)
  }
  const edge = yard.hedge,
    gap = yard.gate
  // Marble slabs, each with its own tone.
  for (let j = 0; j < 26; j++)
    for (let i = 0; i < 18; i++) {
      const c = [0xcdb596, 0xc2a98a, 0xd6c0a2, 0xb9a288, 0xcbb79d][(i * 7 + j * 11 + i * j) % 5]
      const X = (i - 8.5 + (j % 2) * 0.25 - 0.12) * 1.12,
        Z = (j - 12.5) * 0.7
      if (Math.abs(X) < 9.2 && (Math.abs(X) > 3.5 || Math.abs(Z) > 3.3))
        box(axis + X, 0.2, z + Z, 1.1, 0.1, 0.685, c)
    }
  for (const s of both) {
    for (const t of both) {
      hedge(axis + s * 3.8, 0.28, z + t * edge, 5.4, 1, 0.8)
      hedge(axis + s * edge, 0.28, z + t * 3.8, 0.8, 1, 5.4)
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
        for (const [a, b, turn] of [
          [2.9, 6.1, 0],
          [6.1, 2.9, 90],
        ] as const)
          group(a, 0.06, -b, turn, () => {
            for (const k of [-1, 1])
              blooms(0.1 * k, 0, 0.36 * k, 3, 0.2, 0.75, [0xa9b04a, 0xbcc060, 0x949f3c])
            for (const k of [-1, 1])
              blooms(
                -0.1 + 0.15 * k,
                0.05,
                (turn ? 1 : -1) * 0.2 + 0.2 * k,
                2.2,
                0.4,
                0.6,
                [0x54242f, 0x6a3440, 0x431c26],
              )
          })
        group(0, 0, 0, 45, () => {
          for (const q of both) box(q * 0.24, 0, -6.5, 0.22, 0.1, 6, 0xe6dcc9)
          box(0, 0.01, -6.5, 0.28, 0.03, 6, 0x4d5a5a)
          shaft(0, 0, -yard.jar, 0.52, 0.12, pale, 6)
          shaft(0, 0.1, -yard.jar, 0.42, 0.55, pale, 6)
          // Dark stepped foot, then the jar. Each corner has its own pattern.
          shaft(0, 0.65, -yard.jar, 0.34, 0.05, 0x3a3632)
          shaft(0, 0.7, -yard.jar, 0.22, 0.05, 0x3a3632)
          const corner = s < 0 ? (t < 0 ? 'SE' : 'NE') : t < 0 ? 'SW' : 'NW'
          relief('court-jar' + corner, () => jar(corner), 0, 0.75, -yard.jar, 1.05, 1.05, 1.05, 0xffffff)
        })
      })
    }
    for (const t of both) {
      relief('court-leaf', leaf, axis + s * (gap / 2 + 0.02), 0.28, z + t * edge, 0.68, 1, 1, iron)
      relief('court-leaf', leaf, axis + s * edge, 0.28, z + t * (gap / 2 + 0.02), 0.68, 1, 1, iron, 90)
      drum(axis + s * (gap + 0.06), 0.28, z + t * edge, 0.05, 1.12, iron, 6)
      drum(axis + s * edge, 0.28, z + t * (gap + 0.06), 0.05, 1.12, iron, 6)
      // Hexagonal trays on tall stems, between each jar and its corner.
      const X = axis + s * yard.tray,
        Z = z + t * yard.tray
      shaft(X, 0.4, Z, 0.36, 1.75, 0xd8cdb8, 6)
      shaft(X, 2.26, Z, 0.8, 0.14, pale, 6)
      drum(X, 2.13, Z, 0.45, 0.14, shade, 6, 1.7)
      oval(X, 2.24, Z, 0.74, 0.5, 0.74, 0x8d867b)
      oval(X, 2.71, Z, 0.09, 0.14, 0.09, 0x8d867b)
    }
  }
  // Octagonal basin with a mosaic margin, and the pylon of four gilt reliefs.
  relief(
    'court-basin',
    () => {
      // Pale mosaic falling toward the water, a gilt line, and rows of blue drops.
      const lift = (r: number) => ((r - 2.73) / 0.42) * 0.14 - 0.07
      const ring = (a: number, b: number, tone: number) =>
        turned(
          [
            [b / Math.cos(oct), lift(b)],
            [a / Math.cos(oct), lift(a)],
          ],
          8,
          tone,
          oct,
        )
      const drops: T.BufferGeometry[] = []
      const roll = dice(41)
      for (let side = 0; side < 8; side++)
        for (let row = 0; row < 4; row++) {
          const r = 2.86 + row * 0.082,
            n = 9 + (row % 2)
          for (let i = 0; i < n; i++) {
            const x = ((i + 0.5) / n - 0.5) * 2 * r * Math.tan(oct),
              k = 0.024 + 0.006 * row
            const shape = [0, 1, 2, 3, 4, 5].map((j): [number, number] => {
              const t = (j / 6) * Math.PI * 2
              return [
                x + k * Math.sin(t) * (j === 0 ? 0 : 1),
                r + k * Math.cos(t) * (j === 0 ? 1.35 : 0.9),
              ]
            })
            const g = new T.BufferGeometry()
            g.setAttribute(
              'position',
              new T.Float32BufferAttribute(
                shape.flatMap(([u, v]) => [u, lift(v) + 0.003, v]),
                3,
              ),
            )
            g.setIndex([0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3].reverse())
            g.computeVertexNormals()
            if (g.attributes.normal.getY(0) < 0) g.setIndex([0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3])
            g.computeVertexNormals()
            drops.push(painted(g.rotateY((side * Math.PI) / 4), roll() < 0.5 ? 0x5f7a9c : 0x7d8fa6))
          }
        }
      return fuse(
        ring(2.73, 2.79, 0x93a3b0),
        ring(2.79, 2.81, 0xc9a552),
        ring(2.81, 3.15, 0xe3dfd0),
        ...drops,
        turned(
          [
            [2.955, -0.07],
            [2.955, -0.25],
          ],
          8,
          0x4b6a86,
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
      g.name = 'glazed water'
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
    [1.06, 0.72, 1.72],
    [2.78, 0.62, 0.08],
    [2.86, 0.51, 0.05],
  ] as const)
    box(axis, y, z, w, h, w, pale)
  drum(axis, 2.91, z, 0.35, 0.07, pale, 4, 0.05)
  for (let i = 0; i < 4; i++)
    group(axis, 0, z, i * 90, () => {
      for (const q of both) box(q * 0.265, 1.06, 0.36, 0.09, 1.72, 0.05, pale)
      for (const [y, h] of [
        [1.06, 0.12],
        [2.68, 0.1],
      ])
        box(0, y, 0.36, 0.44, h, 0.05, pale)
      relief('court-muse' + (i % 2), () => muse(i % 2), 0, 1.18, 0.363, 0.957, 1, 0.75, 0xffffff)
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
        box(0, 0.4, 0.3, 0.5, 4.7, 0.35, 0xc9bda7)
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
    // On the paving inside the low iron edging, A45486.
    for (const [x, z, a] of [
      [-7.0, -2.4, 60],
      [-6.2, -3.7, 100],
      [-5.2, -4.8, 20],
      [-3.6, -7.0, 350],
      [-1.7, -7.1, 14],
      [0.4, -7.05, 182],
      [1.5, -7.1, 350],
      [3.4, -6.95, 40],
      [4.4, -5.75, 220],
      [5.2, -5.0, 300],
      [5.9, -4.2, 24],
      [7.1, -2.6, 120],
      [7.05, -1.0, 80],
    ])
      seat(x, 0.02, z, a)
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
    passage()
    courtSides()
  })
  return true
}
// Draw in the solved units of courtSites.ts, landing in true metres.
function solved(f: { k: number; z0: number; z: number }, fn: () => void) {
  group(-axis * f.k, 0, f.z - f.k * f.z0, 0, () => sized(f.k, fn))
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

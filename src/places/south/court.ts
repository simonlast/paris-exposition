import { chair } from '../../kit/furniture/index.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { heartBed } from '../../plants/flowerBeds.ts'
import { shorn, turfed } from '../../plants/gardens.ts'
import * as T from 'three'
import { ExtrudeGeometry, Path, Shape, ShapeUtils, Vector2 } from 'three'
import type { Place } from '../../world/model.ts'
import { backedPane, beam, both, box, drum, group, oval, relief, sized } from '../../kit/kit.ts'
import {
  blooms,
  dice,
  ease,
  fuse,
  hewn,
  painted,
  planting,
  sheet,
  slab,
  softSlab,
  turned,
  vase,
} from '../../kit/southKit.ts'
import { braid, jar, prism, stagger } from './courtArt.ts'
import { dado, pier as carvedPier, rail as handrail } from './courtPier.ts'
import { painting } from '../../kit/paintings.ts'
import { axis as middle, frames, front, landing, range, yard } from './courtSites.ts'
import { gateLeaf } from './courtGate.ts'
import { courtBorder, courtPaving } from './courtPaving.ts'
import { courtSides } from './courtSides.ts'
import { bay, square, tile } from './courtTiles.ts'
import { lalique } from './lalique.ts'

// Dark growth that hangs from the top of a trough in strands and leaves some of its
// face bare, with loose shoots standing above the edge. It faces +z. A45561S from close
// by, A45486 from across the square. `cover` is how much of the face is hidden.
function curtain(foot: number, top: number, z: number, long: number, cover: number) {
  const r = dice(Math.round(31 * long + 17 * top))
  const dark: Seedling[] = [],
    ivy: Seedling[] = []
  const strands = Math.round(long * 8)
  for (let i = 0; i < strands; i++) {
    const x = ((i + r()) / strands - 0.5) * long
    // Growth comes in drifts, so the wall shows in uneven gaps.
    const drift = 0.5 + 0.42 * Math.sin(x * 2.1 + long) + 0.38 * Math.sin(x * 5.3 + 1.7 * long)
    const thick = Math.max(0, Math.min(1, drift + 2 * cover - 1))
    const fall = (top - foot - 0.08) * Math.min(1, thick * (0.35 + 0.75 * r()))
    for (let y = 0.02; y < fall; y += 0.11) {
      const plant = {
        x: x + 0.16 * (r() - 0.5),
        y: top - y,
        z: z + 0.03 + 0.05 * r(),
        size: 0.5 + 0.4 * r(),
        turn: r() * 6.3,
        tilt: new T.Vector3(1.1 * (r() - 0.5), -0.75 + 0.5 * r(), 0.55 + 0.35 * r()).normalize(),
        shade: 0.12 * r(),
      }
      if (r() < 0.5) dark.push(plant)
      else ivy.push({ ...plant, size: 0.55 * plant.size })
    }
    // Shoots above the edge, few of them long.
    if (thick < 0.15) continue
    for (let k = 0; k < 2; k++)
      dark.push({
        x: x + 0.14 * (r() - 0.5),
        y: top - 0.03,
        z: z - 0.04 - 0.2 * r(),
        size: 0.55 + 0.3 * r(),
        height: 0.55 + 0.5 * r() + (r() < 0.12 ? 0.8 : 0),
        turn: r() * 6.3,
        tilt: new T.Vector3(0.7 * (r() - 0.5), 1, 0.5 * r()).normalize(),
        shade: 0.1 * r(),
      })
  }
  grow('darkSprig', dark)
  grow('ivyGreen', ivy)
}

const plaster = 0xf7f4ef,
  shade = 0xe6e1da,
  pale = 0xfcfaf6,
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
  // Soffit with fine slats, a thin fascia of three fillets, plain cap. A45561S.
  relief(
    'court-shade',
    () =>
      prism(
        [
          [a - 0.02, 0.46],
          [rim - 0.07, 0.71],
          [rim - 0.03, 0.71],
          [rim - 0.03, 0.765],
          [rim - 0.05, 0.77],
          [rim - 0.05, 0.785],
          [rim - 0.01, 0.79],
          [rim - 0.01, 0.84],
          [rim - 0.03, 0.845],
          [rim - 0.03, 0.86],
          [rim + 0.01, 0.865],
          [rim + 0.01, 0.9],
          [a, 0.98],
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
      relief('court-stagger', stagger, 0, eave - 1.78, a + 0.002, w * 0.78, 1.16, 0.6, 0xffffff)
      for (const s of both) box(s * w * 0.46, eave - 1.9, a, w * 0.1, 1.4, 0.05, plaster)
      box(0, eave - 1.9, a, w, 0.09, 0.05, plaster)
      // One dark groove between the panels and the braid.
      box(0, eave - 1.935, a, w * 1.005, 0.03, 0.012, 0x9d9382)
      relief('court-braid', braid, 0, eave - 2.3, a, w * 0.98, 0.33, 0.6, 0xffffff)
      const run = 0.828 * rim
      lamps(0, eave - 0.26, rim - 0.05, run, 0.2, 1.35)
      for (let j = 0; j < 7; j++)
        oval(((j + 0.5) / 7 - 0.5) * run, eave - 0.02, rim - 0.04, 0.036, 0.055, 0.036, bulb)
      for (let j = 0; j < 11; j++) {
        const u = (j / 10 - 0.5) * 0.94
        beam(u * w, eave - 0.51, a + 0.03, u * run, eave - 0.29, rim - 0.08, 0.028, 0.03, 0xb7ab95)
      }
    })
}
const gate = () => {
  // Bronze grille: a border of glass squares, a lit panel and barred leaves.
  const W = 3.3,
    H = 5.4,
    parts = [slab(0, 0, -0.06, W, H, 0.04, 0x1d1916)],
    metal = 0x2c2a27,
    lens = 0x74746e
  const cell = W / 9
  for (let j = 0; j < 14; j++)
    for (const s of both) {
      const y = 0.08 + (j * (H - 0.1)) / 14
      parts.push(slab(s * (W / 2 - cell / 2), y + 0.05, 0.01, cell * 0.72, 0.25, 0.05, lens))
    }
  for (let i = 1; i < 8; i++)
    for (const y of [H - 0.36, 3.22, 2.86])
      parts.push(slab((i - 4) * cell, y, 0.01, cell * 0.66, 0.25, 0.05, lens))
  parts.push(slab(0, 3.95, 0.02, 1.7, 0.72, 0.04, 0x5d5c57))
  for (const y of [3.62, 4.78]) parts.push(slab(0, y, 0.02, 1.9, 0.2, 0.05, 0x24221f))
  for (const s of both) parts.push(slab(s * 1.02, 3.75, 0.02, 0.16, 1.1, 0.05, 0x3b3a37))
  for (const y of [2.78, 3.5, H - 0.42]) parts.push(slab(0, y, 0.02, W - 2 * cell, 0.045, 0.08, metal))
  for (let i = -9; i <= 9; i++)
    parts.push(slab(i * 0.132, 0.05, 0.03, i ? 0.03 : 0.08, 2.72, 0.05, 0x4a4742))
  for (const s of both) parts.push(slab(s * 0.6, 1.95, 0.05, 0.42, 0.42, 0.03, 0x6d6f6c))
  return fuse(...parts)
}
function doorway(x: number) {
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
  // A pale panel, all but flush. Its low carving shows as a few broken lines in A45561S
  // and can't be read, so none is carved here.
  box(x, 6.236, z - 0.005, 3.756, 1.393, 0.05, pale)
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
  // Lip, lamps and the flower trough above it.
  const run = reach * 2 - 2.2
  box(x, lip - 0.04, z - 0.1, run, 0.1, 0.72, shade)
  box(x, lip + 0.05, z - 0.14, run + 0.06, 0.08, 0.84, pale)
  group(x, 0, z - 0.5, 180, () => {
    lamps(0, lip - 0.02, 0, run, 0.26)
  })
  box(x, lip + 0.13, z + 0.34, run, 0.66, 0.5, 0xcac1b0)
  group(x, 0, z + 0.09, 180, () => curtain(lip + 0.13, lip + 0.77, 0, run - 0.2, 0.5))
  box(x, 0, 509.6, 5.6, floor, 1.6, 0xd0cbc3)
  // Steps up between the planters.
  for (let i = 0; i < 3; i++) box(x, 0, 507.95 + 0.2 * i, 5.6, 0.12 * (i + 1), 1.9 - 0.4 * i, 0xd0cbc3)
}
const bench = () => {
  const c = 0xffffff,
    parts = [
      softSlab(0, 0, 0.42, 1.72, 0.42, 0.75, 0xdcd8d1),
      softSlab(0, 0.42, 0.45, 1.7, 0.07, 0.8, c),
    ]
  for (const s of both) {
    const p = new Shape()
    p.moveTo(-0.42, 0)
      .lineTo(0.42, 0)
      .lineTo(0.42, 0.62)
      .absarc(0.24, 0.62, 0.18, 0, Math.PI / 2, false)
      .lineTo(-0.42, 0.8)
      .closePath()
    const g = hewn(p, 0.24, 0.012, 5)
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
      0xd5d0c9,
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
  relief('court-bench', bench, x, 0, front, 0.98, 0.92, 1, 0xd5d2cc, 180)
  // Clipped tight, a little over a metre wide and two and a half high. Of each pair in A45561S the
  // one farther from the middle is blunt and full, the other drawn to a point.
  const blunt: [number, number][] = [
    [0.52, 0],
    [0.57, 0.25],
    [0.52, 0.85],
    [0.43, 1.4],
    [0.32, 1.95],
    [0.21, 2.28],
    [0, 2.45],
  ]
  const pointed: [number, number][] = [
    [0.52, 0],
    [0.57, 0.25],
    [0.49, 0.8],
    [0.37, 1.4],
    [0.24, 1.95],
    [0.11, 2.4],
    [0, 2.62],
  ]
  shorn(x, 1.02, front + 0.85, Math.abs(x) > 22 ? blunt : pointed, 0.42)
  const petals = [0xd9714c, 0xcf5f3d, 0xb9c49a, 0x9fae80]
  for (const s of both) blooms(x + s * 0.82, 1.06, front + 0.95, 0.9, 0.42, 1.2, petals)
  blooms(x, 1.06, front + 0.42, 2.4, 0.4, 0.6, petals)
}
function peristyle() {
  const { columnZ: z, pairs, pilaster, head, floor } = front
  const half = pilaster + 0.5
  // Wide pale paving, a stair along the whole front.
  box(axis, 0, (526.4 + 510.1) / 2, 2 * half, floor, 526.4 - 510.1, 0xa39884)
  for (let i = 0; i < 3; i++) box(axis, 0, 509.95 - 0.42 * i, 2 * half, 0.3 - 0.1 * i, 0.44, 0xd0cbc3)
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
  })
  box(axis, head + 0.86, z - 0.2, 2 * half - 0.4, 1, 0.8, 0xbdb4a4)
  group(axis, 0, z - 0.6, 180, () => curtain(head + 0.89, head + 1.86, 0, 2 * half - 0.6, 0.72))
  // The hall roof stands back behind the trough.
  // The roofs of the Invalides show over it in A45486, which fixes its height.
  box(axis, 6, 520.6, 2 * half, 1.67, 12.9, plaster)
  box(axis, 7.59, 520.6, 2 * half + 0.04, 0.12, 13.4, shade)
  box(axis, 7.7, 520.6, 2 * half + 0.1, 0.09, 13.6, pale)
  group(axis, 0, 513.8, 180, () => lamps(0, 7.63, 0, 2 * half, 0.4))
  for (const x of pairs)
    for (const s of both) {
      box(axis + s * x, 7.77, 520.6, 0.42, 0.42, 12.4, shade)
      box(axis + s * x, 8.17, 520.6, 0.24, 0.12, 11.6, pale)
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
      (x, _, z) => (Math.sin(x * 9.1 + z * 4) * Math.sin(x * 2.3 - z * 7) > 0.7 ? 0xf5f2ed : 0xfcfaf6),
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
    bar(-half(rail), half(rail), rail, 0.22, 0.17, 0xf2efe9),
    bar(-half(brow) + 0.05, half(brow) - 0.05, brow, 0.16, 0.1, 0xf2efe9),
    bar(-half(brow + 0.1), half(brow + 0.1), brow + 0.1, 0.03, 0.05, 0xece6da),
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
        [0.11, 0.05, 0.03, 0xf8f4ec],
        [0.24, 0.028, 0.018, 0xf1ece2],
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
    [0.036, 5.606],
    [0.062, 5.612],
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
        () => 0xfaf8f3,
      ),
    )
  }
  return fuse(...parts)
}
// One repeat of the carving on the cornice: three roses, and between the clusters pointed
// leaves that overlap like scales, each open toward its tip. Outlines are the mean of
// thirty repeats in A47127S, A47131S and A47169S, seen square on, and of six in A46179S,
// seen from below at an angle. Petals and throats follow six repeats on the large scan of A47170. x along the wall, y up the slope.
const rosette = { step: 0.585, rise: 0.408 }
const roses = () => {
  const { step, rise } = rosette
  // A leaf by its tip, with its foot straight below. `lift` lays the front ones on top. It is a flat blade
  // with steep flanks, and from the middle to the tip a groove opens in it like a throat.
  const leaf = (x: number, y: number, tip: number, foot: number, w: number, lift: number) => {
    const t = (tip - y) / (tip - foot)
    if (t < 0 || t > 1) return 0
    const wide = w * (t < 0.5 ? (t / 0.5) ** 0.55 : 1 - ((t - 0.5) / 0.5) ** 2),
      out = Math.abs(x)
    if (out > wide) return 0
    const throat = (0.036 * Math.max(0, 0.62 - t) * Math.min(1, Math.max(0.5, t / 0.06))) / 0.5,
      groove = throat > 0.001 ? Math.max(0, 1 - out / throat) ** 0.8 : 0
    return lift + 0.0095 * Math.sqrt(Math.min(1, (wide - out) / 0.01)) * (1 - 0.4 * t) - 0.0125 * groove
  }
  const rose = (x: number, y: number, r: number) => {
    const q = Math.hypot(x, y) / r
    if (q > 1) return 0
    // Three rings of petals round the middle. Each rises to a scalloped lip and drops to the next. Their
    // number is inferred: the plates show arcs, too faint to count.
    const t = Math.atan2(y, x)
    let from = 0,
      lip = 0
    for (const [ring, n, turn, dent] of [
      [0.3, 3, 0.3, 0.3],
      [0.63, 5, 0.9, 0.17],
      [1, 7, 0.2, 0.07],
    ]) {
      const to = ring * (1 - dent * Math.cos((n * (t - turn - r * 37)) / 2) ** 4)
      if (q >= from && q < to) lip = ((q - from) / (to - from)) ** 1.6 * Math.min(1, (to - q) / 0.05)
      from = to
    }
    return 0.011 * Math.sqrt(1 - q ** 8) + 0.0105 * lip + 0.003 * (1 - q * q)
  }
  const high = (u: number, y: number) => {
    // The cluster stands in the middle of the piece, half the leaves at either end.
    const x = Math.abs(u),
      e = x - step / 2
    const cluster = Math.max(rose(x - 0.097, y + 0.094, 0.098), rose(x, y - 0.094, 0.103))
    return Math.max(
      cluster,
      leaf(e, y, 0.057, -0.14, 0.074, 0.0115),
      leaf(e + 0.078, y, 0.2, -0.03, 0.07, 0.007),
      leaf(e - 0.078, y, 0.2, -0.03, 0.07, 0.007),
      leaf(e + 0.128, y, 0.05, -0.17, 0.07, 0.0035),
      leaf(e + 0.165, y, 0.2, 0, 0.05, 0.002),
      leaf(e, y, 0.2, 0.05, 0.045, 0.003),
    )
  }
  // Light from the court hardly tells these hollows apart, and on the plates they are dark. So each takes its tone
  // from how far it lies below the carving round it, close by and at two centimetres.
  const hollow = (x: number, y: number) => {
    const h = high(x, y)
    let deep = 0
    for (const [reach, full] of [
      [0.009, 0.004],
      [0.024, 0.01],
    ]) {
      let mean = 0
      for (let i = 0; i < 8; i++)
        mean +=
          high(x + reach * Math.cos((i * Math.PI) / 4), y + reach * Math.sin((i * Math.PI) / 4)) / 8
      deep += Math.min(1, Math.max(-0.3, (mean - h) / full)) / 2
    }
    return Math.min(1, Math.max(0, deep + 0.05))
  }
  const raised = new T.Color(0xfcfaf6),
    sunk = new T.Color(0x8f8371),
    tone = new T.Color()
  // Up the slope of the cornice, facing down and out.
  const long = Math.hypot(0.38, 0.15),
    c = 0.38 / long,
    q = 0.15 / long
  return sheet(
    96,
    66,
    (u, v) => {
      const x = (u - 0.5) * step,
        y = (v - 0.5) * rise,
        h = high(x, y) + 0.001
      return [x, 5.81 + y * q - h * c, 0.31 + y * c + h * q]
    },
    (x, y, z) => tone.lerpColors(raised, sunk, hollow(x, (z - 0.31) * c + (y - 5.81) * q)).getHex(),
  )
}
// One side of the cloister in its own frame: wall along x, court toward +z.
// The side toward the avenue has the same piers with nothing between them.
function cloister(run: number, murals: string[], key: string) {
  const { canopy } = yard,
    open = !murals[0]
  if (!open) {
    box(0, 0.4, -0.02, run, 1.56, 0.1, 0xe0dcd5)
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
        softSlab(mid, 6.5, canopy, l + r, 0.12, 0.16, 0xe3ded6),
        softSlab(mid, 6.62, canopy + 0.03, l + r, 0.2, 0.24, 0xffffff),
        softSlab(mid, 6.82, canopy + 0.08, l + r, 0.07, 0.36, 0xffffff),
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
  if (!open) {
    // Seen from the wall, the south wall has a corner at either end. East and west meet it at one.
    const south = key === 'E' ? 1 : -1
    for (const i of [-1, 0, 1]) {
      const yields = key !== 'S' && i === south ? south : 0
      relief(
        `court-tiles${i}${yields}`,
        () => bay(i < 0, i > 0, yields),
        i * 111 * tile,
        yard.floor,
        0,
        1,
        1,
        1,
        0xffffff,
      )
    }
    if (key !== 'S')
      for (const s of both)
        group(s * yard.half, 0, 0, s > 0 ? 90 : 0, () =>
          relief('court-tiles-corner', square, 0, yard.floor + 0.0004, 0, 1, 1, 1, 0xffffff),
        )
  }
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
    // The bronzes of craftsmen on the pillars are still to come. Two made-up figures
    // stood here before. /research/statues.md
    relief('court-lace-pier', carvedPier, c, 0, 0, 1, 1, 1, 0xffffff)
    for (const s of both) relief('court-rib', rib, c + s * 0.83, 0, 0.02, 1, 1, 1, 0xf8f5f0)
    x += pier
    if (open) box(c, yard.floor, -0.2, 0.9, 5.7 - yard.floor, 0.5, plaster)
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
    relief('court-dado', () => dado(w - 0.03), q, 0, 0, 1, 1, 1, 0xffffff)
    // The tops of the posts bend south, and west on the south wall.
    const bend = key === 'W' ? -1 : 1
    relief('court-rail' + bend, () => handrail(w, bend), q, 0, 0, 1, 1, 1, iron)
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
// standing off the outline (A46166S, A47172). The leaves are blunt and 3 to 5 cm long, so they
// are spindle, and at its foot the hedge is bare stems with the gravel showing between them.
// Each runs from a gate to a corner, where it is cut slantwise: seen from inside there is
// a gap beside the jar (A47122S), from outside the hedges close (A46166S, A46172S).
// `at` places a point by its distance along the hedge and outward from its middle.
function spindle(at: (along: number, out: number) => [number, number], seed: number) {
  const roll = dice(seed),
    foot = yard.ground,
    h = 0.72,
    d = 0.84,
    { from, inner, outer } = yard.row,
    end = (out: number) => (inner + outer) / 2 + ((outer - inner) * out) / d
  for (let i = 0; i < 4; i++) {
    const out = ((i + 0.5) / 4 - 0.5) * (d - 0.16),
      [x0, z0] = at(from + 0.08, out),
      [x1, z1] = at(end(out) - 0.12, out),
      deep = (d - 0.16) / 4
    box(
      (x0 + x1) / 2,
      foot + 0.2,
      (z0 + z1) / 2,
      Math.abs(x1 - x0) || deep,
      h - 0.3,
      Math.abs(z1 - z0) || deep,
      0x10150b,
    )
  }
  for (let i = 0; i < (end(0) - from) * 22; i++) {
    const out = (roll() - 0.5) * (d - 0.3),
      [x, z] = at(from + 0.06 + roll() * (end(out) - from - 0.12), out),
      thick = 0.007 + 0.009 * roll() ** 2
    box(x, foot, z, thick, 0.3, thick, 0x2c241a)
  }
  const tufts: Seedling[] = []
  // (a, y, b) lies on the face whose normal is (na, ny, nb), along and outward.
  const put = (a: number, y: number, b: number, na: number, ny: number, nb: number) => {
    // The cut wanders by a few centimetres along the hedge.
    const swell = 0.035 * Math.sin(a * 2.7 + b * 1.9) + 0.03 * Math.sin(a * 6.1 - b * 4.3 + y * 5),
      [x, z] = at(a + na * (swell - 0.07), b + nb * (swell - 0.07)),
      [ox, oz] = at(0, 0),
      [nx, nz] = at(na, nb)
    // Fewer and fewer leaves below the knee.
    if (!ny && roll() > 0.1 + (y - 0.02) / 0.2) return
    tufts.push({
      x,
      y: foot + y + ny * (swell - 0.07),
      z,
      size: 0.58 + 0.25 * roll(),
      height: 0.42 + 0.3 * roll() + (roll() < 0.06 ? 0.4 : 0),
      turn: roll() * 6.3,
      tilt: new T.Vector3(
        nx - ox + 0.6 * (roll() - 0.5),
        ny + 0.7 + 0.2 * roll(),
        nz - oz + 0.6 * (roll() - 0.5),
      ).normalize(),
      shade: Math.min(0.88, 0.55 + 0.3 * (1 - y / h) + 0.25 * roll() ** 2),
    })
  }
  const dense = 175,
    slant = outer - inner,
    cut = Math.hypot(slant, d),
    along = (out: number) => from + roll() * (end(out) - from)
  for (let i = 0; i < (end(0) - from) * d * dense; i++) {
    const out = (roll() - 0.5) * d
    put(along(out), h, out, 0, 1, 0)
  }
  for (const s of both)
    for (let i = 0; i < (end((s * d) / 2) - from) * h * dense; i++)
      put(along((s * d) / 2), roll() * h, (s * d) / 2, 0, 0, s)
  for (let i = 0; i < d * h * dense; i++) put(from, roll() * h, (roll() - 0.5) * d, -1, 0, 0)
  for (let i = 0; i < cut * h * dense; i++) {
    const out = (roll() - 0.5) * d
    put(end(out), roll() * h, out, d / cut, 0, -slant / cut)
  }
  grow('darkSprig', tufts)
}
// One side of the pool's rim, laid in small stones: rows of blue drops in white
// outlines on pale ochre, grey and green, then a gilt line and a white band with a thin
// zigzag a step lower. Drawn from A47125S and A47122S, laid flat at full size.
function mosaic(seed: number) {
  const roll = dice(seed * 77 + 41),
    t = Math.tan(oct),
    [inner, step, outer] = [2.73, 2.81, 3.16],
    ground = [0xcdc7ae, 0xd6d2c0, 0xc4cbc4, 0xdcdad2, 0xb9c4c8, 0xcdc097, 0xd2d0c2]
  const lift = (r: number) => (r < step ? -0.086 : -0.062 + ((r - step) / (outer - step)) * 0.115)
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
    if (r < step - 0.008) {
      // One thin blue line runs in points along a white band.
      const k = Math.abs(((((x / 0.052) % 1) + 1) % 1) - 0.5) * 2,
        v = (r - inner) / (step - 0.008 - inner)
      return Math.abs(0.12 + 0.76 * k - v) < 0.14 ? 0x8f9cb2 : 0xe2e2dd
    }
    if (r < step + 0.006) return 0xb7a572
    if (r > outer - 0.008) return 0x6d7688
    const d = drops(x, r)
    if (d < 0.78) return roll() < 0.5 ? 0x858ea2 : 0x949db0
    if (d < 1.2) return 0xeceae4
    // Loose arcs of one colour run round the drops.
    return ground[Math.floor(d * 5 + 1.6 * roll()) % ground.length]
  }
  const n = 280,
    m = 46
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
      0xdfdad1,
    ),
    six(
      [
        [0.37, 0.46],
        [0.37, 1.46],
        [0, 1.461],
      ],
      0xe4dfd7,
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
      0xe8e3dc,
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
              j % 2 ? 0xe1dcd4 : 0xece8e1,
            ),
          )
        }
  }
  scales(1.04 * flat, 1.87, 3, 0.062, 8)
  scales(0.37 * flat, 1.24, 2, 0.05, 4)
  return fuse(...parts)
}
// The basin at its foot, in the frame where the hedge corner lies at -x, -z.
export function pool() {
  const rim = 0.2,
    parts: T.BufferGeometry[] = []
  const plate = (outline: [number, number][], holes: [number, number][][]) => {
    const p = new Shape(),
      points = outline.map(([x, z]) => new Vector2(x, -z))
    // Three only turns the holes the right way round when the outline runs counter-clockwise.
    // Otherwise the inner walls of two of them face away and one looks through at the ground.
    if (ShapeUtils.isClockWise(points)) points.reverse()
    points.forEach(({ x, y }, i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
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
      Math.sin(x * 23) * Math.sin(z * 19) > 0.55 ? 0xddd8ce : 0xeae6df,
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
    softSlab(-1.98, 0, -0.3, 1, 0.09, 0.75, 0xffffff),
    softSlab(-0.3, 0, -1.98, 0.75, 0.09, 1, 0xffffff),
    softSlab(0, 0, 0, 1.7, 0.09, 1.7, 0xffffff),
  )
  g.name = 'glazed-water court'
  return g
}
// Eight-sided stand of a jar, and the dark stepped foot under it. A47125S, A47172 and
// A46172S show two thirds of the jar's own height in stone.
const jarFoot = () => {
  const round = 1 / Math.cos(oct / 2),
    eight = (points: [number, number][], tone: number) =>
      prism(
        points.map(([r, y]): [number, number] => [r * round, y]),
        8,
        tone,
        oct / 2,
      )
  return fuse(
    eight(
      [
        [0.41, 0],
        [0.41, 0.03],
        [0.335, 0.032],
        [0.335, 0.25],
        [0.293, 0.275],
        [0.293, 0.65],
        [0, 0.651],
      ],
      pale,
    ),
    eight(
      [
        [0.265, 0.65],
        [0.265, 0.672],
        [0.18, 0.686],
        [0.18, 0.704],
        [0.1, 0.716],
        [0, 0.717],
      ],
      0x3a3632,
    ),
  )
}
function garden() {
  const { centre: z, half } = yard,
    inside = yard.hedge - 0.3
  // The basin is sunk through the garden floor, so the slab leaves it open.
  const hole = 3.35 * yard.pool,
    level = yard.ground,
    ground = 0xc3ad8d
  for (const t of both) {
    box(axis + (t * (inside + hole)) / 2, 0, z, inside - hole, level, 2 * inside, ground)
    box(axis, 0, z + (t * (inside + hole)) / 2, 2 * hole, level, inside - hole, ground)
  }
  relief(
    'court-well',
    () => {
      const p = new Shape()
      p.moveTo(-hole, -hole).lineTo(hole, -hole).lineTo(hole, hole).lineTo(-hole, hole).closePath()
      const q = new Path()
      for (let i = 0; i < 8; i++) {
        const c = 3.37 * yard.pool * Math.cos(oct * (2 * i + 1)),
          d = 3.37 * yard.pool * Math.sin(oct * (2 * i + 1))
        if (i) q.lineTo(c, d)
        else q.moveTo(c, d)
      }
      q.closePath()
      p.holes.push(q)
      const g = new ExtrudeGeometry(p, { depth: level, bevelEnabled: false })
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
  // Four low steps go down from the walk to a strip round the hedges. A46172S and
  // A46173S give their edges and show the pillars standing on that strip.
  // A little darker than plaster. As pale as that, the steps and the walk burnt to one white sheet
  // in the sun, where A46172S and A46179S keep their joints and dust.
  const cream = [0xd2cdc6, 0xccc8be, 0xd7d3cc, 0xc6c2b8, 0xd0cac3]
  const ring = (
    inner: number,
    outer: number,
    top: number,
    wide: number,
    long: number,
    tones = cream,
    lie = 0.0025,
  ) => {
    // North lies toward -x here, because this whole part is drawn a quarter turn back.
    const north = (v: number) => (v > yard.hedge + 1 && v < yard.half ? v + yard.back : v)
    for (const s of both)
      for (const along of [true, false]) {
        const [near, far] = !along && s < 0 ? [north(inner), north(outer)] : [inner, outer],
          // How far the row runs to either side.
          [start, end] = along ? [-north(outer), outer] : [-inner, inner],
          n = Math.round((end - start) / long),
          m = Math.max(1, Math.round((far - near) / wide)),
          d = (far - near) / m,
          l = (end - start) / n
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const u = start + (i + 0.5) * l,
              v = s * (near + (j + 0.5) * d)
            box(
              axis + (along ? u : v),
              0,
              z + (along ? v : u),
              (along ? l : d) - 0.003,
              top - lie * ((i * 5 + j * 3) % 4),
              (along ? d : l) - 0.003,
              tones[(i * 7 + j * 3 + (along ? 2 : 0) + (s > 0 ? 1 : 0)) % tones.length],
            )
          }
      }
  }
  const { steps, strip, floor } = yard,
    rise = (floor - strip) / steps.length
  // The bed of the walk. Its tiles (courtTiles.ts) lie on it, a joint higher. The plates show nothing
  // of the floor on the open side, so that stays plain.
  ring(steps[3], half + 0.05, floor - 0.003, 2.3, 3.3, [0xc2bdb2], 0)
  for (const i of [2, 1, 0]) ring(steps[i], steps[i + 1] + 0.02, strip + (i + 1) * rise, 0.55, 1.9)
  // Round the hedges earth, a pale band and brown brick. On the north side, where the steps lie
  // further back, pale slabs fill the rest.
  for (const turn of [0, 90, 180, 270])
    relief('court-border', courtBorder, axis, strip - 0.02, z, 1, 1, 1, 0xffffff, turn)
  for (let i = 0; i < 19; i++) {
    const wide = (2 * steps[0]) / 19
    box(
      axis - steps[0] - (yard.back + 0.02) / 2,
      0,
      z - steps[0] + (i + 0.5) * wide,
      yard.back + 0.02 - 0.003,
      strip,
      wide - 0.003,
      cream[(i * 7) % cream.length],
    )
  }
  const edge = yard.hedge
  relief('court-paving', courtPaving, axis, level, z, 1, 1, 1, 0xffffff)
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
        level + 0.01,
        along ? deep : wide,
        0xddd8d0,
      )
    }
  for (const s of both) {
    for (const t of both) {
      spindle((along, out) => [axis + s * along, z + t * (edge + out)], 11 + 2 * s + t)
      spindle((along, out) => [axis + s * (edge + out), z + t * along], 31 + 2 * s + t)
      // Low planted kites between the pale stone paths.
      group(axis, level, z, s > 0 ? (t > 0 ? 180 : 90) : t > 0 ? 270 : 0, () => {
        // One kite and its mirror image across the diagonal channel. Outlines read off a
        // plan: A47122S, A47125S and A47172 laid flat with their fitted cameras.
        const kite = (k: number): [number, number][] => [
          [0.65 + k, 4.65 + k],
          [0.65 + k, 7.95 - 0.7 * k],
          [7.38 - 0.7 * k, 7.95 - 0.7 * k],
          [3 + 0.71 * k, 3.57 + 0.71 * k],
          [1.93 + 0.41 * k, 4.65 + k],
        ]
        const twin = (k: number) =>
          kite(k)
            .map(([x, y]) => [y, x] as [number, number])
            .reverse()
        for (const f of [kite, twin])
          turfed(
            f(0.25).map(([x, y]) => [x, -y] as const),
            () => 0.045,
            { tile: 0.3, trim: true, mown: 0.7 },
          )
        relief(
          'court-bed',
          () => {
            return fuse(
              ...[kite, twin].flatMap((f) => [
                flat(f(0), 0.03, 0xe1dcd4),
                flat(f(0.25), 0.042, 0x4c5a2c),
              ]),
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
        const lawn = kite(0.25).map(([x, z]) => [x, -z] as const)
        heartBed(lawn, { y: 0.042, low: 0.7, grass: 0.38, band: 0.44, shade: 0.6 })
        heartBed(
          lawn.map(([x, z]) => [-z, -x] as const),
          { y: 0.042, low: 0.7, grass: 0.38, band: 0.44, shade: 0.6 },
        )
        group(0, 0, 0, 45, () => {
          // The channel is a hand wide, with a ledge a finger lower along one side (A47172).
          box(-0.25, 0, -7.15, 0.3, 0.045, 4.7, 0xe1dcd4)
          box(0.28, 0, -7.15, 0.24, 0.045, 4.7, 0xe1dcd4)
          box(0.11, 0, -7.15, 0.1, 0.024, 4.7, 0xd3cec4)
          box(-0.02, 0, -7.15, 0.16, 0.005, 4.7, 0x55534b)
          relief('court-jar-foot', jarFoot, 0, 0, -yard.jar, 1, 1, 1, 0xffffff)
          const corner = s < 0 ? (t < 0 ? 'SE' : 'NE') : t < 0 ? 'SW' : 'NW'
          relief(
            'court-jar' + corner,
            () => jar(corner),
            0,
            0.711,
            -yard.jar,
            0.87,
            0.892,
            0.87,
            0xffffff,
          )
        })
      })
    }
    for (const t of both) {
      if (t > 0) {
        relief('court-hedge-gate', gateLeaf, axis, level, z + s * edge, 1, 1, 1, 0xffffff)
        relief('court-hedge-gate', gateLeaf, axis, level, z + s * edge, 1, 1, 1, 0xffffff, 180)
        relief('court-hedge-gate', gateLeaf, axis + s * edge, level, z, 1, 1, 1, 0xffffff, 90)
        relief('court-hedge-gate', gateLeaf, axis + s * edge, level, z, 1, 1, 1, 0xffffff, 270)
      }
      // A drinking fountain between each jar and its corner, in a low angular
      // basin that follows both hedges round.
      relief('court-tray', tray, axis + s * yard.tray, yard.tread, z + t * yard.tray, 1, 1, 1, 0xffffff)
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
            (u, v) => [(u - 0.5) * 2 * 2.735 * Math.tan(oct), -0.086 - 0.114 * v, 2.735],
            (x, y) => {
              const v = (-0.086 - y) / 0.114
              if (v < 0.17 || v > 0.83) return 0xa8986f
              return Math.abs((x / 0.19) % 1) > 0.16 && v > 0.32 && v < 0.68 ? 0x7d8a99 : 0xcecdc6
            },
          ).rotateY((i * Math.PI) / 4),
        ),
        turned(
          [
            [2.962, -0.18],
            [2.962, -0.31],
          ],
          8,
          0x3d4656,
          oct,
        ),
        turned(
          [
            [3.16 / Math.cos(oct), 0],
            [3.16 / Math.cos(oct), 0.053],
          ],
          8,
          0xd3d3cf,
          oct,
        ),
      )
    },
    axis,
    level,
    z,
    yard.pool,
    1,
    yard.pool,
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
      g.name = 'glazed-water round a pillar'
      return g
    },
    axis,
    yard.water,
    z,
    2.95 * yard.pool,
    1,
    2.95 * yard.pool,
    0x141c1d,
  )
  // Pylon, widths and levels from A47125S and A47172 solved together. The four faces
  // stand 2 cm proud of the core.
  const [foot, head] = [0.855, 2.66]
  // A fifth darker than the white walls, and a warm grey (A47125S).
  const grey = 0xdcd7ca
  for (const [y, w, h] of [
    [yard.water - 0.1, 1.08, 0.265 - yard.water],
    [0.165, 1.02, 0.125],
    [0.29, 0.85, 0.455],
    [0.745, 0.8, 0.11],
    [foot, 0.62, head - foot],
    [head, 0.61, 0.09],
    [head + 0.09, 0.51, 0.05],
  ] as const)
    box(axis, y, z, w, h, w, grey)
  drum(axis, head + 0.14, z, 0.35, 0.07, grey, 4, 0.05)
  for (let i = 0; i < 4; i++)
    group(axis, 0, z, i * 90, () => {
      // The frame of the carving, which itself stands in src/kit/sculptureSites.ts.
      for (const q of both) box(q * 0.283, foot, 0.33, 0.09, head - foot, 0.11, grey)
      for (const [y, h] of [
        [foot, 0.125],
        [head - 0.125, 0.125],
      ])
        box(0, y, 0.33, 0.48, h, 0.11, grey)
      box(0.325, foot, 0.325, 0.07, head - foot, 0.07, grey)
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
      oval(x, 7.55, z, 0.5, 0.5, 0.5, 0xd6d5ce)
      // The four canted doorways.
      const m = yard.half - yard.cut / 2,
        bearing = t > 0 ? (s > 0 ? 135 : 225) : s > 0 ? 45 : 315
      group(axis + s * m, 0, yard.centre + t * m, bearing, () => {
        const w = yard.cut * Math.SQRT2
        box(0, 5.1, 0.25, w, 1.3, 0.3, shade)
        // The camera of A46173S stood in the one at the north-east, so that one was open.
        if (s > 0 && t < 0) return
        box(0, yard.floor, 0.1, w, 5.4 - yard.floor, 0.2, 0x2b2622)
        box(0, yard.floor, 0.26, 0.34, 5.1 - yard.floor, 0.24, 0x322c27)
        for (const q of both) {
          for (let i = 0; i < 9; i++)
            box(q * (0.45 + i * 0.17), yard.floor, 0.24, 0.025, 1.6, 0.03, iron)
          box(q * 1.15, 1.5, 0.24, 1.5, 0.05, 0.05, iron)
          box(q * 1.15, 2.3, 0.22, 1.35, 1.7, 0.03, 0x2e2823)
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
        doorway(axis + (s * (inner + outer)) / 2)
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
  // Three steps lead up from the hall to the level of the walk. Their place is inferred.
  landing.forEach(([at, y], i) => {
    const end = landing[i + 1]?.[0] ?? to
    box(0, 0, (at + end) / 2, w, y - 0.012, end - at + (end === to ? 0 : 0.02), 0xa39884)
  })
  box(0, 5.15, z, w, 0.3, to - from, 0xe0dcd5)
  box(0, 5.45, z, w, 0.12, to - from + 0.4, plaster)
  for (const s of both) {
    box(s * (w / 2 + 0.05), 0.35, z, 0.2, 4.9, to - from, shade)
    for (const x of [3.9, 11.2]) box(s * x, 4.75, z, 0.4, 0.4, to - from, shade)
  }
}

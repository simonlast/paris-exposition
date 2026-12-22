import * as T from 'three'
import type { Planting } from './foliage.ts'
import { bush, hedge, lawn, sheet, sward, turfed } from './gardens.ts'
import { Mold } from './geometry/mold.ts'
import { carriageGate } from './honour.ts'
import { both, box, drum, group, oval, relief } from './kit.ts'
import {
  avenueLamp,
  changeSign,
  pickets,
  postcards,
  streetLamp,
  tallLamp,
  trefoil,
  writtenBoard,
} from './honour/street.ts'
import { forecourt, honourGate, places, clearGround } from './model.ts'

// The ground on both sides of the Porte d'honneur. Postcard 696 gives the
// positions. A46138S shows the hedges, chains and lamp along the avenue, and
// A47920 the banded mast and the iron gates.
const iron = 0x25282a,
  silver = 0xd3d5d1

const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

// A chain between dark posts with a spearhead, along the edge of the footway.
function chain(x: number, a: number, b: number) {
  const n = Math.max(1, Math.round(Math.abs(b - a) / 2.6)),
    span = (b - a) / n
  for (let i = 0; i <= n; i++) {
    const z = a + i * span
    drum(x, 0, z, 0.04, 0.95, iron, 6)
    drum(x, 0, z, 0.075, 0.08, iron, 8)
    relief('honour-trefoil', trefoil, x, 0.95, z, 1, 1, 1, iron, 90)
  }
  for (let i = 0; i < n; i++)
    relief('honour-chain' + span.toFixed(2), () => links(span), x, 0, a + i * span, 1, 1, 1, iron)
}
function links(span: number) {
  const g = new Mold()
  const sag = Array.from({ length: 9 }, (_, i): [number, number, number] => {
    const t = i / 8
    return [0, 0.86 - 0.72 * t * (1 - t), t * span]
  })
  g.line(sag, 0.017, 4)
  return g.geometry()
}

// A47920. An eight-sided pole painted in bands, held between two blue posts
// and four orange ones, with a dark arm for the halyards along x.
function bandedMast(h: number) {
  const orange = 0xa9674f,
    navy = 0x3f4459,
    brass = 0x8d7d4c,
    oak = 0x57483b
  box(0, 0, 0, 1.15, 0.36, 1.15, oak)
  box(0, 0.34, 0, 1.23, 0.06, 1.23, oak)
  const post = (x: number, z: number, r: number, top: number, c: number) => {
    drum(x, 0, z, r, top - 0.1, c, 8)
    drum(x, top - 0.26, z, r * 1.24, 0.2, brass, 8)
    oval(x, top - 0.18, z, r * 2.4, 0.24, r * 2.4, brass)
  }
  for (const s of both) {
    post(s * 0.29, 0, 0.13, 4.41, navy)
    post(s * 0.7, 0, 0.11, 3.46, orange)
    post(0, s * 0.7, 0.11, 1.36, orange)
    // The arm is a pair of planks bolted either side of the posts.
    box(s * 0.75, 2.93, 0.16, 1.32, 0.2, 0.1, 0x47443f)
    for (const x of [0.29, 0.7, 1.25]) drum(s * x, 2.98, 0.22, 0.045, 0.09, brass, 8)
  }
  const r = (y: number) => 0.175 - (0.105 * y) / h
  let y = 0.4,
    i = 0
  while (y < h) {
    const top = y < 4.5 ? 4.55 : y < 5.4 ? y + 0.27 : Math.min(h, y + 0.45)
    drum(0, y, 0, r(y), top - y, i % 2 ? navy : orange, 8, r(top) / r(y))
    if (top < 5.5) drum(0, top - 0.05, 0, r(top) + 0.018, 0.1, brass, 8)
    y = top
    i++
    // The short bands between the collars are all blue.
    if (y < 5.3) i = 1
  }
  oval(0, h, 0, 0.42, 0.42, 0.42, 0xb99a54)
  for (const s of both)
    for (const [k, c] of [0x8d4632, 0x8a7a45].entries())
      relief('honour-pennants' + k, () => pennants(h, k), 0, 0, 0, 1, 1, 1, c, s < 0 ? 180 : 0)
  for (const s of both)
    relief('honour-halyard', () => halyard(h), 0, 0, 0, 1, 1, 1, 0x6b6250, s < 0 ? 180 : 0)
}
const line = (h: number, t: number) =>
  new T.Vector3(1.32 - 1.22 * t - 0.18 * Math.sin(Math.PI * t), 3.1 + t * (h - 3.3), 0.16 * (1 - t))
function halyard(h: number) {
  const g = new Mold()
  g.cord(
    Array.from({ length: 15 }, (_, i) => line(h, i / 14)),
    0.008,
    3,
  )
  return g.geometry()
}
// Narrow pennants hang from the halyard, alternately rust and olive.
function pennants(h: number, odd: number) {
  const g = new Mold()
  const n = 20
  for (let i = odd; i < n; i += 2) {
    const a = line(h, (i + 0.5) / n),
      b = line(h, (i + 0.95) / n)
    const swing = 0.16 * Math.sin(i * 2.1),
      out = 0.2 + 0.1 * Math.sin(i * 3.7)
    const row = (t: number) => {
      const p = b.clone().lerp(a, t)
      return [0, 0.5, 1].map((u) =>
        p
          .clone()
          .add(
            new T.Vector3(
              out * u * (1 - t * 0.2),
              -0.42 * u * (1 - t * 0.55),
              swing * u + 0.05 * Math.sin(5 * u + 3 * t + i),
            ),
          ),
      )
    }
    const rows = [row(0), row(0.5), row(1)]
    const at = rows.map((r) => r.map((v) => g.vertex(v)))
    for (let j = 1; j < 3; j++)
      for (let k = 1; k < 3; k++) {
        const q = [at[j - 1][k - 1], at[j - 1][k], at[j][k], at[j][k - 1]]
        g.indices.push(q[0], q[1], q[2], q[0], q[2], q[3])
        const m = q.map((v) => g.vertex(new T.Vector3(g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2])))
        g.indices.push(m[0], m[2], m[1], m[0], m[3], m[2])
      }
  }
  return g.geometry()
}

// The two lawns before the gate. The point beside the pavement and the edge
// along it are measured in 696 and A46137S, which agree to half a metre.
// The western lamp stands on the paving before the grass (A46137S). The
// round end by the cedar is read from 696 alone, the far ends from the plan.
const gateLawns: Record<string, [x: number, z: number][]> = {
  west: [
    [-10.9, -198.1],
    [-10.9, -237],
    [-28, -237],
    [-28, -214],
    [-17, -201.8],
    [-15.4, -198.6],
    [-13, -196.9],
  ],
  east: [
    [14.3, -198.2],
    [15.2, -195.8],
    [18.2, -194.4],
    [21.5, -194.5],
    [23.9, -195.6],
    [25, -198.2],
    [28, -203.3],
    [30, -205.6],
    [30, -237],
    [14.3, -237],
  ],
}
export function forecourtGarden() {
  const gate = places.find((p) => p.kind === 'honour')!
  const { inner, pitch, run } = honourGate
  for (const s of both)
    for (let k = 0; k < 3; k++) {
      const x = gate.x + s * (inner + (k + 1) * pitch)
      const front = gate.z + (1.5 - k) * run
      const middle = front - run / 2,
        length = run - 1.6
      for (const side of both) {
        // No room is left beside the tourist office.
        if (k === 2 && s < 0 && side < 0) continue
        const h = 0.92 + 0.07 * wave(k + 9 * side + s)
        if (side === s) {
          hedge(x + side * 0.8, middle, 0.62, length, h, 0)
          lawn(x + side * 1.5, middle, 0.8, length, 0.03)
          continue
        }
        // Along the avenue it is one clipped hedge from door to door, which
        // turns round the foot of the pillar. A46137S, CNAM-III-5.
        const south = front - 1.1,
          turn = front - run - 1.08
        hedge(x - s, (south + turn - 0.62) / 2, 0.62, south - turn + 0.62, h, 0)
        hedge(x + s * 0.53, turn - 0.31, 2.44, 0.62, h, 0)
        lawn(x - s * 1.55, (south + turn - 1) / 2, 0.5, south - turn + 1, 0.03)
        lawn(x + s * 0.2, turn - 0.86, 3.1, 0.5, 0.03)
      }
      // The chain guards the grass on the side of the avenue.
      chain(x - s * 1.95, front - 1.6, front - run + 1.6)
      // The eastern corners had a rounded planting besides. 696.
      if (s < 0) continue
      for (const [dx, dz, radius, h] of [
        [0, 0, 0.8, 0.85],
        [0.75, 0.3, 0.55, 0.6],
        [-0.7, 0.25, 0.6, 0.7],
        [0.1, -0.65, 0.5, 0.5],
      ])
        bush(x - s * 1.3 + dx, front - run - 2.1 + dz, radius, h)
    }
  // The carriageway. Two shut gates leave the middle open. A46338S.
  const [a, b, c, d] = forecourt.piers
  for (const [p, q] of [
    [a, b],
    [c, d],
  ])
    group(p.x, 0, p.z, 0, () => carriageGate(q.x - p.x))
  for (const m of forecourt.masts)
    if (m.banded) group(m.x, 0, m.z, 12, () => bandedMast(m.h))
    else {
      if (m.r > 1) {
        drum(m.x, 0, m.z, m.r, 0.13, 0xb9b2a4, 40)
        drum(m.x, 0.13, m.z, m.r - 0.25, 0.02, 0x9d978b, 40)
      }
      tallLamp(m.x, m.z)
    }
  for (const { x, z } of forecourt.lamps) avenueLamp(x, z)
  streetLamp(36.9, -209.4)
  // By the kiosk beside Italy, in A45525.
  streetLamp(-24.8, -138.9)
  // Beside the first western lamp, as in A46137S and A46138S.
  changeSign(-9.6, -202.9, 2.6, 38)
  writtenBoard(-13.05, -199.5, 38)
  postcards(-13.6, -203.6, 60)
  // CNAM-III-5: a clipped box at the far foot of the last gateway and a low iron
  // fence before it. The fence ends short of the next gateway, to leave a way in.
  hedge(37.8, -202.35, 1.7, 1.25, 1, 0)
  const line = [
    [43, -204.8],
    [30.2, -204.75],
    [28.3, -202.8],
    [25.4, -197.9],
  ]
  for (let i = 1; i < line.length; i++) pickets(line[i - 1], line[i])
  for (const [key, line] of Object.entries(gateLawns)) {
    sward('forecourt-' + key, () => sheet(line, () => 0.07, 6))
    turfed(line, () => 0.07)
  }
}

// 696 shows closed crowns, 17 to 21 m high, on both sides behind the gate.
// They hide Belgium from the Grand Palais and stop just behind the ironwork.
// Trunks are inferred: rows along the Cours-la-Reine drive, then the ground
// between the gate and the pavilions.
export function forecourtTrees(): Planting[] {
  const trees: Planting[] = []
  const open = (x: number, z: number, r: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7].every((k) =>
      clearGround(x + r * Math.cos(k * 0.785), z + r * Math.sin(k * 0.785)),
    )
  function row(offset: number, a: number, b: number, shift: number) {
    for (let x = a + shift, i = 0; x < b; x += 6.9, i++) {
      const seed = x * 0.37 + offset
      const u = x + 1.5 * (wave(seed) - 0.5),
        v = -156 - 0.1 * u + offset + 1.1 * (wave(seed + 5) - 0.5)
      if (!open(u, v, 1.5)) continue
      // A47920 looks north-west from here with nothing in its way.
      if (u > 10 && u < 36 && v > -166) continue
      const r = wave(seed + 11)
      trees.push({
        x: u,
        z: v,
        height: 17.2 + 3.6 * r,
        width: 0.88 + 0.14 * wave(seed + 3),
        angle: 6.283 * wave(seed + 7),
      })
    }
  }
  // South of the drive, before Belgium. Then three rows north of it.
  row(7.2, 37, 62, 0)
  row(-7, 24, 62, 2.2)
  row(-14.2, 31, 45, 0)
  row(-21.4, 38, 45, 0)
  // The same rows beyond Italy and the clock tower.
  // The curved end of the Grand Palais stands close behind them.
  row(8.4, -110, -34, 0)
  // The thin tree beside the avenue in A46138S.
  trees.push({ x: -13.7, z: -196.8, height: 14.6, width: 1.02, angle: 1.1, airy: true })
  // The cedar that spreads over the lawn in 696.
  trees.push({ x: forecourt.cedar.x, z: forecourt.cedar.z, height: 7.9, width: 0.98, angle: 0.4, exact: true, cedar: true })
  return trees
}

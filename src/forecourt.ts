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
// along it are measured in 696 and A46137S, which agree to half a metre. A path
// parts them from the ribbon lawns of plaza.ts (A-144_0025).
// The western lamp stands on the paving before the grass (A46137S). The
// round end by the cedar is read from 696 alone, the far ends from the plan.
const gateLawns: Record<string, [x: number, z: number][]> = {
  west: [
    [-13.6, -193.6],
    [-11.4, -205.2],
    [-13.4, -207.6],
    [-28.9, -207.6],
    [-19.7, -197.3],
    [-18.1, -194.1],
    [-15.7, -192.4],
  ],
  east: [
    [11.6, -193.7],
    [12.5, -191.3],
    [15.5, -189.9],
    [18.8, -190],
    [21.2, -191.1],
    [22.3, -193.7],
    [25.3, -198.8],
    [27.3, -201.1],
    [27.8, -207.6],
    [14.2, -207.6],
    [12.1, -205.2],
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
  streetLamp(34.2, -204.9)
  // By the kiosk beside Italy, in A45525.
  streetLamp(-24.1, -135)
  // Beside the first western lamp, as in A46137S and A46138S.
  changeSign(-12.3, -198.4, 2.6, 38)
  writtenBoard(-15.75, -195, 38)
  postcards(-16.3, -199.1, 60)
  // CNAM-III-5: a clipped box at the far foot of the last gateway and a low iron
  // fence before it. The fence ends short of the next gateway, to leave a way in.
  hedge(35.1, -197.85, 1.7, 1.25, 1, 0)
  const line = [
    [40.3, -200.3],
    [27.5, -200.25],
    [25.6, -198.3],
    [22.7, -193.4],
  ]
  for (let i = 1; i < line.length; i++) pickets(line[i - 1], line[i])
  for (const [key, line] of Object.entries(gateLawns)) {
    sward('forecourt-' + key, () => sheet(line, () => 0.07, 6))
    turfed(line, () => 0.07)
  }
}

// The rows on both sides behind the gate, 17 to 21 m high in 696, are in
// northTrees.ts.
export function forecourtTrees(): Planting[] {
  const trees: Planting[] = []
  // The thin tree beside the avenue in A46138S.
  trees.push({ x: -16.4, z: -192.3, height: 14.6, width: 1.02, angle: 1.1, airy: true })
  // The cedar that spreads over the lawn in 696.
  trees.push({ x: forecourt.cedar.x, z: forecourt.cedar.z, height: 7.9, width: 0.98, angle: 0.4, exact: true, cedar: true })
  // Plan VI stops short of the gate here. Postcard 696 shows one dark mass of
  // crowns from the pavilions up to the pillars, A46338S the same crowns behind
  // the right-hand pillars. The trunks are inferred.
  for (const [x, z, height, angle] of [
    [33, -169.5, 17.6, 0.4],
    [33.5, -180.5, 15.2, 4.1],
    [40.5, -175, 18.8, 2.3],
    [39.6, -186.2, 16.8, 5.2],
  ])
    trees.push({ x, z, height, angle, width: 0.92 })
  return trees
}

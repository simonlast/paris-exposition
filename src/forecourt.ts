import * as T from 'three'
import type { Planting } from './foliage.ts'
import { bush, cedar, hedge, lawn } from './gardens.ts'
import { Mold } from './geometry/mold.ts'
import { carriageGate } from './honour.ts'
import { both, box, drum, group, oval, relief } from './kit.ts'
import { forecourt, honourGate, places, walkable } from './model.ts'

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
    drum(x, 0.95, z, 0.066, 0.2, iron, 6, 0.08)
  }
  for (let i = 0; i < n; i++)
    relief('honour-chain' + span.toFixed(2), () => links(span), x, 0, a + i * span, 1, 1, 1, iron)
}
// Low fence of plain iron uprights between two rails.
function pickets([x0, z0]: number[], [x1, z1]: number[]) {
  const long = Math.hypot(x1 - x0, z1 - z0),
    turn = (-Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI
  group((x0 + x1) / 2, 0, (z0 + z1) / 2, turn, () =>
    relief(
      'honour-pickets' + long.toFixed(2),
      () => {
        const g = new Mold()
        const n = Math.round(long / 0.115)
        for (let i = 0; i <= n; i++) {
          const x = (i / n - 0.5) * long,
            post = i % 18 === 0
          g.line(
            [
              [x, 0, 0],
              [x, post ? 1.02 : 0.88, 0],
            ],
            post ? 0.022 : 0.009,
            4,
          )
        }
        for (const y of [0.12, 0.78])
          g.line(
            [
              [-long / 2, y, 0],
              [long / 2, y, 0],
            ],
            0.014,
            4,
          )
        return g.geometry()
      },
      0,
      0,
      0,
      1,
      1,
      1,
      iron,
    ),
  )
}
// The tall slim street lamp of Paris, with its glazed lantern and crown.
// CNAM-III-5 and A46137S.
const lampPost: [number, number][] = [
  [0, 0.24],
  [0.1, 0.24],
  [0.14, 0.19],
  [0.3, 0.17],
  [0.38, 0.2],
  [0.46, 0.13],
  [0.95, 0.105],
  [1.05, 0.135],
  [1.13, 0.085],
  [1.5, 0.062],
  [2.6, 0.045],
  [2.68, 0.075],
  [2.76, 0.042],
  [2.98, 0.038],
  [3.04, 0.07],
  [3.1, 0.05],
  [3.2, 0.13],
  [3.23, 0.13],
]
export function streetLamp(x: number, z: number) {
  const tone = 0x1d211f
  group(x, 0, z, 0, () => {
    for (let i = 1; i < lampPost.length; i++) {
      const [y0, r0] = lampPost[i - 1],
        [y1, r1] = lampPost[i]
      if (y1 > y0) drum(0, y0, 0, r0, y1 - y0, tone, 12, r1 / r0)
    }
    // Lantern: four leaning panes in thin bars, a deep hood and a small crown.
    drum(0, 3.23, 0, 0.17, 0.58, 0xd9d6c4, 4, 1.62)
    relief('street-lantern', lantern, 0, 3.23, 0, 1, 1, 1, tone)
  })
}
function lantern() {
  const g = new Mold()
  const at = (k: number, r: number, y: number): [number, number, number] => {
    const a = (k * Math.PI) / 2
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  for (let k = 0; k < 4; k++) {
    g.line([at(k, 0.175, 0), at(k, 0.285, 0.58)], 0.013, 4)
    g.line([at(k, 0.175, 0), at(k + 1, 0.175, 0)], 0.014, 4)
    g.line([at(k, 0.3, 0.58), at(k + 1, 0.3, 0.58)], 0.026, 4)
    // Scrolls that stand on the corners of the hood.
    g.line([at(k, 0.31, 0.58), at(k, 0.34, 0.66), at(k, 0.29, 0.68)], 0.014, 4)
    g.line([at(k, 0.24, 0.69), at(k, 0.13, 0.77), at(k, 0.1, 0.9), at(k, 0.14, 0.97)], 0.016, 4)
  }
  for (const [y0, y1, r0, r1] of [
    [0.58, 0.72, 0.29, 0.21],
    [0.72, 0.76, 0.21, 0.1],
    [0.76, 0.9, 0.1, 0.1],
    [0.9, 0.96, 0.13, 0.06],
  ]) {
    const n = 16
    for (let i = 0; i < n; i++) {
      const p = (j: number, r: number, y: number) => {
        const a = (j * 2 * Math.PI) / n
        return g.vertex(new T.Vector3(r * Math.sin(a), y, r * Math.cos(a)))
      }
      const [a, b, c, d] = [p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)]
      g.indices.push(a, b, c, a, c, d)
    }
  }
  return g.geometry()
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
        hedge(x + side * 0.8, middle, 0.62, length, 0.92 + 0.07 * wave(k + 9 * side + s), 0)
        lawn(x + side * 1.32, middle, 0.44, length, 0.03)
      }
      // Low planting at the foot of the corner tower. 696.
      for (const [dx, dz, radius, h] of [
        [0, 0, 0.8, 0.85],
        [0.75, 0.3, 0.55, 0.6],
        [-0.7, 0.25, 0.6, 0.7],
        [0.1, -0.65, 0.5, 0.5],
      ])
        bush(x - s * 1.1 + dx, front - run - 1.5 + dz, radius, h)
      // The chain guards the grass on the side of the avenue.
      chain(x - s * 1.72, front - 1.6, front - run + 1.6)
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
      drum(m.x, 0, m.z, 1.75, 0.13, 0xb9b2a4, 40)
      drum(m.x, 0.13, m.z, 1.5, 0.02, 0x9d978b, 40)
      drum(m.x, 0, m.z, 0.42, 0.5, silver, 12, 0.8)
      drum(m.x, 0.4, m.z, 0.1, m.h - 0.4, silver, 10, 0.55)
      oval(m.x, m.h, m.z, 0.24, 0.24, 0.24, 0xb99a54)
    }
  for (const { x, z } of forecourt.lamps) streetLamp(x, z)
  // CNAM-III-5: clipped boxes at the feet of the last gateway and a low iron
  // fence before it. The fence ends short of the next gateway, to leave a way in.
  for (const x of [29.72, 37.8]) hedge(x, -202.35, 1.5, 1.25, 1.1, 0)
  const line = [
    [43, -204.8],
    [30.2, -204.75],
    [28.3, -202.8],
    [25.4, -197.9],
  ]
  for (let i = 1; i < line.length; i++) pickets(line[i - 1], line[i])
  lawn(-16.2, -212, 13.6, 28.6)
  lawn(22.4, -212, 15.4, 28.6)
  cedar(forecourt.cedar.x, forecourt.cedar.z, 5.4, 6.8)
}

// 696 shows closed crowns, 17 to 21 m high, on both sides behind the gate.
// They hide Belgium from the Grand Palais and stop just behind the ironwork.
// Trunks are inferred: rows along the Cours-la-Reine drive, then the ground
// between the gate and the pavilions.
export function forecourtTrees(): Planting[] {
  const trees: Planting[] = []
  const open = (x: number, z: number, r: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7].every((k) =>
      walkable(x + r * Math.cos(k * 0.785), z + r * Math.sin(k * 0.785)),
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
  trees.push({ x: -14.4, z: -196.2, height: 16, width: 0.84, angle: 1.1, airy: true })
  return trees
}

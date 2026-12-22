import * as T from 'three'
import { lamp } from './bridge.ts'
import type { Planting } from './foliage.ts'
import { bush, cedar, hedge, lawn } from './gardens.ts'
import { Mold } from './geometry/mold.ts'
import { both, box, drum, group, oval, relief } from './kit.ts'
import { forecourt, honourGate, places, walkable } from './model.ts'

// The ground on both sides of the Porte d'honneur. Postcard 696 gives the
// positions. A46138S shows the hedges, chains and lamp along the avenue, and
// A47920 the banded mast and the wrought leaves of the entrance.
const iron = 0x25282a,
  blue = 0x2f3652,
  coral = 0xc07a5a,
  silver = 0xd3d5d1

const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

// One leaf hinged on its left edge, 1.9 m wide. Fountains of small arches
// repeat the pattern of the great screens.
function leaf() {
  const g = new Mold()
  const w = 1.9,
    h = 1.75
  for (const y of [0.12, 0.45, h - 0.12])
    g.line([[0, y, 0], [w, y, 0]], 0.021, 4)
  for (let i = 0; i <= 12; i++) {
    const x = (i * w) / 12
    g.line([[x, 0.08, 0], [x, i % 3 ? h - 0.12 : h + 0.1, 0]], i % 6 ? 0.011 : 0.024, 4)
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4 + (j % 2); i++) {
      const x = ((i + (j % 2 ? 0 : 0.5)) * w) / 4,
        y = 0.55 + j * 0.27
      for (const r of [0.21, 0.13]) {
        const arc: [number, number, number][] = []
        for (let k = 0; k <= 8; k++) {
          const a = (k * Math.PI) / 8
          arc.push([Math.min(w, Math.max(0, x + r * Math.cos(a))), y + r * Math.sin(a), 0])
        }
        g.line(arc, 0.013, 4)
      }
    }
  return g.geometry()
}
function pier(x: number, z: number) {
  box(x, 0, z, 0.46, 2.05, 0.46, iron)
  for (const y of [0.06, 1.62]) box(x, y, z, 0.54, 0.09, 0.54, iron)
  for (let i = -2; i <= 2; i++) box(x + 0.09 * i, 0.2, z, 0.035, 1.38, 0.49, iron)
  box(x, 2.05, z, 0.56, 0.08, 0.56, iron)
  box(x, 2.13, z, 0.36, 0.1, 0.36, iron)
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
function links(span: number) {
  const g = new Mold()
  const sag = Array.from({ length: 9 }, (_, i): [number, number, number] => {
    const t = i / 8
    return [0, 0.86 - 0.72 * t * (1 - t), t * span]
  })
  g.line(sag, 0.017, 4)
  return g.geometry()
}

// A47920. Painted bands above three short posts, joined by a cross arm.
function bandedMast(h: number) {
  box(0, 0, 0, 0.92, 0.34, 0.92, 0x5e4a40)
  for (let i = 0, y = 0.3; y < h - 0.4; i++) {
    const long = 0.55 + 0.85 * (i % 2)
    const top = Math.min(h, y + long)
    const r = 0.13 - 0.055 * (y / h)
    drum(0, y, 0, r, top - y, i % 2 ? coral : blue, 10)
    drum(0, top - 0.05, 0, r + 0.008, 0.07, silver, 10)
    y = top
  }
  oval(0, h, 0, 0.26, 0.26, 0.26, 0xb99a54)
  for (const [dx, dz, top, c] of [
    [-0.36, 0, 2.6, coral],
    [0.36, 0, 2.6, coral],
    [0, -0.36, 3.5, blue],
    [0, 0.36, 3.5, blue],
  ]) {
    box(dx, 0.2, dz, 0.17, top, 0.17, c)
    oval(dx, top + 0.2, dz, 0.2, 0.2, 0.2, silver)
  }
  box(0, 2.42, 0, 1.5, 0.17, 0.13, 0x3a3437)
  // Pennants on two halyards from the head to the arm.
  for (const s of both)
    relief('honour-pennants' + h, () => pennants(h), 0, 0, 0, 1, 1, 1, s < 0 ? 0x8d4138 : 0x39406a, s < 0 ? 180 : 0)
}
function pennants(h: number) {
  const g = new Mold()
  const at = (t: number) => new T.Vector3(0.7 - 0.6 * t - 0.25 * Math.sin(Math.PI * t), 2.6 + t * (h - 3), 0)
  g.cord(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.008, 3)
  const n = Math.round(h * 1.3)
  for (let i = 1; i < n; i++) {
    const p = at(i / n),
      swing = 0.1 * Math.sin(i * 2.1)
    const a = g.vertex(p),
      b = g.vertex(at((i + 0.34) / n)),
      c = g.vertex(p.clone().add(new T.Vector3(0.26, -0.22, swing)))
    // Both faces show.
    g.indices.push(a, b, c, a, c, b)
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
  for (const { x, z } of forecourt.piers) pier(x, z)
  // One pair of leaves is shut. The leaf of the carriageway stands open.
  const [west, first, second] = forecourt.piers
  relief('honour-leaf', leaf, first.x + 0.2, 0, first.z, 1, 1, 1, iron)
  relief('honour-leaf', leaf, second.x - 0.2, 0, second.z, 1, 1, 1, iron, 180)
  relief('honour-leaf', leaf, west.x, 0, west.z - 0.2, 1, 1, 1, iron, 90)
  for (const m of forecourt.masts)
    if (m.banded) group(m.x, 0, m.z, 12, () => bandedMast(m.h))
    else {
      drum(m.x, 0, m.z, 0.42, 0.5, silver, 12, 0.8)
      drum(m.x, 0.4, m.z, 0.1, m.h - 0.4, silver, 10, 0.55)
      oval(m.x, m.h, m.z, 0.24, 0.24, 0.24, 0xb99a54)
    }
  for (const { x, z } of forecourt.lamps) lamp(x, z, 3.7)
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
    [0, 1, 2, 3, 4, 5, 6, 7].every((k) => walkable(x + r * Math.cos(k * 0.785), z + r * Math.sin(k * 0.785)))
  function row(offset: number, a: number, b: number, shift: number) {
    for (let x = a + shift, i = 0; x < b; x += 6.9, i++) {
      const seed = x * 0.37 + offset
      const u = x + 1.5 * (wave(seed) - 0.5),
        v = -156 - 0.1 * u + offset + 1.1 * (wave(seed + 5) - 0.5)
      if (!open(u, v, 1.5)) continue
      const r = wave(seed + 11)
      trees.push({ x: u, z: v, height: 17.2 + 3.6 * r, width: 0.88 + 0.14 * wave(seed + 3), angle: 6.283 * wave(seed + 7) })
    }
  }
  // South of the drive, before Belgium. Then three rows north of it.
  row(7.2, 21, 62, 0)
  row(-7, 24, 62, 2.2)
  row(-14.2, 31, 45, 0)
  row(-21.4, 38, 45, 0)
  // The same rows beyond Italy and the clock tower.
  row(8.4, -62, -34, 0)
  row(-7.4, -62, -40, 3)
  row(-15.4, -62, -40, 0)
  row(-23.4, -62, -40, 2)
  // The thin tree beside the avenue in A46138S.
  trees.push({ x: -13.5, z: -200.4, height: 12.4, width: 0.92, angle: 1.1 })
  return trees
}

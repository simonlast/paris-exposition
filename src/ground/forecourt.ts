import { windBearing } from '../kit/flags/index.ts'
import { raise } from '../kit/flags/mast.ts'
import * as T from 'three'
import type { Planting } from '../plants/foliage.ts'
import { bush, hedge, lawn, sheet, sward, turfed } from '../plants/gardens.ts'
import { Mold } from '../geometry/mold.ts'
import { carriageGate } from '../places/honour/honour.ts'
import { both, box, drum, finish, group, oval, relief } from '../kit/kit.ts'
import {
  avenueLamp,
  changeSign,
  pickets,
  postcards,
  streetLamp,
  tallLamp,
  trefoil,
  writtenBoard,
} from '../places/honour/street.ts'
import { forecourt, honourGate, places, clearGround } from '../world/model.ts'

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
// and four orange ones, with a weathered arm for the halyards along x. All of it
// is timber with flat sides, planed but for the arm, and sharp edges between them.
const sidesFlat = (g: T.BufferGeometry) => {
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}
// The cap of a post, in halves of its width: a straight collar under a low dome.
const cap = () =>
  sidesFlat(
    new T.LatheGeometry(
      [
        [0.9, 0],
        [1.13, 0],
        [1.13, 1.02],
        [1.07, 1.36],
        [0.86, 1.68],
        [0.5, 1.87],
        [0, 1.92],
      ].map(([r, y]) => new T.Vector2(r, y)),
      8,
    ),
  )
// Posts and pole turn a side, not an edge, to whoever comes from the bridge a little east of them.
const pole = (taper: number) => () => sidesFlat(new T.CylinderGeometry(taper, 1, 1, 8))
const upright = (x: number, y: number, z: number, r: number, h: number, c: number, taper = 1) =>
  relief('honour-pole' + taper.toFixed(3), pole(taper), x, y + h / 2, z, r, h, r, c)
// One arm, from the posts outward: a trunk hewn to eight sides, a little thicker at its end.
const arm = () => {
  const g = new T.CylinderGeometry(0.13, 0.112, 1.46, 8, 5).rotateY(Math.PI / 8)
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    // Rings bend a little, so no edge runs like a ruler.
    const y = at.getY(i)
    at.setX(i, at.getX(i) + 0.007 * Math.sin(y * 7 + 1))
    at.setZ(i, at.getZ(i) + 0.006 * Math.sin(y * 11))
  }
  return sidesFlat(g.rotateZ(-Math.PI / 2).translate(0.76, 0, 0))
}
// A washer with the head of its bolt, facing z.
const bolt = () => {
  const g = new T.LatheGeometry(
    [
      [0.058, 0],
      [0.056, 0.014],
      [0.03, 0.019],
      [0.028, 0.034],
      [0, 0.038],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  return g.rotateX(Math.PI / 2)
}
const mark = () => new T.SphereGeometry(0.5, 8, 6).scale(0.085, 0.034, 0.012)
function bandedMast(h: number) {
  const orange = 0xae7657,
    navy = 0x484c62,
    brass = 0xa0946f,
    oak = 0x6a5b4e,
    grey = 0x69665f
  box(0, 0, 0, 0.84, 0.36, 0.36, oak)
  box(0, 0.34, 0, 0.9, 0.05, 0.42, oak)
  for (const s of both)
    for (let k = -4; k <= 4; k++) oval(k * 0.088, 0.285, s * 0.182, 0.034, 0.034, 0.012, 0xb3ab93)
  const post = (x: number, z: number, r: number, top: number, c: number) => {
    const under = top - 1.92 * r
    upright(x, 0, z, r, under + 0.02, c)
    relief('honour-post-cap', cap, x, under, z, r, r, r, brass)
    // Three small pale marks under each cap, one above the other.
    if (c === navy)
      for (const s of both)
        for (let i = 0; i < 3; i++)
          relief(
            'honour-post-mark',
            mark,
            x + s * r * 0.354,
            under - 0.06 - 0.066 * i,
            z + s * r * 0.854,
            1,
            1,
            1,
            0xd6d2c6,
            -22.5,
          )
  }
  finish('paint', () => {
    for (const s of both) {
      post(s * 0.29, 0, 0.122, 4.41, navy)
      post(s * 0.7, 0, 0.11, 3.46, orange)
      post(0, s * 0.7, 0.11, 1.36, orange)
    }
  })
  // Both arms lie before the posts. The western one begins beyond the blue post, the other crosses it.
  finish('timber', () => {
    relief('honour-mast-arm', arm, 0.15, 3.03, 0.235, 0.9, 1, 1, grey)
    relief('honour-mast-arm', arm, -0.28, 3.03, 0.18, 0.82, 1, 1, grey, 180)
  })
  for (const x of [-1.3, -0.7, -0.48, 0.29, 0.7, 1.3])
    relief('honour-mast-bolt', bolt, x, 3.03, x < 0 ? 0.297 : 0.352, 1, 1, 1, 0x7a6248)
  const r = (y: number) => 0.152 - (0.085 * y) / h
  let y = 0.4,
    i = 0
  finish('paint', () => {
    while (y < h) {
      const top = y < 4.5 ? 4.55 : y < 5.4 ? y + 0.27 : Math.min(h, y + 0.45)
      upright(0, y, 0, r(y), top - y, i % 2 ? navy : orange, r(top) / r(y))
      if (top < 5.5) upright(0, top - 0.05, 0, r(top) + 0.018, 0.1, brass)
      y = top
      i++
      // The short bands between the collars are all blue.
      if (y < 5.3) i = 1
    }
  })
  oval(0, h, 0, 0.42, 0.42, 0.42, 0xb99a54)
  for (const s of both) pennants(h, s)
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
// Small flags hang from the halyard. Most are rust and some olive, as far as
// A47920 shows, tied on by hand and never quite even.
function pennants(h: number, side: number) {
  const n = 20
  for (let i = 0; i < n; i++) {
    const roll = (k: number) =>
      (Math.abs(Math.sin((i + 1) * 12.9898 + side * 4.1 + k * 78.233)) * 43758.5453) % 1
    const a = line(h, (i + 0.8 + 0.3 * roll(1)) / n)
    raise('bunt', roll(2) < 0.36 ? 'olive' : 'rust', side * a.x, a.y, side * a.z, 0.02, {
      tape: false,
      size: 0.56 + 0.18 * roll(3),
      bearing: windBearing + 50 * (roll(4) - 0.5),
      begin: 20 * roll(5),
    })
  }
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
          hedge(x + side * 0.8, middle, 0.62, length, h, 0, 1)
          lawn(x + side * 1.5, middle, 0.8, length, 0.07)
          continue
        }
        // The street lies at 0.03, and turf at the same height vanished in it.
        // Along the avenue it is one clipped hedge from door to door, which
        // turns round the foot of the pillar. A46137S, CNAM-III-5.
        const south = front - 1.1,
          turn = front - run - 1.08
        hedge(x - s, (south + turn - 0.62) / 2, 0.62, south - turn + 0.62, h, 0, 1)
        hedge(x + s * 0.53, turn - 0.31, 2.44, 0.62, h, 0, 1)
        lawn(x - s * 1.55, (south + turn - 1) / 2, 0.5, south - turn + 1, 0.07)
        lawn(x + s * 0.2, turn - 0.86, 3.1, 0.5, 0.07)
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
      tallLamp(m.x, m.z, 0, 4, m.h)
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
  hedge(35.1, -197.85, 1.7, 1.25, 1, 0, 1)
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
  // The cedars on the lawn. 696 gives the spread of the old one from above, and
  // CCA 361426 the height of both and the open tiers of the younger.
  const [old, young] = forecourt.cedars
  trees.push({ x: old.x, z: old.z, height: 10.4, width: 0.72, angle: 0.4, exact: true, cedar: true })
  trees.push({ x: young.x, z: young.z, height: 10.9, width: 0.34, angle: 2.9, exact: true, cedar: true })
  // Plan VI stops short of the gate here. Postcard 696 shows one dark mass of
  // crowns from the pavilions up to the pillars, A46338S the same crowns behind
  // the right-hand pillars. Plan VII has this trunk, and the one inside the Nacrolaque.
  for (const [x, z, height, angle] of [[37.2, -183.6, 17.6, 4.1]])
    trees.push({ x, z, height, angle, width: 0.92, round: true })
  return trees
}

// The French and foreign galleries: one tiled porch 172 m long on marble posts,
// with halls behind it and two planted courts. Bays run along x, avenue at +z,
// and the post line is z = 0. A45489, A45557S, A45594S and A47055S.
import * as T from 'three'
import { box, group, relief, both } from '../kit.ts'
import {
  ball,
  blend,
  blooms,
  clamp,
  figure,
  fuse,
  hedge,
  limb,
  model,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from '../southKit.ts'
import { claustra, cloud, marble, mix, shade } from './plumet.ts'
import { awning, tufts } from './wineTower.ts'
import { inset, line, pitch, runs } from './towerSites.ts'

const L = pitch,
  back = -21.84,
  wall = 0xefe6d6,
  pale = 0xf8f2e5,
  slate = 0x3c3f40
type Side = 'west' | 'east'

// One polished face at 4 cm, turned four times for a post.
const postFace = (side: Side) =>
  sheet(
    11,
    125,
    (u, v): V3 => [(u - 0.5) * 0.42, 0.1 + v * 4.66, 0.21],
    (x, y) => marble(side === 'west' ? 'grey' : 'rouge', x * 1.3 + 3.7, y),
  )
function collars() {
  const parts = [0.9, 1.9, 3.85].map((y) => slab(0, y, 0, 0.445, 0.045, 0.445, 0x33383a))
  return fuse(
    ...parts,
    slab(0, 0.1, 0, 0.47, 0.08, 0.47, 0x77797a),
    slab(0, 4.74, 0, 0.47, 0.13, 0.47, slate),
  )
}
function post(side: Side, z: number) {
  relief('gallery-collars', collars, 0, 0, z, 1, 1, 1, 0xffffff)
  for (let k = 0; k < 4; k++)
    relief('gallery-stone-' + side, () => postFace(side), 0, 0, z, 1, 1, 1, 0xffffff, k * 90)
}

// Structure of one bay over the porch, common to halls and courts.
function porch() {
  const parts: T.BufferGeometry[] = []
  parts.push(slab(0, 0, -2.3, L, 0.1, 5.2, (x, _y, z) => mix(0xe3d9c8, 0xcabfae, cloud(x * 2, z * 2))))
  parts.push(slab(0, 0, 0.36, L, 0.105, 0.16, 0xc4b9a6))
  parts.push(slab(0, 5.2, -2.5, L, 0.1, 5, 0xeeebe5), slab(0, 5.9, -2.6, L, 0.1, 4.4, 0xc7b7a4))
  parts.push(slab(-L / 2, 4.93, -2.45, 0.24, 0.28, 4.8, 0xe3dfd8))
  // Trough above the tiles, with the small blocks which carry it.
  parts.push(slab(0, 6, -0.62, L, 0.34, 0.5, pale), slab(0, 6.32, -0.6, L, 0.08, 0.6, pale))
  parts.push(slab(0, 6.4, -0.62, L, 0.02, 0.44, 0x5c4c37))
  for (let i = 0; i < 8; i++) parts.push(slab((i - 3.5) * (L / 8), 5.86, -0.35, 0.22, 0.24, 0.3, wall))
  return fuse(...parts)
}

function roofBay() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const z = -2.7
  // Clerestory: five square lights between bracketed piers.
  add(slab(0, 5.9, z - 0.15, L, 1.12, 0.3, wall), slab(0, 7.62, z - 0.15, L, 0.25, 0.3, wall))
  for (let i = 0; i <= 5; i++) add(slab((i - 2.5) * 1.0, 7, z - 0.15, 0.42, 0.65, 0.3, wall))
  for (const i of both)
    add(
      slab(i * (L / 2 - 0.16), 5.9, z, 0.32, 1.95, 0.42, wall),
      slab(i * 2.86, 7, z - 0.15, 0.4, 0.65, 0.3, wall),
    )
  add(slab(0, 6.9, z + 0.05, L, 0.09, 0.2, pale))
  // Cornice on curved consoles, one at each bay line and one between.
  for (const x of [-L / 2, 0, L / 2]) {
    const q = new T.Shape()
    q.moveTo(0, 6.9)
    q.lineTo(0.12, 6.9)
    q.quadraticCurveTo(0.2, 7.5, 0.72, 7.72)
    q.lineTo(0.72, 7.9)
    q.lineTo(0, 7.9)
    q.closePath()
    const c = new T.ExtrudeGeometry(q, { depth: 0.22, curveSegments: 6, bevelEnabled: false })
    add(
      painted(
        c
          .translate(0, 0, -0.11)
          .rotateY(-Math.PI / 2)
          .translate(x, 0, z),
        wall,
      ),
    )
  }
  const band = (o: number, y: number, O: number, Y: number, paint: number) =>
    add(sheet(1, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, z + o + (O - o) * v], paint))
  band(0.05, 7.8, 0.82, 7.8, 0xb9ae9b)
  parts[parts.length - 1].index!.array.reverse()
  band(0.82, 7.78, 0.82, 7.98, pale)
  band(0.82, 7.98, 0.94, 8.06, pale)
  band(0.94, 8.06, 0.94, 8.32, pale)
  band(0.94, 8.32, 0.8, 8.4, shade(pale, 0.92))
  // Roof slopes: flat interlocking tiles laid in visible courses.
  const course = 13,
    cell = 16
  const slope = (o: number, y: number, O: number, Y: number) => {
    for (let k = 0; k < course; k++) {
      const a = k / course,
        b = (k + 1) / course
      add(
        sheet(
          cell,
          1,
          (u, v): V3 => {
            const t = a + (b - a) * v
            return [(o > O ? u - 0.5 : 0.5 - u) * L, y + (Y - y) * t + 0.03 * (1 - v), o + (O - o) * t]
          },
          (x, _y, w) => mix(0xb9a48b, 0x8e8272, cloud(x * 2.6, w * 1.4)),
        ),
      )
    }
  }
  slope(-1.86, 8.38, -12.25, 12.4)
  slope(back - 0.5, 8.5, -12.25, 12.4)
  add(slab(0, 12.36, -12.25, L, 0.2, 0.4, 0xa39078))
  // The plain outer elevation: pilasters, a high window strip and gutter.
  for (const i of both) add(slab(i * (L / 2 - 0.2), 0, back - 0.05, 0.4, 8.3, 0.4, wall))
  add(
    slab(0, 8.2, back - 0.2, L, 0.28, 0.6, pale),
    slab(0, 0, back - 0.02, L, 0.9, 0.24, shade(wall, 0.82)),
  )
  add(slab(0, 5.6, back - 0.05, 4.4, 0.14, 0.3, pale), slab(0, 7.4, back - 0.05, 4.4, 0.14, 0.3, pale))
  for (let i = 0; i < 6; i++) add(slab((i - 2.5) * 0.84, 5.7, back - 0.03, 0.14, 1.75, 0.18, pale))
  return fuse(...parts)
}
function roofGlass() {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.0
    parts.push(slab(x, 7, -2.87, 0.58, 0.62, 0.02, (_x, y) => mix(0x26302f, 0x687370, (y - 7) * 1.5)))
    parts.push(
      slab(x, 7, -2.84, 0.035, 0.62, 0.03, 0x4c5552),
      slab(x, 7.29, -2.84, 0.58, 0.035, 0.03, 0x4c5552),
    )
  }
  parts.push(
    slab(0, 5.72, back + 0, 4.2, 1.7, 0.06, (_x, y) => mix(0x2a3432, 0x64706d, (y - 5.7) * 0.6)),
  )
  const q = fuse(...parts)
  q.name = 'glazed clerestory'
  return q
}

// A polished slab on the back wall, veined at about 6 cm.
const slabbed = (
  kind: 'grey' | 'rouge' | 'portor' | 'blue',
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
) => {
  const wide = kind === 'rouge' ? 0.45 : 1
  return sheet(
    Math.ceil(w / 0.065),
    Math.ceil(h / 0.065),
    (u, v): V3 => [x + (u - 0.5) * w, y + v * h, z],
    (X, Y) => marble(kind, X * wide + seed * 5.3, Y * wide + seed),
  )
}
const terracotta = (x: number, y: number, z: number, w: number, h: number) =>
  sheet(
    Math.ceil(w / 0.3),
    Math.ceil(h / 0.3),
    (u, v): V3 => [x + (u - 0.5) * w, y + v * h, z],
    (X, Y) => mix(0x8f5f48, 0xa67a5e, cloud(X * 1.5, Y * 1.2)),
  )
const octagon = (
  x: number,
  y: number,
  z: number,
  rw: number,
  rh: number,
  inset: number,
  paint: number,
) => {
  const q = new T.Shape(
    [
      [-1, 0.62],
      [-1, -0.62],
      [-0.6, -1],
      [0.6, -1],
      [1, -0.62],
      [1, 0.62],
      [0.6, 1],
      [-0.6, 1],
    ].map(([a, b]) => new T.Vector2(x + a * rw, y + b * rh)),
  )
  return painted(
    new T.ExtrudeGeometry(q, { depth: inset, bevelEnabled: false }).translate(0, 0, z),
    paint,
  )
}
// Hall fronts. Two alternating bays on each side.
function shopfront(side: Side, odd: boolean) {
  const matt: T.BufferGeometry[] = [],
    z = -4.88
  const add = (...q: T.BufferGeometry[]) => matt.push(...q)
  const n = odd ? 1 : 0
  if (side === 'west') {
    add(
      terracotta(0, 1.45, z + 0.01, L, 3.75),
      slab(0, 0.1, z, L, 1.3, 0.1, 0xd9cdb9),
      slab(0, 1.4, z, L, 0.07, 0.16, 0xc4b69f),
    )
    add(slab(0, 4.95, z, L, 0.25, 0.12, 0xcfc3af))
    for (const i of both) add(slab(i * (L / 2 - 0.13), 0.1, z, 0.26, 5.1, 0.16, 0xe4dac8))
  } else {
    add(
      slab(0, 0.1, z, L, 5.1, 0.02, 0x5a4a40),
      slab(0, 4.8, z, L, 0.4, 0.14, 0xb9a68d),
      slab(0, 0.1, z, L, 0.32, 0.12, 0x26221f),
    )
    for (const i of both) add(slab(i * (L / 2 - 0.12), 0.1, z + 0.02, 0.24, 4.7, 0.2, 0xc7b59b))
  }
  // Transom frame and door furniture on the portal.
  const w = side === 'west' ? 2.6 : 2.3,
    c = odd ? 0.9 : -0.9
  for (const i of both) add(slab(c + i * (w / 2 + 0.05), 0.1, z + 0.08, 0.1, 4.75, 0.16, 0xd8d0c2))
  add(
    slab(c, 4.12, z + 0.1, w, 0.09, 0.14, 0xd8d0c2),
    slab(c, 4.8, z + 0.1, w + 0.2, 0.1, 0.18, 0xd8d0c2),
  )
  for (let i = 1; i < 4; i++)
    add(slab(c - w / 2 + (i * w) / 4, 4.2, z + 0.1, 0.05, 0.62, 0.07, 0x39403f))
  if (side === 'east') {
    // White bust on a black marble plinth in every other bay.
    const x = -c * 1.55
    add(
      slab(x, 0.1, z + 0.5, 0.62, 0.12, 0.62, 0x161718),
      slab(x, 1.42, z + 0.5, 0.56, 0.07, 0.56, 0x1f2021),
    )
    const bust = blend(
      0.07,
      ball([0, 0.67, 0.02], 0.125, [0.85, 1.15, 1]),
      limb([0, 0.38, 0], [0, 0.55, 0], 0.07),
      limb([-0.17, 0.32, 0], [0.17, 0.32, 0], 0.1),
      limb([0, 0.1, 0.02], [0, 0.34, 0.02], 0.12, 0.14),
      ball([0, 0.64, 0.15], 0.024),
      ball([0, 0.72, -0.045], 0.135),
    )
    if (odd)
      add(model(bust, [-0.32, 0.02, -0.24], [0.32, 0.9, 0.24], 26, 0xe9e4da).translate(x, 1.44, z + 0.5))
    else
      add(
        vase(
          [
            [0, 0],
            [0.12, 0],
            [0.09, 0.08],
            [0.2, 0.3],
            [0.24, 0.5],
            [0.12, 0.7],
            [0.17, 0.78],
          ],
          16,
          0xdad2c0,
        ).translate(x, 1.48, z + 0.5),
      )
  }
  const q = fuse(...matt)
  q.name = 'front ' + side + n
  return q
}
function shopglass(side: Side, odd: boolean) {
  const parts: T.BufferGeometry[] = [],
    z = -4.8
  const c = odd ? 0.9 : -0.9,
    w = side === 'west' ? 2.6 : 2.3
  parts.push(
    slabbed(side === 'west' ? 'grey' : odd ? 'portor' : 'blue', c, 0.1, z, w, 4.05, odd ? 1 : 2),
  )
  parts.push(slab(c, 4.2, z, w, 0.62, 0.03, (x) => mix(0x9fa9a5, 0xc4cbc5, cloud(x * 2, 1))))
  if (odd) {
    // A pair of doors with a bronze edge.
    parts.push(
      slab(c, 0.12, z + 0.04, 1.5, 2.75, 0.06, 0x7e6545),
      slab(c, 0.2, z + 0.06, 1.36, 2.6, 0.06, 0x202a2a),
    )
    parts.push(slab(c, 0.2, z + 0.1, 0.05, 2.6, 0.05, 0x8d7450))
    for (const i of both) parts.push(slab(c + i * 0.09, 1.1, z + 0.13, 0.03, 0.4, 0.04, 0xb89a64))
  } else {
    parts.push(
      octagon(c, 2.25, z, 0.72, 1.05, 0.06, 0x6c6250),
      octagon(c, 2.25, z, 0.64, 0.97, 0.08, 0x28333a),
    )
    for (const i of both) parts.push(slab(c + i * 0.22, 1.35, z + 0.09, 0.03, 1.8, 0.03, 0x8b8168))
    parts.push(slab(c, 2.24, z + 0.09, 1.2, 0.03, 0.03, 0x8b8168))
  }
  if (side === 'east') {
    // Shop windows and mirrored panels between red marble uprights.
    const x = -c * 1.42
    parts.push(slabbed('rouge', x, 0.42, z, 2.9, 4.36, 3))
    parts.push(
      slab(x, 1.0, z + 0.01, 1.7, 3.1, 0.05, 0xcab58c),
      slab(x, 1.08, z + 0.02, 1.54, 2.94, 0.06, (_x, y) => mix(0x4b5554, 0xa9b1ab, (y - 1) / 3)),
    )
    parts.push(slabbed('portor', x, 0.2, -4.12, 0.5, 1.24, 4))
    for (const i of both) {
      const q = slabbed('portor', 0, 0.2, 0.25, 0.5, 1.24, 6 + i)
      parts.push(q.rotateY((i * Math.PI) / 2).translate(x, 0, -4.37))
    }
  }
  const q = fuse(...parts)
  q.name = 'glazed front'
  return q
}

// A gable end. Outline follows the roof; front +z after it is turned.
function gable() {
  const q = new T.Shape()
  q.moveTo(-4.9, 0)
  q.lineTo(-4.9, 5.9)
  q.lineTo(-2.7, 5.9)
  q.lineTo(-2.7, 8.5)
  q.lineTo(-12.25, 12.75)
  q.lineTo(back - 0.2, 8.85)
  q.lineTo(back - 0.2, 0)
  q.closePath()
  // The profile lies across the hall. Its own x becomes local z.
  const body = painted(
    new T.ExtrudeGeometry(q, { depth: 0.34, bevelEnabled: false }).rotateY(-Math.PI / 2),
    wall,
  )
  const parts = [body]
  const cap = (a: number, y: number, b: number, Y: number) => {
    const l = Math.hypot(b - a, Y - y)
    const g = new T.BoxGeometry(0.5, 0.16, l).rotateX(-Math.atan2(Y - y, b - a))
    parts.push(painted(g.translate(-0.17, (y + Y) / 2 + 0.05, (a + b) / 2), pale))
  }
  cap(-12.25, 12.75, -2.5, 8.45)
  cap(back - 0.3, 8.8, -12.25, 12.75)
  return fuse(...parts)
}

// Draped dancers among pale veils on a blue ground. Composed for this model
// after the subject and colours visible in A45415, not traced.
function mural() {
  const from = -7.04,
    wide = 12.3
  // Centre, foot, height, lean and robe of each figure.
  const people: [number, number, number, number, number][] = [
    [-5.75, 0.45, 2.7, 0.06, 0xb3bccb],
    [-4.35, 0.3, 3, -0.04, 0xe9dfcc],
    [-3.35, 0.35, 3.05, 0.03, 0xa58a83],
    [-2.3, 0.3, 3.15, -0.03, 0xe5d6c0],
    [1.4, 1.3, 2.7, 0.35, 0xd7d3cc],
    [3.6, 1.1, 2.9, -0.25, 0xe9e2d2],
  ]
  // Centre, radii and turn of each veil.
  const veils: [number, number, number, number, number][] = [
    [-5.9, 1.9, 1.15, 1.75, 0.5],
    [-4.9, 1.05, 1.5, 0.85, -0.5],
    [-2.6, 3.6, 0.95, 1.3, 0.2],
    [-1.1, 1.9, 0.95, 2.1, -0.55],
    [0.4, 4.1, 2.1, 0.62, 0.5],
    [2.7, 2, 1.8, 1, 0.3],
    [4.6, 3, 0.7, 2, -0.3],
  ]
  return sheet(
    164,
    78,
    (u, v): V3 => {
      const x = from + u * wide
      return [x, 5 + v * (6.05 - 0.26 * Math.abs(x + 0.5)), 0]
    },
    (x, y) => {
      const Y = y - 5,
        top = 6.05 - 0.26 * Math.abs(x + 0.5)
      let c = mix(0x7f95c4, 0xa9b6d2, cloud(x * 0.9, Y * 1.3))
      for (const [cx, cy, w, h, a] of veils) {
        const p = (x - cx) * Math.cos(a) + (Y - cy) * Math.sin(a),
          q = (Y - cy) * Math.cos(a) - (x - cx) * Math.sin(a)
        const d = Math.hypot(p / w, q / h) + 0.12 * Math.sin(Math.atan2(q / h, p / w) * 5 + cx)
        const fold = 0.34 + 0.34 * Math.sin((p * 6.5) / w + (q * 2.4) / h + cx)
        if (d < 1) c = mix(0xf3f0e8, 0xa3adbf, clamp(fold + 0.4 * (d - 0.6)))
      }
      if (Y < 0.45 + 0.12 * Math.sin(x * 2)) c = mix(0xc9c6bd, 0xeae5da, cloud(x * 2, Y * 6))
      const flesh = 0xddb698,
        dusk = 0xa98069
      for (const [px, foot, h, lean, robe] of people) {
        const t = (Y - foot) / h
        if (t < 0 || t > 1.02) continue
        const d = x - px - lean * (Y - foot) - 0.05 * Math.sin(t * 6 + px)
        const half =
          t < 0.5
            ? 0.22 + 0.1 * Math.sin(t * 6) + 0.12 * (0.5 - t)
            : t < 0.62
              ? 0.25 - 0.8 * (t - 0.5)
              : 0.155 + 0.55 * (t - 0.62)
        // Arms link the group at shoulder height.
        const arm = Math.abs(Y - foot - h * (0.74 - 0.2 * Math.abs(d) + 0.22 * d * d))
        if (Math.abs(d) < 0.78 && arm < 0.065) c = mix(flesh, dusk, arm * 10)
        if (t < 0.8 && Math.abs(d) < half) {
          const fold = 0.5 + 0.5 * Math.sin(d * 26 + t * 5)
          c =
            t > 0.7
              ? mix(flesh, dusk, Math.abs(d) / half)
              : mix(robe, shade(robe, 0.68), 0.55 * fold + (0.4 * Math.abs(d)) / half)
        }
        if (t >= 0.78 && t < 0.85 && Math.abs(d) < 0.075) c = dusk
        if (Math.hypot(d * 1.2, Y - foot - h * 0.9) < 0.21) c = t > 0.925 || d < -0.1 ? 0x6b4a37 : flesh
      }
      if (Math.min(x - from, from + wide - x, Y, top - Y) < 0.075) c = 0x98958e
      return c
    },
  )
}
function courtDoor() {
  const parts: T.BufferGeometry[] = [],
    c = -4.6
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(slab(c, 0.05, 0.03, 1.77, 4.25, 0.06, 0x7c5238), slab(c, 4.3, 0.1, 2.9, 0.16, 0.3, pale))
  add(slab(c, 0, 0.3, 2.6, 0.14, 0.6, 0xc4b9a6))
  // A robed figure among leaves, carved in shallow oak relief.
  const oak = (_x: number, y: number, z: number) =>
    mix(0x5e3d29, 0xa8754f, z * 2.2 + 0.12 * Math.sin(y * 9))
  const body = model(figure(3, 0.05, [2.5, 0.8], true), [-1, -0.05, -0.5], [1.1, 3.5, 0.6], 62, oak)
  add(body.scale(0.8, 1, 0.3).translate(c, 0.45, 0.07))
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1,
      y = 0.4 + (i / 34) * 3.75
    const leaf = new T.IcosahedronGeometry(1, 1)
      .scale(0.08, 0.2, 0.05)
      .rotateZ(-side * (0.5 + 0.5 * Math.sin(i * 1.7)))
    const u = side * (0.56 + 0.14 * Math.sin(i * 2.3)) * (i > 28 ? 0.6 : 1)
    add(painted(leaf.translate(u, y, 0.03), oak).translate(c, 0, 0.05))
  }
  for (const i of both) add(slab(c + i * 0.85, 0.05, 0.1, 0.07, 4.25, 0.1, 0x5a3a27))
  // Projecting slab over the leaded windows beside the mural.
  add(slab(3.2, 6.4, 0.65, 9.6, 0.62, 1.3, pale), slab(3.2, 7.02, 0.6, 9.3, 0.1, 1.1, shade(pale, 0.9)))
  add(slab(3.2, 6.15, 0.35, 9, 0.25, 0.7, wall))
  for (const x of [0.4, 4.6]) {
    add(slab(x, 1.4, 0.03, 2.6, 3.7, 0.05, 0x333c3f), slab(x, 1.25, 0.12, 3, 0.16, 0.34, pale))
    for (let i = 0; i <= 4; i++) add(slab(x - 1.3 + i * 0.65, 1.4, 0.08, 0.06, 3.7, 0.06, 0x595f5e))
    for (let i = 1; i < 6; i++) add(slab(x, 1.4 + i * 0.62, 0.08, 2.6, 0.04, 0.04, 0x7d827d))
  }
  // The plinth stops at each side of the door.
  for (const [x, w] of [
    [-6.67, 2.16],
    [1.985, 11.23],
  ])
    add(slab(x, 0, 0.05, w, 0.6, 0.1, shade(wall, 0.84)))
  return fuse(...parts)
}
// Carved porphyry shaft with a bronze group, height about 5.3 m.
function totem() {
  const shaft = turned(
    [
      [0.17, 0],
      [0.18, 0.2],
      [0.155, 0.9],
      ...Array.from({ length: 40 }, (_, i): [number, number] => [0.15, 1 + i * 0.078]),
      [0.22, 4.18],
      [0.22, 4.28],
    ],
    14,
    0x7d5a4a,
  )
  const p = shaft.getAttribute('position'),
    c = shaft.getAttribute('color')
  const tone = new T.Color()
  for (let i = 0; i < p.count; i++) {
    tone.setHex(mix(0x6b5145, 0xc0a695, cloud(p.getX(i) * 12 + p.getZ(i) * 9, p.getY(i) * 5)))
    c.setXYZ(i, tone.r, tone.g, tone.b)
  }
  const man = model(
    figure(1.05, 0.08, [2.5, 0.7]),
    [-0.45, -0.02, -0.25],
    [0.5, 1.25, 0.3],
    34,
    0x3c3a2f,
  )
  return fuse(shaft, man.translate(0, 4.28, 0))
}
function rail() {
  // One 2.2 m length of white palisade and its ball-topped pier.
  const parts = [slab(0, 0.24, 0, 2.2, 0.09, 0.06, pale), slab(0, 1.05, 0, 2.2, 0.09, 0.07, pale)]
  for (let i = 0; i < 9; i++) parts.push(slab(-0.98 + i * 0.245, 0.1, 0, 0.07, 1.05, 0.045, pale))
  parts.push(slab(1.1, 0, 0, 0.36, 1.35, 0.36, pale), slab(1.1, 1.35, 0, 0.46, 0.1, 0.46, pale))
  parts.push(
    turned(
      [
        [0.08, 1.45],
        [0.17, 1.52],
        [0.19, 1.64],
        [0.12, 1.77],
        [0, 1.8],
      ],
      12,
      pale,
    ).translate(1.1, 0, 0),
  )
  return fuse(...parts)
}
function bench() {
  const arch = sheet(
    18,
    5,
    (u, v): V3 => [(u - 0.5) * 2.1, 0.45 + v * (0.35 + 0.5 * Math.sin(u * Math.PI)), -0.28],
    (x, y) => mix(0xb7aea0, 0x8e8779, cloud(x * 4, y * 5)),
  )
  const rear = sheet(
    18,
    1,
    (u, v): V3 => [(0.5 - u) * 2.1, v * (0.8 + 0.5 * Math.sin(u * Math.PI)), -0.42],
    0xa59b8b,
  )
  const top = sheet(
    18,
    1,
    (u, v): V3 => [(u - 0.5) * 2.1, 0.8 + 0.5 * Math.sin(u * Math.PI), -0.28 - 0.14 * v],
    0xc9c0b0,
  )
  return fuse(
    arch,
    rear,
    top,
    slab(0, 0, 0, 2.1, 0.42, 0.55, 0xa99f8f),
    slab(0, 0.42, 0.02, 2.2, 0.07, 0.62, 0xc9bfae),
    ...both.map((i) => slab(i * 1.16, 0, -0.06, 0.24, 0.86, 0.76, 0xb7ad9d)),
  )
}
// The mask fountain of A47055S, 2.5 m high with a basin.
function fountain() {
  const parts = [
    slab(0, 0, -0.3, 1.5, 2.2, 0.5, 0xc9bca4),
    slab(0, 2.2, -0.26, 1.72, 0.12, 0.74, 0xd8ccb5),
    slab(0, 2.32, -0.26, 1.86, 0.24, 0.86, 0xcdc0a8),
  ]
  parts.push(slab(0, 0, -0.02, 0.9, 2.05, 0.1, 0xbfb299), slab(0, 1.2, 0.07, 0.42, 0.5, 0.14, 0xb1a48b))
  parts.push(
    vase(
      [
        [0, 0],
        [0.26, 0],
        [0.2, 0.18],
        [0.42, 0.34],
        [0.74, 0.52],
        [0.8, 0.62],
      ],
      20,
      0xae9f86,
    ).translate(0, 0, 0.4),
  )
  return fuse(...parts)
}

function bay(side: Side, kind: 'hall' | 'court', i: number) {
  relief('gallery-awning', awning, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('gallery-porch', porch, 0, 0, 0, 1, 1, 1, 0xffffff)
  tufts(6.4, -0.36, -L / 2, L / 2, i % 2 ? 'long' : 'short', i)
  if (kind === 'hall') {
    // The long hall stops short of its end posts, at z = 346.9 in A45415.
    const odd = i % 2 === 1,
      cut = i === 6 || i === 20 ? inset / L : 0,
      w = 1 - cut
    group(((i === 6) === (side === 'east') ? 1 : -1) * 0.5 * cut * L, 0, 0, 0, () => {
      relief('gallery-roof', roofBay, 0, 0, 0, w, 1, 1, 0xffffff)
      relief('gallery-roof-glass', roofGlass, 0, 0, 0, w, 1, 1, 0xffffff)
      relief('gallery-front-' + side + odd, () => shopfront(side, odd), 0, 0, 0, w, 1, 1, 0xffffff)
      relief('gallery-shop-' + side + odd, () => shopglass(side, odd), 0, 0, 0, w, 1, 1, 0xffffff)
      box(0, 0, -13.4, L * w, 5.9, 16.9, wall)
      box(0, 5.9, -12.4, L * w, 2.4, 18.8, wall)
    })
  } else {
    // The court side repeats the tiled lip and trough.
    group(0, 0, -4.9, 180, () => relief('gallery-awning', awning, 0, 0, 0, 1, 1, 1, 0xffffff))
    post(side, -4.9)
  }
}

function court(width: number) {
  const deep = back + 4.9,
    mid = (back - 4.9) / 2
  // Paving with a panel of lawn, enclosed by hedges.
  box(0, 0.01, mid, width, 0.05, -deep, 0xc8bda8)
  box(0, 0.05, mid - 0.6, width - 4.6, 0.05, 11.2, 0x647b3e)
  hedge(0, 0.05, back + 0.7, width - 0.8, 2.3, 0.9)
  for (const i of both) hedge(i * (width / 2 - 1.8), 0.05, mid - 0.8, 0.6, 0.75, 9.8)
  blooms(0, 0.08, mid + 4.5, width - 6, 0.5, 0.8, [0xc8432f, 0xe7a54a, 0xe8dccb], false)
  relief('gallery-fountain', fountain, 0, 0.05, back + 3.2, 1.25, 1.25, 1.25, 0xffffff)
  for (const i of both) {
    planting('cone', i * 2.3, 0.05, back + 2.4, 1.1, 3.4, 1.1)
    planting('cone', i * 5.2, 0.05, back + 2.1, 1.3, 4.2, 1.3)
    planting('mound', i * 3.6, 0.05, mid - 2.4, 2, 1, 1.7)
    relief('gallery-bench', bench, i * 3.4, 0.06, -7.4, 1, 1, 1, 0xffffff)
  }
  for (let i = -3; i <= 3; i++) {
    relief('gallery-rail', rail, i * 2.3, 0.05, back - 0.2, 1, 1, 1, 0xffffff)
    if (Math.abs(i) > 1) relief('gallery-rail', rail, i * 2.3, 0.05, -5.7, 1, 1, 1, 0xffffff)
  }
}
// The sculpture court, open to the path on the west. A45415 gives the places:
// a totem at (-61.8, 341.5), its pair at 332, a bench between and a planter.
function sculptureCourt(width: number) {
  const white = 0xffffff,
    mid = (back - 4.9) / 2
  box(0, 0.01, mid, width, 0.05, 17.4, 0xcdc4b2)
  relief('gallery-totem', totem, -6.4, 0.05, -21.85, 1, 1, 1, white, 200)
  relief('gallery-totem', totem, 3.1, 0.05, -21.85, 1, 1, 1, white, 160)
  relief('gallery-bench', bench, -3.6, 0.05, -21.4, 1.2, 1.1, 1.1, white, 180)
  relief('gallery-bench', bench, -3.6, 0.05, -8.2, 1.2, 1.1, 1.1, white)
  // The palisade makes a small enclosure behind both benches.
  for (const z of [-20.8, -8.9])
    for (let i = 0; i < 3; i++) relief('gallery-rail', rail, -4.9 + i * 2.2, 0.05, z, 1, 1, 1, white)
  for (const x of [-6, 0.6])
    for (let i = 0; i < 5; i++) relief('gallery-rail', rail, x, 0.05, -10 - i * 2.3, 1, 1, 1, white, 90)
  box(-7, 0.05, -15.6, 0.75, 0.55, 11.4, 0x5d6f66)
  hedge(-7, 0.5, -15.6, 0.7, 1.15, 11.3)
  box(-2.7, 0.05, -15, 5.6, 0.06, 10.6, 0x6a7d45)
  planting('ball', -2.7, 0.1, -12.5, 1.9, 1.5, 1.9)
  relief('gallery-fountain', fountain, -2.7, 0.05, -15.6, 1, 1, 1, white)
  for (const z of [-20.9, -8.3]) {
    box(8.4, 0.05, z, 0.8, 0.6, 0.8, 0x6b6f64)
    planting('cone', 8.4, 0.6, z, 1.25, 3.2, 1.25)
  }
}

export function longGallery(side: Side) {
  const q = line[side],
    west = side === 'west'
  // Turned to face the avenue, local x runs north on the west side, south on the east.
  const bearing = west ? 270 : 90
  const at = (i: number, fn: () => void) => group(q.post, 0, q.start + i * L, bearing, fn)
  for (let i = 0; i <= 27; i++)
    at(i, () => {
      post(side, 0)
      if (!west && i % 2) box(0, 0.1, -0.3, 0.1, 4.8, 0.1, 0x2f3132)
    })
  for (const r of runs) {
    for (let i = r.from; i < r.to; i++) at(i + 0.5, () => bay(side, r.kind, i))
    if (r.kind === 'court') {
      at((r.from + r.to) / 2, () => (west && r.from === 3 ? sculptureCourt : court)((r.to - r.from) * L))
      continue
    }
    for (const [i, south] of [
      [r.from, false],
      [r.to, true],
    ] as const) {
      const flip = south === west
      // Local x runs north on the west side; at() already counts southward.
      const shift = i === 6 ? inset / L : i === 21 ? -inset / L : 0
      at(i + shift, () => {
        // The west and east frames run opposite ways along the esplanade.
        relief('gallery-gable', gable, flip ? 0 : 0.34, 0, 0, 1, 1, 1, 0xffffff)
        const face = flip ? -0.35 : 0.35
        group(face, 0, -12.8, flip ? 90 : 270, () => {
          if (west && i === 3) relief('gallery-mural', mural, 0, 0, 0.04, 1, 1, 1, 0xffffff)
          if (west && i === 3) relief('gallery-court-door', courtDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
          else relief('gallery-side', sideDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
        })
      })
    }
  }
}
function sideDoor() {
  const parts: T.BufferGeometry[] = []
  for (const x of [-5.2, 0, 5.2]) {
    const door = x === 0
    const w = door ? 1.7 : 1.5,
      y = door ? 0.1 : 1.5,
      h = door ? 3.1 : 1.9
    parts.push(
      slab(x, y, 0.02, w, h, 0.05, (X, Y) =>
        door ? mix(0x6e4b31, 0x9c7049, cloud(X * 7, Y * 7)) : 0x39464a,
      ),
    )
    for (const i of both)
      parts.push(slab(x + i * (w / 2 + 0.09), y - 0.06, 0.05, 0.18, h + 0.1, 0.18, pale))
    parts.push(slab(x, y + h, 0.08, w + 0.6, 0.18, 0.3, pale))
    if (!door) {
      parts.push(
        slab(x, y - 0.14, 0.1, w + 0.4, 0.12, 0.3, pale),
        slab(x, y, 0.06, 0.06, h, 0.05, pale),
        slab(x, y + 1, 0.06, w, 0.05, 0.05, pale),
      )
    } else {
      // Carved leaves in four rows.
      for (let r = 0; r < 4; r++)
        for (const i of both)
          parts.push(slab(i * 0.39, 0.32 + r * 0.72, 0.06, 0.6, 0.56, 0.05, r % 2 ? 0x8a5e3b : 0x7a5134))
      parts.push(slab(0, 0.1, 0.1, 0.05, 3.1, 0.05, 0x4d3422))
    }
  }
  parts.push(slab(0, 0, 0.05, 15, 0.7, 0.1, shade(wall, 0.84)))
  // Shallow pilasters, a string course and a stepped panel fill the gable.
  for (const x of [-7.6, -2.6, 2.6, 7.6]) parts.push(slab(x, 0.7, 0.05, 0.5, 4.5, 0.1, pale))
  parts.push(slab(0, 5.2, 0.08, 15.7, 0.2, 0.18, pale), slab(0, 5.4, 0.05, 15.7, 0.3, 0.1, wall))
  for (const [k, w] of [7.4, 5, 2.6].entries())
    parts.push(
      slab(0, 6.5 + k * 1.15, 0.05, w, 1.15, 0.1, shade(wall, 0.95)),
      slab(0, 7.57 + k * 1.15, 0.07, w + 0.2, 0.08, 0.14, pale),
    )
  for (let i = 0; i < 7; i++)
    parts.push(slab((i - 3) * 0.95, 6.72, 0.1, 0.6, 0.62, 0.06, i % 2 ? 0xb98a5e : 0xc9a878))
  return fuse(...parts)
}

// Lateral halls, 48.9 by 15 m. Eight bays a side; the plan gives only the outline.
function sideBay() {
  const parts: T.BufferGeometry[] = [],
    w = 6.11,
    z = 7.3
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(slab(0, 0, z, w, 0.8, 0.24, shade(wall, 0.82)))
  for (const i of both) {
    add(
      slab(i * (w / 2 - 0.22), 0, z + 0.05, 0.44, 5.5, 0.44, pale),
      slab(i * (w / 2 - 0.22), 5, z + 0.1, 0.5, 0.36, 0.56, pale),
    )
  }
  for (let i = 0; i <= 4; i++) add(slab((i - 2) * 1.17, 1.15, z, 0.16, 3.25, 0.26, pale))
  add(
    slab(0, 1.02, z + 0.06, 5, 0.15, 0.42, pale),
    slab(0, 4.35, z + 0.03, 5, 0.18, 0.34, pale),
    slab(0, 3.4, z, 4.7, 0.09, 0.2, pale),
  )
  for (let i = 0; i < 9; i++) add(slab((i - 4) * 0.56, 4.72, z - 0.05, 0.3, 0.3, 0.14, 0xd7c6a7))
  const prof: [number, number][] = [
    [0.1, 5.4],
    [0.3, 5.5],
    [0.3, 5.7],
    [0.62, 5.78],
    [0.62, 6],
    [0.5, 6.08],
  ]
  for (let k = 1; k < prof.length; k++)
    add(
      sheet(
        1,
        1,
        (u, v): V3 => [
          (u - 0.5) * w,
          prof[k - 1][1] + (prof[k][1] - prof[k - 1][1]) * v,
          z + prof[k - 1][0] + (prof[k][0] - prof[k - 1][0]) * v,
        ],
        pale,
      ),
    )
  for (let k = 0; k < 10; k++)
    add(
      sheet(
        14,
        1,
        (u, v): V3 => {
          const t = (k + v) / 10
          return [(u - 0.5) * w, 6.02 + 2.6 * t + 0.08 * (1 - v), z + 0.7 - (z + 0.7) * t]
        },
        (x, _y, q) => mix(0xb49a80, 0x8b7d6d, cloud(x * 2.4, q * 1.5)),
      ),
    )
  return fuse(...parts)
}
function sideGlass() {
  const parts = [
    slab(0, 1.15, 7.22, 4.7, 3.2, 0.06, (x, y) =>
      mix(0x2b3535, 0x727e79, ((y - 1) / 3.4) ** 2 + 0.1 * cloud(x, y)),
    ),
  ]
  const q = fuse(...parts)
  q.name = 'glazed lateral'
  return q
}
function sideEnd() {
  const q = new T.Shape()
  q.moveTo(-7.7, 0)
  q.lineTo(7.7, 0)
  q.lineTo(7.7, 6.4)
  q.lineTo(5.2, 6.4)
  q.lineTo(5.2, 7.5)
  q.lineTo(2.7, 7.5)
  q.lineTo(2.7, 8.6)
  q.lineTo(1.2, 8.6)
  q.lineTo(1.2, 9.2)
  for (const [x, y] of [
    [-1.2, 9.2],
    [-1.2, 8.6],
    [-2.7, 8.6],
    [-2.7, 7.5],
    [-5.2, 7.5],
    [-5.2, 6.4],
    [-7.7, 6.4],
  ])
    q.lineTo(x, y)
  q.closePath()
  const parts = [painted(new T.ExtrudeGeometry(q, { depth: 0.4, bevelEnabled: false }), wall)]
  for (const [y, w, x] of [
    [6.4, 2.6, 6.45],
    [7.5, 2.6, 3.95],
    [8.6, 1.6, 1.95],
  ])
    for (const i of both) parts.push(slab(i * x, y, 0.2, w, 0.14, 0.6, pale))
  parts.push(slab(0, 9.2, 0.2, 2.6, 0.16, 0.62, pale))
  for (let k = 0; k < 3; k++) {
    for (const i of both)
      parts.push(
        slab(i * (1.55 + k * 0.28), 0, 0.5 - k * 0.08, 0.28, 4.3 + k * 0.3, 0.44 - k * 0.1, pale),
      )
    parts.push(slab(0, 4.05 + k * 0.28, 0.5 - k * 0.08, 3.4 + k * 0.56, 0.28, 0.44 - k * 0.1, pale))
  }
  for (let i = 0; i < 4; i++)
    parts.push(
      slab((i - 1.5) * 0.7, 0.05, 0.42, 0.62, 3.3, 0.08, 0x55483a),
      slab((i - 1.5) * 0.7, 0.85, 0.47, 0.44, 2.2, 0.04, 0x26302f),
    )
  parts.push(slab(0, 0, 0.9, 4.6, 0.12, 1.2, 0xc4b9a6), slab(0, 5.6, 0.45, 4.4, 0.9, 0.12, 0xe1d4bb))
  for (let i = 0; i < 9; i++) parts.push(slab((i - 4) * 0.46, 5.75, 0.52, 0.24, 0.6, 0.08, 0xc79a58))
  for (const i of both)
    parts.push(
      slab(i * 5.2, 1.6, 0.41, 1.7, 2.6, 0.06, 0x34403f),
      slab(i * 5.2, 1.45, 0.5, 2.1, 0.14, 0.34, pale),
      slab(i * 5.2, 4.2, 0.48, 2.1, 0.16, 0.26, pale),
      slab(i * 5.2, 1.6, 0.46, 0.08, 2.6, 0.08, pale),
    )
  return fuse(...parts)
}
export function lateral(w: number, d: number) {
  const sx = w / 48.88,
    sz = d / 15.04
  box(0, 0, 0, w - 0.4, 6, 14.4 * sz, wall)
  for (const a of [0, 180])
    group(0, 0, 0, a, () => {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 6.11 * sx
        relief('lateral-bay', sideBay, x, 0, 0, sx, 1, sz, 0xffffff)
        relief('lateral-glass', sideGlass, x, 0, 0, sx, 1, sz, 0xffffff)
      }
    })
  for (const a of [90, 270])
    group(0, 0, 0, a, () => relief('lateral-end', sideEnd, 0, 0, w / 2 - 0.4, sz, 1, 1, 0xffffff))
}

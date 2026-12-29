// The wall of the walk round the Cour des Métiers below its cornice: carved piers with a
// niche, the ledge under the paintings and the rail before them. Measured in A46179S,
// A46172S and A47171, which agree on the height of the floor to 3 cm.
import * as T from 'three'
import { ExtrudeGeometry, Path, Shape } from 'three'
import { both } from '../../kit/kit.ts'
import { ease, fuse, hewn, painted, sheet, slab } from '../../kit/southKit.ts'
import lace from './courtLace.json' with { type: 'json' }
import { yard } from './courtSites.ts'

const stone = 0xfaf8f3,
  low = 0xece8e1,
  joint = 0xb5a78f,
  // Below the ledge the piers are of the same tan stone as the wall under the paintings (A46173S).
  tan = 0xcbc3b4
const { floor } = yard
// Half the width of a pier, and the heights of its base and of the slab on its head.
const side = 0.956,
  base = 1.32,
  head = 5.05,
  front = 0.36
// Niche and moulding from the axis outward: half width at the spring, its height, half
// width of the flat top and its height.
type Arch = readonly [number, number, number, number]
const opening: Arch = [0.3, 4.12, 0.137, 4.43],
  inner: Arch = [0.43, 4.17, 0.205, 4.51],
  outer: Arch = [0.475, 4.185, 0.228, 4.54]
const trace = <S extends Path>(p: S, [w, y, t, top]: Arch, foot = base) => {
  p.moveTo(-w, foot)
    .lineTo(w, foot)
    .lineTo(w, y)
    .lineTo(t, top)
    .lineTo(-t, top)
    .lineTo(-w, y)
    .closePath()
  return p
}
const band = (from: Arch, to: Arch, back: number, z: number, tone: number) => {
  const s = trace(new Shape(), to)
  s.holes.push(trace(new Path(), from, base + 0.001))
  return painted(hewn(s, z - back, Math.min(0.006, (z - back) / 5)).translate(0, 0, back), tone)
}
// How far a point lies outside an arch, below nought inside it.
const beyond = (x: number, y: number, [w, spring, t, top]: Arch) => {
  const u = Math.abs(x),
    dx = w - t,
    dy = top - spring
  return Math.max(u - w, y - top, ((u - w) * dy + (y - spring) * dx) / Math.hypot(dx, dy))
}
// The carved ground, a repeat of 27 by 44 cm read out of three plates by
// tools/sculpture/court_lace.py. Rows run down the wall.
const { cell, rows } = lace
const carved = (x: number, y: number) => {
  const n = rows[0].length,
    m = rows.length,
    u = (((x / cell[0]) % 1) + 1) % 1,
    v = (((-y / cell[1]) % 1) + 1) % 1,
    i = Math.floor(u * n),
    j = Math.floor(v * m),
    a = u * n - i,
    b = v * m - j,
    at = (p: number, q: number) => rows[q % m][p % n]
  return (
    ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b) /
    99
  )
}
const lit = new T.Color(0xdcd6cb),
  deep = new T.Color(0xa99e8d),
  shade = new T.Color()
function lining() {
  const [w, y, t, topped] = opening
  const line: [number, number][] = [
    [w, base],
    [w, y],
    [t, topped],
    [-t, topped],
    [-w, y],
    [-w, base],
  ]
  return line.slice(1).map((b, i) => {
    const a = line[i]
    return sheet(
      1,
      1,
      (u, v) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, u ? 0.01 : front],
      (_, __, z) => (z > 0.1 ? low : 0xbdb3a3),
    )
  })
}
export function pier() {
  // Plain border, two fine grooves, then the carving.
  const edge = (x: number, y: number) => Math.min(side - Math.abs(x), head - 0.1 - y)
  const depth = (x: number, y: number) => {
    const e = edge(x, y)
    if (e < 0.085) return front
    if (e < 0.105) return front - 0.014
    if (e < 0.135) return front - 0.002
    if (e < 0.155) return front - 0.018
    // Low, yet clear in the side light of A47170. Beside the moulding of the niche it runs out into a flat margin,
    // or the shadow of the moulding would be ragged.
    return (
      front - 0.018 + 0.016 * T.MathUtils.lerp(0.5, carved(x, y), ease(0.012, 0.04, beyond(x, y, outer)))
    )
  }
  const nx = 2 * Math.round((side / cell[0]) * 17),
    ny = Math.round(((head - base) / cell[1]) * 27)
  const face = sheet(
    nx,
    ny,
    (u, v) => {
      const x = (2 * u - 1) * side,
        y = base + v * (head - base)
      return [x, y, depth(x, y)]
    },
    (x, y) => {
      const e = edge(x, y)
      if (e < 0.155) return e > 0.085 && (e < 0.105 || e > 0.135) ? 0xdfd8ca : stone
      const k = carved(x, y)
      return k < 0.3 ? 0xe8e2d7 : k < 0.6 ? 0xf2ede5 : stone
    },
  )
  // Leave the niche open. The moulding covers the ragged edge of the cut.
  const p = face.attributes.position,
    old = face.index!,
    kept: number[] = []
  for (let i = 0; i < old.count; i += 3) {
    const t = [old.getX(i), old.getX(i + 1), old.getX(i + 2)],
      x = (p.getX(t[0]) + p.getX(t[1]) + p.getX(t[2])) / 3,
      y = (p.getY(t[0]) + p.getY(t[1]) + p.getY(t[2])) / 3
    if (beyond(x, y, inner) > -0.03) kept.push(...t)
  }
  face.setIndex(kept)
  return fuse(
    face,
    band(opening, inner, 0.02, front + 0.012, stone),
    band(inner, outer, front - 0.05, front + 0.002, low),
    // The back, in soft shade along the cheeks and under the head (A46173S).
    sheet(
      14,
      40,
      (u, v) => [(u - 0.5) * 0.7, base + 3.2 * v, 0.02],
      (x, y) => shade.lerpColors(lit, deep, ease(-0.17, 0.01, beyond(x, y, opening))).getHex(),
    ),
    slab(0, floor, front / 2, 2 * side + 0.02, base - floor, front + 0.02, tan),
    slab(0, head, front / 2, 2 * side + 0.06, 0.13, front + 0.08, stone),
    slab(0, head + 0.13, 0.14, 2 * side, 0.8, 0.28, stone),
    // The body behind the carving, and a fillet up either side of the pier.
    ...both.flatMap((s) => [
      slab(s * 0.63, base, 0.16, 0.65, head - base, 0.31, low),
      slab(s * 1.005, floor, 0.115, 0.11, 4.95, 0.23, 0xe9e2d6),
      slab(s * 1.02, base, 0.13, 0.055, 4.4, 0.3, stone),
      slab(s * 1.02, floor, 0.13, 0.04, base - floor, 0.28, tan),
    ]),
    // Cheeks and head of the niche, 36 cm deep. A47125S shows its left side and its head in
    // shade and the back in light.
    ...lining(),
    // The pillar of the bronze on a low step with cut corners.
    slab(0, floor + 0.1, 0.35, 0.5, 2.69 - floor - 0.1, 0.44, stone),
    (() => {
      const s = new Shape()
      s.moveTo(-0.62, 0.3)
        .lineTo(0.62, 0.3)
        .lineTo(0.62, 0.6)
        .lineTo(0.44, 0.76)
        .lineTo(-0.44, 0.76)
        .lineTo(-0.62, 0.6)
      s.closePath()
      const g = hewn(s, 0.1)
      return painted(g.rotateX(Math.PI / 2).translate(0, floor + 0.1, 0), low)
    })(),
  )
}
// Below the painting: a thin sill, a deep hollow moulding and two courses of plain stone.
// The end of it shows its section against the pier in A46179S.
export function dado(w: number) {
  const section: [number, number, number][] = [
    [0.03, 1.968, stone],
    [0.078, 1.966, stone],
    [0.078, 1.926, stone],
    [0.083, 1.918, joint],
  ]
  for (let i = 1; i <= 9; i++) {
    const t = (i / 9) * (Math.PI / 2)
    section.push([0.083 + 0.165 * (1 - Math.cos(t)), 1.918 - 0.318 * Math.sin(t), low])
  }
  section.push(
    [0.27, 1.6, stone],
    [0.27, 1.326, low],
    [0.264, 1.32, joint],
    [0.276, 1.314, low],
    [0.276, floor, low],
  )
  // The stone is tan beside the plaster, with brown clouds that grow toward the foot, runs of rust
  // under the arms of the rail and fine upright joints (A46179S), all of it faint in A47171. The place of each
  // cloud is ours.
  const arms = [-1.083, 1.083, 0.11 - w / 2, w / 2 - 0.11]
  const wave = (x: number, y: number) =>
    Math.sin(x * 2.3 + 1.6 * Math.sin(y * 3.1)) * Math.sin(y * 4.7 + 1.3 * Math.sin(x * 1.7)) +
    0.6 * Math.sin(x * 6.1 + 2 * Math.sin(y * 5.3)) * Math.sin(y * 9.7 - x * 2.9) +
    0.45 * Math.sin(x * 13.7 + 2.3 * Math.sin(y * 11)) * Math.sin(y * 19 + x * 4.1)
  const soiled = (tone: number, x: number, y: number, z: number) => {
    const depth = ease(1.9, floor, y),
      cloud = ease(-0.9, 1.3, wave(x, y)) * (0.35 + 0.65 * depth)
    let rust = 0
    for (const arm of arms) {
      const off = Math.abs(x - arm - 0.02 * Math.sin(y * 21)),
        fall = 1.6 - y
      if (fall > -0.03) rust = Math.max(rust, ease(0.09 + 0.1 * fall, 0, off) * ease(0.75, 0, fall))
    }
    const foot = ease(floor + 0.12, floor, y),
      dark = 1 - (z < 0.09 ? 0 : 0.36 + 0.1 * cloud + 0.13 * rust + 0.1 * foot),
      warm = 1 - (z < 0.09 ? 0 : 0.08 + 0.05 * cloud + 0.11 * rust + 0.03 * foot)
    const c = new T.Color(tone)
    return c.setRGB(c.r * dark, c.g * dark * (0.4 + 0.6 * warm), c.b * dark * warm * warm).getHex()
  }
  // Joints of the long slabs, a hair wide.
  const slabs = Math.max(1, Math.round(w / 1.7))
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i + 1 < section.length; i++) {
    const [z0, y0, tone] = section[i + 1],
      [z1, y1] = section[i],
      tall = y1 - y0
    parts.push(
      sheet(
        z0 < 0.08 ? 6 : Math.round(w / 0.075),
        Math.max(1, Math.round(tall / 0.075)),
        (u, v) => [(u - 0.5) * w, y0 + v * tall, z0 + v * (z1 - z0)],
        (x, y, z) => soiled(tone, x, y, z),
      ),
    )
    if (z0 === z1 && tall > 0.1)
      for (let k = 1; k < slabs; k++)
        parts.push(
          slab((k / slabs - 0.5) * w + (i % 2 ? 0.4 : 0), y0, z0 - 0.004, 0.004, tall, 0.0092, 0xb09f86),
        )
  }
  return fuse(...parts)
}
// One rail of iron tube before a painting. It turns back to the piers at both ends, and
// its posts bend over into it, all toward the same side.
export function rail(w: number, bend: number) {
  const out = 0.78,
    top = 1.965,
    mid = 1.58,
    reach = w / 2 + 0.115,
    parts: T.BufferGeometry[] = []
  const tube = (points: [number, number, number][], r: number, bends = 0.07) => {
    const p = points.map((q) => new T.Vector3(...q)),
      add = (curve: T.Curve<T.Vector3>, n: number) =>
        parts.push(painted(new T.TubeGeometry(curve, n, r, 8), 0xffffff))
    let from = p[0]
    for (let i = 1; i < p.length; i++) {
      if (i === p.length - 1) {
        add(new T.LineCurve3(from, p[i]), 1)
        break
      }
      const a = p[i].clone().lerp(p[i - 1], bends / p[i].distanceTo(p[i - 1])),
        b = p[i].clone().lerp(p[i + 1], bends / p[i].distanceTo(p[i + 1]))
      add(new T.LineCurve3(from, a), 1)
      add(new T.QuadraticBezierCurve3(a, p[i], b), 5)
      from = b
    }
  }
  const disc = (x: number, y: number, z: number, r: number, h: number, axis: 'x' | 'y' | 'z') => {
    const g = new T.CylinderGeometry(r, r * 1.15, h, 14)
    if (axis === 'z') g.rotateX(Math.PI / 2)
    if (axis === 'x') g.rotateZ(Math.PI / 2)
    parts.push(painted(g.translate(x, y, z), 0xffffff))
  }
  tube(
    [
      [-reach, top, 0.36],
      [-reach, top, out],
      [reach, top, out],
      [reach, top, 0.36],
    ],
    0.029,
    0.05,
  )
  tube(
    [
      [-reach + 0.24, mid, 0.27],
      [-reach + 0.24, mid, out],
      [reach - 0.24, mid, out],
      [reach - 0.24, mid, 0.27],
    ],
    0.021,
    0.04,
  )
  for (const s of both) {
    disc(s * reach, top, 0.385, 0.052, 0.03, 'z')
    disc(s * (reach - 0.24), mid, 0.285, 0.042, 0.03, 'z')
  }
  for (const x of [-3.25, -1.083, 1.083, 3.25]) {
    tube(
      [
        [x, floor, out],
        [x, top - 0.01, out],
        [x + bend * 0.26, top - 0.01, out],
      ],
      0.023,
      0.13,
    )
    disc(x, floor + 0.012, out, 0.075, 0.024, 'y')
    disc(x, mid, out, 0.036, 0.075, 'y')
    disc(x + bend * 0.27, top, out, 0.038, 0.07, 'x')
    if (Math.abs(x) < 2) {
      tube(
        [
          [x, mid, out],
          [x, mid, 0.27],
        ],
        0.021,
      )
      disc(x, mid, 0.285, 0.042, 0.03, 'z')
    }
  }
  return fuse(...parts)
}

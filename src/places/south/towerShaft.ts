// The corner shaft of a Plumet tower: an eight-sided pier, a strip of pierced
// panels on its outer chamfer, a scaled neck and a lamplit rim. A45489 gives
// the shape and the heights, A45415 the panels.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { clamp, fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { lamps, shade } from './plumet.ts'

const wall = 0xf3efea,
  pale = 0xf7f5f0
// Centre of a shaft, half its flat sides, and its reach.
export const s = 6.383,
  e = 1.142,
  r = 2.169
// Openings of the strip, foot and head.
export const slots: [number, number][] = [
  [22.84, 25.56],
  [19.37, 22.52],
  [16.65, 19.05],
  [13.77, 16.34],
  [11.15, 13.35],
  [8.5, 10.75],
]
const middle = (e + r) / 2,
  chamfer = (r - e) * Math.SQRT2,
  opening = 0.66,
  top = 26.47

// Corners of the shaft pushed out by o, anticlockwise from the front left.
// The chamfers are shorter than the flats and stay so in the rim.
function ring(o: number): [number, number][] {
  const R = r + o,
    k = e + o * (Math.SQRT2 - 1)
  return [
    [-k, R],
    [k, R],
    [R, k],
    [R, -k],
    [k, -R],
    [-k, -R],
    [-R, -k],
    [-R, k],
  ]
}

export function shaft() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // A band between two outlines, `rows` of relief deep.
  const band = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number,
    relief?: (x: number, v: number) => number,
    rows = 1,
  ) => {
    const a = ring(o),
      b = ring(O)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const l = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1])
      const nx = -(a[j][1] - a[i][1]) / l,
        nz = (a[j][0] - a[i][0]) / l
      add(
        sheet(
          relief ? Math.round(l / 0.045) : 1,
          rows,
          (u, v): V3 => {
            const at = (k: 0 | 1) =>
              (a[i][k] * (1 - u) + a[j][k] * u) * (1 - v) + (b[i][k] * (1 - u) + b[j][k] * u) * v
            const bump = relief && u > 0 && u < 1 ? relief(u * l + i * 0.37, v) : 0
            return [at(0) + nx * bump, y + (Y - y) * v, at(1) + nz * bump]
          },
          paint,
        ),
      )
    }
  }
  const o = ring(0)
  for (let a = 0; a < 8; a++) {
    if (a === 1) continue
    const [x, z] = o[a],
      [X, Z] = o[(a + 1) % 8]
    add(sheet(1, 1, (u, v): V3 => [x + (X - x) * u, top * v, z + (Z - z) * u], wall))
  }
  // The outer chamfer is built square to itself, then turned.
  const strip: T.BufferGeometry[] = []
  const w = chamfer / 2,
    h = opening / 2
  const flat = (x: number, X: number, y: number, Y: number, z = 0, paint = wall) =>
    strip.push(sheet(1, 1, (u, v): V3 => [x + (X - x) * u, y + (Y - y) * v, z], paint))
  const cheek = (x: number, y: number, Y: number, depth: number, side: number, paint = wall) =>
    strip.push(
      sheet(1, 1, (u, v): V3 => [x, y + (Y - y) * v, side < 0 ? -depth * u : -depth * (1 - u)], paint),
    )
  const g0 = 0.075,
    g1 = 0.175,
    foot = 8.25,
    head = 25.98
  flat(-w, w, 0, foot)
  flat(-w, w, head, top)
  for (const i of both) {
    // A narrow sunk margin frames the strip.
    const a = i * (w - g0),
      b = i * (w - g1)
    flat(Math.min(i * w, a), Math.max(i * w, a), foot, head)
    flat(Math.min(a, b), Math.max(a, b), foot, head, -0.1)
    cheek(a, foot, head, 0.1, i > 0 ? 1 : -1)
    cheek(b, foot, head - 0.1, 0.1, i > 0 ? -1 : 1)
    flat(Math.min(b, i * h), Math.max(b, i * h), foot, head - 0.1)
  }
  flat(-w + g1, w - g1, head - 0.1, head, -0.1)
  strip.push(sheet(1, 1, (u, v): V3 => [(u - 0.5) * 2 * (w - g0), head, -0.1 * (1 - v)], wall))
  strip.push(sheet(1, 1, (u, v): V3 => [(u - 0.5) * 2 * (w - g0), foot, -0.1 * v], wall))
  flat(-h, h, foot, slots[5][0])
  for (const [k, [y, Y]] of slots.entries()) {
    flat(-h, h, Y, k ? slots[k - 1][0] : head - 0.1)
    for (const i of both) cheek(i * h, y, Y, 0.34, i > 0 ? 1 : -1)
    // Sill, then the soffit of the head.
    strip.push(
      sheet(1, 1, (u, v): V3 => [(u - 0.5) * opening, y, -0.34 * v], wall),
      sheet(1, 1, (u, v): V3 => [(u - 0.5) * opening, Y, -0.34 * (1 - v)], wall),
    )
    flat(-h, h, y, Y, -0.34, 0x34342f)
  }
  for (const q of strip) add(q.rotateY(Math.PI / 4).translate(middle, 0, middle))

  // The neck is cast in small overlapping scales, seven courses of them.
  const courses = 7
  const scales = (x: number, v: number) => {
    const row = Math.min(courses - 1, Math.floor(v * courses + 1e-6)),
      f = v * courses - row
    const c = ((((x / 0.27 + 0.5 * (row % 2)) % 1) + 1) % 1) * 2 - 1
    return 0.045 * clamp(1.05 * f + 0.25 - 0.75 * c * c, 0, 1) * (0.8 + 0.2 * Math.sin(x * 9 + row * 5))
  }
  band(0, top, 0.03, 27.2, shade(wall, 0.97), scales, courses * 4)
  // A hollow in five fine steps carries the lip.
  const steps: [number, number][] = [
    [0.05, 27.2],
    [0.12, 27.25],
    [0.21, 27.31],
    [0.31, 27.37],
    [0.42, 27.43],
    [0.53, 27.48],
  ]
  for (let i = 1; i < steps.length; i++) {
    const [q, y] = steps[i - 1],
      [Q, Y] = steps[i]
    band(q, y, q + 0.012, y + 0.035, pale)
    band(q + 0.012, y + 0.035, Q, Y, shade(wall, 0.93))
  }
  band(0.53, 27.48, 0.66, 27.54, shade(wall, 0.93))
  band(0.66, 27.54, 0.67, 27.6, pale)
  band(0.67, 27.6, 0.63, 27.61, 0x6f6a60)
  band(0.63, 27.61, 0.64, 27.68, pale)
  band(0.64, 27.68, 0.4, 27.76, pale)
  // Eight upright sides, flush with the shaft, and a dome that starts a hand
  // inside them. pc-esplanade-night shows it at eye level, A46215S and A45582
  // from the ground.
  band(0.4, 27.76, 0.03, 27.8, shade(wall, 0.95))
  band(0.03, 27.8, 0.02, 28.74, wall)
  band(0.02, 28.74, -0.02, 28.78, pale)
  band(-0.02, 28.78, -0.16, 28.8, pale)
  const dome = 11,
    spring = 28.8,
    rise = 0.92
  const over = (k: number) => {
    const a = (k / dome) * (Math.PI / 2)
    // Fuller than a quarter circle at the shoulder.
    return [-0.16 - 1.44 * (1 - Math.cos(a) ** 0.94), spring + rise * Math.sin(a) ** 0.92]
  }
  for (let k = 0; k < dome; k++) {
    const [q, y] = over(k),
      [Q, Y] = over(k + 1)
    band(q, y, Q, Y, pale)
  }
  const crown = new T.ShapeGeometry(new T.Shape(ring(-1.6).map(([x, z]) => new T.Vector2(x, -z))))
  add(painted(crown.rotateX(-Math.PI / 2).translate(0, spring + rise, 0), pale))
  // Lamps hang below the lip. A row of small knobs stands on it.
  const edge = (o: number, y: number, step: number) => {
    const at = ring(o),
      points: V3[] = []
    for (let i = 0; i < 8; i++) {
      const [x, z] = at[i],
        [X, Z] = at[(i + 1) % 8]
      const n = Math.round(Math.hypot(X - x, Z - z) / step)
      for (let k = 0; k < n; k++) points.push([x + ((X - x) * k) / n, y, z + ((Z - z) * k) / n])
    }
    return points
  }
  add(lamps(edge(0.6, 27.5, 0.17), 0.036), lamps(edge(0.62, 27.71, 0.17), 0.028, 0xe5e2db))
  return fuse(...parts)
}

// One pierced panel. The pattern was averaged over the seven repeats of each
// tall panel in A45489 and A45415: a pointed arch split by a stem, then two
// curved triangles pointing inward, every 0.46 m.
export const repeats = (h: number) => Math.round((h - 0.08) / 0.46)
export function screen(n: number) {
  const h = n * 0.46 + 0.08
  const q = new T.Shape()
  q.moveTo(-opening / 2, 0)
  q.lineTo(opening / 2, 0)
  q.lineTo(opening / 2, h)
  q.lineTo(-opening / 2, h)
  q.closePath()
  for (let k = 0; k < n; k++)
    for (const i of both) {
      const y = 0.04 + k * 0.46
      const arch = new T.Path()
      arch.moveTo(i * 0.034, y + 0.262)
      arch.lineTo(i * 0.176, y + 0.245)
      arch.quadraticCurveTo(i * 0.165, y + 0.375, i * 0.034, y + 0.425)
      arch.closePath()
      const wing = new T.Path()
      wing.moveTo(i * 0.186, y + 0.035)
      wing.lineTo(i * 0.186, y + 0.2)
      wing.quadraticCurveTo(i * 0.13, y + 0.155, i * 0.058, y + 0.125)
      wing.quadraticCurveTo(i * 0.13, y + 0.095, i * 0.186, y + 0.035)
      q.holes.push(arch, wing)
    }
  return painted(new T.ExtrudeGeometry(q, { depth: 0.08, curveSegments: 5, bevelEnabled: false }), pale)
}
// Where the panels stand, from the shaft's centre.
export const strip = middle

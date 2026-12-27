import { setSmoothNormals } from '../../geometry/mold.ts'
import { transom } from './pomoneLights.ts'
import { block } from '../../kit/signs/block.ts'
import type { Form } from '../../kit/signs/pen.ts'
import * as T from 'three'

// Letters of A47152S between their own edges, in centimetres from the
// middle of the line.
const measured = (letters: [string, number, number][], h: number, s: number): Form[] =>
  letters.flatMap(([c, l, r]) => block(c, l / 100, r / 100, 0, h, { s }))
export const atelier = () =>
  measured(
    [
      ['A', -96, -79],
      ['T', -76, -65],
      ['E', -61, -51],
      ['L', -47, -38],
      ['I', -35, -33],
      ['E', -23, -13],
      ['R', -3, 9],
      ['D', 24, 38],
      ["'", 40.5, 42.5],
      ['A', 45, 61],
      ['R', 68, 80],
      ['T', 82, 93],
    ],
    0.132,
    0.0195,
  )
export const doorName = (exit: boolean) =>
  measured(
    exit
      ? [
          ['S', -24.5, -17],
          ['O', -14.6, -7],
          ['R', -3.6, 3.4],
          ['T', 5, 11.8],
          ['I', 14, 16],
          ['E', 19, 24.4],
        ]
      : [
          ['E', -27, -21.4],
          ['N', -17.7, -9.4],
          ['T', -7, -0.4],
          ['R', 1.6, 8],
          ['E', 10.6, 16],
          ['E', 19.4, 25],
        ],
    0.133,
    0.02,
  )

// Transom chart of A47152S, centimetres from the upper left. AU BON
// MARCHE and POMONE are open channels with a row of small round lamps
// 3 cm apart in every stroke. The depth of the channel is an estimate.
export function pomoneNames(beam: Parameters<typeof transom>[0]) {
  const position: number[] = [],
    color: number[] = [],
    index: number[] = []
  // One lamp: a low dome of glass that stands in the channel.
  function lamp(x: number, y: number, r: number) {
    const k = position.length / 3
    const tone = [250, 236, 205]
    position.push(x * 0.01 - 2.67, 8.55 - y * 0.01, 7.109 + 0.007 + r * 0.01)
    color.push(...tone)
    for (const [t, z] of [
      [0.72, 0.68],
      [1, -0.1],
    ])
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        position.push(
          (x + r * t * Math.cos(a)) * 0.01 - 2.67,
          8.55 - (y + r * t * Math.sin(a)) * 0.01,
          7.109 + 0.007 + r * z * 0.01,
        )
        color.push(...tone.map((c) => Math.round(c * (z > 0 ? 0.94 : 0.5))))
      }
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      index.push(
        k,
        k + 1 + j,
        k + 1 + i,
        k + 1 + i,
        k + 1 + j,
        k + 7 + i,
        k + 1 + j,
        k + 7 + j,
        k + 7 + i,
      )
    }
    // Close it underneath.
    for (let i = 1; i < 5; i++) index.push(k + 7, k + 7 + i, k + 8 + i)
  }
  // Evenly along the stroke. Where two strokes meet, one lamp serves both.
  const lit: number[][] = []
  function lamps(pts: number[], r: number, loop: boolean) {
    const run = loop ? [...pts, pts[0], pts[1]] : pts
    const lengths = [0]
    for (let i = 2; i < run.length; i += 2)
      lengths.push(lengths.at(-1)! + Math.hypot(run[i] - run[i - 2], run[i + 1] - run[i - 1]))
    const total = lengths.at(-1)!,
      inset = loop ? 0 : r * 1.35
    const n = Math.max(1, Math.round((total - 2 * inset) / 3))
    for (let j = 0; j < (loop ? n : n + 1); j++) {
      const at = inset + ((total - 2 * inset) * j) / n
      let i = 1
      while (i < lengths.length - 1 && lengths[i] < at) i++
      const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
      const x = run[i * 2 - 2] + (run[i * 2] - run[i * 2 - 2]) * t,
        y = run[i * 2 - 1] + (run[i * 2 + 1] - run[i * 2 - 1]) * t
      if (lit.some(([u, v]) => Math.hypot(u - x, v - y) < r * 1.9)) continue
      lit.push([x, y])
      lamp(x, y, r)
    }
  }
  function stroke(w: number, pts: number[], upper = false, loop = false) {
    lamps(pts, upper ? 0.75 : 1.28, loop)
    const n = pts.length / 2
    const first = position.length / 3
    function perp(i: number, j: number) {
      const x = pts[j * 2] - pts[i * 2],
        y = pts[j * 2 + 1] - pts[i * 2 + 1]
      return new T.Vector2(-y, x).normalize()
    }
    for (let i = 0; i < n; i++) {
      const a = i === 0 && !loop ? perp(0, 1) : perp((i + n - 1) % n, i)
      const b = i === n - 1 && !loop ? a : perp(i, (i + 1) % n)
      const off = a
        .clone()
        .add(b)
        .multiplyScalar((w * 0.5) / (1 + a.dot(b)))
      const lip = upper ? 0.55 : 0.83
      function point(t: number, z: number, l: number) {
        position.push(
          (pts[i * 2] + off.x * t) * 0.01 - 2.67,
          8.55 - (pts[i * 2 + 1] + off.y * t) * 0.01,
          7.109 + z * 0.001,
        )
        color.push(Math.round(255 * l), Math.round(233 * l), Math.round(201 * l))
      }
      point(-1, 0, 0.17)
      point(-1, 16, lip)
      point(-0.8, 19, lip)
      point(0, 6, 0.055)
      point(0.8, 19, lip)
      point(1, 16, lip)
      point(1, 0, 0.17)
      if (loop || i + 1 < n) {
        const j = first + i * 7,
          k = first + ((i + 1) % n) * 7
        for (let t = 0; t < 7; t++) {
          const u = (t + 1) % 7
          index.push(j + t, j + u, k + t, k + t, j + u, k + u)
        }
      }
    }
    if (!loop) {
      const last = first + (n - 1) * 7
      for (const [p, q, r] of [
        [0, 1, 2],
        [0, 2, 3],
        [0, 3, 6],
        [6, 3, 4],
        [6, 4, 5],
      ])
        index.push(first + p, first + r, first + q, last + p, last + q, last + r)
    }
  }
  function oval(cx: number, cy: number, rx: number, ry: number, upper = false) {
    const p = []
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12
      p.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a))
    }
    stroke(upper ? 3.45 : 6.6, p, upper, true)
  }
  function name(...points: number[]) {
    stroke(3.5, points, true)
  }
  name(
    171,
    366,
    171,
    327,
    178,
    327,
    182,
    327.6,
    185.8,
    329.5,
    188.6,
    332.6,
    190.4,
    336.7,
    191,
    342,
    190.6,
    346.5,
    188.9,
    351.7,
    186,
    355,
    182.5,
    357,
    179,
    357.8,
    171,
    358,
  )
  oval(213, 346, 15.7, 19.3, true)
  name(234, 366, 234, 329, 248, 342, 262, 329, 262, 366)
  oval(282.5, 346, 15.4, 19.3, true)
  name(304, 366, 304, 329.5, 331, 361.5, 331, 325)
  name(364, 327, 338, 327, 338, 364, 365, 364)
  name(338, 344, 358, 344)

  function base(...points: number[]) {
    stroke(6.6, points)
  }
  function A(x: number) {
    base(x - 17, 424, x, 397, x + 17, 424)
    base(x - 11, 413, x + 11, 413)
  }
  A(41)
  base(71, 392, 71, 411, 73, 417, 78, 421, 88, 422, 96, 420, 101, 415, 102, 410, 102, 392)
  base(135, 424, 135, 395, 151, 395, 156, 398, 156, 401, 151, 404, 135, 404)
  base(151, 404, 157, 405, 161, 410, 160, 416, 155, 420, 149, 421, 135, 421)
  oval(189, 408.5, 15.8, 13.5)
  base(216, 424, 216, 392)
  base(216, 395, 244, 420)
  base(244, 392, 244, 424)
  base(285, 425, 285, 397, 301, 407, 316, 397, 316, 425)
  A(344)
  base(372, 425, 372, 395, 386, 395, 393, 398, 396, 404, 393, 410, 387, 413, 372, 413)
  base(386, 413, 397, 423)
  base(
    433,
    396,
    428,
    394,
    420,
    394,
    413,
    397,
    408,
    404,
    408,
    412,
    412,
    418,
    420,
    422,
    428,
    422,
    434,
    420,
  )
  base(445, 392, 445, 424)
  base(471, 392, 471, 424)
  base(445, 405, 471, 405)
  base(509, 395, 485, 395, 485, 422, 509, 422)
  base(485, 406, 502, 406)
  // Each came is a continuous channel pressed into the opaque backing.
  // Carry one pair of shoulders through each mitre, with a front and
  // two side faces. The final few millimetres are buried in the backing.
  const firstRail = position.length / 3
  const normals: number[] = []
  transom(beam, (points, width, z, depth, tint) => {
    const last = points.length - 2
    const loop = points[0] === points[last] && points[1] === points[last + 1]
    const ink = new T.Color(tint)
    const rgb = [ink.r, ink.g, ink.b].map((c) => Math.round(255 * c))
    const front = z + depth / 2,
      back = Math.min(z - depth / 2, 7.029)
    function perp(i: number) {
      return new T.Vector2(points[i + 1] - points[i + 3], points[i + 2] - points[i]).normalize()
    }
    let previous = 0
    for (let i = 0; i <= last; i += 2) {
      const left = perp(i ? i - 2 : loop ? last - 2 : 0)
      const right = perp(i < last ? i : loop ? 0 : last - 2)
      const offset = left
        .clone()
        .add(right)
        .multiplyScalar((width * 0.5) / (1 + left.dot(right)))
      const x = points[i] * 0.01 - 2.67,
        y = 8.55 - points[i + 1] * 0.01
      const axis = offset.clone().normalize()
      function vertex(sign: number, height: number, nx: number, ny: number, nz: number) {
        position.push(x + sign * offset.x, y - sign * offset.y, height)
        normals.push(nx, ny, nz)
        color.push(...rgb)
      }
      // A shallow rolled face across the exposed runs. Its inferred
      // transverse camber leaves the square arrises and mitres in place.
      const slope = loop ? 0 : width > 0.05 ? 0.24 : 0.15
      const forward = Math.sqrt(1 - slope * slope)
      const start = position.length / 3
      vertex(-1, back, -axis.x, axis.y, 0)
      vertex(-1, front, -axis.x, axis.y, 0)
      vertex(-1, front, -slope * axis.x, slope * axis.y, forward)
      vertex(1, front, slope * axis.x, -slope * axis.y, forward)
      vertex(1, front, axis.x, -axis.y, 0)
      vertex(1, back, axis.x, -axis.y, 0)
      if (loop) {
        vertex(1, back, 0, 0, -1)
        vertex(-1, back, 0, 0, -1)
      }
      if (i)
        for (let j = 0; j < (loop ? 8 : 6); j += 2)
          index.push(
            previous + j,
            previous + j + 1,
            start + j,
            start + j,
            previous + j + 1,
            start + j + 1,
          )
      previous = start
      if (!loop && (i === 0 || i === last)) {
        const end = i === 0 ? -1 : 1
        const k = position.length / 3
        for (const sign of [-1, 1]) {
          vertex(sign, back, end * axis.y, end * axis.x, 0)
          vertex(sign, front, end * axis.y, end * axis.x, 0)
        }
        if (i === 0) index.push(k, k + 3, k + 1, k, k + 2, k + 3)
        else index.push(k, k + 1, k + 3, k, k + 3, k + 2)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Uint8BufferAttribute(color, 3, true))
  g.setIndex(index)
  setSmoothNormals(g)
  g.attributes.normal.array.set(normals, firstRail * 3)
  g.name = 'Pomone transom lettering'
  return g
}

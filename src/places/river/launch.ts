import * as T from 'three'
import { beam, both, box, drum, finish, relief } from '../../kit/kit.ts'

// The white launch beside the bow of Poiret's blue barge, x1510–1595
// y1138–1188 of A73764X. The plate shows a broad pale stern about a metre clear
// of the water, a varnished rail and a short staff at the outer quarter. Its
// length and open well are inferred from motor launches of the time.
// In metres from the foot of the stern: x to the bow, y up from the water.
const long = 6.4,
  beamed = 1.12
const breadth = (t: number) =>
  beamed * (0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.25))) * (1 - t ** 3.4)
const sheer = (t: number) => 0.86 + 0.3 * t * t
const keel = -0.35

function strip(rows: number[][][], name: string) {
  const position: number[] = [],
    index: number[] = []
  const across = rows[0].length
  for (const row of rows) for (const p of row) position.push(...p)
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < across; j++) {
      const k = i * across + j
      index.push(k, k + across + 1, k + 1, k, k + across, k + across + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.name = name
  return g
}
// Round bilges amidships, a sharp stem, and a stern that leans back.
function shell() {
  const n = 28,
    m = 9
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return Array.from({ length: 2 * m + 1 }, (_, j) => {
      const s = j / m - 1,
        a = Math.abs(s)
      const y = keel + (sheer(t) - keel) * a ** 1.7
      const flare = (1 - (1 - a) ** 2.3) ** 0.62
      const rake = 0.34 * t ** 6 * a - 0.16 * (1 - t) ** 8 * a
      return [t * long + rake, y, Math.sign(s) * breadth(t) * flare]
    })
  })
  return strip(rows, 'Launch hull')
}
function stern() {
  const v: number[] = []
  const m = 9
  const edge = Array.from({ length: 2 * m + 1 }, (_, j) => {
    const s = j / m - 1,
      a = Math.abs(s)
    return [
      -0.16 * a,
      keel + (sheer(0) - keel) * a ** 1.7,
      Math.sign(s) * breadth(0) * (1 - (1 - a) ** 2.3) ** 0.62,
    ]
  })
  const top = [-0.16, sheer(0), 0]
  for (let j = 0; j < 2 * m; j++) v.push(...top, ...edge[j], ...edge[j + 1])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  g.name = 'Launch stern'
  return g
}
const from = 0.09,
  to = 0.6
// The deck leaves an open well from the stern bench to the middle.
function planks() {
  const n = 40
  const v: number[] = []
  const at = (t: number, s: number) => [
    t * long + 0.34 * t ** 6 - 0.16 * (1 - t) ** 8,
    sheer(t) - 0.03,
    s * breadth(t) * 0.99,
  ]
  for (let i = 0; i < n; i++) {
    const [t, u] = [i / n, (i + 1) / n]
    const open = t >= from && u <= to
    for (const [a, b] of open
      ? [
          [-1, -0.72],
          [0.72, 1],
        ]
      : [[-1, 1]]) {
      const quad = [at(t, a), at(t, b), at(u, b), at(u, a)]
      for (const k of [0, 1, 2, 0, 2, 3]) v.push(...quad[k])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  g.name = 'Launch deck'
  return g
}

export function launch() {
  const varnish = 0x8a5c36,
    white = 0xece8dc
  finish('paint', () => {
    relief('launch-hull', shell, 0, 0, 0, 1, 1, 1, white)
    relief('launch-stern', stern, 0, 0, 0, 1, 1, 1, white)
  })
  finish('timber', () => {
    relief('launch-deck', planks, 0, 0, 0, 1, 1, 1, 0xb08a5c)
    const n = 16
    for (const side of both)
      for (let i = 0; i < n; i++) {
        const at = (t: number) =>
          [t * long + 0.34 * t ** 6 - 0.16 * (1 - t) ** 8, sheer(t), side * breadth(t)] as const
        beam(...at(i / n), ...at((i + 1.04) / n), 0.05, 0.05, varnish)
      }
    beam(-0.16, sheer(0), -breadth(0), -0.16, sheer(0), breadth(0), 0.05, 0.05, varnish)
    // The well: raised rim, floor, benches and the box over the engine.
    const a = from * long,
      b = to * long,
      wide = 0.72 * beamed
    for (const side of both) {
      box((a + b) / 2, 0.42, side * wide, b - a, 0.58, 0.035, varnish)
      box((a + b) / 2, 0.52, side * (wide - 0.17), b - a - 0.7, 0.04, 0.34, 0x9b6f44)
    }
    for (const x of [a, b]) box(x, 0.42, 0, 0.035, 0.63, 2 * wide + 0.03, varnish)
    box((a + b) / 2, 0.2, 0, b - a, 0.02, 2 * wide - 0.24, 0x6b5a45)
    box(a + 0.2, 0.52, 0, 0.4, 0.04, 2 * wide, 0x9b6f44)
    box(b - 0.75, 0.22, 0, 1, 0.5, 0.62, varnish)
    drum(0.05, sheer(0) - 0.05, -breadth(0) * 0.8, 0.02, 1.35, varnish, 8)
  })
  finish('zinc', () => {
    for (const x of [0.22, long - 0.75]) box(x, sheer(x / long) - 0.03, 0, 0.26, 0.05, 0.05, 0x6f6f6b)
  })
}

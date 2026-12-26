import * as T from 'three'
import { paintedForm } from '../../kit/paintings.ts'

// Shapes that take their colour from one painted sheet, baked by
// tools/riverPaint.py. A whole restaurant front costs a single draw.
const size = 2048
const places = {
  front: [0, 0, 1984, 284],
  crown: [0, 292, 1480, 260],
  side: [0, 560, 1680, 284],
  valance: [0, 852, 2048, 116],
  vault: [0, 976, 2048, 256],
  awning: [0, 1240, 2048, 64],
  lattice: [0, 1312, 660, 280],
  name: [676, 1312, 560, 110],
  panel: [1250, 1312, 260, 490],
  emblem: [1524, 1312, 180, 470],
  plaque: [1718, 1312, 190, 230],
  arch: [676, 1436, 260, 340],
  shutter: [946, 1436, 120, 200],
} as const
const swatches = [
  ...['white', 'shade', 'line', 'grey', 'blue', 'ochre', 'yellow', 'red', 'hull', 'stripe'],
  ...['lead', 'rib', 'tar', 'coral', 'cerulean', 'edge', 'orange', 'aqua', 'rose', 'glass', 'seam'],
]
export type Point = [number, number, number]
type Look = keyof typeof places | (string & {})

export class Sheet {
  private position: number[] = []
  private uv: number[] = []
  // Place of a point on the sheet, with u to the right and v up, from 0 to 1.
  private spot(look: Look, u: number, v: number) {
    const place = places[look as keyof typeof places] as readonly number[] | undefined
    if (place) {
      const [x, y, w, h] = place
      this.uv.push((x + 0.5 + u * (w - 1)) / size, 1 - (y + 0.5 + (1 - v) * (h - 1)) / size)
      return
    }
    const i = swatches.indexOf(look)
    if (i < 0) throw Error('No colour ' + look)
    this.uv.push((i * 96 + 48) / size, 1 - 1952 / size)
  }
  // Corners run anticlockwise seen from the front, starting low on the left.
  // `part` is the area of the picture that they cover: u0, v0, u1, v1.
  quad(p: Point[], look: Look, part = [0, 0, 1, 1], back = false) {
    const [a, b, c, d] = part
    const at = [
      [a, b],
      [c, b],
      [c, d],
      [a, d],
    ]
    for (const i of back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      this.position.push(...p[i])
      this.spot(look, at[i][0], at[i][1])
    }
  }
  triangle(p: Point[], look: Look, at: number[][] = [[], [], []]) {
    p.forEach((q, i) => {
      this.position.push(...q)
      this.spot(look, at[i][0] ?? 0.5, at[i][1] ?? 0.5)
    })
  }
  // A curved face as rows of quads. `at` gives the point for u and v.
  field(
    at: (u: number, v: number) => Point,
    columns: number,
    rows: number,
    look: Look,
    { back = false, part = [0, 0, 1, 1], turn = false } = {},
  ) {
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < rows; j++) {
        const [u, U, v, V] = [i / columns, (i + 1) / columns, j / rows, (j + 1) / rows]
        if (turn) {
          // The picture runs along v.
          this.quad(
            [at(u, V), at(u, v), at(U, v), at(U, V)],
            look,
            [
              mix(part[0], part[2], V),
              mix(part[1], part[3], u),
              mix(part[0], part[2], v),
              mix(part[1], part[3], U),
            ],
            back,
          )
          continue
        }
        this.quad(
          [at(u, v), at(U, v), at(U, V), at(u, V)],
          look,
          [
            mix(part[0], part[2], u),
            mix(part[1], part[3], v),
            mix(part[0], part[2], U),
            mix(part[1], part[3], V),
          ],
          back,
        )
      }
  }
  // A flat painted line of the given width through points on an upright wall
  // that faces +z.
  line(points: Point[], width: number, look: Look) {
    const half = width / 2
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      const dx = b[0] - a[0],
        dy = b[1] - a[1]
      const l = Math.hypot(dx, dy) || 1
      const x = (-dy / l) * half,
        y = (dx / l) * half
      this.quad(
        [
          [a[0] - x, a[1] - y, a[2]],
          [b[0] - x, b[1] - y, b[2]],
          [b[0] + x, b[1] + y, b[2]],
          [a[0] + x, a[1] + y, a[2]],
        ],
        look,
      )
    }
  }
  // Place everything drawn so far in the current group. A rounded form takes
  // the mean normal of the faces that share a corner.
  hang(smooth = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.computeVertexNormals()
    if (smooth) {
      const p = g.attributes.position,
        n = g.attributes.normal
      const meet = new Map<string, number[]>()
      const key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 500)).join()
      for (let i = 0; i < p.count; i++) {
        const list = meet.get(key(i))
        if (list) list.push(i)
        else meet.set(key(i), [i])
      }
      const flat = (n.array as Float32Array).slice()
      const face = new T.Vector3(),
        other = new T.Vector3(),
        sum = new T.Vector3()
      for (const list of meet.values())
        for (const i of list) {
          face.fromArray(flat, i * 3)
          sum.set(0, 0, 0)
          // Creases and the two skins of a cloth stay apart.
          for (const j of list) if (other.fromArray(flat, j * 3).dot(face) > 0.8) sum.add(other)
          if (sum.lengthSq()) n.setXYZ(i, ...sum.normalize().toArray())
        }
    }
    this.position = []
    this.uv = []
    paintedForm('river', g, 0xe4dece)
  }
}

// A garden parasol with a pointed fringe, as under the arch in A45418.
export function parasol(s: Sheet, x: number, y: number, z: number, look: string, r = 1.15) {
  const n = 12
  const at = (i: number, q: number, h: number): Point => {
    const a = (i / n) * Math.PI * 2
    return [x + Math.sin(a) * q * r, y + h, z + Math.cos(a) * q * r]
  }
  for (let i = 0; i < n; i++) {
    const rim = [at(i, 1, 0), at(i + 1, 1, 0)],
      mid = [at(i, 0.55, 0.22), at(i + 1, 0.55, 0.22)]
    s.triangle([mid[0], mid[1], [x, y + 0.42, z]], look)
    s.quad([rim[0], rim[1], mid[1], mid[0]], look)
    s.quad([rim[0], rim[1], mid[1], mid[0]], 'shade', undefined, true)
    for (const half of [0, 0.5]) {
      const a = at(i + half, 1, 0),
        b = at(i + half + 0.5, 1, 0),
        c = at(i + half + 0.25, 1.005, -0.17)
      s.triangle([a, c, b], look)
      s.triangle([a, b, c], look)
    }
  }
}

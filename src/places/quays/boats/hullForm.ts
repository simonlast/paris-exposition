import * as T from 'three'
import { finish, relief } from '../../../kit/kit.ts'
import type { Finish } from '../../../kit/finishes.ts'

// A barge hull as strips that follow its outline. `u` runs from the stem back
// along the middle, in metres, and `y` up from the water.
export type Outline = { long: number; half: number; bow: number; stern: number; full: number }
export const breadth = ({ long, half, bow, stern, full }: Outline, u: number) => {
  const taper = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** full
  return half * taper(u / bow) * taper((long - u) / stern)
}
type Level = number | ((u: number) => number)
const read = (v: Level, u: number) => (typeof v === 'number' ? v : v(u))
type P = [number, number, number]

export class Strips {
  private faces = new Map<string, number[]>()
  private outline: Outline
  constructor(outline: Outline) {
    this.outline = outline
  }
  // Stations along the outline, close together where it turns.
  stations(from: number, to: number) {
    const { long, bow, stern } = this.outline
    const all: number[] = []
    for (let i = 0; i <= 18; i++) {
      all.push(bow * (i / 18) ** 2.2, long - stern * (i / 18) ** 2.2)
    }
    for (let u = bow + 1; u < long - stern; u += 2) all.push(u)
    const inside = all.filter((u) => u > from + 0.01 && u < to - 0.01)
    return [from, ...inside, to].sort((a, b) => a - b)
  }
  // Point on the side s (1 or -1), `out` metres proud of the outline.
  at(u: number, s: number, y: number, out = 0): P {
    const e = 0.02
    const a = Math.max(0, u - e),
      b = Math.min(this.outline.long, u + e)
    const slope = (breadth(this.outline, b) - breadth(this.outline, a)) / (b - a)
    // The outward normal of the outline on this side.
    const n = Math.hypot(slope, 1)
    return [-(u - (out * slope) / n), y, s * (breadth(this.outline, u) + out / n)]
  }
  add(paint: string, p: P[], back = false) {
    let list = this.faces.get(paint)
    if (!list) this.faces.set(paint, (list = []))
    for (const i of back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) list.push(...p[i])
  }
  // One course of the side between two levels.
  course(
    paint: string,
    s: number,
    from: number,
    to: number,
    low: Level,
    high: Level,
    out = 0,
    outHigh = out,
  ) {
    const u = this.stations(from, to)
    for (let i = 1; i < u.length; i++) {
      const [a, b] = [u[i - 1], u[i]]
      this.add(
        paint,
        [
          this.at(a, s, read(low, a), out),
          this.at(b, s, read(low, b), out),
          this.at(b, s, read(high, b), outHigh),
          this.at(a, s, read(high, a), outHigh),
        ],
        s > 0,
      )
    }
  }
  // A moulding with a face, a top and an underside.
  strake(
    paint: string,
    s: number,
    from: number,
    to: number,
    low: Level,
    high: number,
    out: number,
    back = 0,
  ) {
    const top = (u: number) => read(low, u) + high
    this.course(paint, s, from, to, low, top, out)
    this.course(paint, s, from, to, top, top, out, back)
    this.course(paint, s, from, to, low, low, back, out)
    for (const [u, turn] of [
      [from, s > 0],
      [to, s < 0],
    ] as const)
      this.add(
        paint,
        [
          this.at(u, s, read(low, u), back),
          this.at(u, s, read(low, u), out),
          this.at(u, s, top(u), out),
          this.at(u, s, top(u), back),
        ],
        !turn,
      )
  }
  // A level sheet from side to side.
  deck(paint: string, from: number, to: number, y: Level, inset = 0) {
    const u = this.stations(from, to)
    const edge = (v: number, s: number): P =>
      this.at(v, s, read(y, v), -Math.min(inset, breadth(this.outline, v)))
    for (let i = 1; i < u.length; i++)
      this.add(paint, [edge(u[i - 1], 1), edge(u[i - 1], -1), edge(u[i], -1), edge(u[i], 1)])
  }
  // Hang everything drawn so far, one shape for each paint.
  hang(name: string, paints: Record<string, [colour: number, kind: Finish]>) {
    for (const [paint, faces] of this.faces) {
      const [colour, kind] = paints[paint]
      const make = () => {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(faces, 3))
        g.computeVertexNormals()
        soften(g)
        g.name = name + ' ' + paint
        return g
      }
      finish(kind, () => relief(name + '-' + paint, make, 0, 0, 0, 1, 1, 1, colour))
    }
    this.faces.clear()
  }
}

// Faces that meet at a shallow angle share their normal, so that the round bow
// has no facets.
export function soften(g: T.BufferGeometry, limit = 0.86) {
  const p = g.attributes.position,
    n = g.attributes.normal
  const meet = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 500)).join()
    const list = meet.get(key)
    if (list) list.push(i)
    else meet.set(key, [i])
  }
  const flat = (n.array as Float32Array).slice()
  const face = new T.Vector3(),
    other = new T.Vector3(),
    sum = new T.Vector3()
  for (const list of meet.values())
    for (const i of list) {
      face.fromArray(flat, i * 3)
      sum.set(0, 0, 0)
      for (const j of list) if (other.fromArray(flat, j * 3).dot(face) > limit) sum.add(other)
      if (sum.lengthSq()) n.setXYZ(i, ...sum.normalize().toArray())
    }
}

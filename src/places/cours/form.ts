import * as T from 'three'
import { spread } from '../../kit/signs/block.ts'
import type { Form as Drawing } from '../../kit/signs/pen.ts'
import { solid } from '../../kit/signs/solid.ts'

// Merged geometry for one pavilion. Coordinates are metres in the frame set
// by `at`. Faces are flat unless a primitive asks for smooth normals. UVs are
// also in metres, so one scan keeps its scale over every size of part.
export type XYZ = readonly [number, number, number]
export type Finish =
  | 'plaster'
  | 'limewash'
  | 'gypsum'
  | 'roughcast'
  | 'tyrol'
  | 'clotted'
  | 'mud'
  | 'stucco'
  | 'spatter'
  | 'stone'
  | 'wood'
  | 'oak'
  | 'weave'
  | 'drugget'
  | 'tile'
  | 'glaze'
  | 'metal'
  | 'zinc'
  | 'glass'
  | 'lattice'
  // Milky or leaded glass in the wall or ceiling of a room, with the day behind it.
  | 'milk'
  | 'leaf'
  | 'pane'
  | 'cloth'
  | 'brick'
  | 'patchy'
  | 'cladding'
  // Brick with its level joints raked out.
  | 'raked'
type Part = {
  count: number
  room: number
  p: Float32Array
  n: Float32Array
  uv: Float32Array
  c: Float32Array
  // Place in the tree and wear, for solid timber only. See boards().
  g?: Float32Array
}
const store = (room: number, solid: boolean): Part => ({
  count: 0,
  room,
  p: new Float32Array(room * 3),
  n: new Float32Array(room * 3),
  uv: new Float32Array(room * 2),
  c: new Float32Array(room * 3),
  g: solid ? new Float32Array(room * 5) : undefined,
})
function grow(part: Part) {
  const next = store(part.room * 2, !!part.g)
  for (const k of ['p', 'n', 'uv', 'c'] as const) next[k].set(part[k])
  if (part.g) next.g!.set(part.g)
  Object.assign(part, next, { count: part.count })
}

export const uvSpan = 64
// Metres either side of the tree's middle that a board can reach.
export const treeSpan = 4
const common = (a: number, b: number): number => (b ? common(b, a % b) : a)

export class Form {
  parts = new Map<Finish, Part>()
  finish: Finish = 'plaster'
  private frame = new T.Matrix4()
  private turn = new T.Matrix3()
  private tint = new T.Color()
  private seed: number
  // Timber charts turn so that the grain follows an upright member.
  private upright = false
  constructor(seed = 1925) {
    this.seed = seed
  }
  // Private sequence. The district's shared generator must keep its order.
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  vary(amount: number) {
    return 1 + (this.random() - 0.5) * 2 * amount
  }
  use(finish: Finish, colour?: number, scale = 1) {
    this.finish = finish
    if (colour !== undefined) this.paint(colour, scale)
    return this
  }
  paint(colour: number, scale = 1) {
    this.tint.set(colour).multiplyScalar(scale)
    return this
  }
  // Bearing is clockwise from above, like the kit and the site plan.
  at(x: number, y: number, z: number, bearing: number, fn: () => void, tilt = 0, size = 1) {
    const previous = this.frame
    const next = new T.Matrix4()
      .makeRotationY((-bearing * Math.PI) / 180)
      .multiply(new T.Matrix4().makeRotationX(tilt))
      .scale(new T.Vector3(size, size, size))
      .setPosition(x, y, z)
    const turn = this.turn.clone()
    this.frame = previous.clone().multiply(next)
    // Turns normals, so without the size.
    this.turn.setFromMatrix4(this.frame).multiplyScalar(1 / this.frame.getMaxScaleOnAxis())
    fn()
    this.frame = previous
    this.turn.copy(turn)
  }
  private calm?: { way: T.Vector3; amount: number }
  // Turn every normal made by `fn` towards one direction, or straight away from
  // it on the far side. A bar thinner than a pixel then has one tone all round.
  // With a bright edge on it, that edge would break up into sparks at a distance.
  steady(way: XYZ, amount: number, fn: () => void) {
    this.calm = { way: new T.Vector3(...way).applyMatrix3(this.turn).normalize(), amount }
    fn()
    this.calm = undefined
  }
  private log = { along: new T.Vector3(1, 0, 0), up: new T.Vector3(0, 1, 0), at: new T.Vector3(), id: 0 }
  // From 0, dirt that hands never reach, through 0.5 to 1, polished by use.
  private touch = 0.5
  // Cut the parts made by `fn` from one board. Its grain runs along `way`, in
  // the axes of the frame that the parts are drawn in. Every face then shows
  // the same piece of tree, with end grain where the board was sawn across.
  board(way: XYZ, fn: () => void) {
    const before = this.log
    const along = new T.Vector3(...way).normalize()
    const up = new T.Vector3(0, 0, 1)
    if (Math.abs(along.z) > 0.7) up.set(0, 1, 0)
    up.addScaledVector(along, -up.dot(along)).normalize()
    // Boards come from beside the heart, never through it.
    const at = new T.Vector3(
      1.6 * (this.random() - 0.5),
      0.12 + 0.3 * this.random(),
      0.1 * this.random(),
    )
    this.log = { along, up, at, id: this.random() }
    fn()
    this.log = before
  }
  worn(touch: number, fn: () => void) {
    const before = this.touch
    this.touch = touch
    fn()
    this.touch = before
  }
  // Everything drawn so far grows about the origin, and its surface with it.
  enlarge(k: number) {
    for (const part of this.parts.values()) {
      for (let i = 0; i < part.count * 3; i++) part.p[i] *= k
      for (let i = 0; i < part.count * 2; i++) part.uv[i] *= k
    }
  }
  // Halve the faces of a finish until no side is longer, so that a stain can follow its corners.
  divide(finish: Finish, longest: number) {
    const part = this.parts.get(finish)
    if (!part) return
    for (let face = 0; face < part.count; face += 3) {
      for (;;) {
        const side = [0, 1, 2].map((k) => {
          const [a, b] = [3 * (face + k), 3 * (face + ((k + 1) % 3))]
          return Math.hypot(
            part.p[a] - part.p[b],
            part.p[a + 1] - part.p[b + 1],
            part.p[a + 2] - part.p[b + 2],
          )
        })
        const k = side.indexOf(Math.max(...side))
        if (side[k] <= longest) break
        if (part.count + 3 > part.room) grow(part)
        const [a, b, c] = [face + k, face + ((k + 1) % 3), face + ((k + 2) % 3)]
        const to = part.count
        for (const [name, size] of [
          ['p', 3],
          ['n', 3],
          ['uv', 2],
          ['c', 3],
          ['g', 5],
        ] as const) {
          const row = part[name]
          if (!row) continue
          for (let i = 0; i < size; i++) {
            // What stands for the whole timber, its number, is the same at both ends.
            const middle = (row[a * size + i] + row[b * size + i]) / 2
            row[to * size + i] = middle
            row[(to + 1) * size + i] = row[b * size + i]
            row[(to + 2) * size + i] = row[c * size + i]
            row[b * size + i] = middle
          }
        }
        part.count += 3
      }
    }
  }
  private vertex(part: Part, p: XYZ, n: T.Vector3, u: number, v: number) {
    const e = this.frame.elements,
      [x, y, z] = p
    if (part.count === part.room) grow(part)
    const i = part.count++ * 3,
      k = (i / 3) * 2
    part.p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]
    part.p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
    part.p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
    q.copy(n).applyMatrix3(this.turn)
    if (this.calm) {
      const { way, amount } = this.calm
      q.multiplyScalar(1 - amount).addScaledVector(
        way,
        q.dot(way) < -0.2 * (1 - amount) ? -amount : amount,
      )
      q.normalize()
    }
    part.n[i] = q.x
    part.n[i + 1] = q.y
    part.n[i + 2] = q.z
    part.uv[k] = u
    part.uv[k + 1] = v
    part.c[i] = this.tint.r
    part.c[i + 1] = this.tint.g
    part.c[i + 2] = this.tint.b
    if (part.g) {
      const { along, up, at, id } = this.log,
        g = (i / 3) * 5
      const [a, b] = [x * along.x + y * along.y + z * along.z, x * up.x + y * up.y + z * up.z]
      // The third axis is square to both.
      side.crossVectors(along, up)
      part.g[g] = a + at.x
      part.g[g + 1] = b + at.y
      part.g[g + 2] = x * side.x + y * side.y + z * side.z + at.z
      part.g[g + 3] = id
      part.g[g + 4] = this.touch
    }
  }
  private target() {
    let part = this.parts.get(this.finish)
    if (!part) this.parts.set(this.finish, (part = store(1024, this.finish === 'oak')))
    return part
  }
  // Project onto the dominant plane when no chart is supplied.
  tri(a: XYZ, b: XYZ, c: XYZ, normals?: T.Vector3[], uv?: number[], tints?: XYZ[], touch?: number[]) {
    const part = this.target()
    ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    ac.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    face.crossVectors(ab, ac)
    // A corner that is no number would hide the whole mesh, so such a face is left out too.
    if (!(face.lengthSq() >= 1e-14)) return
    face.normalize()
    const ax = Math.abs(face.x),
      ay = Math.abs(face.y),
      az = Math.abs(face.z)
    const chart = (p: XYZ) => {
      // Timber finds its place in the tree, so only parquet passes a chart.
      if (this.finish === 'oak') return [0, 0]
      const [u, v] = ay > ax && ay > az ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]]
      return this.upright ? [v, u] : [u, v]
    }
    const list = [a, b, c]
    for (let i = 0; i < 3; i++) {
      const [u, v] = uv ? [uv[2 * i], uv[2 * i + 1]] : chart(list[i])
      if (tints) this.tint.setRGB(...tints[i])
      if (touch) this.touch = touch[i]
      this.vertex(part, list[i], normals?.[i] ?? face, u, v)
    }
    if (touch) this.touch = 0.5
  }
  // Counter-clockwise seen from the front.
  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, uv?: number[]) {
    this.tri(a, b, c, undefined, uv && uv.slice(0, 6))
    this.tri(a, c, d, undefined, uv && [uv[0], uv[1], uv[4], uv[5], uv[6], uv[7]])
  }
  // y is the base, x and z the centre. A small arris catches the light.
  box(x: number, y: number, z: number, w: number, h: number, d: number, arris = 0) {
    const before = this.upright
    this.upright = this.finish === 'wood' && h > Math.max(w, d)
    this.block(x, y, z, w, h, d, arris)
    this.upright = before
  }
  // Boards that stand on end, drawn by any primitive that has no chart.
  standing(fn: () => void) {
    this.upright = true
    fn()
    this.upright = false
  }
  private block(x: number, y: number, z: number, w: number, h: number, d: number, arris: number) {
    const X = w / 2,
      Z = d / 2
    if (!arris) {
      const [l, r, b, t, n, f] = [x - X, x + X, y, y + h, z + Z, z - Z]
      this.quad([l, b, n], [r, b, n], [r, t, n], [l, t, n])
      this.quad([r, b, f], [l, b, f], [l, t, f], [r, t, f])
      this.quad([r, b, n], [r, b, f], [r, t, f], [r, t, n])
      this.quad([l, b, f], [l, b, n], [l, t, n], [l, t, f])
      this.quad([l, t, n], [r, t, n], [r, t, f], [l, t, f])
      this.quad([l, b, f], [r, b, f], [r, b, n], [l, b, n])
      return
    }
    const a = Math.min(arris, w / 3, h / 3, d / 3)
    // Six faces, twelve edges and eight corners share one signed grid.
    const at = (i: number, j: number, k: number, axis: number): XYZ => [
      x + i * (axis === 0 ? X : X - a),
      y + h / 2 + j * (axis === 1 ? h / 2 : h / 2 - a),
      z + k * (axis === 2 ? Z : Z - a),
    ]
    // Across an arris the normal turns from one face to the next, which rounds it
    // and lets the shader find the edge (wornEdge in renderer/scans.ts).
    const square = (axis: number, sign: number) => {
      const n = new T.Vector3()
      return n.setComponent(axis, sign)
    }
    const emit = (points: XYZ[], out: XYZ, normals?: T.Vector3[]) => {
      ab.set(points[1][0] - points[0][0], points[1][1] - points[0][1], points[1][2] - points[0][2])
      ac.set(points[2][0] - points[0][0], points[2][1] - points[0][1], points[2][2] - points[0][2])
      if (ab.cross(ac).dot(ac.set(...out)) < 0) {
        points.reverse()
        normals?.reverse()
      }
      const [p, q, r, s] = points,
        n = normals
      this.tri(p, q, r, n && [n[0], n[1], n[2]])
      if (s) this.tri(p, r, s, n && [n[0], n[2], n[3]])
    }
    for (let axis = 0; axis < 3; axis++)
      for (const s of [-1, 1]) {
        const corner = (p: number, r: number): XYZ => {
          const v = [p, p, p]
          v[axis] = s
          v[(axis + 1) % 3] = p
          v[(axis + 2) % 3] = r
          return at(v[0], v[1], v[2], axis)
        }
        const out: [number, number, number] = [0, 0, 0]
        out[axis] = s
        emit([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], out)
        const next = (axis + 1) % 3
        for (const t of [-1, 1]) {
          const v = (e: number, on: number) => {
            const c = [0, 0, 0]
            c[axis] = s
            c[next] = t
            c[(axis + 2) % 3] = e
            return at(c[0], c[1], c[2], on)
          }
          const bevel: [number, number, number] = [0, 0, 0]
          bevel[axis] = s
          bevel[next] = t
          const [here, there] = [square(axis, s), square(next, t)]
          emit([v(-1, axis), v(1, axis), v(1, next), v(-1, next)], bevel, [here, here, there, there])
        }
      }
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        for (const k of [-1, 1])
          emit(
            [at(i, j, k, 0), at(i, j, k, 1), at(i, j, k, 2)],
            [i, j, k],
            [square(0, i), square(1, j), square(2, k)],
          )
  }
  // Closed outline in x,y, extruded from z to z + depth.
  slab(outline: number[][], z: number, depth: number, holes: number[][][] = [], back = false) {
    const shape = outline.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(shape)) shape.reverse()
    const inner = holes.map((hole) => {
      const h = hole.map(([x, y]) => new T.Vector2(x, y))
      if (!T.ShapeUtils.isClockWise(h)) h.reverse()
      return h
    })
    const all = shape.concat(...inner)
    const front = z + depth
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(shape, inner)) {
      const p = (i: number, w: number): XYZ => [all[i].x, all[i].y, w]
      this.tri(p(a, front), p(b, front), p(c, front))
      if (back) this.tri(p(c, z), p(b, z), p(a, z))
    }
    if (depth)
      for (const loop of [shape, ...inner])
        for (let i = 0; i < loop.length; i++) {
          const a = loop[i],
            b = loop[(i + 1) % loop.length]
          this.quad([a.x, a.y, z], [b.x, b.y, z], [b.x, b.y, front], [a.x, a.y, front])
        }
  }
  private turned(uv: number[]) {
    return this.finish === 'wood' ? uv.map((_, i) => uv[i ^ 1]) : uv
  }
  // Turned section of [height, radius]. Hard edges repeat a point.
  lathe(x: number, z: number, section: number[][], sides = 20, wave = 0, lobes = 0) {
    const ring = (i: number) => {
      const a = (i * 2 * Math.PI) / sides
      return [Math.sin(a), Math.cos(a), 1 + (lobes ? wave * Math.cos(a * lobes) : 0)]
    }
    for (let j = 1; j < section.length; j++) {
      const [y, r] = section[j - 1],
        [Y, R] = section[j]
      if (y === Y && r === R) continue
      const slope = (k: number) => {
        const a = section[Math.max(0, k - 1)],
          b = section[Math.min(section.length - 1, k + 1)]
        const same = (p: number[], q: number[]) => p[0] === q[0] && p[1] === q[1]
        const lo = same(a, section[k]) || (k === j - 1 && same(a, section[j])) ? section[j - 1] : a
        const hi = same(b, section[k]) ? section[j] : b
        return [hi[0] - lo[0], hi[1] - lo[1]]
      }
      const [dy, dr] = slope(j - 1),
        [dY, dR] = slope(j)
      for (let i = 0; i < sides; i++) {
        const [s, c, m] = ring(i),
          [S, C, M] = ring(i + 1)
        const p = (sn: number, cs: number, h: number, rr: number): XYZ => [x + rr * sn, h, z + rr * cs]
        // Flutes drawn finely enough also turn their normals.
        const normal = (sn: number, cs: number, e: number, f: number) => {
          const lean =
            sides >= 4 * lobes && lobes ? wave * lobes * Math.sin(Math.atan2(sn, cs) * lobes) : 0
          return new T.Vector3((sn + cs * lean) * e, -f, (cs - sn * lean) * e).normalize()
        }
        const a = p(s, c, y, r * m),
          b = p(S, C, y, r * M),
          d = p(S, C, Y, R * M),
          e = p(s, c, Y, R * m)
        const na = normal(s, c, dy, dr),
          nb = normal(S, C, dy, dr),
          nd = normal(S, C, dY, dR),
          ne = normal(s, c, dY, dR)
        const u = (i / sides) * 2 * Math.PI * Math.max(r, R),
          U = ((i + 1) / sides) * 2 * Math.PI * Math.max(r, R)
        if (r > 1e-6)
          this.tri(a, b, R > 1e-6 ? d : e, [na, nb, R > 1e-6 ? nd : ne], this.turned([u, y, U, y, U, Y]))
        if (R > 1e-6) this.tri(a, d, e, [na, nd, ne], this.turned([u, y, U, Y, u, Y]))
      }
    }
  }
  tube(points: XYZ[], r: number | ((t: number) => number), sides = 6) {
    const axis = new T.Vector3(),
      u = new T.Vector3(0, 0, 1),
      v = new T.Vector3()
    let last: { p: XYZ; n: T.Vector3 }[] | undefined
    let run = 0
    for (let i = 0; i < points.length; i++) {
      const a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)],
        p = points[i]
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      if (Math.abs(axis.dot(u)) > 0.98) u.set(1, 0, 0)
      v.crossVectors(axis, u).normalize()
      u.crossVectors(v, axis).normalize()
      const radius = typeof r === 'number' ? r : r(i / (points.length - 1))
      const ring = Array.from({ length: sides + 1 }, (_, k) => {
        const t = (k * 2 * Math.PI) / sides
        const n = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t))
        return { n, p: [p[0] + n.x * radius, p[1] + n.y * radius, p[2] + n.z * radius] as const }
      })
      if (last) {
        const o = points[i - 1]
        const step = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2])
        for (let k = 0; k < sides; k++) {
          const A = last[k],
            B = last[k + 1],
            C = ring[k + 1],
            D = ring[k]
          const w = (k / sides) * 2 * Math.PI * radius,
            W = ((k + 1) / sides) * 2 * Math.PI * radius
          this.tri(A.p, B.p, C.p, [A.n, B.n, C.n], [run, w, run, W, run + step, W])
          this.tri(A.p, C.p, D.p, [A.n, C.n, D.n], [run, w, run + step, W, run + step, w])
        }
        run += step
      }
      last = ring
    }
  }
  // Square bar between two points.
  bar(a: XYZ, b: XYZ, w: number, d = w) {
    const from = new T.Vector3(...a),
      axis = new T.Vector3(...b).sub(from)
    const length = axis.length()
    if (length < 1e-6) return
    axis.divideScalar(length)
    const side = new T.Vector3(0, 1, 0)
    if (Math.abs(axis.y) > 0.99) side.set(0, 0, 1)
    const right = new T.Vector3().crossVectors(side, axis).normalize()
    const up = new T.Vector3().crossVectors(axis, right)
    const point = (t: number, i: number, j: number): XYZ => {
      const p = from
        .clone()
        .addScaledVector(axis, t * length)
        .addScaledVector(right, (i * w) / 2)
        .addScaledVector(up, (j * d) / 2)
      return [p.x, p.y, p.z]
    }
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    for (let k = 0; k < 4; k++) {
      const [i, j] = ring[k],
        [I, J] = ring[(k + 1) % 4]
      const across = k % 2 ? d : w
      this.quad(point(0, i, j), point(0, I, J), point(1, I, J), point(1, i, j), [
        0,
        0,
        0,
        across,
        length,
        across,
        length,
        0,
      ])
    }
    const cap = (t: number) => ring.map(([i, j]) => point(t, i, j))
    const [p, q, r, s] = cap(1)
    this.quad(p, q, r, s)
    const [e, f, g, h] = cap(0)
    this.quad(h, g, f, e)
  }
  // Clipped box, yew and flowers. Small leaves over a dark core.
  ball(
    x: number,
    y: number,
    z: number,
    r: number,
    count: number,
    colours: number[],
    leaf = 0.035,
    squash = 1,
  ) {
    this.use('wood', colours[0], 0.6)
    const core: number[][] = []
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 8
      core.push([y + r * 0.92 * squash * Math.sin(a), r * 0.92 * Math.cos(a)])
    }
    this.lathe(x, z, core, 14)
    for (let i = 0; i < count; i++) {
      const t = 1 - (2 * (i + 0.5)) / count,
        a = i * 2.399963 + this.random() * 0.4
      const s = Math.sqrt(1 - t * t)
      const n = new T.Vector3(s * Math.cos(a), t, s * Math.sin(a))
      const R = r * (0.93 + 0.1 * this.random())
      this.leaf([x + n.x * R, y + n.y * R * squash, z + n.z * R], n, leaf * this.vary(0.35), colours)
    }
  }
  leaf(p: XYZ, out: T.Vector3, size: number, colours: number[]) {
    this.use('leaf', colours[Math.floor(this.random() * colours.length)], this.vary(0.3))
    const dir = new T.Vector3(this.random() - 0.5, this.random() - 0.35, this.random() - 0.5)
      .addScaledVector(out, 0.75)
      .normalize()
    const side = new T.Vector3(this.random() - 0.5, this.random() - 0.5, this.random() - 0.5)
      .cross(dir)
      .normalize()
      .multiplyScalar(size * 0.42)
    const tip = dir.multiplyScalar(size)
    const n = out
      .clone()
      .multiplyScalar(0.8)
      .add(new T.Vector3(0, 0.35, 0))
      .normalize()
    const along = (t: number, aside: number, lift: number): XYZ => [
      p[0] + tip.x * t + side.x * aside + n.x * lift,
      p[1] + tip.y * t + side.y * aside + n.y * lift,
      p[2] + tip.z * t + side.z * aside + n.z * lift,
    ]
    if (size < 0.045) {
      const [a, b, c, d] = [along(0, 0, 0), along(0.5, 1, 0), along(1, 0, 0), along(0.5, -1, 0)]
      this.tri(a, b, c, [n, n, n])
      this.tri(a, c, d, [n, n, n])
      return
    }
    // A leaf that is large enough to be told from its neighbours is a pointed oval, folded
    // along its midrib and bent down at the tip. It covers as much as the plain one.
    const foot = along(0, 0, 0),
      point = along(1, 0, -0.1 * size),
      ribs = [along(0.28, 0, -0.05 * size), along(0.62, 0, -0.04 * size)]
    const breadth = side.clone().normalize()
    for (const s of [1, -1]) {
      const rims = [along(0.28, 0.83 * s, 0.03 * size), along(0.62, 0.7 * s, 0.02 * size)]
      const m = n
        .clone()
        .addScaledVector(breadth, -0.28 * s)
        .normalize()
      this.tri(foot, ribs[0], rims[0], [n, n, m])
      this.tri(ribs[0], ribs[1], rims[1], [n, n, m])
      this.tri(ribs[0], rims[1], rims[0], [n, m, m])
      this.tri(ribs[1], point, rims[1], [n, n, m])
    }
  }
  // Packed for upload at 20 bytes a vertex. Positions are 16-bit within the
  // form's own bounds, so the mesh carries the matrix that restores metres.
  // Colours are stored as square roots and uv in 64 m units. See packed().
  geometry(finish: Finish) {
    const part = this.parts.get(finish)!
    const g = new T.BufferGeometry(),
      count = part.count
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < count * 3; i++) {
      lo[i % 3] = Math.min(lo[i % 3], part.p[i])
      hi[i % 3] = Math.max(hi[i % 3], part.p[i])
    }
    const centre = lo.map((v, k) => (v + hi[k]) / 2),
      size = Math.max(...lo.map((v, k) => hi[k] - v)) / 2
    // Leaves are dealt out in a scattered order, so that any leading share of
    // them is an even thinning of the whole plant.
    const faces = count / 3
    let stride = 1
    if (finish === 'leaf') {
      stride = Math.floor(faces * 0.382) | 1
      while (common(faces, stride) > 1) stride += 2
    }
    // A plan measured from far away runs past the 64 m that a place in the scan
    // can hold. Beyond it the number wrapped, squeezed the scan across one
    // triangle and drew fine lines on it. Slide such a finish back as a whole,
    // and a face that still lies outside by itself.
    const range = (m: number, at: number, corners: number) => {
      let [from, to] = [Infinity, -Infinity]
      for (let i = at; i < at + corners; i++) {
        from = Math.min(from, part.uv[i * 2 + m])
        to = Math.max(to, part.uv[i * 2 + m])
      }
      return { from, to, middle: Math.round((from + to) / 2) }
    }
    const whole = [0, 1].map((m) => {
      const { from, to, middle } = range(m, 0, count)
      return { fits: from >= -uvSpan && to <= uvSpan, middle }
    })
    const slide = (m: number, face: number) => {
      const { fits, middle } = whole[m]
      if (fits) return 0
      const own = range(m, face * 3, 3)
      return own.from - middle < -uvSpan || own.to - middle > uvSpan ? own.middle : middle
    }
    // Corners that agree in every packed value are stored once. A table of
    // open slots finds them without building keys.
    const position = new Int16Array((count + 1) * 4),
      normal = new Int8Array((count + 1) * 4),
      uv = new Int16Array((count + 1) * 2),
      colour = new Uint8Array((count + 1) * 4).fill(255),
      grain = part.g && new Int16Array((count + 1) * 4)
    const place = new Int32Array(position.buffer),
      facing = new Int32Array(normal.buffer),
      chart = new Int32Array(uv.buffer),
      paint = new Int32Array(colour.buffer),
      tree = grain && new Int32Array(grain.buffer)
    const slots = new Int32Array(2 ** Math.ceil(Math.log2(count * 1.5 + 1))),
      mask = slots.length - 1
    const index = new Uint32Array(count)
    let used = 0
    for (let face = 0; face < faces; face++) {
      const from = ((face * stride) % faces) * 3
      const back = [slide(0, from / 3), slide(1, from / 3)]
      for (let k = 0; k < 3; k++) {
        const a = from + k
        for (let m = 0; m < 3; m++) {
          position[used * 4 + m] = Math.round((32767 * (part.p[a * 3 + m] - centre[m])) / size)
          normal[used * 4 + m] = Math.round(127 * part.n[a * 3 + m])
          colour[used * 4 + m] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, part.c[a * 3 + m]))))
        }
        for (let m = 0; m < 2; m++)
          uv[used * 2 + m] = Math.round((32767 * (part.uv[a * 2 + m] - back[m])) / uvSpan)
        if (grain) {
          const at = part.g!
          for (let m = 0; m < 3; m++)
            grain[used * 4 + m] = Math.round((32767 * at[a * 5 + m]) / treeSpan)
          grain[used * 4 + 3] = Math.round(32767 * at[a * 5 + 3])
          colour[used * 4 + 3] = Math.round(255 * at[a * 5 + 4])
        }
        const [p, q] = [place[used * 2], place[used * 2 + 1]]
        let h = Math.imul(p, 0x9e3779b1) ^ Math.imul(q, 0x85ebca6b)
        h = Math.imul(h ^ (h >>> 15) ^ facing[used], 0xc2b2ae35) ^ Math.imul(chart[used], 0x27d4eb2f)
        if (tree) h ^= Math.imul(tree[used * 2] ^ tree[used * 2 + 1], 0x165667b1)
        h ^= h >>> 13
        for (; ; h++) {
          const seen = slots[h & mask] - 1
          if (seen < 0) {
            slots[h & mask] = used + 1
            index[face * 3 + k] = used++
            break
          }
          if (
            place[seen * 2] === p &&
            place[seen * 2 + 1] === q &&
            facing[seen] === facing[used] &&
            chart[seen] === chart[used] &&
            paint[seen] === paint[used] &&
            (!tree || (tree[seen * 2] === tree[used * 2] && tree[seen * 2 + 1] === tree[used * 2 + 1]))
          ) {
            index[face * 3 + k] = seen
            break
          }
        }
      }
    }
    g.setIndex(new T.BufferAttribute(used < 65536 ? new Uint16Array(index) : index, 1))
    g.setAttribute('position', new T.BufferAttribute(position.slice(0, used * 4), 4, true))
    g.setAttribute('normal', new T.BufferAttribute(normal.slice(0, used * 4), 4, true))
    g.setAttribute('uv', new T.BufferAttribute(uv.slice(0, used * 2), 2, true))
    g.setAttribute('color', new T.BufferAttribute(colour.slice(0, used * 4), 4, true))
    if (grain) g.setAttribute('grain', new T.BufferAttribute(grain.slice(0, used * 4), 4, true))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    const matrix = new T.Matrix4()
      .makeScale(size, size, size)
      .setPosition(centre[0], centre[1], centre[2])
    return { geometry: g, matrix }
  }
}
const q = new T.Vector3(),
  side = new T.Vector3(),
  ab = new T.Vector3(),
  ac = new T.Vector3(),
  face = new T.Vector3()

// Single-stroke capitals for the painted and incised names. Unit height.
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)]
  })
const { PI } = Math
// Fit the word to a measured width, as flat letters with square edges.
export function letters(
  f: Form,
  text: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  stroke: number,
  depth: number,
) {
  // Bars used to be centred on z, so the face stays where it was.
  raised(f, spread(text, x, y, width, height, stroke), z - depth / 2, z + depth / 2)
}
// Any drawn sign as flat pieces with square edges, centred on z.
export const relief = (f: Form, forms: ReturnType<typeof spread>, z: number, depth: number) =>
  raised(f, forms, z - depth / 2, z + depth / 2)
// A drawing from src/kit/signs/ as part of a building, between two depths.
export function raised(f: Form, drawing: Drawing[], back: number, front: number) {
  const g = solid(drawing, back, front)
  const p = g.attributes.position,
    index = g.index!
  const at = (i: number): XYZ => [p.getX(index.getX(i)), p.getY(index.getX(i)), p.getZ(index.getX(i))]
  for (let i = 0; i < index.count; i += 3) f.tri(at(i), at(i + 1), at(i + 2))
}

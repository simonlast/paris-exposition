import * as T from 'three'

// Merged geometry for one pavilion. Coordinates are metres in the frame set
// by `at`. Faces are flat unless a primitive asks for smooth normals. UVs are
// also in metres, so one scan keeps its scale over every size of part.
export type XYZ = readonly [number, number, number]
export type Finish =
  | 'plaster'
  | 'stone'
  | 'wood'
  | 'weave'
  | 'tile'
  | 'metal'
  | 'zinc'
  | 'glass'
  | 'lattice'
  | 'leaf'
  | 'lawn'
  | 'pane'
type Part = {
  count: number
  room: number
  p: Float32Array
  n: Float32Array
  uv: Float32Array
  c: Float32Array
}
const store = (room: number): Part => ({
  count: 0,
  room,
  p: new Float32Array(room * 3),
  n: new Float32Array(room * 3),
  uv: new Float32Array(room * 2),
  c: new Float32Array(room * 3),
})
function grow(part: Part) {
  const next = store(part.room * 2)
  for (const k of ['p', 'n', 'uv', 'c'] as const) next[k].set(part[k])
  Object.assign(part, next, { count: part.count })
}

export const uvSpan = 64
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
  // Lawn slices carry their height, from soil to tip, in place of a colour.
  level(t: number) {
    this.tint.setRGB(t, 1, 1)
  }
  // Bearing is clockwise from above, like the kit and the site plan.
  at(x: number, y: number, z: number, bearing: number, fn: () => void, tilt = 0) {
    const previous = this.frame
    const next = new T.Matrix4()
      .makeRotationY((-bearing * Math.PI) / 180)
      .multiply(new T.Matrix4().makeRotationX(tilt))
      .setPosition(x, y, z)
    this.frame = previous.clone().multiply(next)
    this.turn.setFromMatrix4(this.frame)
    fn()
    this.frame = previous
    this.turn.setFromMatrix4(previous)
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
    part.n[i] = q.x
    part.n[i + 1] = q.y
    part.n[i + 2] = q.z
    part.uv[k] = u
    part.uv[k + 1] = v
    part.c[i] = this.tint.r
    part.c[i + 1] = this.tint.g
    part.c[i + 2] = this.tint.b
  }
  private target() {
    let part = this.parts.get(this.finish)
    if (!part) this.parts.set(this.finish, (part = store(1024)))
    return part
  }
  // Project onto the dominant plane when no chart is supplied.
  tri(a: XYZ, b: XYZ, c: XYZ, normals?: T.Vector3[], uv?: number[]) {
    const part = this.target()
    ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    ac.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    face.crossVectors(ab, ac)
    if (face.lengthSq() < 1e-14) return
    face.normalize()
    const ax = Math.abs(face.x),
      ay = Math.abs(face.y),
      az = Math.abs(face.z)
    const chart = (p: XYZ) => {
      const [u, v] = ay > ax && ay > az ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]]
      return this.upright ? [v, u] : [u, v]
    }
    const list = [a, b, c]
    for (let i = 0; i < 3; i++) {
      const [u, v] = uv ? [uv[2 * i], uv[2 * i + 1]] : chart(list[i])
      this.vertex(part, list[i], normals?.[i] ?? face, u, v)
    }
  }
  // Counter-clockwise seen from the front.
  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, uv?: number[]) {
    this.tri(a, b, c, undefined, uv && uv.slice(0, 6))
    this.tri(a, c, d, undefined, uv && [uv[0], uv[1], uv[4], uv[5], uv[6], uv[7]])
  }
  // y is the base, x and z the centre. A small arris catches the light.
  box(x: number, y: number, z: number, w: number, h: number, d: number, arris = 0) {
    this.upright = this.finish === 'wood' && h > Math.max(w, d)
    this.block(x, y, z, w, h, d, arris)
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
    const emit = (points: XYZ[], out: XYZ) => {
      ab.set(points[1][0] - points[0][0], points[1][1] - points[0][1], points[1][2] - points[0][2])
      ac.set(points[2][0] - points[0][0], points[2][1] - points[0][1], points[2][2] - points[0][2])
      if (ab.cross(ac).dot(ac.set(...out)) < 0) points.reverse()
      if (points.length === 3) this.tri(points[0], points[1], points[2])
      else this.quad(points[0], points[1], points[2], points[3])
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
          emit([v(-1, axis), v(1, axis), v(1, next), v(-1, next)], bevel)
        }
      }
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        for (const k of [-1, 1]) emit([at(i, j, k, 0), at(i, j, k, 1), at(i, j, k, 2)], [i, j, k])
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
        const normal = (sn: number, cs: number, e: number, f: number) =>
          new T.Vector3(sn * e, -f, cs * e).normalize()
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
    const a: XYZ = [p[0], p[1], p[2]],
      b: XYZ = [p[0] + tip.x * 0.5 + side.x, p[1] + tip.y * 0.5 + side.y, p[2] + tip.z * 0.5 + side.z],
      c: XYZ = [p[0] + tip.x, p[1] + tip.y, p[2] + tip.z],
      d: XYZ = [p[0] + tip.x * 0.5 - side.x, p[1] + tip.y * 0.5 - side.y, p[2] + tip.z * 0.5 - side.z]
    this.tri(a, b, c, [n, n, n])
    this.tri(a, c, d, [n, n, n])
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
    // Corners that agree in every packed value are stored once. A table of
    // open slots finds them without building keys.
    const position = new Int16Array((count + 1) * 4),
      normal = new Int8Array((count + 1) * 4),
      uv = new Int16Array((count + 1) * 2),
      colour = new Uint8Array((count + 1) * 4).fill(255)
    const place = new Int32Array(position.buffer),
      facing = new Int32Array(normal.buffer),
      chart = new Int32Array(uv.buffer),
      paint = new Int32Array(colour.buffer)
    const slots = new Int32Array(2 ** Math.ceil(Math.log2(count * 1.5 + 1))),
      mask = slots.length - 1
    const index = new Uint32Array(count)
    let used = 0
    for (let face = 0; face < faces; face++) {
      const from = ((face * stride) % faces) * 3
      for (let k = 0; k < 3; k++) {
        const a = from + k
        for (let m = 0; m < 3; m++) {
          position[used * 4 + m] = Math.round((32767 * (part.p[a * 3 + m] - centre[m])) / size)
          normal[used * 4 + m] = Math.round(127 * part.n[a * 3 + m])
          colour[used * 4 + m] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, part.c[a * 3 + m]))))
        }
        for (let m = 0; m < 2; m++) uv[used * 2 + m] = Math.round((32767 * part.uv[a * 2 + m]) / uvSpan)
        const [p, q] = [place[used * 2], place[used * 2 + 1]]
        let h = Math.imul(p, 0x9e3779b1) ^ Math.imul(q, 0x85ebca6b)
        h = Math.imul(h ^ (h >>> 15) ^ facing[used], 0xc2b2ae35) ^ Math.imul(chart[used], 0x27d4eb2f)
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
            paint[seen] === paint[used]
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
    g.computeBoundingSphere()
    g.computeBoundingBox()
    const matrix = new T.Matrix4()
      .makeScale(size, size, size)
      .setPosition(centre[0], centre[1], centre[2])
    return { geometry: g, matrix }
  }
}
const q = new T.Vector3(),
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
const strokes: Record<string, [number, number[][][]]> = {
  "'": [
    0.12,
    [
      [
        [0.08, 1],
        [0.04, 0.76],
      ],
    ],
  ],
  Y: [
    0.82,
    [
      [
        [0, 1],
        [0.41, 0.46],
        [0.82, 1],
      ],
      [
        [0.41, 0.46],
        [0.41, 0],
      ],
    ],
  ],
  A: [
    0.86,
    [
      [
        [0, 0],
        [0.43, 1],
        [0.86, 0],
      ],
      [
        [0.17, 0.36],
        [0.69, 0.36],
      ],
    ],
  ],
  B: [
    0.56,
    [
      [
        [0, 0],
        [0, 1],
      ],
      [[0, 1], ...arc(0.28, 0.77, 0.23, 0.23, PI / 2, -PI / 2), [0, 0.54]],
      [[0, 0.54], ...arc(0.28, 0.27, 0.28, 0.27, PI / 2, -PI / 2), [0, 0]],
    ],
  ],
  C: [0.86, [arc(0.48, 0.5, 0.48, 0.5, 0.8, 2 * PI - 0.8, 24)]],
  D: [0.74, [[[0, 0], [0, 1], ...arc(0.24, 0.5, 0.5, 0.5, PI / 2, -PI / 2), [0, 0]]]],
  E: [
    0.5,
    [
      [
        [0.5, 1],
        [0, 1],
        [0, 0],
        [0.5, 0],
      ],
      [
        [0, 0.53],
        [0.42, 0.53],
      ],
    ],
  ],
  H: [
    0.7,
    [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0.7, 0],
        [0.7, 1],
      ],
      [
        [0, 0.52],
        [0.7, 0.52],
      ],
    ],
  ],
  I: [
    0.02,
    [
      [
        [0.01, 0],
        [0.01, 1],
      ],
    ],
  ],
  L: [
    0.5,
    [
      [
        [0, 1],
        [0, 0],
        [0.5, 0],
      ],
    ],
  ],
  M: [
    1,
    [
      [
        [0, 0],
        [0.14, 1],
        [0.5, 0.12],
        [0.86, 1],
        [1, 0],
      ],
    ],
  ],
  N: [
    0.76,
    [
      [
        [0, 0],
        [0, 1],
        [0.76, 0],
        [0.76, 1],
      ],
    ],
  ],
  J: [0.36, [[[0.36, 1], ...arc(0.16, 0.2, 0.2, 0.2, 0, -PI * 0.85)]]],
  O: [0.98, [arc(0.49, 0.5, 0.49, 0.5, 0, 2 * PI, 28)]],
  P: [0.54, [[[0, 0], [0, 1], ...arc(0.26, 0.73, 0.28, 0.27, PI / 2, -PI / 2), [0, 0.46]]]],
  Q: [
    0.98,
    [
      arc(0.49, 0.5, 0.49, 0.5, 0, 2 * PI, 28),
      [
        [0.55, 0.22],
        [0.95, -0.1],
      ],
    ],
  ],
  R: [
    0.6,
    [
      [[0, 0], [0, 1], ...arc(0.26, 0.74, 0.27, 0.26, PI / 2, -PI / 2), [0, 0.48]],
      [
        [0.24, 0.48],
        [0.6, 0],
      ],
    ],
  ],
  S: [
    0.52,
    [
      [
        ...arc(0.26, 0.76, 0.24, 0.24, 0.6, PI * 1.5, 12),
        ...arc(0.26, 0.26, 0.26, 0.26, PI / 2, -PI + 0.6, 12),
      ],
    ],
  ],
  T: [
    0.7,
    [
      [
        [0, 1],
        [0.7, 1],
      ],
      [
        [0.35, 1],
        [0.35, 0],
      ],
    ],
  ],
  U: [0.68, [[[0, 1], ...arc(0.34, 0.32, 0.34, 0.32, PI, 2 * PI), [0.68, 1]]]],
  F: [
    0.48,
    [
      [
        [0.48, 1],
        [0, 1],
        [0, 0],
      ],
      [
        [0, 0.53],
        [0.4, 0.53],
      ],
    ],
  ],
  G: [0.88, [[...arc(0.48, 0.5, 0.48, 0.5, 0.8, 2 * PI - 0.62, 24), [0.87, 0.46], [0.56, 0.46]]]],
  X: [
    0.74,
    [
      [
        [0, 0],
        [0.74, 1],
      ],
      [
        [0, 1],
        [0.74, 0],
      ],
    ],
  ],
  Z: [
    0.62,
    [
      [
        [0, 1],
        [0.62, 1],
        [0, 0],
        [0.62, 0],
      ],
    ],
  ],
  ' ': [0.3, []],
  V: [
    0.8,
    [
      [
        [0, 1],
        [0.4, 0],
        [0.8, 1],
      ],
    ],
  ],
}
// Fit the word to a measured width. Strokes are shallow square bars.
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
  narrow = 1,
) {
  const glyphs = [...text].map((c): (typeof strokes)[string] => {
    const [w, lines] = strokes[c]
    return [w * narrow, lines.map((line) => line.map(([a, b]) => [a * narrow, b]))]
  })
  const natural = glyphs.reduce((s, [w]) => s + w * height, 0)
  const gap = (width - natural) / (text.length - 1)
  let offset = x - width / 2
  for (const [w, lines] of glyphs) {
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          [c, d] = line[i]
        const dx = c - a,
          dy = d - b,
          l = Math.hypot(dx, dy) || 1
        const e = (stroke * 0.42) / height / l
        f.bar(
          [offset + (a - dx * e) * height, y + (b - dy * e) * height, z],
          [offset + (c + dx * e) * height, y + (d + dy * e) * height, z],
          stroke,
          depth,
        )
      }
    offset += w * height + gap
  }
}

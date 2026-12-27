// Shared forms for the south esplanade. Buildings are still assembled from the
// instanced kit. These add the pieces a box cannot give: painted meshes, carved
// panels, modelled figures and planting attached to a façade.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { grow, type Seedling } from '../plants/bedding.ts'
import { cone, globe, hedge as clipped } from '../plants/gardens.ts'

export type V3 = [x: number, y: number, z: number]
export type Paint = number | ((x: number, y: number, z: number) => number)

// A local generator. The kit's own seed fixes colours in the existing district.
export function dice(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Vertex paint multiplies the instance colour. Pass 0xffffff to relief() to
// keep it as authored. Attributes are packed: 12 + 4 + 4 bytes a vertex.
export function painted(g: T.BufferGeometry, paint: Paint = 0xffffff) {
  const p = g.attributes.position
  if (!g.attributes.normal) g.computeVertexNormals()
  const q = g.attributes.normal,
    old = g.attributes.color
  const c = new Uint8Array(old ? 0 : p.count * 4),
    n = new Int8Array(q.array instanceof Int8Array ? 0 : p.count * 4)
  const tone = new T.Color()
  let last = -1
  const at = p.array,
    out = q.array
  const packed = out instanceof Int8Array
  for (let i = 0; i < p.count; i++) {
    const j = i * 4,
      k = i * 3
    if (!old) {
      const hex = typeof paint === 'number' ? paint : paint(at[k], at[k + 1], at[k + 2])
      if (hex !== last) tone.setHex((last = hex))
      c[j] = tone.r * 255 + 0.5
      c[j + 1] = tone.g * 255 + 0.5
      c[j + 2] = tone.b * 255 + 0.5
      c[j + 3] = 255
    }
    if (!packed) for (let a = 0; a < 3; a++) n[j + a] = out[k + a] * 127
  }
  if (!old) g.setAttribute('color', new T.BufferAttribute(c, 4, true))
  if (!(q.array instanceof Int8Array)) g.setAttribute('normal', new T.BufferAttribute(n, 4, true))
  g.deleteAttribute('uv')
  return g
}
// Many small copies of one shape as a single template, written straight into its
// arrays. Each copy has its own frame, and the paint is told which copy it is on.
export function sown(
  base: T.BufferGeometry,
  frames: T.Matrix4[],
  paint: (x: number, y: number, z: number, copy: number) => number,
) {
  const one = base.index
    ? base
    : base.clone().setIndex([...Array(base.attributes.position.count).keys()])
  const { position, normal } = one.attributes
  const index = one.index!
  const n = position.count
  const points = new Float32Array(3 * n * frames.length),
    facing = new Int8Array(4 * n * frames.length),
    colour = new Uint8Array(4 * n * frames.length),
    corners = new Uint32Array(index.count * frames.length)
  const v = new T.Vector3(),
    turned = new T.Matrix3(),
    tone = new T.Color()
  frames.forEach((frame, copy) => {
    turned.getNormalMatrix(frame)
    for (let i = 0; i < n; i++) {
      const k = copy * n + i
      v.fromBufferAttribute(position, i)
        .applyMatrix4(frame)
        .toArray(points, 3 * k)
      tone.setHex(paint(v.x, v.y, v.z, copy))
      colour.set([tone.r * 255 + 0.5, tone.g * 255 + 0.5, tone.b * 255 + 0.5, 255], 4 * k)
      v.fromBufferAttribute(normal, i).applyMatrix3(turned).normalize()
      facing.set([v.x * 127, v.y * 127, v.z * 127], 4 * k)
    }
    for (let i = 0; i < index.count; i++) corners[copy * index.count + i] = index.getX(i) + copy * n
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(points, 3))
  g.setAttribute('normal', new T.BufferAttribute(facing, 4, true))
  g.setAttribute('color', new T.BufferAttribute(colour, 4, true))
  g.setIndex(new T.BufferAttribute(corners, 1))
  return g
}
// Cast or cut in pieces. `at` counts the pieces across and up, each count
// followed by the size of a piece in metres. The shader draws a crisp joint at
// every whole number. Name the template 'jointed …' so that it does.
export function jointed(
  g: T.BufferGeometry,
  at: (p: V3, i: number) => [number, number, number, number],
) {
  const p = g.attributes.position,
    seams = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) seams.set(at([p.getX(i), p.getY(i), p.getZ(i)], i), i * 4)
  g.setAttribute('seams', new T.BufferAttribute(seams, 4))
  return g
}
// Combine painted parts into one template.
export function fuse(...parts: T.BufferGeometry[]) {
  for (const g of parts) {
    painted(g)
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()])
  }
  if (parts.some((g) => g.hasAttribute('seams')))
    for (const g of parts) if (!g.hasAttribute('seams')) jointed(g, () => [0.5, 9, 0.5, 9])
  const g = mergeGeometries(parts)
  if (!g) throw Error('Parts do not share a layout')
  g.clearGroups()
  return g
}
// Box given like kit.box: x and z centred, y at the base.
// A slab whose edges are rounded by r, as plaster and cast cement have them. The
// normals turn over the rounding, so the edges catch the light. 44 triangles.
export function softSlab(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  paint: Paint,
  r = 0.008,
) {
  const half = [w / 2, h / 2, d / 2],
    at: number[] = [],
    out: number[] = []
  const signs = [-1, 1]
  // A corner belongs to three faces: on face a it stands out in full along a.
  const point = (s: number[], a: number) => {
    for (let k = 0; k < 3; k++) at.push(s[k] * (half[k] - (k === a ? 0 : r)))
    for (let k = 0; k < 3; k++) out.push(k === a ? s[k] : 0)
  }
  const face = (corners: [number[], number][]) => {
    const p = corners.map(([s, a]) => s.map((v, k) => v * (half[k] - (k === a ? 0 : r))))
    const u = [0, 1, 2].map((k) => p[1][k] - p[0][k]),
      v = [0, 1, 2].map((k) => p[2][k] - p[0][k])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const flip = p[0].reduce((sum, q, k) => sum + q * n[k], 0) < 0
    for (let k = 1; k < corners.length - 1; k++)
      for (const q of flip ? [0, k + 1, k] : [0, k, k + 1]) point(...corners[q])
  }
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3,
      c = (a + 2) % 3
    const corner = (i: number, j: number, k: number) => {
      const s = [0, 0, 0]
      s[a] = i
      s[b] = j
      s[c] = k
      return s
    }
    for (const i of signs) {
      face([
        [corner(i, -1, -1), a],
        [corner(i, 1, -1), a],
        [corner(i, 1, 1), a],
        [corner(i, -1, 1), a],
      ])
      // The edge along a, between faces b and c.
      for (const j of signs)
        face([
          [corner(-1, i, j), b],
          [corner(1, i, j), b],
          [corner(1, i, j), c],
          [corner(-1, i, j), c],
        ])
    }
  }
  for (const i of signs)
    for (const j of signs)
      for (const k of signs) face([0, 1, 2].map((a) => [[i, j, k], a] as [number[], number]))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(out, 3))
  return painted(g.translate(x, y + h / 2, z), paint)
}
// A block cut to an outline, like ExtrudeGeometry, with its arrises taken off by r so
// that they catch the light. Its outside is exactly the outline and the depth.
export function hewn(shape: T.Shape | T.Shape[], depth: number, r = 0.01, curveSegments = 12) {
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * r,
    curveSegments,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelOffset: -r,
    bevelSegments: 1,
  }).translate(0, 0, r)
}
export function slab(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint) {
  return painted(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), paint)
}
// A parametric sheet, u across and v up. Front faces +z when u runs to +x.
export function sheet(
  nu: number,
  nv: number,
  at: (u: number, v: number) => V3,
  paint: Paint,
  back = false,
) {
  const p = new Float32Array((nu + 1) * (nv + 1) * 3),
    index: number[] = []
  for (let j = 0, k = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++, k += 3) {
      p.set(at(i / nu, j / nv), k)
      if (!i || !j) continue
      const d = k / 3,
        c = d - 1,
        b = d - nu - 1,
        a = b - 1
      if (back) index.push(a, d, b, a, c, d)
      else index.push(a, b, d, a, d, c)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g, paint)
}
// Turned profile in [radius, y] pairs, base upward. Repeat a point for a crisp arris.
export function turned(
  profile: [number, number][],
  sides: number,
  paint: Paint,
  from = 0,
  arc = Math.PI * 2,
) {
  const parts: T.BufferGeometry[] = []
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1],
      [R, Y] = profile[i]
    if (r === R && y === Y) continue
    parts.push(
      sheet(
        sides,
        1,
        (u, v) => {
          const a = from + u * arc,
            q = r + (R - r) * v
          return [q * Math.sin(a), y + (Y - y) * v, q * Math.cos(a)]
        },
        paint,
      ),
    )
  }
  return fuse(...parts)
}
// Smoothly shaded version for vases and domes.
export function vase(profile: [number, number][], sides: number, paint: Paint) {
  return painted(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      sides,
    ),
    paint,
  )
}

// Signed distances, metres. Smooth unions make modelled plaster and bronze.
export type Field = (x: number, y: number, z: number) => number
export const ball =
  (c: V3, r: number, s: V3 = [1, 1, 1]): Field =>
  (x, y, z) =>
    (Math.hypot((x - c[0]) / s[0], (y - c[1]) / s[1], (z - c[2]) / s[2]) - r) * Math.min(...s)
export const limb = ([ax, ay, az]: V3, [bx, by, bz]: V3, r: number, R = r): Field => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    l = dx * dx + dy * dy + dz * dz
  return (x, y, z) => {
    x -= ax
    y -= ay
    z -= az
    const t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / l))
    x -= t * dx
    y -= t * dy
    z -= t * dz
    return Math.sqrt(x * x + y * y + z * z) - r - (R - r) * t
  }
}
export const block =
  (c: V3, h: V3, r = 0): Field =>
  (x, y, z) => {
    const a = Math.abs(x - c[0]) - h[0] + r,
      b = Math.abs(y - c[1]) - h[1] + r,
      d = Math.abs(z - c[2]) - h[2] + r
    return (
      Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(0, Math.max(a, b, d)) - r
    )
  }
export const blend =
  (k: number, ...f: Field[]): Field =>
  (x, y, z) => {
    let d = f[0](x, y, z)
    for (let i = 1; i < f.length; i++) {
      const e = f[i](x, y, z),
        h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - h * h * k * 0.25
    }
    return d
  }
export const without =
  (a: Field, b: Field): Field =>
  (x, y, z) =>
    Math.max(a(x, y, z), -b(x, y, z))

// Naive surface nets. Cells is the count along the longest side. Each evaluation
// happens once at startup, so keep cells near 40 and fields under 20 parts.
export function model(field: Field, lo: V3, hi: V3, cells: number, paint: Paint) {
  const step = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / cells
  const [X, Y, Z] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1)
  const d = new Float32Array(X * Y * Z)
  const id = (i: number, j: number, k: number) => i + X * (j + Y * k)
  for (let k = 0; k < Z; k++)
    for (let j = 0; j < Y; j++)
      for (let i = 0; i < X; i++)
        d[id(i, j, k)] = field(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step)
  const at = new Int32Array(X * Y * Z).fill(-1)
  const p: number[] = [],
    index: number[] = []
  for (let k = 0; k < Z - 1; k++)
    for (let j = 0; j < Y - 1; j++)
      for (let i = 0; i < X - 1; i++) {
        let n = 0,
          x = 0,
          y = 0,
          z = 0
        const cut = (a: number, b: number, u: number, v: number, w: number, axis: number) => {
          if (d[a] < 0 === d[b] < 0) return
          const t = d[a] / (d[a] - d[b])
          x += u + (axis === 0 ? t : 0)
          y += v + (axis === 1 ? t : 0)
          z += w + (axis === 2 ? t : 0)
          n++
        }
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 2; b++) {
            cut(id(i, j + a, k + b), id(i + 1, j + a, k + b), 0, a, b, 0)
            cut(id(i + a, j, k + b), id(i + a, j + 1, k + b), a, 0, b, 1)
            cut(id(i + a, j + b, k), id(i + a, j + b, k + 1), a, b, 0, 2)
          }
        if (!n) continue
        at[id(i, j, k)] = p.length / 3
        p.push(lo[0] + (i + x / n) * step, lo[1] + (j + y / n) * step, lo[2] + (k + z / n) * step)
      }
  const quad = (inside: boolean, a: number, b: number, c: number, e: number) => {
    if (inside) index.push(a, b, c, a, c, e)
    else index.push(a, c, b, a, e, c)
  }
  for (let k = 1; k < Z - 1; k++)
    for (let j = 1; j < Y - 1; j++)
      for (let i = 1; i < X - 1; i++) {
        const o = d[id(i, j, k)] < 0
        if (o !== d[id(i + 1, j, k)] < 0)
          quad(o, at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)])
        if (o !== d[id(i, j + 1, k)] < 0)
          quad(o, at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)])
        if (o !== d[id(i, j, k + 1)] < 0)
          quad(o, at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)])
      }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g, paint)
}
// A standing or stooping figure about h tall with its feet at the origin,
// facing +z. Lean and arm lift in radians vary the pose.
export function figure(
  h: number,
  lean = 0,
  arm: [number, number] = [0.3, 0.5],
  robe = false,
  x = 0,
  z = 0,
) {
  const s = h / 1.75
  const at = (u: number, v: number, w: number): V3 => [
    x + (u + Math.sin(lean) * v) * s,
    v * s,
    z + w * s,
  ]
  const parts: Field[] = [
    limb(at(-0.09, 0.05, 0), at(-0.1, 0.86, 0), 0.06 * s, 0.095 * s),
    limb(at(0.12, 0.05, 0.07), at(0.09, 0.86, 0), 0.055 * s, 0.095 * s),
    limb(at(0, 0.9, 0), at(0, 1.05, 0), 0.15 * s, 0.13 * s),
    limb(at(0, 1.1, 0), at(0, 1.38, 0), 0.13 * s, 0.165 * s),
    limb(at(0, 1.45, 0), at(0, 1.56, 0.01), 0.06 * s),
    ball(at(0, 1.65, 0.02), 0.105 * s, [0.86, 1.1, 1]),
  ]
  for (const i of [0, 1]) {
    const q = i ? 1 : -1,
      a = arm[i]
    const e: V3 = at(q * (0.2 + 0.28 * Math.sin(a)), 1.4 - 0.28 * Math.cos(a), 0.03)
    parts.push(limb(at(q * 0.18, 1.4, 0), e, 0.055 * s, 0.046 * s))
    parts.push(
      limb(
        e,
        at(q * (0.2 + 0.2 * Math.sin(a)), 1.4 - 0.52 * Math.cos(a * 1.3), 0.17),
        0.045 * s,
        0.035 * s,
      ),
    )
  }
  if (robe) parts.push(limb(at(0, 0.08, 0), at(0, 1, 0), 0.23 * s, 0.14 * s))
  return blend(0.07 * s, ...parts)
}

// Bas-relief: figures and drapery raised from a panel w by h, front +z.
// The returned function gives relief depth from 0 to 1 at a panel position.
export function frieze(w: number, h: number, count: number, seed: number) {
  const roll = dice(seed)
  const people = Array.from({ length: count }, (_, i) => {
    const kneel = roll() < 0.28
    const tall = h * (kneel ? 0.66 : 0.8 + 0.12 * roll())
    const x = ((i + 0.5 + (roll() - 0.5) * 0.35) / count - 0.5) * w
    return {
      x,
      tall,
      f: figure(tall, (roll() - 0.5) * 0.42, [roll() * 2.6, roll() * 2.6], roll() < 0.45, x),
    }
  })
  const leaves = Array.from({ length: count * 2 }, () => [
    (roll() - 0.5) * w,
    h * (0.35 + 0.55 * roll()),
    roll() * 3.14,
  ])
  return (x: number, y: number) => {
    let r = 0
    for (const p of people) {
      if (Math.abs(x - p.x) > p.tall * 0.5) continue
      const d = p.f(x, y - h * 0.05, 0) / p.tall
      r = Math.max(
        r,
        d < 0 ? 0.55 + 0.45 * Math.sqrt(Math.min(1, -d / 0.075)) : 0.55 * ease(0.012, 0, d),
      )
    }
    for (const [u, v, a] of leaves) {
      const s = Math.hypot(x - u, y - v) / h
      if (s < 0.13) {
        const b = Math.atan2(y - v, x - u) + a
        r = Math.max(
          r,
          0.36 * ease(0.13, 0.09, s + 0.03 * Math.sin(5 * b)) * (0.7 + 0.3 * Math.cos(10 * b)),
        )
      }
    }
    return r
  }
}
type Clip = 'box' | 'ball' | 'cone' | 'mound' | 'flowers' | 'trailing'
// Size is the overall box. The plants themselves are modelled in bedding.ts.
export function planting(
  kind: Clip,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  bloom: number[] = [],
  bearing = 0,
) {
  if (kind === 'cone') return cone(x, z, w / 2, h, y)
  if (kind === 'ball') return globe(x, z, w, h, y)
  if (kind === 'box') {
    clipped(x, z, w, d, h * (bloom.length ? 0.72 : 1), y)
    if (!bloom.length) return
    // Flowers push up through the clipped leaves.
    y += h * 0.5
    h *= 0.5
  }
  const roll = dice(Math.round(Math.abs(x * 31 + z * 57 + y * 13) * 10) + bearing)
  const mound = kind === 'mound',
    trailing = kind === 'trailing'
  const n = Math.max(3, Math.round(w * d * (mound ? 11 : 17)))
  const flowering: Seedling[] = [],
    leafy: Seedling[] = []
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + 0.4 * roll()
    const dx = Math.sin(a) * t,
      dz = Math.cos(a) * t
    // The front of a window box spills over its edge.
    const fall = trailing && dz > 0.2 ? 0.7 + 1.1 * roll() : 0.45 * t * t
    const tall = (h / 0.43) * (mound ? 1.15 - 0.45 * t * t : 0.95) * (0.82 + 0.3 * roll())
    const plant = {
      x: x + dx * w * 0.36,
      y,
      z: z + dz * d * 0.36,
      size: Math.min(1.2, Math.max(0.6, tall * 0.7 + 0.25)),
      height: tall,
      turn: roll() * 6.3,
      tilt: new T.Vector3(
        trailing ? 0.3 * (roll() - 0.5) : dx * fall,
        1,
        trailing ? fall : dz * fall,
      ).normalize(),
    }
    if (bloom.length && roll() < 0.72)
      flowering.push({ ...plant, colour: bloom[Math.floor(roll() * bloom.length)] })
    else leafy.push(plant)
  }
  grow('pelargonium', flowering)
  grow('foliage', leafy)
}
export function hedge(x: number, y: number, z: number, w: number, h: number, d: number) {
  clipped(x, z, w, d, h, y)
}
// A window box or bed of flowers along x.
export function blooms(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tones: number[],
  trailing = false,
) {
  const n = Math.max(1, Math.round(w / Math.max(0.5, d * 1.2)))
  for (let i = 0; i < n; i++)
    planting(
      trailing ? 'trailing' : 'flowers',
      x + ((i + 0.5) / n - 0.5) * w,
      y,
      z,
      (w / n) * 1.35,
      h * (0.85 + 0.3 * ((i * 0.618) % 1)),
      d * 1.15,
      tones,
      trailing ? 0 : i * 137,
    )
}

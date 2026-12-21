// Geometry helpers for Plumet's towers and galleries: swept balconies, claustra,
// polished marble and hanging planters. Fronts face +z.
import * as T from 'three'
import { clamp, dice, painted, sheet, slab, type V3 } from '../southKit.ts'

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v)
  return (
    (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) +
    (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
  )
}
export const cloud = (x: number, y: number) =>
  0.53 * noise(x, y) + 0.27 * noise(2.1 * x + 7, 2.1 * y) + 0.2 * noise(4.3 * x, 4.3 * y + 3)
export function mix(a: number, b: number, t: number) {
  t = clamp(t)
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s
  return f(16) | f(8) | f(0)
}
export const shade = (c: number, k: number) => (k <= 1 ? mix(0, c, k) : mix(c, 0xffffff, k - 1))

type Stone = 'grey' | 'rouge' | 'portor' | 'blue'
// Ridged noise draws the veins. Coordinates in metres on the slab.
export function marble(kind: Stone, x: number, y: number) {
  const w = cloud(x * 1.3 + 5, y * 0.9),
    vein = Math.abs(cloud(x * 2.4 + 2.2 * w, y * 1.7 + x * 0.8) - 0.5) * 2
  const fine = Math.abs(cloud(x * 7 + 3 * w, y * 6) - 0.5) * 2
  if (kind === 'grey')
    return mix(
      mix(0x858a90, 0xe6e4df, clamp(vein * 6 + 0.1)),
      0xb4b9bf,
      0.55 * w + 0.3 * (1 - clamp(fine * 6)),
    )
  if (kind === 'blue') return mix(mix(0x88908f, 0xd3d3cb, clamp(vein * 4)), 0x9ba19c, 0.7 * w)
  if (kind === 'portor')
    return mix(
      0xd6d0c2,
      0x1a1a1a,
      clamp((cloud(x * 4.5 + 2 * w, y * 3.2) - 0.36) * 16) * clamp(fine * 9),
    )
  // Short white dashes scattered through a brown-red breccia.
  const dash = Math.abs(cloud(x * 17 + 6 * w, y * 23) - 0.5),
    gate = clamp((cloud(x * 9 + 3, y * 7) - 0.42) * 9)
  return mix(
    mix(0x5f463f, 0x382a27, clamp(2 * cloud(x * 11, y * 13) - 0.5)),
    0xc3b7ae,
    gate * clamp(1 - dash * 17),
  )
}

// Outline of a bay with rounded corners: half-width b, front f, wall plane back.
// The profile lists [outward offset, height]; the walk goes left to right.
export function sweep(
  b: number,
  f: number,
  back: number,
  r: number,
  profile: [number, number][],
  paint: number | ((x: number, y: number, z: number) => number),
  corner = 7,
) {
  const path: [number, number, number, number][] = [[-b, back, -1, 0]]
  for (let i = 0; i <= corner; i++) {
    const a = (i / corner) * (Math.PI / 2)
    path.push([-b + r - r * Math.cos(a), f - r + r * Math.sin(a), -Math.cos(a), Math.sin(a)])
  }
  const n = path.length
  for (let i = n - 1; i >= 0; i--) path.push([-path[i][0], path[i][1], -path[i][2], path[i][3]])
  const parts: T.BufferGeometry[] = []
  // Separate strips keep the arrises of the mouldings crisp.
  for (let k = 1; k < profile.length; k++) {
    const [o, y] = profile[k - 1],
      [O, Y] = profile[k]
    parts.push(
      sheet(
        path.length - 1,
        1,
        (u, v) => {
          const p = path[Math.round(u * (path.length - 1))]
          const q = o + (O - o) * v
          return [p[0] + p[2] * q, y + (Y - y) * v, p[1] + p[3] * q]
        },
        paint,
      ),
    )
  }
  return parts
}
// Horizontal plate with the same outline.
export function plate(
  b: number,
  f: number,
  back: number,
  r: number,
  y: number,
  up: boolean,
  paint: number,
) {
  const s = new T.Shape()
  s.moveTo(-b, back)
  s.lineTo(-b, f - r)
  s.absarc(-b + r, f - r, r, Math.PI, Math.PI / 2, true)
  s.lineTo(b - r, f)
  s.absarc(b - r, f - r, r, Math.PI / 2, 0, true)
  s.lineTo(b, back)
  s.closePath()
  const g = new T.ShapeGeometry(s, 6)
  // Shape y becomes z. Reversing the axis turns the face over.
  g.rotateX(Math.PI / 2)
  if (up) {
    const i = g.index!
    for (let k = 0; k < i.count; k += 3) {
      const t = i.getX(k)
      i.setX(k, i.getX(k + 1))
      i.setX(k + 1, t)
    }
    g.computeVertexNormals()
  }
  return painted(g.translate(0, y, 0), paint)
}
// Strings of small lamps along the eaves, visible in every June exposure.
export function lamps(points: V3[], r: number, paint = 0xfffbef) {
  const g = new T.BufferGeometry(),
    p: number[] = [],
    index: number[] = []
  for (const [x, y, z] of points) {
    const k = p.length / 3
    p.push(x - r, y, z, x, y, z + r, x + r, y, z, x, y, z - r, x, y + r, z, x, y - r, z)
    for (let i = 0; i < 4; i++)
      index.push(k + i, k + ((i + 1) % 4), k + 4, k + ((i + 1) % 4), k + i, k + 5)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g, paint)
}
// A pierced panel, w by h, centred on x with its foot at y = 0.
export function claustra(
  w: number,
  h: number,
  depth: number,
  paint: number,
  holes: [number, number, number, number][],
) {
  const s = new T.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, h)
  s.lineTo(-w / 2, h)
  s.closePath()
  for (const [x, y, r, n] of holes) {
    const p = new T.Path(),
      turn = n < 0 ? Math.PI : 0,
      m = Math.abs(n)
    for (let i = 0; i <= m; i++) {
      const a = turn - (i / m) * Math.PI * 2 + Math.PI / 2
      if (i) p.lineTo(x + r * Math.cos(a), y + r * Math.sin(a))
      else p.moveTo(x + r * Math.cos(a), y + r * Math.sin(a))
    }
    s.holes.push(p)
  }
  return painted(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), paint)
}
// A trough planting about 1.6 m long, spilling over a lip at z = 0. The lower
// leaf count suits long runs seen from the ground.
export function spill(seed: number, blossom: number[], hang: number) {
  const roll = dice(seed),
    n = 230
  const p: number[] = [],
    c: number[] = [],
    norm: number[] = [],
    index: number[] = [],
    tone = new T.Color()
  const greens = [0x46602c, 0x57733a, 0x37501f, 0x6b8444]
  for (let i = 0; i < n; i++) {
    const x = (roll() - 0.5) * 1.75,
      low = roll() < 0.38
    const lump = 0.12 + 0.3 * noise(x * 2.4 + seed, 1)
    const y = low
      ? -hang * roll() * roll() * (0.4 + 1.2 * noise(x * 3 + seed, 4))
      : lump * Math.sqrt(roll())
    const z = low ? 0.03 + 0.05 * roll() : -0.3 * roll() + 0.05
    const flower = roll() < 0.2
    tone.setHex(flower ? blossom[Math.floor(roll() * blossom.length)] : greens[Math.floor(roll() * 4)])
    const s = (flower ? 0.05 : 0.075) * (0.7 + 0.7 * roll()),
      a = roll() * 6.28,
      t = roll() - 0.5
    const k = p.length / 3
    for (const [u, v] of [
      [0, -1],
      [0.55, 0],
      [0, 1.2],
      [-0.55, 0],
    ]) {
      const q = u * Math.cos(a) - v * Math.sin(a),
        w = u * Math.sin(a) + v * Math.cos(a)
      p.push(x + q * s, y + w * s * 0.85, z + w * s * t)
      norm.push(0.2 * q, 0.75, 0.6)
      const l = 0.7 + 0.4 * roll()
      c.push(tone.r * l * 255, tone.g * l * 255, tone.b * l * 255, 255)
    }
    for (const j of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) index.push(k + j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return painted(g)
}

// A 5 by 7 sign alphabet, one row of bits per string digit.
const glyphs: Record<string, string> = {
  A: '4aihvhh',
  D: 'uhhhhhu',
  E: 'vgguggv',
  C: 'ehgggge',
  F: 'vgguggg',
  I: 'e44444e',
  N: 'hhpljhh',
  R: 'uhhukih',
  S: 'fgge11u',
  T: 'v444444',
  U: 'hhhhhhe',
  V: 'hhhhaa4',
  ' ': '0000000',
}
// Raised letters, centred on x, foot at y. Runs in a row share one slab.
export function lettering(text: string, x: number, y: number, z: number, h: number, paint: number) {
  const u = h / 7,
    parts: T.BufferGeometry[] = [],
    from = x - (text.length * 6 - 1) * u * 0.5
  for (const [k, ch] of [...text].entries())
    for (let r = 0; r < 7; r++) {
      const bits = parseInt(glyphs[ch][r], 32)
      for (let c = 0; c < 5; c++) {
        if (!((bits >> (4 - c)) & 1)) continue
        let n = 1
        while (c + n < 5 && (bits >> (4 - c - n)) & 1) n++
        parts.push(
          slab(from + (k * 6 + c + n / 2) * u, y + (6 - r) * u, z, n * u, u * 1.02, 0.05, paint),
        )
        c += n
      }
    }
  return parts
}

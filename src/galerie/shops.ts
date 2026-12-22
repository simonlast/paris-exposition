// Shop fronts and glass cases under the arcade, and the rooms behind them.
// Three fronts are legible in A47099: Siégel's arch, the stepped portal beside
// it, and the glazed door under a white board. The green curtains are in
// A45587S and the pale cases in A45572S. The other bays repeat these five
// kinds in different colours, which is inferred, as are most of the goods.
import * as T from 'three'
import { group, relief } from '../kit.ts'
import { ball, blend, clamp, dice, fuse, limb, model, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { galerie } from './layout.ts'

const { bays, pitch, first, x: face, wall } = galerie
const front = face - wall,
  back = front - 3.2,
  mid = pitch / 2,
  // Clear opening of a shop between the black walls behind the piers.
  w = pitch - 2.1,
  h = 4.12,
  lacquer = 0x232328,
  brass = 0xc9a25a,
  gilt = 0xd8b873
type Part = T.BufferGeometry
// Discs and threads by the hundred, written into one shape. A geometry for each
// would cost ten times the memory while the shops are built.
class Bits {
  private p: number[] = []
  private n: number[] = []
  private c: number[] = []
  private index: number[] = []
  private tone = new T.Color()
  private vertex(at: T.Vector3, out: T.Vector3) {
    this.p.push(at.x, at.y, at.z)
    this.n.push(out.x * 127, out.y * 127, out.z * 127, 0)
    this.c.push(this.tone.r * 255 + 0.5, this.tone.g * 255 + 0.5, this.tone.b * 255 + 0.5, 255)
    return this.p.length / 3 - 1
  }
  /** A flat disc facing `u` cross up, where u is its level axis. */
  disc(at: V3, u: V3, r: number, sides: number, color: number) {
    this.tone.setHex(color)
    const across = new T.Vector3(...u),
      out = across.clone().cross(new T.Vector3(0, 1, 0))
    const start = this.p.length / 3
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides
      const q = new T.Vector3(...at).addScaledVector(across, r * Math.cos(a))
      q.y += r * Math.sin(a)
      this.vertex(q, out)
      if (i > 1) this.index.push(start, start + i - 1, start + i)
    }
  }
  /** A three-sided thread. */
  thread(a: V3, b: V3, r: number, color: number) {
    this.tone.setHex(color)
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const x = to.clone().sub(from).cross(new T.Vector3(0, 0, 1)).normalize(),
      y = new T.Vector3().crossVectors(to.clone().sub(from), x).normalize()
    const start = this.p.length / 3
    for (let i = 0; i < 3; i++) {
      const t = (i * 2 * Math.PI) / 3
      const out = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t))
      this.vertex(from.clone().addScaledVector(out, r), out)
      this.vertex(to.clone().addScaledVector(out, r), out)
      const p = start + 2 * i,
        q = start + 2 * ((i + 1) % 3)
      this.index.push(p, q, q + 1, p, q + 1, p + 1)
    }
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.n), 4, true))
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 4, true))
    g.setIndex(this.index)
    return g
  }
}
const glaze = (...p: Part[]) => {
  const g = fuse(...p)
  g.name = 'glazed front'
  return g
}
// A flat frame: two stiles and a head round an opening.
const frame = (u: number, y: number, d: number, W: number, H: number, t: number, depth: number, c: number, sill = false) => [
  slab(u - W / 2 + t / 2, y, d, t, H, depth, c),
  slab(u + W / 2 - t / 2, y, d, t, H, depth, c),
  slab(u, y + H - t, d, W - 2 * t, t, depth, c),
  ...(sill ? [slab(u, y, d, W - 2 * t, t, depth, c)] : []),
]
// Walls facing inward, with skirting, dado and frieze lines.
function room(tone: number, trim: number, floor: number) {
  const lo = mid - w / 2 - 0.35,
    hi = mid + w / 2 + 0.35,
    a = front - 0.1
  const quad = (p: V3, q: V3, r: V3, s: V3, c: number) =>
    sheet(1, 1, (i, j) => (j ? (i ? r : s) : i ? q : p), c)
  return fuse(
    quad([lo, 0, back], [hi, 0, back], [hi, h, back], [lo, h, back], tone),
    quad([lo, 0, a], [lo, 0, back], [lo, h, back], [lo, h, a], tone),
    quad([hi, 0, back], [hi, 0, a], [hi, h, a], [hi, h, back], tone),
    quad([lo, h, back], [hi, h, back], [hi, h, a], [lo, h, a], 0xe6ddc9),
    quad([lo, 0.006, a], [hi, 0.006, a], [hi, 0.006, back], [lo, 0.006, back], floor),
    slab(mid, 0, back + 0.02, hi - lo, 0.16, 0.04, trim),
    slab(mid, 3.3, back + 0.02, hi - lo, 0.05, 0.04, trim),
    slab(mid, h - 0.14, back + 0.05, hi - lo, 0.14, 0.1, trim),
  )
}
// Small goods, each made once. They stand on y = 0.
const bottle = (r: number, tall: number, c: number, cap: number) =>
  turned([[r, 0], [r, tall * 0.55], [r * 0.45, tall * 0.7], [r * 0.4, tall * 0.8], [r * 0.62, tall * 0.8], [r * 0.62, tall], [0, tall]], 10, (_, y) => (y > tall * 0.79 ? cap : c))
const jar = (r: number, tall: number, c: number, band: number) =>
  turned(
    [[r * 0.5, 0], [r * 0.75, tall * 0.12], [r, tall * 0.45], [r * 0.95, tall * 0.66], [r * 0.55, tall * 0.88], [r * 0.62, tall], [r * 0.5, tall], [r * 0.42, tall * 0.85], [0, tall * 0.8]],
    14,
    (_, y) => (y > tall * 0.4 && y < tall * 0.7 ? band : c),
  )
const dish = (r: number, c: number, rim: number) =>
  turned([[0, 0.012], [r * 0.6, 0.014], [r, 0.04], [r, 0.03], [r * 0.6, 0], [0, 0]], 18, (x, _, z) => (Math.hypot(x, z) > r * 0.8 ? rim : c)).rotateX(1.25)
function stock(seed: number, u: number, y: number, d: number, W: number, colours: number[]) {
  const roll = dice(seed),
    parts: Part[] = []
  for (let at = u - W / 2 + 0.05; at < u + W / 2 - 0.05; ) {
    const c = colours[Math.floor(roll() * colours.length)],
      e = colours[Math.floor(roll() * colours.length)]
    const kind = roll(),
      z = d + (roll() - 0.5) * 0.12
    let g: Part,
      wide: number
    if (kind < 0.32) {
      const r = 0.022 + 0.018 * roll()
      g = bottle(r, 0.13 + 0.12 * roll(), c, brass)
      wide = 2 * r
    } else if (kind < 0.62) {
      const r = 0.05 + 0.045 * roll()
      g = jar(r, 0.13 + 0.17 * roll(), c, e)
      wide = 2 * r
    } else if (kind < 0.8) {
      const r = 0.08 + 0.05 * roll()
      g = dish(r, c, e).translate(0, r * 0.95, 0)
      wide = 2 * r
    } else {
      wide = 0.1 + 0.1 * roll()
      const t = 0.05 + 0.08 * roll()
      g = fuse(slab(0, 0, 0, wide, t, 0.1, c), slab(0, t, 0, wide * 0.7, 0.045, 0.08, e))
    }
    parts.push(g.translate(at + wide / 2, y, z))
    at += wide + 0.02 + 0.07 * roll()
  }
  return parts
}
// Cloth in even folds, hung from a rail.
const drape = (u: number, y: number, d: number, W: number, H: number, c: number, folds = 9, nip = 0) => {
  const dark = new T.Color(c).multiplyScalar(0.45).getHex()
  const at = (a: number, b: number): V3 => {
    const pinch = 1 - nip * Math.exp(-(((b - 0.35) / 0.12) ** 2))
    const f = Math.cos(a * folds * 2 * Math.PI + Math.sin(b * 2.2) * 0.5)
    return [u + (a - 0.5) * W * pinch, y + b * H, d + 0.045 * f * (0.6 + 0.4 * (1 - b))]
  }
  return sheet(folds * 6, 8, at, (_, __, z) => (z < d - 0.02 ? dark : c))
}
const card = (u: number, y: number, d: number, W: number, H: number, lines: number, tilt = 0) => {
  const p = [slab(0, 0, 0, W, H, 0.006, 0xf3ecdb)]
  const roll = dice(Math.round(u * 1000) + lines)
  for (let i = 0; i < lines; i++) {
    const l = W * (0.45 + 0.4 * roll())
    p.push(slab(0, H * (0.84 - (0.7 * i) / lines), 0.004, l, H * (i ? 0.03 : 0.075), 0.002, 0x4a4038))
  }
  const g = fuse(...p)
  g.rotateX(tilt)
  return g.translate(u, y, d)
}
// A shop figure of wax to the waist. The face stays plain.
const bust = (cloth: number, hair: number, hat: number) =>
  model(
    blend(
      0.02,
      ball([0, 0.62, 0.01], 0.085, [0.84, 1.18, 1]),
      limb([0, 0.42, -0.01], [0, 0.56, 0], 0.048, 0.042),
      limb([-0.15, 0.36, -0.01], [0.15, 0.36, -0.01], 0.062),
      limb([0, 0.08, 0], [0, 0.34, 0.01], 0.115, 0.13),
      limb([-0.19, 0.34, -0.01], [-0.21, 0.1, 0.05], 0.045, 0.036),
      limb([0.19, 0.34, -0.01], [0.2, 0.1, 0.06], 0.045, 0.036),
      ball([0, 0.69, -0.015], 0.098, [1, 0.72, 1.08]),
    ),
    [-0.32, 0, -0.22],
    [0.32, 0.82, 0.22],
    26,
    (x, y, z) => (y > 0.655 ? (hat || hair) : y > 0.52 && z < -0.02 ? hair : y > 0.43 || (y > 0.34 && Math.abs(x) < 0.08 && z > 0) ? 0xe2bd9c : cloth),
  )

// Siégel. A pale front with an arch over a dark door, a window beside it with a
// seated figure, busts on two blocks and a row of dentils above.
function siegel() {
  const stone = 0xd9cfba,
    shade = 0x6d716c,
    d = front - 0.12
  const parts: Part[] = []
  // The front is cut from one sheet, with the arch and window left open.
  const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([a, b]) => new T.Vector2(a, b)))
  const arch = new T.Path()
  arch.moveTo(-1.45, 0.0)
  arch.lineTo(-0.05, 0.0)
  arch.lineTo(-0.05, 2.5)
  arch.absarc(-0.75, 2.5, 0.7, 0, Math.PI, false)
  arch.lineTo(-1.45, 0)
  const hole = new T.Path([[0.35, 0.85], [1.65, 0.85], [1.65, 2.75], [0.35, 2.75]].map(([a, b]) => new T.Vector2(a, b)))
  s.holes.push(arch, hole)
  parts.push(painted(new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false, curveSegments: 20 }).toNonIndexed().translate(mid, 0, d - 0.12), stone))
  const u = mid - 0.75
  // Tympanum set back, then the door under its lintel.
  parts.push(painted(new T.CircleGeometry(0.7, 24, 0, Math.PI).translate(u, 2.5, d - 0.1), shade))
  parts.push(slab(u, 2.12, d - 0.1, 1.4, 0.38, 0.03, shade), slab(u - 0.62, 1.98, d + 0.02, 0.16, 0.2, 0.3, 0xe5dcc8), slab(u + 0.62, 1.98, d + 0.02, 0.16, 0.2, 0.3, 0xe5dcc8))
  parts.push(slab(u - 0.6, 0, d - 0.02, 0.12, 1.98, 0.2, 0x575a57), slab(u + 0.6, 0, d - 0.02, 0.12, 1.98, 0.2, 0x575a57))
  for (let i = 0; i < 24; i++) parts.push(slab(mid - w / 2 + 0.08 + (i * (w - 0.16)) / 23, h - 0.52, d + 0.15, 0.085, 0.13, 0.08, 0xe5dcc8))
  parts.push(slab(mid, h - 0.38, d + 0.16, w, 0.05, 0.1, 0xe5dcc8))
  // Window: a figure at a table before folded pale curtains.
  const v = mid + 1
  parts.push(...frame(v, 0.85, d + 0.13, 1.34, 1.94, 0.05, 0.05, brass, true))
  parts.push(slab(v, 0.55, d - 0.5, 1.5, 0.32, 0.9, 0x8b7f6a))
  parts.push(drape(v - 0.42, 0.86, d - 0.62, 0.5, 1.95, 0xd8c7a8, 6), drape(v + 0.45, 0.86, d - 0.62, 0.45, 1.95, 0xd8c7a8, 5))
  parts.push(bust(0x7c5968, 0x4c3324, 0).translate(v + 0.02, 0.9, d - 0.34))
  parts.push(slab(v, 0.88, d - 0.14, 1.1, 0.03, 0.22, 0xb89a62), ...stock(713, v, 0.91, d - 0.12, 0.95, [0xf0e6d2, 0xc7a3a0, 0x6b7f86]))
  // Two blocks with busts either side of the door.
  for (const [x, c, hat] of [[-1.66, 0x3d4a5c, 0], [0.14, 0xa86a52, 0x5a2a2a]]) {
    parts.push(slab(mid + x, 0, front + 0.14, 0.34, 1.02, 0.3, 0xe5dcc8), slab(mid + x, 1.02, front + 0.14, 0.38, 0.05, 0.34, stone))
    parts.push(bust(c, 0x54382a, hat).scale(0.8, 0.8, 0.8).translate(mid + x, 1.07, front + 0.14))
  }
  return fuse(...parts)
}
function siegelDoor() {
  const d = front - 0.2,
    u = mid - 0.75
  const parts = [slab(u, 0, d, 1.1, 2.0, 0.05, 0x201d20)]
  // Octagonal grille.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8,
      b = a + Math.PI / 4,
      m = (a + b) / 2,
      r = 0.36
    const g = slab(0, -0.012, 0.035, 2 * r * Math.sin(Math.PI / 8), 0.024, 0.02, brass)
    g.rotateZ(m + Math.PI / 2)
    parts.push(g.translate(u + r * Math.cos(Math.PI / 8) * Math.cos(m), 1.35 + r * Math.cos(Math.PI / 8) * Math.sin(m), d))
  }
  for (const e of [-0.2, -0.1, 0, 0.1, 0.2]) {
    parts.push(slab(u + e, 1.02 + Math.max(0, Math.abs(e) - 0.13), d + 0.035, 0.012, 0.66 - 2 * Math.max(0, Math.abs(e) - 0.13), 0.014, brass))
    parts.push(slab(u, 1.35 + e - 0.006, d + 0.037, 0.66 - 2 * Math.max(0, Math.abs(e) - 0.13), 0.012, 0.014, brass))
  }
  return glaze(...parts)
}
// The portal steps back three times. Each frame is edged in gold, crossed by a
// dark band, and papered with small plants above and below it.
function portal(ground: number, sprig: number) {
  const parts: Part[] = [],
    bits = new Bits()
  const steps = [[w, h, front - 0.1], [w - 0.95, h - 0.42, front - 0.75], [w - 1.95, h - 0.95, front - 1.35]]
  steps.forEach(([W, H, d], i) => {
    const next = steps[i + 1] ?? [W - 0.8, H - 0.5, d - 0.5]
    const t = (W - next[0]) / 2,
      over = H - next[1]
    for (const s of [-1, 1]) {
      const u = mid + s * (W / 2 - t / 2)
      parts.push(slab(u, 0, d, t, H, 0.05, ground))
      parts.push(slab(u, 1.92, d + 0.012, t, 0.36, 0.05, 0x1d1a1c))
      for (const y of [1.88, 2.28]) parts.push(slab(u, y, d + 0.02, t, 0.035, 0.05, gilt))
      const inner = mid + s * (W / 2 - t)
      parts.push(slab(inner + s * 0.016, 0, d + 0.02, 0.032, H - over, 0.055, gilt), slab(inner + s * 0.075, 0, d + 0.012, 0.018, H - over + 0.06, 0.055, gilt))
      // Reveal back to the next frame.
      parts.push(slab(inner, 0, (d + next[2]) / 2, 0.02, H - over, d - next[2], new T.Color(ground).multiplyScalar(0.8).getHex()))
      // The reveal carries the band on, with a gilt panel above it and below.
      {
        const deep = d - next[2],
          zc = (d + next[2]) / 2,
          x = inner - s * 0.012,
          top = H - over
        parts.push(slab(x, 1.92, zc, 0.012, 0.36, deep, 0x1d1a1c))
        for (const y of [1.88, 2.28]) parts.push(slab(x - s * 0.004, y, zc, 0.02, 0.035, deep, gilt))
        for (const [y, tall] of [[0.2, 1.55], [2.44, top - 2.56]]) {
          const wide = deep - 0.16
          for (const e of [-1, 1]) parts.push(slab(x, y, zc + (e * wide) / 2, 0.016, tall, 0.018, gilt))
          for (const e of [0, 1]) parts.push(slab(x, y + e * (tall - 0.018), zc, 0.016, 0.018, wide, gilt))
          // Trailing plants up the middle, their stems a little out of true.
          for (let q = 0, n = Math.floor(tall / 0.15); q < n; q++) {
            const r = 0.03 + 0.016 * Math.sin(q * 5.3 + i)
            for (let m = 0; m < 5; m++) {
              const b = m * 1.257 + q
              bits.disc(
                [x - s * (0.0075 + 0.001 * m), y + 0.1 + q * 0.15 + r * 0.7 * Math.sin(b), zc + 0.09 * Math.sin(q * 2.1 + s) + r * 0.7 * Math.cos(b)],
                [0, 0, s],
                r * 0.5,
                7,
                m % 2 ? sprig : 0x6d5a42,
              )
            }
          }
        }
      }
      // Roundels up a narrow strip above the band, and larger ones in an arched
      // panel below it. A47099; their petals are inferred.
      const z = d + 0.027
      const disc = (r: number, x: number, y: number, k: number, c: number, sides = 9) =>
        bits.disc([x, y, z + k * 0.0012], [1, 0, 0], r, sides, c)
      const muted = new T.Color(sprig).lerp(new T.Color(ground), 0.25).getHex(),
        umber = new T.Color(0x6d5a42).lerp(new T.Color(ground), 0.2).getHex()
      const roundel = (x: number, y: number, r: number) => {
        const n = r > 0.08 ? 9 : 6
        for (let m = 0; m < n; m++) {
          const a = (m * 2 * Math.PI) / n + y
          disc(r * 0.36, x + r * 0.68 * Math.cos(a), y + r * 0.68 * Math.sin(a), 2, m % 2 ? muted : umber)
        }
        disc(r * 0.5, x, y, 3, ground, 14)
        disc(r * 0.34, x, y, 4, umber, 12)
        disc(r * 0.14, x, y, 5, gilt, 8)
      }
      const clearWide = Math.min(0.34, t - 0.2)
      if (clearWide > 0.1) {
        const pale = new T.Color(ground).lerp(new T.Color(0xf3ecdb), 0.5).getHex()
        for (const e of [-1, 1]) for (const g of [0, 0.03]) parts.push(slab(u + e * (clearWide * 0.42 + g), 2.4, d + 0.026, 0.009, H - 2.52, 0.004, umber))
        for (let y = 2.5; y < H - 0.14; y += 0.17) {
          roundel(u, y, 0.055)
          parts.push(slab(u, y + 0.055, d + 0.026, 0.008, 0.06, 0.004, muted))
        }
        parts.push(slab(u, 0.16, d + 0.024, clearWide, 1.45, 0.004, pale))
        parts.push(painted(new T.CircleGeometry(clearWide / 2, 16, 0, Math.PI).translate(u, 1.61, d + 0.026), pale))
        for (const [k, y] of [0.36, 0.74, 1.12, 1.5].entries()) {
          roundel(u + (k % 2 ? 0.03 : -0.03), y, clearWide * 0.36)
          for (const e of [-1, 1]) disc(0.028, u + e * clearWide * 0.34, y + 0.19, 1, muted, 6)
        }
      }
    }
    parts.push(slab(mid, H - over, d, W - 2 * t, over, 0.05, ground))
    parts.push(slab(mid, H - over, d + 0.02, W - 2 * t, 0.032, 0.055, gilt), slab(mid, H - over + 0.066, d + 0.012, W - 2 * t, 0.018, 0.055, gilt))
    parts.push(slab(mid, H - over - 0.01, (d + next[2]) / 2, W - 2 * t, 0.02, d - next[2], 0xe9e0cc))
    // Coffers under each head.
    for (let e = 0; e <= 8; e++) parts.push(slab(mid + (e / 8 - 0.5) * (W - 2 * t - 0.03), H - over - 0.026, (d + next[2]) / 2, 0.02, 0.02, d - next[2], gilt))
    for (const e of [0.04, 0.5, 0.96]) parts.push(slab(mid, H - over - 0.024, next[2] + e * (d - next[2]), W - 2 * t, 0.018, 0.02, gilt))
  })
  // The last step holds a dark glazed door, crossed by the same band.
  {
    const [W, H, d] = [w - 2.75, h - 1.45, front - 1.85]
    parts.push(...frame(mid, 0, d, W, H, 0.09, 0.06, 0x3a2f28), slab(mid, 1.92, d + 0.01, W, 0.36, 0.05, 0x1d1a1c), slab(mid, 1.86, d + 0.02, W, 0.04, 0.05, gilt), slab(mid, 2.28, d + 0.02, W, 0.04, 0.05, gilt), slab(mid, 0.05, d, W - 0.1, 0.55, 0.05, 0x3a2f28), slab(mid, 0.6, d, 0.05, 1.3, 0.05, 0x3a2f28))
  }
  // Behind its glass the plate is nearly black, with pale vessels on a shelf.
  {
    const W = w - 2.95,
      d = front - 2.28
    parts.push(slab(mid, 0.6, d, W, h - 2.05, 0.02, 0x17191a))
    for (const [y, tall] of [[0.72, 0.3], [1.32, 0.2], [2.42, 0.26]]) {
      parts.push(slab(mid, y - 0.02, d + 0.15, W, 0.016, 0.26, 0x5d6260))
      for (let q = 0; q < 5; q++) {
        const r = 0.045 + 0.02 * Math.abs(Math.sin(q * 3.7 + y * 5))
        parts.push(jar(r, tall * (0.6 + 0.4 * Math.abs(Math.cos(q * 2.3 + y))), [0xcfcdc2, 0xa9b0ad, 0xd8d0b8][q % 3], [0x8f9794, 0xb9b39f][q % 2]).translate(mid + (q / 4 - 0.5) * W * 0.78, y, d + 0.15 + 0.04 * Math.sin(q * 4)))
      }
    }
  }
  parts.push(bits.build())
  // Inside, past the last frame: a counter with goods and a lit back wall.
  parts.push(slab(mid + 0.1, 0, back + 0.75, 1.5, 0.92, 0.45, 0x5a3a28), slab(mid + 0.1, 0.92, back + 0.75, 1.56, 0.035, 0.5, 0xd9cfba))
  parts.push(...stock(ground & 1023, mid + 0.1, 0.955, back + 0.78, 1.3, [sprig, gilt, 0xf0e6d2, 0x9a4a3a]))
  for (const y of [1.5, 1.95, 2.4]) parts.push(slab(mid, y, back + 0.14, 2.6, 0.03, 0.26, 0xb08c55), ...stock((ground & 511) + y * 100, mid, y + 0.03, back + 0.14, 2.4, [sprig, 0xe9d9b0, 0x7d3a30, 0x3f5c66]))
  return fuse(...parts)
}
// Dark joinery: a door with six small panes over one tall one, and beside it a
// broad window whose sill carries stepped stands. A white board fills the head.
function glazedFront() {
  const c = 0x2a2220,
    d = front - 0.1
  const parts: Part[] = []
  const lights = 2.66
  parts.push(slab(mid - w / 2 + 0.04, 0, d, 0.08, h, 0.12, c), slab(mid + w / 2 - 0.04, 0, d, 0.08, h, 0.12, c), slab(mid, lights, d, w, 0.09, 0.12, c), slab(mid, h - 0.07, d, w, 0.07, 0.12, c))
  const door = mid + w / 2 - 0.6
  parts.push(slab(door - 0.56, 0, d, 0.09, lights, 0.12, c))
  parts.push(...frame(door, 0.02, d - 0.02, 1.0, lights - 0.04, 0.1, 0.06, c, true), slab(door, 0.1, d - 0.02, 0.8, 0.55, 0.04, c), slab(door, 1.86, d - 0.02, 0.82, 0.05, 0.05, c), slab(door, 2.2, d - 0.02, 0.82, 0.028, 0.04, c))
  for (const e of [-0.135, 0.135]) parts.push(slab(door + e, 1.9, d - 0.02, 0.028, 0.66, 0.04, c))
  parts.push(slab(door - 0.4, 1.02, d + 0.04, 0.025, 0.28, 0.03, brass))
  const u = mid - 0.57,
    W = w - 1.3
  parts.push(slab(u, 0, d, W, 0.62, 0.1, c), slab(u, 0.62, d + 0.03, W, 0.05, 0.16, c))
  for (const e of [-W / 2 + 0.02, W / 2 - 0.02]) parts.push(slab(u + e, 0.6, d, 0.05, lights - 0.6, 0.08, c))
  return glaze(...parts)
}
function glazedGoods(seed: number, cloth: number) {
  const u = mid - 0.57,
    W = w - 1.45,
    d = front - 0.2
  const parts: Part[] = [slab(u, 0.6, d - 0.4, W, 0.05, 0.75, 0xcbb994)]
  for (const [i, [y, z]] of [[0.65, -0.18], [0.86, -0.36], [1.08, -0.54]].entries()) {
    if (i) parts.push(slab(u, 0.65, d + z, W * 0.94, y - 0.65, 0.2, 0xdccfae))
    parts.push(...stock(seed + i, u, y, d + z, W * 0.9, [cloth, 0xf0e6d2, 0xc99a5a, 0x35505c, 0xa8584a]))
  }
  // Lengths of stuff thrown over a rail behind.
  parts.push(slab(u, 2.3, d - 0.72, W, 0.025, 0.025, brass))
  const roll = dice(seed)
  for (let i = 0; i < 5; i++) {
    const c = [cloth, 0xe0cda0, 0x8d4b3c, 0x57707a, 0xd9b9a0][i]
    const l = 0.7 + 0.6 * roll()
    parts.push(drape(u - W / 2 + (W * (i + 0.5)) / 5, 2.32 - l, d - 0.72, W / 5.6, l, c, 3))
  }
  parts.push(card(u + W * 0.3, 0.68, d + 0.02, 0.24, 0.17, 3, -0.3))
  // The white board overhead, crossed by one raking batten.
  const y = 2.75,
    H = h - y - 0.07
  parts.push(slab(mid, y, front - 0.1, w - 0.16, H, 0.04, 0xe9e3d5))
  const l = Math.hypot(1.7, H)
  parts.push(slab(0, -l / 2, 0, 0.035, l, 0.02, 0x3a3028).rotateZ(-Math.atan2(1.7, H) * -1).translate(mid + w / 2 - 0.95, y + H / 2, front - 0.07))
  // Faint scrolls drawn on the board to the right of it. A47099.
  for (const [a, b, r, from, turn] of [[-0.3, 0.98, 0.2, 0, 4.4], [-0.13, 0.62, 0.15, 1.6, 4.2], [-0.42, 0.72, 0.11, 3, 4.6], [-0.17, 0.33, 0.1, 0.6, 4]])
    parts.push(painted(new T.TorusGeometry(r, 0.011, 4, 26, turn).rotateZ(from).toNonIndexed().translate(mid + w / 2 + a, y + b, front - 0.078), 0xa3916f), painted(new T.TorusGeometry(r * 0.55, 0.008, 4, 20, turn).rotateZ(from + 0.7).toNonIndexed().translate(mid + w / 2 + a, y + b, front - 0.078), 0xb09e7c))
  return fuse(...parts)
}
// Heavy curtains drawn back to either side, gilt rail and two vases on stands.
function curtained(c: number, vase: number, band: number) {
  const d = front - 0.24
  const parts: Part[] = []
  for (const s of [-1, 1]) {
    parts.push(drape(mid + s * (w / 2 - 0.48), 0.02, d, 0.98, h - 0.3, c, 8, 0.35))
    parts.push(slab(mid + s * (w / 2 - 0.48), 1.36, d + 0.02, 0.62, 0.05, 0.14, gilt))
    parts.push(slab(mid + s * 0.78, 0, d - 0.85, 0.42, 0.96, 0.42, 0xd9cfba), slab(mid + s * 0.78, 0.96, d - 0.85, 0.48, 0.04, 0.48, 0xbfae88))
    parts.push(jar(0.17, 0.5, vase, band).translate(mid + s * 0.78, 1, d - 0.85))
  }
  // A shallow pelmet of the same stuff, gathered in swags.
  parts.push(
    sheet(
      60,
      4,
      (u, v) => [
        mid + (u - 0.5) * (w - 0.04),
        h - 0.02 - (1 - v) * (0.3 + 0.16 * Math.abs(Math.sin(u * Math.PI * 4))),
        d + 0.12 + 0.03 * Math.cos(u * 120) * (1 - v),
      ],
      (_, y) => (y < h - 0.42 ? gilt : c),
    ),
  )
  parts.push(slab(mid, 0, back + 0.55, 1.9, 0.78, 0.6, 0x4a2f22), slab(mid, 0.78, back + 0.55, 1.98, 0.04, 0.66, 0x6d4a30), ...stock(c & 1023, mid, 0.82, back + 0.55, 1.6, [vase, band, gilt, 0xf0e6d2]))
  // A tall mirror on the back wall.
  parts.push(...frame(mid, 1.05, back + 0.05, 1.5, 2.1, 0.07, 0.06, gilt, true), slab(mid, 1.12, back + 0.03, 1.36, 1.96, 0.02, 0x8f9694))
  return fuse(...parts)
}
// Three tall lights with goods on glass shelves.
function shelved(c: number) {
  const d = front - 0.1
  const parts: Part[] = [slab(mid, 0, d, w, 0.55, 0.14, c), slab(mid, 3.35, d, w, h - 3.35, 0.14, c)]
  for (const e of [-1.5, -0.5, 0.5, 1.5]) parts.push(slab(mid + (e * w) / 3.12, 0.55, d, 0.13, 2.8, 0.14, c))
  for (const e of [-1, 0, 1]) parts.push(...frame(mid + (e * w) / 3.12, 0.55, d + 0.05, w / 3.12 - 0.13, 2.8, 0.03, 0.08, gilt, true))
  parts.push(slab(mid, 3.6, d + 0.08, w * 0.72, 0.28, 0.02, 0x1d1a1c), slab(mid, 3.58, d + 0.075, w * 0.74, 0.32, 0.02, gilt))
  return fuse(...parts)
}
function shelves(seed: number, colours: number[]) {
  const d = front - 0.45,
    parts: Part[] = [slab(mid, 0.5, d, w - 0.1, 0.06, 0.56, 0xd9cfba), slab(mid, 0.5, d - 0.36, w - 0.1, 2.9, 0.03, 0xe6d8b8)]
  for (const e of [-1, 0, 1])
    for (const [i, y] of [0.56, 1.12, 1.66, 2.2, 2.7].entries()) {
      const u = mid + (e * w) / 3.12,
        W = w / 3.12 - 0.2
      if (i) parts.push(slab(u, y - 0.014, d, W + 0.06, 0.014, 0.34, 0x9fb0ab))
      parts.push(...stock(seed + i * 7 + e * 31, u, y, d + 0.02, W, colours))
    }
  return fuse(...parts)
}
type Kind = 'siegel' | 'portal' | 'door' | 'curtain' | 'shelf'
// From the north. Bays 13 to 15 are read from A47099, bay 3 from A45587S.
const row: [Kind, number, number][] = [
  ['shelf', 0xcfc3a6, 0],
  ['curtain', 0x6d2f36, 1],
  ['door', 0x3c5a66, 2],
  ['curtain', 0x3d5a40, 0],
  ['shelf', 0x3a4a48, 1],
  ['portal', 0xc9b48c, 0],
  ['door', 0x9a4a3a, 0],
  ['curtain', 0xa07a3c, 2],
  ['shelf', 0xb9a27c, 2],
  ['door', 0x6b4f78, 1],
  ['portal', 0xb7a9a0, 1],
  ['curtain', 0x35505c, 1],
  ['shelf', 0xd5c9b0, 1],
  ['siegel', 0, 0],
  ['portal', 0xd0c19e, 2],
  ['door', 0x55704a, 2],
  ['curtain', 0x7a3b2c, 0],
  ['shelf', 0x4c3a30, 0],
  ['door', 0x8c5a30, 1],
  ['curtain', 0x4a4f74, 2],
  ['shelf', 0xc7bda5, 2],
]
const papers = [0xcdbf9f, 0xb9a98c, 0xa9ab98],
  sprigs = [0x5f7350, 0x46656d, 0x8a6a3a],
  sets = [
    [0xf0e6d2, 0x35505c, 0xc99a5a, 0xa8584a],
    [0x7f9f98, 0xe9d9b0, 0x3a2f3a, 0xd0a15a],
    [0xc9b9d0, 0x6f8f5a, 0xf3ecdb, 0x9a4a3a],
  ]
// Walls behind the piers, with a glass case let into every one.
// Lid or floor of a case. It follows the splayed pane at the south end.
function tray(y: number, thick: number, inset: number, color: number) {
  const { half, depth } = galerie.case
  const s = new T.Shape(
    [
      [-half + inset, 0],
      [-half + inset, depth - inset],
      [half - 0.28 - 0.4 * inset, depth - inset],
      [half - 1.6 * inset, 0],
    ].map(([u, d]) => new T.Vector2(u, -d)),
  )
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, front)
  return painted(g, color)
}
function backing() {
  const c = galerie.case
  const parts: Part[] = []
  const lo = 1.22,
    hi = 3.06
  const a = front - 0.1
  parts.push(slab(0, 0, a, 2.1, lo, 0.2, lacquer), slab(0, hi, a, 2.1, h + 0.06 - hi, 0.2, lacquer))
  for (const s of [-1, 1]) parts.push(slab(s * (c.half + (1.05 - c.half) / 2), lo, a, 1.05 - c.half, hi - lo, 0.2, lacquer))
  // Projecting shell of the case.
  parts.push(tray(lo - 0.03, 0.03, 0.01, lacquer), tray(hi, 0.02, 0.01, lacquer))
  // Paired beads down the wall above the case.
  for (const u of [-0.62, -0.57, 0.6, 0.65]) parts.push(slab(u, hi + 0.12, front + 0.006, 0.016, h - hi - 0.16, 0.012, 0x3c3e45))
  return glaze(...parts)
}
function caseTrim() {
  const { half, depth } = galerie.case,
    lo = 1.22,
    H = 1.84
  // The front pane stops short of the south end, where a second pane splays
  // back to the wall. Every edge is a thin gilt angle.
  const parts: Part[] = []
  const f = front + depth - 0.012,
    bend = half - 0.28
  const rod = (a: V3, b: V3) => {
    const g = new T.BoxGeometry(0.028, 0.028, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
    const m = new T.Matrix4().lookAt(new T.Vector3(...a), new T.Vector3(...b), Math.abs(b[1] - a[1]) > 0.5 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    parts.push(painted(g.applyMatrix4(m), 0xf0ead8))
  }
  for (const y of [lo + 0.011, lo + H - 0.011]) {
    rod([-half, y, f], [bend, y, f])
    rod([bend, y, f], [half, y, front])
    rod([-half, y, front], [-half, y, f])
  }
  for (const [u, z] of [[-half, f], [bend, f], [half, front + 0.01], [-half, front + 0.01]]) rod([u, lo, z], [u, lo + H, z])
  // Lining.
  parts.push(slab(0, lo, front - 0.17, 2 * half, H, 0.02, 0xf6f1e4))
  for (const s of [-1, 1]) parts.push(slab(s * (half - 0.005), lo, front - 0.08, 0.01, H, 0.18, 0xeee7d6))
  parts.push(tray(lo, 0.02, 0.02, 0xd9cfba), tray(lo + H - 0.02, 0.02, 0.02, 0x8d877a))
  return fuse(...parts)
}
function caseGoods(kind: number) {
  const lo = 1.24,
    parts: Part[] = [],
    roll = dice(470 + kind)
  const z = front + 0.04
  if (kind === 0) {
    // Pale threads fanned from one point high in the long pane, over a dark
    // hill of stuff, with two cards.
    const threads = new Bits()
    for (let i = 0; i < 150; i++) {
      const t = clamp((i + 1.6 * (roll() - 0.5)) / 149),
        side = t < 0.34
      const a: V3 = [0.25 + 0.05 * roll(), lo + 1.77, z + 0.06 + 0.08 * roll()]
      const b: V3 = side
        ? [-0.695, lo + 1.76 - 1.72 * (t / 0.34) ** 0.8 + 0.03 * roll(), z + 0.14]
        : [-0.66 + 1.22 * ((t - 0.34) / 0.66), lo + 0.03, z + 0.17 - (t > 0.85 ? 0.14 : 0)]
      threads.thread(a, b, 0.0024, [0xa9aba7, 0x9c9b92, 0xb9bab5][i % 3])
    }
    parts.push(threads.build())
    // The pane is dark behind them, as if the case were hung with a deep cloth.
    parts.push(slab(0, lo - 0.01, front - 0.15, 1.385, 1.8, 0.01, (_, y) => (y > lo + 1.2 ? 0x8d9294 : y > lo + 0.3 ? 0x70767a : 0x84857f)))
    for (const s of [-1, 1]) parts.push(slab(s * 0.686, lo - 0.01, front - 0.05, 0.008, 1.8, 0.2, 0x8a8d8a))
    parts.push(
      sheet(16, 8, (u, v) => {
        const p = 1.1 * Math.exp(-(((u - 0.55) / 0.27) ** 2)) + 0.06 * Math.sin(u * 40) * (1 - v)
        return [-0.62 + 1.2 * u, lo + p * v, z - 0.14 + 0.05 * Math.sin(u * 22) * (1 - v)]
      }, (_, y) => (y > lo + 0.6 ? 0x262a25 : 0x3a3b33)),
    )
    parts.push(card(0.2, lo + 0.02, z + 0.12, 0.3, 0.24, 5, -0.16), card(0.32, lo + 0.68, z + 0.02, 0.2, 0.15, 3))
  } else if (kind === 1) {
    // A white board with a ledge, a pale fringed cloth hung from it and a dark
    // picture standing below, with a few pots before it. A47099.
    parts.push(slab(0, lo, z - 0.13, 1.38, 1.8, 0.012, 0xd9d8d0), slab(0, lo + 1.58, z - 0.06, 1.38, 0.2, 0.12, 0x3a302a))
    for (const [y, tall] of [[1.26, 0.05], [1.21, 0.022]]) parts.push(slab(0, lo + y, z - 0.09, 1.34, tall, 0.07, tall > 0.03 ? 0xe9e7de : 0x6b655c))
    parts.push(
      sheet(90, 10, (u, v) => {
        const f = 0.014 * Math.sin(u * 71 + 1.5 * Math.sin(u * 13)) * (1.2 - v) + 0.007 * Math.sin(u * 163)
        return [-0.6 + 1.2 * u, lo + 0.62 + 0.59 * v - 0.02 * Math.sin(u * 47) * (1 - v), z - 0.07 + f]
      }, (x, y, d) => (Math.sin(x * 210) > 0.75 && y < lo + 1.05 ? 0xa3a29a : d > z - 0.07 ? 0xe6e4db : 0xbfbdb2)),
    )
    parts.push(slab(-0.12, lo + 0.02, z - 0.06, 0.94, 0.6, 0.03, 0x8a7a5c))
    // The picture itself cannot be read: only its dark mottled tone.
    parts.push(
      sheet(40, 26, (u, v) => [-0.56 + 0.88 * u, lo + 0.05 + 0.54 * v, z - 0.042], (x, y) => {
        const q = Math.sin(x * 31 + 3 * Math.sin(y * 17)) * Math.sin(y * 37 + 2 * Math.sin(x * 23))
        return q > 0.35 ? 0x56544a : q > -0.2 ? 0x403f38 : 0x2c2d2a
      }),
    )
    parts.push(...stock(33, -0.02, lo, z + 0.07, 0.8, sets[1]))
  } else if (kind === 2) {
    // Printed squares pinned in a cascade, gloves and a card.
    for (const [i, [u, y, r]] of [[-0.35, 1.05, 0.12], [0.02, 0.85, -0.2], [0.34, 1.12, 0.3], [-0.2, 0.42, 0.42], [0.3, 0.38, -0.1]].entries()) {
      const a = [0xb5503c, 0x2f4d5a, 0xd9b25a, 0x5d6f4a, 0x8a4a63][i]
      const g = sheet(18, 14, (p, q) => {
        const f = 0.02 * Math.sin(p * 17 + i) * (1 - q)
        return [(p - 0.5) * 0.5 * (1 - 0.25 * q), (q - 0.5) * 0.52, f]
      }, (x, y) => {
        const e = Math.max(Math.abs(x) / 0.25, Math.abs(y) / 0.26)
        return e > 0.8 ? 0xf0e6d2 : Math.sin(x * 42 + i) * Math.sin(y * 42) > 0.25 ? 0xe9d9b0 : a
      })
      g.rotateZ(r)
      parts.push(g.translate(u, lo + y, z - 0.12 + 0.03 * i))
    }
    parts.push(card(0.05, lo + 0.02, z + 0.12, 0.26, 0.18, 4, -0.25))
  } else {
    // Figures, jars and a dish on stepped blocks.
    for (const [u, y] of [[-0.42, 0.18], [0, 0.42], [0.4, 0.12]]) parts.push(slab(u, lo, z, 0.36, y, 0.26, 0xcdbf9f), ...stock(Math.round(90 + u * 50), u, lo + y, z, 0.32, sets[kind % 3]))
    parts.push(bust(0x6b7f86, 0x3a2a22, 0x9a4a3a).scale(0.75, 0.75, 0.75).translate(0, lo + 0.62, z - 0.02))
    parts.push(card(-0.42, lo + 0.75, z - 0.12, 0.28, 0.36, 5))
  }
  return fuse(...parts)
}
const white = 0xffffff
export function cases(levels: number[]) {
  for (let i = 0; i <= bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-backing', backing, 0, 0, 0, 1, 1, 1, white)
      relief('galerie-case', caseTrim, 0, 0, 0, 1, 1, 1, white)
      // Piers 13 to 16 as photographed; the pier beside the camera has threads.
      const kind = i === 16 ? 0 : i === 15 ? 1 : (i * 7 + 2) % 4
      relief('galerie-goods-' + kind, () => caseGoods(kind), 0, 0, 0, 1, 1, 1, white)
    })
}
export function fronts(levels: number[]) {
  for (const [i, [kind, tone, k]] of row.entries())
    group(face, levels[i], first + i * pitch, 90, () => {
      const put = (key: string, make: () => Part) => relief('galerie-' + key, make, 0, 0, 0, 1, 1, 1, white)
      put('room-' + k, () => room(papers[k], [0x7a6248, 0x4a3a34, 0x8f7a52][k], [0x8a7258, 0x6f5a48, 0x9a8a70][k]))
      if (kind === 'siegel') {
        put('siegel', siegel)
        put('siegel-door', siegelDoor)
      } else if (kind === 'portal') put('portal-' + k, () => portal(tone, sprigs[k]))
      else if (kind === 'door') {
        put('door', glazedFront)
        put('door-goods-' + k, () => glazedGoods(200 + k * 17, tone))
      } else if (kind === 'curtain') put('curtain-' + i, () => curtained(tone, sets[k][0], sets[k][1]))
      else {
        put('shelf-' + i, () => shelved(tone))
        put('shelf-goods-' + k, () => shelves(300 + k * 41, sets[k]))
      }
    })
}
// Every sheet of glass in one draw. It adds the reflected sky and garden to
// what stands behind it, and takes a tenth of the light away.
export function panes(levels: number[]) {
  const list: T.Matrix4[] = []
  const pane = (i: number, u: number, y: number, d: number, W: number, H: number, turn = 0) =>
    list.push(
      new T.Matrix4()
        .makeRotationY(-Math.PI / 2)
        .setPosition(face, levels[i], first + i * pitch)
        .multiply(new T.Matrix4().makeRotationY(turn).setPosition(u, y + H / 2, d))
        .multiply(new T.Matrix4().makeScale(W, H, 1)),
    )
  const { half, depth } = galerie.case,
    bend = half - 0.28
  for (let i = 0; i <= bays; i++) {
    pane(i, (bend - half) / 2, 1.23, front + depth - 0.012, bend + half, 1.82)
    pane(i, (bend + half) / 2, 1.23, front + depth / 2 - 0.006, Math.hypot(half - bend, depth), 1.82, Math.atan2(depth, half - bend))
  }
  for (const [i, [kind]] of row.entries()) {
    if (kind === 'siegel') pane(i, mid + 1, 0.87, front + 0.0, 1.3, 1.88)
    if (kind === 'door') {
      pane(i, mid - 0.57, 0.66, front - 0.1, w - 1.34, 2.0)
      pane(i, mid + w / 2 - 0.6, 0.65, front - 0.12, 0.8, 1.95)
    }
    if (kind === 'shelf') for (const e of [-1, 0, 1]) pane(i, mid + (e * w) / 3.12, 0.57, front - 0.06, w / 3.12 - 0.17, 2.76)
  }
  const material = new T.MeshStandardMaterial({ color: 0x868d92, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false })
  material.blending = T.CustomBlending
  material.blendSrc = T.OneFactor
  material.blendDst = T.OneMinusSrcAlphaFactor
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, list.length)
  list.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Galerie des boutiques · glass'
  mesh.userData.customFinish = true
  mesh.computeBoundingSphere()
  return mesh
}

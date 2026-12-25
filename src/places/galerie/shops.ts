// Shop fronts and glass cases under the arcade, and the rooms behind them.
// Three fronts are legible in A47099: Siégel's arch, the stepped portal beside
// it, and the glazed door under a white board. The green curtains are in
// A45587S, and a second white board and the pale cases in A45572S. The other bays
// repeat those fronts. Every other opening in the plates is dark, so behind the
// glass there is a dark room or a drawn curtain and nothing else.
import * as T from 'three'
import { group, relief } from '../../kit/kit.ts'
import {
  ball,
  blend,
  clamp,
  dice,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
  type V3,
} from '../../kit/southKit.ts'
import { galerie } from './layout.ts'
import { threadMesh, type Thread } from './threads.ts'

const { bays, pitch, first, x: face, wall } = galerie
const front = face - wall,
  back = front - 3.2,
  mid = pitch / 2,
  // Clear opening of a shop between the black walls behind the piers.
  w = pitch - 2.1,
  h = 4.12,
  lacquer = 0x232328,
  linen = 0xd8c7a8,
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
const frame = (
  u: number,
  y: number,
  d: number,
  W: number,
  H: number,
  t: number,
  depth: number,
  c: number,
  sill = false,
) => [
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
const jar = (r: number, tall: number, c: number, band: number) =>
  turned(
    [
      [r * 0.5, 0],
      [r * 0.75, tall * 0.12],
      [r, tall * 0.45],
      [r * 0.95, tall * 0.66],
      [r * 0.55, tall * 0.88],
      [r * 0.62, tall],
      [r * 0.5, tall],
      [r * 0.42, tall * 0.85],
      [0, tall * 0.8],
    ],
    14,
    (_, y) => (y > tall * 0.4 && y < tall * 0.7 ? band : c),
  )
const dish = (r: number, c: number, rim: number) =>
  turned(
    [
      [0, 0.012],
      [r * 0.6, 0.014],
      [r, 0.04],
      [r, 0.03],
      [r * 0.6, 0],
      [0, 0],
    ],
    18,
    (x, _, z) => (Math.hypot(x, z) > r * 0.8 ? rim : c),
  ).rotateX(1.25)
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
// Siégel. A pale front with an arch over a dark door, corbels at its lintel and a
// row of dentils above. The window beside it is behind a pier in A47099, so its
// curtain is drawn.
function siegel() {
  const stone = 0xd9cfba,
    shade = 0x6d716c,
    d = front - 0.12
  const parts: Part[] = []
  // The front is cut from one sheet, with the arch and window left open.
  const s = new T.Shape(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h],
      [-w / 2, h],
    ].map(([a, b]) => new T.Vector2(a, b)),
  )
  const arch = new T.Path()
  arch.moveTo(-1.45, 0.0)
  arch.lineTo(-0.05, 0.0)
  arch.lineTo(-0.05, 2.5)
  arch.absarc(-0.75, 2.5, 0.7, 0, Math.PI, false)
  arch.lineTo(-1.45, 0)
  const hole = new T.Path(
    [
      [0.35, 0.85],
      [1.65, 0.85],
      [1.65, 2.75],
      [0.35, 2.75],
    ].map(([a, b]) => new T.Vector2(a, b)),
  )
  s.holes.push(arch, hole)
  parts.push(
    painted(
      new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false, curveSegments: 20 })
        .toNonIndexed()
        .translate(mid, 0, d - 0.12),
      stone,
    ),
  )
  const u = mid - 0.75
  // Tympanum set back, then the door under its lintel.
  parts.push(painted(new T.CircleGeometry(0.7, 24, 0, Math.PI).translate(u, 2.5, d - 0.1), shade))
  parts.push(
    slab(u, 2.12, d - 0.1, 1.4, 0.38, 0.03, shade),
    slab(u - 0.62, 1.98, d + 0.02, 0.16, 0.2, 0.3, 0xe5dcc8),
    slab(u + 0.62, 1.98, d + 0.02, 0.16, 0.2, 0.3, 0xe5dcc8),
  )
  parts.push(
    slab(u - 0.6, 0, d - 0.02, 0.12, 1.98, 0.2, 0x575a57),
    slab(u + 0.6, 0, d - 0.02, 0.12, 1.98, 0.2, 0x575a57),
  )
  for (let i = 0; i < 24; i++)
    parts.push(
      slab(mid - w / 2 + 0.08 + (i * (w - 0.16)) / 23, h - 0.52, d + 0.15, 0.085, 0.13, 0.08, 0xe5dcc8),
    )
  parts.push(slab(mid, h - 0.38, d + 0.16, w, 0.05, 0.1, 0xe5dcc8))
  const v = mid + 1
  parts.push(...frame(v, 0.85, d + 0.13, 1.34, 1.94, 0.05, 0.05, brass, true))
  parts.push(drape(v, 0.86, d - 0.2, 1.42, 1.95, linen, 13))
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
    parts.push(
      g.translate(
        u + r * Math.cos(Math.PI / 8) * Math.cos(m),
        1.35 + r * Math.cos(Math.PI / 8) * Math.sin(m),
        d,
      ),
    )
  }
  for (const e of [-0.2, -0.1, 0, 0.1, 0.2]) {
    parts.push(
      slab(
        u + e,
        1.02 + Math.max(0, Math.abs(e) - 0.13),
        d + 0.035,
        0.012,
        0.66 - 2 * Math.max(0, Math.abs(e) - 0.13),
        0.014,
        brass,
      ),
    )
    parts.push(
      slab(
        u,
        1.35 + e - 0.006,
        d + 0.037,
        0.66 - 2 * Math.max(0, Math.abs(e) - 0.13),
        0.012,
        0.014,
        brass,
      ),
    )
  }
  return glaze(...parts)
}
// The portal steps back three times. Each frame is edged in gold, crossed by a
// dark band, and papered with small plants above and below it.
function portal(ground: number, sprig: number, seen: boolean) {
  const parts: Part[] = [],
    bits = new Bits()
  const steps = [
    [w, h, front - 0.1],
    [w - 0.95, h - 0.42, front - 0.75],
    [w - 1.95, h - 0.95, front - 1.35],
  ]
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
      parts.push(
        slab(inner + s * 0.016, 0, d + 0.02, 0.032, H - over, 0.055, gilt),
        slab(inner + s * 0.075, 0, d + 0.012, 0.018, H - over + 0.06, 0.055, gilt),
      )
      // Reveal back to the next frame.
      parts.push(
        slab(
          inner,
          0,
          (d + next[2]) / 2,
          0.02,
          H - over,
          d - next[2],
          new T.Color(ground).multiplyScalar(0.8).getHex(),
        ),
      )
      // The reveal carries the band on, with a gilt panel above it and below.
      {
        const deep = d - next[2],
          zc = (d + next[2]) / 2,
          x = inner - s * 0.012,
          top = H - over
        parts.push(slab(x, 1.92, zc, 0.012, 0.36, deep, 0x1d1a1c))
        for (const y of [1.88, 2.28]) parts.push(slab(x - s * 0.004, y, zc, 0.02, 0.035, deep, gilt))
        for (const [y, tall] of [
          [0.2, 1.55],
          [2.44, top - 2.56],
        ]) {
          const wide = deep - 0.16
          for (const e of [-1, 1]) parts.push(slab(x, y, zc + (e * wide) / 2, 0.016, tall, 0.018, gilt))
          for (const e of [0, 1])
            parts.push(slab(x, y + e * (tall - 0.018), zc, 0.016, 0.018, wide, gilt))
          // Trailing plants up the middle, their stems a little out of true.
          for (let q = 0, n = Math.floor(tall / 0.15); q < n; q++) {
            const r = 0.03 + 0.016 * Math.sin(q * 5.3 + i)
            for (let m = 0; m < 5; m++) {
              const b = m * 1.257 + q
              bits.disc(
                [
                  x - s * (0.0075 + 0.001 * m),
                  y + 0.1 + q * 0.15 + r * 0.7 * Math.sin(b),
                  zc + 0.09 * Math.sin(q * 2.1 + s) + r * 0.7 * Math.cos(b),
                ],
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
          disc(
            r * 0.36,
            x + r * 0.68 * Math.cos(a),
            y + r * 0.68 * Math.sin(a),
            2,
            m % 2 ? muted : umber,
          )
        }
        disc(r * 0.5, x, y, 3, ground, 14)
        disc(r * 0.34, x, y, 4, umber, 12)
        disc(r * 0.14, x, y, 5, gilt, 8)
      }
      const clearWide = Math.min(0.34, t - 0.2)
      if (clearWide > 0.1) {
        const pale = new T.Color(ground).lerp(new T.Color(0xf3ecdb), 0.5).getHex()
        for (const e of [-1, 1])
          for (const g of [0, 0.03])
            parts.push(
              slab(u + e * (clearWide * 0.42 + g), 2.4, d + 0.026, 0.009, H - 2.52, 0.004, umber),
            )
        for (let y = 2.5; y < H - 0.14; y += 0.17) {
          roundel(u, y, 0.055)
          parts.push(slab(u, y + 0.055, d + 0.026, 0.008, 0.06, 0.004, muted))
        }
        parts.push(slab(u, 0.16, d + 0.024, clearWide, 1.45, 0.004, pale))
        parts.push(
          painted(
            new T.CircleGeometry(clearWide / 2, 16, 0, Math.PI).translate(u, 1.61, d + 0.026),
            pale,
          ),
        )
        for (const [k, y] of [0.36, 0.74, 1.12, 1.5].entries()) {
          roundel(u + (k % 2 ? 0.03 : -0.03), y, clearWide * 0.36)
          for (const e of [-1, 1]) disc(0.028, u + e * clearWide * 0.34, y + 0.19, 1, muted, 6)
        }
      }
    }
    parts.push(slab(mid, H - over, d, W - 2 * t, over, 0.05, ground))
    parts.push(
      slab(mid, H - over, d + 0.02, W - 2 * t, 0.032, 0.055, gilt),
      slab(mid, H - over + 0.066, d + 0.012, W - 2 * t, 0.018, 0.055, gilt),
    )
    parts.push(slab(mid, H - over - 0.01, (d + next[2]) / 2, W - 2 * t, 0.02, d - next[2], 0xe9e0cc))
    // Coffers under each head.
    for (let e = 0; e <= 8; e++)
      parts.push(
        slab(
          mid + (e / 8 - 0.5) * (W - 2 * t - 0.03),
          H - over - 0.026,
          (d + next[2]) / 2,
          0.02,
          0.02,
          d - next[2],
          gilt,
        ),
      )
    for (const e of [0.04, 0.5, 0.96])
      parts.push(slab(mid, H - over - 0.024, next[2] + e * (d - next[2]), W - 2 * t, 0.018, 0.02, gilt))
  })
  // The last step holds a dark glazed door, crossed by the same band.
  {
    const [W, H, d] = [w - 2.75, h - 1.45, front - 1.85]
    parts.push(
      ...frame(mid, 0, d, W, H, 0.09, 0.06, 0x3a2f28),
      slab(mid, 1.92, d + 0.01, W, 0.36, 0.05, 0x1d1a1c),
      slab(mid, 1.86, d + 0.02, W, 0.04, 0.05, gilt),
      slab(mid, 2.28, d + 0.02, W, 0.04, 0.05, gilt),
      slab(mid, 0.05, d, W - 0.1, 0.55, 0.05, 0x3a2f28),
      slab(mid, 0.6, d, 0.05, 1.3, 0.05, 0x3a2f28),
    )
  }
  // Behind its glass the plate is nearly black, with pale vessels on a shelf in
  // the one bay where they can be seen.
  {
    const W = w - 2.95,
      d = front - 2.28
    parts.push(slab(mid, 0.6, d, W, h - 2.05, 0.02, 0x17191a))
    if (seen)
      for (const [y, tall] of [
        [0.72, 0.3],
        [1.32, 0.2],
        [2.42, 0.26],
      ]) {
        parts.push(slab(mid, y - 0.02, d + 0.15, W, 0.016, 0.26, 0x5d6260))
        for (let q = 0; q < 5; q++) {
          const r = 0.045 + 0.02 * Math.abs(Math.sin(q * 3.7 + y * 5))
          parts.push(
            jar(
              r,
              tall * (0.6 + 0.4 * Math.abs(Math.cos(q * 2.3 + y))),
              [0xcfcdc2, 0xa9b0ad, 0xd8d0b8][q % 3],
              [0x8f9794, 0xb9b39f][q % 2],
            ).translate(mid + (q / 4 - 0.5) * W * 0.78, y, d + 0.15 + 0.04 * Math.sin(q * 4)),
          )
        }
      }
  }
  parts.push(bits.build())
  return fuse(...parts)
}
// Dark joinery: a door with six small panes over one tall one, and beside it a
// broad window. A board fills the head.
function glazedFront() {
  const c = 0x1c1a1b,
    d = front - 0.1
  const parts: Part[] = []
  const lights = 2.66
  parts.push(
    slab(mid - w / 2 + 0.04, 0, d, 0.08, h, 0.12, c),
    slab(mid + w / 2 - 0.04, 0, d, 0.08, h, 0.12, c),
    slab(mid, lights, d, w, 0.09, 0.12, c),
    slab(mid, h - 0.07, d, w, 0.07, 0.12, c),
  )
  const door = mid + w / 2 - 0.6
  parts.push(slab(door - 0.56, 0, d, 0.09, lights, 0.12, c))
  parts.push(
    ...frame(door, 0.02, d - 0.02, 1.0, lights - 0.04, 0.1, 0.06, c, true),
    slab(door, 0.1, d - 0.02, 0.8, 0.55, 0.04, c),
    slab(door, 1.86, d - 0.02, 0.82, 0.05, 0.05, c),
    slab(door, 2.2, d - 0.02, 0.82, 0.028, 0.04, c),
  )
  for (const e of [-0.135, 0.135]) parts.push(slab(door + e, 1.9, d - 0.02, 0.028, 0.66, 0.04, c))
  parts.push(slab(door - 0.4, 1.02, d + 0.04, 0.025, 0.28, 0.03, brass))
  const u = mid - 0.57,
    W = w - 1.3
  parts.push(slab(u, 0, d, W, 0.62, 0.1, c), slab(u, 0.62, d + 0.03, W, 0.05, 0.16, c))
  for (const e of [-W / 2 + 0.02, W / 2 - 0.02])
    parts.push(slab(u + e, 0.6, d, 0.05, lights - 0.6, 0.08, c))
  return glaze(...parts)
}
// The board over the door and window: white with one raking batten where a plate
// shows it, otherwise lacquered like the walls.
function board(white: boolean) {
  const parts: Part[] = []
  if (!white) return slab(mid, 2.75, front - 0.1, w - 0.16, h - 2.82, 0.04, lacquer)
  const y = 2.75,
    H = h - y - 0.07
  parts.push(slab(mid, y, front - 0.1, w - 0.16, H, 0.04, 0xe9e3d5))
  const l = Math.hypot(1.7, H)
  parts.push(
    slab(0, -l / 2, 0, 0.035, l, 0.02, 0x3a3028)
      .rotateZ(-Math.atan2(1.7, H) * -1)
      .translate(mid + w / 2 - 0.95, y + H / 2, front - 0.07),
  )
  // Faint scrolls drawn on the board to the right of it. A47099.
  for (const [a, b, r, from, turn] of [
    [-0.3, 0.98, 0.2, 0, 4.4],
    [-0.13, 0.62, 0.15, 1.6, 4.2],
    [-0.42, 0.72, 0.11, 3, 4.6],
    [-0.17, 0.33, 0.1, 0.6, 4],
  ])
    parts.push(
      painted(
        new T.TorusGeometry(r, 0.011, 4, 26, turn)
          .rotateZ(from)
          .toNonIndexed()
          .translate(mid + w / 2 + a, y + b, front - 0.078),
        0xa3916f,
      ),
      painted(
        new T.TorusGeometry(r * 0.55, 0.008, 4, 20, turn)
          .rotateZ(from + 0.7)
          .toNonIndexed()
          .translate(mid + w / 2 + a, y + b, front - 0.078),
        0xb09e7c,
      ),
    )
  return fuse(...parts)
}
// A curtain drawn across the window of a glazed front, or across a whole opening.
const windowCurtain = () => drape(mid - 0.57, 0.64, front - 0.32, w - 1.4, 2.02, linen, 22)
const wholeCurtain = () => drape(mid, 0.02, front - 0.24, w - 0.02, h - 0.04, 0x3d5a40, 26)
type Kind = 'siegel' | 'portal' | 'door' | 'curtain'
// What stands behind the glass. 'seen' is what a plate shows there.
type Behind = 'dark' | 'linen' | 'seen'
// From the north. Bays 13 to 15 are read from A47099, bay 2 from A45587S and the
// board of bay 19 from A45572S.
const row: [Kind, Behind][] = [
  ['door', 'dark'],
  ['door', 'dark'],
  ['curtain', 'seen'],
  ['door', 'linen'],
  ['door', 'dark'],
  ['portal', 'dark'],
  ['door', 'dark'],
  ['curtain', 'dark'],
  ['door', 'linen'],
  ['door', 'dark'],
  ['portal', 'dark'],
  ['door', 'dark'],
  ['door', 'linen'],
  ['siegel', 'seen'],
  ['portal', 'seen'],
  ['door', 'seen'],
  ['door', 'dark'],
  ['curtain', 'dark'],
  ['door', 'dark'],
  ['door', 'seen'],
  ['door', 'dark'],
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
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, y, front)
  return painted(g, color)
}
function backing() {
  const c = galerie.case
  const parts: Part[] = []
  const lo = 1.22,
    hi = 3.06
  const a = front - 0.1
  parts.push(slab(0, 0, a, 2.1, lo, 0.2, lacquer), slab(0, hi, a, 2.1, h + 0.06 - hi, 0.2, lacquer))
  for (const s of [-1, 1])
    parts.push(slab(s * (c.half + (1.05 - c.half) / 2), lo, a, 1.05 - c.half, hi - lo, 0.2, lacquer))
  // Projecting shell of the case.
  parts.push(tray(lo - 0.03, 0.03, 0.01, lacquer), tray(hi, 0.02, 0.01, lacquer))
  // Paired beads down the wall above the case.
  for (const u of [-0.62, -0.57, 0.6, 0.65])
    parts.push(slab(u, hi + 0.12, front + 0.006, 0.016, h - hi - 0.16, 0.012, 0x3c3e45))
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
    const m = new T.Matrix4().lookAt(
      new T.Vector3(...a),
      new T.Vector3(...b),
      Math.abs(b[1] - a[1]) > 0.5 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
    )
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    parts.push(painted(g.applyMatrix4(m), 0xf0ead8))
  }
  for (const y of [lo + 0.011, lo + H - 0.011]) {
    rod([-half, y, f], [bend, y, f])
    rod([bend, y, f], [half, y, front])
    rod([-half, y, front], [-half, y, f])
  }
  for (const [u, z] of [
    [-half, f],
    [bend, f],
    [half, front + 0.01],
    [-half, front + 0.01],
  ])
    rod([u, lo, z], [u, lo + H, z])
  // Lining.
  parts.push(slab(0, lo, front - 0.17, 2 * half, H, 0.02, 0xf6f1e4))
  for (const s of [-1, 1])
    parts.push(slab(s * (half - 0.005), lo, front - 0.08, 0.01, H, 0.18, 0xeee7d6))
  parts.push(tray(lo, 0.02, 0.02, 0xd9cfba), tray(lo + H - 0.02, 0.02, 0.02, 0x8d877a))
  return fuse(...parts)
}
// Pale threads fanned from one point high in the long pane (A47099).
function fan(roll: () => number) {
  const lo = 1.24,
    z = front + 0.04
  return [...Array(150)].map((_, i): Thread => {
    const t = clamp((i + 1.6 * (roll() - 0.5)) / 149),
      side = t < 0.34
    const from: V3 = [0.25 + 0.05 * roll(), lo + 1.77, z + 0.06 + 0.08 * roll()]
    const to: V3 = side
      ? [-0.695, lo + 1.76 - 1.72 * (t / 0.34) ** 0.8 + 0.03 * roll(), z + 0.14]
      : [-0.66 + 1.22 * ((t - 0.34) / 0.66), lo + 0.03, z + 0.17 - (t > 0.85 ? 0.14 : 0)]
    return { from, to, color: [0xa9aba7, 0x9c9b92, 0xb9bab5][i % 3] }
  })
}
// Piers 15 and 16 as photographed: the one beside the camera has threads. The
// cases of A45572S are pale and their goods cannot be read, so the others hold a
// plain cloth or only their lining.
const goodsOf = (i: number) => (i === 16 ? 0 : i === 15 ? 1 : i % 3 === 1 ? 2 : 3)
function caseGoods(kind: number) {
  const lo = 1.24,
    parts: Part[] = [],
    roll = dice(470 + kind)
  const z = front + 0.04
  if (kind === 0) {
    // A dark hill of stuff behind the threads, with two cards.
    fan(roll)
    // The pane is dark behind them, as if the case were hung with a deep cloth.
    parts.push(
      slab(0, lo - 0.01, front - 0.15, 1.385, 1.8, 0.01, (_, y) =>
        y > lo + 1.2 ? 0x8d9294 : y > lo + 0.3 ? 0x70767a : 0x84857f,
      ),
    )
    for (const s of [-1, 1])
      parts.push(slab(s * 0.686, lo - 0.01, front - 0.05, 0.008, 1.8, 0.2, 0x8a8d8a))
    parts.push(
      sheet(
        16,
        8,
        (u, v) => {
          const p = 1.1 * Math.exp(-(((u - 0.55) / 0.27) ** 2)) + 0.06 * Math.sin(u * 40) * (1 - v)
          return [-0.62 + 1.2 * u, lo + p * v, z - 0.14 + 0.05 * Math.sin(u * 22) * (1 - v)]
        },
        (_, y) => (y > lo + 0.6 ? 0x262a25 : 0x3a3b33),
      ),
    )
    parts.push(
      card(0.2, lo + 0.02, z + 0.12, 0.3, 0.24, 5, -0.16),
      card(0.32, lo + 0.68, z + 0.02, 0.2, 0.15, 3),
    )
  } else if (kind === 1) {
    // A white board with a ledge, a pale fringed cloth hung from it and a dark
    // picture standing below, with a few pots before it. A47099.
    parts.push(
      slab(0, lo, z - 0.13, 1.38, 1.8, 0.012, 0xd9d8d0),
      slab(0, lo + 1.58, z - 0.06, 1.38, 0.2, 0.12, 0x3a302a),
    )
    for (const [y, tall] of [
      [1.26, 0.05],
      [1.21, 0.022],
    ])
      parts.push(slab(0, lo + y, z - 0.09, 1.34, tall, 0.07, tall > 0.03 ? 0xe9e7de : 0x6b655c))
    parts.push(
      sheet(
        90,
        10,
        (u, v) => {
          const f =
            0.014 * Math.sin(u * 71 + 1.5 * Math.sin(u * 13)) * (1.2 - v) + 0.007 * Math.sin(u * 163)
          return [-0.6 + 1.2 * u, lo + 0.62 + 0.59 * v - 0.02 * Math.sin(u * 47) * (1 - v), z - 0.07 + f]
        },
        (x, y, d) =>
          Math.sin(x * 210) > 0.75 && y < lo + 1.05 ? 0xa3a29a : d > z - 0.07 ? 0xe6e4db : 0xbfbdb2,
      ),
    )
    parts.push(slab(-0.12, lo + 0.02, z - 0.06, 0.94, 0.6, 0.03, 0x8a7a5c))
    // The picture itself cannot be read: only its dark mottled tone.
    parts.push(
      sheet(
        40,
        26,
        (u, v) => [-0.56 + 0.88 * u, lo + 0.05 + 0.54 * v, z - 0.042],
        (x, y) => {
          const q = Math.sin(x * 31 + 3 * Math.sin(y * 17)) * Math.sin(y * 37 + 2 * Math.sin(x * 23))
          return q > 0.35 ? 0x56544a : q > -0.2 ? 0x403f38 : 0x2c2d2a
        },
      ),
    )
    // Pale pots on the floor of the case, too small to read.
    parts.push(
      jar(0.055, 0.1, 0xd9d6cb, 0xd9d6cb).translate(-0.3, lo, z + 0.07),
      dish(0.09, 0xcfd2cc, 0xcfd2cc).translate(0.12, lo + 0.085, z + 0.06),
      jar(0.06, 0.12, 0xb9b6aa, 0xb9b6aa).translate(0.32, lo, z + 0.08),
    )
  } else {
    parts.push(
      sheet(
        60,
        6,
        (u, v) => [-0.66 + 1.32 * u, lo + 0.01 + 1.78 * v, z - 0.1 + 0.012 * Math.sin(u * 83)],
        (_, __, d) => (d > z - 0.1 ? 0xe6e4db : 0xcfcdc2),
      ),
    )
  }
  return fuse(...parts)
}
const white = 0xffffff
export function cases(levels: number[]) {
  for (let i = 0; i <= bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-backing', backing, 0, 0, 0, 1, 1, 1, white)
      relief('galerie-case', caseTrim, 0, 0, 0, 1, 1, 1, white)
      const kind = goodsOf(i)
      if (kind < 3) relief('galerie-goods-' + kind, () => caseGoods(kind), 0, 0, 0, 1, 1, 1, white)
    })
}
export function threads(levels: number[]) {
  const at = levels.flatMap((y, i) =>
    goodsOf(i)
      ? []
      : [new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(face, y, first + i * pitch)],
  )
  return threadMesh(fan(dice(470)), at, 0.0024)
}
export function fronts(levels: number[]) {
  for (const [i, [kind, behind]] of row.entries())
    group(face, levels[i], first + i * pitch, 90, () => {
      const put = (key: string, make: () => Part) =>
        relief('galerie-' + key, make, 0, 0, 0, 1, 1, 1, white)
      put('room', () => room(0x34302c, 0x2a2623, 0x3d352c))
      if (kind === 'siegel') {
        put('siegel', siegel)
        put('siegel-door', siegelDoor)
      } else if (kind === 'portal')
        put('portal-' + behind, () => portal(0xd0c19e, 0x8a6a3a, behind === 'seen'))
      else if (kind === 'curtain') put('curtain', wholeCurtain)
      else {
        put('door', glazedFront)
        put('board-' + (behind === 'seen'), () => board(behind === 'seen'))
        if (behind !== 'dark') put('window-curtain', windowCurtain)
      }
    })
}
// Every sheet of glass. See src/renderer/glass.ts for what it mirrors.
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
    pane(
      i,
      (bend + half) / 2,
      1.23,
      front + depth / 2 - 0.006,
      Math.hypot(half - bend, depth),
      1.82,
      Math.atan2(depth, half - bend),
    )
  }
  for (const [i, [kind]] of row.entries()) {
    if (kind === 'siegel') pane(i, mid + 1, 0.87, front + 0.0, 1.3, 1.88)
    if (kind === 'door') {
      pane(i, mid - 0.57, 0.66, front - 0.1, w - 1.34, 2.0)
      pane(i, mid + w / 2 - 0.6, 0.65, front - 0.12, 0.8, 1.95)
    }
  }
  // Only a stand-in. The panes get the true mirrors of every shop window.
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), list.length)
  list.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Galerie des boutiques · glass'
  mesh.userData.shopGlass = true
  mesh.computeBoundingSphere()
  return mesh
}

import { ShapeUtils, Vector2, Vector3 } from 'three'
import { Form, letters, type XYZ } from './form.ts'

// Pavillon du Japon, Yamada and Miyamoto, framed in Japan and raised in Paris
// by Japanese carpenters. Fitted jointly to A46150S, A45712S and plate LXXXII of
// the official report, which looks at the annexe from the other side. The origin is
// the south-west corner of the two-storey house, x runs east and z south.
// Both plates agree on the eaves and ridges to about 5 cm. The eastern rooms
// leave the frame of A45712S and continue its screens at the same module.
export const japan = {
  house: { w: 5.77, l: 8.2 },
  wing: { w: 3.17, from: -4.29, to: -8.04 },
  sill: 4.5,
  fence: { x: -4.99, z: 4.2, height: 1.93, end: 4.46 },
  gate: [-3.07, -0.21],
  rooms: 25,
}
const honey = 0xa98f69,
  beam = 0x8f7857,
  weathered = 0xb09b78,
  bark = 0x5e4630,
  lime = 0xe9e3d3,
  slate = 0x7f7f7e,
  bamboo = 0xb8a47a,
  cane = 0xab946c

type Flat = [number, number][]
function within(p: Flat, x: number, y: number) {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > y !== p[j][1] > y &&
      x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      odd = !odd
  return odd
}

// Pan-and-cover clay tiles laid one by one. In the local frame x follows the
// eave and v is the horizontal run up the slope. Each tile rolls from a
// hollow to a crest and steps down over the course below.
const profile = [0.004, -0.02, -0.01, 0.03, 0.02]
function tiles(f: Form, outline: Flat, slope: number, tw = 0.265, course = 0.232) {
  const xs = outline.map((p) => p[0]),
    vs = outline.map((p) => p[1])
  const [x0, x1, v0, v1] = [Math.min(...xs), Math.max(...xs), Math.min(...vs), Math.max(...vs)]
  const run = course / Math.hypot(1, slope),
    nx = Math.round((x1 - x0) / tw),
    nv = Math.ceil((v1 - v0) / run)
  const w = (x1 - x0) / nx,
    up = 1 / Math.hypot(1, slope)
  const at = (x: number, v: number, h: number): XYZ => [x, v * slope + h * up, -v + h * slope * up]
  const n = profile.length - 1
  const normals = profile.map((_, k) => {
    const a = profile[Math.max(0, k - 1)],
      b = profile[Math.min(n, k + 1)]
    const s = (b - a) / ((Math.min(n, k + 1) - Math.max(0, k - 1)) * (w / n))
    return new Vector3(-s, up, slope * up).normalize()
  })
  f.use('tile', slate, 0.5)
  const shape = outline.map(([x, v]) => new Vector2(x, v))
  for (const [a, b, c] of ShapeUtils.triangulateShape(shape, [])) {
    const p = [a, b, c].map((i) => at(...outline[i], -0.04))
    f.use('tile', slate, 0.5)
    f.tri(p[0], p[1], p[2])
    f.use('wood', beam, 0.8)
    f.tri(p[2], p[1], p[0])
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nx; i++) {
      const [x, v] = [x0 + i * w, v0 + j * run]
      if (!within(outline, x + w / 2, v + run / 2)) continue
      const tone = f.random()
      f.use('tile', slate, 0.8 + 0.42 * tone * tone + 0.12 * f.random())
      const lift = 0.03 + 0.005 * f.random()
      for (let k = 0; k < n; k++) {
        const [a, b] = [x + (k * w) / n, x + ((k + 1) * w) / n]
        const [p, q] = [at(a, v - 0.02, profile[k] + lift), at(b, v - 0.02, profile[k + 1] + lift)]
        const [r, s] = [at(b, v + run, profile[k + 1]), at(a, v + run, profile[k])]
        f.tri(p, q, r, [normals[k], normals[k + 1], normals[k + 1]])
        f.tri(p, r, s, [normals[k], normals[k + 1], normals[k]])
        f.quad(at(a, v - 0.02, profile[k] - 0.012), at(b, v - 0.02, profile[k + 1] - 0.012), q, p)
      }
    }
}
// Stacked ridge courses with a rolled crown.
function ridge(f: Form, a: XYZ, b: XYZ, size = 1) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const u: XYZ = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]
  const lift = (p: XYZ, h: number): XYZ => [p[0], p[1] + h, p[2]]
  for (const [h, w, t] of [
    [0.02, 0.27, 0.05],
    [0.075, 0.24, 0.045],
    [0.125, 0.21, 0.04],
  ]) {
    f.use('tile', slate, f.vary(0.08))
    f.bar(lift(a, h * size), lift(b, h * size), w * size, t * size)
  }
  const n = Math.max(1, Math.round(l / 0.27))
  for (let i = 0; i < n; i++) {
    const p = (t: number): XYZ =>
      lift([a[0] + u[0] * l * t, a[1] + u[1] * l * t, a[2] + u[2] * l * t], 0.17 * size)
    f.use('tile', slate, 0.85 + 0.35 * f.random())
    f.tube([p(i / n), p((i + 0.97) / n)], (t) => (0.082 - 0.008 * t) * size, 8)
  }
}
// Moulded end tile, a cloud-scrolled face under a horned crest.
function crest(f: Form, p: XYZ, bearing: number, size = 1) {
  f.at(p[0], p[1], p[2], bearing, () => {
    f.use('tile', slate, 0.92)
    f.slab(
      [
        [-0.19, -0.06],
        [0.19, -0.06],
        [0.21, 0.12],
        [0.13, 0.25],
        [0.06, 0.34],
        [-0.06, 0.34],
        [-0.13, 0.25],
        [-0.21, 0.12],
      ].map(([x, y]) => [x * size, y * size]),
      -0.06 * size,
      0.1 * size,
      [],
      true,
    )
    f.lathe(
      0,
      0.02 * size,
      [
        [0.3, 0.055],
        [0.36, 0.075],
        [0.42, 0.055],
        [0.45, 0],
      ].map(([y, r]) => [y * size, r * size]),
      8,
    )
    for (const s of [-1, 1])
      f.tube(
        [
          [s * 0.05, 0.03, 0.06],
          [s * 0.14, 0.02, 0.07],
          [s * 0.19, 0.1, 0.06],
          [s * 0.14, 0.16, 0.06],
          [s * 0.1, 0.11, 0.06],
        ].map(([x, y, z]): XYZ => [x * size, y * size, z * size]),
        0.022 * size,
        5,
      )
    const ring: XYZ[] = []
    for (let i = 0; i <= 10; i++)
      ring.push([
        0.055 * size * Math.cos((i * Math.PI) / 5),
        (0.2 + 0.055 * Math.sin((i * Math.PI) / 5)) * size,
        0.05 * size,
      ])
    f.tube(ring, 0.014 * size, 5)
  })
}

type Roof = {
  along: number
  half: number
  eave: number
  rise: number
  inset: number
  ends: [boolean, boolean]
  rafters?: boolean
}
// Hip-and-gable roof in a frame whose +z end is the visible gable. Its ridge
// runs from z = 0 back to z = -along over a plan 2 × half wide.
function irimoya(f: Form, { along, half, eave, rise, inset: g, ends, rafters = true }: Roof) {
  const slope = rise / half,
    lip = 0.32
  const main = (left: boolean, right: boolean): Flat => {
    const p: Flat = [
      [0, 0],
      [along, 0],
    ]
    if (right) p.push([along - g, g], [along - g + lip, g], [along - g + lip, half], [0, half])
    else p.push([along, half], [0, half])
    if (left) p.splice(p.length - 1, 1, [g - lip, half], [g - lip, g], [g, g])
    return p
  }
  // Side slopes, seen from the west and the east of the ridge.
  f.at(-half, eave, -along, 90, () => tiles(f, main(ends[1], ends[0]), slope))
  f.at(half, eave, 0, -90, () => tiles(f, main(ends[0], ends[1]), slope))
  const top = eave + rise
  const gable = (front: boolean) => {
    const skirt: Flat = [
      [-half, 0],
      [half, 0],
      [half - g, g],
      [-half + g, g],
    ]
    f.at(0, eave, 0, 0, () => tiles(f, skirt, slope))
    const base = eave + g * slope,
      w = half - g,
      z = -g
    f.use('plaster', lime)
    f.slab(
      [
        [-w, base],
        [w, base],
        [0, top - 0.1],
      ],
      z - 0.2,
      0.06,
    )
    f.use('wood', beam)
    f.box(0, base + 0.02, z - 0.1, 2 * w - 0.2, 0.12, 0.1)
    f.box(0, base + 0.1, z - 0.11, 0.12, top - base - 0.4, 0.09)
    for (const s of [-1, 1]) f.box(s * w * 0.42, base + 0.1, z - 0.12, 0.08, (top - base) * 0.42, 0.07)
    // Bargeboards swell towards their feet. A carved pendant hides the joint.
    for (const s of [-1, 1]) {
      const out: number[][] = [],
        under: number[][] = []
      for (let i = 0; i <= 8; i++) {
        const t = i / 8,
          x = s * (w + 0.22) * t
        const y = top - 0.05 - (Math.abs(x) * (top - base)) / w - 0.05 * Math.sin(t * Math.PI)
        out.push([x, y])
        under.push([x, y - 0.17 - 0.1 * t * t])
      }
      f.use('wood', honey)
      f.slab([...out, ...under.reverse()], z + lip - 0.1, 0.07, [], true)
    }
    f.use('wood', 0xcdb78f)
    const y = top - 0.24
    f.slab(
      [
        [0, y],
        [0.09, y - 0.06],
        [0.26, y - 0.07],
        [0.33, y - 0.15],
        [0.23, y - 0.2],
        [0.13, y - 0.17],
        [0.09, y - 0.27],
        [0, y - 0.38],
        [-0.09, y - 0.27],
        [-0.13, y - 0.17],
        [-0.23, y - 0.2],
        [-0.33, y - 0.15],
        [-0.26, y - 0.07],
        [-0.09, y - 0.06],
      ],
      z + lip - 0.03,
      0.05,
      [],
      true,
    )
    // Verge tiles, hips and moulded ends.
    for (const s of [-1, 1]) {
      const foot: XYZ = [s * (half - g + 0.02), base + 0.06, z + lip - 0.12]
      ridge(f, foot, [s * 0.05, top + 0.02, z + lip - 0.12], 0.62)
      crest(f, [foot[0] + s * 0.02, foot[1] + 0.02, foot[2] + 0.05], front ? 0 : 180, 0.62)
      const [h0, h1]: XYZ[] = [
        [s * (half - 0.06), eave + 0.07, -0.06],
        [s * (half - g), base + 0.05, z],
      ]
      ridge(f, h0, h1, 0.66)
      crest(f, h0, s * -45, 0.55)
    }
    f.use('tile', slate)
    const n = Math.round(Math.hypot(w, top - base) / 0.25)
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        f.at(
          s * (w + 0.1) * t,
          top - 0.02 - (top - base) * t * (1 + 0.1 / w),
          z + lip,
          0,
          () =>
            f.lathe(
              0,
              0,
              [
                [-0.05, 0],
                [-0.05, 0.05],
                [0.05, 0.05],
                [0.05, 0],
              ],
              8,
            ),
          Math.PI / 2,
        )
      }
    crest(f, [0, top + 0.1, z + lip + 0.02], 0, 0.78)
  }
  if (ends[0]) gable(true)
  if (ends[1]) f.at(0, 0, -along, 180, () => gable(false))
  ridge(
    f,
    [0, top + 0.02, ends[0] ? -g + lip : 0],
    [0, top + 0.02, ends[1] ? -along + g - lip : -along],
    0.95,
  )
  if (!rafters) return
  // White-tipped rafters under every eave, with a fascia and soffit boards.
  const row = (x0: number, z0: number, bearing: number, length: number) =>
    f.at(x0, eave, z0, bearing, () => {
      f.use('wood', beam)
      f.box(length / 2, -0.13, -0.1, length - 0.14, 0.07, 0.05)
      f.quad(
        [0.9, -0.12 + 0.85 * slope, -0.95],
        [length - 0.9, -0.12 + 0.85 * slope, -0.95],
        [length - 0.1, -0.12, -0.08],
        [0.1, -0.12, -0.08],
      )
      const n = Math.round(length / 0.36)
      for (let i = 0; i <= n; i++) {
        const x = 0.09 + (i * (length - 0.18)) / n
        f.use('wood', beam)
        f.bar([x, -0.17, -0.06], [x, -0.17 + 0.8 * slope, -0.9], 0.06, 0.075)
        f.use('stone', 0xf4f0e4)
        f.box(x, -0.21, -0.045, 0.064, 0.08, 0.012)
      }
    })
  row(-half, -along, 90, along)
  row(half, 0, -90, along)
  if (ends[0]) row(-half, 0, 0, 2 * half)
  if (ends[1]) row(half, -along, 180, 2 * half)
}

// Herringbone cladding. Boards rise and fall in alternate split-bamboo bays.
function herringbone(f: Form, x0: number, x1: number, y0: number, y1: number, z = 0) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.36)),
    w = (x1 - x0) / n,
    b = 0.105
  for (let i = 0; i < n; i++) {
    const [l, r] = [x0 + i * w, x0 + (i + 1) * w]
    const s = i % 2 ? 1 : -1
    for (let y = y0 - w; y < y1 + w; y += b) {
      const a = y - (s * w) / 2,
        c = y + (s * w) / 2
      const clip = (v: number) => Math.min(y1, Math.max(y0, v))
      const [a0, a1, c0, c1] = [clip(a), clip(a + b - 0.006), clip(c), clip(c + b - 0.006)]
      if (a1 - a0 + c1 - c0 < 0.01) continue
      f.use('wood', [0x93724c, 0x7b5c3b, 0xa98a5f, 0x644a31][Math.floor(f.random() * 4)], f.vary(0.14))
      const uv = [0, y, w * 1.2, y, w * 1.2, y + b, 0, y + b]
      f.quad([l, a0, z], [r, c0, z], [r, c1, z], [l, a1, z], uv)
    }
    f.use('wood', bamboo)
    f.box(l, y0, z + 0.012, 0.03, y1 - y0, 0.03)
  }
  f.use('wood', bamboo)
  f.box(x1, y0, z + 0.012, 0.03, y1 - y0, 0.03)
}
function woven(f: Form, x0: number, x1: number, y0: number, y1: number, z = 0) {
  f.use('weave', 0xbd9d6c, f.vary(0.06))
  f.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z])
  f.use('wood', honey)
  for (const x of [x0, x1]) f.box(x, y0, z + 0.015, 0.045, y1 - y0, 0.045)
  for (const y of [y0, y1 - 0.04]) f.box((x0 + x1) / 2, y, z + 0.015, x1 - x0, 0.04, 0.045)
}
function boards(
  f: Form,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  w: number,
  colour: number,
  spread = 0.16,
) {
  const n = Math.max(1, Math.round((x1 - x0) / w)),
    p = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    f.use('wood', colour, f.vary(spread))
    const [l, r] = [x0 + i * p + 0.003, x0 + (i + 1) * p - 0.003],
      d = z + 0.006 * f.random()
    f.quad([l, y0, d], [r, y0, d], [r, y1, d], [l, y1, d], [y0, l, y0, r, y1, r, y1, l])
  }
}
// White plaster between dark posts.
function frieze(f: Form, x0: number, x1: number, y0: number, y1: number, z: number, step = 1.05) {
  f.use('plaster', lime)
  f.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z])
  const n = Math.max(1, Math.round((x1 - x0) / step))
  f.use('wood', beam)
  for (let i = 0; i <= n; i++) f.box(x0 + ((x1 - x0) * i) / n, y0, z + 0.01, 0.085, y1 - y0, 0.06)
  for (const y of [y0, y1 - 0.08]) f.box((x0 + x1) / 2, y, z + 0.008, x1 - x0, 0.08, 0.05)
}
// Reed blind on tapes, hung a little out from the wall.
function blind(f: Form, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = Math.round((y1 - y0) / 0.026)
  for (let i = 0; i < n; i++) {
    const [a, b] = [y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n]
    f.use('wood', cane, 0.82 + 0.3 * f.random())
    f.quad([x0, a, z], [x1, a, z], [x1, b, z - 0.004], [x0, b, z - 0.004])
  }
  f.use('wood', 0xe4d6b4)
  for (const x of [x0 + 0.02, x1 - 0.02]) f.box(x, y0, z + 0.004, 0.022, y1 - y0, 0.004)
  f.use('wood', beam)
  f.box((x0 + x1) / 2, y0 - 0.02, z, x1 - x0, 0.03, 0.03)
}
// Sliding screen glazed through softly rounded openings.
function screen(
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  nx: number,
  ny: number,
  kick: number,
) {
  f.use('wood', honey, f.vary(0.05))
  const holes: number[][][] = [],
    rim = 0.055,
    bar = 0.026
  const cw = (w - 2 * rim - (nx - 1) * bar) / nx,
    ch = (h - kick - rim - (ny - 1) * bar) / ny
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const [l, b] = [x + rim + i * (cw + bar), y + kick + j * (ch + bar)],
        r = 0.05
      const loop: number[][] = []
      for (const [cx, cy, from] of [
        [l + cw - r, b + r, -Math.PI / 2],
        [l + cw - r, b + ch - r, 0],
        [l + r, b + ch - r, Math.PI / 2],
        [l + r, b + r, Math.PI],
      ])
        for (let k = 0; k <= 3; k++)
          loop.push([
            cx + r * Math.cos(from + (k * Math.PI) / 6),
            cy + r * Math.sin(from + (k * Math.PI) / 6),
          ])
      holes.push(loop)
    }
  f.slab(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    z - 0.018,
    0.036,
    holes,
  )
  f.use('glass', 0x3a3f3c)
  f.quad(
    [x, y + kick, z - 0.012],
    [x + w, y + kick, z - 0.012],
    [x + w, y + h, z - 0.012],
    [x, y + h, z - 0.012],
  )
}
function post(f: Form, x: number, y0: number, y1: number, z: number, w = 0.12) {
  f.use('wood', beam, f.vary(0.06))
  f.box(x, y0, z, w, y1 - y0, w, 0.008)
}
function rail(f: Form, x0: number, x1: number, y: number, z: number, h = 0.13, d = 0.14) {
  f.use('wood', beam, f.vary(0.06))
  f.box((x0 + x1) / 2, y, z, x1 - x0, h, d, 0.008)
}
// Small boarded awning on two struts.
function awning(f: Form, x0: number, x1: number, y: number, reach: number) {
  f.use('wood', 0x7b6a54)
  f.quad([x0, y - 0.26, reach], [x1, y - 0.26, reach], [x1, y, 0], [x0, y, 0])
  f.quad([x0, y - 0.02, 0], [x1, y - 0.02, 0], [x1, y - 0.28, reach], [x0, y - 0.28, reach])
  f.use('wood', bamboo)
  for (let i = 0; i < 4; i++) {
    const t = i / 3
    f.tube(
      [
        [x0 - 0.04, y - 0.26 * t + 0.02, reach * t],
        [x1 + 0.04, y - 0.26 * t + 0.02, reach * t],
      ],
      0.016,
      5,
    )
  }
  for (const x of [x0 + 0.05, x1 - 0.05]) f.bar([x, y - 0.6, 0.02], [x, y - 0.27, reach - 0.04], 0.028)
}
// Thin copper-brown pent roof around the upper storey.
function pent(
  f: Form,
  x0: number,
  x1: number,
  low: number,
  high: number,
  reach: number,
  inner: number,
  mitre: [number, number],
  start = inner,
) {
  const [l, r] = [x0 - reach * mitre[0], x1 + reach * mitre[1]]
  const [L, R] = [x0 + start * mitre[0], x1 - inner * mitre[1]]
  f.use('metal', 0x7d6f60)
  f.quad([l, low, reach], [r, low, reach], [R, high, -inner], [L, high, -inner])
  f.use('wood', 0x8d7049)
  f.quad(
    [L, high - 0.05, -inner],
    [R, high - 0.05, -inner],
    [r, low - 0.05, reach],
    [l, low - 0.05, reach],
  )
  f.quad([l, low - 0.05, reach], [r, low - 0.05, reach], [r, low, reach], [l, low, reach])
  f.use('metal', 0x6d6053)
  const n = Math.round((r - l) / 0.42)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    f.bar([l + (r - l) * t, low + 0.012, reach], [L + (R - L) * t, high + 0.012, -inner], 0.028, 0.018)
  }
  // Slender rafters and the half-round gutter.
  f.use('wood', beam)
  const m = Math.round((r - l) / 0.45)
  for (let i = 0; i <= m; i++) {
    const x = l + 0.05 + ((r - l - 0.1) * i) / m
    f.bar(
      [x, low - 0.085, reach - 0.04],
      [Math.min(R, Math.max(L, x)), high - 0.1, -inner + 0.05],
      0.045,
      0.055,
    )
  }
  f.use('metal', 0x59493c)
  f.tube(
    [
      [l, low - 0.05, reach + 0.045],
      [r, low - 0.05, reach + 0.045],
    ],
    0.045,
    7,
  )
}

// Boarded balustrade pierced by split rounds, a light rail above.
function balustrade(f: Form, a: number, b: number, n: number, sill: number) {
  const p = (b - a) / n
  f.use('wood', honey)
  f.box((a + b) / 2, sill + 0.05, 0.06, b - a, 0.36, 0.03)
  for (const y of [sill + 0.03, sill + 0.4]) f.box((a + b) / 2, y, 0.065, b - a, 0.045, 0.06)
  f.box((a + b) / 2, sill + 0.6, 0.065, b - a, 0.045, 0.06)
  for (let i = 0; i <= n; i++) {
    const x = a + i * p
    f.use('wood', honey, f.vary(0.05))
    f.box(x, sill + 0.03, 0.07, 0.05, 0.6, 0.05)
    if (i === n) break
    f.use('wood', 0x2b2118)
    for (const s of [-1, 1]) {
      const half: number[][] = [[x + p / 2 + s * 0.022, sill + 0.13]]
      for (let k = 0; k <= 10; k++)
        half.push([
          x + p / 2 + s * (0.022 + 0.105 * Math.sin((k * Math.PI) / 10)),
          sill + 0.235 - 0.115 * Math.cos((k * Math.PI) / 10),
        ])
      f.slab(half, 0.074, 0.004, [], true)
    }
  }
}

function house(f: Form) {
  const { house: h, wing, sill } = japan
  const [w, l] = [h.w, h.l]
  const pentLow = 6.61,
    pentHigh = 7.04
  // Closed core keeps daylight from passing through the rooms.
  f.use('plaster', 0x4b443a)
  f.box(w / 2, 0, -l / 2, w - 2.3, 7.3, l - 2.3)
  f.box(w + wing.w / 2 - 0.5, 0, (wing.from + wing.to) / 2, wing.w - 0.5, 7.3, wing.from - wing.to - 1)
  const lower = (x0: number, x1: number) => {
    f.use('plaster', lime)
    f.quad([x0, 0, -0.02], [x1, 0, -0.02], [x1, 3.6, -0.02], [x0, 3.6, -0.02])
    herringbone(f, x0, x1, 3.45, sill)
    rail(f, x0, x1, sill - 0.02, 0.02)
    rail(f, x0, x1, 6.08, 0.01, 0.09)
    rail(f, x0, x1, 6.5, 0, 0.12)
    frieze(f, x0, x1, 6.12, 6.55, 0)
  }
  // Upper floor to the west, a long balcony behind eight reed blinds.
  f.at(0, 0, 0, 90, () => {
    lower(-l, 0)
    for (const x of [-l, -l + 0.8, -0.86, 0]) post(f, x, 0, 6.6, 0)
    for (const [a, b, s] of [
      [-l + 0.06, -l + 0.76, 1],
      [-0.8, -0.06, -1],
    ]) {
      woven(f, a, b, sill + 0.1, 6.1, 0.01)
      f.use('wood', bamboo)
      for (let i = 0; i < 5; i++) {
        const x = a + ((i + 0.5) * (b - a)) / 5,
          t = (s > 0 ? b - x : x - a) / (b - a)
        f.box(x, sill + 0.1, 0.035, 0.02, 0.15 + 0.85 * t, 0.02)
      }
      f.bar([s > 0 ? a : b, sill + 1.1, 0.045], [s > 0 ? b : a, sill + 0.2, 0.045], 0.032)
    }
    const [a, b] = [-l + 0.86, -0.92]
    f.use('wood', 0x54422f)
    f.quad([a, sill, -0.5], [b, sill, -0.5], [b, 6.2, -0.5], [a, 6.2, -0.5])
    for (let i = 0; i < 8; i++) {
      const p = (b - a) / 8,
        x = a + i * p
      if (i !== 2 && i !== 5)
        screen(f, x + 0.02, sill + 0.05, -0.32 - (i % 2) * 0.05, p - 0.02, 1.62, 3, 4, 0.1)
      blind(f, x + 0.015, x + p - 0.015, 5.57, 6.62, 0.16)
    }
    balustrade(f, a, b, 12, sill)
  })
  // South face, two shuttered windows in woven bamboo.
  lower(0, w)
  for (const x of [0, 1.35, 2.05, 3.55, 4.9, w]) post(f, x, x === 0 || x === w ? 0 : sill, 6.6, 0)
  boards(f, 0.06, w - 0.06, sill + 0.08, sill + 0.42, 0.01, 0.1, honey)
  rail(f, 0, w, sill + 0.42, 0.01, 0.06, 0.08)
  for (const [a, b] of [
    [0.06, 1.29],
    [2.11, 3.49],
    [4.96, w - 0.06],
  ])
    woven(f, a, b, sill + 0.48, 6.08, 0.01)
  for (const [a, b, open] of [
    [1.41, 1.99, 0],
    [3.61, 4.84, 1],
  ]) {
    f.use('glass', 0x181715)
    f.box((a + b) / 2, sill + 0.55, -0.06, b - a, 1.35, 0.02)
    if (open) screen(f, (a + b) / 2, sill + 0.62, -0.02, (b - a) / 2, 1.25, 3, 5, 0.06)
    f.use('plaster', lime)
    f.box((a + b) / 2, sill + 0.46, 0.05, b - a + 0.08, 0.11, 0.1, 0.01)
    awning(f, a - 0.5, b + 0.22, 6.36, 0.55)
  }
  // Herringbone and blinds continue around the inner court.
  f.at(w, 0, 0, -90, () => {
    const end = -wing.from
    lower(0, end)
    for (const x of [0, 0.88, end]) post(f, x, 0, 6.6, 0)
    woven(f, 0.06, 0.82, sill + 0.1, 6.1, 0.01)
    f.use('wood', 0x54422f)
    f.quad([0.94, sill, -0.5], [end, sill, -0.5], [end, 6.2, -0.5], [0.94, 6.2, -0.5])
    const p = (end - 1) / 4
    for (let i = 0; i < 4; i++) {
      if (i !== 2) screen(f, 0.96 + i * p, sill + 0.05, -0.3, p, 1.62, 3, 4, 0.1)
      blind(f, 0.97 + i * p, 0.94 + (i + 1) * p, 5.57, 6.66, 0.14)
    }
    // Garden screens and their own strip of shingled eave.
    f.use('wood', 0x5b4c3a)
    f.quad([0, 0.6, 0], [3.7, 0.6, 0], [3.7, 2.9, 0], [0, 2.9, 0])
    for (let i = 0; i < 4; i++) screen(f, 0.05 + i * 0.92, 0.62, 0.04, 0.9, 2.05, 3, 4, 0.42)
    rail(f, 0, 3.7, 0.46, 0.08, 0.15, 0.25)
    rail(f, 0, 3.7, 2.68, 0.05, 0.12, 0.12)
    f.use('wood', 0x857a69)
    f.quad([-0.1, 2.88, 0.8], [2.9, 2.88, 0.8], [3.7, 3.5, 0], [-0.1, 3.5, 0])
    f.use('wood', beam)
    f.quad([-0.1, 3.46, 0], [3.7, 3.46, 0], [2.9, 2.84, 0.8], [-0.1, 2.84, 0.8])
    f.use('wood', honey)
    for (const y of [sill + 0.1, sill + 0.28, sill + 0.44])
      f.box(0.94 + 2 * p, y, 0.04, 4 * p, 0.045, 0.05)
    for (let i = 0; i <= 14; i++) f.box(0.96 + (i * 4 * p) / 14, sill + 0.06, 0.04, 0.035, 0.4, 0.035)
  })
  // North face to the avenue, its gallery glazed between boarded bays. The
  // tiled roof comes straight down to it, with no pent below.
  f.at(w, 0, -l, 180, () => {
    const [a, b] = [0.76, 4.38]
    f.use('plaster', lime)
    f.quad([0, 0, -0.02], [w, 0, -0.02], [w, 7.45, -0.02], [0, 7.45, -0.02])
    herringbone(f, 0, w, 3.42, sill)
    rail(f, 0, w, sill - 0.02, 0.02)
    for (const [l, r] of [
      [0.06, a - 0.06],
      [b + 0.06, w - 0.06],
    ]) {
      woven(f, l, r, sill + 0.1, 6.24, 0.01)
      frieze(f, l, r, 6.24, 6.62, 0, 2)
    }
    f.use('glass', 0x1d1b18)
    f.quad([a, sill, 0.0], [b, sill, 0.0], [b, 6.35, 0.0], [a, 6.35, 0.0])
    const p = (b - a) / 5
    for (let i = 0; i < 5; i++) {
      if (i !== 1) screen(f, a + i * p, sill + 0.08, 0.02 + (i % 2) * 0.02, p, 1.42, 3, 1, 0.35)
      screen(f, a + i * p, sill + 1.5, 0.03, p, 0.32, 2, 1, 0.03)
    }
    f.use('plaster', lime)
    f.box(w - 0.55, 6.6, -0.08, 1.1, 0.85, 0.1)
    boards(f, 0.06, w - 0.06, 6.4, 7.06, 0.012, 0.2, 0x5f4a33)
    frieze(f, 0, w, 7.06, 7.4, 0.012, 1.15)
    balustrade(f, a, b, 6, sill)
    f.use('wood', bamboo)
    f.bar([0.08, sill + 1.1, 0.045], [a - 0.04, sill + 0.4, 0.045], 0.03)
    for (const x of [0, a, b, w]) post(f, x, x === 0 || x === w ? 0 : sill, 7.4, 0)
    rail(f, 0, w, 6.62, 0.02, 0.1)
    // Ground floor under a low shingled lean-to, screens the whole width.
    frieze(f, 0, w - 0.1, 2.78, 3.18, 0.01, 1.7)
    f.use('glass', 0x2a2722)
    f.quad([0.1, 0.9, 0.0], [5.25, 0.9, 0.0], [5.25, 2.78, 0.0], [0.1, 2.78, 0.0])
    for (let i = 0; i < 5; i++) screen(f, 0.1 + i * 1.03, 0.95, 0.03, 1.02, 1.8, 3, 4, 0.1)
    boards(f, 0, w, 0.12, 0.9, 0.015, 0.2, 0x5f4a33)
    rail(f, 0, w, 0.86, 0.04, 0.1)
    rail(f, 0, w, 2.72, 0.03, 0.1)
    leanTo(f, -0.1, w - 0.25, 3.45, 3.08, 0.8)
  })
  // Pent roofs mitre at the two southern corners.
  f.at(0, 0, 0, 90, () => pent(f, -l, 0, pentLow, pentHigh, 0.86, 1, [1, 1], 0))
  pent(f, 0, w, pentLow, pentHigh, 0.86, 1, [1, 1])
  f.at(w, 0, 0, -90, () => pent(f, 0, -wing.from, pentLow, pentHigh, 0.86, 1, [1, 0]))
  // Set-back clerestory under the tiled roof.
  frieze(f, 1, w - 1, 6.98, 7.86, -1)
  f.at(1, 0, 0, 90, () => frieze(f, -l, -1, 6.98, 7.86, 0))
  f.at(w - 1, 0, 0, -90, () => frieze(f, 1, l, 6.98, 7.86, 0))
  f.at(w / 2, 0, -0.12, 0, () =>
    irimoya(f, {
      along: l + 0.18,
      half: w / 2 - 0.12,
      eave: 7.51,
      rise: 1.46,
      inset: 0.86,
      ends: [true, true],
    }),
  )

  // Cross wing, full height without a pent roof.
  const [ww, wd] = [wing.w, wing.from - wing.to]
  const base = sill + 0.38
  f.at(w, 0, wing.from, 0, () => {
    f.use('plaster', lime)
    f.quad([0, 0, -0.01], [ww, 0, -0.01], [ww, 7.86, -0.01], [0, 7.86, -0.01])
    herringbone(f, 0, ww, 3.4, base)
    rail(f, 0, ww, base - 0.02, 0.02)
    for (const x of [0.62, 1.55, 2.36, ww]) post(f, x, x === ww ? 0 : base, 7.8, 0)
    rail(f, 0, ww, 6.32, 0.01, 0.08)
    rail(f, 0, ww, 7.02, 0.01, 0.08)
    f.use('glass', 0x141311)
    f.box(0.78, base + 0.14, -0.02, 1.4, 1.22, 0.02)
    screen(f, 0.42, base + 0.12, 0.02, 0.36, 1.24, 2, 4, 0.1)
    blind(f, 0.72, 1.48, base + 0.24, 6.32, 0.1)
    // Octagonal light, barred with bamboo, in clean plaster.
    const eight = (r: number, q: number): number[][] =>
      [
        [-0.55, -1],
        [0.55, -1],
        [1, -0.62],
        [1, 0.62],
        [0.55, 1],
        [-0.55, 1],
        [-1, 0.62],
        [-1, -0.62],
      ].map(([x, y]) => [1.95 + x * r, 5.62 + y * q])
    f.use('glass', 0x1d1b18)
    f.slab(eight(0.2, 0.37), 0, 0.012)
    f.use('wood', honey)
    f.slab(eight(0.225, 0.4), 0.008, 0.02, [eight(0.195, 0.365)])
    f.use('wood', bamboo)
    for (const x of [-0.1, 0, 0.1]) f.box(1.95 + x, 5.27, 0.018, 0.016, 0.7, 0.016)
    for (const y of [-0.2, -0.07, 0.07, 0.2]) f.box(1.95, 5.62 + y, 0.022, 0.38, 0.014, 0.014)
    woven(f, 2.42, ww - 0.06, base + 0.1, 6.32, 0.012)
    awning(f, 0, 2.62, 7, 0.5)
  })
  f.at(w + ww, 0, wing.from, -90, () => {
    // Dark bark boards laid flat behind bamboo laths.
    f.use('plaster', lime)
    f.quad([0, 0, -0.01], [wd, 0, -0.01], [wd, 7.86, -0.01], [0, 7.86, -0.01])
    const n = 9
    for (let i = 0; i < n; i++)
      for (let y = 3.5; y < 7; y += 0.19) {
        f.use('wood', [bark, 0x6d5036, 0x4d3826, 0x8a6844][Math.floor(f.random() * 4)], f.vary(0.2))
        const [a, b] = [0.06 + (i * (wd - 0.12)) / n, 0.06 + ((i + 1) * (wd - 0.12)) / n]
        f.quad([a, y, 0.012], [b, y, 0.012], [b, y + 0.185, 0.006], [a, y + 0.185, 0.006])
      }
    f.use('wood', 0xc6b48b)
    for (let i = 0; i <= n; i++)
      f.tube(
        [
          [0.06 + (i * (wd - 0.12)) / n, 3.5, 0.024],
          [0.06 + (i * (wd - 0.12)) / n, 7.02, 0.024],
        ],
        0.017,
        5,
      )
    for (const x of [0, wd / 2, wd]) post(f, x, x === wd / 2 ? 7.05 : 0, 7.8, 0)
    rail(f, 0, wd, 7.0, 0.02, 0.09)
  })
  f.at(w + ww, 0, wing.to, 180, () => {
    f.use('plaster', lime)
    f.quad([0, 0, 0], [ww, 0, 0], [ww, 7.86, 0], [0, 7.86, 0])
    const low = sill + 0.29
    herringbone(f, 0, ww, 3.1, low, 0.012)
    rail(f, 0, ww, low - 0.02, 0.03)
    woven(f, 0.06, 0.8, low + 0.1, 6.86, 0.02)
    woven(f, 0.88, ww - 0.05, low + 0.1, 6.12, 0.02)
    boards(f, 0.88, ww - 0.05, 6.4, 6.86, 0.02, 0.2, 0x5f4a33)
    rail(f, 0.8, ww, 6.1, 0.03, 0.06)
    rail(f, 0, ww, 6.88, 0.03, 0.09)
    for (const x of [0, 0.84, ww]) post(f, x, x ? low : 0, 7.8, 0.02)
    leanTo(f, -0.7, ww, 7.02, 6.84, 0.45)
    // White screens and a barred window below their own strip of shingles.
    boards(f, 0, ww, 0.1, 2.95, 0.015, 0.2, 0x5f4a33)
    f.use('plaster', 0xefe9da)
    for (const x of [0.08, 0.7]) f.box(x + 0.27, 0.95, 0.04, 0.54, 1.45, 0.03)
    f.use('glass', 0x211e1a)
    f.box(2.25, 0.95, 0.03, 1.7, 1.55, 0.02)
    for (let i = 0; i < 3; i++) screen(f, 1.4 + i * 0.57, 0.95, 0.05, 0.56, 1.55, 3, 5, 0.1)
    leanTo(f, -0.4, ww, 3.12, 2.84, 0.7)
  })
  f.at(9.71, 0, -6.165, -90, () =>
    irimoya(f, {
      along: 9.71 - w / 2,
      half: 2.645,
      eave: 7.51,
      rise: 1.46,
      inset: 0.86,
      ends: [true, false],
    }),
  )
}

function porch(f: Form) {
  // Entrance under its own gabled roof, set across the west front.
  f.at(-2.5, 0, -1.65, 90, () => {
    irimoya(f, { along: 3.2, half: 3.02, eave: 3.05, rise: 1.45, inset: 0.8, ends: [true, false] })
    for (const x of [-0.83, 2.42]) {
      f.use('stone', 0xa39c8e)
      f.box(x, 0, -0.32, 0.36, 0.14, 0.36, 0.02)
      f.use('wood', honey)
      f.box(x, 0.14, -0.32, 0.21, 2.9, 0.21, 0.015)
    }
    f.use('wood', honey)
    f.box(0.8, 2.6, -0.32, 4.4, 0.24, 0.17, 0.015)
    f.box(0, 2.96, -0.34, 5.6, 0.12, 0.14, 0.01)
    f.slab(
      [
        [0.55, 2.84],
        [1.05, 2.84],
        [0.98, 2.92],
        [0.88, 2.94],
        [0.8, 2.99],
        [0.72, 2.94],
        [0.62, 2.92],
      ],
      -0.26,
      0.07,
      [],
      true,
    )
  })
  f.at(0, 0, 0, 90, () => {
    f.use('wood', 0x2f261d)
    f.quad([-8.2, 0, 0.03], [-0.4, 0, 0.03], [-0.4, 3.45, 0.03], [-8.2, 3.45, 0.03])
    for (let i = 0; i < 7; i++) screen(f, -7.96 + i * 1.02, 0.3, 0.12, 1, 2.2, 5, 3, 0.55)
    boards(f, -8.2, -0.75, 0, 0.62, 0.1, 0.16, 0x7c6040)
    f.use('plaster', lime)
    f.box(-0.4, 0, 0.12, 0.7, 2.9, 0.1)
    f.use('stone', 0xa9a293)
    for (const [x, z, r] of [
      [-3.7, 0.7, 0.35],
      [-3.9, 1.3, 0.3],
      [-3.5, 1.65, 0.28],
    ])
      f.at(x, 0, z, f.random() * 60, () =>
        f.lathe(
          0,
          0,
          [
            [0, r],
            [0.05, r],
            [0.07, r * 0.88],
            [0.07, 0],
          ],
          9,
        ),
      )
  })
  // Lean-to of the same tiles along the garden side.
  f.at(-0.2, 3.02, 1.05, 0, () =>
    tiles(
      f,
      [
        [0, 0],
        [5.6, 0],
        [5.6, 1],
        [0, 1],
      ],
      0.55,
    ),
  )
  for (const x of [0.1, 1.9, 3.7, 5.3]) post(f, x, 0, 3.05, 0.75, 0.12)
  rail(f, 0, 5.4, 2.86, 0.75)
  f.use('wood', beam)
  f.quad([-0.2, 3.52, 0], [5.4, 3.52, 0], [5.4, 2.97, 1.02], [-0.2, 2.97, 1.02])
  for (let i = 0; i < 4; i++) screen(f, 0.35 + i * 1.25, 0.45, 0.2, 1.2, 2.3, 4, 3, 0.5)
}

// Strip of shingles sloping out from a wall, laid board by board.
function leanTo(f: Form, x0: number, x1: number, top: number, low: number, reach: number) {
  const n = Math.max(2, Math.round(reach / 0.16)),
    m = Math.round((x1 - x0) / 0.4),
    p = (x1 - x0) / m
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    const y = (t: number) => top + (low - top) * t
    for (let k = 0; k < m; k++) {
      f.use('wood', 0x978d7c, f.vary(0.14))
      const [l, r] = [x0 + k * p, x0 + (k + 1) * p - 0.004]
      f.quad(
        [l, y(b) + 0.02, b * reach],
        [r, y(b) + 0.02, b * reach],
        [r, y(a) + 0.005, a * reach],
        [l, y(a) + 0.005, a * reach],
      )
      f.quad(
        [l, y(b) - 0.03, b * reach],
        [r, y(b) - 0.03, b * reach],
        [r, y(b) + 0.02, b * reach],
        [l, y(b) + 0.02, b * reach],
      )
    }
  }
  f.use('wood', beam)
  f.quad([x0, top - 0.03, 0], [x1, top - 0.03, 0], [x1, low - 0.03, reach], [x0, low - 0.03, reach])
  f.bar([x0, low - 0.01, reach], [x1, low - 0.01, reach], 0.04, 0.05)
  for (const x of [x0, x1]) f.bar([x, top - 0.01, 0], [x, low - 0.01, reach], 0.04, 0.06)
}

// Service annexe standing forward of the north-west corner, plain shingled
// gables over plaster, bamboo weave and herringbone.
function sheds(f: Form) {
  const shingle = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    ridgeZ: number,
    y: number,
    top: number,
  ) => {
    for (const [a, s] of [
      [z1, 1],
      [z0, -1],
    ] as const) {
      const n = 7
      for (let i = 0; i < n; i++) {
        const at = (t: number): [number, number] => [a + (ridgeZ - a) * t, y + (top - y) * t]
        const [p, q] = [at(i / n), at((i + 1) / n)]
        const m = Math.round((x1 - x0) / 0.4)
        for (let k = 0; k < m; k++) {
          f.use('wood', 0x8c8272, f.vary(0.16))
          const [l, r] = [x0 + ((x1 - x0) * k) / m, x0 + ((x1 - x0) * (k + 1)) / m - 0.004]
          const [e, g] = [p[1] + 0.03, q[1] + 0.008]
          const d = p[1] - 0.04
          const [c, o] = s > 0 ? [l, r] : [r, l]
          f.quad([c, e, p[0]], [o, e, p[0]], [o, g, q[0]], [c, g, q[0]])
          f.quad([c, d, p[0]], [o, d, p[0]], [o, e, p[0]], [c, e, p[0]])
        }
      }
      f.use('wood', beam)
      if (s > 0)
        f.quad([x0, top - 0.04, ridgeZ], [x1, top - 0.04, ridgeZ], [x1, y - 0.03, a], [x0, y - 0.03, a])
      else
        f.quad([x1, top - 0.04, ridgeZ], [x0, top - 0.04, ridgeZ], [x0, y - 0.03, a], [x1, y - 0.03, a])
      f.bar([x0, y - 0.02, a], [x0, top - 0.02, ridgeZ], 0.05, 0.1)
      f.bar([x0, y - 0.03, a], [x1, y - 0.03, a], 0.05, 0.06)
    }
    f.use('metal', 0x7f8080)
    f.bar([x0 - 0.03, top + 0.02, ridgeZ], [x1, top + 0.02, ridgeZ], 0.16, 0.035)
  }
  // Plaster body with its gable to the west.
  const body = (x: number, x1: number, z0: number, z1: number, eave: number, top: number) => {
    const mid = (z0 + z1) / 2
    f.use('plaster', lime)
    f.box((x + x1) / 2, 0, mid, x1 - x - 0.1, eave, z1 - z0 - 0.02)
    f.at(x, 0, 0, 90, () => {
      const front = [
        [z0, 0],
        [z1, 0],
        [z1, eave],
        [mid, top - 0.05],
        [z0, eave],
      ]
      f.use('plaster', lime)
      f.slab(front, -0.06, 0.06)
      f.use('wood', beam)
      f.box(mid, eave, 0.01, 0.09, top - eave - 0.1, 0.06)
      f.box(mid, eave - 0.05, 0.012, z1 - z0, 0.11, 0.06)
      for (const z of [z0 + 0.05, z1 - 0.05]) f.box(z, 0, 0.012, 0.11, eave, 0.08)
    })
  }
  const [x0, x1, z0, z1] = [-4.18, 0, -8.33, -5.83],
    [low, white] = [1.18, 2.53]
  body(x0, x1, z0, z1, 3.21, 3.8)
  shingle(-4.75, 0.24, -8.88, -5.28, -7.08, 3.19, 3.85)
  body(-0.5, 0.4, -8, -6.2, 3.8, 4.33)
  shingle(-0.93, 0.63, -8.43, -5.93, -7.17, 3.85, 4.4)
  f.at(x0, 0, 0, 90, () => {
    // Barred opening to the west, a reed blind let down across it.
    herringbone(f, z0, z1, 0.16, low, 0.012)
    f.use('wood', 0x31281e)
    f.quad([z0, low, 0.012], [z1, low, 0.012], [z1, white, 0.012], [z0, white, 0.012])
    f.use('wood', honey)
    for (let i = 1; i < 24; i++) f.box(z0 + (i * (z1 - z0)) / 24, low, 0.03, 0.028, white - low, 0.03)
    for (const x of [-7.58, -6.5]) f.box(x, low, 0.04, 0.06, white - low, 0.05)
    blind(f, -7.92, -7.08, 1.1, 2.24, 0.5)
    rail(f, z0, z1, low - 0.04, 0.03, 0.08)
    rail(f, z0, z1, white - 0.04, 0.02, 0.07)
    leanTo(f, z0 - 0.02, z1 - 0.02, 2.53, 2.27, 0.72)
    f.use('stone', 0xb7ac96)
    f.box((z0 + z1) / 2, 0, 0.03, z1 - z0 + 0.1, 0.16, 0.16)
  })
  f.at(0, 0, z0, 180, () => {
    // To the avenue, a cusped window in clean plaster beside bamboo weave.
    const [a, b, c, d] = [0, 0.74, 2.43, 4.12]
    herringbone(f, a, d, 0.16, low, 0.012)
    f.use('wood', 0x31281e)
    f.quad([a, low, 0.012], [b, low, 0.012], [b, white, 0.012], [a, white, 0.012])
    f.use('wood', honey)
    for (let i = 1; i < 7; i++) f.box((i * b) / 7, low, 0.03, 0.028, white - low, 0.03)
    woven(f, c + 0.05, d, low, white, 0.012)
    const window = (r: number) => [
      [1.17 - r, 1.27 - r],
      [2 + r, 1.27 - r],
      [2.02 + r, 2],
      [1.95 + r, 2.13],
      [1.8, 2.22 + r],
      [1.37, 2.22 + r],
      [1.22 - r, 2.13],
      [1.15 - r, 2],
    ]
    f.use('glass', 0x1d1b18)
    f.slab(window(0), 0.004, 0.008)
    f.use('wood', beam)
    f.slab(window(0.035), 0.006, 0.02, [window(0)])
    f.use('wood', bamboo)
    for (let i = 1; i < 8; i++) f.box(1.17 + i * 0.104, 1.28, 0.014, 0.014, 0.9, 0.014)
    for (const y of [1.5, 1.75, 2]) f.box(1.585, y, 0.018, 0.83, 0.014, 0.012)
    for (const x of [a, b, c, d]) post(f, x, 0, 3.2, 0.01, 0.1)
    rail(f, a, d, low - 0.04, 0.03, 0.08)
    rail(f, c, d, white - 0.03, 0.02, 0.06)
    leanTo(f, -0.2, c + 0.1, 2.86, 2.62, 0.5)
    f.use('stone', 0xb7ac96)
    f.box((a + d) / 2, 0, 0.03, d - a + 0.1, 0.16, 0.16)
  })
  f.at(0, 0, z1, 0, () => {
    // Side door towards the entrance court under a small shingled hood.
    for (const x of [-4.13, -3.83, -2.44, -1.62, -0.1]) post(f, x, 0, 3.2, 0.01, 0.09)
    rail(f, -4.13, 0, 2.66, 0.01, 0.07, 0.08)
    f.use('wood', 0x31281e)
    f.quad([-3.78, 0.1, 0.012], [-2.5, 0.1, 0.012], [-2.5, 2.36, 0.012], [-3.78, 2.36, 0.012])
    screen(f, -3.78, 0.12, 0.03, 0.64, 2.2, 3, 4, 0.7)
    screen(f, -3.14, 0.12, 0.05, 0.64, 2.2, 3, 4, 0.7)
    leanTo(f, -3.95, -1.3, 2.66, 2.38, 0.65)
  })
  // Boarded link from the annexe to the porch.
  f.use('wood', 0x7b6a54)
  f.quad([-1.9, 2.6, -5.83], [-1.9, 2.6, -4.4], [0, 2.95, -4.4], [0, 2.95, -5.83])
  f.quad([0, 2.92, -5.83], [0, 2.92, -4.4], [-1.9, 2.57, -4.4], [-1.9, 2.57, -5.83])
  f.use('wood', beam)
  for (let i = 0; i <= 6; i++)
    f.bar([-1.9, 2.55, -5.75 + i * 0.22], [0, 2.9, -5.75 + i * 0.22], 0.04, 0.05)
}

// Long low rooms on the garden, their screens between slim posts.
function rooms(f: Form) {
  const [x0, x1, z] = [5.77, japan.rooms, -3.7],
    floor = 0.6,
    head = 2.75
  const step = 1.92,
    n = Math.round((x1 - x0) / step),
    p = (x1 - x0) / n
  f.use('wood', 0x5b4c3a)
  f.quad([x0, floor, z - 2.6], [x1, floor, z - 2.6], [x1, head, z - 2.6], [x0, head, z - 2.6])
  f.use('plaster', 0xcfc7b4)
  f.quad(
    [x0, floor + 0.3, z - 2.58],
    [x1, floor + 0.3, z - 2.58],
    [x1, head - 0.2, z - 2.58],
    [x0, head - 0.2, z - 2.58],
  )
  f.use('wood', honey)
  f.quad(
    [x0, floor + 0.01, z],
    [x1, floor + 0.01, z],
    [x1, floor + 0.01, z - 2.6],
    [x0, floor + 0.01, z - 2.6],
  )
  f.box((x0 + x1) / 2, floor - 0.14, z + 0.08, x1 - x0, 0.15, 0.3, 0.01)
  boards(f, x0, x1, head, 3.05, z + 0.02, 0.24, 0x6d5a45)
  rail(f, x0, x1, head - 0.1, z + 0.02, 0.12, 0.1)
  for (let i = 0; i < n; i++) {
    const x = x0 + i * p
    post(f, x, 0, head + 0.2, z + 0.02, 0.11)
    f.use('stone', 0x9b9486)
    f.box(x, 0, z + 0.02, 0.28, 0.1, 0.28, 0.02)
    if (i % 4 === 1) continue
    for (let k = 0; k < 2; k++)
      if (i % 3 !== 2 || k)
        screen(
          f,
          x + 0.06 + (k * (p - 0.06)) / 2,
          floor + 0.02,
          z - 0.02 - k * 0.045,
          (p - 0.04) / 2,
          head - floor - 0.12,
          3,
          4,
          0.42,
        )
  }
  // Bark-shingled slope above, broken by the overlapping tiled hall.
  const eave = 2.88,
    top = 3.52,
    front = -2.9
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < Math.round((x1 - x0) / 0.36); i++) {
      const w = (x1 - x0) / Math.round((x1 - x0) / 0.36),
        l = x0 - 0.5 + i * w
      const a = j / 7,
        b = (j + 1) / 7
      f.use('wood', 0x857a69, f.vary(0.15))
      const point = (t: number, lift: number): [number, number] => [
        eave + (top - eave) * t + lift,
        front + (-4.4 - front) * t,
      ]
      const [[ya, za], [yb, zb]] = [point(a, 0.03), point(b, 0.01)]
      f.quad([l, ya, za], [l + w - 0.004, ya, za], [l + w - 0.004, yb, zb], [l, yb, zb])
      f.quad([l, ya - 0.022, za], [l + w - 0.004, ya - 0.022, za], [l + w - 0.004, ya, za], [l, ya, za])
    }
  f.use('wood', 0x7a644a)
  f.quad(
    [x0 - 0.5, top - 0.03, -4.4],
    [x1, top - 0.03, -4.4],
    [x1, eave - 0.03, front],
    [x0 - 0.5, eave - 0.03, front],
  )
  f.use('metal', 0x54483d)
  f.tube(
    [
      [x0 - 0.5, eave - 0.05, front + 0.05],
      [x1, eave - 0.05, front + 0.05],
    ],
    0.05,
    7,
  )
  f.tube(
    [
      [11.2, eave - 0.05, front],
      [11.6, eave - 0.3, front - 0.4],
      [11.7, eave - 0.5, z + 0.12],
      [11.7, 0.1, z + 0.12],
    ],
    0.045,
    7,
  )
  // Tiled exhibition halls behind.
  const hall = (a: number, b: number, z0: number, z1: number, low: number, rise: number) => {
    f.use('plaster', lime)
    // The body stops behind the open rooms, only its frieze rides above them.
    const front = Math.min(z1 - 0.7, -6.35)
    f.box((a + b) / 2, 0, (z0 + 0.7 + front) / 2, b - a - 1.4, low + 0.35, front - z0 - 0.7)
    frieze(f, a + 0.7, b - 0.7, 3.45, low + 0.02, z1 - 0.7, 1.5)
    f.at(a, 0, (z0 + z1) / 2, 90, () =>
      irimoya(f, { along: b - a, half: (z1 - z0) / 2, eave: low, rise, inset: 1, ends: [true, true] }),
    )
  }
  hall(8.95, 13.4, -7.4, -3.75, 4.05, 0.95)
  hall(11.6, 18.2, -8.5, -2.7, 4.05, 1.55)
  // Avenue side of the halls, boarded below a shingled lean-to.
  f.at(0, 0, -7.95, 180, () => {
    f.use('plaster', lime)
    f.box(-13.2, 0, -0.5, 8.6, 3.9, 1)
    frieze(f, -17.5, -8.9, 3.2, 3.9, 0.01, 1.1)
    boards(f, -17.5, -8.9, 0.1, 3.15, 0.012, 0.2, 0x5f4a33)
    leanTo(f, -14, -8.85, 3.24, 2.73, 1.1)
    for (const x of [-13.9, -11.8, -10.3, -9.05]) post(f, x, 0, 2.8, 1, 0.09)
  })
}

function fence(f: Form) {
  const { x, z, height } = japan.fence
  const [g0, g1] = japan.gate
  const run = (a: number, b: number, sign: boolean) => {
    boards(f, a, b, 0.05, height - 0.28, 0, 0.17, weathered, 0.2)
    boards(f, a, b, 0.05, height - 0.28, -0.05, 0.17, weathered, 0.2)
    const n = Math.max(1, Math.round((b - a) / 1.45))
    for (let i = 0; i <= n; i++) post(f, a + ((b - a) * i) / n, 0, height, 0.01, 0.085)
    f.use('wood', bamboo)
    for (const y of [0.42, 0.86, 1.3, height - 0.27])
      for (const d of [0.045])
        f.tube(
          [
            [a, y, d],
            [b, y, d],
          ],
          0.019,
          6,
        )
    // Natural slab with a waney edge between two thin rails.
    const top: number[][] = [],
      m = Math.round((b - a) / 0.16)
    for (let i = 0; i <= m; i++)
      top.push([a + ((b - a) * i) / m, height - 0.09 + 0.025 * Math.sin(i * 1.3) * f.random()])
    f.use('wood', 0xa1885f)
    f.slab([[b, height - 0.2], [a, height - 0.2], ...top], -0.012, 0.024, [], true)
    rail(f, a, b, height - 0.03, 0.01, 0.04, 0.07)
    if (sign) {
      const c = sign ? b - 0.55 : a
      f.use('wood', 0x6b563c)
      f.box(c, 1.6, 0.075, 0.42, 0.24, 0.02, 0.005)
      f.use('stone', 0xe7dcc0)
      letters(f, 'JAPON', c, 1.67, 0.09, 0.3, 0.09, 0.012, 0.005)
    }
  }
  f.at(x, 0, 0, 90, () => {
    run(-5.82, g0 - 0.2, true)
    run(g1 + 0.2, z, false)
    for (const g of [g0, g1]) {
      // Whole trunks with their bark left on.
      f.use('wood', 0x766450)
      f.lathe(
        g,
        0,
        [
          [0, 0.185],
          [0.6, 0.18],
          [1.8, 0.172],
          [2.51, 0.168],
          [2.53, 0.16],
          [2.53, 0],
        ],
        22,
        0.055,
        7,
      )
    }
  })
  f.at(0, 0, z, 0, () => run(x, japan.fence.end, false))
  picket(
    f,
    [
      [x, -5.82],
      [x, -9],
      [7.5, -9.75],
      [8.6, -10.9],
      [12.2, -11.9],
      [japan.rooms + 0.6, -11.9],
    ],
    0.98,
  )
  picket(
    f,
    [
      [japan.fence.end, z],
      [11.4, 2.3],
      [13.4, 1.1],
      [16, 0.1],
      [21, -0.5],
      [japan.rooms + 0.6, -0.8],
      [japan.rooms + 0.6, -11.5],
    ],
    1.12,
  )
}
// Open bamboo paling, lashed to thin rails.
function picket(f: Form, line: Flat, height: number) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const at = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    const n = Math.round(l / 0.17)
    for (let k = 0; k < n; k++) {
      const h = height * (0.86 + 0.24 * f.random())
      f.use('wood', bamboo, f.vary(0.16))
      f.tube([at((k + 0.5) / n, 0), at((k + 0.5 + 0.12 * (f.random() - 0.5)) / n, h)], 0.014, 5)
    }
    f.use('wood', 0xb79a5e)
    for (const y of [0.3, 0.62, 0.9]) f.tube([at(0, y * height), at(1, y * height)], 0.015, 5)
    // A bundle of canes stands at each turn.
    f.use('wood', bamboo, 0.9)
    for (let k = 0; k < 7; k++) {
      const p = at(1, 0),
        q = (k * Math.PI) / 3.5
      f.tube(
        [
          [p[0] + 0.045 * Math.cos(q), 0, p[2] + 0.045 * Math.sin(q)],
          [p[0] + 0.045 * Math.cos(q), height * 1.35, p[2] + 0.045 * Math.sin(q)],
        ],
        0.021,
        5,
      )
    }
    f.use('metal', 0x231d17)
    f.lathe(
      at(1, 0)[0],
      at(1, 0)[2],
      [
        [height * 0.8, 0.074],
        [height * 0.83, 0.074],
      ],
      10,
    )
  }
}

// Drooping Japanese cedar beside the house, clipped bamboo and shrubs.
function conifer(f: Form, x: number, z: number, height: number, spread: number) {
  f.use('wood', 0x54412f)
  f.tube(
    [
      [x, 0, z],
      [x + 0.03, height * 0.5, z],
      [x, height, z],
    ],
    (t) => 0.085 * (1 - 0.92 * t),
    7,
  )
  const rows = Math.round(height * 6.5)
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows,
      y = 0.35 + (height - 0.35) * t,
      reach = spread * (1 - t) ** 0.8 * (0.8 + 0.35 * f.random()) + 0.05
    const arms = 7
    for (let i = 0; i < arms; i++) {
      const a = 2 * Math.PI * f.random() + i
      const r = reach * (0.7 + 0.45 * f.random())
      const at = (u: number): XYZ => [
        x + Math.cos(a) * r * u,
        y + 0.1 * r * u + (0.12 * i) / arms - 0.42 * r * u * u,
        z + Math.sin(a) * r * u,
      ]
      f.use('wood', 0x54412f)
      f.tube([at(0), at(0.5), at(1)], 0.008, 3)
      const m = 6 + Math.round(r * 40)
      for (let k = 0; k < m; k++) {
        const p = at(0.12 + 0.9 * f.random())
        const out = new Vector3(Math.cos(a) + f.random() - 0.5, -0.25, Math.sin(a) + f.random() - 0.5)
        needle(f, p, out, 0.15, [0x465b34, 0x5a7040, 0x37492b])
      }
    }
  }
}
function needle(f: Form, p: XYZ, out: Vector3, size: number, colours: number[]) {
  f.use('leaf', colours[Math.floor(f.random() * colours.length)], f.vary(0.25))
  const d = out.clone().normalize().multiplyScalar(size),
    s = new Vector3(f.random() - 0.5, f.random() - 0.5, f.random() - 0.5)
      .cross(d)
      .normalize()
      .multiplyScalar(size * 0.16)
  const n = out
    .clone()
    .add(new Vector3(0, 0.9, 0))
    .normalize()
  f.tri(
    [p[0] + s.x, p[1] + s.y, p[2] + s.z],
    [p[0] - s.x, p[1] - s.y, p[2] - s.z],
    [p[0] + d.x, p[1] + d.y - size * 0.25, p[2] + d.z],
    [n, n, n],
  )
}
function clump(f: Form, x: number, z: number, height: number, spread: number, canes: number) {
  for (let i = 0; i < canes; i++) {
    const a = f.random() * 6.283,
      r = spread * Math.sqrt(f.random()),
      h = height * (0.65 + 0.4 * f.random())
    const lean = 0.12 + 0.2 * f.random()
    const at = (t: number): XYZ => [
      x + Math.cos(a) * (r * 0.5 + lean * h * t * t),
      h * t,
      z + Math.sin(a) * (r * 0.5 + lean * h * t * t),
    ]
    f.use('wood', 0x8d8f52)
    f.tube([at(0), at(0.4), at(0.75), at(1)], (t) => 0.013 * (1 - 0.7 * t), 4)
    for (let k = 0; k < 85; k++) {
      const t = 0.22 + 0.8 * f.random(),
        p = at(t),
        b = f.random() * 6.283,
        q = 0.36 * f.random()
      needle(
        f,
        [p[0] + q * Math.cos(b), p[1] + 0.12 * (f.random() - 0.5), p[2] + q * Math.sin(b)],
        new Vector3(Math.cos(b), -0.45, Math.sin(b)),
        0.15,
        [0x74854a, 0x8a9a59, 0x5f7340],
      )
    }
  }
}
function garden(f: Form) {
  conifer(f, 0.35, 1.75, 5.1, 1.05)
  conifer(f, 9.3, -0.3, 5.6, 1.5)
  conifer(f, 18.6, -1.9, 4.2, 1.2)
  for (const [x, z, h, r, n] of [
    [3.1, 1.9, 3.3, 0.7, 12],
    [4.7, 1.8, 3.1, 0.7, 12],
    [6.4, 1.6, 3.3, 0.8, 14],
    [8, 1.7, 2.8, 0.7, 10],
    [13.8, -1.5, 3.2, 0.7, 11],
    [21.8, -2, 3, 0.8, 12],
    [-0.8, -4.5, 1.3, 0.3, 5],
  ] as const)
    clump(f, x, z, h, r, n)
  // Slatted garden chairs folded against the paling.
  for (let i = 0; i < 7; i++) {
    const x = -4.1 + i * 1.15
    f.at(x, 0, japan.fence.z + 0.31, 8 - 4 * (i % 4), () => {
      f.use('metal', 0x3c3a36)
      for (const s of [-0.19, 0.19]) {
        f.bar([s, 0, 0.2], [s, 0.86, -0.16], 0.018, 0.01)
        f.bar([s, 0, -0.18], [s, 0.45, 0.2], 0.018, 0.01)
      }
      f.use('wood', 0x9b7c4e)
      for (let k = 0; k < 6; k++) f.box(0, 0.44, -0.13 + k * 0.062, 0.4, 0.016, 0.045)
      for (const y of [0.68, 0.8]) f.box(0, y, -0.1 - (y - 0.68) * 0.42, 0.4, 0.07, 0.016)
    })
  }
}
export function japanPavilion() {
  const f = new Form(62)
  house(f)
  porch(f)
  sheds(f)
  rooms(f)
  fence(f)
  garden(f)
  return f
}

import { ShapeUtils, Vector2, Vector3 } from 'three'
import { japon, board } from '../../kit/signs/japon.ts'
import { spread } from '../../kit/signs/block.ts'
import { paling } from './plan.ts'
import { Form, raised, type XYZ } from './form.ts'

// Pavillon du Japon, Yamada and Miyamoto, framed in Japan and raised in Paris
// by Japanese carpenters. Fitted jointly to A46150S, A45712S and plate LXXXII of
// the official report, which looks at the annexe from the other side. The origin is
// the south-west corner of the two-storey house, x runs east and z south.
// Both plates agree on the eaves and ridges to about 5 cm. The eastern rooms
// leave the frame of A45712S and continue its screens at the same module.
export const japan = {
  house: { w: 5.77, l: 8.2 },
  wing: { w: 3.38, from: -4.56, to: -8.39 },
  sill: 4.5,
  fence: { x: -4.99, z: 4.2, height: 1.93, end: 4.46 },
  gate: [-3.07, -0.21],
  rooms: 25,
  // The garden rooms are drawn in the size that one photograph alone had given. Four photographs
  // together make them 7 percent larger, which gives doors of 5.8 shaku.
  size: { x: -0.418, z: 0.031, scale: 1.07 },
  // Heights of the garden rooms, before that.
  garden: { floor: 0.47, lintel: 2.115, eave: 2.53, wall: 3.2, brow: 3.57 },
}
const honey = 0xa68e74,
  beam = 0x8a7860,
  weathered = 0xb09b78,
  bark = 0x5e4630,
  lime = 0xe9e3d3,
  slate = 0x888886,
  silver = 0xaaa9a2, // shingles gone grey: A46151S
  bamboo = 0xbdad8b,
  cane = 0xa59479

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
export function tiles(f: Form, outline: Flat, slope: number, tw = 0.265, course = 0.232) {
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
export function ridge(f: Form, a: XYZ, b: XYZ, size = 1) {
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
export function crest(f: Form, p: XYZ, bearing: number, size = 1) {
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
  // A small roof with plain rafter ends and one post in its gable.
  porch?: boolean
}
// Openwork below the joint of the bargeboards: thin leafy tendrils that curl out to both
// sides from a stem, in the colour of the boards. A46150S and A46151S.
function pendant(f: Form) {
  f.use('wood', honey, 0.86)
  f.tube(
    [
      [0, 0.06, 0],
      [0.012, -0.12, 0.012],
      [-0.008, -0.27, 0],
    ],
    0.016,
    6,
  )
  for (const s of [-1, 1])
    for (const [from, reach, drop, curl] of [
      [0.02, 0.37, 0.1, 0.055],
      [-0.05, 0.29, 0.15, 0.05],
      [-0.12, 0.17, 0.15, 0.04],
    ]) {
      const line: XYZ[] = []
      for (let i = 0; i <= 5; i++) {
        const t = i / 5
        line.push([s * reach * t, from - drop * t * t, 0.02 * Math.sin(3 * t)])
      }
      // The tip rolls back up over itself.
      for (let i = 1; i <= 6; i++) {
        const a = i * 0.8,
          c = curl * (1 - 0.09 * i)
        line.push([s * (reach + c * Math.sin(a)), from - drop + curl - c * Math.cos(a), 0.004 * i])
      }
      f.tube(line, 0.012, 5)
      // Short leaves off the back of every tendril.
      for (const t of [0.4, 0.72]) {
        const x = s * reach * t,
          h = from - drop * t * t
        f.tube(
          [
            [x, h, 0.01],
            [x + s * 0.04, h + 0.028, 0.02],
            [x + s * 0.085, h + 0.022, 0.016],
          ],
          0.01,
          5,
        )
      }
    }
}

// The pale pendant of the large gables: a point between two curled lobes (A46150S).
function gegyo(f: Form, y: number, z: number) {
  const half = [
    [0.09, -0.06],
    [0.26, -0.07],
    [0.33, -0.15],
    [0.23, -0.2],
    [0.13, -0.17],
    [0.09, -0.27],
    [0, -0.38],
  ]
  f.use('wood', 0xe0d3b8)
  const line = [
    [0, 0],
    ...half,
    ...half
      .slice(0, -1)
      .reverse()
      .map(([x, h]) => [-x, h]),
  ]
  f.slab(
    line.map(([x, h]) => [x, y + h]),
    z,
    0.05,
    [],
    true,
  )
}

// Hip-and-gable roof in a frame whose +z end is the visible gable. Its ridge
// runs from z = 0 back to z = -along over a plan 2 × half wide.
function irimoya(
  f: Form,
  { along, half, eave, rise, inset: g, ends, rafters = true, porch = false }: Roof,
) {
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
    if (!porch)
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
        under.push([x, y - (porch ? 0.17 : 0.24) - 0.1 * t * t])
      }
      f.use('wood', porch ? honey : 0xc9b594)
      f.slab([...out, ...under.reverse()], z + lip - 0.1, 0.07, [], true)
    }
    if (porch) f.at(0, top - 0.3, z + lip - 0.05, 0, () => pendant(f), 0, 0.68)
    else gegyo(f, top - 0.24, z + lip - 0.03)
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
  // They stand half a metre apart, 5 cm wide, with a larger white block under each hip.
  const row = (x0: number, z0: number, bearing: number, length: number, hip: boolean) =>
    f.at(x0, eave, z0, bearing, () => {
      if (hip)
        f.at(0.1, 0, -0.1, 45, () => {
          f.use('wood', beam)
          f.bar([0, -0.19, 0], [0, -0.19 + 0.8 * slope, -1.1], 0.09, 0.11)
          if (porch) return
          f.use('stone', 0xf4f0e4)
          f.box(0, -0.25, 0.012, 0.095, 0.11, 0.014)
        })
      f.use('wood', beam)
      f.box(length / 2, -0.13, -0.1, length - 0.14, 0.125, 0.05)
      f.quad(
        [0.9, -0.12 + 0.85 * slope, -0.95],
        [length - 0.9, -0.12 + 0.85 * slope, -0.95],
        [length - 0.1, -0.12, -0.08],
        [0.1, -0.12, -0.08],
      )
      const n = Math.round(length / 0.5)
      for (let i = 0; i <= n; i++) {
        const x = 0.09 + (i * (length - 0.18)) / n
        f.use('wood', beam)
        // Near a corner they stop short, under the hip.
        const reach = Math.min(0.84, Math.max(0.08, Math.min(x, length - x) - 0.1))
        f.bar([x, -0.17, -0.06], [x, -0.17 + 0.95 * reach * slope, -0.06 - reach], 0.06, 0.075)
        if (porch) continue
        f.use('stone', 0xdcd5c4)
        f.box(x, -0.196, -0.045, 0.044, 0.05, 0.012)
      }
    })
  row(-half, -along, 90, along, ends[1])
  row(half, 0, -90, along, ends[0])
  if (ends[0]) row(-half, 0, 0, 2 * half, true)
  if (ends[1]) row(half, -along, 180, 2 * half, true)
}

// Herringbone cladding. Boards rise and fall in alternate split-bamboo bays.
// Bark in the end wall of the upper floor: brown, tawny and nearly black (A45712S).
const bands = [0x7b634b, 0x8b6f4f, 0x665342, 0x4f443a, 0x9a7d59, 0x745a42]
const sawn = [0x8d7655, 0x9c8562, 0x7a6448, 0xa8936f, 0x5b4935, 0x86704f, 0x6b5740]
function herringbone(f: Form, x0: number, x1: number, y0: number, y1: number, z = 0) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.36)),
    w = (x1 - x0) / n,
    b = 0.07
  for (let i = 0; i < n; i++) {
    const [l, r] = [x0 + i * w, x0 + (i + 1) * w]
    const s = i % 2 ? 1 : -1
    for (let y = y0 - w; y < y1 + w; y += b) {
      const a = y - (s * w) / 2,
        c = y + (s * w) / 2
      const clip = (v: number) => Math.min(y1, Math.max(y0, v))
      const [a0, a1, c0, c1] = [clip(a), clip(a + b - 0.006), clip(c), clip(c + b - 0.006)]
      if (a1 - a0 + c1 - c0 < 0.01) continue
      // Sawn from outer planks: dark and pale lie side by side (A45712S).
      f.use('wood', sawn[Math.floor(f.random() * sawn.length)], f.vary(0.2))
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
  // The slant of the twill turns every few strips, up the wall, so that it stands in upright
  // zigzags 16 cm wide (A45712S).
  f.use('weave', 0xb49c78, f.vary(0.06))
  const n = Math.max(1, Math.round((y1 - y0) / 0.058)),
    h = (y1 - y0) / n
  for (let i = 0; i < n; i++) {
    const [l, u] = [y0 + i * h, y0 + (i + 1) * h]
    const [a, b] = i % 2 ? [0.119, 0] : [0, 0.119]
    const [u0, u1] = [x0 * 1.5, x1 * 1.5]
    f.quad([x0, l, z], [x1, l, z], [x1, u, z], [x0, u, z], [u0, a, u1, a, u1, b, u0, b])
  }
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
// What stands behind the glass of a screen, read from CNAM-II-82: drawn paper, a dim
// room with paper further in, or a dark one.
const paper = 0xb9b09c
const dim = 0x767061
const dark = 0x413e36
// Sliding screen, read from the close view in A47063S and joined from separate
// members. Tall ones have panes in the proportions 1:2:1 with a short row above
// and below, over a board. Little brackets round every corner, with a nick
// where they meet the bars.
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
  { clear = false, panels = 1, behind = dark } = {},
) {
  const tall = h > 1.5 && kick > 0.2,
    stile = 0.036,
    bar = 0.019,
    head = 0.042
  const cols = nx === 3 && w > 0.6 ? [1, 2, 1] : Array<number>(nx).fill(1),
    rows = tall
      ? [0.26, 0.7, 0.29]
      : ny > 2 && kick <= 0.1
        ? [0.2, 0.66, 0.5]
        : Array<number>(ny).fill(1)
  const tone = f.vary(0.05)
  const wood = (v = 0.04) => f.use('wood', 0xb8a483, tone * f.vary(v))
  wood()
  for (const s of [0, 1]) f.box(x + (s ? w - stile / 2 : stile / 2), y, z, stile, h, 0.036, 0.003)
  const across = (at: number, tallness: number, depth: number) => {
    wood()
    f.box(x + w / 2, at, z, w - 2 * stile, tallness, depth, 0.003)
  }
  across(y + h - head, head, 0.032)
  across(y, 0.062, 0.032)
  const [l, r, b, t] = [x + stile, x + w - stile, y + kick, y + h - head]
  // Bracket in the corner at (cx, cy), opening towards (i, j).
  const round = (cx: number, cy: number, i: number, j: number, size: number) => {
    const nick = size * 0.17,
      reach = size - nick
    const p = [
      [cx, cy],
      [cx + i * size, cy],
      [cx + i * size, cy + j * nick],
    ]
    for (let k = 1; k < 4; k++) {
      const a = (k * Math.PI) / 8
      p.push([cx + i * (size - reach * Math.sin(a)), cy + j * (size - reach * Math.cos(a))])
    }
    p.push([cx + i * nick, cy + j * size], [cx, cy + j * size])
    f.slab(p, z - 0.008, 0.017)
  }
  const pane = (x0: number, x1: number, y0: number, y1: number) => {
    const size = Math.min(0.052, (x1 - x0) * 0.3, (y1 - y0) * 0.3)
    for (const i of [0, 1])
      for (const j of [0, 1]) round(i ? x1 : x0, j ? y1 : y0, i ? -1 : 1, j ? -1 : 1, size)
  }
  const share = (from: number, to: number, parts: number[]) => {
    const unit = (to - from - (parts.length - 1) * bar) / parts.reduce((a, c) => a + c, 0)
    let at = from
    return parts.map((v): [number, number] => {
      const start = at
      at += v * unit + bar
      return [start, start + v * unit]
    })
  }
  const [u, v] = [share(l, r, cols), share(b, t, rows)]
  for (const [, e] of u.slice(0, -1)) {
    wood()
    f.box(e + bar / 2, b, z, bar, t - b, 0.024, 0.003)
  }
  for (const [, e] of v.slice(0, -1)) across(e, bar, 0.026)
  wood(0.02)
  for (const [x0, x1] of u) for (const [y0, y1] of v) pane(x0, x1, y0, y1)
  if (kick > 0.1) {
    // Board let into a groove, its grain running across.
    across(b - 0.034, 0.034, 0.032)
    f.use('wood', 0xa38f70, tone * f.vary(0.08))
    f.quad(
      [l, y + 0.05, z - 0.004],
      [r, y + 0.05, z - 0.004],
      [r, b - 0.03, z - 0.004],
      [l, b - 0.03, z - 0.004],
    )
    f.quad(
      [r, y + 0.05, z - 0.01],
      [l, y + 0.05, z - 0.01],
      [l, b - 0.03, z - 0.01],
      [r, b - 0.03, z - 0.01],
    )
    const parts = share(l, r, Array<number>(panels).fill(1))
    wood()
    for (const [, e] of parts.slice(0, -1))
      f.box(e + bar / 2, y + 0.06, z, bar, kick - 0.09, 0.026, 0.003)
    if (panels > 1) for (const [x0, x1] of parts) pane(x0, x1, y + 0.062, b - 0.034)
  }
  if (clear) f.use('pane', 0xdfe6e2)
  else f.use('glass', behind)
  f.quad([l, b, z - 0.002], [r, b, z - 0.002], [r, t, z - 0.002], [l, t, z - 0.002])
}
export function post(f: Form, x: number, y0: number, y1: number, z: number, w = 0.12) {
  f.use('wood', beam, f.vary(0.06))
  f.box(x, y0, z, w, y1 - y0, w, 0.008)
}
export function rail(f: Form, x0: number, x1: number, y: number, z: number, h = 0.13, d = 0.14) {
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
  // Dark boards close the hood in front and at both ends.
  f.use('wood', 0x54483a)
  f.box((x0 + x1) / 2, y - 0.33, reach, x1 - x0 + 0.04, 0.075, 0.022, 0.004)
  for (const x of [x0, x1]) f.bar([x, y - 0.03, 0], [x, y - 0.29, reach], 0.022, 0.075)
  f.use('wood', bamboo)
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
  f.use('metal', silver)
  f.quad([l, low, reach], [r, low, reach], [R, high, -inner], [L, high, -inner])
  f.use('wood', 0x8d7049)
  f.quad(
    [L, high - 0.05, -inner],
    [R, high - 0.05, -inner],
    [r, low - 0.05, reach],
    [l, low - 0.05, reach],
  )
  f.quad([l, low - 0.05, reach], [r, low - 0.05, reach], [r, low, reach], [l, low, reach])
  f.use('metal', silver, 0.92)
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

// Boarded balustrade pierced by split octagons (A46151S), a light rail above.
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
      // Half of an eight-sided opening, with a narrow board left in the middle.
      const half = [
        [0, -0.135],
        [0.06, -0.125],
        [0.15, -0.018],
        [0.15, 0.018],
        [0.06, 0.125],
        [0, 0.135],
      ].map(([u, v]) => [x + p / 2 + s * (0.026 + u), sill + 0.235 + v])
      f.slab(half, 0.074, 0.004, [], true)
    }
  }
}

function house(f: Form) {
  const { house: h, wing, sill } = japan
  const [w, l] = [h.w, h.l]
  const pentLow = 6.61,
    pentHigh = 7.23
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
    // It runs on behind the end posts, or the sky shows past it from the side.
    const [from, to] = [a - 0.8, b + 0.86]
    f.quad([from, sill, -0.5], [to, sill, -0.5], [to, 6.2, -0.5], [from, 6.2, -0.5])
    for (let i = 0; i < 8; i++) {
      const p = (b - a) / 8,
        x = a + i * p
      if (i !== 2 && i !== 5)
        screen(f, x + 0.02, sill + 0.05, -0.32 - (i % 2) * 0.05, p - 0.02, 1.62, 3, 4, 0.1, {
          behind: [dim, dim, dark, paper, dim, dark, dim, paper][i],
        })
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
    // The veranda below is drawn with the garden rooms, in court().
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
    f.quad([0, 0, -0.02], [w, 0, -0.02], [w, 6.6, -0.02], [0, 6.6, -0.02])
    f.quad([0, 6.6, -0.02], [w - 1, 6.6, -0.02], [w - 1, 7.45, -0.02], [0, 7.45, -0.02])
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
      if (i !== 1)
        screen(f, a + i * p, sill + 0.08, 0.02 + (i % 2) * 0.02, p, 1.42, 3, 1, 0.35, {
          behind: [dark, dark, dim, dim, paper][i],
        })
      screen(f, a + i * p, sill + 1.5, 0.03, p, 0.32, 2, 1, 0.03, { behind: i ? paper : dim })
    }
    f.use('plaster', lime)
    // The end of the pent roof is a low wedge. The upper wall starts a metre in, as on the west.
    f.slab(
      [
        [w - 1.02, 6.55],
        [w, 6.55],
        [w, 6.6 + (0.86 / 1.86) * (pentHigh - pentLow) - 0.06],
        [w - 1.02, pentHigh - 0.04],
      ],
      -0.13,
      0.1,
      [],
      true,
    )
    boards(f, 0.06, w - 0.06, 6.4, 6.84, 0.012, 0.2, 0x5f4a33)
    boards(f, 0.06, w - 1, 6.84, 7.06, 0.012, 0.2, 0x5f4a33)
    frieze(f, 0, w - 1, 7.06, 7.4, 0.012, 1.15)
    balustrade(f, a, b, 6, sill)
    f.use('wood', bamboo)
    f.bar([0.08, sill + 1.1, 0.045], [a - 0.04, sill + 0.4, 0.045], 0.03)
    for (const x of [0, a, b, w]) post(f, x, x === 0 || x === w ? 0 : sill, x === w ? 6.78 : 7.4, 0)
    rail(f, 0, w, 6.62, 0.02, 0.1)
    // Ground floor under a low shingled lean-to, screens the whole width.
    frieze(f, 0, w - 0.1, 2.78, 3.18, 0.01, 1.7)
    f.use('glass', 0x2a2722)
    f.quad([0.1, 0.9, 0.0], [5.25, 0.9, 0.0], [5.25, 2.78, 0.0], [0.1, 2.78, 0.0])
    for (let i = 0; i < 5; i++)
      screen(f, 0.1 + i * 1.03, 0.95, 0.03, 1.02, 1.8, 3, 4, 0.1, { behind: i > 2 ? paper : dim })
    boards(f, 0, w, 0.12, 0.9, 0.015, 0.2, 0x5f4a33)
    rail(f, 0, w, 0.86, 0.04, 0.1)
    rail(f, 0, w, 2.72, 0.03, 0.1)
    leanTo(f, -0.1, w - 0.25, 3.45, 3.08, 0.8)
  })
  // Pent roofs mitre at the two southern corners.
  f.at(0, 0, 0, 90, () => pent(f, -l, 0, pentLow, pentHigh, 0.86, 1, [1, 1], 0))
  pent(f, 0, w, pentLow, pentHigh, 0.86, 1, [1, 1])
  f.at(w, 0, 0, -90, () => pent(f, 0, -wing.from, pentLow, pentHigh, 0.86, 1, [1, 0]))
  // Set-back clerestory under the tiled roof. The pent roof climbs to 7.23 m against
  // it. Both roofs are solved on A46150S and plate LXXXII together.
  const back = l
  frieze(f, 1, w - 1, 6.98, 7.86, -1, 1.5)
  f.at(1, 0, 0, 90, () => frieze(f, -back, -1, 6.98, 7.86, 0, 1.66))
  f.at(w - 1, 0, 0, -90, () => frieze(f, 1, back, 6.98, 7.86, 0, 1.66))
  f.at(w / 2 + 0.06, 0, -0.15, 0, () =>
    irimoya(f, {
      along: 8.25,
      half: 2.8,
      eave: 7.53,
      rise: 1.45,
      inset: 1.2,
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
      ].map(([x, y]) => [1.95 + x * r, 5.51 + y * q])
    f.use('glass', 0x1d1b18)
    f.slab(eight(0.2, 0.34), 0, 0.012)
    f.use('wood', honey)
    f.slab(eight(0.225, 0.37), 0.008, 0.02, [eight(0.195, 0.335)])
    f.use('wood', bamboo)
    for (const x of [-0.1, 0, 0.1]) f.box(1.95 + x, 5.18, 0.018, 0.016, 0.66, 0.016)
    for (const y of [-0.2, -0.07, 0.07, 0.2]) f.box(1.95, 5.5 + y, 0.022, 0.38, 0.014, 0.014)
    woven(f, 2.42, ww - 0.06, base + 0.1, 6.32, 0.012)
    awning(f, 0, 2.62, 7, 0.5)
  })
  f.at(w + ww, 0, wing.from, -90, () => {
    // Dark bark boards laid flat behind bamboo laths.
    f.use('plaster', lime)
    f.quad([0, 0, -0.01], [wd, 0, -0.01], [wd, 7.86, -0.01], [0, 7.86, -0.01])
    const n = 9
    f.use('wood', 0x3a2d20)
    f.quad([0.04, 3.5, 0], [wd - 0.04, 3.5, 0], [wd - 0.04, 7.02, 0], [0.04, 7.02, 0])
    // Sheets of uneven height run on from bay to bay, each bay a little out of line.
    for (let y = 3.5, h = 0; y < 7; y += h) {
      h = Math.min(0.06 + 0.1 * f.random(), 7.02 - y)
      const row = Math.floor(f.random() * bands.length)
      for (let i = 0; i < n; i++) {
        const tone = f.random() < 0.85 ? row : Math.floor(f.random() * bands.length)
        f.use('wood', bands[tone], f.vary(0.22))
        const [a, b] = [0.06 + (i * (wd - 0.12)) / n, 0.06 + ((i + 1) * (wd - 0.12)) / n]
        const slip = () => 0.012 * (f.random() - 0.5)
        const [l, r, u, v] = [y + slip(), y + slip(), y + h + 0.004 + slip(), y + h + 0.004 + slip()]
        f.quad([a, l, 0.014], [b, r, 0.014], [b, u, 0.006], [a, v, 0.006])
      }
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
  f.at(9.92, 0, (wing.from + wing.to) / 2, -90, () =>
    irimoya(f, {
      along: 9.92 - w / 2,
      half: 2.685,
      eave: 7.51,
      rise: 1.45,
      inset: 1.2,
      ends: [true, false],
    }),
  )
}

// Close upright slats in a frame, with three thin rungs let in behind them.
function slats(f: Form, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = Math.round((x1 - x0 - 0.1) / 0.052)
  for (const x of [x0 + 0.025, (x0 + x1) / 2, x1 - 0.025]) {
    f.use('wood', 0xa98f69, f.vary(0.06))
    f.box(x, y0, z, 0.05, y1 - y0, 0.05, 0.004)
  }
  for (let i = 1; i < n; i++) {
    f.use('wood', 0xa58a63, f.vary(0.1))
    f.box(x0 + 0.05 + ((x1 - x0 - 0.1) * i) / n, y0, z + 0.008, 0.015, y1 - y0, 0.022, 0.003)
  }
  f.use('wood', 0x8f7650)
  for (const t of [0.16, 0.5, 0.84])
    f.box((x0 + x1) / 2, y0 + (y1 - y0) * t, z - 0.008, x1 - x0 - 0.1, 0.016, 0.012)
}
// Carved strut over the entrance beam, after A46150S: a pierced ring between
// two curling waves, cut in three depths.
function carving(f: Form, x: number, y: number, z: number) {
  const curl = (
    s: number,
    cx: number,
    cy: number,
    r: number,
    turns: number,
    w: number,
    lift: number,
  ) => {
    const line: XYZ[] = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = -Math.PI / 2 + s * t * turns * 2 * Math.PI,
        q = r * (1 - 0.8 * t)
      line.push([cx + q * Math.cos(a), cy + q * Math.sin(a), z + lift + 0.016 * t])
    }
    f.tube(line, (t) => w * (1 - 0.45 * t), 7)
  }
  f.use('wood', honey)
  const outer: number[][] = [],
    hole: number[][] = []
  // Shouldered back plate, its edge scalloped like foam.
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      u = -1 + 2 * t,
      top = 0.075 + 0.17 * Math.exp(-((u / 0.42) ** 2)) + 0.016 * Math.abs(Math.sin(t * 9 * Math.PI))
    outer.push([x + 0.36 * u, y + top * Math.min(1, 6 * (1 - Math.abs(u)) + 0.25)])
  }
  outer.push(
    [x + 0.36, y],
    [x + 0.12, y],
    [x + 0.09, y + 0.02],
    [x - 0.09, y + 0.02],
    [x - 0.12, y],
    [x - 0.36, y],
  )
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    hole.push([x + 0.062 * Math.cos(a), y + 0.13 + 0.07 * Math.sin(a)])
  }
  f.slab(outer, z, 0.05, [hole], true)
  f.use('wood', 0xb79b70)
  const ring: XYZ[] = Array.from({ length: 25 }, (_, i) => {
    const a = (i * Math.PI) / 12
    return [x + 0.083 * Math.cos(a), y + 0.13 + 0.09 * Math.sin(a), z + 0.052]
  })
  f.tube(ring, 0.016, 7)
  for (const s of [-1, 1]) {
    curl(s, x + s * 0.17, y + 0.075, 0.062, 1.35, 0.017, 0.052)
    curl(-s, x + s * 0.285, y + 0.05, 0.042, 1.2, 0.013, 0.05)
    curl(s, x + s * 0.1, y + 0.215, 0.036, 1.1, 0.011, 0.05)
    f.tube(
      [
        [x + s * 0.35, y + 0.018, z + 0.05],
        [x + s * 0.24, y + 0.012, z + 0.058],
        [x + s * 0.12, y + 0.022, z + 0.054],
        [x + s * 0.09, y + 0.05, z + 0.05],
      ],
      0.013,
      6,
    )
  }
}
// Short curved arms where the entrance posts meet their beam.
function brackets(f: Form, posts: number[], y: number, z: number) {
  for (const [i, x] of posts.entries()) {
    const s = i ? -1 : 1
    const arm: number[][] = [
      [x + s * 0.1, y],
      [x + s * 0.4, y],
      [x + s * 0.4, y - 0.045],
    ]
    for (let k = 1; k <= 6; k++) {
      const a = (k * Math.PI) / 12
      arm.push([x + s * (0.4 - 0.3 * Math.sin(a)), y - 0.045 - 0.19 * (1 - Math.cos(a))])
    }
    f.use('wood', 0xb79c70)
    f.slab(arm, z - 0.05, 0.1, [], true)
  }
}
function porch(f: Form) {
  // Entrance under its own gabled roof, set across the west front. Size, rise and
  // the depth of its gable solved on A46150S; every corner falls within 6 pixels of 2000.
  f.at(-2.5, 0, -1.68, 90, () => {
    irimoya(f, {
      along: 3.2,
      half: 2.87,
      eave: 3.02,
      rise: 1.24,
      inset: 1.33,
      ends: [true, false],
      porch: true,
    })
    for (const x of [-1.04, 2.18]) {
      f.use('stone', 0xa39c8e)
      f.box(x, 0, -0.32, 0.36, 0.14, 0.36, 0.02)
      f.use('wood', honey)
      f.box(x, 0.14, -0.32, 0.21, 2.86, 0.21, 0.015)
    }
    f.use('wood', honey)
    f.box(0.57, 2.28, -0.32, 4.4, 0.24, 0.17, 0.015)
    f.box(0, 2.93, -0.34, 5.3, 0.12, 0.14, 0.01)
    carving(f, 0.57, 2.52, -0.26)
    brackets(f, [-1.04, 2.18], 2.28, -0.32)
  })
  f.at(0, 0, 0, 90, () => {
    f.use('wood', 0x2f261d)
    f.quad([-8.2, 0, 0.03], [-0.4, 0, 0.03], [-0.4, 3.45, 0.03], [-8.2, 3.45, 0.03])
    for (let i = 0; i < 4; i++) slats(f, -8.02 + i * 1.8, -6.28 + i * 1.8, 0.98, 2.42, 0.12)
    boards(f, -8.2, -0.75, 0.1, 0.92, 0.1, 0.2, 0x5b4630)
    rail(f, -8.2, -0.75, 0.9, 0.13, 0.1, 0.12)
    rail(f, -8.2, -0.75, 2.42, 0.13, 0.12, 0.12)
    rail(f, -8.2, -0.75, 0, 0.13, 0.12, 0.12)
    transom(f, -8.1, -0.85, 2.54, 2.9, 0.12)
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
      f.use('wood', silver, f.vary(0.1))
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
          f.use('wood', silver, f.vary(0.1))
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

// The veranda runs on along the house beside the inner court. A47063S gives the line of its eave,
// A45712S its doors.
const court = { wall: 5.79, front: 6.52 }
// One bay of a veranda: beam, tracks, fretted transom and the beam under the eave.
function bay(f: Form, u0: number, u1: number, z: number, pale: number) {
  const { floor, lintel, eave } = japan.garden
  const [mid, long] = [(u0 + u1) / 2, u1 - u0]
  f.use('wood', pale, f.vary(0.05))
  f.box(mid, floor - 0.155, z, long - 0.003, 0.16, 0.13, 0.006)
  f.use('wood', 0xa5937a, f.vary(0.05))
  f.box(mid, lintel, z, long - 0.1, 0.075, 0.11, 0.005)
  // Grooved track under the lintel and above the sill.
  f.use('wood', 0x7f6849)
  f.box(mid, lintel - 0.012, z - 0.012, long - 0.1, 0.014, 0.022)
  f.box(mid, floor + 0.005, z - 0.012, long - 0.1, 0.008, 0.02)
  transom(f, u0 + 0.02, u1 - 0.02, lintel + 0.075, eave + 0.02, z)
  f.use('wood', 0x7f6e57, f.vary(0.05))
  f.box(mid, eave + 0.02, z, long, 0.12, 0.12, 0.008)
}
// Garden rooms on short posts, solved from A47063S and A45712S together. A
// glazed veranda runs along the front and steps forward by half a bay in the
// eastern part. The bays of that part come out at 1.75 m,
// close to one ken.
function rooms(f: Form) {
  const { floor, lintel, eave, wall, brow } = japan.garden
  const west = { z: -3.3, back: -4.3, x: [court.front, 8.86, 10.07, 11.23] },
    east = { z: -2.43, back: -3.5, x: [11.23, 12.98, 14.73, 16.48] }
  const pale = 0xbbaa8a,
    reach = 0.86
  for (const [part, { z, back, x }] of [west, east].entries()) {
    const [a, b] = [x[0], x[x.length - 1]]
    // Boards of the veranda run along it, held by one deep squared beam.
    f.use('wood', 0x8f7f66)
    f.box((a + b) / 2, floor - 0.04, (z + back) / 2, b - a, 0.02, z - back)
    boardsFlat(f, a, b, back - 0.7, z - 0.05, floor)
    for (let i = 1; i < x.length; i++) bay(f, x[i - 1], x[i], z, pale)
    for (const [i, u] of x.entries()) {
      if (part === 0 && i === x.length - 1) continue
      f.use('wood', 0xaf9c7c, f.vary(0.05))
      const corner = part && (i === 0 || i === x.length - 1)
      f.box(u, 0.05, z, 0.115, corner ? eave + 0.02 : floor - 0.1, 0.115, 0.007)
      // Between the corners the posts stand behind the screens.
      if (!corner) f.box(u, floor, z - 0.1, 0.1, eave - floor + 0.05, 0.1, 0.006)
      f.use('stone', 0xb5ad9e)
      f.box(u, 0, z, 0.21, 0.055, 0.21, 0.016)
    }
    f.use('wood', 0x6e5a40)
    const [l, r] = part ? [a, 15.75] : [5.79, 12.3]
    f.quad(
      [l, eave + 0.1, back - 0.8],
      [r, eave + 0.1, back - 0.8],
      [r, eave + 0.1, z + 0.1],
      [l, eave + 0.1, z + 0.1],
    )
    inside(f, part ? [a, 12.45] : [7.3, 8.97, 10.63, 12.3], back)
  }
  // Where the front steps forward the end wall is plaster, in two fields.
  f.at(11.23, 0, 0, 90, () => {
    const [a, b] = [west.z, east.z]
    f.use('plaster', lime)
    f.box((a + b) / 2, floor + 0.02, -0.02, b - a - 0.1, lintel - floor, 0.05)
    f.box((a + b) / 2, lintel + 0.06, -0.02, b - a - 0.1, eave - lintel - 0.02, 0.05)
    f.use('wood', pale)
    f.box((a + b) / 2, floor - 0.155, 0, b - a - 0.12, 0.2, 0.12, 0.006)
    f.box((a + b) / 2, lintel, 0, b - a - 0.12, 0.06, 0.09, 0.005)
    f.use('wood', 0xaf9c7c)
    f.box(a, 0.05, 0, 0.115, eave, 0.115, 0.007)
    f.use('stone', 0xb5ad9e)
    f.box(a, 0, 0, 0.21, 0.055, 0.21, 0.016)
  })
  // The screens stand as they did on 18 September, on two tracks.
  const door = (x0: number, x1: number, z: number, track = 0, panels = 1) =>
    screen(
      f,
      x0,
      floor + 0.008,
      z + 0.012 - track * 0.042,
      x1 - x0,
      lintel - floor - 0.008,
      3,
      3,
      0.36,
      {
        clear: true,
        panels,
      },
    )
  door(7.33, 8.86, west.z, 0, 2)
  door(10.05, 11.17, west.z, 0, 2)
  door(11.29, 12.17, east.z, 0)
  door(12.15, 12.96, east.z, 1)
  door(14.57, 15.54, east.z, 1)
  door(15.52, 16.42, east.z, 0)
  gardenEnd(f, { pale, boards: 0x8f7f66, reach, door })
  courtSide(f, { pale, boards: 0x8f7f66, reach, door })
  sheet(f, [court.wall, 12.25], [court.front + reach, 10.3], west.back, west.z + reach, wall, eave)
  sheet(f, [12.3, 15.75], [10.3, 17.35], east.back, east.z + reach, wall, eave)
  // The step between them has a slope of its own, down to the west.
  f.at(0, 0, 0, 90, () =>
    sheet(f, [west.back, east.back], [west.z + reach, east.z + reach], -12.3, -10.3, wall, eave),
  )
  gutters(f, court.front + reach, west.z + reach, east.z + reach, eave)
  // White frieze between the two roofs.
  const step = [8.97, 10.63, 12.3]
  bays(f, step, wall, brow, west.back)
  bays(f, [12.3, 14.05, 15.75], wall, brow, east.back)
  f.at(12.3, 0, 0, 90, () => bays(f, [west.back, east.back], wall, brow, 0))
  f.at(15.75, 0, 0, -90, () => bays(f, [-east.back, 4.77, 6.06, 7.85], wall, brow, 0))
  // Tiled halls behind, their eaves just over the frieze.
  const hall = (
    a: number,
    b: number,
    front: number,
    half: number,
    rise: number,
    inset: number,
    core: [number, number] = [front - 0.6 - half, front - 2.4],
  ) => {
    f.use('plaster', lime)
    f.box(a + (b - a) / 2, floor, (core[0] + core[1]) / 2, b - a - 1.7, brow - floor, core[1] - core[0])
    f.at(a, 0, front - half, 90, () =>
      irimoya(f, { along: b - a, half, eave: brow + 0.12, rise, inset, ends: [true, true] }),
    )
  }
  hall(8.93, 13.2, -3.61, 2.0, 1.12, 0.85)
  // Its core stops behind the open room of the garden end. Plate XCIII gives its depth and
  // the ridge: 65 cm less, and 30 cm lower, than the front alone had suggested.
  hall(11.49, 16.52, -2.81, 2.72, 1.42, 1.19, [-6.93, -5.6])
  // Avenue side of the halls, boarded below a shingled lean-to.
  f.at(0, 0, -8.2, 180, () => {
    f.use('plaster', lime)
    f.box(-14, 0, -0.5, 3.45, 3.7, 1)
    frieze(f, -15.75, -12.25, 3.2, 3.75, 0.01, 1.1)
    boards(f, -15.75, -12.25, 0.1, 3.15, 0.012, 0.2, 0x5f4a33)
    leanTo(f, -15.8, -12.2, 3.24, 2.73, 1.1)
    for (const x of [-15.7, -14, -12.3]) post(f, x, 0, 2.8, 1, 0.09)
  })
  f.at(0, 0, -7.0, 180, () => {
    f.use('plaster', lime)
    f.box(-10.6, 0, -0.5, 3.3, 3.7, 1)
    boards(f, -12.25, -8.95, 0.1, 3.7, 0.012, 0.2, 0x5f4a33)
  })
}
// The end towards the Concorde, from plate XCIII of the report's garden volume. The veranda
// turns the corner and runs across it: a door, a wide opening on a dark room, and three
// doors, under the transom and low roof of the long side. Its places along the wall come
// from the plate, seen from (25.6, -3.4), 1.35 m up, in this frame.
type Door = (x0: number, x1: number, z: number, track?: number, panels?: number) => void
function courtSide(f: Form, c: { pale: number; boards: number; reach: number; door: Door }) {
  const { floor, eave, wall } = japan.garden
  const posts = [0.05, 1.93, 3.3]
  f.at(0, 0, 0, -90, () => {
    f.use('wood', c.boards)
    f.box(2.15, floor - 0.04, (court.wall + court.front) / 2, 4.3, 0.02, court.front - court.wall)
    boardsFlat(f, 0, 4.3, court.wall, court.front - 0.05, floor)
    for (let i = 1; i < posts.length; i++) bay(f, posts[i - 1], posts[i], court.front, c.pale)
    for (const u of posts.slice(0, 2)) {
      f.use('wood', 0xaf9c7c, f.vary(0.05))
      f.box(u, 0.05, court.front, 0.115, eave - 0.03, 0.115, 0.007)
      f.use('stone', 0xb5ad9e)
      f.box(u, 0, court.front, 0.21, 0.055, 0.21, 0.016)
    }
    c.door(0.11, 1.02, court.front, 1)
    c.door(1, 1.88, court.front)
    // Pale behind the doors and black in the opening, as far as the spruce lets one see.
    f.use('plaster', lime)
    f.box(0.97, floor, court.wall + 0.02, 1.94, wall - floor, 0.05)
    f.use('wood', 0x2f2822)
    f.box(3.12, floor, court.wall + 0.02, 2.36, wall - floor, 0.05)
    f.box(2.15, 0, court.wall + 0.02, 4.3, floor - 0.05, 0.03)
    f.use('wood', 0x6e5a40)
    f.quad(
      [0, eave + 0.1, court.wall],
      [4.3, eave + 0.1, court.wall],
      [4.3, eave + 0.1, court.front + 0.05],
      [0, eave + 0.1, court.front + 0.05],
    )
    sheet(f, [-0.06, 4.3], [-0.06, 3.3 - c.reach], court.wall, court.front + c.reach, wall, eave)
    // Its south end is closed with boards, seen in no photograph.
    f.at(0, 0, 0, 90, () => {
      f.use('wood', 0x7c6040)
      f.box((court.wall + court.front) / 2, floor, 0, court.front - court.wall, eave - floor, 0.03)
      f.tri(
        [court.wall, eave, 0.03],
        [court.front + c.reach - 0.1, eave, 0.03],
        [court.wall, wall, 0.03],
      )
      f.tri([court.wall, eave, 0], [court.wall, wall, 0], [court.front + c.reach - 0.1, eave, 0])
    })
  })
  // The bay in the corner lies in the dark.
  f.use('wood', 0x2f2822)
  f.box(6.55, floor, -4.32, 1.52, wall - floor, 0.05)
}
function gardenEnd(f: Form, c: { pale: number; boards: number; reach: number; door: Door }) {
  const { floor, lintel, eave, wall } = japan.garden
  const posts = [2.43, 6.08, 7.85],
    outer = 16.48,
    inner = 15.75
  f.at(0, 0, 0, -90, () => {
    const [a, b] = [posts[0], posts[2]]
    // Boards of the veranda run along it, over one deep beam.
    f.use('wood', c.boards)
    f.box((a + b) / 2, floor - 0.04, (inner + outer) / 2, b - a, 0.02, outer - inner)
    boardsFlat(f, 3.5, b, inner - 0.05, outer - 0.05, floor)
    for (let i = 1; i < posts.length; i++) {
      const [u0, u1] = [posts[i - 1], posts[i]]
      bay(f, u0, u1, outer, c.pale)
      f.use('wood', 0xaf9c7c, f.vary(0.05))
      f.box(u1, 0.05, outer, 0.115, eave - 0.03, 0.115, 0.007)
      f.use('stone', 0xb5ad9e)
      f.box(u1, 0, outer, 0.21, 0.055, 0.21, 0.016)
    }
    c.door(2.5, 3.44, outer)
    c.door(5.14, 6.03, outer)
    c.door(6.14, 6.97, outer)
    c.door(6.94, 7.79, outer, 1)
    sheet(f, [3.5, b + 0.1], [a - c.reach, b + 0.1], inner, outer + c.reach + 0.01, wall, eave)
    // Under the floor the plate is black: boards in deep shade close the rooms there.
    f.use('wood', 0x3a3128)
    f.box((3.5 + b) / 2, 0, inner + 0.01, b - 3.5, floor - 0.05, 0.03)
    // Behind the doors stands a pale wall. Beside it lies a room open to both sides: from the
    // garden of A47063S one sees leaves straight through it. Plate XCIII shows it black at noon,
    // so its walls are dark boards. What else it held is unknown.
    const [l, r, west] = [3.5, 5.42, 12.45]
    f.use('plaster', lime)
    f.box((r + b) / 2, floor, inner - 0.03, b - r, wall - floor, 0.05)
    f.box((l + r) / 2, lintel + 0.05, inner - 0.03, r - l, wall - lintel - 0.05, 0.05)
    f.use('wood', 0x3f362b)
    f.box(r + 0.03, floor, (west + inner) / 2 - 0.04, 0.05, wall - floor, inner - west - 0.08)
    f.box((l + r) / 2, floor, west - 0.03, r - l, wall - floor, 0.05)
    f.use('wood', 0x6e5a40)
    f.box((l + r) / 2, lintel + 0.24, (west + inner) / 2, r - l, 0.03, inner - west)
    boardsFlat(f, l, r, west, inner, floor)
    f.use('wood', 0x5b4b38)
    f.box((l + r) / 2, floor - 0.06, (west + inner) / 2, r - l, 0.03, inner - west)
    // Head of the wide opening towards the garden.
    f.at(0, 0, 0, 90, () => {
      f.use('wood', 0x5f4f3a)
      f.box(
        (west + inner) / 2 - 0.04,
        lintel + 0.06,
        -l,
        inner - west - 0.08,
        wall - lintel - 0.06,
        0.05,
      )
      f.use('wood', 0x978467)
      f.box((west + inner) / 2, lintel - 0.02, -l, inner - west, 0.12, 0.1, 0.005)
      f.use('wood', 0xaf9c7c)
      f.box(west, floor, -l, 0.115, lintel - floor + 0.1, 0.115, 0.006)
      // A board leans on the post, blank in the photograph.
      leaning(f, 15.9, -l + 0.14, 0.24, 0.46, 0xc9c0ae)
    })
    f.quad(
      [a, eave + 0.1, inner],
      [b, eave + 0.1, inner],
      [b, eave + 0.1, outer + 0.05],
      [a, eave + 0.1, outer + 0.05],
    )
    f.use('wood', 0xaf9c7c)
    for (const u of [l, r, b - 0.06]) f.box(u, floor, inner, 0.115, lintel - floor + 0.1, 0.115, 0.006)
    f.use('wood', 0x978467)
    f.box((l + b) / 2, lintel + 0.04, inner, b - l, 0.07, 0.1, 0.005)
    // The end of the veranda by the avenue side is boarded, seen in no photograph.
    f.at(b, 0, 0, 90, () => {
      boards(f, -outer + 0.06, -inner, floor, eave, 0, 0.18, 0x7c6040)
    })
  })
}
// Floor of narrow planks running along the veranda.
function boardsFlat(f: Form, x0: number, x1: number, z0: number, z1: number, y: number) {
  const n = Math.round((z1 - z0) / 0.13)
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n - 0.003]
    f.use('wood', 0x9c8b70, f.vary(0.13))
    const u = f.random() * 9
    f.quad([x0, y, b], [x1, y, b], [x1, y, a], [x0, y, a], [u, b, u + x1 - x0, b, u + x1 - x0, a, u, a])
  }
}
// Fretted transom of tall openings with cusped ends, glazed behind.
function transom(f: Form, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.15)),
    p = (x1 - x0) / n
  const holes: number[][][] = []
  for (let i = 0; i < n; i++) {
    const c = x0 + (i + 0.5) * p,
      w = p / 2 - 0.011
    const end = (y: number, s: number) =>
      [
        [w, 0.085],
        [w * 0.86, 0.066],
        [w * 0.62, 0.062],
        [w * 0.55, 0.045],
        [w * 0.25, 0.03],
        [0, 0.026],
      ].map(([u, v]) => [u, y + s * v])
    const low = end(y0, 1),
      high = end(y1, -1)
    const half = [...[...low].reverse(), ...high]
    holes.push([
      ...half.map(([u, v]) => [c + u, v]),
      ...[...half]
        .reverse()
        .slice(1, -1)
        .map(([u, v]) => [c - u, v]),
    ])
  }
  f.use('wood', 0x54463a, f.vary(0.06))
  f.slab(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    z - 0.008,
    0.016,
    holes,
    true,
  )
  f.use('pane', 0x9b98a4)
  f.quad([x0, y0, z - 0.012], [x1, y0, z - 0.012], [x1, y1, z - 0.012], [x0, y1, z - 0.012])
}
// Back wall of the veranda: pale plaster over a thin board, a narrow window in
// each bay and one gilded alcove with a dwarf pine, as in A47063S.
function inside(f: Form, x: number[], z: number) {
  const { floor, lintel, eave } = japan.garden
  const [a, b] = [x[0], x[x.length - 1]]
  f.use('plaster', lime)
  f.box((a + b) / 2, lintel + 0.09, z, b - a, eave - lintel + 0.02, 0.05)
  f.use('wood', 0x978467)
  f.box((a + b) / 2, lintel + 0.04, z, b - a, 0.07, 0.1, 0.005)
  for (const u of x) f.box(u, floor, z, 0.115, lintel - floor + 0.1, 0.115, 0.006)
  for (let i = 1; i < x.length; i++) {
    const [l, r] = [x[i - 1] + 0.058, x[i] - 0.058]
    const alcove = x[i - 1] < 9.9 && x[i] > 9.9
    const solid = alcove ? l + (r - l) * 0.44 : r
    const window = l + (solid - l) * 0.58
    f.use('plaster', 0xe6dfd0)
    f.slab(
      [
        [l, floor],
        [solid, floor],
        [solid, lintel + 0.05],
        [l, lintel + 0.05],
      ],
      z - 0.02,
      0.03,
      [
        [
          [window, 1.1],
          [window + 0.23, 1.1],
          [window + 0.23, 1.62],
          [window, 1.62],
        ],
      ],
    )
    f.use('wood', 0x55452f)
    f.box(window + 0.115, 1.08, z - 0.04, 0.27, 0.56, 0.02)
    f.use('wood', 0xaf9c7c)
    for (const u of [window, window + 0.23]) f.box(u, 1.09, z + 0.012, 0.014, 0.54, 0.016)
    for (const y of [1.09, 1.62]) f.box(window + 0.115, y, z + 0.012, 0.244, 0.014, 0.016)
    f.use('wood', 0x9c8465, f.vary(0.06))
    f.box((l + solid) / 2, floor, z + 0.014, solid - l, 0.3, 0.014)
    f.use('wood', 0xaf9c7c)
    f.box((l + solid) / 2, floor + 0.3, z + 0.016, solid - l, 0.018, 0.022)
    if (!alcove) continue
    // The alcove is papered in gold leaf, a dark curtain board across its head.
    f.box(solid, floor, z, 0.05, lintel - floor + 0.05, 0.07, 0.004)
    f.use('plaster', 0xc79a3f)
    f.quad(
      [solid, floor, z - 0.66],
      [r + 0.1, floor, z - 0.66],
      [r + 0.1, lintel, z - 0.66],
      [solid, lintel, z - 0.66],
    )
    f.quad([solid, floor, z], [solid, floor, z - 0.66], [solid, lintel, z - 0.66], [solid, lintel, z])
    f.quad(
      [r + 0.06, floor, z - 0.66],
      [r + 0.06, floor, z],
      [r + 0.06, lintel, z],
      [r + 0.06, lintel, z - 0.66],
    )
    f.use('wood', 0x2c2a2b)
    f.box((solid + r) / 2, lintel - 0.22, z - 0.03, r - solid, 0.27, 0.02)
    dwarfPine(f, 10.2, floor, z + 0.16)
  }
  // Framed notice leaning behind the open screen.
  if (z < -4) leaning(f, 9.02, z + 0.76, 0.28, 0.54, 0xf0ece0)
}
// Framed sheet leaning back against whatever stands behind it.
function leaning(f: Form, x: number, z: number, w: number, h: number, colour: number) {
  const { floor } = japan.garden
  const lean = (u: number, v: number, d = 0): XYZ => [x + u, floor + v, z + d - v * 0.25]
  const [u, v] = [w / 2, h + 0.03]
  f.use('plaster', colour)
  f.quad(lean(-u, 0.03), lean(u, 0.03), lean(u, v), lean(-u, v))
  f.quad(lean(u, 0.03, -0.012), lean(-u, 0.03, -0.012), lean(-u, v, -0.012), lean(u, v, -0.012))
  f.use('wood', 0xa98a5c)
  for (const e of [-u - 0.01, u + 0.01]) f.bar(lean(e, 0, 0.01), lean(e, v + 0.03, 0.01), 0.02, 0.016)
  for (const e of [0.01, v + 0.02]) f.bar(lean(-u - 0.01, e, 0.01), lean(u + 0.01, e, 0.01), 0.02, 0.016)
}
// Dwarf pine in a footed bronze tray on a blue cloth.
function dwarfPine(f: Form, x: number, y: number, z: number) {
  f.use('plaster', 0x2c3260)
  f.box(x, y, z, 0.86, 0.1, 0.42, 0.04)
  f.use('metal', 0x2a2c2c)
  f.box(x, y + 0.125, z, 0.56, 0.1, 0.28, 0.012)
  f.box(x, y + 0.215, z, 0.62, 0.02, 0.33, 0.006)
  for (const i of [-1, 1])
    for (const k of [-1, 1]) f.box(x + i * 0.24, y + 0.1, z + k * 0.1, 0.05, 0.03, 0.05, 0.008)
  f.use('wood', 0x3a2c20)
  const spine: XYZ[] = [
    [x - 0.02, y + 0.22, z],
    [x + 0.06, y + 0.34, z + 0.02],
    [x + 0.12, y + 0.47, z],
    [x + 0.17, y + 0.6, z - 0.01],
    [x + 0.12, y + 0.7, z],
    [x + 0.03, y + 0.72, z + 0.01],
  ]
  f.tube(spine, (t) => 0.03 * (1 - 0.65 * t), 7)
  for (let i = 0; i < 9; i++) {
    const from = spine[3 + (i % 3)],
      a = i * 2.4,
      l = 0.12 + 0.12 * f.random()
    const tip: XYZ = [
      from[0] + l * Math.cos(a) - 0.05,
      from[1] + 0.03 + 0.12 * f.random(),
      from[2] + 0.4 * l * Math.sin(a),
    ]
    f.use('wood', 0x3a2c20)
    f.tube(
      [from, [(from[0] + tip[0]) / 2, (from[1] + tip[1]) / 2 + 0.03, (from[2] + tip[2]) / 2], tip],
      0.007,
      4,
    )
    for (let k = 0; k < 9; k++)
      needle(
        f,
        tip,
        new Vector3(f.random() - 0.5, 0.2 + 0.5 * f.random(), f.random() - 0.5),
        0.05,
        [0x3c4a2c, 0x4d5a34],
      )
  }
}
// Plaster fields between posts under the tiled eaves.
function bays(f: Form, x: number[], y0: number, y1: number, z: number) {
  const [a, b] = [x[0], x[x.length - 1]]
  f.use('plaster', lime)
  f.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z])
  f.use('wood', 0x7f6e57)
  for (const u of x) f.box(u, y0, z, 0.1, y1 - y0, 0.1, 0.006)
  f.box((a + b) / 2, y1 - 0.02, z + 0.02, b - a, 0.14, 0.12, 0.008)
  f.box((a + b) / 2, y0 - 0.03, z + 0.01, b - a, 0.06, 0.07, 0.005)
}
// Low roof over the veranda, thin split cedar in many short courses on pole rafters. It goes
// from `top` along the wall to `foot` along the eave, so its ends can follow a hip or a valley.
function sheet(
  f: Form,
  top: [number, number],
  foot: [number, number],
  back: number,
  front: number,
  high: number,
  low: number,
) {
  const run = front - back,
    n = 17
  const y = (t: number) => high + (low - high) * t - 0.02 * Math.sin(Math.PI * t)
  const edge = (t: number, i: number) => top[i] + (foot[i] - top[i]) * t
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n]
    const [z0, z1] = [back + run * t0, back + run * t1]
    const [a0, b0] = [edge(t0, 0), edge(t0, 1)],
      [a1, b1] = [edge(t1, 0), edge(t1, 1)]
    // Weathered silver grey, streaked down the slope: neighbours in a course differ, and a
    // sheet often keeps the tone of the one above.
    for (let u0 = 0; u0 < 1;) {
      const u1 = Math.min(1, u0 + (0.12 + 0.2 * f.random()) / (b1 - a1))
      const at = (u: number, a: number, b: number) => a + (b - a) * u
      const lift = 0.002 + 0.0035 * f.random()
      f.use('wood', 0x8b847a, f.vary(0.14))
      f.quad(
        [at(u0, a1, b1), y(t1) + lift, z1],
        [at(u1, a1, b1), y(t1) + lift, z1],
        [at(u1, a0, b0), y(t0) + 0.0005, z0],
        [at(u0, a0, b0), y(t0) + 0.0005, z0],
      )
      u0 = u1
    }
    f.use('wood', 0x756c62)
    f.quad([a1, y(t1), z1], [b1, y(t1), z1], [b1, y(t1) + 0.002, z1], [a1, y(t1) + 0.002, z1])
  }
  // Boards and poles seen from below.
  const [a, b] = top,
    [c, d] = foot
  f.use('wood', 0x86704d)
  f.quad([a, high - 0.03, back], [b, high - 0.03, back], [d, low - 0.03, front], [c, low - 0.03, front])
  const m = Math.round((d - c) / 0.46)
  for (let i = 0; i <= m; i++) {
    const u = c + 0.05 + ((d - c - 0.1) * i) / m
    f.use('wood', 0x9a7f57, f.vary(0.08))
    f.tube(
      [
        [u, low - 0.062, front - 0.05],
        [Math.min(b, Math.max(a, u)), high - 0.065, back],
      ],
      0.026,
      6,
    )
  }
  f.use('wood', 0x7f6e57)
  f.tube(
    [
      [Math.max(c, edge(1 - 0.42 / run, 0)) + 0.06, low + 0.06, front - 0.42],
      [Math.min(d, edge(1 - 0.42 / run, 1)) - 0.06, low + 0.06, front - 0.42],
    ],
    0.045,
    8,
  )
  f.at(0, 0, front, 0, () => drip(f, c, d, low))
}
function drip(f: Form, x0: number, x1: number, y: number) {
  f.use('wood', 0x7d6847)
  f.box((x0 + x1) / 2, y - 0.035, -0.012, x1 - x0, 0.045, 0.024, 0.004)
}
// Slim half-round gutters under the edge, a hopper and a pipe down the corner post. In A47063S
// they are no more than a dark line below the pale roof.
function gutters(f: Form, start: number, west: number, east: number, y: number) {
  const copper = 0x43352c
  const trough = (a: XYZ, b: XYZ) => {
    f.use('metal', copper)
    f.tube([a, b], 0.028, 9)
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.round(l / 0.72)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        [x, z] = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]
      f.box(x, a[1] - 0.032, z, 0.012, 0.07, 0.062, 0.003)
    }
  }
  trough([start, y - 0.058, west + 0.012], [10.28, y - 0.07, west + 0.012])
  trough([10.28, y - 0.07, west + 0.012], [10.28, y - 0.058, east + 0.012])
  trough([10.28, y - 0.058, east + 0.012], [17.36, y - 0.05, east + 0.012])
  f.use('metal', copper)
  f.box(11.02, y - 0.17, east + 0.02, 0.11, 0.12, 0.1, 0.015)
  f.box(11.02, y - 0.06, east + 0.02, 0.14, 0.04, 0.12, 0.01)
  const pipe: XYZ[] = [
    [11.02, y - 0.16, east + 0.02],
    [11.04, y - 0.24, east - 0.08],
    [11.13, y - 0.48, -2.36],
    [11.14, y - 0.56, -2.32],
    [11.14, 0.12, -2.32],
  ]
  f.tube(pipe, 0.033, 9)
  for (const v of [0.75, 1.5, 2.05])
    f.lathe(
      11.14,
      -2.32,
      [
        [v, 0.037],
        [v, 0.043],
        [v + 0.035, 0.043],
        [v + 0.035, 0.037],
      ],
      10,
    )
  f.use('stone', 0x8d7d68)
  f.lathe(
    11.14,
    -2.32,
    [
      [0, 0.09],
      [0.1, 0.1],
      [0.11, 0.085],
      [0.09, 0.06],
      [0.09, 0],
    ],
    12,
  )
  f.use('metal', copper)
  f.tube(
    [
      [16.42, y - 0.06, east + 0.012],
      [16.52, y - 0.3, -2.0],
      [16.57, y - 0.5, -2.32],
      [16.57, 0.05, -2.32],
    ],
    0.034,
    8,
  )
}

// Split planks of every width, each a piece of its own with a dark gap beside it (A46150S).
function planks(f: Form, x0: number, x1: number, y0: number, y1: number) {
  const widths: number[] = []
  let sum = 0
  while (sum < x1 - x0) {
    const w = 0.13 + 0.12 * f.random()
    widths.push(w)
    sum += w
  }
  const fit = (x1 - x0) / sum
  let x = x0
  for (const w of widths) {
    const gap = 0.005 + 0.007 * f.random()
    f.use('wood', 0xb09f8a, f.vary(0.2))
    f.box(x + (w * fit) / 2, y0, 0.005 * f.random(), w * fit - gap, y1 - y0, 0.018, 0.003)
    x += w * fit
  }
}

// A whole trunk with its bark left on: long plates, each standing out by its own few millimetres,
// with deep cracks between them.
function trunk(f: Form, x: number, z: number, radius: number, height: number) {
  const round = 17,
    tall = Math.round(height / 0.14)
  const seeds = Array.from({ length: round * tall }, () => [
    f.random(),
    f.random(),
    f.random(),
    0.8 + 0.35 * f.random(),
  ])
  const girth = 2 * Math.PI * radius
  const at = (a: number, y: number) => {
    const u = (a / (2 * Math.PI)) * round,
      v = (y / height) * tall
    let near = 9,
      next = 9,
      plate = seeds[0]
    for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++)
      for (let j = Math.max(0, Math.floor(v) - 1); j <= Math.min(tall - 1, Math.floor(v) + 1); j++) {
        const q = seeds[j * round + ((i + round) % round)]
        const d = Math.hypot(((u - i - q[0]) * girth) / round, (v - j - q[1]) * 0.062)
        if (d < near) [next, near, plate] = [near, d, q]
        else if (d < next) next = d
      }
    const t = Math.min(1, (next - near) / 0.02),
      whole = t * t * (3 - 2 * t)
    const r = radius * (1 + 0.02 * Math.sin(2 * a + y * 1.7)) - 0.05 * radius * (y / height)
    return { r: r - 0.009 * (1 - whole) + 0.006 * plate[2], shade: plate[3] * (0.5 + 0.5 * whole) }
  }
  const sides = 84,
    rows = Math.round(height / 0.03)
  const grid = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * 2 * Math.PI,
        y = (j / rows) * height
      const { r, shade } = at(a, y)
      const da = (at(a + 0.05, y).r - at(a - 0.05, y).r) / 0.1,
        dy = (at(a, y + 0.012).r - at(a, y - 0.012).r) / 0.024
      const [s, c] = [Math.sin(a), Math.cos(a)]
      return {
        p: [x + r * s, y, z + r * c] as XYZ,
        n: new Vector3(s - (da / r) * c, -dy, c + (da / r) * s).normalize(),
        t: [0.35 * shade, 0.27 * shade, 0.2 * shade] as XYZ,
      }
    }),
  )
  f.use('wood', 0x8a7258)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides
      const [a, b, c, d] = [grid[j][i], grid[j][k], grid[j + 1][k], grid[j + 1][i]]
      const [u, v] = [(i / sides) * girth, ((i + 1) / sides) * girth]
      const [y, Y] = [a.p[1], d.p[1]]
      f.tri(a.p, b.p, c.p, [a.n, b.n, c.n], [y, u, y, v, Y, v], [a.t, b.t, c.t])
      f.tri(a.p, c.p, d.p, [a.n, c.n, d.n], [y, u, Y, v, Y, u], [a.t, c.t, d.t])
    }
  // Sawn flat at the top.
  f.use('wood', 0xa08a68)
  const top = grid[rows]
  for (let i = 0; i < sides; i++) f.tri([x, height, z], top[i].p, top[(i + 1) % sides].p)
}

// The pole in the corner of the fence: a peeled trunk, and on two iron arms a pipe that carries a
// dark ball in a claw. The plate cuts it off just above the ball, and what it was for is not known.
function pole(f: Form) {
  const top = 8.75,
    [x, z] = [-4.77, 3.94]
  // It leans, and its arms reach towards the porch.
  const at = (y: number): [number, number] => [x - 0.0115 * y, z - 0.0185 * y]
  f.use('wood', 0xbfab8e)
  f.tube(
    Array.from({ length: 8 }, (_, i): XYZ => {
      const y = (top * i) / 7,
        [a, b] = at(y)
      return [a + 0.012 * Math.sin(i * 1.9), y, b + 0.012 * Math.cos(i * 2.3)]
    }),
    (t) => 0.077 - 0.027 * t,
    14,
  )
  const [a, b] = at(top)
  f.lathe(
    a,
    b,
    [
      [top - 0.01, 0.05],
      [top + 0.012, 0.03],
      [top + 0.015, 0],
    ],
    14,
  )
  const out = (y: number): XYZ => {
    const [u, v] = at(y)
    return [u - 0.28, y, v - 0.45]
  }
  f.use('metal', 0x5c5c5e)
  f.tube([out(5.6), out(6.8), out(8.02)], 0.022, 8)
  for (const y of [5.67, 7.98]) {
    const [u, v] = at(y),
      [p, , q] = out(y)
    f.bar([p, y, q], [u + 0.05, y, v + 0.08], 0.035, 0.02)
  }
  const [p, , q] = out(8.34)
  for (let i = 0; i < 4; i++) {
    const w = (i * Math.PI) / 2 + 0.4,
      [s, c] = [Math.sin(w), Math.cos(w)]
    f.tube(
      [
        [p, 8.01, q],
        [p + 0.1 * s, 8.06, q + 0.1 * c],
        [p + 0.2 * s, 8.17, q + 0.2 * c],
      ],
      0.011,
      6,
    )
  }
  const ball: number[][] = []
  for (let i = 0; i <= 16; i++) {
    const t = (i / 16) * Math.PI
    ball.push([8.33 - 0.235 * Math.cos(t), 0.235 * Math.sin(t)])
  }
  f.use('metal', 0x55565c)
  f.lathe(p, q, ball, 28)
  f.lathe(
    p,
    q,
    [
      [8.5, 0.05],
      [8.62, 0.05],
      [8.63, 0.04],
      [8.63, 0],
    ],
    14,
  )
  // A short spout at the side, turned towards the road.
  f.tube(
    [
      [p - 0.1, 8.42, q - 0.12],
      [p - 0.17, 8.47, q - 0.24],
      [p - 0.2, 8.5, q - 0.29],
    ],
    0.04,
    10,
  )
}

function fence(f: Form) {
  const { x, z, height } = japan.fence
  const [g0, g1] = japan.gate
  const run = (a: number, b: number, sign: boolean, bay = 1.45, thick = 0.1) => {
    planks(f, a, b, 0.05, height - 0.28)
    // The sill the planks stand on, dark with dust from the road.
    f.use('wood', 0x6f5f4c)
    f.box((a + b) / 2, 0, -0.01, b - a, 0.07, 0.06, 0.006)
    const n = Math.max(1, Math.round((b - a) / bay))
    for (let i = 0; i <= n; i++) {
      f.use('wood', 0x9c8b76, f.vary(0.08))
      f.box(a + ((b - a) * i) / n, 0, 0.01, thick, height, thick, 0.008)
    }
    f.use('wood', 0xc2b59b)
    for (const y of [0.17, 0.5, 0.88, 1.25, height - 0.27])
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
      top.push([a + ((b - a) * i) / m, height - 0.08 + 0.025 * Math.sin(i * 1.3) * f.random()])
    f.use('wood', 0xa89880)
    f.slab([[b, height - 0.215], [a, height - 0.215], ...top], -0.012, 0.024, [], true)
    rail(f, a, b, height - 0.03, 0.01, 0.04, 0.07)
    if (sign) {
      f.at(b - 0.47, 1.42, 0.065, 0, () => {
        f.use('wood', 0xb09a6c)
        f.box(0, 0, 0.01, board.width, board.height, 0.02, 0.004)
        f.use('wood', 0x54402e)
        raised(f, japon(), 0.02, 0.0215)
      })
    }
  }
  f.at(x, 0, 0, 90, () => {
    run(-5.82, g0 - 0.2, true)
    run(g1 + 0.2, z, false)
    for (const g of [g0, g1]) {
      trunk(f, g, 0, 0.178, 2.53)
    }
  })
  f.at(0, 0, z, 0, () => run(x, japan.fence.end, false, 1.57, 0.065))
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
  gardenGate(f, [[japan.fence.end, z], ...paling, [japan.rooms + 0.6, -11.5]])
}
// Along the garden the canes stand at even steps and to one height (A45712S).
function gardenGate(f: Form, line: Flat) {
  const [from, west, east, ...rest] = line
  const bundle = ([x, z]: [number, number]) => {
    for (let k = 0; k < 9; k++) {
      const q = k * 0.698,
        r = k ? 0.062 : 0
      f.use('wood', bamboo, f.vary(0.14))
      f.tube(
        [
          [x + r * Math.cos(q), 0, z + r * Math.sin(q)],
          [x + r * Math.cos(q), 1.65 + 0.02 * f.random(), z + r * Math.sin(q)],
        ],
        0.023,
        6,
      )
    }
    f.use('metal', 0x231d17)
    for (const y of [0.52, 0.8, 1.13])
      f.lathe(
        x,
        z,
        [
          [y, 0.087],
          [y + 0.022, 0.09],
          [y + 0.044, 0.087],
        ],
        12,
      )
  }
  // One run of canes between two points on dark-tied rails.
  const run = (a: number[], b: number[], high: number, rails: number[], step: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / step)
    const at = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    for (let i = 1; i <= n; i++) {
      const t = (i + 0.3 * (f.random() - 0.5)) / (n + 0.5)
      f.use('wood', bamboo, f.vary(0.16))
      f.tube(
        [at(t, 0), at(t + (0.03 * (f.random() - 0.5)) / l, high * (0.96 + 0.07 * f.random()))],
        0.013 + 0.007 * f.random(),
        6,
      )
    }
    for (const y of rails) {
      f.use('wood', bamboo, 0.96)
      f.tube([at(0, y), at(0.5, y - 0.012), at(1, y + 0.01)], 0.014, 6)
    }
    return at
  }
  const rails = [0.08, 0.46, 0.74]
  run(from, west, 1.16, rails, 0.2)
  const corners = [east, ...rest]
  for (let i = 1; i < corners.length; i++) run(corners[i - 1], corners[i], 1.16, rails, 0.24)
  bundle(west)
  bundle(east)
  // Square posts of weathered wood stand between the canes.
  f.use('wood', 0xaaa291)
  for (const [x, z] of [[9.9, 3.18], [16.15, 3.65], ...rest.slice(1)])
    f.box(x, 0, z, 0.085, 1.2, 0.085, 0.008)
  // Two low leaves swing in from the bundles and stay ajar.
  const leaves = [
    [west, [13.39, 2.5]],
    [east, [13.72, 2.27]],
  ]
  for (const [a, b] of leaves) {
    const at = run(a, b, 1.02, [0.69], 0.185)
    f.use('wood', bamboo, 0.8)
    f.tube([at(1, 0), at(1, 1.07)], 0.024, 6)
    f.use('metal', 0x2a231c)
    for (let i = 1; i < 8; i++) {
      const [x, , z] = at(i / 8, 0)
      for (const s of [-1, 1])
        f.bar(
          [x - 0.03, 0.69 - s * 0.028, z + 0.02],
          [x + 0.03, 0.69 + s * 0.028, z + 0.02],
          0.009,
          0.009,
        )
    }
  }
  // A small dark board on the west leaf: closed.
  f.at(13.03, 0.95, 2.61, 0, () => {
    f.use('metal', 0x2f3a4c)
    f.box(0, 0, 0, 0.38, 0.135, 0.01, 0.002)
    f.use('stone', 0xd9d8d0)
    raised(f, spread('FERMÉ', -0.035, 0.028, 0.27, 0.078, 0.013), 0.005, 0.0065)
  })
  // A long pole lashed slantwise across the paling and the gate.
  f.use('wood', bamboo, 1.04)
  f.tube(
    [
      [9.9, 0.83, 3.26],
      [12.2, 0.64, 2.87],
      [14.95, 0.84, 3.37],
      [15.75, 0.71, 3.64],
      [17.14, 0.48, 4.09],
    ],
    0.02,
    6,
  )
}
// Open bamboo paling, lashed to thin rails.
function picket(f: Form, line: Flat, height: number) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const at = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    // Canes of every length, one or two together, none quite upright.
    for (let d = 0.06; d < l - 0.05; d += 0.08 + 0.15 * f.random())
      for (let k = f.random() < 0.4 ? 2 : 1; k > 0; k--) {
        const h = height * (0.78 + 0.34 * f.random()),
          t = (d + 0.034 * k) / l
        f.use('wood', bamboo, f.vary(0.22))
        f.tube([at(t, 0), at(t + (0.05 * (f.random() - 0.5)) / l, h)], 0.016 + 0.008 * f.random(), 6)
      }
    // Rails as thick as the canes, one of them slipped (A45712S).
    f.use('wood', bamboo, 0.94)
    for (const y of [0.2, 0.48, 0.78])
      f.tube(
        [
          at(0, (y + 0.05 * (f.random() - 0.5)) * height),
          at(0.5, (y - 0.03) * height),
          at(1, (y + 0.05 * (f.random() - 0.5)) * height),
        ],
        0.017,
        6,
      )
    // A bundle of canes stands at each turn.
    f.use('wood', bamboo, 0.9)
    for (let k = 0; k < 7; k++) {
      const p = at(1, 0),
        q = (k * Math.PI) / 3.5
      f.tube(
        [
          [p[0] + 0.045 * Math.cos(q), 0, p[2] + 0.045 * Math.sin(q)],
          [p[0] + 0.045 * Math.cos(q), height * 1.22, p[2] + 0.045 * Math.sin(q)],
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
// The plants are in coursBeds.ts.
function garden(f: Form) {
  // Slatted garden chairs pushed one into the other along the paling.
  for (let i = 0; i < 20; i++) {
    const x = -4.3 + i * 0.44 + 0.05 * f.random()
    f.at(x, 0, japan.fence.z + 0.33, 267 + 6 * f.random(), () => {
      f.use('metal', 0x3c3a36)
      for (const s of [-0.19, 0.19]) {
        f.bar([s, 0, 0.2], [s, 0.86, -0.16], 0.018, 0.01)
        f.bar([s, 0, -0.18], [s, 0.45, 0.2], 0.018, 0.01)
      }
      f.use('wood', 0x9b7c4e, f.vary(0.12))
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
  const { x, z, scale } = japan.size
  f.at(x, 0, z, 0, () => rooms(f), 0, scale)
  fence(f)
  pole(f)
  garden(f)
  return f
}

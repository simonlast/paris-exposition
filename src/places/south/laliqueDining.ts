// The dining room of René Lalique's pavilion, made by Charles Bernel to his
// design. Plate EAL 22 of the Musée des Arts décoratifs was solved for its
// camera and gives every size here. The colours follow A46185 and A46187.
// Local frame: origin on the floor in the middle of the wall toward the hall,
// z away from the back wall with its three windows.
//
// Left out until they are properly carved: the child on each marble table and
// the figures of the four white reliefs over the doors.
import * as T from 'three'
import { both, finish } from '../../kit/kit.ts'
import { clamp, dice, ease, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { crystalline, crystals } from './cathedralGlass.ts'
import { bar } from './diamantaires.ts'
import { laliqueInside } from './gardenPavilionSites.ts'
import { named, put } from './laliqueHall.ts'
import { cloud, mix, shade } from './plumet.ts'

const { half, depth, window: light } = laliqueInside.dining
const middle = -depth / 2
// Underside of the beams, and the field above them.
const beam = 3.62,
  field = 3.98

// Pale satin wood in tall veneers, each a little apart in tone.
const veneer = (u: number, y: number, seed = 0) => {
  const sheetAt = Math.floor(u / 0.46 + 60)
  const tone = 0.5 + 0.5 * Math.sin(sheetAt * 12.9898 + seed * 4.1)
  const grain = cloud(u * 26 + sheetAt * 7, y * 0.9 + seed),
    wave = cloud(u * 2.4 + sheetAt, y * 5.5 + seed * 3)
  return shade(mix(0x85765b, 0xc0b295, 0.1 + 0.45 * grain + 0.3 * wave + 0.16 * tone), 0.97)
}
const silver = (x: number, y: number, z: number) =>
  // Pressed silver leaf: a running sprig, dark in its hollows.
  mix(0xa49b82, 0xcfc7af, 0.5 + 0.5 * Math.sin((x + z) * 150 + 2 * Math.sin(y * 260)))
// White marble with a few soft grey veins.
const white = (x: number, y: number) => {
  const bend = 2.2 * cloud(x * 1.3, y * 1.3)
  const vein = 1 - Math.abs(2 * cloud(x * 1.1 + bend, y * 2.1 - bend) - 1)
  return mix(mix(0xc6bfae, 0xd8d1c1, cloud(x * 4, y * 4)), 0x9f9a8e, 0.3 * ease(0.93, 1, vein))
}
const stone = (x: number, y: number, z: number) => white(x * 1.7 + z, y * 1.7 + z * 0.6)

// A flat board in the wall plane, x along it, facing the room.
const board = (x0: number, x1: number, y0: number, y1: number, z: number, seed = 0) =>
  sheet(
    Math.max(2, Math.round((x1 - x0) / 0.045)),
    Math.max(2, Math.round((y1 - y0) / 0.16)),
    (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z],
    (x, y) => veneer(x, y, seed),
  )
// Stepped frame round an opening, with a silvered strip along each step. The
// outer size shrinks inward and backward from `z`.
function frame(x0: number, x1: number, y0: number, y1: number, z: number, steps: number, sill = false) {
  const parts: T.BufferGeometry[] = []
  const w = 0.045,
    back = 0.05
  for (let k = 0; k < steps; k++) {
    const [a, b, c] = [x0 + k * w, x1 - k * w, y1 - k * w]
    const Z = z - k * back
    const strip = k === steps - 1 || k === 0
    const tone = strip ? silver : (x: number, y: number) => veneer(x, y, 9)
    const n = strip ? 48 : 2
    const line = (p: V3, q: V3, r: V3) =>
      parts.push(
        sheet(
          n * 2,
          2,
          (u, v) => [
            p[0] + (q[0] - p[0]) * u + (r[0] - p[0]) * v,
            p[1] + (q[1] - p[1]) * u + (r[1] - p[1]) * v,
            p[2],
          ],
          tone,
        ),
      )
    line([a, c - w, Z], [b, c - w, Z], [a, c, Z])
    line([a, y0, Z], [a, c, Z], [a + w, y0, Z])
    parts.push(
      ...both.map((s) =>
        slab(s < 0 ? a + w / 2 : b - w / 2, y0, Z - back / 2, w, c - y0, back - 0.002, tone),
      ),
    )
    parts.push(slab((a + b) / 2, c - w, Z - back / 2, b - a, w, back - 0.002, tone))
    if (sill) parts.push(slab((a + b) / 2, y0, Z - back / 2, b - a, w * 0.6, back - 0.002, tone))
  }
  return parts
}

function floor() {
  const far = [1.64, 0.67]
  const bands = [0, 0.27, 0.65, 1.07]
  const w = 0.085
  const paint = (x: number, _y: number, z: number) => {
    const Z = z - middle
    // How far out from the innermost band, on whichever side is nearer.
    const out = Math.max(Math.abs(x) - far[0], Math.abs(Z) - far[1])
    if (out > 1.62) return shade(white(x * 0.8, z * 0.8), 0.82)
    if (bands.some((b) => out > b - w && out < b)) return shade(white(x * 2, z * 2), 0.86)
    // Dark boards run with the bands and are mitred at the corners.
    const long = Math.abs(Z) - far[1] > Math.abs(x) - far[0]
    const [a, b] = long ? [Z, x] : [x, Z]
    const row = Math.floor(a / 0.14 + 50)
    const at = b / 1.1 + row * 0.37
    const seam =
      Math.abs(a / 0.14 + 50 - Math.round(a / 0.14 + 50)) * 0.14 < 0.0035 ||
      Math.abs(at - Math.round(at)) * 1.1 < 0.0035
    const tone = 0.5 + 0.5 * Math.sin(row * 7.1 + Math.floor(at + 0.5) * 3.7)
    return shade(
      mix(0x3f2f22, 0x5f4833, 0.35 * tone + 0.6 * cloud(b * 1.6 + row, a * 34)),
      seam ? 0.6 : 1,
    )
  }
  return named(
    'glazed parquet',
    sheet(
      330,
      240,
      (u, v) => [-half - 0.02 + (2 * half + 0.04) * u, 0.008, 0.02 - (depth + 0.04) * v],
      paint,
    ),
  )
}
// Pressed glass tiles let into the floor at both ends of the table's foot.
function tiles() {
  const parts: T.BufferGeometry[] = []
  const [nx, nz, p] = [6, 5, 0.125]
  parts.push(slab(0, 0.006, 0, nx * p + 0.03, 0.006, nz * p + 0.03, 0x57584f))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, z] = [(i - (nx - 1) / 2) * p, (j - (nz - 1) / 2) * p]
      // Each holds a round flower in low relief.
      parts.push(
        sheet(
          14,
          14,
          (u, v) => {
            const [a, b] = [(u - 0.5) * 2, (v - 0.5) * 2]
            const r = Math.hypot(a, b),
              t = Math.atan2(b, a)
            const flower =
              ease(0.92, 0.8, r) * (0.5 + 0.5 * Math.abs(Math.cos(t * 6 + 2.2 * r))) * (0.4 + 0.6 * r)
            return [x + a * p * 0.47, 0.013 + 0.006 * flower, z - b * p * 0.47]
          },
          (_x, y) => mix(0x686b5f, 0xc9cbb9, ease(0.0135, 0.0185, y)),
        ),
      )
    }
  return named('glazed tiles', fuse(...parts))
}
// Six by four coffers. Their beams step up in three mouldings, each with a
// silvered strip.
function ceiling() {
  const parts: T.BufferGeometry[] = []
  const [px, pz] = [1.39, 1.4],
    w = 0.115
  const wood = (x: number, y: number, z: number) => shade(veneer(x + z, y * 2 + x, 5), 0.94)
  const xs = [-2, -1, 0, 1, 2].map((i) => i * px),
    zs = [-1, 0, 1].map((j) => middle + j * pz)
  const edges = (list: number[], a: number, b: number) => {
    const at = [a, ...list, b]
    return at
      .slice(1)
      .map((q, i) => [at[i] + (i ? w : 0.06), q - (i === at.length - 2 ? 0.06 : w)] as const)
  }
  // Undersides of the beams, long ones whole and the others between them.
  for (const z of zs)
    parts.push(sheet(90, 2, (u, v) => [-half + 2 * half * u, beam, z - w + 2 * w * v], wood))
  const cols = edges(xs, -half, half),
    rows = edges(zs, -depth, 0)
  for (const x of xs)
    for (const [z0, z1] of rows)
      parts.push(sheet(3, 14, (u, v) => [x - w + 2 * w * u, beam, z0 + (z1 - z0) * v], wood))
  for (const [x0, x1] of cols)
    for (const [z0, z1] of rows) {
      let [a, b, c, d, y] = [x0, x1, z0, z1, beam]
      const rise = (field - beam) / 3
      for (let k = 0; k < 3; k++) {
        // A riser, faced in silver along its lower edge, then a step inward.
        const Y = y + rise
        const side = (p: V3, q: V3) =>
          parts.push(
            sheet(
              Math.max(8, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.016)),
              4,
              (u, v) => {
                const h = [0, 0.02, 0.4, 0.44, 1][Math.round(v * 4)]
                return [p[0] + (q[0] - p[0]) * u, y + rise * h, p[2] + (q[2] - p[2]) * u]
              },
              (x, py, z) => (py < y + rise * 0.42 ? silver(x, py, z) : wood(x, py, z)),
            ),
          )
        side([a, y, c], [b, y, c])
        side([b, y, d], [a, y, d])
        side([a, y, d], [a, y, c])
        side([b, y, c], [b, y, d])
        const s = k < 2 ? 0.04 : 0
        const [A, B, C, E] = [a + s, b - s, c + s, d - s]
        if (s)
          for (const [p, q, r, t] of [
            [a, b, c, C],
            [a, b, E, d],
            [a, A, C, E],
            [B, b, C, E],
          ])
            parts.push(
              sheet(1, 1, (u, v) => [p + (q - p) * u, Y, r + (t - r) * v], shade(0xb59d72, 0.8)),
            )
        ;[a, b, c, d, y] = [A, B, C, E, Y]
      }
      parts.push(
        sheet(
          18,
          18,
          (u, v) => [a + (b - a) * u, field, c + (d - c) * v],
          (x, y, z) => shade(wood(x, y, z), 0.93),
        ),
      )
    }
  // The cornice: five silvered lines down to the panelling.
  const line = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
    const long = Math.hypot(x1 - x0, z1 - z0)
    const section: [number, number][] = []
    for (let k = 0; k <= 5; k++)
      section.push([0.13 - k * 0.024, beam - k * 0.048], [0.13 - k * 0.024, beam - k * 0.048 - 0.046])
    for (let k = 1; k < section.length; k++) {
      const [p, q] = [section[k - 1], section[k]]
      parts.push(
        sheet(
          Math.round(long / 0.016),
          1,
          (u, v) => {
            const o = q[0] + (p[0] - q[0]) * v,
              y = q[1] + (p[1] - q[1]) * v
            return [x0 + (x1 - x0) * u + nx * o, y, z0 + (z1 - z0) * u + nz * o]
          },
          k % 2 ? silver : 0x9c8761,
        ),
      )
    }
  }
  line(-half, -depth, half, -depth, 0, 1)
  line(half, 0, -half, 0, 0, -1)
  line(-half, 0, -half, -depth, 1, 0)
  line(half, -depth, half, 0, -1, 0)
  return named('glazed veneer ceiling', fuse(...parts))
}
const top = beam - 0.24
// Back wall with its three windows: panels, a dado that stands out below the
// sills, and a stepped frame round each window.
function backWall() {
  const parts: T.BufferGeometry[] = []
  const { half: g, pitch, sill, head } = light
  const z = -depth + 0.13
  const o = g + 0.17
  const edges = [-half, -pitch - o, -pitch + o, -o, o, pitch - o, pitch + o, half]
  for (let i = 0; i < edges.length; i += 2) parts.push(board(edges[i], edges[i + 1], 0.4, top, z, i))
  for (const k of [-1, 0, 1]) {
    const x = k * pitch
    parts.push(board(x - o, x + o, head + 0.17, top, z, k + 3))
    parts.push(...frame(x - o, x + o, sill, head + 0.17, z, 4, true))
    parts.push(slab(x, 0, z - 0.03, 2 * o, sill, 0.14, (px, y) => veneer(px, y * 1.4, 2)))
  }
  for (let i = 0; i < edges.length; i += 2) {
    const [a, b] = [edges[i], edges[i + 1]]
    parts.push(slab((a + b) / 2, 0, z + 0.025, b - a, 0.4, 0.06, (px, y) => veneer(px, y * 1.4, 2)))
  }
  return named('glazed veneer back', fuse(...parts))
}
// A side wall seen from the room: x runs along it, 0 in its middle. Two doors
// under white marble panels, and a wide recess for the marble table.
function sideWall() {
  const parts: T.BufferGeometry[] = []
  const L = depth / 2
  const z = 0.13
  const [d0, d1] = [1.47, 2.38],
    r = 0.96
  for (const s of both) {
    const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
    const [a, b] = span(d0, d1)
    parts.push(board(...span(d1, L), 0.32, top, z, 1), board(...span(r, d0), 0.32, top, z, 3))
    parts.push(board(a, b, 2.45, 2.56, z, 4), board(a, b, 3.24, top, z, 5))
    parts.push(...frame(a, b, 0.02, 2.45, z, 3))
    // The leaf itself, one quiet sheet of the same wood.
    parts.push(board(a + 0.13, b - 0.13, 0.02, 2.32, z - 0.092, 7))
    parts.push(
      slab((a + b) / 2, 2.56, z + 0.005, b - a - 0.02, 0.68, 0.05, (x, y, w) =>
        shade(stone(x, y, w), 0.97),
      ),
    )
    for (const [p, q] of [span(d1, L), span(r, d0)])
      parts.push(slab((p + q) / 2, 0, z + 0.02, q - p, 0.32, 0.05, (x, y) => veneer(x, y * 1.4, 2)))
  }
  // The recess is framed twice, each frame a step further back.
  const deep = 0.02
  parts.push(board(-r, r, 3.08, top, z, 6))
  for (const s of both)
    parts.push(
      slab(s * (r - 0.005), 0, (z + deep) / 2, 0.01, 3.08, z - deep, (_x, y, q) => veneer(q, y)),
    )
  parts.push(slab(0, 3.07, (z + deep) / 2, 2 * r, 0.01, z - deep, 0x8c754f))
  parts.push(board(-r, r, 0, 3.08, deep, 8))
  for (const [w, h, k] of [
    [0.76, 2.86, 1],
    [0.5, 2.58, 2],
  ])
    // Each a flat sheet with a dark line round it: an edge this thin shades itself.
    parts.push(
      sheet(
        2,
        2,
        (u, v) => [(u - 0.5) * (2 * w + 0.014), 0.9 + (h - 0.893) * v, deep + k * 0.011 - 0.005],
        0x6b5c42,
      ),
      board(-w, w, 0.9, h, deep + k * 0.011, 8 + k),
    )
  return named('glazed veneer side', fuse(...parts))
}
// The wall toward the hall, round the wide opening.
function frontWall() {
  const o = laliqueInside.opening
  const z = -0.05
  const g = fuse(
    ...both.map((s) => {
      const [a, b] = s > 0 ? [o.back, half] : [-half, -o.back]
      return board(a, b, 0, top, 0, 2 + s)
    }),
    board(-o.back, o.back, o.tall - 0.01, top, 0, 5),
  )
  return named('glazed veneer front', g.rotateY(Math.PI).translate(0, 0, z))
}
// White marble table with square legs, a carved block at the head of each, a
// shelf near the floor and a panelled back.
function console_() {
  const g = fuse(
    slab(0, 0.96, 0, 1.96, 0.075, 0.46, stone),
    slab(0, 0, 0, 1.96, 0.09, 0.46, stone),
    ...both.map((s) => slab(s * 0.8, 0.09, 0.09, 0.2, 0.72, 0.2, stone)),
    // Heads of the legs, with a low pressed pattern.
    ...both.map((s) =>
      slab(s * 0.8, 0.81, 0.09, 0.215, 0.15, 0.215, (x, y, z) =>
        shade(
          stone(x, y, z),
          0.84 + 0.16 * ease(-0.3, 0.3, Math.sin(x * 160) * Math.sin(y * 170) + Math.sin(z * 160) * 0.4),
        ),
      ),
    ),
    slab(0, 0.09, -0.17, 1.8, 0.87, 0.06, stone),
    ...both.map((s) =>
      slab(s * 0.61, 0.2, -0.135, 0.02, 0.64, 0.012, (x, y, z) => shade(stone(x, y, z), 0.82)),
    ),
    slab(0, 0.2, -0.135, 1.22, 0.02, 0.012, (x, y, z) => shade(stone(x, y, z), 0.82)),
    slab(0, 0.82, -0.135, 1.22, 0.02, 0.012, (x, y, z) => shade(stone(x, y, z), 0.82)),
  )
  return named('glazed marble', g)
}
// Ground glass with a fountain etched in it, bright with the day behind.
function windowPane() {
  const { half: g, sill, head } = light
  const [w, h] = [2 * g, head - sill]
  // Three tiers of jets that rise, fall over and drip, as the plate shows them.
  const jets = (x: number, y: number) => {
    let ink = 0
    for (const [foot, tip, spread, n] of [
      [0.02, 0.62, 0.27, 4],
      [0.16, 0.8, 0.3, 4],
      [0.36, 1.0, 0.2, 5],
    ])
      for (let k = 1; k <= n; k++) {
        const s = (spread * k) / n
        const a = Math.abs(x)
        // Rising stem, then an arch falling to the outside.
        const peak = foot + (tip - foot) * (1 - 0.13 * (n - k) - 0.02 * k)
        const stem = 0.018 * k + 0.02 * ease(foot, peak, y)
        if (y > foot && y < peak - s * 0.5)
          ink = Math.max(ink, 0.55 * Math.exp(-(((a - stem) / 0.0045) ** 2)))
        const cx = stem + s * 0.5,
          ry = s * 0.62
        const e = Math.hypot((a - cx) / (s * 0.5), (y - peak + ry) / ry)
        if (y > peak - ry) ink = Math.max(ink, 0.6 * Math.exp(-((((e - 1) * s * 0.5) / 0.005) ** 2)))
        // Drops along the falling side.
        else if (y > peak - ry - 0.2 && y > foot) {
          const drop = 0.5 + 0.5 * Math.sin(y * 260 + k)
          ink = Math.max(ink, 0.5 * drop * Math.exp(-(((a - stem - s) / 0.007) ** 2)))
        }
      }
    return ink
  }
  const g2 = sheet(
    200,
    220,
    (u, v) => [(u - 0.5) * w, sill + h * v, 0],
    (x, y) => {
      const up = (y - sill) / h
      const streak = cloud(x * 90, y * 0.5) * 0.6 + cloud(x * 210, y * 0.9) * 0.4
      const day = 0.9 + 0.05 * up - 0.1 * ease(0.85, 1, Math.abs(x) / g) + 0.07 * (streak - 0.5)
      // As bright as the walls let it be: with one exposure for the whole room the full day behind the
      // glass burnt out, and the fountain with it.
      return shade(0xeff1ea, 0.42 * clamp(day - 0.3 * jets(x / w, (up - 0.06) / 0.88)))
    },
  )
  return named('lit window', g2)
}
// Round mirror of frosted glass with a half bowl at its foot that hides a lamp.
function wallLamp() {
  const r = 0.2
  const leaf = (x: number, y: number) => {
    // Blades spread from the foot of the disc.
    let k = 0
    for (let i = -3; i <= 3; i++) {
      const t = (y + r) / (2 * r),
        c = i * 0.045 * t ** 1.4 + i * 0.012
      k = Math.max(k, Math.exp(-(((x - c) / (0.009 * (1.2 - t))) ** 2)) * ease(0.78, 0.6, t))
    }
    return k
  }
  return named(
    'glazed lamp',
    fuse(
      sheet(
        56,
        20,
        (u, v) => {
          const a = u * Math.PI * 2
          return [r * v * Math.sin(a), -r * v * Math.cos(a), 0.018 - 0.01 * v ** 6]
        },
        (x, y) => mix(0xb4a888, 0xefe6cc, 0.45 + 0.5 * leaf(x, y) + 0.2 * ease(0.1, -0.2, y)),
        true,
      ),
      sheet(
        28,
        10,
        (u, v) => {
          const a = Math.PI * (u - 0.5)
          const q = 0.135 * Math.cos((v * Math.PI) / 2) ** 0.6
          return [q * Math.sin(a), -0.075 - 0.105 * v, 0.02 + q * 0.62 * Math.cos(a)]
        },
        (_x, y) => mix(0xe9dfc4, 0xfff6de, ease(-0.17, -0.08, y)),
        true,
      ),
    ),
  )
}
// A bowl of eight pressed panels, fruit and leaves by turns, held in bronze and
// hung from the crossing of the beams by eight jointed tubes.
const bowl = { y: 1.96, r: 0.53, deep: 0.27 }
function chandelier(glazing: boolean) {
  const parts: T.BufferGeometry[] = []
  const { y, r, deep } = bowl
  // The four leafy panels reach further out than the four with fruit.
  const out = (a: number) => {
    const c = Math.cos(a * 4)
    return r * (0.9 + 0.13 * Math.sign(c) * Math.abs(c) ** 0.35)
  }
  const roll = dice(22)
  const fruits = Array.from({ length: 36 }, () => [
    0.12 + 0.76 * roll(),
    0.42 + 0.48 * roll(),
    0.09 + 0.05 * roll(),
  ])
  const pattern = (a: number, v: number) => {
    const p = (((a / (Math.PI / 4) + 0.5) % 1) + 1) % 1,
      kind = ((Math.round(a / (Math.PI / 4)) % 2) + 2) % 2
    if (kind) {
      let k = 0
      for (const [u, w, s] of fruits) k = Math.max(k, 1 - Math.hypot((p - u) * 0.95, (v - w) * 0.75) / s)
      return clamp(k * 1.6)
    }
    // Long leaves on twigs that lean outward to the rim.
    let k = 0
    for (let i = 0; i < 26; i++) {
      const u = 0.5 + 0.42 * Math.sin(i * 2.4),
        w = 0.18 + 0.75 * ((i * 0.618) % 1)
      const t = (i % 2 ? 1 : -1) * 0.7 + (u - 0.5)
      const [dx, dy] = [(p - u) * 0.9, (v - w) * 0.75]
      const [e, f] = [dx * Math.cos(t) + dy * Math.sin(t), -dx * Math.sin(t) + dy * Math.cos(t)]
      k = Math.max(k, 1 - Math.hypot(e / 0.028, f / 0.13))
    }
    return clamp(k * 1.7)
  }
  if (glazing) {
    const hold: number[] = []
    const panels = sheet(
      320,
      40,
      (u, v) => {
        const a = u * Math.PI * 2
        const h = pattern(a, v)
        hold.push(0.2 + 0.62 * ease(0, 0.75, h) * (0.8 + 0.2 * Math.sin(h * 9)))
        const q = 0.05 + (out(a) - 0.05) * Math.sin((v * Math.PI) / 2) ** 0.85 + 0.011 * h
        return [q * Math.sin(a), y - deep * Math.cos((v * Math.PI) / 2) ** 0.9, q * Math.cos(a)]
      },
      0xf0ead6,
    )
    let i = 0
    return crystalline(panels, () => hold[i++])
  }
  const bronze = 0x6b5a3e
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * Math.PI) / 4
    const at = (v: number): V3 => {
      const q = 0.055 + (out(a) - 0.05) * Math.sin((v * Math.PI) / 2) ** 0.85 + 0.006
      return [q * Math.sin(a), y - deep * Math.cos((v * Math.PI) / 2) ** 0.9 - 0.004, q * Math.cos(a)]
    }
    for (let i = 0; i < 12; i++) parts.push(bar(at(i / 12), at((i + 1) / 12), 0.009, bronze, 0.009))
  }
  // Rim, finial and tubes.
  const n = 160
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
    const p = (t: number): V3 => [
      (out(t) + 0.004) * Math.sin(t),
      y + 0.006,
      (out(t) + 0.004) * Math.cos(t),
    ]
    parts.push(bar(p(a), p(b), 0.012, bronze, 0.016))
  }
  parts.push(
    turned(
      [
        [0, y - deep - 0.12],
        [0.02, y - deep - 0.1],
        [0.022, y - deep - 0.075],
        [0.012, y - deep - 0.06],
        [0.03, y - deep - 0.03],
        [0.062, y - deep + 0.006],
      ],
      20,
      0xa79f86,
    ),
  )
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * Math.PI) / 4
    const q = k % 2 ? 0.13 : 0.2
    const [x, z] = [q * Math.sin(a), q * Math.cos(a)]
    parts.push(
      painted(
        new T.CylinderGeometry(0.0055, 0.0055, beam - y + 0.1, 8).translate(x, (beam + y - 0.1) / 2, z),
        0xb9b3a0,
      ),
    )
    // Joints like those of bamboo.
    for (let j = 0; j < 5; j++)
      parts.push(
        painted(
          new T.CylinderGeometry(0.0085, 0.0085, 0.012, 8).translate(x, y + 0.2 + j * 0.32, z),
          0xd0cab6,
        ),
      )
  }
  parts.push(
    turned(
      [
        [0.24, beam - 0.03],
        [0.25, beam - 0.02],
        [0.25, beam + 0.001],
      ],
      32,
      0xa89a7a,
    ),
  )
  return named('glazed chandelier', fuse(...parts))
}
const height = 0.725
function table() {
  const wood = (x: number, y: number, z: number) => veneer(x * 0.7 + y * 3, z * 2 + y, 4)
  const strip = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const g = new T.BoxGeometry(w, h, d, Math.round(w / 0.015), 1, Math.round(d / 0.015)).translate(
      x,
      y + h / 2,
      z,
    )
    return painted(g, silver)
  }
  return named(
    'glazed veneer table',
    fuse(
      slab(0, height - 0.03, 0, 2.2, 0.03, 1.27, wood),
      strip(0, height - 0.055, 0, 2.17, 0.025, 1.24),
      slab(0, height - 0.08, 0, 2.13, 0.025, 1.2, wood),
      strip(0, height - 0.1, 0, 2.08, 0.02, 1.15),
      // Pillar, two mouldings and the sloping foot.
      slab(0, 0.2, 0, 0.62, height - 0.3, 0.36, wood),
      slab(0, 0.165, 0, 0.7, 0.04, 0.44, wood),
      slab(0, 0.13, 0, 0.77, 0.04, 0.5, wood),
      ...slope(1.1, 0.63, 0.79, 0.52, 0.035, 0.135, wood),
      slab(0, 0.008, 0, 1.12, 0.03, 0.65, wood),
    ),
  )
}
// Four sloping faces between two rectangles.
function slope(
  w: number,
  d: number,
  W: number,
  D: number,
  y: number,
  Y: number,
  paint: (x: number, y: number, z: number) => number,
) {
  const c = (a: number, b: number, h: number): V3[] => [
    [-a / 2, h, b / 2],
    [a / 2, h, b / 2],
    [a / 2, h, -b / 2],
    [-a / 2, h, -b / 2],
  ]
  const [low, high] = [c(w, d, y), c(W, D, Y)]
  return [0, 1, 2, 3].map((i) => {
    const j = (i + 1) % 4
    return sheet(
      8,
      3,
      (u, v) =>
        [0, 1, 2].map((k) => {
          const p = low[i][k] + (low[j][k] - low[i][k]) * u,
            q = high[i][k] + (high[j][k] - high[i][k]) * u
          return p + (q - p) * v
        }) as V3,
      paint,
    )
  })
}
// Low chair: a curved back, a stuffed seat in brown leather, tapering legs
// with silvered fluting on their faces.
function chair() {
  const wood = (x: number, y: number, z: number) => shade(veneer(x + z, y * 1.5, 6), 0.95)
  const hide = (x: number, y: number, z: number) =>
    mix(0x4c3423, 0x6d4d34, cloud(x * 13 + z, z * 13 + y * 7))
  const parts: T.BufferGeometry[] = []
  const leg = (x: number, z: number, high: number, lean = 0) => {
    parts.push(
      ...[0, 1, 2, 3].map((i) =>
        sheet(
          2,
          8,
          (u, v) => {
            const w = 0.013 + 0.0075 * clamp(v * (high / 0.42))
            const a = (i * Math.PI) / 2
            const [p, q] = [(u - 0.5) * 2 * w, w]
            return [
              x + p * Math.cos(a) + q * Math.sin(a),
              high * v,
              z - p * Math.sin(a) + q * Math.cos(a) - lean * v ** 3,
            ]
          },
          wood,
        ),
      ),
    )
  }
  for (const s of both) {
    leg(s * 0.2, 0.19, 0.4)
    leg(s * 0.19, -0.2, 0.41)
  }
  for (const s of both)
    for (let k = 0; k < 26; k++)
      parts.push(
        slab(s * 0.2, 0.03 + k * 0.013, 0.2105, 0.018, 0.0075, 0.003, k % 2 ? 0xd7cfb6 : 0x9b917a),
      )
  parts.push(slab(0, 0.36, 0.198, 0.4, 0.05, 0.02, wood), slab(0, 0.36, -0.198, 0.38, 0.05, 0.02, wood))
  for (const s of both) parts.push(slab(s * 0.203, 0.36, 0, 0.02, 0.05, 0.4, wood))
  // Seat, domed a little.
  for (const under of [false, true])
    parts.push(
      sheet(
        16,
        16,
        (u, v) => {
          const [a, b] = [(u - 0.5) * 2, (v - 0.5) * 2]
          const k = (1 - a ** 6) * (1 - b ** 6)
          return [a * 0.218, under ? 0.4 : 0.405 + 0.055 * k ** 0.5, -b * 0.212]
        },
        hide,
        under,
      ),
    )
  // The back bends round the sitter and leans.
  const back = (
    y0: number,
    y1: number,
    t: number,
    paint: (x: number, y: number, z: number) => number,
    r = 0,
  ) => {
    for (const f of [false, true])
      parts.push(
        sheet(
          18,
          6,
          (u, v) => {
            const a = (u - 0.5) * 2,
              y = y0 + (y1 - y0) * v
            const z = -0.205 + 0.045 * a * a - 0.14 * ((y - 0.41) / 0.4) ** 1.4
            return [a * (0.212 - r), y, z + (f ? -t : t)]
          },
          paint,
          f,
        ),
      )
  }
  back(0.41, 0.79, 0.011, wood)
  back(0.46, 0.745, 0.021, hide, 0.018)
  parts.push(
    sheet(
      18,
      1,
      (u, v) => {
        const a = (u - 0.5) * 2
        return [a * 0.212, 0.79, -0.205 + 0.045 * a * a - 0.14 * (0.38 / 0.4) ** 1.4 + 0.011 - 0.022 * v]
      },
      wood,
    ),
  )
  return named('glazed veneer chair', fuse(...parts))
}

// ------------------------------------------------------- the laid table
const crystal = (k: number) => mix(0xb2b6aa, 0xf6f6ee, k)
// Stemmed glass with fine cut flutes round its cup, which opens in a wide cone.
// Four sizes stand at each place.
function glass(h: number, r: number) {
  const cup: [number, number][] = [
    [0.004, h * 0.42],
    [r * 0.34, h * 0.49],
    [r * 0.66, h * 0.68],
    [r * 0.87, h * 0.86],
    [r, h],
  ]
  const curve = new T.CatmullRomCurve3(cup.map(([a, b]) => new T.Vector3(a, b, 0)))
  const flute = (x: number, z: number) => 0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 18)
  return [
    crystalline(
      sheet(
        72,
        12,
        (u, v) => {
          const p = curve.getPoint(v),
            a = u * Math.PI * 2
          return [p.x * Math.sin(a), p.y, p.x * Math.cos(a)]
        },
        crystal(0.9),
      ),
      (x, y, z) => 0.08 + 0.42 * ease(h * 0.92, h * 0.6, y) * flute(x, z) + 0.5 * ease(h * 0.96, h, y),
    ),
    crystalline(
      turned(
        [
          [r * 0.72, 0],
          [r * 0.72, 0.002],
          [0.008, 0.007],
          [0.0035, 0.014],
          [0.0035, h * 0.34],
          [0.007, h * 0.38],
          [0.004, h * 0.425],
        ],
        18,
        crystal(0.85),
      ),
      (_x, y) => 0.3 + 0.25 * ease(h * 0.2, h * 0.4, y),
    ),
  ]
}
// One place: a woven mat, and on it a glass plate with fluted rim and four glasses.
const mat = () =>
  named(
    'mat',
    sheet(
      46,
      30,
      (u, v) => [(u - 0.5) * 0.44, 0.002, -(v - 0.5) * 0.3],
      (x, _y, z) => {
        const weave = Math.sin(x * 420) * Math.sin(z * 420)
        const hem = Math.max(Math.abs(x) / 0.22, Math.abs(z) / 0.15) > 0.92
        return mix(0x8c7f63, 0xb7a988, (hem ? 0.75 : 0.35) + 0.25 * weave)
      },
    ),
  )
function place() {
  const parts = [
    crystalline(
      sheet(
        144,
        9,
        (u, v) => {
          const a = u * Math.PI * 2
          const r = 0.002 + 0.128 * v
          return [r * Math.sin(a), 0.006 + 0.013 * ease(0.62, 1, v), r * Math.cos(a)]
        },
        crystal(0.85),
      ),
      (x, _y, z) => {
        const r = Math.hypot(x, z) / 0.13
        const rays = 0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 36)
        return r > 0.62 ? 0.14 + 0.4 * rays + 0.3 * ease(0.94, 1, r) : 0.1
      },
    ),
  ]
  for (const [x, z, h, r] of [
    [-0.12, -0.175, 0.145, 0.043],
    [-0.03, -0.195, 0.155, 0.052],
    [0.07, -0.19, 0.125, 0.041],
    [0.15, -0.165, 0.1, 0.035],
  ])
    parts.push(...glass(h, r).map((g) => g.translate(x, 0.001, z)))
  return crystals(...parts)
}
function decanter() {
  const g = turned(
    [
      [0.045, 0],
      [0.075, 0.012],
      [0.088, 0.045],
      [0.078, 0.085],
      [0.035, 0.115],
      [0.017, 0.13],
      [0.015, 0.175],
      [0.026, 0.19],
      [0.022, 0.192],
      [0.022, 0.198],
      [0.036, 0.215],
      [0.034, 0.24],
      [0.012, 0.262],
      [0, 0.265],
    ],
    32,
    crystal(0.85),
  )
  return crystalline(
    g,
    (x, y, z) =>
      0.14 +
      0.3 * ease(0.09, 0.02, y) * (0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 16)) +
      0.25 * ease(0.18, 0.2, y),
  )
}
// Three-armed candlestick with a panel of grapes between the arms, 44 cm high:
// the model Lalique first sold in 1924.
function candlestick() {
  const parts: T.BufferGeometry[] = []
  const pale = crystal(0.9)
  parts.push(
    turned(
      [
        [0.078, 0],
        [0.078, 0.008],
        [0.05, 0.016],
        [0.02, 0.028],
        [0.016, 0.06],
        [0.017, 0.12],
        [0.024, 0.135],
      ],
      28,
      pale,
    ),
  )
  // The arms curve out and up from the stem.
  const arm = (s: number): V3[] =>
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return [s * 0.088 * Math.sin((Math.min(1, t * 1.35) * Math.PI) / 2), 0.13 + 0.17 * t, 0]
    })
  for (const s of [-1, 0, 1]) {
    const line = s
      ? arm(s)
      : ([
          [0, 0.12, 0],
          [0, 0.3, 0],
        ] as V3[])
    for (let i = 1; i < line.length; i++) parts.push(bar(line[i - 1], line[i], 0.011, pale, 0.014))
    // A ribbed tube holds each candle.
    parts.push(
      ...[false, true].map((inner) =>
        sheet(
          30,
          6,
          (u, v) => {
            const a = u * Math.PI * 2,
              q = 0.0235 + 0.0035 * v - (inner ? 0.002 : 0)
            return [s * 0.088 + q * Math.sin(a), 0.3 + 0.13 * v, q * Math.cos(a)]
          },
          (x, y, z) =>
            crystal(
              0.55 +
                0.35 * Math.abs(Math.cos(Math.atan2(x - s * 0.088, z) * 9)) -
                0.1 * ease(0.33, 0.3, y),
            ),
          inner,
        ),
      ),
      turned(
        [
          [0.012, 0.288],
          [0.03, 0.298],
          [0.03, 0.303],
          [0.012, 0.304],
        ],
        20,
        pale,
      ).translate(s * 0.088, 0, 0),
    )
  }
  // Grapes and tendrils in the two gaps.
  const roll = dice(44)
  for (const s of both) {
    for (let i = 0; i < 26; i++) {
      const y = 0.165 + 0.12 * roll()
      const w = 0.072 * Math.sin((Math.min(1, ((y - 0.13) / 0.17) * 1.35) * Math.PI) / 2)
      parts.push(
        painted(
          new T.SphereGeometry(0.0085, 7, 5).translate(s * (0.01 + (w - 0.004) * roll()), y, 0),
          crystal(0.5 + 0.4 * roll()),
        ),
      )
    }
    for (let i = 0; i < 3; i++) {
      const c = 0.02 + 0.016 * i
      parts.push(
        painted(
          new T.TorusGeometry(0.014, 0.0025, 4, 14, 4.6)
            .rotateZ(i * 1.9)
            .translate(s * c, 0.18 + 0.045 * i, 0),
          pale,
        ),
      )
    }
  }
  return crystalline(fuse(...parts), (_x, y) => (y > 0.306 ? 0.5 : 0.42 - 0.2 * ease(0.03, 0.01, y)))
}
// Yellow roses, full and low, in a shallow glass bowl.
function roses() {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.06, 0],
        [0.1, 0.01],
        [0.17, 0.035],
        [0.19, 0.045],
        [0.186, 0.047],
        [0.1, 0.02],
      ],
      40,
      (x, _y, z) => crystal(0.5 + 0.35 * Math.abs(Math.cos(Math.atan2(x, z) * 14))),
    ),
  ]
  const roll = dice(7)
  const n = 27
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      a = i * 2.39996
    const r = 0.15 * Math.sqrt(t),
      y = 0.07 + 0.105 * Math.sqrt(1 - t * 0.92) + 0.012 * roll()
    const size = 0.031 + 0.009 * roll()
    const lean = r * 5.4
    const tone = mix(0xe2bb55, 0xfaeab6, roll())
    const flower: T.BufferGeometry[] = []
    // Petals wrap the heart in turning rows.
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 5; k++) {
        const b = ((k + row * 0.55) / 5) * Math.PI * 2 + roll() * 0.3
        const q = size * (0.24 + 0.25 * row),
          up = size * (1.15 - 0.2 * row)
        flower.push(
          sheet(
            6,
            4,
            (u, v) => {
              const c = b + (u - 0.5) * (1.9 - 0.12 * row)
              const flare = q * (0.55 + 0.5 * v ** 0.8 + (row > 1 ? 0.28 * v ** 3 : 0))
              const edge = up * v * (1 - 0.22 * (2 * u - 1) ** 2) - size * 0.35
              return [flare * Math.sin(c), edge, flare * Math.cos(c)]
            },
            (x, py, z) =>
              shade(
                tone,
                clamp(
                  0.62 + 0.42 * ease(-size * 0.4, size * 0.7, py) + 1.4 * (Math.hypot(x, z) - q * 0.8),
                ),
              ),
          ),
        )
      }
    // Petals show from both sides.
    const g = fuse(...flower)
    const other = g.clone()
    const index = other.index!
    for (let k = 0; k < index.count; k += 3) {
      const p = index.getX(k)
      index.setX(k, index.getX(k + 1))
      index.setX(k + 1, p)
    }
    const m = new T.Matrix4()
      .makeRotationY(a)
      .multiply(new T.Matrix4().makeRotationX(lean))
      .setPosition(r * Math.sin(a), y, r * Math.cos(a))
    parts.push(g.applyMatrix4(m), other.applyMatrix4(m))
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996 + 0.6,
      r = 0.08 + 0.06 * roll(),
      y = 0.05 + 0.05 * roll()
    const long = 0.028 + 0.014 * roll()
    const g = sheet(
      4,
      5,
      (u, v) => [
        (u - 0.5) * 2 * long * 0.5 * Math.sin(Math.PI * clamp(v * 0.94 + 0.05)),
        0.008 * Math.sin(v * 3) + 0.01 * Math.abs(u - 0.5),
        v * long * 1.8,
      ],
      mix(0x3e4f26, 0x6d7a3b, roll()),
    )
    parts.push(
      g
        .rotateX(0.5 - roll())
        .rotateY(a)
        .translate(r * Math.sin(a), y, r * Math.cos(a)),
    )
  }
  return fuse(...parts)
}

export function laliqueDining() {
  finish('coat', () => {
    put('dining-floor', floor)
    for (const s of both) put('dining-tiles', tiles, s * 0.98, 0, middle)
    put('dining-ceiling', ceiling)
    put('dining-back', backWall)
    put('dining-front', frontWall)
    for (const s of both) {
      put('dining-side', sideWall, s * half, 0, middle, s * 90)
      put('dining-marble', console_, s * (half - 0.27), 0, middle, s * 90)
    }
    for (const k of [-1, 0, 1]) put('dining-window', windowPane, k * light.pitch, 0, -depth - 0.06)
    for (const x of [-3.62, -1.21, 1.21, 3.62]) put('dining-lamp', wallLamp, x, 1.95, -depth + 0.13)
    put('chandelier', () => chandelier(false), 0, 0, middle)
    put('chandelier-glass', () => chandelier(true), 0, 0, middle)
    put('dining-table', table, 0, 0, middle)
    // Chairs as in EAL 22, which leaves the near side open so the foot of the
    // table shows. A46187 has ten, three on each long side and two at each end.
    for (const x of [-0.7, 0, 0.7]) put('dining-chair', chair, x, 0, middle - 0.86, 0)
    put('dining-chair', chair, -half + 0.62, 0, -depth + 0.5, 20)
    for (const s of both) {
      put('dining-chair', chair, s * 1.34, 0, middle, s > 0 ? -90 : 90)
      put('candlestick', candlestick, s * 0.38, height, middle + s * 0.1, 8)
      for (const x of [-0.36, 0.38]) put('decanter', decanter, x + s * 0.12, height, middle + s * 0.17)
      for (const [key, make] of [
        ['dining-mat', mat],
        ['dining-place', place],
      ] as const) {
        for (const x of [-0.7, 0, 0.7]) put(key, make, x, height, middle + s * 0.46, s > 0 ? 0 : 180)
        put(key, make, s * 0.93, height, middle, s > 0 ? -90 : 90)
      }
    }
    put('roses', roses, 0, height, middle)
  })
}

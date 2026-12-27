// Les Sources de France, sixteen tiers of glass under a lantern. A45486 gives the
// heights and widths. The postcard pc-fountain-avenue shows the order of each
// tier: a pressed-glass figure on every corner, a dark pane between two rods in
// the middle of every face, and a beaded rail with a scroll at the corners. The
// Musée Lalique counts 128 figures of 47 to 70 cm in sixteen models, with fish,
// shells, water lilies and reeds in their hands. Four models are drawn here, and
// what they look like up close is inferred.
import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { grassGround, turfed } from '../../plants/gardens.ts'
import { box, group, placement, relief, sized } from '../../kit/kit.ts'
import { addJet } from '../../renderer/jets.ts'
import {
  ball,
  blend,
  dice,
  ease,
  fuse,
  limb,
  model,
  painted,
  sheet,
  type Field,
  type V3,
} from '../../kit/southKit.ts'
import { prism } from './courtArt.ts'
import { fountain } from './courtSites.ts'
import { stirBasins } from './fountainWater.ts'
import { mix } from './plumet.ts'

const rings = [
  1.43, 2.38, 3.33, 4.25, 5.14, 6.01, 6.86, 7.66, 8.44, 9.23, 9.97, 10.68, 11.37, 12.06, 12.73, 13.37,
  13.99,
]
const tiers = rings.length - 1
// Out to the corners. The shaft hollows a little on its way up.
const radius = (y: number) => 0.485 + 0.63 * Math.max(0, (rings[tiers] - y) / 12.56) ** 1.12

// The outer skin of a field that stands round the y axis, seen from the front
// and both sides; its back leans on the shaft. Normals come from the field, so
// pleats finer than the mesh still catch the light, and hollows are darker.
function turned(f: Field, low: number, high: number) {
  const across = 44,
    up = 88,
    sweep = 1.42 * Math.PI
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = []
  const tone = new Color()
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      const y = low + ((high - low) * j) / up,
        a = (i / across - 0.5) * sweep,
        s = Math.sin(a),
        k = Math.cos(a)
      let outside = 0.17,
        gap = f(outside * s, y, outside * k)
      while (gap > 0.0004 && outside > 0.006) {
        outside -= Math.max(0.0008, 0.6 * gap)
        gap = f(outside * s, y, outside * k)
      }
      const r = Math.max(0.006, outside),
        [x, z, e] = [r * s, r * k, 0.0025]
      const u = f(x + e, y, z) - f(x - e, y, z),
        v = f(x, y + e, z) - f(x, y - e, z),
        w = f(x, y, z + e) - f(x, y, z - e),
        l = Math.hypot(u, v, w) || 1,
        o = 0.028 / l
      p.push(x, y, z)
      n.push(u / l, v / l, w / l)
      const open = Math.max(0, Math.min(1, f(x + u * o, y + v * o, z + w * o) / 0.028))
      // Frosted glass is brightest where it is thin.
      tone.setHex(mix(0xa0a299, 0xc9cabf, open * Math.min(1, 0.6 + 3 * Math.abs(x) + 0.12 * y)))
      c.push(255 * tone.r, 255 * tone.g, 255 * tone.b, 255)
      if (!i || !j) continue
      const q = p.length / 3 - 1,
        d = q - across - 1
      index.push(d - 1, d, q, d - 1, q, q - 1)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new Float32BufferAttribute(n, 3))
  // The copies drawn from afar read four bytes a vertex, as painted() packs them.
  g.setAttribute('color', new BufferAttribute(new Uint8Array(c), 4, true))
  g.setIndex(index)
  return painted(g)
}
// A water nymph one unit tall, facing +z: hair bound with flowers, both hands
// before the breast, and a robe whose pleats run together at the feet.
type Gift = 'fish' | 'shell' | 'lily' | 'reeds'
// Height, half width, half depth, how deep the pleats are.
const robe: [number, number, number, number][] = [
  [0.05, 0.088, 0.075, 0.007],
  [0.1, 0.074, 0.062, 0.007],
  [0.28, 0.076, 0.062, 0.006],
  [0.44, 0.09, 0.068, 0.0045],
  [0.52, 0.092, 0.07, 0.003],
  [0.62, 0.07, 0.056, 0.0025],
  [0.72, 0.082, 0.066, 0.002],
  [0.79, 0.096, 0.054, 0],
  [0.825, 0.07, 0.044, 0],
  [0.85, 0.03, 0.03, 0],
  [0.9, 0.028, 0.03, 0],
]
function caryatid(gift: Gift) {
  const column: Field = (x, y, z) => {
    const v = Math.max(robe[0][0], Math.min(robe[robe.length - 1][0], y))
    let i = 1
    while (robe[i][0] < v) i++
    const [y0, a0, b0, c0] = robe[i - 1],
      [y1, a1, b1, c1] = robe[i],
      s = ease(0, 1, (v - y0) / (y1 - y0))
    const a = a0 + (a1 - a0) * s,
      b = b0 + (b1 - b0) * s,
      pleat = (c0 + (c1 - c0) * s) * Math.cos(17 * Math.atan2(x, z))
    const side = (Math.hypot(x / a, z / b) - 1) * b * 0.9 - pleat
    return Math.max(side, robe[0][0] - 0.02 - y, y - 0.9)
  }
  const arms = [-1, 1].flatMap((s) => [
    limb([s * 0.088, 0.79, 0], [s * 0.112, 0.655, 0.028], 0.024, 0.019),
    limb([s * 0.112, 0.655, 0.028], [s * 0.022, 0.7, 0.085], 0.019, 0.013),
    ball([s * 0.017, 0.708, 0.088], 0.017, [0.8, 1.25, 0.8]),
  ])
  const bust = [-1, 1].map((s) => ball([s * 0.034, 0.752, 0.046], 0.026, [1, 1.1, 0.8]))
  const head = [
    ball([0, 0.925, 0.006], 0.042, [0.86, 1.18, 1]),
    ball([0, 0.918, 0.046], 0.007, [0.7, 1.7, 1]),
    // Brow, lips and chin.
    limb([-0.022, 0.936, 0.036], [0.022, 0.936, 0.036], 0.0075),
    ball([0, 0.899, 0.043], 0.006, [1.6, 0.7, 1]),
    ball([0, 0.886, 0.037], 0.009),
    // Hair rolled over both ears and bound above.
    ball([-0.036, 0.918, -0.006], 0.02, [0.8, 1.5, 1.2]),
    ball([0.036, 0.918, -0.006], 0.02, [0.8, 1.5, 1.2]),
    ball([0, 0.962, -0.004], 0.04, [1.1, 0.5, 1.05]),
  ]
  const held: Field[] =
    gift === 'fish'
      ? [-1, 1].flatMap((s) => [
          limb([s * 0.012, 0.745, 0.098], [s * 0.05, 0.665, 0.1], 0.012, 0.017),
          limb([s * 0.05, 0.665, 0.1], [s * 0.066, 0.63, 0.1], 0.012, 0.004),
          ball([s * 0.074, 0.615, 0.1], 0.016, [1.2, 0.7, 0.4]),
        ])
      : gift === 'shell'
        ? [
            (x, y, z) => {
              const u = x,
                v = y - 0.66,
                r = Math.hypot(u, v),
                rib = 0.004 * Math.cos(13 * Math.atan2(u, v))
              return Math.max(r - 0.062 - rib, Math.abs(z - 0.098 - rib) - 0.014, -v - 0.006) * 0.8
            },
          ]
        : gift === 'lily'
          ? [
              ball([0, 0.735, 0.1], 0.016),
              ...Array.from({ length: 7 }, (_, i) => {
                const a = (i * 2 * Math.PI) / 7
                return limb(
                  [0.012 * Math.sin(a), 0.735 + 0.012 * Math.cos(a), 0.1],
                  [0.043 * Math.sin(a), 0.735 + 0.043 * Math.cos(a), 0.112],
                  0.012,
                  0.007,
                )
              }),
              limb([0, 0.72, 0.098], [0.012, 0.42, 0.082], 0.008, 0.006),
            ]
          : // Three bulrushes laid on the breast, their stems hanging below the hands.
            [-1, 0, 1].flatMap((s) => [
              limb([s * 0.012, 0.7, 0.096], [s * 0.034, 0.775, 0.078], 0.006),
              limb(
                [s * 0.034, 0.775, 0.078],
                [s * 0.046, 0.825 + 0.012 * (1 - s * s), 0.05],
                0.0115,
                0.009,
              ),
              limb([s * 0.01, 0.7, 0.094], [s * 0.026, 0.5, 0.074], 0.006, 0.005),
            ])
  const flowers = Array.from({ length: 7 }, (_, i): Field => {
    const a = (i / 6 - 0.5) * 2.9
    return ball([0.043 * Math.sin(a), 0.957 - 0.004 * Math.abs(i - 3), 0.043 * Math.cos(a)], 0.012)
  })
  // A bracket under her feet and a small cap that meets the rail above.
  const foot = limb([0, 0.02, 0], [0, 0.05, 0], 0.07, 0.086),
    cap = limb([0, 0.985, 0], [0, 1.0, 0], 0.034, 0.05)
  const g = turned(
    blend(
      0.009,
      blend(0.022, column, ...bust, ...arms, ...head.slice(0, 2)),
      ...head.slice(2),
      ...held,
      ...flowers,
      foot,
      cap,
    ),
    0.004,
    1.02,
  )
  g.name = 'glazed nymph with ' + gift
  return g
}
const gifts: Gift[] = ['fish', 'lily', 'shell', 'reeds']

// One face of a tier, one unit wide and high: clear panes behind the figures, a
// darker one in the middle with faint vertical reeding.
function pane() {
  const g = sheet(
    36,
    10,
    (u, v) => [u - 0.5, v, Math.abs(u - 0.5) < 0.27 ? 0.004 * Math.cos((u - 0.5) * 140) : -0.012],
    (x, y) =>
      Math.abs(x) < 0.27
        ? mix(0x7f837c, 0xa9aaa0, 0.35 + 0.3 * Math.cos(x * 9) + 0.25 * y)
        : mix(0xb0b2a9, 0xd2d3c8, Math.abs(x) * 2),
  )
  g.name = 'glazed fountain pane'
  return g
}
// Rail between two tiers, one unit long: two mouldings with a row of beads.
function rail() {
  const profile: [number, number][] = [
    [0, 0],
    [0.055, 0.012],
    [0.07, 0.03],
    [0.07, 0.05],
    [0.05, 0.058],
    [0.05, 0.09],
    [0.075, 0.1],
    [0.075, 0.118],
    [0.02, 0.135],
    [-0.05, 0.14],
  ]
  const n = profile.length - 1
  const strip = sheet(
    1,
    n,
    (u, v) => {
      const [z, y] = profile[Math.round(v * n)]
      return [u - 0.5, y, z]
    },
    0xdfe3da,
  )
  const beads = Array.from({ length: 11 }, (_, i) =>
    model(ball([0, 0, 0], 0.02), [-0.03, -0.03, -0.03], [0.03, 0.03, 0.03], 5, 0xf2f4ec).translate(
      (i - 5) / 11.5,
      0.074,
      0.055,
    ),
  )
  return fuse(strip, ...beads)
}
// The curl on each corner of a rail, rising outward like a breaking wave.
function scroll() {
  const line: V3[] = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11,
      a = -0.6 + 4.6 * t,
      r = 0.056 * (1 - 0.72 * t)
    return [0, 0.085 + r * Math.sin(a), 0.088 + r * Math.cos(a) * 0.9]
  })
  const parts = line.slice(1).map((p, i) => limb(line[i], p, 0.022 - 0.0009 * i, 0.021 - 0.0009 * i))
  return model(
    blend(0.008, limb([0, 0.05, -0.04], line[0], 0.04, 0.024), ...parts),
    [-0.07, -0.02, -0.1],
    [0.07, 0.2, 0.2],
    30,
    0xe9ece4,
  )
}
// The base is a cross with four tapering arms. Its walls rise toward the shaft.
// Each quarter runs tip, inner wall, short face between arms.
const tip = { r: 5.06, half: 0.45, y: 0.97 }
const heart = { half: 0.72, z: 1.62, y: 1.19 }
function quarter() {
  const q = Math.SQRT1_2
  const T = (k: number) => [q * tip.r + k * tip.half * q, q * tip.r - k * tip.half * q]
  const [a, b] = [T(-1), T(1)]
  // Slate mosaic under white crests that dip, run and curl over at the end, six
  // courses of them. Read from A45486 at full size.
  const wave = (l: number, y: number, h: number) => {
    if (y > h - 0.05) return 0xd8d3c4
    const g = cell(Math.floor(l * 26), Math.floor(y * 26))
    return [0x8a9294, 0x979fa2, 0x9da3a0, 0x848c91, 0xabafa8, 0x909893][Math.floor(g * 6)]
  }
  const crest: [number, number][] = [
    [0, 0.1],
    [0.06, 0.082],
    [0.14, 0.038],
    [0.23, 0.006],
    [0.32, 0],
    [0.4, 0.022],
    [0.45, 0.062],
    [0.445, 0.096],
    [0.415, 0.1],
    [0.402, 0.078],
  ]
  const crests = (x: number, z: number, y0: number, y1: number, run: number, dir: number[]) => {
    const p: number[] = [],
      index: number[] = []
    const put = (l: number, y: number) =>
      p.push(x + dir[0] * l - dir[1] * 0.004, y, z + dir[1] * l + dir[0] * 0.004) / 3 - 1
    for (let row = 0; row < 6; row++)
      for (let k = -1; k * 0.56 < run; k++) {
        const g = cell(k + 7, row * 5 + Math.round(x * 9)),
          from = k * 0.56 + (row % 2) * 0.27 + 0.07 * g + 0.04,
          foot = 0.05 + row * 0.175 + 0.03 * cell(row, k + 3),
          size = 0.88 + 0.22 * g
        const line = crest.map(([a, b]): [number, number] => [from + a * size, foot + b * size])
        const fits = ([l, y]: [number, number]) =>
          l > 0.03 && l < run - 0.03 && y < y0 + ((y1 - y0) * l) / run - 0.08
        line.forEach((point, i) => {
          if (!i || !fits(point) || !fits(line[i - 1])) return
          const [[a, b], [c, d]] = [line[i - 1], point],
            long = Math.hypot(c - a, d - b)
          // Broad where the wave runs, thin at both ends.
          const half = (q: number) => 0.005 + 0.011 * Math.sin((q / (line.length - 1)) * Math.PI)
          const nx = -(d - b) / long,
            ny = (c - a) / long
          const v = [
            put(a - nx * half(i - 1), b - ny * half(i - 1)),
            put(c - nx * half(i), d - ny * half(i)),
            put(c + nx * half(i), d + ny * half(i)),
            put(a + nx * half(i - 1), b + ny * half(i - 1)),
          ]
          index.push(v[0], v[1], v[2], v[0], v[2], v[3])
        })
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(p, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return painted(g, 0xe2e1d6)
  }
  const wall = (
    x0: number,
    z0: number,
    y0: number,
    x1: number,
    z1: number,
    y1: number,
    plain = false,
  ) => {
    const run = Math.hypot(x1 - x0, z1 - z0),
      nu = Math.max(2, Math.round(run * 26)),
      dir = [(x1 - x0) / run, (z1 - z0) / run]
    const face = sheet(
      nu,
      28,
      (u, v) => [x0 + (x1 - x0) * u, (y0 + (y1 - y0) * u) * v, z0 + (z1 - z0) * u],
      (x, y, z) => {
        const l = (x - x0) * dir[0] + (z - z0) * dir[1]
        // Splashes keep the foot of the walls dark and wet.
        const wet = 0.05 + 0.12 * cell(Math.floor(l * 9), 5) * (plain ? 0.4 : 1)
        const tone = plain
          ? cell(Math.floor(l * 18), Math.floor(y * 18)) < 0.3
            ? 0xcfcabb
            : 0xe2ddcf
          : wave(l + x0 * 3, y, y0 + ((y1 - y0) * l) / run)
        // Beside the places where the jets land they throw it higher, in runs and drops.
        const off = ((x + z) * Math.SQRT1_2 - 3.4) / 0.75,
          reach = plain ? 0.2 : 0.62 * Math.exp(-off * off),
          drips =
            0.55 + 0.6 * cell(Math.floor(l * 14), 9) + 0.3 * cell(Math.floor(l * 26), Math.floor(y * 26))
        const dark = y < wet ? 0.4 : y < reach * drips ? 0.55 : 1
        return dark < 1 ? new Color(tone).multiplyScalar(dark).getHex() : tone
      },
    )
    return plain ? face : fuse(face, crests(x0, z0, y0, y1, run, dir))
  }
  const h = heart
  const top = (p: [number, number, number][]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(p.flat(), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    return painted(g, 0xcfcabc)
  }
  return fuse(
    wall(-h.half, h.z, h.y, h.half, h.z, h.y),
    wall(h.half, h.z, h.y, a[0], a[1], tip.y),
    wall(a[0], a[1], tip.y, b[0], b[1], tip.y, true),
    wall(b[0], b[1], tip.y, h.z, h.half, h.y),
    top([
      [h.half, h.y, h.z],
      [a[0], tip.y, a[1]],
      [b[0], tip.y, b[1]],
      [h.z, h.y, h.half],
    ]),
    top([
      [0, h.y, 0],
      [-h.half, h.y, h.z],
      [h.half, h.y, h.z],
      [h.z, h.y, h.half],
    ]),
  )
}
const speck = Array.from({ length: 1021 }, dice(44))
const cell = (i: number, j: number) => speck[(((i * 73 + j * 179) % 1021) + 1021) % 1021]
const eight = (
  key: string,
  profile: [number, number][],
  y: number,
  r: number,
  h: number,
  tone: number,
) => relief('lalique-' + key, () => prism(profile, 8, 0xffffff, Math.PI / 8), 0, y, 0, r, h, r, tone)

export function lalique() {
  // The faces look along the avenue within a degree. A45486 gives the shape, and
  // its size lies between what A45486 and the postcard want, 13.7 m to the tip.
  group(0, 0, 0, 1, () => sized(fountain.k, standing))
  basin()
}
// The pool, 15 m across, behind a low pale rim. Round it lies a band of grass with
// a thin iron edging, where the chairs stand (A45486 and the vertical air
// photograph of May 1925).
function basin() {
  const eighth = Math.PI / 8,
    arris = 1 / Math.cos(eighth),
    { rim } = fountain
  const ring = (points: [number, number][], tone: number) =>
    prism(
      points.map(([r, y]) => [r * arris, y]),
      8,
      tone,
      eighth,
    )
  relief(
    'lalique-rim',
    () =>
      fuse(
        ring(
          [
            [rim, 0],
            [rim, 0.18],
            [rim - 0.03, 0.21],
            [rim - 0.31, 0.21],
            [rim - 0.34, 0.18],
          ],
          0xd9d3c5,
        ),
        // The postcard shows its inner face lined with the dark mosaic.
        ring(
          [
            [rim - 0.34, 0.18],
            [rim - 0.34, 0.02],
          ],
          0x55626a,
        ),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  relief(
    'lalique-pool',
    () => {
      const g = ring(
        [
          [1, 0],
          [0, 0.001],
        ],
        0xffffff,
      )
      g.name = 'glazed-water fountain'
      return g
    },
    0,
    0.07,
    0,
    rim - 0.33,
    1,
    rim - 0.33,
    0x2c3a38,
  )
  const level = () => 0.05
  grassGround('fountain-ring', band(0), level)
  turfed(band(0.03), level, { trim: true })
  const line = band(-0.05).slice(0, 8)
  line.forEach(([x0, z0], i) => {
    const [x1, z1] = line[(i + 1) % 8],
      run = Math.hypot(x1 - x0, z1 - z0),
      posts = Math.round(run / 0.75)
    group((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z1 - z0, x1 - x0) / (Math.PI / 180), () => {
      for (const y of [0.1, 0.2]) box(0, y, 0, run, 0.014, 0.014, 0x3d4a39)
      for (let k = 0; k < posts; k++) box((k / posts - 0.5) * run, 0, 0, 0.018, 0.24, 0.018, 0x3d4a39)
    })
  })
}
// Outline of the grass, `inset` metres within its true edge, and back along the
// rim of the pool. The side of the avenue is cut a little shorter.
function band(inset: number): [number, number][] {
  const { rim, edge, north } = fountain,
    t = Math.tan(Math.PI / 8)
  const R = edge - inset,
    N = north - inset,
    // Where the shortened side meets the two slanting ones.
    n = R * Math.SQRT2 - N,
    r = rim + inset - 0.02
  const outer: [number, number][] = [
    [-n, -N],
    [n, -N],
    [R, -R * t],
    [R, R * t],
    [R * t, R],
    [-R * t, R],
    [-R, R * t],
    [-R, -R * t],
  ]
  const inner = [
    [-r * t, -r],
    [-r, -r * t],
    [-r, r * t],
    [-r * t, r],
    [r * t, r],
    [r, r * t],
    [r, -r * t],
    [r * t, -r],
  ] as [number, number][]
  return [...outer, outer[0], ...[...inner.slice(0), inner[0]]]
}
// A thin jet leaves every scroll, one for each of the figures. A photograph taken at night
// (Roger-Viollet 261022) shows them: they slope down at once and more gently on the lower
// tiers, stay fine threads for two metres and then loosen. About 2 metres a second at the top
// and 3.4 at the foot give its arcs. They all land in the pool. A45486 and the postcards were
// taken by day with the water shut off.
// `y` is the height of the rail, and `up` and `r` place the mouth of the pipe on it.
let springs = 0
function spring(y: number, up: number, r: number) {
  const frame = placement(),
    k = frame.getMaxScaleOnAxis(),
    // No two pipes are alike.
    uneven = cell(springs, 3) - 0.5,
    aside = 0.07 * (cell(springs++, 11) - 0.5),
    speed = (3.4 - 1.45 * ((y - rings[0]) / (rings[tiers] - rings[0])) ** 0.6) * (1 + 0.16 * uneven)
  const from = new Vector3(0, up, r).applyMatrix4(frame)
  const out = new Vector3(aside, 0, 1).transformDirection(frame).multiplyScalar(speed)
  out.y = -0.22 * speed
  addJet({ from, push: out, floor: from.y - (y + up) * k + 0.07, bore: 0.005, basin: stirBasins })
}
function standing() {
  for (let i = 0; i < 4; i++) relief('lalique-base', quarter, 0, 0.1, 0, 1, 1, 1, 0xffffff, i * 90 - 2)
  // The plinth: dark panes in pale frames, three to a side, under a flat step.
  const block: [number, number][] = [
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  eight('block', block, 1.17, 1.36, 0.22, 0xd9d8cc)
  eight('block', block, 1.39, 1.4, 0.05, 0xe4e3d8)
  const inner = Math.cos(Math.PI / 8),
    side = 2 * Math.sin(Math.PI / 8)
  for (let k = 0; k < 8; k++)
    group(0, 0, 0, k * 45, () => {
      for (const i of [-1, 0, 1])
        box((i * side * 1.36) / 3, 1.2, 1.36 * inner, (side * 1.36) / 3 - 0.05, 0.15, 0.02, 0x4c5754)
    })
  for (const [i, y] of rings.entries()) {
    const r = radius(y)
    for (let k = 0; k < 8; k++)
      group(0, y, 0, k * 45, () => {
        if (i === tiers) return
        relief('lalique-rail', rail, 0, -0.07, r * inner - 0.01, r * side + 0.05, 1, 1, 0xffffff)
        group(0, 0, 0, 22.5, () => {
          const s = 0.75 + 0.35 * r
          relief('lalique-scroll', scroll, 0, -0.07, r - 0.02, s, s, s, 0xffffff)
          spring(y, -0.07 + 0.1 * s, r + 0.11 * s)
        })
        if (i === tiers - 1) return
        // Each tier stands straight and steps in at the rail above.
        const high = rings[i + 1] - y,
          R = radius(rings[i + 1]) * 0.35 + r * 0.65,
          wide = R * side,
          deep = R * inner - 0.045
        relief('lalique-pane', pane, 0, 0.05, deep, wide, high - 0.1, 1, 0xffffff)
        for (const s of [-1, 1])
          box(s * 0.27 * wide, 0.05, deep + 0.012, 0.022, high - 0.1, 0.03, 0xd9ddd4)
        const gift = gifts[(i * 3) % 4],
          size = high - 0.14
        group(0, 0, 0, 22.5, () =>
          relief(
            'lalique-' + gift,
            () => caryatid(gift),
            0,
            0.06,
            R - 0.1 * size,
            size,
            size,
            size,
            0xffffff,
          ),
        )
      })
  }
  // Above the last rail the shaft closes in a ribbed ogive, with one seam a little
  // below its middle. A45486 and the postcard both show it.
  const cap: [number, number][] = [
    [1, 0],
    [0.99, 0.1],
    [0.95, 0.28],
    [0.88, 0.44],
    [0.91, 0.45],
    [0.91, 0.485],
    [0.86, 0.495],
    [0.77, 0.65],
    [0.63, 0.79],
    [0.45, 0.9],
    [0.24, 0.975],
    [0, 1],
  ]
  const base = rings[tiers - 1] + 0.06,
    tall = fountain.height - base,
    r = radius(rings[tiers - 1]) * 0.95
  relief(
    'lalique-cap',
    () => {
      const g = prism(cap, 8, 0xa6a89f, Math.PI / 8)
      g.name = 'glazed cap'
      return g
    },
    0,
    base,
    0,
    r,
    tall,
    r,
    0xffffff,
  )
  for (let k = 0; k < 24; k++)
    group(0, base, 0, k * 15, () => {
      const at = Math.cos(Math.PI / 8) / Math.cos((((k * 15 + 22.5) % 45) - 22.5) * (Math.PI / 180))
      relief(
        'lalique-rib',
        () =>
          fuse(
            ...cap.slice(0, 11).map(([q, v], i, all) => {
              const [Q, V] = all[Math.min(i + 1, all.length - 1)]
              return sheet(
                1,
                1,
                (u, w) => [(u - 0.5) * 0.02, v + (V - v) * w, q + (Q - q) * w + 0.012],
                0xf0f3ec,
              )
            }),
          ),
        0,
        0,
        0,
        1,
        tall,
        r * at,
        0xffffff,
      )
    })
}

import * as T from 'three'
import type { Planting } from './foliage.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { crownBlock, crownSun, crownSunGLSL, whenCrowns } from './renderer/crownSun.ts'
import { fineName, fineUniforms } from './renderer/fine.ts'
import { onlyOnCard } from './renderer/pictures.ts'
import { staysIn } from './renderer/joined.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import { dapple, roundWood, treeHabit } from './treeMaterial.ts'
import { limbs as limbsFrom } from './limbs.ts'
import type { Limb } from './limbs.worker.ts'
import type { Tree } from './treeMesh.ts'

// Crowns with every leaf modelled, grown by tools/plants/grow.mjs. Leaves are
// opaque, so the front of a crown hides the rest at no cost, and no cutout or
// coverage mask is involved. Distance is stochastic simplification (Cook et
// al. 2007): leaves come in an order whose every prefix covers the crown. A
// tree draws the first share and enlarges it to keep the area of the whole.
// Leaves hidden inside the crown come last, so the rest grow a little less.
// `rib` runs from the midrib to the edge and `along` from the root to the tip.
type Shape = { position: number[]; normal: number[]; rib: number[]; along: number[]; index: number[] }
type Blade = 'fine' | 'star' | 'fan' | 'hand' | 'chip' | 'pair' | 'plate'
// Leaflets of one leaf in its own plane: y leaves the stalk, z faces the sky.
// Root, direction, length and half width as a share of length. A horse
// chestnut spreads seven from one point, widest beyond the middle. An elm
// carries small leaves in two ranks along a twig.
type Leaflet = [number, number, number, number, number]
const chestnut: Leaflet[] = [
  [0, 0.64],
  [0.56, 0.58],
  [-0.56, 0.58],
  [1.16, 0.46],
  [-1.16, 0.46],
  [1.95, 0.3],
  [-1.95, 0.3],
].map(([a, l]) => [0, 0, a, l, 0.165])
const elm: Leaflet[] = [0.1, 1, -1, 0.95, -0.95, 0.9, -0.9].map((a, i) => [
  0,
  0.62 - 0.21 * Math.ceil(i / 2),
  a,
  0.4,
  0.3,
])
// A locust carries narrow leaflets in pairs along a stalk.
const locust: Leaflet[] = Array.from({ length: 15 }, (_, i) => {
  const pair = Math.ceil(i / 2)
  return [0, i ? 0.82 - 0.115 * pair : 0.8, i ? (i % 2 ? 1.12 : -1.12) : 0, 0.21 + 0.012 * pair, 0.21]
})
// A sprig of yew or cedar, needles in flat ranks that shorten to the tip.
const needles: Leaflet[] = Array.from({ length: 15 }, (_, i) => {
  const pair = Math.ceil(i / 2)
  return [0, i ? 0.78 - 0.1 * pair : 0.72, i ? (i % 2 ? 0.85 : -0.85) : 0, 0.24 + 0.016 * pair, 0.13]
})
const leaflets = [chestnut, elm, locust, needles]
// Up close the same sprig is a flat spray of twigs, each set with tufts of short
// stiff needles: foot, direction and length of each twig.
const spray: [number, number, number][] = [
  [0, 0, 0.98],
  [0.12, 0.92, 0.36],
  [0.2, -0.88, 0.35],
  [0.36, 0.84, 0.32],
  [0.45, -0.8, 0.3],
  [0.6, 0.76, 0.24],
  [0.68, -0.72, 0.21],
]
// Up close: half width along the leaflet, steps along each edge, pitch at the
// root, how far it bends down and how sharply it folds.
type Outline = [number, number][]
const finery: [Outline, number, number, number, number][] = [
  [
    [
      [0, 0.02],
      [0.15, 0.17],
      [0.3, 0.38],
      [0.45, 0.64],
      [0.58, 0.86],
      [0.7, 1],
      [0.8, 0.98],
      [0.87, 0.82],
      [0.93, 0.48],
      [1, 0],
    ],
    13,
    0.13,
    1.05,
    0.34,
  ],
  [
    [
      [0, 0.1],
      [0.12, 0.62],
      [0.28, 0.95],
      [0.42, 1],
      [0.6, 0.86],
      [0.78, 0.55],
      [0.9, 0.24],
      [1, 0],
    ],
    10,
    0.1,
    0.5,
    0.3,
  ],
  [
    [
      [0, 0.1],
      [0.15, 0.7],
      [0.4, 1],
      [0.7, 0.88],
      [0.9, 0.5],
      [1, 0],
    ],
    5,
    0.08,
    0.35,
    0.25,
  ],
  [
    [
      [0, 0.7],
      [0.6, 1],
      [1, 0],
    ],
    2,
    0.05,
    0.4,
    0.2,
  ],
]
const widthAt = (outline: Outline, t: number) => {
  const i = Math.max(
    1,
    outline.findIndex(([at]) => at >= t),
  )
  const [[a, p], [b, q]] = [outline[i - 1], outline[i]]
  return p + ((q - p) * (t - a)) / (b - a)
}
// Leaf area as a share of the square of its length.
const leafArea = [0.44, 0.33, 0.16, 0.16]
// Centre of that area and its spread, across the stalk and along it.
const leafReach = [
  [0, 0.19, 0.17, 0.14],
  [0, 0.35, 0.15, 0.22],
  [0, 0.32, 0.1, 0.2],
  [0.01, 0.55, 0.16, 0.25],
]
// `whole` gives a leaflet across the street both its halves. The shadows and the
// far trees make do with one.
export function leafShape(kind: Blade, species: number, whole = false): Shape {
  const s: Shape = { position: [], normal: [], rib: [], along: [], index: [] }
  const put = (x: number, y: number, z: number, nx: number, ny: number, rib: number, along = 0.5) => {
    s.position.push(x, y, z)
    const l = Math.hypot(nx, ny, 1)
    s.normal.push(nx / l, ny / l, 1 / l)
    s.rib.push(rib)
    s.along.push(along)
    return s.rib.length - 1
  }
  if (species === 3 && (kind === 'fine' || kind === 'star')) {
    const near = kind === 'fine'
    const [pitch, each, long, wide] = near ? [0.052, 7, 0.085, 0.0125] : [0.125, 1, 0.19, 0.075]
    let n = 0
    for (const [foot, a, length] of spray) {
      const [x, y] = [Math.sin(a), Math.cos(a)]
      // Twigs hang a little at their ends.
      const at = (t: number) => [x * length * t, foot + y * length * t, -0.16 * (foot + length * t) ** 2]
      const tufts = Math.round(length / pitch)
      for (let i = 0; i <= tufts; i++) {
        const [px, py, pz] = at((i + 0.3) / (tufts + 0.6))
        for (let k = 0; k < each; k++, n++) {
          const roll = Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1
          // Needles stand round the twig, all leaning forward, the last ones most.
          const hand = near ? Math.sin(2.4 * k + 1.9 * i) : i === tufts ? 0 : i % 2 ? 1 : -1
          const turn = a + hand * (1.25 - 0.6 * (i / tufts)) + 0.3 * (roll - 0.5)
          const lift = near ? 0.75 * Math.cos(2.4 * k + 1.9 * i) + 0.25 : 0.1 * (roll - 0.5)
          const l = long * (0.8 + 0.4 * roll),
            flat = Math.cos(lift)
          const [dx, dy, dz] = [Math.sin(turn) * flat, Math.cos(turn) * flat, Math.sin(lift)]
          const [sx, sy] = [(wide / 2) * Math.cos(turn), (-wide / 2) * Math.sin(turn)]
          // Lit as part of the plate, and a little by its own side of the twig.
          const [nx, ny] = [
            -1.1 * dz * Math.sin(turn) + 0.35 * dx,
            -1.1 * dz * Math.cos(turn) + 0.35 * dy,
          ]
          s.index.push(
            put(px + sx, py + sy, pz, nx, ny, 0.5, 0.2),
            put(px + l * dx, py + l * dy, pz + l * dz, nx, ny, 0.8, 1),
            put(px - sx, py - sy, pz, nx, ny, 0.5, 0.2),
          )
        }
      }
      if (!near) continue
      const w = 0.007
      const [q, e] = [at(0), at(1)]
      s.index.push(
        put(q[0] + w * y, q[1] - w * x, q[2], 0, 0, 2),
        put(e[0], e[1], e[2], 0, 0, 2),
        put(q[0] - w * y, q[1] + w * x, q[2], 0, 0, 2),
      )
    }
  } else if (kind === 'fine') {
    // A leaf at arm's length: every leaflet curves down from its root, folds up
    // from its midrib and has the outline and teeth of its kind.
    const [outline, teeth, from, turned, fold] = finery[species]
    for (const [px, py, a, length, slim] of leaflets[species]) {
      const x = Math.sin(a),
        y = Math.cos(a)
      const own = 0.5 + 0.5 * Math.sin(5.1 * a + 3 * py + 1)
      const start = from * (0.6 + 1.6 * own),
        bow = turned * (0.86 + 0.28 * own)
      const at = (t: number, w: number, side: number) => {
        const pitch = start + bow * t
        const out = length * ((Math.sin(pitch) - Math.sin(start)) / bow),
          down = length * ((Math.cos(start) - Math.cos(pitch)) / bow)
        const half = length * slim * w * side,
          wide = Math.min(1, w / 0.4)
        // The halves rise from the midrib, then level out, and the rim waves.
        const rise =
          fold * length * slim * (w - 0.35 * w * w) +
          0.012 * length * wide * Math.sin(17 * t + 2.3 * side + 9 * own)
        const tilt = fold * (1 - 0.7 * w) * side
        const [nx, ny, nz] = [
          Math.sin(pitch) * x - tilt * y,
          Math.sin(pitch) * y + tilt * x,
          Math.max(0.2, Math.cos(pitch)),
        ]
        return put(
          px + x * (out + rise * Math.sin(pitch)) + y * half,
          py + y * (out + rise * Math.sin(pitch)) - x * half,
          rise * Math.cos(pitch) - down,
          nx / nz,
          ny / nz,
          side * Math.min(1, w / Math.max(0.05, widthAt(outline, t))),
          t,
        )
      }
      const joints = outline.length > 3 ? [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1] : [0, 0.5, 1]
      const rib = joints.map((t) => at(t, 0, 1))
      for (const side of [1, -1]) {
        const face = (i: number, j: number, k: number) =>
          side > 0 ? s.index.push(i, j, k) : s.index.push(i, k, j)
        const edge: [number, number][] = []
        for (let i = 0; i <= teeth; i++) {
          const t = 0.06 + (0.9 * i) / teeth
          const w = widthAt(outline, t)
          // Each tooth points to the tip.
          if (teeth > 6 && i && w > 0.3) edge.push([t - 0.012, at(t - 0.012, w * 0.95, side)])
          edge.push([t, at(t, w * (teeth > 6 ? 1.035 : 1), side)])
        }
        let k = 0
        let before = rib[0]
        for (const [t, e] of [...edge, [1, rib.at(-1)!] as [number, number]]) {
          while (k + 2 < rib.length && joints[k + 1] < t + 0.02) (face(rib[k], before, rib[k + 1]), k++)
          if (before !== rib[k] && e !== rib.at(-1)) face(rib[k], before, e)
          before = e
        }
        // Close the tip.
        const last = edge.at(-1)![1]
        for (; k + 1 < rib.length; k++) face(rib[k], last, rib[k + 1])
      }
    }
  } else if (!species && kind !== 'plate' && kind !== 'pair') {
    // Leaflets of a horse chestnut hang from the end of the stalk like the ribs
    // of a half-closed umbrella. Each is narrow at its root, broad past the
    // middle and blunt, with a short point, and is folded up from its midrib.
    // Daylight shows between them: joined, they would make a maple leaf (A48013).
    // No two hang alike, and none is quite as long as the next.
    const [many, wide, open] = {
      star: [7, 1, 1.14],
      fan: [7, 1.1, 1.14],
      hand: [5, 1.35, 1.2],
      chip: [3, 1.6, 1.3],
    }[kind]
    // From across a street a leaflet is one triangle, narrow at the stalk and
    // broad at its end, so the gaps between leaflets still show.
    const plain = kind === 'fan' || kind === 'hand' || kind === 'chip',
      hub = plain ? put(0, 0, 0, 0, 0.3, 0, 0.3) : 0
    for (const [, , a, full, slim] of chestnut.slice(0, many)) {
      const uneven = Math.sin(9.7 * a + 2)
      const length = full * (1 + 0.09 * uneven)
      const x = Math.sin(a * open + 0.07 * uneven),
        y = Math.cos(a * open + 0.07 * uneven)
      const half = length * slim * wide
      const own = 0.5 + 0.5 * Math.sin(5.1 * a + 1)
      const at = (t: number, w: number) => {
        // The rib leaves the stalk almost level and bends down to its tip.
        const from = 0.15 + 0.4 * own,
          turned = 0.7 + 0.35 * own
        const pitch = from + turned * t
        const out = length * ((Math.sin(pitch) - Math.sin(from)) / turned),
          down = length * ((Math.cos(from) - Math.cos(pitch)) / turned)
        const side = Math.sign(w),
          fold = 0.24 * half * Math.abs(w)
        const [nx, ny, nz] = [
          Math.sin(pitch) * x - 0.42 * side * y,
          Math.sin(pitch) * y + 0.42 * side * x,
          Math.max(0.2, Math.cos(pitch)),
        ]
        return put(
          x * (out + fold * Math.sin(pitch)) + y * half * w,
          y * (out + fold * Math.sin(pitch)) - x * half * w,
          fold * Math.cos(pitch) - down,
          nx / nz,
          ny / nz,
          w,
          t,
        )
      }
      if (plain) {
        const tip = at(1, whole ? 0 : -0.45)
        s.index.push(hub, at(whole ? 0.68 : 0.76, whole ? 0.82 : 1), tip)
        if (whole) s.index.push(hub, tip, at(0.68, -0.82))
        continue
      }
      // Rounded off at its end. With a point there, which bends down out of
      // sight, the leaflet looks cut off square and the leaf a paper fan.
      const root = at(0, 0),
        [a0, a1, b1, b0] = [at(0.7, 1), at(0.95, 0.5), at(0.95, -0.5), at(0.7, -1)]
      s.index.push(root, a0, a1, root, a1, b1, root, b1, b0)
    }
  } else if (
    species > 1 &&
    (kind === 'hand' || kind === 'chip' || kind === 'pair' || kind === 'plate')
  ) {
    // One sliver along the sprig and one across it, for its reach both ways.
    s.index.push(
      put(-0.08, 0.02, 0, -0.4, 0, 0.5),
      put(0.09, 0.06, -0.02, 0.4, 0, 0.5),
      put(0.02, 1.08, -0.16, 0, 0.5, 0.5),
    )
    s.index.push(
      put(-0.4, 0.72, -0.1, -0.5, 0.2, 0.5),
      put(0.02, 0.4, -0.02, 0, 0, 0.5),
      put(0.43, 0.66, -0.1, 0.5, 0.2, 0.5),
    )
  } else if (kind === 'pair') {
    // Two slivers with a gap between them, where a leaf is a few pixels.
    const [hang, lean] = species ? [0.3, 0.55] : [0.75, 0.9]
    const root = put(0, -0.1, 0, 0, 0, 0.5)
    for (const [a, l] of [
      [0.62, 1],
      [-0.7, 0.92],
    ]) {
      const x = Math.sin(a),
        y = Math.cos(a),
        w = 0.24
      s.index.push(
        root,
        put(0.8 * l * x + w * y, 0.8 * l * y - w * x, -0.7 * hang, lean * x, lean * y, 0.5),
        put(l * x - w * y, l * y + w * x, -hang, lean * x, lean * y, 0.5),
      )
    }
  } else if (kind === 'hand' || kind === 'chip') {
    // Three slim leaflets, so that a crown at some distance is as ragged
    // against the sky as one close by.
    for (const [a, l] of [
      [0.08, 1],
      [1.12, 0.86],
      [-1.02, 0.9],
    ]) {
      const x = Math.sin(a),
        y = Math.cos(a),
        w = 0.27
      const root = put(-0.04 * x, -0.04 * y, 0, 0, 0, 0.5)
      s.index.push(
        root,
        put(0.62 * l * x + w * y, 0.62 * l * y - w * x, -0.1, 0.5 * x, 0.5 * y, 0.5),
        put(l * x - 0.5 * w * y, l * y + 0.5 * w * x, -0.3, 0.6 * x, 0.6 * y, 0.5),
      )
    }
  } else if (kind === 'plate') {
    // Two triangles bent over a crease, where a leaf is a few pixels.
    const a = put(0, -0.34, 0, 0, -0.2, 0.5),
      b = put(0.42, 0.2, -0.12, 0.5, 0, 0.5),
      c = put(0.14, 0.56, -0.2, 0.1, 0.55, 0.5),
      d = put(-0.36, 0.34, -0.12, -0.45, 0.1, 0.5)
    s.index.push(a, b, c, a, c, d)
  } else {
    // Fewer leaflets spread wider to fill the same outline.
    const [many, wide, open] = {
      star: species > 1 ? [9, 1.5, 1] : [7, 1.2, 1],
      fan: [[5, 1.5, 1.25], whole ? [5, 1.45, 1] : [3, 1.64, 1], [7, 1.9, 0.9], [7, 2.2, 0.8]][species],
    }[kind]
    // The end leaflet and pairs spaced evenly down the stalk.
    const pairs = (leaflets[species].length - 1) / 2,
      some = Math.min(pairs, (many - 1) / 2)
    const chosen = [
      0,
      ...Array.from(
        { length: some },
        (_, i) =>
          1 +
          2 * Math.round((i * (pairs - 1)) / Math.max(1, some - 1) || (some > 1 ? 0 : (pairs - 1) / 2)),
      ).flatMap((i) => [i, i + 1]),
    ]
    for (const [px, py, a, length, slim] of chosen.map((i) => leaflets[species][i])) {
      const flip = s.rib.length % 2 ? 1 : -1
      const x = Math.sin(a * open),
        y = Math.cos(a * open)
      const half = length * slim * wide
      const drop = 0.24 * length
      const hang = 0.42
      if (species === 1 && kind === 'star') {
        // An elm leaf is oval with a point, folded along its midrib. Leaves
        // within 5 m have a finer mesh of their own, so four corners will do.
        const at = (t: number, w: number) => {
          const side = Math.sign(w),
            fold = 0.3 * half * Math.abs(w)
          return put(
            px + x * length * t + y * half * w,
            py + y * length * t - x * half * w,
            fold - drop * t * t,
            x * hang * t - 0.4 * side * y,
            y * hang * t + 0.4 * side * x,
            side,
            t,
          )
        }
        const root = at(0, 0),
          tip = at(1, 0)
        for (const side of [1, -1]) {
          const rim = [root, at(0.45, side), tip]
          for (let i = 1; i + 1 < rim.length; i++)
            side > 0 ? s.index.push(root, rim[i], rim[i + 1]) : s.index.push(root, rim[i + 1], rim[i])
        }
        continue
      }
      const root = put(px, py, 0, 0, 0, 0.3)
      const right = put(
        px + x * length * 0.6 + y * half,
        py + y * length * 0.6 - x * half,
        -0.4 * drop,
        y * 0.35 + x * hang,
        -x * 0.35 + y * hang,
        0.7,
      )
      const left = put(
        px + x * length - y * half * 0.35,
        py + y * length + x * half * 0.35,
        -drop,
        -y * 0.3 + x * hang,
        x * 0.3 + y * hang,
        0.7,
      )
      s.index.push(root, right, left)
    }
  }
  const blades = s.index.length
  if (kind === 'fine' || (!species && kind === 'star')) {
    // The stalk, back towards the twig and nearly level while the leaf hangs
    // from its end, round and swollen at its foot up close.
    if (kind === 'fine') {
      const ring = (y: number, z: number, r: number, x = 0) =>
        [0, 1, 2].map((k) =>
          put(
            x + r * Math.cos(2.094 * k + 0.5),
            y,
            z + r * Math.sin(2.094 * k + 0.5),
            1.5 * Math.cos(2.094 * k + 0.5),
            0,
            2,
          ),
        )
      const rings = [
        ring(0.01, 0, 0.011),
        ...(species
          ? [ring(-0.25, 0.035, 0.009), ring(-0.5, 0.11, 0.011), ring(-0.58, 0.14, 0.02)]
          : [
              ring(-0.12, -0.02, 0.0085, 0.012),
              ring(-0.3, -0.075, 0.008, 0.03),
              ring(-0.52, -0.165, 0.0085, 0.036),
              ring(-0.7, -0.265, 0.01, 0.022),
              ring(-0.8, -0.325, 0.013, 0.006),
              ring(-0.83, -0.345, 0.02),
            ]),
      ]
      for (let j = 1; j < rings.length; j++)
        for (let k = 0; k < 3; k++) {
          const [a, b, c, d] = [
            rings[j - 1][k],
            rings[j - 1][(k + 1) % 3],
            rings[j][k],
            rings[j][(k + 1) % 3],
          ]
          s.index.push(a, b, c, b, d, c)
        }
      return fitted()
    }
    const a = put(0.014, 0, 0, 0, 0, 2),
      b = put(-0.014, 0, 0, 0, 0, 2),
      c = put(0, -0.81, -0.335, 0, 0, 2)
    s.index.push(a, b, c)
  }
  return fitted()

  // Every shape covers the same area as the full leaf, about the same centre
  // and as far to each side, so a crown does not shift as you walk up to it.
  function fitted() {
    const p = s.position
    const measure = () => {
      let area = 0
      const centre = [0, 0],
        square = [0, 0]
      for (let i = 0; i < blades; i += 3) {
        const [a, b, c] = [3 * s.index[i], 3 * s.index[i + 1], 3 * s.index[i + 2]]
        const [d, e] = [b, c].map((k) => [0, 1, 2].map((i) => p[k + i] - p[a + i]))
        const share =
          0.5 *
          Math.hypot(d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0])
        area += share
        for (const k of [0, 1]) {
          const [u, v, w] = [p[a + k], p[b + k], p[c + k]]
          centre[k] += (share * (u + v + w)) / 3
          square[k] += (share * (u * u + v * v + w * w + u * v + v * w + w * u)) / 6
        }
      }
      return {
        area,
        centre: centre.map((v) => v / area),
        spread: square.map((v, k) => Math.sqrt(v / area - (centre[k] / area) ** 2)),
      }
    }
    const fit = Math.sqrt(leafArea[species] / measure().area)
    for (let i = 0; i < p.length; i++) p[i] *= fit
    const { centre, spread } = measure()
    const [x, y, wide, long] = leafReach[species]
    const slant = kind === 'fine' ? 1 : Math.sqrt((wide / spread[0]) * (spread[1] / long))
    for (let i = 0; i < p.length; i += 3) {
      p[i] = x + (p[i] - centre[0]) * slant
      p[i + 1] = y + (p[i + 1] - centre[1]) / slant
    }
    return s
  }
}

// One instance draws this many leaves. A handful of vertices per instance
// would leave the vertex stage half empty.
const bunch = 16
function bunchGeometry(shape: Shape, bunch: number) {
  const g = new T.BufferGeometry()
  const n = shape.rib.length
  const position = new Float32Array(3 * n * bunch),
    data = new Int8Array(4 * n * bunch),
    seat = new Uint8Array(4 * n * bunch)
  const index = new Uint16Array(shape.index.length * bunch)
  for (let k = 0; k < bunch; k++) {
    position.set(shape.position, 3 * n * k)
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) data[4 * (n * k + i) + c] = Math.round(127 * shape.normal[3 * i + c])
      seat[4 * (n * k + i)] = k
      seat[4 * (n * k + i) + 1] = 64 + 60 * shape.rib[i]
      seat[4 * (n * k + i) + 2] = 255 * shape.along[i]
    }
    shape.index.forEach((v, i) => (index[shape.index.length * k + i] = v + n * k))
  }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(data, 4, true))
  g.setAttribute('seat', new T.BufferAttribute(seat, 4))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

// Leaves are stored at random, so that the first of them stand for all. Close by,
// neighbours are drawn together instead, in clusters of one bunch. The crown is cut in two
// halves with as many leaves each, across the way it is longest, and so is each part, until a
// part is one bunch. So clusters stay round, and little shows of one that is mostly hidden.
export function clusters({ leaves, count }: Tree) {
  const p = (i: number, c: number) => leaves.getInt16(20 * i + 2 * c, true) / 2000
  const many = Math.ceil(count / bunch)
  const order = new Uint16Array(many * bunch),
    balls = new Float32Array(4 * many)
  const at = Float32Array.from({ length: 3 * count }, (_, k) => p(Math.floor(k / 3), k % 3))
  const keys = Uint16Array.from({ length: count }, (_, i) => i)
  // Swaps leaves until the first `n` from `a` on lie before all others up to `z`.
  function part(a: number, z: number, n: number, c: number) {
    let [low, high] = [a, z - 1]
    while (low < high) {
      const middle = at[3 * keys[(low + high) >> 1] + c]
      let [i, k] = [low, high]
      while (i <= k) {
        while (at[3 * keys[i] + c] < middle) i++
        while (at[3 * keys[k] + c] > middle) k--
        if (i > k) break
        const key = keys[i]
        keys[i++] = keys[k]
        keys[k--] = key
      }
      if (a + n <= k) high = k
      else if (a + n >= i) low = i
      else return
    }
  }
  function halve(a: number, z: number) {
    if (z - a <= bunch) return
    const wide = [0, 1, 2].map((c) => {
      let [least, most] = [Infinity, -Infinity]
      for (let i = a; i < z; i++) {
        const v = at[3 * keys[i] + c]
        if (v < least) least = v
        if (v > most) most = v
      }
      return most - least
    })
    const n = bunch * Math.ceil((z - a) / bunch / 2)
    part(a, z, n, wide.indexOf(Math.max(...wide)))
    halve(a, a + n)
    halve(a + n, z)
  }
  halve(0, count)
  for (let b = 0; b < many; b++) {
    // A last cluster that is not full repeats one of its leaves.
    for (let k = 0; k < bunch; k++) order[b * bunch + k] = keys[Math.min(count - 1, b * bunch + k)]
    const own = order.subarray(b * bunch, (b + 1) * bunch)
    const [x, y, z] = [0, 1, 2].map((c) => own.reduce((n, i) => n + at[3 * i + c], 0) / bunch)
    let reach = 0
    for (const i of own) {
      const [dx, dy, dz] = [at[3 * i] - x, at[3 * i + 1] - y, at[3 * i + 2] - z]
      const far = Math.sqrt(dx * dx + dy * dy + dz * dz) + leaves.getUint16(20 * i + 6, true) / 7000
      if (far > reach) reach = far
    }
    balls.set([x, y, z, reach], 4 * b)
  }
  return { order, balls, many }
}

const signed = (v: number) => Math.max(-1, v / 127)
// Two texels to a leaf in full precision and one in bytes would need two
// samplers. Three float texels keep it to one.
function leafTexture({ leaves, count }: Tree, order: Uint16Array) {
  const wide = 256 * 3
  const rows = Math.ceil(count / 256)
  const data = new Float32Array(4 * wide * (rows + Math.ceil(order.length / (4 * wide))))
  data.set(order, 4 * wide * rows)
  for (let i = 0; i < count; i++) {
    const o = 20 * i,
      t = 12 * i
    for (let c = 0; c < 3; c++) {
      data[t + c] = leaves.getInt16(o + 2 * c, true) / 2000
      data[t + 4 + c] = signed(leaves.getInt8(o + 8 + c))
      data[t + 8 + c] = signed(leaves.getInt8(o + 12 + c))
    }
    data[t + 3] = leaves.getUint16(o + 6, true) / 10000
    // Sky access and tone share a word, as do the four sun depths in pairs.
    data[t + 7] =
      leaves.getUint8(o + 11) + leaves.getUint8(o + 15) * 256 + (leaves.getUint8(o + 16) >> 2) * 65536
    data[t + 11] =
      (leaves.getUint8(o + 17) >> 2) +
      (leaves.getUint8(o + 18) >> 2) * 64 +
      (leaves.getUint8(o + 19) >> 2) * 4096
  }
  const map = new T.DataTexture(data, wide, data.length / (4 * wide), T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return onlyOnCard(map)
}

// Windows large enough to show single leaves of the trees that stand opposite, and how far
// from them that matters.
const greatWindows = [
  { x: -162.3, z: -199.7, reach: 40 },
  // The great window of the Maison d'Alsace, with a chestnut 4 m before it.
  { x: -298.1, z: -53.2, reach: 14 },
]
const beforeGlass = ({ x, z }: T.Vector3) =>
  greatWindows.some((w) => Math.hypot(x - w.x, z - w.z) < w.reach)

// The first leaves of a crown as one plain mesh, for mirrors and the sun.
export function crownGeometry({ leaves, count }: Tree, some: number, shape: Shape, swell = 1) {
  const n = shape.rib.length
  const position = new Float32Array(3 * n * some),
    normal = new Int8Array(4 * n * some),
    leaf = new Uint8Array(4 * n * some),
    beam = new Uint8Array(4 * n * some)
  const index = new Uint16Array(some * shape.index.length)
  const y = new T.Vector3(),
    z = new T.Vector3(),
    x = new T.Vector3(),
    at = new T.Vector3(),
    v = new T.Vector3()
  for (let i = 0; i < some; i++) {
    const o = 20 * i
    at.set(
      leaves.getInt16(o, true),
      leaves.getInt16(o + 2, true),
      leaves.getInt16(o + 4, true),
    ).divideScalar(2000)
    y.set(leaves.getInt8(o + 8), leaves.getInt8(o + 9), leaves.getInt8(o + 10)).normalize()
    z.set(leaves.getInt8(o + 12), leaves.getInt8(o + 13), leaves.getInt8(o + 14)).normalize()
    x.crossVectors(y, z)
    const size = (swell * leaves.getUint16(o + 6, true) * (count / some) ** 0.46) / 10000
    for (let k = 0; k < n; k++) {
      const q = n * i + k
      const [a, b, c] = shape.position.slice(3 * k, 3 * k + 3)
      v.copy(at)
        .addScaledVector(x, a * size)
        .addScaledVector(y, b * size)
        .addScaledVector(z, c * size)
      position.set([v.x, v.y, v.z], 3 * q)
      const [d, e, f] = shape.normal.slice(3 * k, 3 * k + 3)
      v.set(0, 0, 0).addScaledVector(x, d).addScaledVector(y, e).addScaledVector(z, f)
      normal.set([127 * v.x, 127 * v.y, 127 * v.z], 4 * q)
      leaf.set([leaves.getUint8(o + 11), 255 * shape.rib[k], 0, leaves.getUint8(o + 15)], 4 * q)
      for (let c = 0; c < 4; c++) beam[4 * q + c] = leaves.getUint8(o + 16 + c)
    }
    shape.index.forEach((w, k) => (index[shape.index.length * i + k] = w + n * i))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('leaf', new T.BufferAttribute(leaf, 4, true))
  g.setAttribute('beam', new T.BufferAttribute(beam, 4, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

const head = `
uniform float summerTime;
uniform vec3 solarDirection;
uniform vec4 crown;
varying vec4 vLeaf;
varying vec3 vCrown;
varying float vBeam;
varying vec2 vFar;
varying float vExit;
#ifdef CROWN_SUN
// The sun that gets past everything but this crown, known beforehand, or -1.
varying float vOuter;
${crownSunGLSL}
#endif
#ifdef PULL
  uniform highp sampler2D blades;
  uniform highp sampler2D trees;
  uniform int orderFrom, picked;
  uniform float leafCount;
  uniform vec3 stalkFoot;
  attribute vec4 seat;
  // Tree, bunch, and whether the bunch is a cluster or simply the next leaves.
  attribute float bunchAt;
#else
  attribute vec4 leaf;
  attribute vec4 beam;
#endif
`
// Bunches of one tree share its matrix, share of leaves and habit, one row of a
// texture for each tree of a form. An instance only says which bunch it is.
const treeAt = `
mat4 treeMatrix;
float share,block;
int blade;
#define instanceMatrix treeMatrix
`
const treeStart = `
  int tree;
  if(picked>0){
    // A list of single leaves, each with its tree.
    int at=int(texelFetch(trees,ivec2((gl_InstanceID>>2)%6,picked+gl_InstanceID/24),0)[gl_InstanceID&3]);
    tree=at>>15;blade=at&32767;
  } else {
    // A whole number already. From tree 2048 on a half more no longer fits a float, and
    // rounds up to the next bunch: past the last leaf, that is one as large as a street.
    int at=int(bunchAt);
    tree=at>>12;
    blade=((at>>1)&2047)*16+int(seat.x+.5);
    if((at&1)==1) blade=int(texelFetch(blades,ivec2((blade>>2)%768,orderFrom+(blade>>2)/768),0)[blade&3]);
  }
  treeMatrix=mat4(texelFetch(trees,ivec2(0,tree),0),texelFetch(trees,ivec2(1,tree),0),texelFetch(trees,ivec2(2,tree),0),texelFetch(trees,ivec2(3,tree),0));
  vec4 traits=texelFetch(trees,ivec2(4,tree),0);
  share=traits.x;habit=traits.y;block=traits.z;
`
const startNormal = `
  #ifdef PULL
    ivec2 cellAt=ivec2((blade&255)*3,blade>>8);
    vec4 b0=texelFetch(blades,cellAt,0), b1=texelFetch(blades,cellAt+ivec2(1,0),0), b2=texelFetch(blades,cellAt+ivec2(2,0),0);
    vec3 along=normalize(b1.xyz), sky=normalize(b2.xyz);
    float rank=(float(blade)+.5)/leafCount;
    int w1=int(b1.w), w2=int(b2.w);
    vec4 beam=vec4(w1>>16,w2&63,(w2>>6)&63,w2>>12)/63.;
    vec4 leaf=vec4(float(w1&255)/255.,(seat.y-64.)/60.,rank,float((w1>>8)&255)/255.);
    mat3 frame=mat3(cross(along,sky),along,sky);
    // A slender tree has the same leaves as a broad one. Undo its proportions for
    // each blade, or the leaves of a narrow crown hang like those of a willow.
    vec3 girths=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 even=pow(girths.x*girths.y*girths.z,1./3.)/girths;
    vec3 objectNormal=frame*normal/even;
  #else
    vec3 objectNormal=normal;
  #endif
`
const begin = `
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  vLeaf=leaf;
  #ifdef PULL
    // The last leaves of the share close one by one while the rest swell.
    float present=1.-smoothstep(share*.88,share,rank);
    if(share>=1.) present=1.;
    float size=b0.w*present*pow(min(1.,share*.95+.05*step(1.,share)),-.46);
    vec3 bud=b0.xyz;
    // Leaves within reach of the eye have a mesh of their own.
    vec4 arm=texelFetch(trees,ivec2(5,tree),0);
    if(arm.w>0. && (distance((instanceMatrix*vec4(bent(bud),1.)).xyz,arm.xyz)<arm.w)!=(picked>0)) size=0.;
    vec3 blade3=position*size;
    // Some leaves are spread almost flat, others hang half closed, and each is
    // turned a little on its stalk.
    float poise=fract(rank*631.7), turn3=.9*(fract(rank*379.3)-.5);
    if(leaf.y<1.5) {
      blade3.z*=mix(.3,1.2,poise);
      blade3.xz=mat2(cos(turn3),sin(turn3),-sin(turn3),cos(turn3))*blade3.xz;
    }
    if(summerTime>0.){
      // Each blade nods on its own stalk, barely: it is a still summer day.
      float own=rank*811.;
      float quick=smoothstep(0.,.7,summerTime);
      vec3 where=(instanceMatrix*vec4(bud,1.)).xyz;
      float gust=.25+.75*smoothstep(-.2,1.2,sin(dot(where.xz,vec2(-.16,.07))+.74*summerTime));
      float nod=quick*gust*.08*sin(2.6*summerTime+own), roll=quick*gust*.075*sin(3.3*summerTime+own*1.7);
      blade3+=vec3(0.,-blade3.z*nod,blade3.y*nod+blade3.x*roll);
    }
    // A leaf that swells for its neighbours grows from the foot of its stalk,
    // which stays on the twig.
    blade3+=stalkFoot*clamp(b0.w-size,-b0.w,b0.w);
    vec3 transformed=bent(bud)+even*(frame*blade3);
    vLeaf.z=seat.z/255.;
  #else
    vec3 transformed=bent(position);
  #endif
  // Trees differ in vigour.
  vLeaf.w+=.5*fract(habit*17.3)-.25*step(.0001,habit);
  vec3 fromCentre=transformed-vec3(0.,crown.x-.35*crown.y,0.);
  vCrown=normalize(normalMatrix*(place*(fromCentre/stretch)));
  // The crown was lit from four sides when it was baked. Blend the two
  // that enclose the sun in the frame of this tree.
  vec3 ray=solarDirection*place;
  vec2 side=normalize(ray.xz);
  vec4 near4=max(vec4(0.),vec4(side.x,side.y,-side.x,-side.y));
  near4*=near4;
  vBeam=dot(beam,near4);
  // The way out of the crown towards the sun.
  vec3 girth3=vec3(1.2*crown.y,1.1*crown.z,1.2*crown.y);
  vec3 inside=(transformed-vec3(0.,crown.x,0.))/girth3, onward=ray/stretch/girth3;
  float a3=dot(onward,onward), b3=dot(inside,onward);
  vExit=max(0.,(sqrt(max(0.,b3*b3-a3*(dot(inside,inside)-1.)))-b3)/a3)+1.5;
  #ifdef CROWN_SUN
    vOuter=sunOutside(transformed,block);
  #endif
  // How far the tree is, for a finish that changes without steps. The lens
  // counts as it does when a level is chosen.
  vFar.y=habit>0.?fract(habit*41.7):.5;
  vFar.x=distance(cameraPosition,(instanceMatrix*vec4(0.,crown.x,0.,1.)).xyz)*clamp(1.921/projectionMatrix[1][1],.12,1.4)-crown.y*length(place[0]);
  // Farther off that is less than half a dot.
  float still=smoothstep(50.,80.,distance(cameraPosition,instanceMatrix[3].xyz)*1.921/projectionMatrix[1][1]);
  if(summerTime>0. && still<1.){
    // Boughs swing slowly, further towards their ends.
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(-.16,.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float limb=.2+.8*smoothstep(1.,4.5,length(transformed.xz));
    vec3 drift=(1.-still)*smoothstep(0.,.7,summerTime)*limb*gust*vec3(.93,.2*sin(phase*2.1),-.36)*(.018+.008*sin(phase*2.7+world.y*.6));
    transformed+=(drift*place)/stretch;
  }
`
const paint = `
  // Veins are never evenly spaced, and the two sides of a midrib do not meet.
  float order=17.*(vLeaf.z-.12*abs(vLeaf.y)-.05*vLeaf.y*vLeaf.y);
  order+=.42*step(0.,vLeaf.y)+.4*sin(8.7*vLeaf.z+41.*vLeaf.w+1.3*sign(vLeaf.y))+.16*sin(29.*vLeaf.z+97.*vLeaf.w);
  // Leaves too small to see blend into the round of the crown.
  roundness=fixedRoundness>0.?fixedRoundness:clamp(.04+.13*log2(max(1.,vFar.x/12.)),.04,.6);
  near=fixedRoundness>0.?0.:1.-smoothstep(12.,30.,vFar.x);
  // A dusty, slightly olive upper face. Young leaves at the tips are lighter and
  // the rib is pale. Leaves of chestnut, lime and plane in August send back 1.1
  // to 1.5 times as much green as red, 1.0 to 1.3 under city dust (PROSPECT-D).
  // Against white stone ten plates give 0.8 to 1.1, but they mute green.
  float age=vLeaf.w-.5;
  float outer=smoothstep(.3,.95,vLeaf.x);
  vec3 old=vec3(.078,.088,.034), young=vec3(.131,.149,.054);
  diffuseColor.rgb=mix(old,young,clamp(.14+.75*age+.17*outer,0.,1.));
  // Evergreens are nearly black inside and grey-green outside, never turquoise:
  // in A45522S green is no stronger than red, measured against white stone.
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.34,.35,.35),vec3(.86,.91,.73),smoothstep(.35,1.,vLeaf.w)),evergreen);
  // Some trees are bluer and darker, others already yellowing.
  diffuseColor.rgb*=mix(vec3(.84,.88,.92),vec3(1.08,1.04,.94),vFar.y);
  // Each half of a leaflet slopes away from the midrib and takes the light
  // its own way.
  float half1=clamp(vLeaf.y/max(.12,fwidth(vLeaf.y)),-1.,1.);
  diffuseColor.rgb*=1.+(.2*half1+.35*smoothstep(.16,0.,abs(vLeaf.y)))*near;
  if(veins>0.){
    // Side veins leave the midrib in pairs, bend towards the tip and lie
    // sunken, so the lamina swells a little between them.
    if(vLeaf.y<1.5){
      float rib=abs(vLeaf.y);
      float vein=order;
      float sharp=1.-smoothstep(.2,.6,fwidth(vein));
      float f=fract(vein), line=max(.8*smoothstep(.035,.0,abs(f-.5)),1.5*smoothstep(.034,.016,rib));
      diffuseColor.rgb*=1.+sharp*(.42*line+.1*(f-.5)*sign(f-.5)-.03);
      // No two leaves are of one green, and some are blotched with brown.
      float self=fract(sin(vLeaf.w*911.7)*437.5);
      diffuseColor.rgb*=1.+near*(self-.5)*vec3(.34,.16,.3);
      float blot=sin(5.1*vLeaf.z+3.*vLeaf.y+60.*self)+sin(9.7*vLeaf.z-7.*vLeaf.y+90.*self)+.5*sin(23.*vLeaf.z+17.*vLeaf.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.075,.03),.75*sharp*step(.8,self)*smoothstep(1.55,1.8,blot));
      // The rim is a little worn and dry by June.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.095,.035),.3*sharp*smoothstep(.93,1.,rib));
    } else diffuseColor.rgb=vec3(.103,.118,.042);
  }
  if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.094,.112,.066),.55);
`
const bend = `
  // A mass of leaves too small to see reflects like the crown they form.
  if(veins>0. && vLeaf.y<1.5){
    // Between side veins the lamina swells like a pleat.
    float pleat=order;
    float height=.0007*sin(6.283*pleat)*smoothstep(.02,.3,abs(vLeaf.y))*(1.-smoothstep(.15,.5,fwidth(pleat)));
    vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
    vec3 r1=cross(py,normal), r2=cross(normal,px);
    float det=dot(px,r1);
    if(abs(det)>1e-12) normal=normalize(abs(det)*normal-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
  }
  normal=normalize(mix(normal,normalize(vCrown),roundness));
`
const light = `
  #include <lights_fragment_end>
  // Deep inside, light still arrives through the leaves above, greener at
  // every pass, and from the pale ground below.
  float open=mix(mix(.32,.62,near),2.8,vLeaf.x);
  // Far off, the shade between the leaves is finer than the few that are drawn.
  float shaded=mix(1.,.5,smoothstep(20.,130.,vFar.x));
  open*=shaded;
  #if NUM_DIR_LIGHTS > 0
    // The baked depth is the chance that the sun reaches a leaf. Up close each
    // leaf is lit or not, which leaves flecks of sun beside deep shade. Far off
    // the few that are drawn stand for many.
    float chance=.04+.46*fract(sin(vLeaf.w*733.1)*917.3)+.07*sin(11.*vLeaf.z+5.*vLeaf.y+90.*vLeaf.w);
    float beamed=mix(.03,1.,mix(smoothstep(chance-.17,chance+.17,vBeam),smoothstep(0.,.42,vBeam),smoothstep(35.,110.,vFar.x)));
    float pixel=length(fwidth(vViewPosition));
    // Not worth working out in the shade or far off.
    if(near>.02 && vLeaf.y<1.5 && beamed*directLight.color.g>.02) beamed*=mix(1.,1.9*dapple(vViewPosition,directLight.direction,vBeam,pixel),near);
    vec3 sunlight=directLight.color*beamed;
    float behind=max(0.,-dot(normal,directLight.direction));
    float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
    sunlight*=mix(1.,shaded,.6);
    reflectedLight.directDiffuse*=beamed*mix(1.,shaded,.6);
    reflectedLight.directSpecular*=beamed*1.3;
    // The wax on a leaf scatters some of the sun before it meets any green, which
    // is why sunlit boughs look pale beside the shade under them.
    reflectedLight.directDiffuse+=sunlight*RECIPROCAL_PI*(gl_FrontFacing?.075:.035)*vec3(1.,1.,.88)*max(0.,dot(normal,directLight.direction));
    // Only a leaf the sun strikes directly passes light on.
    vec3 passing=diffuseColor.rgb*vec3(1.2,1.35,.42)*(.55+.6*fract(sin(vLeaf.w*577.3)*311.7));
    reflectedLight.directDiffuse+=passing*RECIPROCAL_PI*sunlight*beamed*(behind*.5+.05+.2*glow*behind);
  #endif
  vec3 green=mix(vec3(.95,1.,.78),vec3(1.),smoothstep(0.,.7,open));
  // In the shade a leaf takes its light from the gap it faces, and its foot
  // lies under the next leaf, so that no two layers are of one green.
  float upward=(vec4(normal,0.)*viewMatrix).y;
  // How much light the place itself gets, about 1.5 and more beside a street and
  // half that in the middle of a grove. There the leaves have more leaves behind
  // them and no sky, so little comes through and the shade is deep.
  float place=dot(reflectedLight.indirectDiffuse,vec3(PI))/max(.003,diffuseColor.r+diffuseColor.g+diffuseColor.b);
  float clearing=smoothstep(.2,1.5,place);
  open*=.6+.4*clearing;
  float apart=mix(.5,1.45,smoothstep(-.5,.9,upward))*(.62+.76*fract(sin(vLeaf.w*431.3)*613.1))*mix(.72,1.2,vLeaf.z);
  // A leaf lets through nearly as much of the sky behind it as it sends back.
  reflectedLight.indirectDiffuse*=1.9*open*green*mix(1.,apart,near*step(vLeaf.y,1.5));
  #ifdef USE_ENVMAP
    // The light of a photograph is filled up for its stone in the shade. Leaves need
    // no more of it: before Monaco (A45403) they are the darkest thing in the plate.
    reflectedLight.indirectDiffuse*=mix(1.,.2,smoothstep(.6,2.4,envMapIntensity));
    // From below, a leaf shows the sky it lets through.
    // Single leaves glow yellow against it, and layers of them close up dark.
    // Across a street no single leaf stands out from its cluster.
    float layer=smoothstep(.06,.75,vLeaf.x)*mix(1.,.6+.75*min(vLeaf.w,1.),.35+.65*near);
    vec3 through=mix(vec3(1.,1.19,.51),mix(vec3(2.65,3.1,1.38),vec3(4.55,5.2,2.05),near),min(1.,layer*layer))*(1.-.3*near*smoothstep(.12,.0,abs(vLeaf.y)));
    float beneath=-(vec4(normal,0.)*viewMatrix).y;
    float seen=.25+.75*clearing;
    #ifdef BOUNCE
      // Under a grove there is hardly any sky to let through.
      seen*=.12+.88*smoothstep(.05,.6,crownSky);
    #endif
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.2,.19,.115)*min(envMapIntensity,1.2)*smoothstep(.1,1.,beneath)*through*seen;
  #endif
  // Waxy upper faces mirror a pale sky, which greys the lit boughs.
  reflectedLight.indirectSpecular*=min(open*open,1.8)*(gl_FrontFacing?mix(.8,1.25,near):.4);
`
type Pull = {
  picked?: number
  veins: boolean
  map: T.DataTexture
  trees: T.DataTexture
  leaves: number
  foot: T.Vector3
}
function crownMaterial(clock: { value: number }, crown: T.Vector4, round: number, pull?: Pull) {
  const material = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide })
  material.defines = {
    ...material.defines,
    SUN_TAPS: 5,
    CROWN_LIGHT: '.38',
    SUN_CLEAR: 'vExit',
    ...(pull && { PULL: '', ...(fineName && { CROWN_SUN: 'vOuter' }) }),
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.crown = { value: crown }
    shader.uniforms.fixedRoundness = { value: round }
    shader.uniforms.evergreen = { value: crown.w }
    shader.uniforms.veins = { value: Number(pull?.veins ?? false) }
    if (pull) {
      shader.uniforms.blades = { value: pull.map }
      shader.uniforms.trees = { value: pull.trees }
      shader.uniforms.orderFrom = { value: Math.ceil(pull.leaves / 256) }
      shader.uniforms.picked = { value: pull.picked ?? 0 }
      shader.uniforms.leafCount = { value: pull.leaves }
      shader.uniforms.crownSun = crownSun
      shader.uniforms.fineOn = fineUniforms.fineOn
      shader.uniforms.stalkFoot = { value: pull.foot }
    }
    shader.vertexShader =
      head +
      (pull ? treeHabit.replace('attribute float', 'float') : treeHabit) +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', startNormal)
        .replace('#include <begin_vertex>', begin)
    if (pull)
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        treeAt + 'void main() {\n' + treeStart,
      )
    // Shadow passes have no normals to begin with.
    if (!shader.vertexShader.includes('vec3 objectNormal'))
      shader.vertexShader = shader.vertexShader.replace('mat3 place=', startNormal + 'mat3 place=')
    shader.fragmentShader =
      'uniform float fixedRoundness, veins, evergreen; float roundness, near; varying vec4 vLeaf; varying vec3 vCrown; varying float vBeam; varying vec2 vFar;\n' +
      dapple +
      shader.fragmentShader
        .replace('#include <map_fragment>', paint)
        .replace('#include <normal_fragment_maps>', bend)
        .replace('#include <lights_fragment_end>', light)
  }
  material.customProgramCacheKey = () => 'tree-leaf' + (pull ? '-pull' : '')
  return material
}

// Eye distances at the walking field of view, the shape a leaf takes and the
// finest wood drawn. Wood goes by the distance of the tree. Leaves go in clusters,
// each by its own, so the far side of a crown is not drawn as finely as the near.
export const crownLevels = [
  { to: 1.2, blade: 'star', wood: 0, coarse: false, skip: 1 },
  { to: 7, blade: 'star', wood: 0, coarse: false, skip: 1 },
  { to: 12, blade: 'star', wood: 0.0066, coarse: false, skip: 1 },
  { to: 20, blade: 'fan', whole: true, wood: 0.0085, coarse: false, skip: 2 },
  { to: 32, blade: 'fan', wood: 0.009, coarse: true, skip: 2 },
  { to: 50, blade: 'hand', wood: 0.02, coarse: true, skip: 2 },
  { to: 85, blade: 'chip', wood: 0.055, coarse: true, skip: 3 },
  { to: Infinity, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
] as const
// Share of the leaves drawn at each distance. The rest of the area goes into
// larger leaves, so this sets how large a leaf looks: about 17 thousandths of
// the distance at 30 m, 10 at 50 m, 6 at 100 m and 4.5 from 200 m on. Leaves
// any larger make a far crown look like a heap of plates.
const shares = [
  [70, 1],
  [110, 0.21],
  [150, 0.125],
  [210, 0.073],
  [300, 0.038],
  [600, 0.0095],
]
export const crownShare = (distance: number) => {
  const i = shares.findIndex(([d]) => d > distance)
  if (i < 1) return i ? 0.0095 : 1
  const [[a, p], [b, q]] = [shares[i - 1], shares[i]]
  return p * (q / p) ** (Math.log(distance / a) / Math.log(b / a))
}

// The forms in src/trees.bin: two chestnuts, an elm, a clipped chestnut, a
// locust, a cedar, a yew, a young fir, a young poplar, the club's forked chestnut, a round
// chestnut and the four that were traced from plates.
export const speciesOf = (form: number) =>
  [0, 0, 1, 0, 2, 3, 1, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0][form]
// The wood that a form shows at each level. Twigs show through a thin crown.
const limbOf = (form: number, { wood, coarse, skip }: (typeof crownLevels)[number]): Limb =>
  speciesOf(form) === 2 ? [0.25 * wood, coarse, 1] : [wood, coarse, skip]
/** Each thickness once, as the first level has it. */
export const limbsOf = (form: number) => [
  ...new Map(
    crownLevels
      .map((level) => limbOf(form, level))
      .reverse()
      .map((limb) => [limb[0], limb]),
  ).values(),
]
// Conifers are fully dark, and the locust at the gate nearly so (A46137S).
const darkness = [0, 0, 0.8, 1]
const clippedCone = 6
const crownOf = (tree: Tree, form: number) =>
  new T.Vector4(
    0.5 * (tree.top + tree.base),
    tree.radius,
    0.5 * (tree.top - tree.base),
    // The clipped cones are evergreens with broad leaves.
    form === clippedCone ? 1 : darkness[speciesOf(form)],
  )

// The same buffers with room for attributes of another set of instances.
function shell(whole: T.BufferGeometry) {
  const g = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(whole.attributes)) g.setAttribute(name, attribute)
  g.setIndex(whole.index)
  g.boundingBox = whole.boundingBox
  g.boundingSphere = whole.boundingSphere
  return g
}

// For belts of trees nobody walks up to: crown only, and no wind. Scale an
// instance by treeScale(height). Instance matrices must be in world space,
// because the sun's path reads them directly.
export function distantCrown(tree: Tree, form: number, leaves = 240) {
  return {
    geometry: crownGeometry(tree, leaves, leafShape('plate', speciesOf(form)), 0.9),
    material: crownMaterial({ value: 0 }, crownOf(tree, form), 0.55),
  }
}

// Trees whose outline was fitted to a photograph keep the form as grown.
export const habitOf = ({ x, z, exact, garden, lean, wall, clipped }: Planting) =>
  exact || garden || lean || wall || clipped
    ? 0
    : 0.05 + 0.95 * T.MathUtils.euclideanModulo(x * 0.3183 + z * 0.1171, 1)
// The sun must see the same bent tree.
const crownDepth = new T.MeshDepthMaterial({ side: T.DoubleSide })
crownDepth.onBeforeCompile = (shader) => {
  shader.vertexShader =
    treeHabit +
    shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=bent(position);')
}
crownDepth.customProgramCacheKey = () => 'tree-depth'
const woodDepth = new T.MeshDepthMaterial({ side: T.DoubleSide })
woodDepth.onBeforeCompile = (shader) => {
  shader.vertexShader =
    treeHabit +
    'attribute vec4 leaf;\n' +
    shader.vertexShader
      .replace('void main() {', roundWood + 'void main() {')
      .replace('#include <begin_vertex>', 'vec3 transformed=bent(rounded(position,leaf.y));')
}
woodDepth.customProgramCacheKey = () => 'wood-depth'

// The way treeHabit bends a tree, for a single point.
export const bentPoint = (p: T.Vector3, habit: number) => bender(habit)(p)
/**
 * The farthest that any habit bends what lies in this ball, with a little more for the wind and for
 * limbs kept round (roundWood).
 */
export function bendsAtMost(x: number, y: number, z: number, radius: number) {
  const out = Math.hypot(x, z) + radius
  const aside =
    0.4 * Math.SQRT2 * T.MathUtils.smoothstep(y + radius, 1.5, 6) +
    0.32 * out * T.MathUtils.smoothstep(out, 0.3, 2.6)
  return Math.hypot(aside, T.MathUtils.smoothstep(out, 0.8, 4.5)) + 0.1
}
function bender(habit: number) {
  if (habit <= 0) return (p: T.Vector3) => p
  const [a, b, c, d] = [7.13, 13.71, 29.3, 53.9].map((k) => 6.283 * ((habit * k) % 1))
  const [cosC, sinC, cosD, sinD] = [Math.cos(c), Math.sin(c), Math.cos(d), Math.sin(d)]
  return (p: T.Vector3) => {
    const { x, y, z } = p
    const up = T.MathUtils.smoothstep(y, 1.5, 6),
      r = Math.sqrt(x * x + z * z),
      q = Math.max(r, 0.001)
    const [ox, oz] = [x / q, z / q],
      [tx, tz] = [ox * ox - oz * oz, 2 * ox * oz],
      [hx, hz] = [tx * ox - tz * oz, tx * oz + tz * ox]
    const lobe =
      (-0.06 +
        0.15 * (tx * Math.cos(a + 0.35 * y) + tz * Math.sin(a + 0.35 * y)) +
        0.11 * (hx * Math.cos(b - 0.5 * y) + hz * Math.sin(b - 0.5 * y))) *
      T.MathUtils.smoothstep(r, 0.3, 2.6)
    p.x += x * lobe + up * 0.4 * Math.sin(0.5 * y + c)
    p.z += z * lobe + up * 0.4 * Math.sin(0.43 * y + d)
    p.y +=
      T.MathUtils.smoothstep(r, 0.8, 4.5) *
      (0.6 * (ox * cosC + oz * sinC) + 0.4 * (tx * cosD + tz * sinD))
    return p
  }
}

// Every leaf of a tree in full detail would be seven million triangles, but an
// eye among the boughs is close to a few hundred. Those are listed again when
// the eye has moved a hand's breadth, and the crown leaves them out.
export const armLength = 5
export const treesPerForm = 4096
const armTrees = 4,
  armLeaves = 1800
type Leaf = { leaf: number; ball: T.Sphere }
function armReach(
  tree: Tree,
  { order, balls, many }: ReturnType<typeof clusters>,
  sites: Site[],
  mesh: T.InstancedMesh,
  list: T.DataTexture,
) {
  const row = list.image.data as Float32Array
  const arm = { eye: new T.Vector3(Infinity, 0, 0), reach: new Map<Site, number>(), show }
  const p = new T.Vector3()
  // How far a leaf of unit size reaches from its bud. The finish folds it by up to 1.2.
  const { position } = mesh.geometry.attributes
  const widest =
    1.3 *
    Math.max(
      ...Array.from({ length: position.count }, (_, i) =>
        Math.hypot(position.getX(i), position.getY(i), position.getZ(i)),
      ),
    )
  // The leaves that were picked: their numbers, and the balls they stay in.
  let picked: Leaf[] = []
  // Most of them are overhead or behind the visitor. Lists those that the picture can show.
  function show(planes: T.Plane[]) {
    const seen = picked.filter(({ ball }) =>
      planes.every((plane) => plane.distanceToPoint(ball.center) > -ball.radius),
    )
    seen.forEach(({ leaf }, i) => (row[24 * armTrees + i] = leaf))
    mesh.count = seen.length
    mesh.visible = seen.length > 0
    if (seen.length) list.needsUpdate = true
  }
  return (eye: T.Vector3) => {
    if (!(eye.distanceTo(arm.eye) > 0.12)) return arm
    arm.eye.copy(eye)
    arm.reach.clear()
    const close = sites
      .map((site) => ({ site, far: site.box.distanceToPoint(eye) / (armLength * site.size) }))
      .filter(({ far }) => far < 1)
      .sort((a, b) => a.far - b.far)
      .slice(0, armTrees)
    const found: (Leaf & { far: number })[] = []
    close.forEach(({ site }, k) => {
      const scale = site.matrix.elements[5],
        long = armLength * site.size
      const local = eye.clone().applyMatrix4(site.matrix.clone().invert())
      // A slender tree is a broad one made narrow, so a step across it is a long way in its own
      // measure. A leaf missed here is gone, as the crown leaves out all within reach.
      const m = site.matrix.elements
      const slimmest = Math.min(...[0, 4, 8].map((c) => Math.hypot(m[c], m[c + 1], m[c + 2])))
      const loose = (long + 1.8 * scale) / slimmest
      const bend = bender(site.habit)
      for (let c = 0; c < many; c++) {
        // Most leaves lie in clusters that are out of reach as a whole.
        const [x, y, z, r] = [balls[4 * c], balls[4 * c + 1], balls[4 * c + 2], balls[4 * c + 3]]
        const most = loose + r
        if (Math.abs(x - local.x) > most || Math.abs(y - local.y) > most || Math.abs(z - local.z) > most)
          continue
        // The last cluster repeats a leaf to be full.
        for (let n = c * bunch; n < Math.min(tree.count, (c + 1) * bunch); n++) {
          const i = order[n]
          p.set(
            tree.leaves.getInt16(20 * i, true),
            tree.leaves.getInt16(20 * i + 2, true),
            tree.leaves.getInt16(20 * i + 4, true),
          ).divideScalar(2000)
          if (
            Math.abs(p.x - local.x) > loose ||
            Math.abs(p.y - local.y) > loose ||
            Math.abs(p.z - local.z) > loose
          )
            continue
          const far = bend(p).applyMatrix4(site.matrix).distanceTo(eye) / long
          if (far >= 1.01) continue
          const size =
            (tree.leaves.getUint16(20 * i + 6, true) / 10000) * site.matrix.getMaxScaleOnAxis()
          found.push({ far, leaf: k * 32768 + i, ball: new T.Sphere(p.clone(), 0.05 + widest * size) })
        }
      }
    })
    found.sort((a, b) => a.far - b.far)
    const most = found.length > armLeaves ? found[armLeaves - 1].far - 0.01 : 1
    picked = found.slice(0, armLeaves)
    if (!picked.length) return arm
    close.forEach(({ site }, k) => {
      const long = Math.fround(most * armLength * site.size)
      arm.reach.set(site, long)
      site.matrix.toArray(row, 24 * k)
      row.set(
        [
          1,
          site.habit,
          crownBlock(site.matrix.elements[12], site.matrix.elements[14]),
          0,
          eye.x,
          eye.y,
          eye.z,
          long,
        ],
        24 * k + 16,
      )
    })
    return arm
  }
}

// Trees inside a grove stand behind their neighbours on every side.
type Site = {
  matrix: T.Matrix4
  box: T.Box3
  centre: T.Vector3
  reach: number
  low: number
  hidden: number
  habit: number
  size: number
  shown: number
  /** How far away it is if it stands close by, out of the picture. */
  beside: number
  /** A ball that holds all of it, however it bends. */
  ball: number[]
}
// A bend moves two leaves of a crown apart by at most this much (measured over all habits), and
// in the wind they go a little further. That holds at once. Hardly any bend is that strong, so
// the balls are then made as small as the bent leaves allow, some clusters in each picture.
const bendsBy = 1.7,
  swings = 0.1,
  measuredAtOnce = 400
// The clusters of a tree close by, for the place the eye was at.
// Its bunches lie one level after the other, ready to be copied.
type Near = {
  eye: T.Vector3
  zoom: number
  level: Uint8Array
  /** Where each cluster is once the tree is bent, and how far it reaches. */
  balls: Float32Array
  /** How many of these are as small as they can be. */
  measured: number
  bunches: Float32Array
  /** Their balls in the same order. */
  ordered: Float32Array
  from: Uint16Array
}
export function plantCrowns(
  scene: T.Scene,
  grown: Tree[],
  rows: Planting[][],
  bark: T.Material,
  clock: { value: number },
  matrixOf: (site: Planting) => T.Matrix4,
) {
  const all = rows.flat().filter((t) => !t.clipped && !t.fir)
  // Only a tree with others as tall on every side is out of sight. One that
  // stands over them shows its head above the grove (A46334S).
  const wide = 13
  const squareOf = (x: number, z: number) => [Math.floor(x / wide), Math.floor(z / wide)].join()
  const squares = new Map<string, Planting[]>()
  for (const t of all) {
    const own = squareOf(t.x, t.z)
    squares.set(own, [...(squares.get(own) ?? []), t])
  }
  // All trees that may stand so near, and some more.
  const around = ({ x, z }: Planting) =>
    [-wide, 0, wide].flatMap((i) =>
      [-wide, 0, wide].flatMap((k) => squares.get(squareOf(x + i, z + k)) ?? []),
    )
  const closed = (t: Planting, near: Planting[]) => {
    const sides = new Set<number>()
    for (const o of near) {
      if (o === t || o.height < t.height - 0.3 || Math.hypot(o.x - t.x, o.z - t.z) > wide) continue
      const a = Math.atan2(o.z - t.z, o.x - t.x)
      for (const spread of [-0.45, 0, 0.45]) sides.add(Math.floor((a + spread + 7) / (Math.PI / 3)) % 6)
    }
    return sides.size === 6
  }
  const deep = (t: Planting) => {
    const near = around(t)
    let beside = 0
    for (const o of near) {
      const x = o.x - t.x,
        z = o.z - t.z
      if (Math.abs(x) < 9 && Math.hypot(x, z) < 10 && ++beside > 7) return closed(t, near)
    }
    return false
  }
  const forms = grown.flatMap((tree, form) => {
    if (!rows[form].length) return []
    const { count } = tree
    const shape = (kind: Blade) => leafShape(kind, speciesOf(form))
    const crown = crownOf(tree, form)
    const reach = new T.Box3(
      new T.Vector3(-tree.radius - 1.6, 0, -tree.radius - 1.6),
      new T.Vector3(tree.radius + 1.6, tree.top + 0.5, tree.radius + 1.6),
    )
    const sites: Site[] = rows[form].map((t) => {
      const matrix = matrixOf(t)
      const box = reach.clone().applyMatrix4(matrix)
      const whole = box.getBoundingSphere(new T.Sphere())
      return {
        matrix,
        // Its box leaves room for most of the bend, which is at most 3.3.
        ball: [...whole.center.toArray(), whole.radius + 1.7 * matrix.getMaxScaleOnAxis() + swings],
        box,
        centre: new T.Vector3(t.x, t.height * 0.55, t.z),
        reach: tree.radius * matrix.getMaxScaleOnAxis(),
        low: tree.base * matrix.elements[5],
        hidden: deep(t) ? 5 : t.within === true ? 2.6 : t.within || 1,
        habit: habitOf(t),
        // The same leaves on a small plant are small, so judge it as if near.
        size: t.clipped || t.fir ? matrix.elements[5] : 1,
        shown: -1,
        beside: -1,
      }
    })
    // The number of a bunch is sent as a float, which is whole up to 16.7 million.
    if (sites.length > treesPerForm || tree.count > 2048 * bunch)
      throw new Error(
        `Tree form ${form}: ${sites.length} trees of ${tree.count} leaves are too many to number`,
      )
    const bunches = clusters(tree)
    const { order, balls, many } = bunches
    const map = leafTexture(tree, order)
    // For each tree its matrix in four texels, the share of leaves and the habit,
    // and the eye with the reach of the leaves that are drawn one by one.
    const trees = new T.DataTexture(
      new Float32Array(sites.length * 24),
      6,
      sites.length,
      T.RGBAFormat,
      T.FloatType,
    )
    sites.forEach(({ matrix, habit }, i) => {
      const row = trees.image.data as Float32Array
      matrix.toArray(row, 24 * i)
      row.set([1, habit], 24 * i + 16)
    })
    trees.needsUpdate = true
    whenCrowns(() => {
      const row = trees.image.data as Float32Array
      sites.forEach(({ matrix: { elements: m } }, i) => (row[24 * i + 18] = crownBlock(m[12], m[14])))
      trees.needsUpdate = true
    })
    // Where the stalk of a leaf of unit size begins.
    const foot = new T.Vector3(
      ...([
        [0, -0.8, -0.33],
        [0, -0.55, 0.13],
      ][speciesOf(form)] ?? [0, 0, 0]),
    )
    const limbs = new Map<number, T.BufferGeometry>()
    const extent = new T.Box3()
    for (const site of sites) extent.union(site.box)
    const airy = speciesOf(form) === 2
    const batches = crownLevels.map((level) => {
      const { blade } = level
      const limb = limbOf(form, level),
        [wood] = limb
      const geometry = bunchGeometry(leafShape(blade, speciesOf(form), 'whole' in level), bunch)
      const list = new T.InstancedBufferAttribute(new Float32Array(1024), 1)
      list.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('bunchAt', list)
      const leaves = new T.InstancedMesh(
        geometry,
        crownMaterial(clock, crown, 0, {
          map,
          trees,
          leaves: count,
          foot,
          veins: blade === 'star' && speciesOf(form) < 2,
        }),
        sites.length,
      )
      if (!limbs.has(wood)) limbs.set(wood, limbsFrom(tree, limb))
      const stems = new T.InstancedMesh(shell(limbs.get(wood)!), bark, sites.length)
      const habits = new T.InstancedBufferAttribute(new Float32Array(sites.length), 1)
      habits.setUsage(T.DynamicDrawUsage)
      stems.geometry.setAttribute('habit', habits)
      // Not read by the leaves, which find their tree in the texture.
      leaves.instanceMatrix.meshPerAttribute = 1 << 22
      stems.instanceMatrix.array = leaves.instanceMatrix.array
      for (const mesh of [stems, leaves]) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.layers.set(closeCity)
        mesh.userData.customFinish = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.renderOrder = 1
        mesh.count = 0
        mesh.boundingSphere = extent.getBoundingSphere(new T.Sphere())
        scene.add(mesh)
      }
      Object.assign(leaves.userData, { trees, crown })
      leaves.name = `Trees ${form} · ${blade}`
      stems.name = `Trees ${form} · wood`
      const within = { at: new Float32Array(4 * 1024), version: 0 }
      staysIn(leaves, within)
      return {
        leaves,
        stems,
        habits,
        within,
        sent: 0,
        slots: new Array<T.Matrix4 | undefined>(sites.length),
      }
    })
    // Leaves within arm's length, picked one by one, in every detail.
    const list = new T.DataTexture(
      new Float32Array(24 * (armTrees + Math.ceil(armLeaves / 24))),
      6,
      armTrees + Math.ceil(armLeaves / 24),
      T.RGBAFormat,
      T.FloatType,
    )
    const single = bunchGeometry(shape('fine'), 1)
    single.setAttribute(
      'bunchAt',
      new T.InstancedBufferAttribute(new Float32Array(1), 1, false, armLeaves),
    )
    const fine = new T.InstancedMesh(
      single,
      crownMaterial(clock, crown, 0, {
        map,
        trees: list,
        leaves: count,
        foot,
        veins: speciesOf(form) < 2,
        picked: armTrees,
      }),
      1,
    )
    fine.instanceMatrix.meshPerAttribute = armLeaves
    fine.layers.set(closeCity)
    fine.userData.customFinish = true
    fine.receiveShadow = true
    fine.frustumCulled = false
    fine.renderOrder = 1
    fine.count = 0
    fine.visible = false
    fine.boundingSphere = extent.getBoundingSphere(new T.Sphere())
    fine.name = `Trees ${form} · fine`
    scene.add(fine)
    const pick = armReach(tree, bunches, sites, fine, list)
    const blocks = new Map<string, Site[]>()
    for (const site of sites) {
      const key = Math.floor(site.centre.x / 96) + ',' + Math.floor(site.centre.z / 96)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(site)
    }
    const bounds = staticBatches()
    const plain = crownMaterial(clock, crown, 0.5)
    const mirrored = crownGeometry(tree, 360, shape('plate'))
    // Leaf shadows fall at the visitor's feet, so they need the outline of a leaf.
    const flecks = crownGeometry(tree, 3000, shape('fan'), 0.64)
    for (const group of blocks.values())
      for (const [g, m, layers] of [
        [limbs.get(airy ? 0.25 * 0.055 : 0.055)!, bark, [reflectedCity, lampShadow]],
        [mirrored, plain, [reflectedCity]],
        [flecks, plain, [lampShadow]],
        [flecks, plain, [reflectedCity]],
      ] as const) {
        // Trees that stand before a great window are mirrored leaf by leaf, all others as masses.
        const close = m === plain && layers[0] === reflectedCity
        const shown = close
          ? group.filter((site) => site.hidden < 5 && beforeGlass(site.centre) === (g === flecks))
          : group
        if (!shown.length) continue
        const mesh = new T.InstancedMesh(shell(g), m, shown.length)
        mesh.geometry.setAttribute(
          'habit',
          new T.InstancedBufferAttribute(new Float32Array(shown.map((site) => site.habit)), 1),
        )
        mesh.geometry.userData.massed = g !== limbs.get(airy ? 0.25 * 0.055 : 0.055)
        mesh.customDepthMaterial = m === bark ? woodDepth : crownDepth
        shown.forEach((site, i) => mesh.setMatrixAt(i, site.matrix))
        mesh.layers.disableAll()
        for (const layer of layers) mesh.layers.enable(layer)
        mesh.userData.customFinish = true
        mesh.castShadow = mesh.layers.isEnabled(lampShadow)
        mesh.receiveShadow = true
        mesh.renderOrder = 1
        mesh.name = 'Trees · mirror and shadow'
        bounds(mesh)
        scene.add(mesh)
      }
    // A thin crown hides little of what is behind it.
    const thick = airy ? 0.05 : 0.18
    return [
      {
        sites,
        batches,
        pick,
        trees,
        tree,
        order,
        balls,
        many,
        thick,
        near: new Map<Site, Near>(),
        /** The same for a pool that takes its picture. */
        nearPool: new Map<Site, Near>(),
        rough: false,
      },
    ]
  })

  const visitor = new T.Vector3(Infinity, 0, 0)
  const seen = { mirrored: false, eye: new T.Vector3(Infinity, 0, 0), planes: new Float64Array(24) }
  const from = new T.Vector3(),
    back = new T.Matrix4(),
    next = new Uint16Array(crownLevels.length + 1),
    bent = new Float32Array(3 * bunch),
    extent = new T.Box3()
  /** The balls that the clusters of a tree stay in. */
  function ballsOf(site: Site, { balls, many }: (typeof forms)[number]) {
    const all = new Float32Array(4 * many)
    const scale = site.matrix.getMaxScaleOnAxis()
    for (let b = 0; b < many; b++) {
      bentPoint(from.fromArray(balls, 4 * b), site.habit)
        .applyMatrix4(site.matrix)
        .toArray(all, 4 * b)
      all[4 * b + 3] = scale * bendsBy * balls[4 * b + 3] + swings
    }
    return all
  }
  /** Make the next of them as small as they can be. */
  function measure(near: Near, site: Site, { tree: { leaves }, order, many }: (typeof forms)[number]) {
    const { balls } = near
    const bend = bender(site.habit),
      scale = site.matrix.getMaxScaleOnAxis() / 7000
    const end = Math.min(many, near.measured + measuredAtOnce)
    for (let b = near.measured; b < end; b++) {
      extent.makeEmpty()
      for (let k = 0; k < bunch; k++) {
        const o = 20 * order[b * bunch + k]
        from
          .set(leaves.getInt16(o, true), leaves.getInt16(o + 2, true), leaves.getInt16(o + 4, true))
          .divideScalar(2000)
        extent.expandByPoint(bend(from).applyMatrix4(site.matrix))
        from.toArray(bent, 3 * k)
      }
      extent.getCenter(from).toArray(balls, 4 * b)
      let reach = 0
      for (let k = 0; k < bunch; k++) {
        const [dx, dy, dz] = [bent[3 * k] - from.x, bent[3 * k + 1] - from.y, bent[3 * k + 2] - from.z]
        const size = scale * leaves.getUint16(20 * order[b * bunch + k] + 6, true)
        reach = Math.max(reach, Math.sqrt(dx * dx + dy * dy + dz * dz) + size)
      }
      balls[4 * b + 3] = reach + swings
    }
    near.measured = end
  }
  function inOrder({ balls, bunches, ordered }: Near) {
    for (let k = 0; k < bunches.length; k++) {
      const b = 4 * ((bunches[k] >> 1) & 2047)
      for (let c = 0; c < 4; c++) ordered[4 * k + c] = balls[b + c]
    }
  }
  // The level of every cluster of a tree, each from its own distance. Leaves behind
  // others count as further away, by how much of the crown lies between.
  function sort(
    near: Near,
    site: Site,
    row: number,
    { tree, balls, many, thick }: (typeof forms)[number],
  ) {
    const { eye, zoom } = near,
      m = site.matrix.elements,
      scale = site.reach / tree.radius
    from.copy(eye).applyMatrix4(back.copy(site.matrix).invert())
    const starts = near.from.fill(0)
    const wide = 1.1 * tree.radius,
      tall = 0.55 * (tree.top - tree.base),
      middle = 0.5 * (tree.top + tree.base)
    for (let b = 0; b < many; b++) {
      const x = balls[4 * b],
        y = balls[4 * b + 1],
        z = balls[4 * b + 2]
      const wx = m[0] * x + m[4] * y + m[8] * z + m[12],
        wy = m[1] * x + m[5] * y + m[9] * z + m[13],
        wz = m[2] * x + m[6] * y + m[10] * z + m[14]
      const far = Math.sqrt((eye.x - wx) ** 2 + (eye.y - wy) ** 2 + (eye.z - wz) ** 2)
      // How much of the way to the eye runs inside the crown.
      const px = x / wide,
        py = (y - middle) / tall,
        pz = z / wide,
        dx = (from.x - x) / wide,
        dy = (from.y - y) / tall,
        dz = (from.z - z) / wide
      const a = dx * dx + dy * dy + dz * dz,
        h = px * dx + py * dy + pz * dz,
        c = px * px + py * py + pz * pz - 1
      const inside = c > 0 ? 0 : Math.min(1, (Math.sqrt(h * h - a * c) - h) / a)
      const behind = Math.min(1.9, 1 + thick * Math.max(0, inside * far - 1))
      // A crown bends by up to half a metre, and a cluster is as near as its edge.
      const distance = (Math.max(0, far - scale * balls[4 * b + 3] - 0.5) * zoom * behind) / site.size
      let i = 0
      while (distance > crownLevels[i].to) i++
      near.level[b] = i
      starts[i + 1]++
    }
    for (let i = 1; i < starts.length; i++) starts[i] += starts[i - 1]
    next.set(starts)
    for (let b = 0; b < many; b++) near.bunches[next[near.level[b]]++] = 4096 * row + 2 * b + 1
  }

  return (
    distanceTo: (box: T.Box3, centre: T.Vector3, reach: number, low: number) => number,
    /** The same for trees close by that are out of the picture, or less than nothing for others. */
    besideAt: (box: T.Box3, centre: T.Vector3, reach: number) => number,
    eye: T.Vector3,
    frustum: T.Frustum,
    zoom: number,
    /** Whether windows show what stands behind the visitor. */
    mirrored = false,
    /**
     * Whether this is for the picture that a pool takes from its own place. The visitor's order
     * stays as it is meanwhile, and so do the leaves picked one by one, which are right from anywhere.
     */
    forPool = false,
  ) => {
    if (!forPool) visitor.copy(eye)
    let still = seen.eye.equals(eye)
    const glazed = seen.mirrored !== mirrored
    seen.mirrored = mirrored
    seen.eye.copy(eye)
    frustum.planes.forEach(({ normal, constant }, k) => {
      const plane = [normal.x, normal.y, normal.z, constant]
      if (plane.every((v, c) => seen.planes[4 * k + c] === v)) return
      seen.planes.set(plane, 4 * k)
      still = false
    })
    // One tree at a time, so that no picture waits for a whole avenue.
    let measuring = true
    for (const form of forms) {
      const { sites, batches, pick, trees, many, tree } = form
      const near = forPool ? form.nearPool : form.near
      const row = trees.image.data as Float32Array
      const arm = pick(visitor)
      if (!still || glazed) arm.show(mirrored ? [] : frustum.planes)
      // What stands before the camera changes with the camera or the walls.
      let same = still
      for (const site of sites) {
        const actual = distanceTo(site.box, site.centre, site.reach, site.low) / site.size
        // Also skips a frame whose camera is not yet a number.
        const shown = actual >= 0 ? actual : -1
        const beside = still ? site.beside : besideAt(site.box, site.centre, site.reach) / site.size
        if (site.shown !== shown || site.beside !== beside) same = false
        site.shown = shown
        site.beside = beside
      }
      if (same && !form.rough) continue
      form.rough = false
      const counts = batches.map(() => 0),
        moved = batches.map(() => false)
      for (const batch of batches) batch.sent = 0
      const room = (batch: (typeof batches)[number], some: number) => {
        const list = batch.leaves.geometry.getAttribute('bunchAt') as T.InstancedBufferAttribute
        const need = 4 * (batch.sent + some)
        if (batch.within.at.length < need) {
          const longer = new Float32Array(2 * need)
          longer.set(batch.within.at)
          batch.within.at = longer
        }
        if (batch.sent + some <= list.count) return list.array as Float32Array
        const longer = new Float32Array(2 * (batch.sent + some))
        longer.set(list.array)
        const next = new T.InstancedBufferAttribute(longer, 1)
        next.setUsage(T.DynamicDrawUsage)
        // Frees the shorter list on the card. The leaf itself is sent again.
        batch.leaves.geometry.dispose()
        batch.leaves.geometry.setAttribute('bunchAt', next)
        return longer
      }
      for (const [n, site] of sites.entries()) {
        const { matrix, hidden, habit, box, shown: actual, beside } = site
        // Its wood is asked for before a turn of the head shows it. The card leaves it out until
        // then. Otherwise a tree close by stood without its trunk for a second.
        const stem = (i: number) => {
          const { stems, habits, slots } = batches[i]
          const slot = counts[i]++
          if (slots[slot] === matrix) return
          slots[slot] = matrix
          stems.setMatrixAt(slot, matrix)
          habits.array[slot] = habit
          moved[i] = true
        }
        if (beside >= 0) stem(crownLevels.findIndex(({ to }) => beside <= to))
        if (actual < 0) continue
        // From the ground, the edge of a grove hides most of what is behind.
        const veiled =
          hidden > 1 && eye.y < 8
            ? T.MathUtils.lerp(1, hidden, T.MathUtils.smoothstep(actual, 25, 60))
            : 1
        const distance = actual * veiled
        const i = crownLevels.findIndex(({ to }) => distance <= to)
        if (beside < 0) stem(i)
        const f = Math.fround(crownShare(distance))
        if (row[n * 24 + 16] !== f) {
          row[n * 24 + 16] = f
          trees.needsUpdate = true
        }
        const own = n * 24 + 20,
          long = arm.reach.get(site) ?? 0
        if (
          row[own + 3] !== long ||
          (long &&
            (row[own] !== Math.fround(arm.eye.x) ||
              row[own + 1] !== Math.fround(arm.eye.y) ||
              row[own + 2] !== Math.fround(arm.eye.z)))
        ) {
          row.set([arm.eye.x, arm.eye.y, arm.eye.z, long], own)
          trees.needsUpdate = true
        }
        if (f < 1) {
          // Too far to tell its leaves apart: as many as its distance needs.
          near.delete(site)
          const some = Math.min(Math.floor(tree.count / bunch), Math.ceil((f * tree.count) / bunch))
          const list = room(batches[i], some)
          // They lie all over the crown, so each may be anywhere in it.
          const { at } = batches[i].within,
            [x, y, z, r] = site.ball
          for (let b = 0; b < some; b++) {
            const o = 4 * batches[i].sent
            at[o] = x
            at[o + 1] = y
            at[o + 2] = z
            at[o + 3] = r
            list[batches[i].sent++] = 4096 * n + 2 * b
          }
          continue
        }
        let kept = near.get(site)
        if (!kept) {
          const known = (forPool ? form.near : form.nearPool).get(site)
          kept = {
            eye: new T.Vector3(Infinity, 0, 0),
            zoom: 0,
            level: new Uint8Array(many),
            // They lie in the same place for everybody.
            balls: known?.balls ?? ballsOf(site, form),
            measured: known?.measured ?? 0,
            bunches: new Float32Array(many),
            ordered: new Float32Array(4 * many),
            from: new Uint16Array(crownLevels.length + 1),
          }
          near.set(site, kept)
        }
        if (kept.zoom !== zoom * veiled || !(kept.eye.distanceTo(eye) <= 0.1 + 0.01 * actual)) {
          kept.eye.copy(eye)
          kept.zoom = zoom * veiled
          sort(kept, site, n, form)
          inOrder(kept)
        }
        if (kept.measured < many) {
          if (measuring) {
            measure(kept, site, form)
            inOrder(kept)
          }
          measuring = false
          form.rough = true
        }
        // Of a crown close by, a part lies outside the picture.
        const cut =
          actual > 12
            ? []
            : frustum.planes.filter(({ normal, constant }) => {
                const x = normal.x > 0 ? box.min.x : box.max.x,
                  y = normal.y > 0 ? box.min.y : box.max.y,
                  z = normal.z > 0 ? box.min.z : box.max.z
                return normal.x * x + normal.y * y + normal.z * z + constant < 0
              })
        const { ordered: stay, bunches } = kept
        for (let i = 0; i < batches.length; i++) {
          const [a, z] = [kept.from[i], kept.from[i + 1]]
          if (a === z) continue
          const batch = batches[i]
          const list = room(batch, z - a)
          const { at } = batch.within
          let { sent } = batch
          if (!cut.length) {
            at.set(stay.subarray(4 * a, 4 * z), 4 * sent)
            list.set(bunches.subarray(a, z), sent)
            batch.sent += z - a
            continue
          }
          for (let k = a; k < z; k++) {
            const b = 4 * k
            let seen = true
            for (let c = 0; seen && c < cut.length; c++) {
              const { normal, constant } = cut[c]
              seen =
                normal.x * stay[b] + normal.y * stay[b + 1] + normal.z * stay[b + 2] + constant >
                -stay[b + 3]
            }
            if (!seen) continue
            for (let c = 0; c < 4; c++) at[4 * sent + c] = stay[b + c]
            list[sent++] = bunches[k]
          }
          batch.sent = sent
        }
      }
      for (const [i, { leaves, stems, habits, within, sent }] of batches.entries()) {
        within.version++
        stems.count = counts[i]
        stems.visible = counts[i] > 0
        leaves.count = sent
        leaves.visible = sent > 0
        if (sent) {
          const list = leaves.geometry.getAttribute('bunchAt') as T.InstancedBufferAttribute
          list.clearUpdateRanges()
          list.addUpdateRange(0, sent)
          list.needsUpdate = true
        }
        if (moved[i]) for (const a of [stems.instanceMatrix, habits]) a.needsUpdate = true
      }
    }
  }
}

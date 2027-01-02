import * as T from 'three'
import { grow, type Grown, type Level, type Writer } from '../marquetry/grown.ts'
import { loosely } from '../marquetry/loosely.ts'
import { twoByTwo } from '../marquetry/pairs.ts'
import { probe } from '../renderer/profiling.ts'
import sizes from './crownSizes.json' with { type: 'json' }
import type { Tree } from './treeMesh.ts'

// Everything about a crown that hangs on the grown tree alone. A worker works it out at every
// visit (trees.worker.ts), beside what the page builds.

// `rib` runs from the midrib to the edge and `along` from the root to the tip.
export type Shape = {
  position: number[]
  normal: number[]
  rib: number[]
  along: number[]
  index: number[]
}
export type Blade = 'fine' | 'star' | 'fan' | 'hand' | 'chip' | 'pair'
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
// The hanging twigs of the old elm at the garden of the birds: leaves half as large, one after
// the other with daylight between them (A45409S).
const slender: Leaflet[] = [
  [0.01, 0.66, 0.2, 0.34, 0.35],
  [0.01, 0.52, 1.25, 0.31, 0.36],
  [-0.01, 0.4, -0.8, 0.37, 0.34],
  [0.02, 0.12, 0.75, 0.38, 0.35],
  [-0.01, 0.0, -1.3, 0.33, 0.37],
  [0.01, -0.3, 1.1, 0.3, 0.36],
  [-0.01, -0.4, -0.65, 0.29, 0.35],
]
const leaflets = [chestnut, elm, locust, needles, slender]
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
// root, how far it bends down and how sharply it folds. A chestnut leaflet runs out in a short sharp
// point. Bent down much further than this the point is out of sight and the leaflet looks cut off.
type Outline = [number, number][]
const finery: [Outline, number, number, number, number][] = [
  [
    [
      [0, 0.02],
      [0.15, 0.17],
      [0.3, 0.38],
      [0.45, 0.64],
      [0.58, 0.86],
      [0.66, 1],
      [0.73, 0.96],
      [0.8, 0.76],
      [0.86, 0.44],
      [0.92, 0.17],
      [1, 0],
    ],
    13,
    0.13,
    0.55,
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
/** How much a leaf of unit size covers, for each species. */
export const leafArea = [0.42, 0.33, 0.16, 0.16, 0.27]
// Centre of that area and its spread, across the stalk and along it.
const leafReach = [
  [0, 0.19, 0.17, 0.14],
  [0, 0.35, 0.15, 0.22],
  [0, 0.32, 0.1, 0.2],
  [0.01, 0.55, 0.16, 0.25],
  [0, 0.24, 0.16, 0.3],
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
    const [outline, teeth, from, turned, fold] = finery[species === 4 ? 1 : species]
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
  } else if (!species && kind !== 'pair') {
    // Leaflets of a horse chestnut hang from the end of the stalk like the ribs
    // of a half-closed umbrella. Each is narrow at its root, broad past the
    // middle and blunt, with a short point, and is folded up from its midrib.
    // Daylight shows between them: joined, they would make a maple leaf (A48013).
    // No two hang alike, and none is quite as long as the next.
    const [many, wide, open] = {
      star: [7, 0.88, 1.12],
      fan: [7, 1.08, 1.1],
      hand: [5, 1.32, 1.14],
      chip: [3, 1.58, 1.24],
    }[kind]
    // From across a street a leaflet is one triangle, narrow at the stalk and
    // broad at its end, so the gaps between leaflets still show.
    const plain = kind === 'fan' || kind === 'hand' || kind === 'chip',
      hub = plain ? put(0, 0, 0, 0, 0.3, 0, 0.3) : 0
    for (const [, , a, full, slim] of chestnut.slice(0, many)) {
      const uneven = Math.sin(9.7 * a + 2)
      const length = full * (1 + 0.14 * uneven)
      const turned = 0.24 * uneven
      const x = Math.sin(a * open + turned),
        y = Math.cos(a * open + turned)
      const half = length * slim * wide
      const own = 0.5 + 0.5 * Math.sin(5.1 * a + 1)
      const at = (t: number, w: number) => {
        // The rib leaves the stalk and bends down to its tip, and the sides bend down from the rib,
        // so that each leaflet is a plump tongue with a dark edge beside the next (A48012).
        const from = 0.05 + 0.85 * own,
          bow = 1.15 - 0.35 * own
        const pitch = from + bow * t
        const out = length * ((Math.sin(pitch) - Math.sin(from)) / bow),
          down = length * ((Math.cos(from) - Math.cos(pitch)) / bow)
        const side = Math.sign(w),
          fold = -0.3 * half * Math.abs(w)
        const [nx, ny, nz] = [
          Math.sin(pitch) * x + 0.75 * side * y,
          Math.sin(pitch) * y - 0.75 * side * x,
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
        hand = s.rib.length % 2 ? 1 : -1,
        [a0, a1, b1, b0] = [
          at(0.56, hand),
          at(0.88, 0.8 * hand),
          at(0.98, -0.34 * hand),
          at(0.66, -hand),
        ]
      for (const [i, j] of [
        [a0, a1],
        [a1, b1],
        [b1, b0],
      ])
        s.index.push(root, hand > 0 ? i : j, hand > 0 ? j : i)
    }
  } else if (
    (species === 2 || species === 3) &&
    (kind === 'hand' || kind === 'chip' || kind === 'pair')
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
  } else {
    // Fewer leaflets spread wider to fill the same outline.
    const [many, wide, open] = {
      star: species === 4 ? [7, 1.1, 1] : species > 1 ? [9, 1.5, 1] : [7, 1.2, 1],
      fan: [
        [5, 1.5, 1.25],
        whole ? [7, 1.2, 1] : [3, 1.64, 1],
        [7, 1.9, 0.9],
        [7, 2.2, 0.8],
        [7, 1.5, 1],
      ][species],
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
      if ((species === 1 || species === 4) && kind === 'star') {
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
      if (species === 1) {
        // Across a street one triangle has the point and the broad foot of that leaf, or each would turn
        // its broad end outwards at the step where the shape changes, and gaps close that were open.
        const at = (t: number, w: number) => {
          const side = Math.sign(w)
          return put(
            px + x * length * t + y * half * w,
            py + y * length * t - x * half * w,
            0.15 * half * Math.abs(w) - drop * t * t,
            x * hang * t - 0.4 * side * y,
            y * hang * t + 0.4 * side * x,
            side,
            t,
          )
        }
        s.index.push(at(0.2, 1), at(1.05, 0), at(0.2, -1))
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
  // The twig that its leaves hang from.
  if (species === 4 && (kind === 'star' || kind === 'fan'))
    s.index.push(
      put(0.008, -0.5, 0.05, 0, 0, 2),
      put(-0.008, -0.5, 0.05, 0, 0, 2),
      put(0, 0.82, -0.02, 0, 0, 2),
    )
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
export const speciesOf = (form: number) =>
  [0, 0, 1, 0, 2, 3, 1, 3, 1, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0][form]

// Up to which distance a crown shows each shape of a leaf, for the walking field of view.
const outlines = [
  { to: 12, blade: 'star', whole: false },
  { to: 20, blade: 'fan', whole: true },
  { to: 32, blade: 'fan', whole: false },
  { to: 50, blade: 'hand', whole: false },
  { to: 85, blade: 'chip', whole: false },
  { to: Infinity, blade: 'pair', whole: false },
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
  // Leaves of two metres and more stick out of a crown by as much. So these are for a mirror of two hundred
  // lines, where a tree is a few dots wide, and for the horizon.
  [2400, 0.0024],
  [3600, 0.0012],
]
export function crownShare(distance: number) {
  const i = shares.findIndex(([to]) => distance < to)
  if (i < 1) return i ? shares.at(-1)![1] : 1
  const [[a, p], [b, q]] = [shares[i - 1], shares[i]]
  return p * (q / p) ** (Math.log(distance / a) / Math.log(b / a))
}
/**
 * From afar a few large leaves stand for all. They grow towards the middle of the crown, by this share of what they gain,
 * so their tips stay about where they were. Outwards they would make a star of it.
 */
export const growsInward = 0.6
/** From where on a crown shows fewer leaves than before. The last is for a mirror of a
 * few lines: so few leaves have to be so large that they stick out by metres, as far as may be off from there. */
const thinner = [78, 90, 110, 135, 170, 220, 300, 420, 600, 10000]
/** How far a shape may be off that is seen from so far: half a dot, which is as much as anybody can see. */
export const offAt = (distance: number) => (0.5 / 1354) * distance

/**
 * Whether the triangles of leaves follow each other without blanks between them. Then the geometry of a crown has to
 * say `loose`. Far off a leaf is two slivers that only meet at their foot, so half of such a list was blank.
 */
export let leavesLoose = !probe?.paired
/** For timing: with blanks. The worker that lays out the crowns doesn't see the page's probe, so it is told. */
export const pairLeaves = () => void (leavesLoose = false)
const laid = (index: Uint16Array) => (leavesLoose ? loosely : twoByTwo)(index)
export type CrownLevel = Level & { shape: Shape; swell: number; paired: number }
/**
 * The levels of a crown, from the finest to the simplest. A plainer leaf only gets one if the card has
 * fewer corners to work out with it.
 */
export function crownLevels(form: number, count: number): CrownLevel[] {
  const species = speciesOf(form)
  const levels: CrownLevel[] = []
  const starts = [0, ...outlines.slice(0, -1).map(({ to }) => to)]
  // A plainer leaf where it is due, and fewer of them, in the order of their distance: each level is
  // further off than the last.
  for (const from of [...starts, ...thinner].sort((a, b) => a - b)) {
    const { blade, whole } = outlines.find(({ to }) => from < to)!
    const shape = leafShape(blade, species, whole)
    const index = Uint16Array.from(shape.index)
    const corners = laid(index).length,
      // With blanks. What a level costs and how many leaves lie in a piece goes by that, so both ways look the same
      // and hide the same.
      paired = twoByTwo(index).length
    const parts = Math.max(Math.min(count, 32), Math.round(count * crownShare(from)))
    // How much larger these leaves have to be to cover as much of the sky as all leaves do. Measured for every
    // crown (tools/plants/crownSizes.mjs), as it depends on how many of its leaves hide behind others.
    const swell = sizes[form]?.[levels.length] ?? 1
    const last = levels.at(-1)
    if (last && paired * parts >= last.paired * last.parts) continue
    levels.push({
      shape,
      swell,
      corners,
      paired,
      holds: Math.floor(768 / paired),
      vertices: shape.rib.length,
      parts,
      reach: swell,
      error: offAt(from),
    })
  }
  return levels
}
/** How far a leaf of unit size reaches from where its stalk begins, with its blade folded as far as the finish does. */
const widest = 1.3

/** A crown in pieces, each of leaves that hang together (marquetry/grown.ts). */
export function crownPieces({ leaves, count }: Tree, form: number): Grown {
  const balls = new Float32Array(4 * count)
  for (let i = 0; i < count; i++) {
    for (let c = 0; c < 3; c++) balls[4 * i + c] = leaves.getInt16(20 * i + 2 * c, true) / 2000
    balls[4 * i + 3] = (widest * leaves.getUint16(20 * i + 6, true)) / 10000
  }
  return grow({ balls, levels: crownLevels(form, count), stride: 16 })
}
/** The lists of a crown: a corner in the space of its leaf, which way it faces and how far from the midrib, then
 * which leaf it is, and how far along on which level. All else about a leaf is in a picture. */
export const crownLists = [
  { name: 'position', kind: 'Uint16Array', size: 4, normalized: false, half: true },
  { name: 'normal', kind: 'Int8Array', size: 4, normalized: true, half: false },
  { name: 'seat', kind: 'Uint16Array', size: 2, normalized: false, half: false },
] as const
/** The corners of a leaf as `crownLists` has them, but for which leaf it is. */
export function leafRows({ position, normal, rib, along }: Shape, level = 0) {
  const n = rib.length
  const words = new Uint16Array(8 * n),
    bytes = new Int8Array(words.buffer)
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      words[8 * i + c] = T.DataUtils.toHalfFloat(position[3 * i + c])
      bytes[16 * i + 8 + c] = Math.round(127 * normal[3 * i + c])
    }
    // How far along the leaf, how far from its midrib (127 for a stalk), and the level, of which the
    // number of the leaf takes the last bit.
    const off = rib[i] > 1 ? 127 : Math.round(63 * (rib[i] + 1))
    words[8 * i + 6] = 32768 * (level >> 3)
    words[8 * i + 7] = Math.round(63 * along[i]) + 64 * off + 8192 * (level & 7)
  }
  return words
}
/** Writes leaves of a crown, for `piecesOf`. */
export function leafWriter(levels: CrownLevel[]): Writer {
  const made = levels.map(({ shape }, level) => ({
    rows: leafRows(shape, level),
    index: laid(Uint16Array.from(shape.index)),
    n: shape.rib.length,
  }))
  return (level, parts, buffer, corner) => {
    const { rows, index, n } = made[level]
    const out = new Uint16Array(buffer)
    parts.forEach((leaf, k) => {
      out.set(rows, 8 * n * k)
      for (let i = 0; i < n; i++) out[8 * (n * k + i) + 6] += leaf
      for (let i = 0; i < index.length; i++) corner[index.length * k + i] = index[i] + n * k
    })
  }
}

const signed = (v: number) => Math.max(-1, v / 127)
// Two texels to a leaf in full precision and one in bytes would need two
// samplers. Three float texels keep it to one.
function leafTexels({ leaves, count }: Tree) {
  const wide = 256 * 3
  const rows = Math.ceil(count / 256)
  const data = new Float32Array(4 * wide * rows)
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
  return data
}

// The first leaves of a crown as one plain mesh, for trees nobody comes near.
export function crownGeometry(
  { leaves, count, top, base }: Tree,
  some: number,
  shape: Shape,
  swell = 1,
) {
  const n = shape.rib.length
  const position = new Float32Array(3 * n * some),
    normal = new Int8Array(4 * n * some),
    leaf = new Uint8Array(4 * n * some),
    beam = new Uint8Array(4 * n * some)
  const corners = shape.index.length
  const index = new (n * some > 65536 ? Uint32Array : Uint16Array)(some * corners)
  const middle = new T.Vector3(0, (top + base) / 2, 0),
    y = new T.Vector3(),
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
    const own = leaves.getUint16(o + 6, true) / 10000
    at.lerp(middle, Math.min(1, (growsInward * Math.max(0, size - own)) / at.distanceTo(middle)))
    const [sky, tone] = [leaves.getUint8(o + 11), leaves.getUint8(o + 15)]
    for (let k = 0; k < n; k++) {
      const q = n * i + k
      v.copy(at)
        .addScaledVector(x, shape.position[3 * k] * size)
        .addScaledVector(y, shape.position[3 * k + 1] * size)
        .addScaledVector(z, shape.position[3 * k + 2] * size)
      position[3 * q] = v.x
      position[3 * q + 1] = v.y
      position[3 * q + 2] = v.z
      v.set(0, 0, 0)
        .addScaledVector(x, shape.normal[3 * k])
        .addScaledVector(y, shape.normal[3 * k + 1])
        .addScaledVector(z, shape.normal[3 * k + 2])
      normal[4 * q] = 127 * v.x
      normal[4 * q + 1] = 127 * v.y
      normal[4 * q + 2] = 127 * v.z
      leaf[4 * q] = sky
      leaf[4 * q + 1] = 255 * shape.rib[k]
      leaf[4 * q + 3] = tone
      for (let c = 0; c < 4; c++) beam[4 * q + c] = leaves.getUint8(o + 16 + c)
    }
    for (let k = 0; k < corners; k++) index[corners * i + k] = shape.index[k] + n * i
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

/** The leaves of a crown as a picture, and which of them hang together. */
export type Crown = { texels: Float32Array<ArrayBuffer>; grown: Grown }
export function crownNumbers(tree: Tree, form: number): Crown {
  const ready = made.get(tree)
  made.delete(tree)
  return ready ?? { texels: leafTexels(tree), grown: crownPieces(tree, form) }
}
const made = new WeakMap<Tree, Crown>()
/** Takes over what a worker has made of a tree. */
export const keepCrown = (tree: Tree, crown: Crown) => void made.set(tree, crown)

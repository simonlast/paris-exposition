import * as T from 'three'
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
export type Blade = 'fine' | 'star' | 'fan' | 'hand' | 'chip' | 'pair' | 'one' | 'plate'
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
  if (kind === 'one') {
    // One triangle for a leaf that hides among others, in the plane of the leaf across the street.
    const chip = leafShape('chip', species)
    if (species === 2 || species === 3) return chip
    const mean = (list: number[], each: number, k: number) => {
      let sum = 0
      for (const i of chip.index) sum += list[each * i + k] / chip.index.length
      return sum
    }
    const [y, z] = [mean(chip.position, 3, 1), mean(chip.position, 3, 2)]
    let [slope, all] = [0, 0]
    for (const i of chip.index) {
      const up = chip.position[3 * i + 1] - y
      slope += up * (chip.position[3 * i + 2] - z)
      all += up * up
    }
    slope /= all
    const [nx, ny, nz] = [0, 1, 2].map((k) => mean(chip.normal, 3, k))
    const [rib, along] = [mean(chip.rib, 1, 0), mean(chip.along, 1, 0)]
    // Broad at its end like the leaf of a chestnut, or pointed like that of an elm.
    const way = (species ? 1 : -1) * Math.sqrt(leafArea[species] / 1.3 / Math.hypot(1, slope))
    const corner = (x: number, up: number) =>
      put(way * x, y + way * up, z + slope * way * up, nx / nz, ny / nz, rib, along)
    s.index.push(corner(0, 1), corner(-0.87, -0.5), corner(0.87, -0.5))
    return fitted(3)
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
  } else if (!species && kind !== 'plate' && kind !== 'pair') {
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
      return fitted(blades)
    }
    const a = put(0.014, 0, 0, 0, 0, 2),
      b = put(-0.014, 0, 0, 0, 0, 2),
      c = put(0, -0.81, -0.335, 0, 0, 2)
    s.index.push(a, b, c)
  }
  return fitted(blades)

  // Every shape covers the same area as the full leaf, about the same centre
  // and as far to each side, so a crown does not shift as you walk up to it.
  function fitted(blades: number) {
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
export const bunch = 16
export const speciesOf = (form: number) =>
  [0, 0, 1, 0, 2, 3, 1, 3, 1, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0][form]

/** The places of all leaves, their numbers, and what sorts a stretch of those into bunches. */
function halver({ leaves, count }: Tree) {
  const at = new Float32Array(3 * count),
    keys = new Uint16Array(count)
  for (let i = 0; i < count; i++) {
    keys[i] = i
    for (let c = 0; c < 3; c++) at[3 * i + c] = leaves.getInt16(20 * i + 2 * c, true) / 2000
  }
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
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    for (let i = a; i < z; i++) {
      const k = 3 * keys[i]
      const [u, v, w] = [at[k], at[k + 1], at[k + 2]]
      if (u < x0) x0 = u
      if (u > x1) x1 = u
      if (v < y0) y0 = v
      if (v > y1) y1 = v
      if (w < z0) z0 = w
      if (w > z1) z1 = w
    }
    const wide = [x1 - x0, y1 - y0, z1 - z0]
    const n = bunch * Math.ceil((z - a) / bunch / 2)
    part(a, z, n, wide.indexOf(Math.max(...wide)))
    halve(a, a + n)
    halve(a + n, z)
  }
  return { at, keys, halve }
}

/**
 * A tree further off shows its first leaves only, fewer and fewer. Those of each layer lie in
 * bunches too, so that bunches behind other trees can be left out. A layer holds a fifth more
 * leaves than all before it, and its leaves come one after the other, as each knows its rank.
 */
export function layered(tree: Tree) {
  const { keys, halve } = halver(tree)
  const all = Math.floor(tree.count / bunch)
  const ends: number[] = []
  for (let end = 16; ends.at(-1) !== all; end = Math.max(end + 1, Math.floor(1.2 * end)))
    ends.push(Math.min(all, end))
  ends.forEach((end, k) => halve(bunch * (ends[k - 1] ?? 0), bunch * end))
  return { layers: Uint16Array.from(ends), far: keys }
}

// Leaves are stored at random, so that the first of them stand for all. Close by,
// neighbours are drawn together instead, in clusters of one bunch. The crown is cut in two
// halves with as many leaves each, across the way it is longest, and so is each part, until a
// part is one bunch. So clusters stay round, and little shows of one that is mostly hidden.
export function clusters(tree: Tree) {
  const { leaves, count } = tree
  const many = Math.ceil(count / bunch)
  const order = new Uint16Array(many * bunch),
    balls = new Float32Array(4 * many)
  const { at, keys, halve } = halver(tree)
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
/** So many rows of the leaves' picture does a list take. */
export const rowsOf = (length: number) => Math.ceil(length / (4 * 256 * 3))
// Two texels to a leaf in full precision and one in bytes would need two
// samplers. Three float texels keep it to one.
function leafTexels({ leaves, count }: Tree, order: Uint16Array, far: Uint16Array) {
  const wide = 256 * 3
  const rows = Math.ceil(count / 256)
  const listed = rowsOf(order.length)
  const data = new Float32Array(4 * wide * (rows + listed + rowsOf(far.length)))
  data.set(order, 4 * wide * rows)
  data.set(far, 4 * wide * (rows + listed))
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

// The first leaves of a crown as one plain mesh, for mirrors and the sun.
// With `buds` each corner knows where its leaf begins, so that it can go as a whole.
export function crownGeometry(
  { leaves, count }: Tree,
  some: number,
  shape: Shape,
  swell = 1,
  buds = false,
) {
  const n = shape.rib.length
  const position = new Float32Array(3 * n * some),
    normal = new Int8Array(4 * n * some),
    leaf = new Uint8Array(4 * n * some),
    beam = new Uint8Array(4 * n * some)
  const bud = buds ? new Float32Array(3 * n * some) : undefined
  const corners = shape.index.length
  const index = new Uint16Array(some * corners)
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
    const [sky, tone] = [leaves.getUint8(o + 11), leaves.getUint8(o + 15)]
    for (let k = 0; k < n; k++) {
      const q = n * i + k
      if (bud) at.toArray(bud, 3 * q)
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
  return shapeFrom({ position, normal, leaf, beam, index, ...(bud && { bud }) })
}
function shapeFrom({ position, normal, leaf, beam, index, bud }: Lists) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('leaf', new T.BufferAttribute(leaf, 4, true))
  g.setAttribute('beam', new T.BufferAttribute(beam, 4, true))
  if (bud) g.setAttribute('bud', new T.BufferAttribute(bud, 3))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
type Lists = {
  position: Float32Array<ArrayBuffer>
  normal: Int8Array<ArrayBuffer>
  leaf: Uint8Array<ArrayBuffer>
  beam: Uint8Array<ArrayBuffer>
  index: Uint16Array<ArrayBuffer>
  bud?: Float32Array<ArrayBuffer>
}
const listsOf = (g: T.BufferGeometry) =>
  ({
    position: g.attributes.position.array,
    normal: g.attributes.normal.array,
    leaf: g.attributes.leaf.array,
    beam: g.attributes.beam.array,
    index: g.index!.array,
    ...(g.attributes.bud && { bud: g.attributes.bud.array }),
  }) as Lists

// How wide the few leaves are that cast a crown's shadow, by species.
const fleck = [1, 0.8, 1, 0.9]

/** The clusters of a crown, its leaves as a picture, and its first leaves as plain meshes. */
export function crownNumbers(tree: Tree, form: number): Crown {
  const ready = made.get(tree)
  made.delete(tree)
  if (ready) return ready
  const { order, balls, many } = clusters(tree)
  const { layers, far } = layered(tree)
  return {
    layers,
    far,
    order,
    balls,
    many,
    texels: leafTexels(tree, order, far),
    mirrored: crownGeometry(tree, 360, leafShape('plate', speciesOf(form)), 1, true),
    // Leaf shadows fall at the visitor's feet, so they need the outline of a leaf. Together they
    // hide as much of the sun as all leaves do, about nine tenths of it under a chestnut.
    flecks: crownGeometry(tree, 3000, leafShape('fan', speciesOf(form)), fleck[speciesOf(form)], true),
  }
}
type Crown = {
  /** How many bunches a tree has up to the end of each layer, and which leaves those hold. */
  layers: Uint16Array<ArrayBuffer>
  far: Uint16Array<ArrayBuffer>
  order: Uint16Array<ArrayBuffer>
  balls: Float32Array<ArrayBuffer>
  many: number
  texels: Float32Array<ArrayBuffer>
  mirrored: T.BufferGeometry
  flecks: T.BufferGeometry
}
const made = new WeakMap<Tree, Crown>()

/** The same as plain lists, for the way from a worker to the page. */
export function packCrown({ mirrored, flecks, ...rest }: Crown) {
  return { ...rest, mirrored: listsOf(mirrored), flecks: listsOf(flecks) }
}
export type PackedCrown = ReturnType<typeof packCrown>
export function keepCrown(tree: Tree, { mirrored, flecks, ...rest }: PackedCrown) {
  made.set(tree, { ...rest, mirrored: shapeFrom(mirrored), flecks: shapeFrom(flecks) })
}

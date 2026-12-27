import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three'
import { keepTiers } from '../../renderer/tiers.ts'
import { painted } from '../../kit/southKit.ts'

// The pressed tile of the Ganterie, as cut shapes. A tile is a mirrored pair
// of halves. Read by laying 67 half tiles from A47096S, A47967S and A47968S
// over one another, which clears the grain (tools/gant/stack.py). Lengths are
// hundredths of a half tile: x from the flutes on the axis to the joint, y
// down from the joint above. How deep each cut goes is a guess from its shade.
type P = [x: number, y: number]
// Points along the bottom of a groove, each with its full width.
type Groove = { depth: number; run: [x: number, y: number, width: number][] }
// An opening, with the depth of its floor under each corner.
type Pocket = [x: number, y: number, depth: number][]

const grooves: Groove[] = [
  // Flutes, a pair to each tile, running down to a point.
  // prettier-ignore
  { depth: 0.013, run: [[7.8, 1.2, 7], [7.8, 9, 7], [6.9, 18, 4.8], [3.4, 27, 2.4], [2.2, 32.5, 0.8]] },
  // prettier-ignore
  { depth: 0.011, run: [[21.9, 1.2, 6.2], [21.3, 5, 4.2], [21, 11, 1.4]] },
  // Three across the corner, then a short pair closing on the joint.
  // prettier-ignore
  { depth: 0.008, run: [[86.4, 1.2, 2.6], [97, 9.6, 2.6]] },
  // prettier-ignore
  { depth: 0.008, run: [[74.4, 1.2, 2.6], [97, 16.6, 2.6]] },
  // prettier-ignore
  { depth: 0.008, run: [[59.8, 1.2, 2.8], [70, 8.4, 2.2]] },
  {
    depth: 0.008,
    run: [
      [95, 25, 1.6],
      [98, 34, 1.4],
    ],
  },
  {
    depth: 0.006,
    run: [
      [86, 95, 2.2],
      [85.6, 98.8, 2.6],
    ],
  },
  // The ring round the petal comes in three strokes.
  // prettier-ignore
  { depth: 0.009, run: [[80.5, 19, 1.2], [82.6, 24, 2.8], [83, 28.6, 1.2]] },
  // prettier-ignore
  { depth: 0.009, run: [[82.3, 32.5, 1.2], [81.4, 37, 2.8], [79.6, 41.4, 1.2]] },
  // prettier-ignore
  { depth: 0.009, run: [[78, 44, 1.2], [74.4, 48.4, 2.8], [70.4, 52, 1.2]] },
  // Foot of the petal and the turn of the leaf below it.
  // prettier-ignore
  { depth: 0.005, run: [[36, 45.6, 1.4], [50, 45.8, 1.6], [62, 45, 2.6]] },
  // prettier-ignore
  { depth: 0.007, run: [[41.6, 48.6, 1.4], [37.4, 51.4, 2.6], [33, 55.6, 1.6]] },
  // Either edge of the stem.
  // prettier-ignore
  { depth: 0.01, run: [[32.6, 63, 1.2], [32, 74, 2.6], [32, 86, 3.6], [32, 98.6, 3.8]] },
  {
    depth: 0.004,
    run: [
      [19.6, 45.8, 1.2],
      [19.6, 98.6, 1.4],
    ],
  },
  // Over the lower pocket.
  // prettier-ignore
  { depth: 0.012, run: [[42, 73.2, 1.2], [48.4, 71.4, 3], [53.6, 70, 5.6], [61, 71, 3], [69.4, 69.4, 1.2]] },
  // prettier-ignore
  { depth: 0.007, run: [[76.4, 58.4, 1.6], [78.6, 66.6, 2.4]] },
  // Rays in the corner by the stem, faint in every plate.
  // prettier-ignore
  { depth: 0.004, run: [[37.6, 79, 0.8], [51.4, 88.8, 1.4]] },
  // prettier-ignore
  { depth: 0.004, run: [[37.6, 85, 0.8], [47.6, 92.4, 1.4]] },
]
const deep = 0.03
const pockets: Pocket[] = [
  // The hook. Its floor falls from the outer lip to the edge of the petal.
  // prettier-ignore
  [
    [53.6, 14.6, 0.008], [47.4, 14, 0.006], [40, 16, 0.006], [34.6, 20, 0.006], [30.8, 25, 0.006],
    [29, 31, 0.008], [29.4, 36.4, 0.012], [32.6, 38.4, 0.02], [36.6, 37.6, deep], [39, 34, deep],
    [40.6, 29.4, deep], [44.4, 25.6, deep], [50.6, 23.4, deep], [55, 22, deep], [56.4, 19.6, deep],
    [56, 17, 0.02],
  ],
  // prettier-ignore
  [
    [82, 57, 0.012], [93.2, 57, deep], [93.8, 61.6, deep], [91.6, 67, deep], [88.4, 66, deep],
    [85.4, 61.4, 0.028],
  ],
  // prettier-ignore
  [
    [53.8, 76.6, 0.02], [59.4, 77, 0.028], [65.8, 78.8, deep], [65.6, 82.6, deep], [62.4, 86, deep],
    [59, 85, deep], [55.8, 81.2, 0.028],
  ],
]

// A curve through the corners of an opening, one new point on each longer side.
// The plates show no straight edge or corner anywhere on the hook.
const rounded = (pocket: Pocket): Pocket =>
  pocket.flatMap((b, i) => {
    const n = pocket.length,
      [a, c, d] = [pocket[(i + n - 1) % n], pocket[(i + 1) % n], pocket[(i + 2) % n]]
    if (Math.hypot(c[0] - b[0], c[1] - b[1]) < 3) return [b]
    const mid = [0, 1, 2].map((k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16)
    return [b, [mid[0], mid[1], Math.min(deep, mid[2])] as Pocket[number]]
  })

// The same for the bottom of a groove, whose ends stay where they are.
const flowing = (run: Groove['run']): Groove['run'] =>
  run.flatMap((b, i) => {
    if (i === run.length - 1) return [b]
    const [a, c, d] = [run[Math.max(0, i - 1)], run[i + 1], run[Math.min(run.length - 1, i + 2)]]
    const [x, y, width] = [0, 1, 2].map((k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16)
    return [b, [x, y, width] as Groove['run'][number]]
  })

// The petal and the leaf under it catch the light in the middle in every
// plate, so they swell a little and die away into the face. With an edge they
// looked like loose balls: centre, half width, half height and rise.
const swells = [
  [62, 33.4, 21, 12, 0.0035],
  [57.6, 58.6, 16, 10, 0.003],
]

export const gantTileSize = { front: 0.032, w: 0.4325, h: 0.5525, crown: 0.368 }

// Each cut stands apart, so thinning small parts at random would tear the face
// open. Leave out the finest strokes far away, and only then the rest.
export function gantTile(left: boolean, crown = false) {
  const full = cast(left, crown, 0),
    mid = cast(left, crown, 0.0085),
    far = cast(left, crown, 1)
  keepTiers(full, new Vector3(1, 1, 1), [full, mid, far, far, far])
  return full
}
// `left` is the half with its flutes on the right. The course under the coping
// is only the foot of a tile, `crown` metres high.
function cast(left: boolean, crown: boolean, least: number) {
  const { front, w, h } = gantTileSize
  const top = crown ? 100 * (1 - gantTileSize.crown / h) : 0
  const at: number[] = [],
    tone: number[] = []
  const place = ([x, y]: P, z: number): [number, number, number] => [
    ((left ? -x : x) / 100 + (left ? 1 : 0)) * w,
    (1 - y / 100) * h,
    front - z,
  ]
  // Little daylight reaches the bottom of a narrow cut.
  const light = (z: number) => 1 - 0.3 * Math.min(1, z / deep)
  function face(points: [P, number, number?][]) {
    const v = points.map(([p, z]) => place(p, z))
    if (left) v.reverse()
    const shade = points.map(([, z, own]) => own ?? light(z))
    if (left) shade.reverse()
    for (let i = 2; i < v.length; i++)
      for (const j of [0, i - 1, i]) {
        at.push(...v[j])
        tone.push(shade[j])
      }
  }
  // Cuts were modelled in clay, so light turns round in them without a crease.
  const eased = new Map<number, [number, number, number]>()
  const ease = (from: number, look: (x: number, y: number, z: number) => [number, number, number]) => {
    for (let i = from; i < at.length; i += 3) eased.set(i / 3, look(at[i], at[i + 1], at[i + 2]))
  }
  // Counterclockwise as seen from the front, where y runs down.
  const turned = (line: P[]) =>
    ShapeUtils.area(line.map(([x, y]) => new Vector2(x, -y))) < 0 ? [...line].reverse() : line
  const holes: P[][] = []
  for (const { depth, run: drawn } of grooves) {
    if (depth < least) continue
    const run = least < 0.005 && drawn.length > 2 ? flowing(drawn) : drawn
    const line = run.filter(([, y]) => y > top + 1)
    if (line.length < 2) continue
    const side = (s: number) =>
      line.map(([x, y, width], i): P => {
        const a = line[Math.max(0, i - 1)],
          b = line[Math.min(line.length - 1, i + 1)]
        // The half tile is taller than it is wide.
        const dx = (b[0] - a[0]) * w,
          dy = (b[1] - a[1]) * h,
          n = Math.hypot(dx, dy)
        return [x + (((s * dy) / n) * width) / 2, y - (((s * dx) / n) * width * w) / h / 2]
      })
    const one = side(1),
      two = side(-1)
    holes.push([...one, ...two.reverse()])
    two.reverse()
    const last = line.length - 1
    const bed = line.map(([x, y]): P => [x, y])
    const z = line.map((p) => depth * Math.min(1, p[2] / 2.4))
    for (let i = 0; i < last; i++) {
      face([
        [one[i], 0, 0.94],
        [bed[i], z[i]],
        [bed[i + 1], z[i + 1]],
        [one[i + 1], 0, 0.94],
      ])
      face([
        [bed[i], z[i]],
        [two[i], 0, 0.94],
        [two[i + 1], 0, 0.94],
        [bed[i + 1], z[i + 1]],
      ])
    }
    face([
      [one[0], 0, 0.94],
      [two[0], 0, 0.94],
      [bed[0], z[0]],
    ])
    face([
      [one[last], 0, 0.94],
      [bed[last], z[last]],
      [two[last], 0, 0.94],
    ])
  }
  for (const drawn of pockets) {
    const pocket = least < 0.005 ? rounded(drawn) : drawn
    if (pocket.some(([, y]) => y < top + 1)) continue
    const rim = pocket.map(([x, y]): P => [x, y])
    const ring = turned(rim)
    const z = ring.map((p) => pocket[rim.indexOf(p)][2])
    holes.push(ring)
    const n = ring.length
    // Walls stand a little open, as they must to leave the mould.
    const floor = ring.map(([x, y], i): P => {
      const [a, b] = [ring[(i + n - 1) % n], ring[(i + 1) % n]]
      const before = Math.hypot(x - a[0], y - a[1]),
        after = Math.hypot(b[0] - x, b[1] - y)
      const u = (y - a[1]) / before + (b[1] - y) / after,
        v = (x - a[0]) / before + (b[0] - x) / after
      const reach = 1.6 / (u * u + v * v)
      return [x + reach * u, y - reach * v]
    })
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      face([
        [ring[i], 0, 0.95],
        [ring[j], 0, 0.95],
        [floor[j], z[j]],
        [floor[i], z[i]],
      ])
    }
    const plan = floor.map(([x, y]) => new Vector2(x, -y))
    const first = at.length
    for (const t of ShapeUtils.triangulateShape(plan, [])) face(t.map((i) => [floor[i], z[i]]))
    // A hollow like the bowl of a spoon: every edge of the floor looks inwards.
    const spots = floor.map((p, i) => place(p, z[i]))
    const [cx, cy] = [0, 1].map((k) => spots.reduce((sum, p) => sum + p[k], 0) / n)
    const wide = Math.max(...spots.map((p) => Math.hypot(p[0] - cx, p[1] - cy)))
    ease(first, (x, y) => [(0.75 * (cx - x)) / wide, (0.75 * (cy - y)) / wide, 1])
  }
  // The face, with a narrow arris down to each joint.
  const inset = 0.4,
    foot = 100 - inset,
    head = crown ? top : inset
  const edge: P[] = [
    [0, head],
    [0, foot],
    [100 - inset, foot],
    [100 - inset, head],
  ]
  const plan = edge.map(([x, y]) => new Vector2(x, -y))
  const inside = holes.map((line) => turned(line).reverse())
  const all = [...edge, ...inside.flat()]
  for (const t of ShapeUtils.triangulateShape(
    plan,
    inside.map((line) => line.map(([x, y]) => new Vector2(x, -y))),
  ))
    face(t.map((i) => [all[i], 0, 1]))
  // The joints are pointed flush: hardly a line in A47967S, a fine grey one in A47096S.
  const seam = 0.003
  face([
    [[0, foot], 0, 0.95],
    [[0, 100], seam, 0.86],
    [[100, 100], seam, 0.86],
    [[100 - inset, foot], 0, 0.95],
  ])
  // prettier-ignore
  face([[[100 - inset, foot], 0, 0.95], [[100, 100], seam, 0.86], [[100, top], seam, 0.86], [[100 - inset, head], 0, 0.95]])
  if (!crown)
    face([
      [[100 - inset, head], 0, 0.95],
      [[100, 0], seam, 0.86],
      [[0, 0], seam, 0.86],
      [[0, head], 0, 0.95],
    ])

  const flat = at.length / 3
  const bend: number[] = []
  const around = 18,
    rings = 5
  if (!crown && !least)
    for (const [x, y, rx, ry, rise] of swells) {
      const point = (r: number, turn: number) => {
        const a = (2 * Math.PI * turn) / around,
          [u, v] = [Math.cos(a), -Math.sin(a)]
        // Metres of rise for each metre along either axis of the half tile.
        const slope = 4 * rise * r * (1 - r * r)
        return {
          at: [[x + rx * r * u, y + ry * r * v], -rise * (1 - r * r) ** 2, 1] as [P, number, number],
          normal: [((left ? -1 : 1) * slope * u) / ((rx / 100) * w), (-slope * v) / ((ry / 100) * h), 1],
        }
      }
      for (let i = 0; i < rings; i++)
        for (let j = 0; j < around; j++) {
          const quad = [
            point(i / rings, j),
            point((i + 1) / rings, j),
            point((i + 1) / rings, j + 1),
            point(i / rings, j + 1),
          ]
          // The innermost ring closes on the middle.
          const corners = i ? quad : quad.slice(0, 3)
          face(corners.map((q) => q.at))
          if (left) corners.reverse()
          for (let k = 2; k < corners.length; k++)
            for (const m of [0, k - 1, k]) bend.push(...corners[m].normal)
        }
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(at, 3))
  g.computeVertexNormals()
  const normal = g.getAttribute('normal')
  for (let i = 0; i < bend.length / 3; i++) {
    const n = Math.hypot(bend[3 * i], bend[3 * i + 1], 1)
    normal.setXYZ(flat + i, bend[3 * i] / n, bend[3 * i + 1] / n, 1 / n)
  }
  for (const [i, [x, y, z]] of eased) {
    const n = Math.hypot(x, y, z)
    normal.setXYZ(i, x / n, y / n, z / n)
  }
  // Alpha is not opacity here, but how much the plaster has weathered: one
  // summer in the open.
  const weather = 110
  const c = new Uint8Array(tone.length * 4)
  for (const [i, t] of tone.entries()) {
    const v = 255 * t ** 2.2
    c.set([v, v * (0.92 + 0.08 * t), v * (0.82 + 0.18 * t), weather], i * 4)
  }
  g.setAttribute('color', new BufferAttribute(c, 4, true))
  g.setIndex(tone.map((_, i) => i))
  return painted(g)
}

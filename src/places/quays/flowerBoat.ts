import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  canopy,
  cord,
  deckThickness,
  meshGuard,
  milk,
  netChords,
  panel,
  wine,
  type Span,
} from './boatParts.ts'
import { both, beam, box, drum, finish, group, relief } from '../../kit/kit.ts'
import { flowerBoxes } from '../../plants/planter.ts'

// Délices, the flowered barge. Metres from its own middle frame: +x toward the
// bridge, +z toward the quay, y above the water. A73765X shows the quay side
// close to, A73764X the river side and the air photograph of May the plan.
// The three agree on 1.8 m from one post of the side to the next.
const bay = 1.8
const cabin = 4.5 // where the painted wall meets the red one
const bow = 13.8
const west = -17.1
const stern = -24.5 // a standard barge of 38.5 m
export const redDeck = { west, east: bow, middle: (west + bow) / 2, length: bow - west }

// The quay side is open where the two gangways land.
const gates = [
  [-4.55, -3.05],
  [9.95, 11.6],
] as const
// Rope posts, read off A73765X from the first gangway to the second. The rest
// go on at the same spacing.
const posts = [
  [-17, -13.7, -10.5, -7.4, -4.6],
  [-3, 0.78, 4.31, 9.72],
  [11.75, 13.7],
]
const riverPosts = [-17, -13.6, -10, -6.3, -2.6, 1.2, 4.9, 8.6, 12.34, 13.7]
const railing = 2.34
const planting = 2.51

// The raised moulding of a window and the stepped opening inside it share a
// shoulder. Only the backs buried in the cabin are left out.
function skin(deck: number) {
  // Which paint each face takes, read by the shader in delices.ts.
  const points: number[] = [],
    normals: number[] = [],
    surface: number[] = [],
    indices: number[] = []
  function part(g: T.BufferGeometry, kind: number, x: number, y: number, z: number, side: number) {
    const offset = points.length / 3
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      points.push(x + side * p.getX(i), y + p.getY(i), side * (z + p.getZ(i)))
      normals.push(side * n.getX(i), n.getY(i), side * n.getZ(i))
      surface.push(kind)
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) indices.push(offset + (g.index?.getX(i) ?? i))
  }
  // Extrude a continuous section from left to right, then across the head.
  function cut(outline: number[][], depth: number) {
    const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const solid = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    const { position, normal } = solid.attributes
    const index: number[] = []
    for (let i = 0; i < position.count; i += 3) {
      if (
        normal.getZ(i) < -0.99 ||
        (Math.abs(normal.getY(i)) > 0.99 && (position.getY(i) < 0.6 || position.getY(i) > 2.4))
      )
        continue
      if (Math.abs(normal.getX(i)) > 0.99 && Math.abs(position.getX(i)) > bay / 2 - 0.001) continue
      index.push(i, i + 1, i + 2)
    }
    solid.deleteAttribute('uv')
    return mergeVertices(solid.setIndex(index))
  }
  const top = deck - deckThickness
  const opening = [
    [0.504, 0.58],
    [0.504, 1.8],
    [0.405, 1.8],
    [0.405, 1.905],
    [-0.405, 1.905],
    [-0.405, 1.8],
    [-0.504, 1.8],
    [-0.504, 0.58],
  ]
  const back = cut(
    [[-bay / 2, 0.58], [-bay / 2, top], [bay / 2, top], [bay / 2, 0.58], ...opening],
    0.22,
  )
  // Two steps, the outer one lower, as the light picks them out on the plate.
  const frame = (grow: number, depth: number) =>
    cut(
      [
        [-0.504 - grow, 0.56],
        [-0.504 - grow, 1.8 + grow],
        [-0.405 - grow, 1.8 + grow],
        [-0.405 - grow, 1.905 + grow],
        [0.405 + grow, 1.905 + grow],
        [0.405 + grow, 1.8 + grow],
        [0.504 + grow, 1.8 + grow],
        [0.504 + grow, 0.56],
        ...opening.map(([x, y]) => [x, y === 0.58 ? 0.56 : y]),
      ],
      depth,
    )
  const outer = frame(0.08, 0.048),
    inner = frame(0.04, 0.078)
  // Both edges enter the red skin. The dark glass meets the inside return.
  const ring = new T.LatheGeometry(
    [
      new T.Vector2(0.212, -0.006),
      new T.Vector2(0.207, 0.025),
      new T.Vector2(0.17, 0.034),
      new T.Vector2(0.162, -0.006),
    ],
    24,
  ).rotateX(Math.PI / 2)
  const port = new T.CircleGeometry(0.175, 24)
  // The painted wall runs on under the windows to the water (A73764X).
  const long = cabin - west
  const skirt = new T.BoxGeometry(long, 0.5, 0.22)
  const curtain = (w: number) => new T.BoxGeometry(w, 1.32, 0.03)
  for (const side of both) {
    part(skirt, 0, west + long / 2, 0.33, 2.37, side)
    for (let j = 0; j < 12; j++) {
      const x = cabin - bay * (j + 0.5)
      part(back, 0, x, 0, 2.26, side)
      part(outer, 1, x, 0, 2.48, side)
      part(inner, 1, x, 0, 2.48, side)
      // From the right in A73765X: white drapes drawn apart, two windows of
      // lace, and lace that leaves a dark strip.
      const kind = side > 0 ? j % 4 : (j + 2) % 4
      const hang = (paint: number, a: number, b: number) =>
        part(curtain(b - a), paint, x + (a + b) / 2, 1.24, 2.29, side)
      if (kind === 0) {
        hang(5, -0.51, -0.16)
        hang(5, 0.3, 0.51)
      } else if (kind === 3) hang(4, -0.51, 0.34)
      else hang(4, -0.51, 0.51)
    }
    for (let j = 0; j < 5; j++) {
      const x = cabin + bay * (j + 0.5)
      part(ring, 2, x, 1.61, 2.48, side)
      part(port, 3, x, 1.61, 2.493, side)
    }
    // The box of flowers, with a square stop over each post.
    for (const [a, b] of side > 0 ? runs : [[west, bow - 0.02]]) {
      part(new T.BoxGeometry(b - a, 0.34, 0.32), 0, (a + b) / 2, deck + 0.122, planting, side)
      for (let k = -14; k <= 5; k++) {
        const x = cabin + bay * k
        if (x - 0.2 < a || x + 0.2 > b) continue
        part(new T.BoxGeometry(0.396, 0.375, 0.35), 0, x, deck + 0.13, planting, side)
      }
    }
    // A pale tube on a dark green rail, with a square clasp under each stop.
    const reach = bow - west
    part(new T.BoxGeometry(reach, 0.15, 0.14), 6, west + reach / 2, deck - 0.13, 2.49, side)
    const tube = new T.CylinderGeometry(0.052, 0.052, reach, 12).rotateZ(Math.PI / 2)
    part(tube, 1, west + reach / 2, deck - 0.107, 2.615, side)
    for (let k = -11; k <= 5; k++)
      part(new T.BoxGeometry(0.075, 0.075, 0.03), 1, cabin + bay * k, deck - 0.107, 2.665, side)
  }
  // Across the bow the box carries the same waves.
  const across = new T.BoxGeometry(5.34, 0.34, 0.3).rotateY(Math.PI / 2)
  part(across, 0, bow - 0.13, deck + 0.122, 0, 1)
  // A dark cable hangs from the box beside the first post, on the quay side
  // only, and turns up again at the foot. Its purpose is unknown.
  const hook = new T.CatmullRomCurve3(
    [
      [4.735, 2.76, 2.6],
      [4.735, 2.8, 2.7],
      [4.735, 2.7, 2.745],
      [4.735, 2.49, 2.745],
      [4.745, 1.5, 2.7],
      [4.785, 1.36, 2.7],
      [4.895, 1.32, 2.7],
      [5.025, 1.375, 2.7],
      [5.05, 1.49, 2.7],
    ].map((p) => new T.Vector3(...p)),
  )
  const section = new T.Shape()
  section.absarc(0, 0, 0.032, 0, 2 * Math.PI, false)
  for (const twin of [0, 0.045]) {
    const cable = new T.ExtrudeGeometry(section, {
      extrudePath: hook,
      steps: 36,
      curveSegments: 4,
      bevelEnabled: false,
    })
    cable.deleteAttribute('uv')
    part(mergeVertices(cable), 2, twin, 0, 0, 1)
  }
  const g = new T.BufferGeometry()
  g.name = 'Délices paint'
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('finish', new T.Uint8BufferAttribute(surface, 1))
  return g.setIndex(indices)
}

const runs = [
  [west, gates[0][0]],
  [gates[0][1], gates[1][0]],
  [gates[1][1], bow - 0.02],
]

// The hull below the painted wall. The bow is nearly square, the stern round.
function hull() {
  const shape = new T.Shape()
  const r = 2.42,
    corner = 0.45,
    wide = 2.5,
    turn = stern + wide
  shape.moveTo(turn, -wide)
  shape.lineTo(west - 0.5, -wide)
  shape.lineTo(west, -r)
  shape.lineTo(bow - corner, -r)
  shape.absarc(bow - corner, -r + corner, corner, -Math.PI / 2, 0, false)
  shape.absarc(bow - corner, r - corner, corner, 0, Math.PI / 2, false)
  shape.lineTo(west, r)
  shape.lineTo(west - 0.5, wide)
  shape.lineTo(turn, wide)
  shape.absarc(turn, 0, wide, Math.PI / 2, Math.PI * 1.5, false)
  const g = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 8 })
  g.rotateX(-Math.PI / 2)
  // The ends and the sides draw in below the water.
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) < 0.5) p.setXYZ(i, -5.25 + (p.getX(i) + 5.25) * 0.975, 0, p.getZ(i) * 0.9)
  g.computeVertexNormals()
  return g
}

// A post of the side is a board with eight shallow flutes.
function fluting() {
  const v: number[] = []
  const n = 8
  for (let i = 0; i < n; i++) {
    const at = (k: number) => {
      const a = (Math.PI * k) / 4
      return [((i + 0.5 - 0.5 * Math.cos(a)) / n - 0.5) * 0.35, 0.016 * Math.sin(a)]
    }
    for (let k = 0; k < 4; k++) {
      const [a, c] = at(k),
        [b, d] = at(k + 1)
      v.push(a, 0, c, b, 0, d, b, 1, d, a, 0, c, b, 1, d, a, 1, c)
    }
  }
  return panel(v, 'Délices flutes')
}

function body(deck: number) {
  const top = deck - deckThickness
  relief('delices-hull', hull, 0, -0.72, 0, 1, 1.32, 1, wine)
  box((west + cabin) / 2, 0.1, 0, cabin - west, top - 0.1, 4.52, 0x3a4144)
  box((cabin + bow) / 2, 0.1, 0, bow - cabin, top - 0.1, 4.96, wine)
  box(west - 0.045, 0.5, 0, 0.09, deck - 0.65, 4.96, wine)
  for (const side of both) {
    for (let j = 0; j < 12; j++)
      box(cabin - bay * (j + 0.5), 0.52, side * 2.493, 1.17, 0.085, 0.13, milk)
    for (let j = 0; j <= 5; j++) {
      const x = cabin + bay * j
      box(x, 0.11, side * 2.49, 0.37, top - 0.11, 0.055, milk)
      relief(
        'delices-flutes',
        fluting,
        x,
        0.11,
        side * 2.517,
        1,
        top - 0.17,
        1,
        milk,
        side > 0 ? 0 : 180,
      )
    }
  }
  relief('delices-skin', () => skin(deck), 0, 0, 0, 1, 1, 1, 0xffffff)
  // A green hut stands on the stern, hut() in river/carrousel.ts.
  finish('timber', () => {
    for (let i = 0; i < 18; i++) {
      const z = (i - 8.5) * 0.25
      const back = -22 - Math.sqrt(2.4 ** 2 - z ** 2)
      box((back + west) / 2, 0.59, z, west - back, 0.035, 0.24, i % 3 ? 0x857862 : 0x948770)
    }
  })
  // The rudder post and its tiller stand behind it.
  drum(-23.95, 0.5, 0, 0.07, 0.85, 0x4a3a2c, 10)
  beam(-23.95, 1.32, 0, -23.35, 1.4, 0.2, 0.05, 0.06, 0x6b553b)
}

function ropeLine(all: number[][], sag: number): Span[] {
  return all.flatMap((run) =>
    run.slice(1).map((end, i) => {
      const pitch = end - run[i]
      return { curve: cord(pitch * sag, pitch), center: run[i] + pitch / 2 }
    }),
  )
}
const cords = (spans: Span[], heights: number[], radius: number) => {
  const g = mergeGeometries(
    spans.flatMap(({ curve, center }) =>
      heights.map((y) => new T.TubeGeometry(curve, netChords, radius, 5, false).translate(center, y, 0)),
    ),
  )
  g.name = 'Délices cords'
  return g
}
const rail = 1.16
const net = 0.72
function rails(deck: number) {
  for (const x of posts.flat()) box(x, deck, railing, 0.06, 1.2, 0.06, milk)
  // The second gangway has a post of its own beside the last one of the rail.
  box(9.87, deck, railing, 0.06, 1.2, 0.06, milk)
  const quay = ropeLine(posts, 0.04)
  relief('delices-cords', () => cords(quay, [rail, rail - net], 0.017), 0, deck, railing, 1, 1, 1, milk)
  relief('delices-net', () => meshGuard(quay, net, 12), 0, deck + rail - net, railing, 1, 1, 1, 0xe4dcc8)
  for (const x of riverPosts) box(x, deck, -railing, 0.06, 1.2, 0.06, milk)
  const ends = [riverPosts[0], riverPosts.at(-1)!]
  for (const x of ends) box(x, deck, 0, 0.06, 1.2, 0.06, milk)
  // The river side and both ends, in the frame of the river side.
  const plain = () => {
    const heights = [rail, 0.62]
    const g = mergeGeometries([
      cords(ropeLine([riverPosts], 0.045), heights, 0.015),
      ...ends.map((x) =>
        cords(ropeLine([[-railing, 0, railing]], 0.045), heights, 0.015)
          .rotateY(Math.PI / 2)
          .translate(x, 0, railing),
      ),
    ])
    g.name = 'Délices cords'
    return g
  }
  relief('delices-river-cords', plain, 0, deck, -railing, 1, 1, 1, milk)
}

// A73765X. A broad grey walk on two white beams, with three posts a side, one
// thick rope that sags between them and a fine net below it.
function gangway(key: number, x: number, X: number, deck: number, edge: (x: number) => number) {
  const start = 2.28,
    wide = 1.45,
    dz = edge(X) - start
  const long = Math.hypot(X - x, dz),
    rise = deck + 0.03 - 2.3
  const slope = Math.atan2(rise, long),
    run = Math.hypot(long, rise)
  group(x, 0, start, (-Math.atan2(X - x, dz) * 180) / Math.PI, () => {
    const level = (t: number) => deck + 0.03 - rise * t
    const plank = (dx: number, w: number, y: number, h: number, paint: number) =>
      box(dx, level(0.5) + y, long / 2, w, h, run, paint, 0, slope)
    plank(0, wide - 0.1, -0.05, 0.05, 0x8f8981)
    for (const s of both) plank(s * (wide / 2 - 0.045), 0.09, -0.13, 0.15, milk)
    // Battens against slipping.
    const n = Math.round(long / 0.32)
    for (let i = 1; i < n; i++)
      box(0, level(i / n) - 0.003, (long * i) / n, wide - 0.18, 0.016, 0.035, 0x77716a, 0, slope)
    box(0, 2.262, long - 0.02, wide, 0.05, 0.12, milk)
    const sides = () => {
      const curve = new T.QuadraticBezierCurve3(
        new T.Vector3(-long / 4, rise / 4, 0),
        new T.Vector3(0, -0.2, 0),
        new T.Vector3(long / 4, -rise / 4, 0),
      )
      return [1, 3].map((k) => ({ curve, center: (long * k) / 4, y: (rise * (2 - k)) / 4 }))
    }
    // Both halves lie on one line, so shift each to its own height.
    const placed = () =>
      sides().map(({ curve, center, y }) => {
        const c = curve.clone()
        for (const p of [c.v0, c.v1, c.v2]) p.y += y
        return { curve: c, center }
      })
    for (const s of both) {
      const u = s * (wide / 2 - 0.045)
      for (const t of [0, 0.5, 1])
        box(u, level(t) - 0.12, 0.03 + (long - 0.09) * t, 0.06, 1.14, 0.06, milk)
      const y = level(0.5) + 0.98
      relief('delices-gang-cords' + key, () => cords(placed(), [0], 0.02), u, y, 0, 1, 1, 1, milk, 90)
      relief(
        'delices-gang-net' + key,
        () => meshGuard(placed(), 0.9, 15),
        u,
        y - 0.9,
        0,
        1,
        1,
        1,
        0xe4dcc8,
        90,
      )
    }
  })
}

// A73765X. Low armchairs of pale cane: a wide leaning back of eight slats
// between two uprights, flat arms, a slatted seat and a rail near the floor.
export function caneChair() {
  const v: number[] = []
  const rod = (a: number[], b: number[], w: number, h = w) => {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const along = to.clone().sub(from)
    const m = new T.Matrix4()
    const z = along.clone().normalize()
    const x = new T.Vector3(0, 1, 0)
    if (Math.abs(z.y) > 0.8) x.set(1, 0, 0)
    x.cross(z).normalize()
    m.makeBasis(x, z.clone().cross(x), z).setPosition(from.add(to).multiplyScalar(0.5))
    const g = new T.BoxGeometry(w, h, along.length()).applyMatrix4(m).toNonIndexed()
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i += 3) {
      const n = new T.Vector3().fromBufferAttribute(normal, i)
      if (Math.abs(n.dot(z)) > 0.99) continue // the ends sit in the next rod
      for (let k = i; k < i + 3; k++) v.push(position.getX(k), position.getY(k), position.getZ(k))
    }
  }
  const lean = (y: number) => 0.21 + 0.2 * (y - 0.4)
  for (const s of both) {
    const z = 0.27 * s
    rod([0.17, 0, z], [lean(0.4), 0.4, z], 0.034)
    rod([lean(0.4), 0.4, z], [lean(1.1), 1.1, z], 0.034)
    rod([-0.25, 0, z], [-0.25, 0.66, z], 0.034)
    rod([-0.31, 0.665, z], [lean(0.7), 0.69, z], 0.062, 0.026)
    rod([-0.25, 0.41, z], [lean(0.4), 0.4, z], 0.03)
    rod([-0.25, 0.14, z], [0.19, 0.14, z], 0.022)
    // The inner stays of the back.
    rod([lean(0.45), 0.45, 0.1 * s], [lean(1.09), 1.09, 0.1 * s], 0.018)
  }
  for (let i = 0; i < 9; i++) {
    const y = 0.5 + i * 0.074
    rod([lean(y), y, -0.29], [lean(y), y, 0.29], 0.016, i === 8 ? 0.045 : 0.031)
  }
  for (let i = 0; i < 6; i++)
    rod([-0.24 + i * 0.085, 0.42, -0.27], [-0.24 + i * 0.085, 0.42, 0.27], 0.06, 0.018)
  rod([-0.25, 0.36, -0.27], [-0.25, 0.36, 0.27], 0.03)
  rod([-0.25, 0.16, -0.27], [-0.25, 0.16, 0.27], 0.02)
  const g = panel(v, 'Délices cane chair')
  g.userData.feet = both.flatMap((s) => [
    [0.17, 0, 0.27 * s],
    [-0.25, 0, 0.27 * s],
  ])
  return g
}
function caneTable() {
  const parts: T.BufferGeometry[] = []
  const add = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    parts.push(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z))
  for (const a of both) for (const b of both) add(0.036, 0.7, 0.036, 0.27 * a, 0, 0.27 * b)
  for (const s of both)
    for (const y of [0.18, 0.56, 0.64]) {
      add(0.54, 0.028, 0.024, 0, y, 0.27 * s)
      add(0.024, 0.028, 0.54, 0.27 * s, y, 0)
    }
  add(0.64, 0.03, 0.64, 0, 0.7, 0)
  const g = mergeGeometries(parts)
  g.name = 'Délices cane table'
  g.userData.feet = both.flatMap((a) => both.map((b) => [0.27 * a, 0, 0.27 * b]))
  return g
}
// A white cloth, a little creased where it falls over the edge.
function cloth() {
  const g = new T.PlaneGeometry(0.86, 0.86, 24, 24).rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const over = (a: number) => Math.max(0, Math.abs(a) - 0.335)
    const fall = Math.max(over(x), over(z))
    const wave = 0.012 * Math.sin(17 * (Math.abs(x) > Math.abs(z) ? z : x) + 2)
    const pull = (a: number) => Math.sign(a) * (Math.min(Math.abs(a), 0.342) + (over(a) > 0 ? wave : 0))
    p.setXYZ(i, pull(x), -fall * 1.9 + 0.001 * Math.sin(31 * x) * Math.sin(23 * z), pull(z))
  }
  g.computeVertexNormals()
  g.name = 'Délices cloth'
  return g
}

const cane = [0xb7a68a, 0xa99676, 0xc1b196, 0x9e8c6f]
// Parasols: the four of A73765X, then the two farther west of A73764X.
const shades = [13.2, 7.17, 3.79, 0.5, -2.4, -5.4]
const shadeRow = -1.7
// Tables along the quay side, between the gangways as they stand in A73765X.
const inner = [13, 9.0, 6.9, 4.05, 1.9, -0.6, -5.4, -7.6, -9.9, -12.2, -14.6]
const outer = [...shades, 10.1, -8, -10.4, -12.8, -15.2]

function seats(deck: number) {
  // Repeatable small disorder, so that no two tables are alike.
  const jog = (k: number) => {
    const s = Math.sin(k * 127.1) * 43758.5
    return 2 * (s - Math.floor(s)) - 1
  }
  function chair(x: number, z: number, facing: number, k: number) {
    if (x > 13.2 || x < -16.4) return
    relief('delices-cane-chair', caneChair, x, deck, z, 1, 1, 1, cane[k % 4], facing + 9 * jog(k))
  }
  function table(x: number, z: number, k: number, quay: boolean) {
    const turn = 5 * jog(k + 0.4)
    relief('delices-cane-table', caneTable, x, deck, z, 1, 1, 1, cane[(k + 1) % 4], turn)
    if (k % 3 !== 1) relief('delices-cloth', cloth, x, deck + 0.741, z, 1, 1, 1, 0xf3efe6, turn)
    // The chair's back is toward +x. The way down the middle stays clear.
    const near = 0.67
    chair(x + near, z + 0.09 * jog(k + 1), 0, 3 * k)
    chair(x - near, z + 0.09 * jog(k + 2), 180, 3 * k + 1)
    if (quay ? k % 5 !== 0 : k % 4 !== 2)
      chair(x + 0.12 * jog(k + 3), quay ? 2.0 : -2.02, quay ? 90 : -90, 3 * k + 2)
  }
  for (const [k, x] of outer.entries()) table(x, shadeRow + 0.3, k, false)
  for (const [k, x] of inner.entries()) table(x, 1.27, k + 20, true)
  for (const [j, x] of shades.entries()) {
    const rim = 1.93
    drum(x, deck, shadeRow, 0.017, rim + 0.459, 0x6b4a30, 8)
    drum(x, deck, shadeRow, 0.19, 0.06, 0x4c4a44, 16)
    relief('boat-parasol', canopy, x, deck + rim, shadeRow, 0.83, 0.86, 0.83, 0xe0bd73, j * 11)
  }
}

// A laid line: round, with a slight twist that catches the light.
type Point = readonly [number, number, number]
type Line = { points: Point[]; radius: number }
function laid({ points, radius }: Line) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    false,
    'centripetal',
  )
  const n = Math.min(160, Math.ceil(path.getLength() / (radius * 2.2)))
  const g = new T.TubeGeometry(path, n, radius, 6, false)
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const lay = 0.16 * radius * Math.sin((2 * Math.PI * (Math.floor(i / 7) + (i % 7) * 0.5)) / 3)
    position.setXYZ(
      i,
      position.getX(i) + normal.getX(i) * lay,
      position.getY(i) + normal.getY(i) * lay,
      position.getZ(i) + normal.getZ(i) * lay,
    )
  }
  g.computeVertexNormals()
  return g
}
const slack = (a: Point, b: Point, sag: number): Point[] =>
  Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
  })
const coil = ([x, y, z]: Point, r: number, thick: number, turns: number): Point[] =>
  Array.from({ length: 12 * turns + 1 }, (_, i) => {
    const a = (i * Math.PI) / 6
    const wide = r * (1 + 0.07 * Math.sin(1.7 * a))
    return [x + wide * Math.cos(a), y + (thick * 1.9 * i) / 12, z + wide * Math.sin(a)]
  })

// The lines of A73765X, from the box or the rail to two bollards and a block on
// the coping, with a coil round each.
function moorings(deck: number, edge: (x: number) => number) {
  const quay = 2.27
  const pale = 0xb5a27c,
    grey = 0x9d917d,
    heavy = 0x4f4c48
  // One draw for all the lines of a colour.
  const lines = new Map<number, Line[]>()
  const line = (points: Point[], radius: number, paint: number) =>
    lines.set(paint, [...(lines.get(paint) ?? []), { points, radius }])
  const bollard = (x: number, inland: number): Point => {
    const z = edge(x) + inland
    finish('zinc', () => {
      drum(x, quay - 0.01, z, 0.12, 0.05, 0x5c574f, 20)
      drum(x, quay, z, 0.075, 0.24, 0x5c574f, 20)
      drum(x, quay + 0.22, z, 0.125, 0.055, 0x676158, 20)
    })
    return [x, quay, z]
  }
  const [x1, , z1] = bollard(0.85, 0.42)
  // The same line goes out and back, round the neck of the bollard.
  line(
    [
      ...slack([5.1, deck + 0.06, 2.7], [x1 + 0.03, quay + 0.17, z1 - 0.09], 0.05),
      [x1 - 0.09, quay + 0.16, z1],
      ...slack([x1 + 0.03, quay + 0.13, z1 + 0.09], [5.17, deck + 0.05, 2.7], 0.08),
    ],
    0.011,
    pale,
  )
  const second = bollard(7.9, 0.45)
  line(
    [
      ...slack([11.3, deck - 0.08, 2.6], [second[0] + 0.21, quay + 0.045, second[2]], 0.13),
      ...coil([second[0], quay + 0.045, second[2]], 0.2, 0.017, 3),
    ],
    0.017,
    grey,
  )
  // A stone block takes the heavy cable, which runs on over the edge.
  const x = 4.55,
    z = edge(x) + 0.85
  finish('stone', () => box(x, quay - 0.02, z, 0.27, 0.36, 0.27, 0xb0a48f, 12))
  line(coil([x, quay + 0.2, z], 0.2, 0.02, 3), 0.02, heavy)
  line(
    [
      [6.75, deck + 0.05, 2.32],
      [6.75, deck + 0.32, 2.5],
      [6.74, deck + 0.27, 2.71],
      ...slack([6.68, deck - 0.05, 2.79], [4.95, quay + 0.05, edge(4.95) + 0.03], 0.04),
      [4.86, quay + 0.05, edge(4.86) + 0.3],
      [x + 0.2, quay + 0.07, z - 0.08],
    ],
    0.03,
    heavy,
  )
  line(slack([5.67, deck + 0.15, 2.7], [4.33, quay + 0.03, edge(4.33) + 0.05], 0.12), 0.016, grey)
  // From the block two turns of cable lie on the coping and drop to the ground.
  line(
    [
      [x - 0.1, quay + 0.2, z + 0.02],
      [x - 0.38, quay + 0.24, z + 0.1],
      [x - 0.75, quay + 0.17, z + 0.3],
      [x - 1.02, quay + 0.0, z + 0.5],
      [x - 1.1, 2.11, z + 0.62],
    ],
    0.035,
    heavy,
  )
  line(
    [
      [x - 0.12, quay + 0.07, z + 0.06],
      [x - 0.6, quay + 0.05, z + 0.16],
      [x - 1.25, quay + 0.11, z + 0.42],
      [x - 1.6, quay - 0.04, z + 0.68],
      [x - 1.66, 2.11, z + 0.8],
    ],
    0.024,
    heavy,
  )
  // Two fine strands hang over the first round light.
  line(
    [
      [5.36, deck - 0.02, 2.69],
      [5.39, deck - 0.12, 2.7],
      [5.385, 2.1, 2.69],
    ],
    0.007,
    pale,
  )
  line(
    [
      [5.37, deck - 0.02, 2.69],
      [5.41, deck - 0.12, 2.7],
      [5.425, 1.87, 2.69],
    ],
    0.007,
    pale,
  )
  for (const [paint, all] of lines)
    relief(
      'delices-line-' + paint,
      () => {
        const g = mergeGeometries(all.map(laid))
        g.name = 'Délices line'
        return g
      },
      0,
      0,
      0,
      1,
      1,
      1,
      paint,
    )
}

export function flowerBoat(deck: number, edge: (x: number) => number) {
  body(deck)
  rails(deck)
  seats(deck)
  const balls = Array.from({ length: 17 }, (_, k) => cabin + bay * (k - 11))
  for (const [a, b] of runs)
    flowerBoxes(a, b, deck + 0.03, planting, { trough: false, balls, quiet: true })
  flowerBoxes(west, bow - 0.02, deck + 0.03, -planting, { trough: false, balls, quiet: true })
  gangway(1, -3.8, -3.95, deck, edge)
  gangway(2, 10.78, 9.8, deck, edge)
  moorings(deck, edge)
}

// The back wall of Plumet's galleries. On the east it carried the marbles and
// mosaics of Class VII: tools/gallery_marble.py lifts them from A47109S to
// A47113, and A45594S and A45557S give their places. The west wall follows
// A45489. One bay runs along x with its window at 0. Fronts face +z.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { both } from '../../kit/kit.ts'
import { paintedForm } from '../../kit/paintings.ts'
import { fuse, painted, slab, turned, type V3 } from '../../kit/southKit.ts'
import { east, galleryStatues } from './towerSites.ts'
import { cloud, mix, shade } from './plumet.ts'
import { pitch as L } from './towerSites.ts'
import atlas from './galleryAtlas.json' with { type: 'json' }

export const surface = 'gallery marble'
export type Panel = keyof typeof atlas
const third = 2.95,
  side = (L - third) / 2
// Heights shared by every bay of the west: plinth, picture, transom, frieze and cornice.
const y0 = 0.1,
  y1 = 0.95,
  y2 = 4.22,
  y3 = 4.74,
  y4 = 5.02
const concrete = 0xb9b3a6,
  bronze = 0x37332d

// One rectangle of a photographed panel. The crop runs 0 to 1 across the
// panel, and a reversed pair turns it over.
export function tile(
  name: Panel,
  x: number,
  y: number,
  w: number,
  h: number,
  z = 0,
  [a, b]: [number, number] = [0, 1],
  [c, d]: [number, number] = [0, 1],
) {
  const [u, v, U, V] = atlas[name]
  const g = new T.PlaneGeometry(w, h).translate(x, y + h / 2, z)
  const uv = g.attributes.uv
  for (let i = 0; i < 4; i++) uv.setXY(i, u + U * (uv.getX(i) ? b : a), v + V * (uv.getY(i) ? d : c))
  return g
}
export function polished(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)
  g.name = surface
  return g
}

// The eastern wall was first drawn 10% too small, with the levels of the western one.
// Its parts keep those numbers and are moved here to the true levels, so that every
// window and moulding keeps its place in the photographed pictures.
const drawn = [y0, y1, y2, y3, y4]
const along = (v: number, from: readonly number[], to: readonly number[]) => {
  let k = 1
  while (k < from.length - 1 && v > from[k]) k++
  return to[k - 1] + ((v - from[k - 1]) * (to[k] - to[k - 1])) / (from[k] - from[k - 1])
}
const across = [-L / 2, -third / 2, third / 2, L / 2]
const wide = [-L / 2, -east.picture / 2, east.picture / 2, L / 2]
function raised<G extends T.BufferGeometry>(g: G, atPost = false) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    p.setX(i, atPost ? (x * (L - east.picture)) / (L - third) : along(x, across, wide))
    p.setY(i, along(p.getY(i), drawn, east.levels))
  }
  return g
}

export type Bay = 'women' | 'flowers' | 'door' | 'fans'
export type Pier = 'onyx' | 'drapery' | 'breche' | 'plain'
const flip: [number, number] = [1, 0]

// A slab of the pillars' own stone laid on its side: the plinth and the frieze are the
// same mottled red grey as the posts (A46158S). `from` picks the length of the scan.
function rosy(x: number, y: number, w: number, h: number, z: number, from: number, turn = false) {
  const g = tile('rose', x, y, w, h, z),
    [u, v, U, V] = atlas.rose,
    { uv } = g.attributes
  const long = 0.31,
    row = Math.min(1, h / 0.85)
  for (let i = 0; i < 4; i++) {
    const a = i % 2,
      b = i < 2 ? 1 : 0
    uv.setXY(i, u + U * row * (turn ? 1 - b : b), v + V * (from + long * (turn ? 1 - a : a)))
  }
  return g
}

// The window beside the first court (A46158S), a drawing in inlaid lines: two dark bars
// carry the eight-sided frame between a mottled panel above and one below; fans of fine
// lines close from the corners on the frame, small arcs sit in their notches, and a
// chevron points outward on each side. Read as shares of the half width from the middle
// and of the height from the top; both halves are alike.
const half = third / 2
const place = ([s, v]: [number, number]): [number, number] => [s * half, y2 - v * (y2 - y1)]
type Spot = [number, number]
const rays: { from: Spot; to: Spot[] }[] = [
  {
    from: [0.965, 0.012],
    to: [
      [0.5, 0.14],
      [0.53, 0.25],
      [0.55, 0.29],
      [0.57, 0.33],
      [0.59, 0.365],
      [0.62, 0.395],
      [0.67, 0.43],
    ],
  },
  {
    from: [0.985, 0.225],
    to: [
      [0.76, 0.275],
      [0.68, 0.385],
      [0.685, 0.41],
      [0.69, 0.435],
    ],
  },
  {
    from: [0.965, 0.988],
    to: [
      [0.5, 0.92],
      [0.53, 0.87],
      [0.55, 0.83],
      [0.57, 0.79],
      [0.59, 0.755],
      [0.62, 0.725],
      [0.67, 0.69],
    ],
  },
  {
    from: [0.985, 0.865],
    to: [
      [0.76, 0.835],
      [0.68, 0.735],
      [0.685, 0.71],
      [0.69, 0.685],
    ],
  },
]
const arcs: [number, number, number, number][] = [
  [0.52, 0.115, 0.1, 0],
  [0.8, 0.215, 0.085, 0.35],
  [0.68, 0.468, 0.12, 0],
  [0.68, 0.652, 0.12, 0],
  [0.8, 0.885, 0.085, -0.35],
  [0.52, 0.945, 0.1, 0],
]
function fanLines() {
  const parts: T.BufferGeometry[] = [],
    ink = 0x64594e
  const line = (a: [number, number], b: [number, number], w: number, paint = ink) =>
    parts.push(
      painted(
        new T.BoxGeometry(w, Math.hypot(b[0] - a[0], b[1] - a[1]) + w * 0.5, 0.004)
          .rotateZ(-Math.atan2(b[0] - a[0], b[1] - a[1]))
          .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0165),
        paint,
      ),
    )
  for (const s of both) {
    const at = (p: Spot): [number, number] => {
      const [x, y] = place(p)
      return [s * x, y]
    }
    for (const { from, to } of rays)
      to.forEach((end, k) => line(at(from), at(end), k && k < to.length - 1 ? 0.007 : 0.012))
    for (const k of [0, 1, 2])
      for (const v of [0.505 + 0.018 * k, 0.617 - 0.018 * k])
        line(at([0.66, v]), at([0.985 - 0.09 * k, 0.561]), k ? 0.009 : 0.014)
    for (const [u, v, r, lean] of arcs)
      for (const [k, w] of [
        [1, 0.022],
        [0.62, 0.012],
      ]) {
        const [x, y] = place([u, v])
        const spot = (i: number): [number, number] => {
          const a = (i / 10 - 0.5) * Math.PI + lean
          return [s * (x + 0.8 * k * r * Math.cos(a)), y + k * r * Math.sin(a)]
        }
        for (let i = 0; i < 10; i++) line(spot(i), spot(i + 1), w)
      }
    // The double bar, dark with a grey thread, and the line round the whole.
    parts.push(slab(s * 0.71, y1, 0.012, 0.075, y2 - y1, 0.014, 0x3b3631))
    parts.push(slab(s * 0.71, y1, 0.014, 0.022, y2 - y1, 0.014, 0x9d978b))
    parts.push(slab(s * (half - 0.015), y1, 0.012, 0.03, y2 - y1, 0.02, bronze))
  }
  parts.push(slab(0, y1, 0.012, third, 0.035, 0.022, bronze))
  return parts
}
// Pale marble under the lines, a little paler within the fans, and the mottled panels.
function fanGround() {
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    parts.push(tile('breche', s * 1.1, y1, 0.76, y2 - y1, 0.012, s < 0 ? [0, 1] : flip, [0.1, 0.9]))
    const [u, v, U, V] = atlas.breche
    for (const { from, to } of rays)
      for (let k = 0; k < to.length - 1; k++) {
        const spots = [from, to[k], to[k + 1]].map(place)
        const g = new T.PlaneGeometry(1, 1)
        const p = g.attributes.position,
          { uv } = g.attributes
        spots.push(spots[2])
        spots.forEach(([x, y], i) => {
          p.setXYZ(i, s * x, y, 0.0132)
          uv.setXY(i, u + U * (0.05 + 0.6 * (x / half)), v + V * (0.55 + 0.1 * (y - y1)))
        })
        const [a, b, c] = spots
        const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        g.setIndex(up * s > 0 ? [0, 1, 2] : [0, 2, 1])
        parts.push(g)
      }
  }
  // Read as patches of a hand's width, dark on pale.
  for (const [y, h] of [
    [y2 - 0.29 * (y2 - y1), 0.29 * (y2 - y1)],
    [y1, 0.17 * (y2 - y1)],
  ])
    parts.push(tile('rouge', 0, y, 1.4, h, 0.013, h > 0.7 ? [0.02, 0.48] : [0.5, 0.96], [0.02, 0.98]))
  return parts
}

export function eastPicture(kind: Bay) {
  const parts: T.BufferGeometry[] = []
  for (let k = -1; k <= 1; k++) {
    parts.push(
      // The slabs of the plinth are not matched: one of three is turned round, none mirrored.
      rosy((k * L) / 3, y0, L / 3, y1 - y0, 0.02, 0.02 + 0.32 * (k + 1), k < 0),
      rosy((k * L) / 3, y3, L / 3, y4 - y3, 0.02, 0.18 + 0.24 * (k + 1), k > 0),
    )
  }
  parts.push(tile(kind === 'flowers' ? 'veined' : 'white', 0, y2, third, y3 - y2, 0.02))
  if (kind === 'fans') parts.push(...fanGround())
  else if (kind !== 'door') parts.push(tile(kind, 0, y1, third, y2 - y1, 0.012))
  else {
    // Breccia opened like a book about the door.
    for (const i of both) {
      parts.push(
        tile(
          'breche',
          (i * third) / 4,
          3.42,
          third / 2,
          y2 - 3.42,
          0.012,
          i < 0 ? [0, 1] : flip,
          [0.75, 1],
        ),
      )
      parts.push(tile('breche', i * 1.09, y0, 0.77, 3.42 - y0, 0.026, i < 0 ? [0, 1] : flip, [0, 0.75]))
    }
  }
  return raised(polished(parts))
}

// The stone between two pictures, centred on a post.
export function eastPier(kind: Pier) {
  const h = y2 + (y3 - y2) - y1
  const parts: T.BufferGeometry[] = []
  const add = (
    name: Panel,
    x: number,
    w: number,
    turn: [number, number] = [0, 1],
    up: [number, number] = [0, 1],
  ) => parts.push(tile(name, x, y1, w, h, 0.016, turn, up))
  if (kind === 'onyx') {
    add('onyxLeft', -side + 0.63, 1.26)
    add('column', -0.13, 0.64)
    add('onyxRight', side - 0.755, 1.51)
  } else if (kind === 'drapery') {
    add('drapery', -side + 0.43, 0.86)
    add('drapery', -0.42, 0.85, flip)
    add('noir', 0.43, 0.85)
    add('noir', side - 0.425, 0.85, flip)
  } else if (kind === 'plain') {
    // Beside the first court the slabs are pale and quiet (A46158S).
    add('breche', -side + 0.57, 1.14, [0, 1], [0.05, 0.95])
    add('breche', 0, 1.13, flip, [0.95, 0.05])
    add('breche', side - 0.57, 1.14, flip, [0, 0.9])
  } else {
    // Bold black and white stone on either side of a pale strip, matched top
    // to bottom, as A45595S has it by post 13.
    const tall = h / 2
    for (const [x, w] of [
      [-0.43, 0.86],
      [side - 0.45, 0.9],
    ])
      for (let k = 0; k < 2; k++)
        parts.push(
          tile('antique', x, y1 + k * tall, w, tall, 0.016, x > 0 ? flip : [0, 1], k ? flip : [0, 1]),
        )
    add('breche', (-side - 0.86) / 2, side - 0.86)
    // The strip between them is almost white: one light of the transom's marble.
    for (let k = 0; k < 2; k++)
      parts.push(
        tile(
          'white',
          (side - 0.9) / 2,
          y1 + k * tall,
          side - 0.9,
          tall,
          0.016,
          [0.03, 0.21],
          k ? flip : [0, 1],
        ),
      )
  }
  return raised(polished(parts), true)
}

// The hall's end: the last pier and the thickness of the wall, seen across the
// court in A45557S. The hall lies towards x = side.
export function eastCorner(way: 1 | -1) {
  const out = 0.4,
    parts: T.BufferGeometry[] = []
  const strip = (name: Panel, a: number, b: number, y: number, Y: number, z = 0.016) =>
    parts.push(tile(name, (way * (a + b)) / 2, y, b - a, Y - y, z, way > 0 ? [0, 1] : flip))
  strip('breche', -out, 0.03, y1, y3)
  strip('breche', 0.03, 0.87, y1, y3)
  strip('breche', 0.87, side, y1, y3)
  parts.push(rosy((-way * out) / 2, y0, out, y1 - y0, 0.02, 0.4))
  parts.push(rosy((-way * out) / 2, y3, out, y4 - y3, 0.02, 0.6))
  const edge = tile('breche', 0.1, y0, 0.24, y4 - y0).rotateY((-way * Math.PI) / 2)
  parts.push(edge.translate(-way * out, 0, 0))
  return raised(polished(parts), true)
}
export const eastCornerBack = (way: 1 | -1) =>
  raised(slab(-way * 0.2, y0, -0.1, 0.39, 5.1, 0.2, 0x57463c), true)

const frame = (
  points: [number, number][],
  hole: [number, number][],
  depth: number,
  z: number,
  paint: number,
) => {
  const q = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  q.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y)).reverse()))
  // Cast cement has no razor edges: 7 mm are taken off each arris in front.
  // An opening that runs down to the floor meets the outline, which a bevel would fill.
  const low = (line: [number, number][]) => Math.min(...line.map(([, y]) => y))
  const r = low(hole) > low(points) + 0.02 ? 0.007 : 0
  const g = new T.ExtrudeGeometry(q, {
    depth: depth - r,
    bevelEnabled: r > 0,
    bevelThickness: r,
    bevelSize: r,
    bevelOffset: -r,
    bevelSegments: 1,
  })
  return painted(g.translate(0, 0, z), paint)
}
// Eight sides, the upright ones very short.
const eight = (w: number, h: number, flat: number, y = 0): [number, number][] => [
  [-flat, y + h],
  [flat, y + h],
  [w, y + 0.08],
  [w, y - 0.08],
  [flat, y - h],
  [-flat, y - h],
  [-w, y - 0.08],
  [-w, y + 0.08],
]
export const windowHeight = {
  fans: y2 - 0.561 * (y2 - y1),
  women: y2 - 0.368 * (y2 - y1),
  flowers: y2 - 0.512 * (y2 - y1),
  west: 2.42,
}

function lattice(y: number, z: number, paint: number, k = 1) {
  // Leading read from A47109S: a large pane inside a border of small ones.
  const bar = (x: number, Y: number, w: number, h: number) =>
    slab(k * x, y + Y - h / 2, z, k * w, h, 0.035, paint)
  return [
    ...both.flatMap((i) => [
      bar(i * 0.51, 0, 0.035, 1.34),
      bar(i * 0.25, 0, 0.035, 1.34),
      bar(0, i * 0.425, 1.12, 0.035),
      bar(0, i * 0.55, 0.035, 0.25),
      bar(i * 0.6, i * 0.22, 0.18, 0.035),
      bar(i * 0.6, -i * 0.22, 0.18, 0.035),
      bar(i * 0.38, 0, 0.24, 0.035),
    ]),
  ]
}
const sashGlass = (w: number, h: number, flat: number, y: number, z: number) => {
  const g = new T.ShapeGeometry(new T.Shape(eight(w, h, flat, y).map(([x, Y]) => new T.Vector2(x, Y))))
  return painted(g.translate(0, 0, z), (x, Y) => mix(0x14191c, 0x59626a, 0.5 + 0.55 * (Y - y) + 0.2 * x))
}
export function eastWindow(kind: 'women' | 'flowers' | 'fans') {
  const y = windowHeight[kind]
  return raised(
    fuse(
      frame(eight(1, 0.965, 0.79, y), eight(0.8, 0.78, 0.62, y), 0.11, 0.012, concrete),
      frame(eight(0.82, 0.8, 0.635, y), eight(0.75, 0.72, 0.575, y), 0.06, 0.012, shade(concrete, 0.88)),
      frame(eight(0.77, 0.74, 0.59, y), eight(0.7, 0.67, 0.535, y), 0.035, 0.012, shade(concrete, 0.95)),
      ...lattice(y, 0.034, 0xbdb7aa),
      ...transom(),
      ...(kind === 'fans' ? fanLines() : []),
    ),
  )
}
export const eastPane = (y: number) => {
  const g = raised(fuse(sashGlass(0.72, 0.69, 0.55, y, 0.017)))
  g.name = 'glazed window, gallery'
  return g
}
function transom() {
  const parts = [
    slab(0, y2 - 0.025, 0.04, third + 0.05, 0.05, 0.07, bronze),
    slab(0, y3 - 0.02, 0.04, third + 0.05, 0.04, 0.07, bronze),
  ]
  for (let i = -2; i <= 2; i++)
    parts.push(slab((i * third) / 4, y2, 0.04, 0.036, y3 - y2, 0.045, bronze))
  return parts
}

// Doorway of A45594S and A45557S: canted head, grey leaf with small panes and
// a light above a row of balusters.
const canted = (w: number, top: number, cut: number): [number, number][] => [
  [-w, 0.1],
  [-w, top - cut],
  [-w + 0.24, top],
  [w - 0.24, top],
  [w, top - cut],
  [w, 0.1],
]
// A thin dark line inlaid round the door: a festoon of six scallops with folds
// hanging from it, and down each side a cord that ends in a tall urn (A45557S).
function festoon() {
  const parts: T.BufferGeometry[] = [],
    ink = 0x4c4038,
    z = 0.034
  const line = (points: [number, number][], w = 0.022) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [X, Y] = points[i],
        l = Math.hypot(X - x, Y - y)
      parts.push(
        painted(
          new T.BoxGeometry(w, l + w * 0.6, 0.006)
            .rotateZ(-Math.atan2(X - x, Y - y))
            .translate((x + X) / 2, (y + Y) / 2, z),
          ink,
        ),
      )
    }
  }
  const n = 5,
    half = 1.2,
    w = (2 * half) / n,
    top = 4.02
  for (let k = 0; k < n; k++) {
    const x = -half + k * w
    line(
      Array.from({ length: 9 }, (_, i) => [x + (w * i) / 8, top - 0.13 * Math.sin((i / 8) * Math.PI)]),
    )
    if (!k) continue
    const drop = 0.36 + 0.07 * (k % 2)
    for (const s of [-0.03, 0.012, 0.045])
      line(
        [
          [x + s, top - 0.02],
          [x + s * 1.5, top - drop * 0.55],
          [x + s * 1.2, top - drop + Math.abs(s) * 2],
        ],
        0.014,
      )
  }
  for (const s of both) {
    line([
      [s * half, top],
      [s * (half + 0.035), top - 0.07],
      [s * (half + 0.03), top - 0.3],
      [s * half, top - 0.42],
      [s * half, 1.92],
    ])
    const urn: [number, number][] = [
      [0.03, 1.92],
      [0.055, 1.9],
      [0.035, 1.84],
      [0.075, 1.74],
      [0.07, 1.6],
      [0.035, 1.42],
      [0.06, 1.38],
    ]
    for (const t of both) line(urn.map(([x, y]) => [s * half + t * x, y]))
    line([
      [s * half - 0.06, 1.38],
      [s * half + 0.06, 1.38],
    ])
  }
  return parts
}
export function eastDoor() {
  const grey = 0x6d6f6c
  const parts = [
    ...festoon(),
    frame(canted(0.86, 3.5, 0.75), canted(0.7, 3.36, 0.75), 0.12, 0.01, concrete),
    frame(canted(0.72, 3.38, 0.75), canted(0.64, 3.3, 0.75), 0.07, 0.01, shade(concrete, 0.8)),
    slab(0, 2.62, 0.05, 1.3, 0.09, 0.09, grey),
    slab(0, 2.86, 0.05, 1.3, 0.06, 0.07, grey),
    slab(0, 0.1, 0.045, 1.28, 0.95, 0.05, grey),
    slab(0, 0.1, 0.1, 1.7, 0.04, 0.3, 0xa39c8f),
    ...transom(),
  ]
  for (let i = -3; i <= 3; i++) parts.push(slab(i * 0.17, 2.7, 0.05, 0.04, 0.18, 0.04, grey))
  for (const i of both) {
    parts.push(
      slab(i * 0.6, 0.1, 0.05, 0.09, 2.55, 0.06, grey),
      slab(i * 0.05, 0.1, 0.05, 0.09, 2.55, 0.06, grey),
    )
    parts.push(slab(i * 0.32, 0.25, 0.075, 0.36, 0.62, 0.02, shade(grey, 1.12)))
    parts.push(slab(i * 0.1, 1.12, 0.12, 0.025, 0.24, 0.04, 0xb39a62))
    for (let k = 0; k < 5; k++)
      parts.push(slab(i * 0.33, 1.05 + k * 0.38, 0.05, 0.48, 0.035, 0.05, grey))
    for (const x of [0.24, 0.41]) parts.push(slab(i * x, 1.05, 0.05, 0.028, 1.55, 0.045, grey))
  }
  return raised(fuse(...parts))
}
export function eastDoorGlass() {
  const g = fuse(
    slab(0, 0.95, 0.016, 1.28, 1.7, 0.02, (x, y) => mix(0x12171a, 0x4d565b, (y - 1) / 2 + 0.2 * x)),
    slab(0, 2.6, 0.016, 0.98, 0.72, 0.02, 0x2b3337),
  )
  raised(g)
  g.name = 'glazed window, gallery door'
  return g
}

// Mouldings, joints and backing common to the bays of the long wall.
export function eastTrim() {
  const parts = [
    slab(0, y0, -0.1, L, 5.1, 0.2, 0x57463c),
    slab(0, y1 - 0.012, 0.022, L, 0.024, 0.02, 0x4a3a33),
    slab(0, y4, 0.03, L, 0.06, 0.1, 0xd9d3c6),
    slab(0, y4 + 0.06, 0.06, L, 0.12, 0.2, 0xebe6da),
  ]
  for (const i of both)
    parts.push(
      slab(i * (third / 2), y0, 0.02, 0.018, y3 - y0, 0.02, 0x3c322c),
      slab(i * (L / 2 - 0.004), y0, 0.022, 0.014, y4 - y0, 0.02, 0x3c322c),
    )
  return raised(fuse(...parts))
}

// Pedestal of one block, measured against the slabs of the wall in A47113.
export function plinth() {
  const { width: w, height: plinthHigh } = galleryStatues
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 4; k++)
    parts.push(
      tile(
        'antique',
        0,
        0.05,
        w,
        plinthHigh - 0.05,
        w / 2,
        k % 2 ? flip : [0, 1],
        k % 2 ? [0.93, 0] : [0, 0.93],
      ).rotateY((k * Math.PI) / 2),
    )
  parts.push(tile('antique', 0, -w / 2, w, w, plinthHigh, [0, 1], [0.4, 0.8]).rotateX(-Math.PI / 2))
  return polished(parts)
}

// One face of a post, from its foot and height, the part of the picture it
// shows across, and the metres of stone it shows from the floor up.
function slabFace(
  name: string,
  k: number,
  z: number,
  y: number,
  w: number,
  across: [number, number],
  up: [number, number],
  h = Math.abs(up[1] - up[0]),
) {
  const g = new T.PlaneGeometry(w - 0.01, h).translate(0, y + h / 2, w / 2).rotateY((k * Math.PI) / 2)
  const uv = g.attributes.uv
  for (let q = 0; q < 4; q++)
    uv.setXY(
      q,
      across[0] + (across[1] - across[0]) * uv.getX(q),
      // Half a pixel in from each end, so that no neighbour shows.
      (up[0] + (up[1] - up[0]) * (0.004 + 0.992 * uv.getY(q))) / 4.64,
    )
  paintedForm(name, g.translate(0, 0, z), 0xb9b5ad, 'polished')
  // A worn arris 5 mm across. The normal turns over it, so it catches a line of light.
  const r = 0.005,
    a = new T.PlaneGeometry(1, h),
    at = a.attributes.position,
    n = a.attributes.normal,
    t = a.attributes.uv
  for (let q = 0; q < 4; q++) {
    const far = at.getX(q) > 0
    at.setXYZ(q, w / 2 - (far ? 0 : r), y + h / 2 + at.getY(q), w / 2 - (far ? r : 0))
    n.setXYZ(q, far ? 1 : 0, 0, far ? 0 : 1)
    t.setXY(
      q,
      across[0] + (across[1] - across[0]) * (far ? 1 : 0.98),
      uv.getY(at.getY(q) > y + h / 2 ? 0 : 2),
    )
  }
  paintedForm(name, a.rotateY((k * Math.PI) / 2).translate(0, 0, z), 0xb9b5ad, 'polished')
}

// Square posts of the eastern gallery: a slim shaft on a block a little wider,
// A45595S. Each length between two bands is its own stone. The plates show one
// face well, so the others turn it over, upside down, or trade its short slabs.
export function redPost(z: number, i: number) {
  for (let k = 0; k < 4; k++) {
    const across: [number, number] = (k + i) % 2 ? [0.97, 0.03] : [0.03, 0.97]
    const down = (k + i) % 4 > 1
    const up = (a: number, b: number): [number, number] => (down ? [b, a] : [a, b])
    const [first, second] = (k + (i >> 1)) % 2 ? [0.95, 0] : [0, 0.95]
    const { bands, neck, head, foot, shaft } = east.post,
      [a, b, c] = bands
    const face = (y: number, Y: number, w: number, stone: [number, number]) =>
      slabFace('gallery-posts-east', k, z, y, w, across, stone, Y - y)
    face(0.1, a, foot, up(first, first + 0.95))
    face(a, b, shaft, up(second, second + 0.95))
    face(b, c, shaft, up(1.9, 3.7))
    face(c, neck, shaft, up(3.7, 4.64))
    face(neck, head, 0.41, [3.9, 4.04])
  }
}

// The western posts are of grey marble in four lengths, each its own slab. The
// picture holds three faces of A45489 side by side. A slab stays at the height
// it was photographed at, because the clouds gather at the head of every post.
export function greyPost(z: number, i: number) {
  for (let k = 0; k < 4; k++) {
    // The three southern faces seen in A45489 keep their own stone: posts 6 and
    // 5 on the path, and the one behind post 6 in the court.
    const from = (k + i + (z ? 1 : 0)) % 3,
      over = (k + ((i + 1) >> 1)) % 2 > 0
    const u = (t: number) => (from + t) / 3
    const across: [number, number] = over ? [u(0.98), u(0.02)] : [u(0.02), u(0.98)]
    slabFace('gallery-posts', k, z, 0.1, 0.42, across, [0, 0.85])
    slabFace('gallery-posts', k, z, 0.95, 0.42, across, [0.85, 1.85])
    slabFace('gallery-posts', k, z, 1.95, 0.42, across, [1.85, 3.7])
    slabFace('gallery-posts', k, z, 3.8, 0.42, across, [3.7, 4.64])
    slabFace('gallery-posts', k, z, 4.72, 0.47, across, [3.9, 4.04])
  }
}
export function postBands(kind: 'west' | 'east') {
  const dark = kind === 'west' ? 0x2c3034 : 0x2b2322
  if (kind === 'east') {
    const { bands, neck, head, foot, shaft } = east.post
    return fuse(
      ...bands.map((y, k) => {
        const w = (k ? shaft : foot) + 0.012
        return slab(0, y - 0.02, 0, w, 0.04, w, dark)
      }),
      slab(0, neck - 0.02, 0, shaft + 0.025, 0.03, shaft + 0.025, dark),
      slab(0, neck, 0, 0.403, head - neck, 0.403, 0x4a2f2a),
    )
  }
  return fuse(
    ...[0.95, 1.95, 3.8].map((y) => slab(0, y - 0.017, 0, 0.434, 0.034, 0.434, dark)),
    slab(0, 4.69, 0, 0.442, 0.03, 0.442, dark),
    slab(0, 4.72, 0, 0.46, 0.14, 0.46, 0xc9c7c0),
  )
}

// The west wall, from A45488 and A45489: tan render over a pale dado, and in
// each bay a doorcase of streaked marble under four clear lights, with
// a deep eight-sided window or a canted doorway with pale leaves.
export type WestKind = 'window' | 'door'
const dadoTop = 1.62,
  grey = 0xa3a5a6
const westHole = (kind: WestKind, k = 1): [number, number][] =>
  kind === 'window'
    ? eight(k, 0.93 - (1 - k), 0.72 - 0.6 * (1 - k), windowHeight.west)
    : wideCant(1.02 * k, 3.42 - (1 - k) * 0.9)
const wideCant = (w: number, top: number): [number, number][] => [
  [-w, y0],
  [-w, top - 0.66],
  [-w + 0.27, top],
  [w - 0.27, top],
  [w, top - 0.66],
  [w, y0],
]
const westBox = {
  window: [1.0, windowHeight.west - 0.93, windowHeight.west + 0.93],
  door: [1.02, y0, 3.42],
}
export function westWall(kind: WestKind) {
  // Where the sun reaches it, just above the dado, the render gives back 0.6 to 0.8 of the
  // dado's light (A45488, A45489). It is a pale tan. Only the shade of the roof turns it brown.
  const tan = (x: number, y: number) =>
    mix(0xa39686, 0xb4a797, 0.7 * cloud(x * 1.3, y * 1.1) + 0.3 * cloud(x * 5.1 + 7, y * 3.7))
  const dado = (x: number, y: number) => mix(0xe6dece, 0xf3ecdf, cloud(x * 1.5 + 4, y * 1.4))
  const w = (L - third) / 2,
    face = third / 2,
    [reach, low, high] = westBox[kind]
  const parts = [slab(0, 5.02, 0, L, 0.18, 0.1, 0xe9e4d9)]
  for (const i of both) {
    const x = i * (face + w / 2)
    parts.push(
      slab(x, y0, -0.02, w, dadoTop - y0, 0.06, dado),
      slab(x, dadoTop, -0.02, w, 5.02 - dadoTop, 0.045, tan),
      slab(x, y0, 0.014, w, 0.09, 0.02, 0xbdb4a4),
      // The raised edge of the doorcase.
      slab(i * (face + 0.02), y0, 0.02, 0.04, y3 + 0.12 - y0, 0.07, 0xd9cfbf),
      // Backing of the marble beside the opening.
      slab((i * (face + reach)) / 2, y0, -0.1, face - reach, y2 - y0, 0.24, 0xd9d3c7),
    )
  }
  parts.push(
    slab(0, y3 + 0.03, -0.02, third, 5.02 - y3 - 0.03, 0.05, tan),
    slab(0, y3 + 0.07, 0.02, third, 0.04, 0.07, 0xd9cfbf),
    slab(0, high, -0.1, 2 * reach, y3 - high, 0.24, 0xd9d3c7),
  )
  if (kind === 'window') parts.push(slab(0, y0, -0.1, 2 * reach, low - y0, 0.24, 0xd9d3c7))
  // A flat grey band round the opening, then a deep reveal.
  parts.push(frame(westHole(kind), westHole(kind, 0.86), 0.07, 0.012, grey))
  parts.push(frame(westHole(kind, 0.9), westHole(kind, 0.8), 0.24, -0.2, shade(grey, 0.86)))
  const z = -0.17
  if (kind === 'window') {
    // Small panes border a large one, as in the windows of the other side.
    const y = windowHeight.west,
      pale = 0xc9c9c4
    for (const i of both) {
      parts.push(
        slab(i * 0.36, y - 0.72, z, 0.03, 1.44, 0.03, pale),
        slab(i * 0.2, y + 0.42, z, 0.026, 0.3, 0.03, pale),
      )
      parts.push(
        slab(i * 0.2, y - 0.72, z, 0.026, 0.3, 0.03, pale),
        slab(0, y + i * 0.42, z, 1.3, 0.03, 0.03, pale),
      )
      for (const v of [-0.2, 0, 0.2])
        parts.push(slab(i * 0.54, y + v - 0.013, z, 0.34, 0.026, 0.03, pale))
    }
  } else parts.push(...westLeaves(z))
  return fuse(...parts, ...transom())
}
function westLeaves(z: number) {
  const pale = 0xe4e0d6,
    parts = [
      slab(0, y0, 0.02, 2.1, 0.06, 0.4, 0xcfc6b5),
      slab(0, 2.3, z, 1.62, 0.13, 0.07, pale),
      slab(0, 2.68, z, 1.6, 0.035, 0.05, pale),
      slab(0, 3.12, z, 1.3, 0.07, 0.05, pale),
    ]
  for (let i = -2; i <= 2; i++) parts.push(slab(i * 0.26, 2.43, z, 0.03, 0.26, 0.04, pale))
  for (const i of both) {
    const c = i * 0.4
    parts.push(
      slab(i * 0.76, y0, z, 0.09, 2.2, 0.06, pale),
      slab(i * 0.055, y0, z, 0.1, 2.2, 0.06, pale),
      slab(c, 2.18, z, 0.8, 0.12, 0.06, pale),
      slab(c, y0 + 0.05, z, 0.78, 0.68, 0.05, pale),
      slab(c, y0 + 0.17, z + 0.03, 0.5, 0.44, 0.014, shade(pale, 0.95)),
      slab(i * 0.11, 1.12, z + 0.06, 0.025, 0.2, 0.04, 0xb39a62),
    )
    for (const x of [0.29, 0.52]) parts.push(slab(i * x, 0.83, z, 0.026, 1.36, 0.045, pale))
    for (const y of [0.98, 1.4, 1.82, 2.04]) parts.push(slab(c, y, z, 0.66, 0.03, 0.045, pale))
  }
  return parts
}
export function westGlass(kind: WestKind) {
  const y = windowHeight.west
  const tone = (x: number, Y: number) => mix(0x14191c, 0x59626a, 0.35 + 0.35 * (Y - 1.5) + 0.2 * x)
  const g = fuse(
    kind === 'window'
      ? slab(0, y - 0.78, -0.196, 1.62, 1.56, 0.008, tone)
      : slab(0, y0, -0.196, 1.64, 3.1, 0.008, tone),
  )
  g.name = 'glazed window, gallery west'
  return g
}
export function westMarble(kind: WestKind) {
  // Slabs of streaked marble run up the doorcase and pass round the opening.
  const [reach, low, high] = westBox[kind],
    n = 6,
    step = third / n
  const parts: T.BufferGeometry[] = []
  const strip = (x: number, y: number, w: number, h: number, i: number) => {
    // The grain is drawn out upward, as the plate shows it.
    const v = i * 0.09 + 0.03 * y
    parts.push(tile('grey', x, y, w, h, 0.027, i % 2 ? flip : [0, 1], [v, v + 0.08 * h]))
  }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * third,
      a = x - step / 2,
      b = x + step / 2
    strip(x, high, step, y2 - high, i)
    if (kind === 'window') strip(x, y0, step, low - y0, i)
    // Between those heights only the ends of the outer slabs are seen.
    const from = i < n / 2 ? a : Math.max(a, reach),
      to = i < n / 2 ? Math.min(b, -reach) : b
    if (to - from > 0.02) {
      const bottom = kind === 'window' ? low : y0
      strip((from + to) / 2, bottom, to - from, high - bottom, i)
    }
  }
  // The corners which the canted frame cuts off, drawn on from the slab above.
  const cants: [number, number, number, number][] =
    kind === 'window'
      ? [
          [0.72, high, reach, windowHeight.west + 0.08],
          [0.72, low, reach, windowHeight.west - 0.08],
        ]
      : [[0.75, high, reach, high - 0.66]]
  const [u, v, U, V] = atlas.grey
  for (const side of both)
    for (const [x0, y0, x1, y1] of cants) {
      const g = new T.BufferGeometry(),
        i = side > 0 ? 4 : 1
      const points = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
      ]
      const up = y1 > y0 === side > 0
      if (!up) points.reverse()
      const at = i * 0.09 + 0.03 * high
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          points.flatMap(([x, y]) => [side * x, y, 0.027]),
          3,
        ),
      )
      g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(
          points.flatMap(([x, y]) => [
            u + U * Math.min(1, (x - step) / step),
            v + V * (at + 0.08 * (y - high) + 0.12),
          ]),
          2,
        ),
      )
      g.setIndex([0, 1, 2])
      parts.push(g)
    }
  for (let i = 0; i < 4; i++)
    parts.push(
      tile('grey', ((i - 1.5) * third) / 4, y2, third / 4, y3 - y2, 0.022, i % 2 ? flip : [0, 1], [
        0.1 + 0.2 * i,
        0.2 + 0.2 * i,
      ]),
    )
  return polished(parts)
}
// Cast downpipe, 7 cm across, clipped to the face of its post. It bends out
// under the soffit to the gutter (A45557S, A45595S). Post faces stand at z = 0.
export function downpipe(side: 'west' | 'east' = 'west') {
  const dark = 0x4b4f52,
    r = 0.036
  const parts = [
    turned(
      [
        [r, 0.1],
        [r, 4.62],
        [0, 4.62],
      ],
      10,
      dark,
    ),
  ]
  for (const y of [0.16, 1.3, 2.32, 3.9])
    parts.push(
      turned(
        [
          [0, y - 0.05],
          [r + 0.012, y - 0.05],
          [r + 0.012, y + 0.05],
          [0, y + 0.05],
        ],
        10,
        dark,
      ),
    )
  // Iron clips at the bands, longer than the pipe is wide.
  for (const y of [1.05, 2, 3.8]) parts.push(slab(0, y - 0.018, -0.02, 0.15, 0.036, 0.13, dark))
  const bend: V3[] = [
    [0, 4.6, 0],
    [0, 4.74, 0.01],
    [0, 4.83, 0.07],
    [0, 4.87, 0.2],
    [0, 4.89, 0.42],
    [0, 4.93, 0.55],
    [0, 5.02, 0.59],
    [0, 5.1, 0.59],
  ]
  const curve = new T.CatmullRomCurve3(bend.map((p) => new T.Vector3(...p)))
  parts.push(painted(new T.TubeGeometry(curve, 24, r, 8), dark))
  const pipe = fuse(...parts)
  if (side === 'west') return pipe
  // The same pipe with its clips at the bands of the taller posts.
  const { bands, neck } = east.post,
    p = pipe.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setY(
      i,
      along(p.getY(i), [0.1, 1.05, 2, 3.8, 4.72, 5.1], [0.1, ...bands, neck, east.eave.soffit.y]),
    )
  return pipe
}

// Dark marble behind the niche of a plain court front: three slabs of the scan's own
// width, each turned over against the next.
export const nicheMarble = () =>
  polished(
    [-1, 0, 1].map((i) => tile('rose', (i * 1.04) / 3, 0.98, 1.04 / 3, 3.29, 0.01, i ? flip : [0, 1])),
  )

// The back wall of Plumet's galleries. On the east it carried the marbles and
// mosaics of Class VII: tools/gallery_marble.py lifts them from A47109S to
// A47113, and A45594S and A45557S give their places. The west wall follows
// A45489. One bay runs along x with its window at 0. Fronts face +z.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { both } from '../kit.ts'
import { ball, blend, fuse, limb, model, painted, slab, turned, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { pitch as L } from './towerSites.ts'
import atlas from './galleryAtlas.json' with { type: 'json' }

export const surface = 'gallery marble'
export type Panel = keyof typeof atlas
const third = 2.95,
  side = (L - third) / 2
// Heights shared by every bay: plinth, picture, transom, frieze and cornice.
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

export type Bay = 'women' | 'flowers' | 'door'
export type Pier = 'onyx' | 'drapery' | 'breche'
const flip: [number, number] = [1, 0]

export function eastPicture(kind: Bay) {
  const parts: T.BufferGeometry[] = []
  for (let k = -1; k <= 1; k++) {
    const turn: [number, number] = k ? flip : [0, 1]
    parts.push(
      tile('rouge', (k * L) / 3, y0, L / 3, y1 - y0, 0.02, turn),
      tile('frieze', (k * L) / 3, y3, L / 3, y4 - y3, 0.02, turn),
    )
  }
  parts.push(tile(kind === 'flowers' ? 'veined' : 'white', 0, y2, third, y3 - y2, 0.02))
  if (kind !== 'door') parts.push(tile(kind, 0, y1, third, y2 - y1, 0.012))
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
  return polished(parts)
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
    add('breche', (side - 0.9) / 2, side - 0.9, flip)
  }
  return polished(parts)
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
  strip('rouge', -out, 0, y0, y1, 0.02)
  strip('frieze', -out, 0, y3, y4, 0.02)
  const edge = tile('breche', 0.1, y0, 0.24, y4 - y0).rotateY((-way * Math.PI) / 2)
  parts.push(edge.translate(-way * out, 0, 0))
  return polished(parts)
}
export const eastCornerBack = (way: 1 | -1) => slab(-way * 0.2, y0, -0.1, 0.39, 5.1, 0.2, 0x57463c)

const frame = (
  points: [number, number][],
  hole: [number, number][],
  depth: number,
  z: number,
  paint: number,
) => {
  const q = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  q.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y)).reverse()))
  return painted(new T.ExtrudeGeometry(q, { depth, bevelEnabled: false }).translate(0, 0, z), paint)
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
export function eastWindow(kind: 'women' | 'flowers') {
  const y = windowHeight[kind]
  return fuse(
    frame(eight(1, 0.965, 0.79, y), eight(0.8, 0.78, 0.62, y), 0.11, 0.012, concrete),
    frame(eight(0.82, 0.8, 0.635, y), eight(0.75, 0.72, 0.575, y), 0.06, 0.012, shade(concrete, 0.88)),
    frame(eight(0.77, 0.74, 0.59, y), eight(0.7, 0.67, 0.535, y), 0.035, 0.012, shade(concrete, 0.95)),
    ...lattice(y, 0.034, 0xbdb7aa),
    ...transom(),
  )
}
export const eastPane = (y: number) => {
  const g = fuse(sashGlass(0.72, 0.69, 0.55, y, 0.017))
  g.name = 'glazed gallery window'
  return g
}
function transom() {
  const parts = [
    slab(0, y2 - 0.035, 0.05, third + 0.05, 0.07, 0.09, bronze),
    slab(0, y3 - 0.03, 0.05, third + 0.05, 0.05, 0.09, bronze),
  ]
  for (let i = -2; i <= 2; i++) parts.push(slab((i * third) / 4, y2, 0.04, 0.055, y3 - y2, 0.07, bronze))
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
export function eastDoor() {
  const grey = 0x6d6f6c
  const parts = [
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
  return fuse(...parts)
}
export function eastDoorGlass() {
  const g = fuse(
    slab(0, 0.95, 0.016, 1.28, 1.7, 0.02, (x, y) => mix(0x12171a, 0x4d565b, (y - 1) / 2 + 0.2 * x)),
    slab(0, 2.6, 0.016, 0.98, 0.72, 0.02, 0x2b3337),
  )
  g.name = 'glazed gallery door'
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
  return fuse(...parts)
}

// White figure with a basket on a low pillar, from A47113. The sculptor's name
// is not on the plate. 1.35 m high above its block.
export function basketGirl() {
  const field = blend(
    0.05,
    ball([0, 1.2, 0], 0.105, [0.88, 1.1, 0.95]),
    ball([0, 1.235, -0.015], 0.125, [1.08, 0.8, 1]),
    ball([-0.085, 1.17, -0.02], 0.05),
    ball([0.085, 1.17, -0.02], 0.05),
    limb([0, 1.0, -0.01], [0, 1.12, -0.01], 0.05),
    limb([-0.13, 0.97, -0.02], [0.13, 0.97, -0.02], 0.07),
    limb([0, 0.9, -0.03], [0, 0.1, -0.05], 0.15, 0.2),
    limb([-0.18, 0.93, -0.01], [-0.23, 0.66, 0.06], 0.055, 0.075),
    limb([0.18, 0.93, -0.01], [0.23, 0.66, 0.06], 0.055, 0.075),
    limb([-0.23, 0.66, 0.06], [-0.13, 0.62, 0.2], 0.06, 0.04),
    limb([0.23, 0.66, 0.06], [0.13, 0.62, 0.2], 0.06, 0.04),
  )
  const basket: ReturnType<typeof ball>[] = []
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      r = 0.17 * Math.sqrt(i / 17)
    basket.push(
      ball([r * 1.15 * Math.cos(a), 0.69 + 0.05 * (1 - i / 17), 0.17 + 0.6 * r * Math.sin(a)], 0.046),
    )
  }
  const white = (x: number, y: number, z: number) =>
    mix(0xd8d2c5, 0xf5f1e8, 0.6 + 2 * z + 0.2 * cloud(x * 9, y * 9))
  const folds = (x: number, y: number, z: number) =>
    field(x, y, z) +
    (y < 0.9 ? 0.009 * Math.sin(x * 62 + 3 * Math.sin(y * 3)) * Math.min(1, (0.9 - y) * 3) : 0)
  return fuse(
    model(folds, [-0.36, -0.02, -0.3], [0.36, 1.4, 0.32], 58, white),
    model(blend(0.018, ...basket), [-0.28, 0.56, 0], [0.28, 0.82, 0.34], 30, white),
    slab(0, 0, 0.17, 0.2, 0.56, 0.2, white),
    slab(0, 0.53, 0.17, 0.27, 0.05, 0.26, white),
    slab(0, -0.17, 0.02, 0.58, 0.18, 0.52, white),
  )
}
export function plinth() {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 4; k++)
    parts.push(tile('antique', 0, 0.1, 0.6, 1.3, 0.3, k % 2 ? flip : [0, 1]).rotateY((k * Math.PI) / 2))
  return polished(parts)
}
export const plinthTop = () => slab(0, 1.36, 0, 0.6, 0.045, 0.6, 0x1b1b1a)

export const eastPost = 0.33
// Square posts. A face is a crop of the photographed one, and each side turns
// it a different way. The nearest post of A45489 or A45594S gave the stone.
export function postStone(kind: 'west' | 'east', turn: boolean) {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 4; k++) {
    const name = kind === 'east' ? 'rose' : k % 2 ? 'greyside' : 'grey'
    const a: [number, number] = (k + +turn) % 2 ? flip : [0, 1]
    const b: [number, number] = k > 1 !== turn ? flip : [0, 1]
    const face = (y: number, h: number, crop: [number, number], w = 0.42) =>
      parts.push(tile(name, 0, y, w, h, w / 2, a, crop).rotateY((k * Math.PI) / 2))
    if (kind === 'east') {
      // A slim shaft on a block a little wider, A45595S.
      // Each length between two bands is its own stone.
      const turned = ([p, q]: [number, number]): [number, number] => (b[0] ? [q, p] : [p, q])
      face(0.1, 0.95, turned([0.62, 0.95]), 0.362)
      face(1.05, 0.95, turned([0.02, 0.35]), eastPost)
      face(2, 1.8, turned([0.35, 0.98]), eastPost)
      face(3.8, 0.94, turned([0.45, 0.13]), eastPost)
    } else {
      // The postcard shows the stone from the lowest band to the cap.
      face(0.95, 3.79, b)
      face(0.1, 0.85, [0.23, 0])
    }
    const cap = kind === 'east' ? 0.385 : 0.47
    parts.push(tile(name, 0, 4.72, cap, 0.14, cap / 2, a, [0.4, 0.43]).rotateY((k * Math.PI) / 2))
  }
  return polished(parts)
}
export function postBands(kind: 'west' | 'east') {
  const dark = kind === 'west' ? 0x2c3034 : 0x2b2322
  if (kind === 'east')
    return fuse(
      ...[1.05, 2, 3.8].map((y) =>
        slab(0, y - 0.02, 0, y < 1.5 ? 0.37 : 0.348, 0.04, y < 1.5 ? 0.37 : 0.348, dark),
      ),
      slab(0, 4.7, 0, 0.352, 0.03, 0.352, dark),
      slab(0, 4.72, 0, 0.378, 0.14, 0.378, 0x4a2f2a),
    )
  return fuse(
    ...[0.95, 1.95, 3.8].map((y) => slab(0, y - 0.017, 0, 0.434, 0.034, 0.434, dark)),
    slab(0, 4.69, 0, 0.442, 0.03, 0.442, dark),
    slab(0, 4.72, 0, 0.46, 0.14, 0.46, 0xc9c7c0),
  )
}

// West wall, A45489: red panels over a pale dado, and a tall marble doorcase
// with four lights above and an eight-sided window.
export function westWall() {
  const red = (x: number, y: number) => mix(0x7d5949, 0x946f5c, cloud(x * 1.7, y * 1.4))
  const parts = [
    slab(0, y0, -0.12, L, 5.1, 0.2, 0xd8d0c1),
    slab(0, y0, 0, L, 1.42, 0.05, 0xe9e2d4),
    slab(0, y0, 0.02, L, 0.09, 0.05, 0xbdb4a4),
    slab(0, 5.02, 0, L, 0.18, 0.1, 0xe9e4d9),
  ]
  for (const i of both) {
    parts.push(slab(i * 2.3, 1.55, -0.01, 1.44, 3.47, 0.03, red))
    parts.push(slab(i * (third / 2 + 0.05), y0, 0.02, 0.1, 4.92, 0.12, 0xece6da))
    parts.push(slab(i * (L / 2 - 0.09), y0, 0.03, 0.18, 4.92, 0.14, 0xe4ddcf))
    parts.push(slab(i * (L / 2 - 0.2), y0, 0.02, 0.05, 4.92, 0.1, 0xbfb6a7))
  }
  const y = windowHeight.west
  parts.push(
    frame(eight(0.78, 1.42, 0.5, y), eight(0.64, 1.27, 0.4, y), 0.1, 0.03, 0x9b9d9e),
    frame(eight(0.66, 1.29, 0.42, y), eight(0.56, 1.18, 0.34, y), 0.05, 0.03, 0x80868a),
  )
  for (const i of both) {
    parts.push(slab(i * 0.2, y - 1.18, 0.05, 0.03, 2.36, 0.03, 0xb9bbb8))
    for (let k = -2; k <= 2; k++)
      parts.push(slab(i * 0.29, y + k * 0.4, 0.05, 0.42, 0.028, 0.03, 0xb9bbb8))
  }
  return fuse(...parts, ...transom())
}
export function westGlass() {
  const g = fuse(sashGlass(0.58, 1.2, 0.36, windowHeight.west, 0.035))
  g.name = 'glazed gallery west'
  return g
}
export function westMarble() {
  // Strips of veined marble, book-matched up the doorcase.
  const n = 6
  return polished(
    Array.from({ length: n }, (_, i) =>
      tile('grey', ((i + 0.5) / n - 0.5) * third, y0, third / n, y2 - y0, 0.028, i % 2 ? flip : [0, 1], [
        i * 0.02,
        0.86 + i * 0.02,
      ]),
    ).concat(
      // Four lights of veined stone above the window, thin enough to glow.
      [0, 1, 2, 3].map((i) =>
        tile(
          'alabaster',
          ((i - 1.5) * third) / 4,
          y2,
          third / 4,
          y3 - y2,
          0.022,
          i % 2 ? flip : [0, 1],
          i > 1 ? flip : [0, 1],
        ),
      ),
    ),
  )
}
// Cast downpipe, 7 cm across, clipped to the face of its post. It bends out
// under the soffit to the gutter (A45557S, A45595S). Post faces stand at z = 0.
export function downpipe() {
  const dark = 0x25282b,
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
  return fuse(...parts)
}

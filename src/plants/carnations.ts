import * as T from 'three'
import { box, relief, both, finish, group } from '../kit/kit.ts'
import { picture } from '../kit/paintings.ts'

// Poiret's blue barge. A47155S and A47156S show the quay side, painted with
// carnations, and A45420S the river side. Each side has two windows, three
// together, and two more, evenly about the middle of the cabin. Sizes come
// from the camera solved in tools/carnations.py. Their heights are counted from
// the foot of the wall, which A45420S shows just above the water in June.
const milk = 0xf0ece2
const left = -15,
  foot = 0.58,
  head = 2.46,
  middle = -4.8
export const carnationDrop = 0.51
export const carnationSill = 1.05
export const carnationHead = 2.08
// Clear openings, from the bridge end of the quay side to the middle.
const half = [
  [2.27, 3.26],
  [-0.71, 0.3],
  [-4.14, -2.68],
]
export const carnationWindows = [
  ...half.map(([a, b]) => [2 * middle - b, 2 * middle - a]),
  [-5.39, -4.21],
  ...[...half].reverse(),
].sort((a, b) => a[0] - b[0]) as [number, number][]

// One frame goes round the three middle windows.
const frames = [
  carnationWindows[0],
  carnationWindows[1],
  [carnationWindows[2][0], carnationWindows[4][1]],
].concat(carnationWindows.slice(5))

// The picture holds the lattice of the flower boxes above the painted wall.
const wall = 376 / 418
function skin(right: number, boxes: number[][]) {
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    index: number[] = []
  function sheet(a: number, b: number, low: number, high: number, z: number, from: number, to: number) {
    for (const side of both) {
      const k = position.length / 3
      for (const [x, y, v] of [
        [a, low, from],
        [b, low, from],
        [b, high, to],
        [a, high, to],
      ]) {
        position.push(x, y, side * z)
        normal.push(0, 0, side)
        uv.push((x - left) / 20.3, v)
      }
      if (side > 0) index.push(k, k + 1, k + 2, k, k + 2, k + 3)
      else index.push(k, k + 2, k + 1, k, k + 3, k + 2)
    }
  }
  const paint = (a: number, b: number, low: number, high: number) => {
    const at = (y: number) => ((y - foot) / (head - foot)) * (wall - 0.002)
    sheet(a, b, low, high, 2.492, at(low), at(high))
  }
  paint(left, right, foot, carnationSill)
  paint(left, right, carnationHead, head)
  let x = left
  for (const [a, b] of [...frames, [right, right]]) {
    paint(x, a, carnationSill, carnationHead)
    x = b
  }
  // The end wall, behind the gallery round the stern.
  const k = position.length / 3
  for (const [z, y] of [
    [-2.4, foot],
    [2.4, foot],
    [2.4, head],
    [-2.4, head],
  ]) {
    position.push(left - 0.056, y, z)
    normal.push(-1, 0, 0)
    uv.push((z + 2.4) / 20.3, ((y - foot) / (head - foot)) * (wall - 0.002))
  }
  index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  for (const [a, b] of boxes) sheet(a, b, 2.575, 2.81, 2.677, wall + 0.004, 0.998)
  const g = new T.BufferGeometry()
  g.name = 'Carnation paint'
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return g.setIndex(index)
}

export function carnationFinish(base: T.MeshStandardMaterial) {
  const mat = base.clone()
  mat.map = picture('carnations', 0x6c7080)
  mat.color.setScalar(0.86)
  return mat
}

// The cabin side, 0.22 m thick, with the paint on its face.
export function carnationSides(right: number, boxes: number[][]) {
  // Gloss paint on joinery, not the plaster its pale colour suggests.
  finish('paint', () => group(0, -carnationDrop, 0, 0, () => sides(right, boxes)))
}
function sides(right: number, boxes: number[][]) {
  const span = right - left
  relief('carnation-skin', () => skin(right, boxes), 0, 0, 0, 1, 1, 1, 0xffffff)
  for (const s of both) {
    const z = s * 2.37
    box(left + span / 2, foot, z, span, carnationSill - foot, 0.22, milk)
    box(left + span / 2, carnationHead, z, span, head - carnationHead, 0.22, milk)
    // The white moulding under the flower boxes.
    box(left + span / 2, head - 0.01, s * 2.53, span, 0.06, 0.16, milk)
    box(left + span / 2, head + 0.05, s * 2.56, span, 0.06, 0.22, milk)
    let x = left
    for (const [a, b] of [...carnationWindows, [right, right]]) {
      box((x + a) / 2, carnationSill, z, a - x, carnationHead - carnationSill, 0.22, milk)
      x = b
      if (a === b) continue
      // Sash bars stand back in the opening, near its far side.
      for (const u of [a + 0.035, b - 0.035, a + (b - a) * 0.72])
        box(u, carnationSill, s * 2.29, 0.045, carnationHead - carnationSill, 0.04, milk)
      box((a + b) / 2, carnationSill, s * 2.29, b - a, 0.05, 0.04, milk)
      // A plain board closes the lowest third inside (A47155S).
      box((a + b) / 2, carnationSill, s * 2.272, b - a, 0.3, 0.02, 0xa98a5c)
    }
    for (const [a, b] of frames) {
      const mid = (a + b) / 2
      for (const u of [a - 0.02, b + 0.02])
        box(u, carnationSill - 0.03, s * 2.505, 0.085, carnationHead - carnationSill + 0.07, 0.06, milk)
      box(mid, carnationHead - 0.02, s * 2.505, b - a + 0.125, 0.075, 0.07, milk)
      box(mid, carnationSill - 0.055, s * 2.52, b - a + 0.16, 0.06, 0.12, milk)
    }
    for (const u of [-5.47, -4.175])
      box(u, carnationSill, s * 2.5, 0.12, carnationHead - carnationSill, 0.05, milk)
    // The middle pane tilts out from its head. Solved from A47155S, its foot
    // stands half a metre from the wall.
    const reach = 0.52,
      drop = 0.36,
      long = Math.hypot(reach, drop),
      tilt = -s * Math.atan2(reach, drop)
    const pane = (u: number, t: number, w: number, h: number, d: number, c: number) =>
      box(u, 2.05 - drop * t - h / 2, s * (2.5 + reach * t), w, h, d, c, 0, tilt)
    // A45420S has the next one open as well on the river side.
    for (const u of s > 0 ? [middle] : [middle, -6.19]) {
      pane(u, 0.5, 1.12, long, 0.012, 0xd3dadb)
      for (const t of [0.03, 0.97]) pane(u, t, 1.2, 0.05, 0.035, milk)
      for (const i of both) pane(u + i * 0.58, 0.5, 0.05, long, 0.035, milk)
    }
    // Blue shades on bent iron arms, from brackets on the moulding.
    for (const u of [-13.53, -10.6, -7.89, -6.33, -3.61, -1.95, 1, 3.93])
      relief('carnation-lamp', lamp, u, head + 0.09, s * 2.6, 1, 1, 1, 0x515c74, s > 0 ? 0 : 180)
  }
}

// One bent tube, its bracket and an open bell, in metres from the bracket.
function lamp() {
  const path = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.1, -0.03, 0.08],
      [0.2, 0.1, 0.18],
      [0.3, 0.29, 0.32],
      [0.41, 0.31, 0.45],
      [0.46, 0.2, 0.51],
      [0.47, 0.08, 0.52],
    ].map((p) => new T.Vector3(...(p as [number, number, number]))),
  )
  const parts = [
    new T.TubeGeometry(path, 18, 0.009, 5),
    new T.BoxGeometry(0.1, 0.07, 0.05),
    new T.LatheGeometry(
      [
        [0.017, 0.06],
        [0.024, 0.03],
        [0.058, 0.017],
        [0.084, -0.017],
        [0.097, -0.064],
        [0.091, -0.098],
        [0.08, -0.102],
        [0, -0.077],
      ]
        .map(([x, y]) => new T.Vector2(x, y))
        .reverse(),
      14,
    ).translate(0.47, 0, 0.52),
  ].map((g) => g.toNonIndexed())
  const g = new T.BufferGeometry()
  for (const key of ['position', 'normal', 'uv']) {
    const all = parts.flatMap((p) => Array.from(p.attributes[key].array))
    g.setAttribute(key, new T.Float32BufferAttribute(all, key === 'uv' ? 2 : 3))
  }
  return g
}

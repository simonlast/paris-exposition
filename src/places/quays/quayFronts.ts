import * as T from 'three'
import type { Put } from '../bridge/street'
import type { Finishes } from '../../kit/streetMaterials'
import { setLine } from '../../kit/signs/block.ts'
import { line, type Form, type Pt } from '../../kit/signs/pen.ts'
import { solid } from '../../kit/signs/solid.ts'

// Two shops as they faced the river, read from the postcard of A. Papeghin at
// the Musée Carnavalet, CAR-2023.0.1486. Each front was scaled by its own
// opening, 3.6 m wide. Positive x runs south, to the right from the Seine.

// The name stands on the dark head, over the four middle lights.
const devambezName = solid(
  setLine('DEVAMBEZ', -0.8, 0.735, 3.14, 0.158, { s: 0.025 }, 0.42, { V: 1.2, A: 1.2 }),
  0,
  0.014,
)

// A cloth hangs from a point at the head of the left light and widens
// to about 30 cm at the parapet. The folds are inferred.
function curtain() {
  const shape = new T.PlaneGeometry(1, 1, 36, 14)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      down = 0.5 - p.getY(i)
    const width = 0.05 + 0.31 * down ** 0.75
    p.setXYZ(
      i,
      width * u,
      -1.95 * down,
      0.004 + 0.013 * down * (Math.sin(u * 17 + 1.3 * down) + 0.5 * Math.sin(u * 29 - down)) + 0.03 * u,
    )
  }
  shape.computeVertexNormals()
  return shape
}
const drape = curtain()

// What the shared window lacks: heavier posts, a deep rail and the name.
export function devambez(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const dark = 0x1d1713
  put(cube, m.stone, 0x0f0c0a, 0, 3.235, 0.01, 3.606, 0.362, 0.034)
  put(devambezName, m.stone, 0xe6dcc6, 0, 0, 0.0265, 1, 1, 1)
  for (const x of [-0.9, 0.9]) put(cube, m.bronze, dark, x, 1.722, -0.014, 0.176, 2.656, 0.122)
  put(cube, m.bronze, dark, 0, 2.386, -0.012, 3.61, 0.108, 0.116)
  // The bars between the small lights are heavy, about 5 cm.
  put(cube, m.bronze, dark, 0, 2.77, 0.004, 3.608, 0.05, 0.1)
  for (const i of [-3, -1, 0, 1, 3]) put(cube, m.bronze, dark, 0.45 * i, 2.74, 0.006, 0.054, 0.62, 0.096)
  put(drape, m.valance, 0xa79f91, -1.755, 2.31, -0.16, 1, 1, 1)
}

// A round hand of even width, on a base line that climbs or falls.
function hand(strokes: Pt[][], from: Pt, to: Pt, size: number): Form[] {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
  const last = Math.max(...strokes.flat().map(([x]) => x))
  const stretch = Math.hypot(to[0] - from[0], to[1] - from[1]) / last
  return strokes.map((points) => {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y]) => new T.Vector3(x * stretch, y * size, 0)),
      false,
      'centripetal',
    )
    const path = curve
      .getPoints(points.length * 6)
      .map(({ x, y }): Pt => [
        from[0] + x * Math.cos(angle) - y * Math.sin(angle),
        from[1] + x * Math.sin(angle) + y * Math.cos(angle),
      ])
    return line(path, 0.021)
  })
}
// prettier-ignore
const rene: Pt[][] = [
  [[0.12, 0], [0.2, 0.9], [0.24, 1.5]],
  [[0.02, 1.25], [0.25, 1.52], [0.62, 1.42], [0.62, 1], [0.24, 0.78], [0.48, 0.4], [0.72, 0.02], [0.92, 0.12],
   [1.24, 0.5], [1.26, 0.82], [1.04, 0.84], [0.98, 0.35], [1.16, 0], [1.42, 0.14], [1.6, 0.8]],
  [[1.6, 0.8], [1.58, 0]],
  [[1.59, 0.42], [1.78, 0.84], [1.98, 0.72], [1.98, 0.1], [2.14, 0.06],
   [2.46, 0.5], [2.48, 0.82], [2.26, 0.84], [2.2, 0.35], [2.38, 0], [2.7, 0.2]],
  [[2.42, 1.12], [2.62, 1.5]],
]
// The falling word ends in a clear acute accent. Left of the post only one thin
// rising stroke can be seen. Drawn alone it looked like a crack, so it is left out.
const name = solid(hand(rene, [0.32, 3.07], [1.33, 2.71], 0.16), 0, 0.004)

const corner = (a: Pt, b: Pt, c: Pt, d: Pt) =>
  new T.ExtrudeGeometry(new T.Shape([a, b, c, d].map(([x, y]) => new T.Vector2(x, y))), {
    depth: 0.05,
    bevelEnabled: false,
  })
const leftCorner = corner([-1.79, 2.94], [-1.5, 2.94], [-0.9, 3.56], [-1.79, 3.56])
const rightCorner = corner([1.71, 3.06], [1.79, 3.06], [1.79, 3.56], [1.16, 3.56])

// A white cloth drawn back beside the doorway. Its outline is traced and the
// folds are inferred.
function drawn() {
  const edge = new T.SplineCurve(
    [
      [0.95, 2.42],
      [1.07, 2.2],
      [1.14, 2.04],
      [1.12, 1.8],
      [1.17, 1.6],
      [1.13, 1.38],
      [1.15, 1.1],
      [1.12, 0.38],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  const shape = new T.PlaneGeometry(1, 1, 30, 40)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      end = edge.getPoint(0.5 - p.getY(i))
    const x = 0.88 + (end.x - 0.88) * u
    p.setXYZ(
      i,
      x,
      end.y,
      0.012 * Math.sin(u * 15 + 1.6 * Math.sin(end.y * 2)) + 0.006 * Math.sin(u * 27 + end.y),
    )
  }
  shape.computeVertexNormals()
  return shape
}
const cloth = drawn()

export function paulRene(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const white = 0xeee7d8,
    grey = 0xb5ac9c
  const part = (x0: number, x1: number, y0: number, y1: number, c = white, z = 0, d = 0.066) =>
    put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d)
  put(leftCorner, m.stone, white, 0, 0, -0.03, 1, 1, 1)
  put(rightCorner, m.stone, white, 0, 0, -0.03, 1, 1, 1)
  part(-1.785, -1.5, 0.41, 2.95)
  // The upper post stands left of the lower one. A broad beam joins them.
  part(0.07, 0.15, 2.41, 3.56)
  part(-1.5, 0.07, 2.41, 2.475)
  part(0.07, 1.785, 2.41, 2.655, white, 0.004, 0.08)
  part(0.15, 1.785, 2.594, 2.606, 0x8d8577, 0.038, 0.016)
  part(0.8, 0.905, 0.41, 2.41)
  // Below the lower window is a grey board. Its foot is behind the parapet.
  part(-1.5, 0.8, 0.41, 1.59, grey, -0.012, 0.05)
  part(-1.5, 0.8, 1.59, 1.625, white, 0.004, 0.09)
  put(cloth, m.valance, 0xf1ebdf, 0, 0, -0.075, 1, 1, 1)
  put(name, m.stone, 0xe2d8c1, 0, 0, 0.012, 1, 1, 1)
}

// Shop 10 on the avenue, from a postcard of the row beside Fourrures MAX. The
// pier hides its right edge there, so widths are scaled from MAX's name. What
// is painted in the head panels cannot be read, and they are left dark.
export function duranton(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const dark = 0x2b2521,
    pale = 0xb9ab90
  const part = (x0: number, x1: number, y0: number, y1: number, c: number, z = -0.012, d = 0.08) =>
    put(cube, m.bronze, c, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d)
  // Two grey panels under the sill, with a joint between them. A45530.
  part(-1.785, 1.785, 0.23, 0.66, dark, -0.024, 0.07)
  part(-1.74, -0.015, 0.27, 0.645, 0x625f5e, -0.02, 0.07)
  part(0.015, 1.74, 0.27, 0.645, 0x625f5e, -0.02, 0.07)
  part(-1.785, 1.785, 0.66, 0.695, pale, -0.022, 0.08)
  part(-0.975, -0.93, 0.695, 3.55, dark)
  part(-0.962, -0.943, 0.695, 3.55, 0x8d8069, 0.03, 0.012)
  part(-0.93, 1.785, 2.95, 3.55, dark, -0.004, 0.04)
  part(-0.93, 1.785, 2.93, 2.965, pale, -0.002, 0.09)
  part(-1.785, -0.975, 2.59, 3.55, dark, -0.004, 0.04)
  part(-1.785, -0.975, 2.57, 2.6, pale, -0.002, 0.09)
  // Two pale uprights with a dark strip between them at either end. Both plates.
  for (const s of [-1, 1])
    for (const x of [1.6, 1.725]) part(s * x - 0.03, s * x + 0.03, 0.695, 3.55, 0xa09a8c, 0.012, 0.09)
}

import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import type { workshop } from './boutiques'
import { beckerFils } from './beckerShop.ts'
import { stockScale } from './shopStock.ts'
import { gimelScale } from './gimelPlan.ts'
import { recess } from './siegelPlan.ts'

// A45530 x194–223 and x223–399 give the narrow central jamb and
// GIMEL aperture. Move the relief together with its own opening.
export function pairOffset(side: number, index: number) {
  if (side > 0) return index === 1 ? 0.266 : -1.037
  return index === 1 ? -0.485 : 0.45
}
export function pairedShop(
  put: Put,
  m: Finishes,
  glass: T.Material,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  side: number,
  index: number,
  text: ReturnType<typeof workshop>['text'],
) {
  const { bronze, stone, stucco } = m
  const south = side > 0
  const inner = index === 0 ? -1 : 1
  const width = south ? (index === 1 ? 4.15 : 3.46) : index === 1 ? 4.3 : 3.91
  const offset = pairOffset(side, index)
  // Behind the white joinery is a curtain, see closedShops.ts.
  const bare = !south && index === 0
  const dark = 0x2a2422,
    trim = 0x817361,
    pale = 0xeae4d7
  function bar(
    mat: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(cube, mat, c, x + offset, y, z, w, h, d, 0, 0, angle)
  }
  const metal = (x: number, y: number, z: number, w: number, h: number, d: number, c = dark) =>
    bar(bronze, c, x, y, z, w, h, d)
  for (const sign of [-1, 1]) {
    const edge = (sign * width) / 2
    const span = 2.875 - Math.abs(edge + offset)
    const x = edge + (sign * span) / 2
    bar(stucco, 0xf1e7d3, x, 1.864, -0.38, span, 3.758, 0.762)
    bar(stucco, 0xd6ccb9, x, 0.237, -0.367, span, 0.222, 0.833)
    bar(stucco, 0xd5cab8, edge + sign * 0.066, 1.98, -0.117, 0.132, 3.5, 0.263)
    // The right jamb of Becker and both of Siegel are as pale as the wall.
    metal(
      edge,
      1.95,
      -0.01,
      0.039,
      3.448,
      0.114,
      south && index ? 0x8f897d : (south && sign > 0) || bare ? pale : dark,
    )
    metal(edge - sign * 0.026, 1.95, 0.022, 0.012, 3.445, 0.015, trim)
    if (!bare && !(south && !index))
      bar(stone, 0x52483f, edge + sign * 0.037, 1.928, -0.858, 0.064, 3.46, 1.647)
  }
  if (south) bar(stucco, 0xf1e7d3, inner * 2.4775 - offset, 3.763, -0.24, 0.795, 0.12, 0.462)
  if (south && index) {
    // Siegel: the floor ends in a dark nosing over a plain board.
    bar(stone, 0x6b655b, 0, 0.217, -0.02, width, 0.03, 0.14)
    bar(stone, 0xa89f90, 0, 0.16, -0.06, width, 0.1, 0.14)
  } else bar(stone, 0xbdb2a1, 0, 0.186, -0.058, width + 0.195, 0.089, 0.595)
  if (south && index === 1) {
    // René Herbst, plate 32. The public edge is open to a short
    // recess. The display pane sits between the two splayed cheeks.
    // Maciet 309-20-39: a worn dark floor, and a ceiling above the beam.
    bar(stone, 0x7d766c, 0, 0.21, -0.75, width, 0.056, 1.5)
    bar(stone, 0x3f3a34, 0, 3.96, -1.32, width, 0.06, 2.06)
    bar(stone, 0x5b554c, 0, 3.87, -0.15, width, 0.12, 0.28)
    bar(stone, 0x131018, 0, 2.02, -2.29, 2.3, 3.82, 0.051)
    bar(stone, 0xe9decd, 0, 0.391, -1.855, 2.135, 0.25, 0.86)
    {
      const { x, y, z, w, h } = recess.pane
      put(plane, m.secondaryGlass, 0xffffff, offset + x, y, z, w, h, 1)
    }
    metal(-0.018, 0.538, -1.449, 2.18, 0.016, 0.03)
    metal(0, 3.74, -0.205, 2.22, 0.052, 0.066)
    // A dull rose in the autochrome A47154.
    put(siegel, m.ceramic, 0xb7998c, offset - 0.054, 3.531, -0.178, 1.923, 0.421, 0.023)
    // Cheeks, wall cases and the figure on her couch, tools/storefront/siegel.mjs
    for (const { geometry, material } of m.siegel)
      put(geometry, material, 0xffffff, 0, 0, 0, stockScale, stockScale, stockScale)
    put(chain, bronze, 0xe9debc, offset, 0, 0, 1, 1, 1)

    for (const sign of [-1, 1]) {
      bar(stone, 0x1d191c, sign * 1.12 - 0.018, 2.02, -1.88, 0.063, 3.82, 0.82)
      const { x, y, z, w, h, turn } = recess.cases
      const angle = -sign * turn
      const [cx, cz] = [x * sign + 0.016 * Math.sin(angle), z + 0.016 * Math.cos(angle)]
      put(plane, m.secondaryGlass, 0xffffff, offset + cx, y, cz, w - 0.03, h - 0.03, 1, 0, 0, angle)
    }
    return
  }
  if (!bare && !south) {
    bar(stone, 0x403a36, 0, 1.86, -1.58, width + 0.097, 3.72, 0.04)
    bar(stone, 0x635949, 0, 3.665, -0.754, width, 0.065, 1.628)
    bar(stone, 0x514840, 0, 0.255, -0.768, width, 0.056, 1.578)
  }
  if (south) return beckerFils(put, m, plane)
  // A45530 shows the joinery of both. It is baked with the front of Duranton
  // beyond the pier, tools/storefront/gimel.mjs. Only glass and sign stand here.
  const pane = (x: number, y: number, z: number, w: number, h: number) =>
    put(plane, glass, 0xffffff, offset + x, y, z, w, h, 1)
  if (index === 0) return pane(0, 1.939, -0.05, width - 0.04, 3.4)
  for (const { geometry, material } of m.gimel)
    put(geometry, material, 0xffffff, 0, 0, 0, gimelScale, gimelScale, gimelScale)
  pane(-1.02, 1.776, -0.018, 2.24, 2.53)
  pane(1.138, 1.664, -0.064, 1.03, 1.23)
  metal(0, 3.317, -0.034, width, 0.594, 0.12, 0x5a5042)
  put(gimel, m.opal, 0xf3e9cc, offset, 3.287, 0.04, 3.03, 0.523, 0.04)
}

// Plate 32. Follow the squat S and G and the short central arm on both Es.
// No backing board is visible through the spaces between the six capitals.
function siegelLetters() {
  const s = new T.Shape()
  s.moveTo(46, 46)
  s.bezierCurveTo(46, 68, 7, 68, 7, 48)
  s.bezierCurveTo(7, 31, 37, 30, 37, 18)
  s.bezierCurveTo(37, 6, 10, 4, 10, 22)
  s.lineTo(0, 22)
  s.bezierCurveTo(0, -8, 47, -6, 47, 19)
  s.bezierCurveTo(47, 39, 17, 38, 17, 49)
  s.bezierCurveTo(17, 57, 36, 58, 36, 46)
  s.closePath()
  const g = new T.Shape()
  g.moveTo(174, 42)
  g.bezierCurveTo(170, 73, 125, 71, 125, 31)
  g.bezierCurveTo(125, -9, 175, -12, 175, 28)
  g.lineTo(175, 35)
  g.lineTo(147, 35)
  g.lineTo(147, 26)
  g.lineTo(165, 26)
  g.bezierCurveTo(165, 3, 135, 1, 135, 31)
  g.bezierCurveTo(135, 59, 163, 59, 164, 42)
  g.closePath()
  function block(x: number, right: number[]) {
    const t = new T.Shape()
    t.moveTo(x, 0)
    t.lineTo(x, 62)
    for (let i = 0; i < right.length; i += 2) t.lineTo(x + right[i], right[i + 1])
    t.closePath()
    return t
  }
  const e = [44, 62, 44, 53, 10, 53, 10, 37, 26, 37, 26, 28, 10, 28, 10, 9, 44, 9, 44, 0]
  const geometry = new T.ExtrudeGeometry(
    [
      s,
      block(58, [10, 62, 10, 0]),
      block(79, e),
      g,
      block(180, e),
      block(229, [10, 62, 10, 9, 45, 9, 45, 0]),
    ],
    { depth: 4, bevelEnabled: false, curveSegments: 10 },
  )
  geometry.center()
  geometry.computeBoundingBox()
  const d = geometry.boundingBox!.getSize(new T.Vector3())
  geometry.name = 'SIEGEL'
  return geometry.scale(1 / d.x, 1 / d.y, 1 / d.z)
}
const siegel = siegelLetters()
// Only a pale sagging line survives in A47154. Link type is unknown.
const chain = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from({ length: 9 }, (_, j) => {
      const t = j / 4 - 1
      return new T.Vector3(2.068 * t, 0.924 + 0.231 * t * t, 0.024)
    }),
  ),
  22,
  0.006,
  5,
  false,
)
chain.name = 'SIEGEL rail'

// Squared G, separate point above the short I and stepped middle of M.
function gimelLetters() {
  const outlines: T.Shape[] = []
  function cut(points: number[]) {
    const start = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      if (i) start.lineTo(points[i], points[i + 1])
      else start.moveTo(points[i], points[i + 1])
    }
    start.closePath()
    outlines.push(start)
  }
  cut([
    0, 0, 0, 27, 22, 27, 22, 18, 15, 18, 15, 21, 7, 21, 7, 6, 15, 6, 15, 10, 11, 10, 11, 15, 22, 15, 22,
    0,
  ])
  cut([29, 0, 29, 26, 36, 26, 36, 0])
  const dot = new T.Shape()
  dot.absarc(32.5, 31, 3.4, 0, 2 * Math.PI, false)
  outlines.push(dot)
  cut([43, 0, 43, 27, 48, 27, 58, 18, 68, 27, 73, 27, 73, 0, 66, 0, 66, 17, 58, 10, 50, 17, 50, 0])
  cut([80, 0, 80, 27, 101, 27, 101, 21, 87, 21, 87, 17, 97, 17, 97, 11, 87, 11, 87, 6, 101, 6, 101, 0])
  cut([108, 0, 108, 27, 115, 27, 115, 6, 129, 6, 129, 0])
  const g = new T.ExtrudeGeometry(outlines, {
    depth: 2,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSegments: 1,
    bevelSize: 0.22,
    curveSegments: 6,
  })
  g.center()
  g.computeBoundingBox()
  const v = g.boundingBox!.getSize(new T.Vector3())
  g.name = 'GIMEL'
  return g.scale(1 / v.x, 1 / v.y, 1 / v.z)
}
const gimel = gimelLetters()

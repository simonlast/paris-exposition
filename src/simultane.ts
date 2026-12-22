import type { BufferGeometry, Material } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { signs } from './simultaneName.ts'
import { stockScale } from './simultaneStock.ts'

const ivory = 0xffefce,
  ink = 0x241e28,
  shade = 0x3b3436,
  pale = 0xefe8d8
// The bay is drawn at 5.08 / 5.75 of its nominal width.
export const bayScale = 5.08 / 5.75
// The two photographs show one stall with a window at each end and a folding
// cloth screen between them. The quay call builds the half behind the river
// window, and the display for both. The avenue call builds the other half.
const middle = 2.75

export function simultane(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  outer: boolean,
  glass: Material,
) {
  const side = outer ? -1 : 1,
    x = 0.504 * side
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    metal = false,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, x, y, z, w, h, d)
  }
  // A solid between limits in metres: south, up and in from this window.
  function solid(a: number, b: number, low: number, high: number, near: number, far: number, c: number) {
    const [u, v] = outer ? [a, b] : [-b, -a]
    box(
      (u + v) / 2 / bayScale,
      (low + high) / 2,
      -(near + far) / 2,
      (v - u) / bayScale,
      high - low,
      far - near,
      c,
    )
  }
  // North and south lining, ceiling and the pale display floor.
  solid(-1.99, -1.95, 0.23, 3.5, 0.34, middle, shade)
  solid(-1.95, -1.6, 0.23, 3.5, 0.34, 0.38, shade)
  solid(-1.655, -1.607, 0.36, 3.6, 0, 0.36, ink)
  solid(1.6, 1.64, 0.23, 3.5, 0, middle, shade)
  solid(-1.95, 1.6, 3.42, 3.5, 0.03, middle, 0x57504b)
  if (outer) {
    solid(-1.95, 0.688, 0.4, 0.47, 0.03, 0.62, pale)
    solid(-1.95, 1.6, 0.4, 0.47, 0.62, middle, pale)
  } else solid(-1.95, 1.6, 0.4, 0.47, 0.03, middle, pale)
  box(0, 3.642, -0.738, 3.689, 0.154, 1.548, ink)
  // Black base on both fronts, below a pale metal lip.
  solid(-1.62, outer ? 0.72 : 1.62, 0.224, 0.4505, -0.0435, 0.03, ink)
  put(cube, m.bronze, 0xc9c2b2, x, 0.4625, -0.008, 2.607, 0.021, 0.075)
  box(x, 0.485, -0.018, 2.601, 0.024, 0.044, ink)
  box(x, 3.433, -0.012, 2.601, 0.12, 0.063, ink)
  put(plane, outer ? m.glass.simultane.material : glass, 0xffffff, x, 1.935, 0.01, 2.589, 2.896, 1)
  // White cut letters on an asymmetric field. The integrated rear
  // return has a significantly greater projection than the street face.
  const alpha = outer ? 0.05 : 0.014,
    depth = outer ? 12 : 7
  function word(s: string, u: number, y: number, w: number, h: number) {
    put(signs[s], m.stone, ivory, u, y, alpha - 0.001, w / (s.length * 0.111), h / 0.17, depth)
  }
  if (!outer) {
    box(-1.302, 1.947, -0.098, 0.964, 3.302, 0.164, ink)
    const X = (u: number) => ((u - 353) * 3.569) / 666,
      Y = (v: number) => 0.23 + ((871 - v) * 3.31) / 649
    function plate(u: number, v: number, r: number, b: number, c: number) {
      box((X(u) + X(r)) * 0.5, (Y(v) + Y(b)) * 0.5, -0.002, X(r) - X(u), Y(v) - Y(b), 0.032, c)
    }
    plate(24, 222, 184, 298, 0x606b77)
    plate(24, 298, 184, 366, ink)
    plate(24, 366, 184, 441, 0x943f30)
    plate(24, 441, 184, 496, ink)
    plate(24, 496, 131, 543, ink)
    plate(131, 496, 184, 543, 0xb69855)
    plate(24, 543, 184, 690, 0xbb8851)
    plate(24, 690, 184, 838, ink)
    // All letter bases meet the board. The colour breaks are separate
    // inlays and continue under the type where a row spans the seam.
    function row(text: string, u: number, r: number, v: number, b: number) {
      word(text, X(u), Y(b), X(r) - X(u), Y(v) - Y(b))
    }
    row('HEIM', 56, 147, 225, 257)
    row('FURS', 56, 146, 264, 295)
    row('SONIA', 53, 153, 365, 397)
    row('DELAU', 29, 119, 402, 436)
    row('NAY', 121.5, 178, 402, 436)
    row('SIMULTANE', 30, 177, 442, 473)
    row('GIRAU', 52, 160, 543, 574)
    put(signs.avenue, m.stone, ivory, 0, 0, alpha - 0.001, 1, 1, depth)
    return
  }
  box(0.887, 1.968, -0.049, 0.146, 3.47, 0.198, ink)
  box(1.3725, 2.753, -0.029, 0.825, 1.678, 0.158, 0x32252e)
  // The side recess is shallow. Its left cheek carries the pale return
  // that closes the window, and the back wall holds the lit shelves.
  solid(0.688, 0.7, 0.47, 3.42, 0.02, 0.76, 0xece4d2)
  solid(0.7, 0.74, 0.23, 3.42, 0.14, 0.76, ink)
  solid(0.74, 1.6, 0.23, 3.42, 0.6, 0.64, ink)
  solid(0.74, 1.6, 1.914, 1.96, 0.1, 0.6, ink)
  solid(0.72, 1.6, 0.224, 0.25, 0, 0.6, 0x8d8474)
  solid(1.27, 1.37, 0.23, 1.92, 0.42, 0.6, ink)
  put(signs.column, m.stone, ivory, 0, 0, alpha - 0.001, 1, 1, depth)
  word('GIRAU', 0.829, 3.312, 0.747, 0.168)
  box(1.676, 3.322, 0.057, 0.171, 0.012, 0.021, ivory)
  box(0.92, 2.345, 0.057, 0.055, 0.017, 0.021, ivory)
  word('SONIA', 1.055, 3.071, 0.635, 0.162)
  word('DELAU', 1.013, 2.867, 0.709, 0.164)
  word('NAY', 1.115, 2.666, 0.482, 0.163)
  word('SIMULTANE', 0.992, 2.466, 0.77, 0.159)
  word('HEIM', 1.086, 2.19, 0.548, 0.174)
  word('FURS', 1.086, 1.981, 0.561, 0.172)
  for (const { geometry, material } of m.simultane)
    put(geometry, material, 0xffffff, 0, 0, 0, stockScale / bayScale, stockScale, stockScale)
}

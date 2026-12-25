import type { BufferGeometry, Material } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { pieces, signs } from './simultaneName.ts'
import { stockScale } from './shopStock.ts'

const ink = 0x241e28,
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
  // White strips on edge, 65 mm proud of their board, and the board itself.
  const [name, face] = outer ? (['river', 0.003] as const) : (['avenue', 0.017] as const)
  for (const { geometry, tone } of pieces[name])
    put(geometry, m.signBoard, tone, 0, 0, face, 1 / bayScale, 1, 1)
  put(signs[name], m.signStrip, 0xfaf6ea, 0, 0, face, 1 / bayScale, 1, 1)
  if (!outer) {
    box(-1.302, 1.947, -0.098, 0.964, 3.302, 0.164, ink)
    box(-1.302, 1.947, -0.002, 0.964, 3.302, 0.032, ink)
    return
  }
  box(0.887, 1.968, -0.099, 0.146, 3.47, 0.198, ink)
  box(1.3725, 2.821, -0.079, 0.825, 1.542, 0.158, 0x32252e)
  // The side recess is shallow. Its left cheek carries the pale return
  // that closes the window, and the back wall holds the lit shelves.
  solid(0.688, 0.7, 0.47, 3.42, 0.02, 0.76, 0xece4d2)
  solid(0.7, 0.74, 0.23, 3.42, 0.14, 0.76, ink)
  solid(0.74, 1.6, 0.23, 3.42, 0.6, 0.64, ink)
  solid(0.74, 1.6, 1.914, 1.96, 0.1, 0.6, ink)
  solid(0.72, 1.6, 0.224, 0.25, 0, 0.6, 0x8d8474)
  solid(1.27, 1.37, 0.23, 1.92, 0.42, 0.6, ink)
  // A thin pale ledge under FURS, lit from above in the plate.
  solid(0.86, 1.577, 1.96, 2.05, 0.03, 0.13, ink)
  solid(0.86, 1.045, 2.0, 2.012, 0.005, 0.03, 0xb9b2a4)
  solid(0.935, 1.237, 2.018, 2.032, -0.01, 0.03, 0xd8d1c2)
  for (const { geometry, material } of m.simultane)
    put(geometry, material, 0xffffff, 0, 0, 0, stockScale / bayScale, stockScale, stockScale)
}

import { ShapeUtils, Vector2, type BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { enamelWare } from './enamelWare.ts'

// Manuel frères, Rapport général XI pl XVII. Plan V names the joint
// concession at 13 without saying which side had the enamel display.
const pitch = 1.7835 / 3
const width = 6 * pitch
const door = -2 * pitch
const sill = 0.59,
  lintel = 2.56
const ivory = 0xe4dfcb,
  metal = 0x9a937f,
  iron = 0x3b3633

// Relief on a flat support, with a sharp junction between face and edge.
function plaque(g: Mold, xy: number[], depth: number) {
  const p: Vector2[] = []
  for (let i = 0; i < xy.length; i += 2) p.push(new Vector2(xy[i], xy[i + 1]))
  if (ShapeUtils.isClockWise(p)) p.reverse()
  const base = g.p.length / 3,
    n = p.length
  for (const [i, j, k] of ShapeUtils.triangulateShape(p, []))
    g.indices.push(base + i, base + j, base + k)
  for (const { x, y } of p) g.p.push(x, y, depth)
  for (let i = 0; i < n; i++) {
    const a = p[i],
      b = p[(i + 1) % n],
      k = g.p.length / 3
    g.p.push(a.x, a.y, depth, a.x, a.y, 0, b.x, b.y, 0, b.x, b.y, depth)
    g.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
}

// Letter positions on the rectified 1650-wide header. The hooked S,
// separated leg of R and short acute strokes are visible in the print.
export const enamelName = (() => {
  const g = new Mold()
  const paths: Record<string, number[][]> = {
    F: [[0, 0, 0, 96, 85, 96, 85, 86, 13, 86, 13, 57, 58, 57, 58, 46, 13, 46, 13, 0]],
    E: [[0, 0, 0, 96, 85, 96, 85, 86, 13, 86, 13, 57, 58, 57, 58, 46, 13, 46, 13, 12, 87, 12, 87, 0]],
    R: [
      [
        0, 0, 0, 96, 55, 96, 69, 93, 78, 86, 84, 76, 86, 65, 83, 53, 76, 44, 63, 38, 25, 38, 25, 49, 59,
        49, 68, 54, 73, 62, 72, 72, 66, 81, 55, 86, 13, 86, 13, 0,
      ],
      [51, 32, 66, 32, 85, 0, 70, 0],
    ],
    S: [
      [
        86, 96, 86, 86, 31, 86, 21, 84, 15, 78, 13, 70, 15, 62, 22, 57, 30, 55, 59, 55, 71, 53, 80, 47,
        87, 39, 89, 29, 88, 19, 83, 10, 74, 4, 60, 0, 0, 0, 0, 13, 58, 13, 69, 15, 75, 21, 76, 30, 73,
        37, 66, 42, 57, 44, 28, 44, 16, 46, 7, 53, 1, 61, 0, 73, 4, 84, 14, 92, 27, 96,
      ],
    ],
    M: [[0, 0, 0, 96, 15, 96, 50, 51, 86, 96, 99, 96, 99, 0, 87, 0, 87, 77, 50, 32, 14, 77, 14, 0]],
    A: [
      [
        0, 0, 39, 90, 43, 95, 49, 96, 55, 95, 59, 90, 98, 0, 85, 0, 70, 35, 39, 35, 44, 46, 65, 46, 49,
        83, 14, 0,
      ],
    ],
    I: [[0, 0, 0, 96, 13, 96, 13, 0]],
    L: [[0, 0, 0, 96, 13, 96, 13, 12, 84, 12, 84, 0]],
    accent: [[35, 100, 44, 106, 63, 106, 49, 100]],
  }
  const starts = [221, 320, 417, 517, 697, 794, 904, 1012, 1051, 1148, 1244, 1342]
  function draw(letter: string, x: number) {
    for (const path of paths[letter])
      plaque(
        g,
        path.map((v, j) => (j % 2 ? v * 0.00214 : ((v + x - 825) * width) / 1650)),
        0.009,
      )
  }
  Array.from('FERSEMAILLES').forEach((letter, i) => draw(letter, starts[i]))
  for (const i of [4, 10]) draw('accent', starts[i])
  const name = g.geometry()
  name.name = 'FERS ÉMAILLÉS'
  return name
})()
const lozenge = (() => {
  const g = new Mold()
  plaque(
    g,
    [
      -0.047, 0.808, 0.047, 0.808, 0.388, 0.062, 0.388, -0.062, 0.047, -0.808, -0.047, -0.808, -0.388,
      -0.062, -0.388, 0.062,
    ],
    0.013,
  )
  const a = g.geometry()
  a.name = 'Enamel · clipped lozenge'
  return a
})()

export function enamel(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    surface = m.bronze,
    a = 0,
  ) {
    put(cube, surface, c, x, y, z, w, h, d, 0, a)
  }
  function rule(x: number, y: number, u: number, v: number, z: number, thickness: number, c: number) {
    box(
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y),
      thickness,
      0.014,
      c,
      m.bronze,
      Math.atan2(v - y, u - x),
    )
  }
  const mid = (sill + lintel) / 2
  // Reveals meet the clear edges of the jambs. Keep the thin lettering
  // plate out of the six narrow mitred surrounds.
  box(0, 1.965, -1.538, width, 3.47, 0.044, 0x524b43, m.stone)
  box(0, 3.678, -0.808, width, 0.044, 1.49, metal, m.stone)
  for (const x of [-1.764, -pitch, 1.764]) box(x, 1.965, -0.804, 0.04, 3.47, 1.47, metal, m.stone)
  box(0, 3.13, -0.081, width, 1.14, 0.112, 0xd9d5c5, m.ceramic)
  box(0, 0.41, -0.782, width, 0.36, 1.512, ivory, m.ceramic)
  // A continuous low door apron, one full-depth stile below the handle
  // and three lighter seams under the display. The seam at x=424 in
  // the head does not continue across the apron in plate XVII.
  const apron = 0.318,
    trim = 0xbcb396
  box(0, apron, -0.022, width, 0.021, 0.018, trim)
  box(door, 0.25, -0.019, pitch * 2, 0.038, 0.026, iron)
  box(-pitch, 0.413, -0.013, 0.069, 0.363, 0.041, metal)
  for (let i = -2; i <= 2; i++) {
    const x = i * pitch
    box(x, 3.496, -0.022, 0.031, 0.406, 0.016, metal)
    box(x, 2.732, -0.022, 0.031, 0.306, 0.016, metal)
    if (i >= 0) box(x, 0.447, -0.022, 0.024, 0.245, 0.016, trim)
  }
  for (const k of [-1, 1]) {
    rule(k * 1.4, 3.29, k * 1.767, 3.672, -0.019, 0.027, metal)
    rule(k * 1.4, 2.888, k * 1.756, 2.585, -0.019, 0.027, metal)
    box(k * 1.396, 3.09, -0.009, 0.021, 0.411, 0.039, metal)
  }
  box(0, 3.089, -0.008, 2.79, 0.394, 0.046, iron)
  box(0, 3.09, 0.013, 2.755, 0.332, 0.029, 0xf4edda, m.ceramic)
  put(enamelName, m.stone, 0x252321, 0, 2.978, 0.026, 1, 1, 1)
  for (const x of [-pitch, 0, pitch]) box(x, 2.906, 0.015, 0.029, 0.046, 0.014, metal)
  // Tall dark clipped panel with its own edge bead and four pale ties.
  box(door, mid, -0.069, pitch * 2, lintel - sill, 0.107, iron)
  box(door, mid, -0.018, 1.056, 1.839, 0.033, ivory, m.ceramic)
  put(lozenge, m.bronze, metal, door, mid, -0.004, 1.067, 1.055, 1)
  put(lozenge, m.ceramic, 0x252b2d, door, mid, 0.006, 1, 1, 1)
  for (const k of [-1, 1]) {
    box(door + k * 0.46, mid, 0.006, 0.124, 0.176, 0.02, metal)
    box(door + k * 0.459, mid, 0.015, 0.065, 0.126, 0.017, ivory, m.ceramic)
    box(door, mid + k * 0.866, 0.006, 0.163, 0.111, 0.02, metal)
    box(door, mid + k * 0.867, 0.015, 0.128, 0.068, 0.017, ivory, m.ceramic)
  }
  box(-0.685, 1.336, 0.034, 0.047, 0.057, 0.083, iron)
  box(-0.736, 1.321, 0.077, 0.14, 0.026, 0.027, iron, m.bronze, 0.261)
  for (const y of [sill, lintel]) box(0, y, -0.031, width, 0.074, 0.079, metal)
  // Thin inner arrises and a dark shadow gap around the door leaf.
  // The pale ties project over both at half height.
  for (const k of [-1, 1]) {
    box(door + k * 0.542, mid, -0.008, 0.018, 1.886, 0.023, trim)
    box(door, mid + k * 0.938, -0.008, 1.082, 0.017, 0.023, trim)
  }
  for (const x of [-1.748, -pitch, 1.748]) box(x, mid, -0.029, 0.071, 1.974, 0.081, metal)
  for (const y of [sill, mid, lintel]) {
    for (const x of [-1.748, -pitch, pitch, 1.748]) {
      if (x === pitch && y === mid) continue
      for (const k of [-1, 1]) box(x + 0.014 * k, y + 0.01, 0.014, 0.019, 0.016, 0.017, iron)
      box(x, y - 0.012, 0.014, 0.029, 0.023, 0.019, iron)
    }
  }
  put(plane, m.secondaryGlass, 0xffffff, pitch, mid, -0.035, 2.32, 1.928, 1)
  enamelWare(put, m, cube)
}

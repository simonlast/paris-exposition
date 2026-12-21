import { type BufferGeometry, Shape, ExtrudeGeometry } from 'three'
import { Mold } from './geometry/mold.ts'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'

// The flanks of EALP 0 222 crop the names. Maciet 309-20-39 shows
// both full words. The centre panel has a wider face and heavier strokes.
function alphabet(wide: boolean) {
  const g = new Mold()
  const widths = [0.97, 0.71, 0.73, 0.95, 0.97, 0.86, 0.89, 0.87, 0.73]
  const step = wide ? 0.16 : 0.2
  const scale = (wide ? 0.596 : 1.117) / (widths.reduce((a, b) => a + b) + 8 * step)
  const height = wide ? 0.099 : 0.334
  const radius = wide ? 0.0078 : 0.0105
  let origin = wide ? -0.298 : -0.5585
  for (const [i, c] of [...'ALEXANDRE'].entries()) {
    const width = widths[i] * scale
    function line(...points: number[]) {
      const path: [number, number, number][] = []
      for (let j = 0; j < points.length; j += 2)
        path.push([origin + width * points[j], height * points[j + 1], 0])
      g.line(path, radius, 6)
    }
    if (c === 'A') {
      line(0, 0, 0.5, 1, 1, 0)
      line(0.16, 0.32, 0.84, 0.32)
    }
    if (c === 'L') line(0, 1, 0, 0, 1, 0)
    if (c === 'E') {
      line(1, 1, 0, 1, 0, 0, 1, 0)
      line(0, 0.5, 0.8, 0.5)
    }
    if (c === 'X') {
      line(0, 0, 1, 1)
      line(0, 1, 1, 0)
    }
    if (c === 'N') line(0, 0, 0, 1, 1, 0, 1, 1)
    if (c === 'D')
      line(
        0,
        0,
        0,
        1,
        0.28,
        1,
        0.63,
        0.959,
        0.855,
        0.856,
        0.972,
        0.688,
        1,
        0.5,
        0.972,
        0.312,
        0.855,
        0.144,
        0.63,
        0.041,
        0.28,
        0,
        0,
        0,
      )
    if (c === 'R') {
      line(
        0,
        0,
        0,
        1,
        0.46,
        1,
        0.75,
        0.977,
        0.933,
        0.902,
        1,
        0.766,
        0.933,
        0.632,
        0.75,
        0.556,
        0.46,
        0.53,
        0,
        0.53,
      )
      line(0.345, 0.53, 1, 0)
    }
    origin += width + step * scale
  }
  const word = g.geometry()
  word.name = wide ? 'ALEXANDRE · inset' : 'ALEXANDRE · grille'
  return word
}
export const grille = alphabet(false),
  inset = alphabet(true)
function scrolls() {
  const g = new Mold()
  for (const s of [-1, 1]) {
    g.line(
      [
        [0, 0, 0],
        [s * 0.33, 0.083, 0],
        [s * 0.392, 0.079, 0],
        [s * 0.413, 0.055, 0],
        [s * 0.412, 0.036, 0],
        [s * 0.382, 0.023, 0],
        [s * 0.363, 0.039, 0],
        [s * 0.372, 0.05, 0],
      ],
      0.013,
      6,
    )
    g.line(
      [
        [s * 0.058, 0, 0],
        [s * 0.049, -0.04, 0],
        [0, -0.056, 0],
      ],
      0.012,
      6,
    )
  }
  return g.geometry()
}
// The museum close-up shows a pitched canopy with overlapping rings
// along the lower skirt. Seat both ends on the actual case rails.
function canopy() {
  const shape = new Shape()
  shape.moveTo(-0.583, 0)
  shape.lineTo(0, 0.344)
  shape.lineTo(0.583, 0)
  shape.closePath()
  const g = new ExtrudeGeometry(shape, { depth: 0.67, bevelEnabled: false })
  g.name = 'Alexandre · pendant canopy'
  return g
}
function skirt() {
  const f = new Mold()
  for (let i = -2; i <= 2; i++) {
    const loop: [number, number, number][] = []
    for (let j = 0; j <= 16; j++) {
      const a = (Math.PI * j) / 8
      loop.push([i * 0.218 + 0.14 * Math.cos(a), 0.028 * Math.sin(a), 0])
    }
    f.line(loop, 0.009, 5)
  }
  return f.geometry()
}
const pendant = scrolls(),
  roof = canopy(),
  rings = skirt()
export function alexandre(put: Put, m: Finishes, cube: BufferGeometry) {
  const metal = 0x776453,
    pale = 0xe4ceb0
  put(inset, m.stone, 0xfff4d5, 0, 3.294, -0.001, 1, 1, 1)
  for (const s of [-1, 1]) {
    const x = 1.172 * s
    put(grille, m.bronze, pale, x, 3.126, -0.017, 1, 1, 1)
    for (const y of [3.114, 3.47]) put(cube, m.bronze, metal, x, y, -0.015, 1.163, 0.025, 0.03)
    // Small double volutes below each inscription suspend a peaked shade.
    put(pendant, m.bronze, metal, x, 2.904, -0.377, 1, 1, 1)
    put(cube, m.bronze, metal, s * 1.16, 2.814, -0.377, 0.029, 0.394, 0.041)
    put(roof, m.stone, 0xe0cfac, s * 1.16, 2.278, -1.053, 1, 1, 1)
    put(rings, m.bronze, metal, s * 1.16, 2.257, -0.371, 1, 1, 1)
    for (const side of [-1, 1])
      put(
        cube,
        m.bronze,
        metal,
        s * 1.16 + side * 0.2915,
        2.45,
        -0.38,
        0.677,
        0.014,
        0.018,
        0,
        -side * 0.533,
      )
    // The toothed borders return down each side of the central doorway.
    for (let j = 0; j < 48; j++)
      put(cube, m.bronze, metal, s * 0.561, 0.447 + j * 0.066, -0.001, 0.064, 0.014, 0.014)
  }
}

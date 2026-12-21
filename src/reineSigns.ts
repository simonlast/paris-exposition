// Maciet 309-19-15. Metal strokes sit on the coloured glass, grille or
// fascia. Coordinates below are measured within each rectified inscription.
import { Mold } from './geometry/mold.ts'

function letters(florina: boolean) {
  const g = new Mold()
  const span = florina ? 2.025 : 1.93
  const total = florina ? 478 : 383
  const scale = span / total
  // In the left grille the uprights are broader than the horizontal ties.
  function row(c: string, start: number, w: number, y: number, h: number, thickness: number) {
    function stroke(a: number[], radius = thickness / 2) {
      const path: [number, number, number][] = []
      for (let i = 0; i < a.length; i += 2) path.push([(start + a[i] * w) * scale, y + h * a[i + 1], 0])
      g.line(path, radius, 4)
    }
    const fine = florina ? thickness / 2 : thickness * 0.29
    const vertical = [0, 0, 0, 1]
    if (c === 'A') {
      stroke([0, 0, 0.5, 1, 1, 0])
      stroke([0.17, 0.32, 0.83, 0.32], fine)
    }
    if (c === 'I') stroke(vertical)
    if (c === 'L') stroke([0, 1, 0, 0, 1, 0])
    if (c === 'E' || c === 'F') {
      stroke([1, 1, 0, 1, 0, 0])
      stroke([0, 0.51, 0.87, 0.51], fine)
      if (c === 'E') stroke([0, 0, 1, 0], fine)
    }
    if (c === 'N') stroke([0, 0, 0, 1, 1, 0, 1, 1])
    if (c === 'T') {
      stroke([0.5, 0, 0.5, 1])
      stroke([0, 1, 1, 1], fine)
    }
    if (c === "'") stroke([0.2, 0.86, 0.72, 1.045], fine)
    if (c === 'P' || c === 'R') {
      stroke([0, 0, 0, 1, 0.68, 1, 0.89, 0.945, 1, 0.83, 1, 0.68, 0.91, 0.57, 0.72, 0.5, 0, 0.5])
      if (c === 'R') stroke([0.59, 0.5, 1.02, 0])
    }
    if (c === 'D')
      stroke([
        0, 0, 0, 1, 0.44, 1, 0.76, 0.94, 0.94, 0.81, 1, 0.57, 1, 0.37, 0.92, 0.19, 0.75, 0.06, 0.44, 0,
        0, 0,
      ])
    if (c === 'G') {
      stroke([
        1, 0.81, 0.91, 0.934, 0.78, 0.978, 0.58, 1, 0.31, 0.96, 0.14, 0.838, 0.044, 0.695, 0, 0.51, 0.05,
        0.268, 0.18, 0.11, 0.36, 0.014, 0.61, 0, 0.816, 0.062, 1, 0.17, 1, 0.44,
      ])
      stroke([0.65, 0.445, 1.16, 0.445], fine)
    }
    if (c === 'M') stroke([0, 0, 0, 1, 0.5, 0.695, 1, 1, 1, 0])
    if (c === 'U')
      stroke([
        0, 1, 0, 0.39, 0.025, 0.241, 0.115, 0.115, 0.26, 0.037, 0.5, 0, 0.74, 0.037, 0.885, 0.115, 0.975,
        0.241, 1, 0.39, 1, 1,
      ])
    if (c === 'O') {
      const ring: number[] = []
      for (let j = 0; j <= 24; j++)
        ring.push(0.5 + 0.5 * Math.sin((j * Math.PI) / 12), 0.5 + 0.5 * Math.cos((j * Math.PI) / 12))
      stroke(ring)
    }
  }
  function run(word: string, pairs: number[], y: number, h: number) {
    for (let i = 0; i < word.length; i++)
      row(word[i], pairs[i * 2], pairs[i * 2 + 1], y, h, florina ? 0.041 : 0.018)
  }
  if (florina) {
    run('FLORINA', [4, 54, 67, 52, 129, 60, 201, 49, 277, 0, 300, 58, 377, 80], 0.319, 0.243)
    run('ART', [5, 58, 71, 34, 109, 35], 0.013, 0.238)
    row('E', 151, 12, 0.151, 0.087, 0.018)
    row('T', 148, 18, 0.054, 0.075, 0.018)
    run('PARFUM', [172, 29, 209, 59, 276, 37, 323, 37, 368, 42, 425, 49], 0.013, 0.238)
  } else {
    run('ALAREINE', [64, 22, 113, 17, 142, 23, 192, 19, 221, 17, 249, 0, 262, 25, 301, 18], 0.399, 0.206)
    run(
      "D'ANGLETERRE",
      [
        8, 25, 38, 9, 51, 24, 82, 26, 115, 28, 151, 17, 177, 19, 202, 27, 238, 19, 267, 21, 296, 22, 324,
        19,
      ],
      0.024,
      0.212,
    )
  }
  const geo = g.geometry()
  geo.name = florina ? 'FLORINA · ART ET PARFUM' : "A LA REINE D'ANGLETERRE"
  return geo
}
export const florinaSign = letters(true)
export const reineSign = letters(false)

// A single quadrant of the Florina door. Its outer point and the
// diagonal meet the pointed almond at the upper left of the grille.
function petal() {
  const g = new Mold()
  function trace(...coords: number[]) {
    const pts: [number, number, number][] = []
    for (let i = 0; i < coords.length; i += 2)
      pts.push([(coords[i] - 96) * 0.00485, (240 - coords[i + 1]) * 0.00478, 0])
    g.line(pts, 0.0075, 4)
  }
  trace(10, 240, 52, 100, 66, 139, 96, 40)
  trace(
    10,
    75,
    21,
    72,
    34,
    72,
    47,
    74,
    60,
    79,
    70,
    86,
    77,
    100,
    65,
    102,
    51,
    100,
    35,
    96,
    23,
    89,
    10,
    75,
  )
  trace(29, 72, 30, 60, 38, 49, 49, 43, 64, 41, 77, 45, 86, 54, 89, 64)
  trace(27, 187, 15, 170, 11, 154, 10, 135, 14, 119, 21, 106, 34, 96)
  return g.geometry()
}
export const almond = petal()
function fillet() {
  const g = new Mold()
  g.line(
    [
      [-0.01, 0, 0],
      [-0.12, 0.168, 0],
      [-0.29, 0.292, 0],
      [-0.52, 0.397, 0],
      [-0.91, 0.46, 0],
    ],
    0.061,
    4,
  )
  return g.geometry()
}
export const tendril = fillet()
function spiral() {
  const g = new Mold()
  const a: [number, number, number][] = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28,
      r = 0.008 + 0.049 * t,
      theta = t * 3.7 * Math.PI
    a.push([r * Math.cos(theta), r * Math.sin(theta), 0])
  }
  g.line(a, 0.006, 4)
  return g.geometry()
}
export const curl = spiral()

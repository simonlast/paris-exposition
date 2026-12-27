import { ShapeUtils, Vector2, type BufferGeometry } from 'three'
import { Mold } from '../../../geometry/mold.ts'
import { jungmannStock } from './jungmannStock.ts'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'

// Rapport III, plate IX. At this angle the capitals run over the left
// light and part of the central fan. The much smaller ET and raised ie
// follow the larger name. The opposite pale panel is too blurred to read.
const inscription = (() => {
  const g = new Mold()
  const letters: Record<string, number[]> = {
    J: [
      0, 19, 19, 19, 24, 14, 37, 14, 44, 21, 46, 34, 46, 100, 66, 100, 66, 31, 63, 17, 54, 6, 43, 0, 17,
      0, 4, 7,
    ],
    U: [
      0, 100, 19, 100, 19, 31, 22, 21, 29, 15, 41, 15, 49, 22, 51, 34, 51, 100, 70, 100, 70, 30, 66, 16,
      55, 5, 43, 0, 25, 0, 12, 5, 3, 16, 0, 29,
    ],
    N: [0, 0, 0, 100, 18, 100, 55, 39, 55, 100, 73, 100, 73, 0, 55, 0, 18, 61, 18, 0],
    G: [
      69, 77, 50, 77, 43, 85, 31, 85, 23, 78, 19, 63, 19, 36, 23, 22, 32, 15, 43, 15, 51, 23, 51, 40, 35,
      40, 35, 54, 70, 54, 70, 24, 65, 11, 54, 3, 43, 0, 27, 0, 14, 5, 5, 16, 0, 35, 0, 65, 5, 84, 15, 95,
      27, 100, 44, 100, 56, 96, 65, 88,
    ],
    M: [0, 0, 0, 100, 19, 100, 42, 62, 66, 100, 85, 100, 85, 0, 66, 0, 66, 68, 42, 31, 19, 68, 19, 0],
    A: [0, 0, 32, 100, 49, 100, 81, 0, 61, 0, 55, 22, 26, 22, 20, 0],
    E: [0, 0, 0, 100, 66, 100, 66, 84, 20, 84, 20, 59, 57, 59, 57, 43, 20, 43, 20, 16, 66, 16, 66, 0],
    T: [0, 84, 0, 100, 74, 100, 74, 84, 47, 84, 47, 0, 27, 0, 27, 84],
    C: [
      70, 70, 51, 70, 49, 80, 42, 85, 31, 85, 22, 78, 19, 66, 19, 35, 22, 22, 31, 15, 42, 15, 50, 22, 52,
      32, 71, 32, 68, 17, 60, 7, 45, 0, 27, 0, 13, 6, 4, 17, 0, 34, 0, 65, 4, 83, 13, 94, 27, 100, 45,
      100, 60, 93, 67, 84,
    ],
    I: [0, 0, 0, 100, 20, 100, 20, 0],
  }
  function glyph(c: string, x: number, y = 0, s = 1) {
    const p: Vector2[] = []
    for (let i = 0; i < letters[c].length; i += 2) p.push(new Vector2(letters[c][i], letters[c][i + 1]))
    const holes = c === 'A' ? [[new Vector2(30, 37), new Vector2(41, 72), new Vector2(51, 37)]] : []
    const scale = 0.00151 * s
    const k = g.p.length / 3
    for (const [a, b, d] of ShapeUtils.triangulateShape(p, holes)) g.indices.push(k + a, k + b, k + d)
    // Square edges. Backs are buried in the dark fascia.
    for (const loop of [p, ...holes])
      for (const pt of loop) {
        pt.set(x + pt.x * scale, y + pt.y * 0.00205 * s)
        g.p.push(pt.x, pt.y, 0.015)
      }
    for (const loop of [p, ...holes]) {
      if (ShapeUtils.isClockWise(loop) === (loop === p)) loop.reverse()
      for (const [i, a] of loop.entries()) {
        const b = loop[(i + 1) % loop.length]
        const j = g.p.length / 3
        g.p.push(a.x, a.y, 0.015, a.x, a.y, 0, b.x, b.y, 0, b.x, b.y, 0.015)
        g.indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
      }
    }
  }
  Array.from('JUNGMANN').forEach((c, i) =>
    glyph(c, [-1.399, -1.277, -1.147, -1.016, -0.889, -0.739, -0.6, -0.466][i]),
  )
  glyph('E', -0.31, 0, 0.49)
  glyph('T', -0.249, 0, 0.49)
  glyph('C', -0.146)
  glyph('I', -0.022, 0.105, 0.46)
  glyph('E', 0.008, 0.105, 0.46)
  const name = g.geometry()
  name.name = 'JUNGMANN ET Cie'
  return name
})()

// Slender spokes against the glass above the door. The exact scrolls
// are unresolved. Keep the centre open between the two upright ribs.
const fan = (() => {
  const g = new Mold()
  function ring(rx: number, ry: number, r: number) {
    const p: [number, number, number][] = []
    for (let i = 0; i <= 28; i++) {
      const a = (Math.PI * i) / 14
      p.push([rx * Math.sin(a), ry * Math.cos(a), 0])
    }
    g.line(p, r, 5)
  }
  ring(0.399, 0.378, 0.016)
  ring(0.326, 0.353, 0.009)
  for (const s of [-1, 1]) {
    g.line(
      [
        [s * 0.126, 0.336, 0],
        [s * 0.075, -0.172, 0],
        [s * 0.023, -0.322, 0],
        [0, -0.358, 0],
      ],
      0.013,
      5,
    )
    g.line(
      [
        [s * 0.391, 0.197, 0],
        [s * 0.291, 0.054, 0],
        [s * 0.208, -0.133, 0],
        [0, -0.355, 0],
      ],
      0.011,
      5,
    )
    g.line(
      [
        [s * 0.39, -0.084, 0],
        [s * 0.279, -0.236, 0],
        [s * 0.113, -0.333, 0],
      ],
      0.009,
      5,
    )
  }
  const shape = g.geometry()
  shape.name = 'Jungmann · fan'
  return shape
})()

export function jungmann(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const dark = 0x282327,
    frame = 0x4c3930,
    metal = 0xbdac93,
    pale = 0xefe3c8
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    mat = m.bronze,
    angle = 0,
  ) {
    put(cube, mat, c, x, y, z, w, h, d, 0, angle)
  }
  function fillet(
    x: number,
    y: number,
    u: number,
    v: number,
    z: number,
    w: number,
    d: number,
    c: number,
  ) {
    box(
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y) + 0.006,
      w,
      d,
      c,
      m.bronze,
      Math.atan2(v - y, u - x),
    )
  }
  const door = -0.037
  // WNEnd2. The street assembly scales the return vertically at the
  // impost and centres its 2.944 m opening on the projected end.
  box(0, 2.05, -1.538, 2.948, 4.114, 0.044, 0x665041, m.stone)
  box(0, 0.052, -0.778, 2.948, 0.14, 1.564, 0x85786a, m.stone)
  box(0, 3.936, -0.772, 2.948, 0.356, 1.543, 0x58483a, m.stone)
  for (const x of [-1.446, door - 0.411, door + 0.411, 1.446]) {
    box(x, 1.939, -0.802, 0.055, 3.642, 1.467, 0x624736, m.stone)
    box(x, 1.938, -0.044, 0.064, 3.64, 0.109, frame)
    box(x, 1.942, 0.009, 0.024, 3.636, 0.022, metal)
  }
  // Each flank has its own dark toe, lip, clear glass and pointed
  // upper outline. The high, pale band on the right is left unlettered.
  for (const [l, r, base, top] of [
    [-1.446, door - 0.411, 0.397, 3.761],
    [door + 0.411, 1.446, 0.453, 3.417],
  ]) {
    const x = (l + r) / 2,
      w = r - l
    box(x, (base + 0.12) / 2, -0.785, w - 0.048, base - 0.12, 1.499, dark, m.stone)
    box(x, base, -0.766, w - 0.05, 0.043, 1.512, frame)
    box(x, base + 0.018, -0.012, w - 0.053, 0.014, 0.021, metal)
    put(
      plane,
      m.glass.jungmann.material,
      0xffffff,
      x,
      (base + top) / 2,
      -0.039,
      w - 0.038,
      top - base,
      1,
    )
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.028)
      fillet(x, top - 0.112, u, top - 0.448, -0.034, 0.024, 0.021, metal)
      fillet(x, top - 0.153, u, top - 0.489, -0.034, 0.009, 0.021, frame)
    }
  }
  box(0.91, 3.588, -0.072, 1.021, 0.344, 0.1, dark)
  box(0.91, 3.594, -0.021, 0.989, 0.277, 0.018, 0xcdb894, m.ceramic)
  box(0.91, 3.46, -0.01, 1, 0.014, 0.018, metal)
  box(0, 3.932, -0.035, 2.945, 0.35, 0.088, dark, m.stone)
  for (const y of [3.767, 4.09]) box(0, y, 0.012, 2.931, 0.022, 0.022, metal)
  put(inscription, m.stone, pale, 0, 3.839, 0.007, 1, 1, 1)

  put(plane, m.glass.jungmann.material, 0xffffff, door, 3.302, -0.044, 0.788, 0.948, 1)
  put(fan, m.bronze, frame, door, 3.342, -0.024, 1, 1, 1)
  box(door, 2.851, -0.033, 0.78, 0.074, 0.089, frame)
  box(door, 2.852, 0.012, 0.779, 0.019, 0.024, metal)
  // The centre is bright inside AND outside the taper. Use a glazed
  // leaf with fitted metalwork, rather than an opaque diamond panel.
  put(plane, m.glass.jungmann.material, 0xffffff, door, 1.502, -0.042, 0.776, 2.688, 1)
  box(door, 0.177, -0.048, 0.775, 0.109, 0.078, dark)
  for (const s of [-1, 1]) {
    const x = door + s * 0.345
    box(x, 1.521, -0.046, 0.033, 2.604, 0.054, dark)
    box(door, 1.462 + s * 1.245, -0.032, 0.687, 0.028, 0.046, metal)
    for (const d of [-1, 1]) {
      fillet(x, 1.462, door + 0.092 * s, 1.462 + d * 1.245, -0.025, 0.03, 0.039, metal)
      fillet(x - 0.028 * s, 1.462, door + 0.065 * s, 1.462 + d * 1.245, -0.028, 0.01, 0.033, dark)
    }
  }
  // Two short fixings carry the rising dark grip across the leaf.
  for (const s of [-1, 1]) {
    const x = door + s * 0.328,
      y = 1.493 + s * 0.192
    box(x, y, -0.004, 0.083, 0.117, 0.082, frame)
    box(x, y, 0.054, 0.043, 0.05, 0.091, metal)
  }
  fillet(door - 0.346, 1.289, door + 0.346, 1.697, 0.105, 0.061, 0.053, dark)
  fillet(door - 0.322, 1.288, door + 0.322, 1.668, 0.132, 0.012, 0.011, metal)
  jungmannStock(put, m, cube)
}

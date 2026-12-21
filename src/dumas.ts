import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { dumasName, grille, rails } from './dumasName.ts'
import { dumasDisplay } from './dumasDisplay.ts'

// Boutique 29. Numbering and the lamp beyond the door favour ES4.
// The measured opening is centred in the existing pier interval.
export const dumasZ = 25.8
const dark = 0x302927
const both = [-1, 1]

export function dumas(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  roller: T.BufferGeometry,
) {
  const { stone, bronze } = m
  const wire = new Mold()
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = dark,
    mat = bronze,
    turn = 0,
  ) => put(cube, mat, c, x, y, z, w, h, d, 0, 0, turn)
  // Use separate sorting centres for the two ends of the display.
  const front = plane.clone(),
    rear = plane.clone()
  function glass(
    mesh: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn = 0,
  ) {
    for (const back of [0, 1])
      put(
        mesh,
        mesh === front && !back ? m.glass.dumas.material : m.secondaryGlass,
        0xffffff,
        x,
        y,
        z,
        w,
        h,
        1,
        0,
        0,
        turn + Math.PI * back,
      )
  }
  glass(rear, 0, 1.918, -5.51, 3.265, 3.354)
  box(0, 2.999, -5.282, 3.244, 1.094, 0.208, 0x5e5041, stone)
  box(0, 2.452, -5.466, 3.23, 0.046, 0.098)
  box(0, 0.323, -5.462, 3.24, 0.19, 0.105)
  for (const s of both) {
    box(0.403 * s - 0.069, 1.416, -5.456, 0.067, 2.052, 0.093)
    box(s * 1.645, 1.89, -3.595, 0.102, 3.39, 3.64, 0x705440, stone)
    // The outer samples disappear behind the stone reveals. Take
    // the case shoulders into that pocket, returning at the core.
    box(s * 1.782, 1.41, -0.964, 0.049, 2.5, 1.678, 0x644a37, stone)
    box(s * 1.679, 1.414, -1.77, 0.175, 2.49, 0.044, 0x644a37, stone)
    box(s * 1.669, 1.406, -0.121, 0.204, 2.427, 0.048)
    box(s * 1.679, 2.582, -0.948, 0.209, 0.083, 1.646, 0x695241, stone)
    box(s * 1.674, 0.32, -0.956, 0.166, 0.197, 1.656, 0x443636, stone)
    box(s * 1.57, 1.535, -5.382, 0.072, 2.478, 0.245)
  }
  box(0, 3.065, -2.772, 3.21, 1.04, 5.247, 0x695241, stone)
  box(0, 0.173, -2.87, 3.27, 0.115, 5.28, 0x958578, stone)
  // Maciet head. Chevrons break at the same half-period as the
  // lower course. The rolled shade overlaps the highest row.
  box(0, 3.079, -0.101, 3.245, 0.966, 0.122, 0x796d5f, m.valance)
  put(dumasName(), m.stone, 0xfff7db, 0, 2.906, -0.04, 1, 1, 1)
  for (const y of [2.603, 2.885, 3.211, 3.495]) box(0, y, -0.038, 3.218, 0.019, 0.038)
  for (const y of [2.61, 3.223]) {
    for (let row = -1; row <= 1; row++) {
      // Trim each diagonal where it reaches the moulding.
      const low = Math.max(0, -row * 0.5),
        hi = Math.min(1, 1 - row * 0.5)
      for (let i = 0; i < 8; i++) {
        const pt = (v: number) =>
          new T.Vector3(
            -1.595 + 0.39875 * (i + (i % 2 ? 1 - v : v)),
            y + 0.259 * (v + row * 0.5),
            -0.037,
          )
        wire.cord([pt(low), pt(hi)], 0.009, 5)
      }
    }
  }
  put(roller, m.valance, 0xb7a284, 0, 3.526, 0.025, 0.036, 3.158, 0.036, 0, Math.PI / 2)
  box(0, 3.462, 0.011, 3.159, 0.11, 0.033, 0x8b7b67, m.valance)
  for (let i = 0; i < 116; i++) {
    const x = -1.554 + 0.027 * i
    wire.line(
      [
        [x - 0.009, 3.416, 0.022],
        [x, 3.366 + 0.007 * Math.sin(i * 0.81), 0.03],
        [x + 0.009, 3.416, 0.022],
      ],
      0.005,
      4,
    )
  }
  // Broad marble strip and a checked pavement at the recessed leaf.
  box(0, 0.228, -0.197, 3.234, 0.012, 0.85, 0xb4aca0, stone)
  for (let j = 0; j < 5; j++)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.145
      if ((i + j) % 2 === 0 && (j + 0.5) * 0.145 - 0.11 < 0.6 - 0.49 * (Math.abs(x) - 0.398))
        box(x, 0.234, 0.11 - (j + 0.5) * 0.145, 0.145, 0.002, 0.145, 0x645e55, stone)
    }
  glass(front, 0, 1.487, -0.627, 0.8, 2.176)
  box(0, 0.328, -0.623, 0.804, 0.19, 0.067)
  box(0, 2.393, -0.626, 0.8, 0.039, 0.068)
  box(0, 2.52, -0.624, 0.804, 0.104, 0.071)
  // Two flared cases, closed behind the black toe boards.
  for (const s of both) {
    const angle = -s * Math.atan2(0.595, 1.2)
    const w = Math.hypot(1.2, 0.595)
    glass(front, 0.998 * s, 1.51, -0.3295, w, 2.19, angle)
    box(0.998 * s, 0.331, -0.3295, w, 0.197, 0.052, dark, bronze, angle)
    box(0.998 * s, 2.575, -0.3295, w, 0.044, 0.053, dark, bronze, angle)
    box(1.591 * s, 3.071, -0.019, 0.036, 0.95, 0.055)
    box(1.567 * s, 3.51, 0.028, 0.042, 0.109, 0.084)
    box(1.602 * s, 2.302, 0.021, 0.019, 0.613, 0.022, 0xb5a384)
    for (const h of [2.022, 2.099, 2.514]) box(1.6 * s, h, 0.017, 0.049, 0.022, 0.048, 0xb5a384)
    box(1.596 * s, 1.47, -0.052, 0.041, 2.52, 0.12)
    box(0.398 * s, 1.415, -0.627, 0.072, 2.363, 0.079)
    box(0.22 * s, 1.414, -0.61, 0.009, 1.98, 0.013)
    box(s * 0.995, 0.323, -1.204, 1.202, 0.196, 1.154, 0x443636, stone)
    // Splayed triangular forepart of each shelf.
    const shape = new T.BufferGeometry()
    shape.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [s * 0.394, 0.421, -0.627, s * 1.599, 0.421, -0.627, s * 1.599, 0.421, -0.032],
        3,
      ),
    )
    shape.setIndex(s > 0 ? [0, 2, 1] : [0, 1, 2])
    shape.computeVertexNormals()
    put(shape, stone, 0x443636, 0, 0, 0, 1, 1, 1)
    for (const h of [0.598, 0.673, 2.21, 2.275]) {
      wire.line(
        [
          [0, h, -0.609],
          [0.11 * s, h + 0.026, -0.609],
          [0.22 * s, h, -0.609],
        ],
        0.004,
        4,
      )
    }
    wire.line(
      [
        [0.27 * s, 1.656, -0.604],
        [0.3 * s, 1.55, -0.604],
        [0.27 * s, 1.444, -0.604],
        [0.3 * s, 1.338, -0.604],
        [0.27 * s, 1.229, -0.604],
      ],
      0.005,
      4,
    )
  }
  grille(wire)
  for (const y of rails) {
    box(0, y, -0.607, y === 1.229 || y === 1.656 ? 0.75 : 0.446, 0.006, 0.012)
  }
  put(wire.geometry(), bronze, 0x493b30, 0, 0, 0, 1, 1, 1)
  dumasDisplay(put, m, cube)
}

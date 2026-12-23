import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { grille, rails } from './dumasName.ts'

// Boutique 29. Numbering and the lamp beyond the door favour ES4.
// The measured opening is centred in the existing pier interval.
export const dumasZ = 25.8
const dark = 0x302927
const both = [-1, 1]

// The head and the soffit are of one dull sheet, beaten into shallow hollows
// about 16 mm across. Under the fringe, where only soft light comes in, the plate
// shows them as dark cells in a paler net, so they go in and the ridges between
// them stand up. Each is a little different in size and tone.
const repeat = 0.4
function beaten() {
  const n = 512,
    across = 24,
    down = 28
  let seed = 29
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cells: number[][][] = []
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++)
      cells.push([
        [
          ((i + (j % 2) / 2 + 0.62 * (random() - 0.5)) * n) / across,
          ((j + 0.62 * (random() - 0.5)) * n) / down,
        ],
        [random() - 0.5, random() - 0.5, random()],
      ])
  const height = new Uint8Array(n * n * 4),
    tone = new Uint8Array(n * n * 4)
  const near = (d: number) => d - n * Math.round(d / n)
  // Only the cells about a point can be its nearest.
  const at = (i: number, j: number) => cells[((j + down) % down) * across + ((i + 2 * across) % across)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let [first, second, h, t] = [Infinity, Infinity, 0, 0]
      const [ci, cj] = [Math.round((x * across) / n), Math.round((y * down) / n)]
      for (let j = cj - 2; j <= cj + 2; j++)
        for (let i = ci - 3; i <= ci + 2; i++) {
          const [[u, v], [a, b, c]] = at(i, j)
          const [dx, dy] = [near(x - u), near(y - v)]
          const d = Math.hypot(dx, dy)
          if (d < first) {
            second = first
            first = d
            // Each blow leaves its own small tilt.
            h = 0.008 * (a * dx + b * dy)
            t = c
          } else if (d < second) second = d
        }
      // A round pit in each cell, with broad soft ground left between them.
      const size = 8.2 + 1.6 * (t - 0.5)
      const hollow = Math.exp(-((first / size) ** 2)) * Math.min(1, (second - first) / 5 + 0.35)
      const k = 4 * (y * n + x)
      height.fill(255 * Math.max(0, Math.min(1, 0.75 - 0.5 * hollow + h)), k, k + 3)
      // The ridges are worn a little paler than the hollows.
      tone.fill(218 + 24 * (t - 0.5) - 58 * hollow, k, k + 3)
      height[k + 3] = tone[k + 3] = 255
    }
  const [bumpMap, map] = [height, tone].map((data) => {
    const t = new T.DataTexture(data, n, n)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = T.LinearMipmapLinearFilter
    t.magFilter = T.LinearFilter
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  })
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.5, roughness: 0.86 })
}
function sheet(w: number, h: number) {
  const g = new T.PlaneGeometry(w, h)
  const uv = g.attributes.uv
  for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / repeat, (uv.getY(i) * h) / repeat)
  return g
}

export function dumas(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const { stone, bronze } = m
  const wire = new Mold(),
    bars = new Mold()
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
    back = plane.clone()
  function glass(
    mesh: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn = 0,
  ) {
    for (const face of [0, 1])
      put(
        mesh,
        mesh === front && !face ? m.glass.dumas.material : m.secondaryGlass,
        0xffffff,
        x,
        y,
        z,
        w,
        h,
        1,
        0,
        0,
        turn + Math.PI * face,
      )
  }
  glass(back, 0, 1.918, -5.51, 3.265, 3.354)
  box(0, 2.999, -5.282, 3.244, 1.094, 0.208, 0x5e5041, stone)
  box(0, 2.452, -5.466, 3.23, 0.046, 0.098)
  box(0, 0.323, -5.462, 3.24, 0.19, 0.105)
  for (const s of both) {
    box(0.403 * s - 0.069, 1.416, -5.456, 0.067, 2.052, 0.093)
    box(s * 1.645, 1.89, -3.595, 0.102, 3.39, 3.64, 0x705440, stone)
    // The outer samples disappear behind the stone reveals. Take
    // the case shoulders into that pocket, returning at the core.
    box(s * 1.862, 1.41, -0.964, 0.049, 2.5, 1.678, 0x644a37, stone)
    box(s * 1.719, 1.414, -1.77, 0.255, 2.49, 0.044, 0x644a37, stone)
    box(s * 1.709, 1.406, -0.121, 0.284, 2.427, 0.048)
    box(s * 1.719, 2.69, -0.948, 0.289, 0.083, 1.646, 0x695241, stone)
    box(s * 1.714, 0.32, -0.956, 0.246, 0.197, 1.656, 0x443636, stone)
    box(s * 1.57, 1.535, -5.382, 0.072, 2.478, 0.245)
  }
  // The ceiling drops behind the display, which has a pebbled one of its own.
  box(0, 3.065, -3.3, 3.21, 1.04, 4.2, 0x695241, stone)
  box(0, 0.173, -2.87, 3.27, 0.115, 5.28, 0x958578, stone)
  // Boards run through to the river, with open joints.
  for (let i = -13; i <= 13; i++) box(i * 0.118, 0.2309, -2.99, 0.0035, 0.001, 4.7, 0x3d322a, stone)
  // Maciet head. Chevrons break at the same half-period as the
  // lower course. The rolled shade overlaps the highest row.
  box(0, 3.079, -0.103, 3.245, 0.966, 0.122, 0x796d5f, m.valance)
  const hollows = beaten()
  put(sheet(3.245, 0.966), hollows, 0x57524a, 0, 3.079, -0.041, 1, 1, 1)
  put(sheet(3.24, 1.16), hollows, 0x57524a, 0, 2.7, -0.62, 1, 1, 1, Math.PI / 2)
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
        bars.cord([pt(low), pt(hi)], 0.0065, 6)
      }
    }
  }
  // Broad marble strip and a checked pavement at the recessed leaf.
  box(0, 0.228, -0.197, 3.234, 0.012, 0.85, 0xb4aca0, stone)
  for (let j = 0; j < 5; j++)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.145
      if ((i + j) % 2 === 0 && (j + 0.5) * 0.145 - 0.11 < 0.6 - 0.49 * (Math.abs(x) - 0.398))
        box(x, 0.234, 0.11 - (j + 0.5) * 0.145, 0.145, 0.002, 0.145, 0x645e55, stone)
    }
  glass(front, 0, 1.544, -0.627, 0.8, 2.29)
  box(0, 0.328, -0.623, 0.804, 0.19, 0.067)
  box(0, 2.393, -0.626, 0.8, 0.039, 0.068)
  box(0, 2.483, -0.624, 0.804, 0.05, 0.071)
  box(0, 2.688, -0.624, 0.804, 0.022, 0.06)
  // Two flared cases, closed behind the black toe boards.
  for (const s of both) {
    const angle = -s * Math.atan2(0.595, 1.2)
    const w = Math.hypot(1.2, 0.595)
    glass(front, 0.998 * s, 1.56, -0.3295, w, 2.28, angle)
    box(0.998 * s, 0.331, -0.3295, w, 0.197, 0.052, dark, bronze, angle)
    // Its outer end stops behind the head.
    box(0.938 * s, 2.686, -0.3593, w - 0.134, 0.044, 0.053, dark, bronze, angle)
    box(1.591 * s, 3.071, -0.019, 0.036, 0.95, 0.055)
    box(1.567 * s, 3.51, 0.028, 0.042, 0.109, 0.084)
    box(1.602 * s, 2.302, 0.021, 0.015, 0.613, 0.017, 0x8d8475)
    for (const h of [2.022, 2.099, 2.514]) box(1.6 * s, h, 0.017, 0.036, 0.02, 0.038, 0x8d8475)
    box(1.596 * s, 1.415, -0.052, 0.041, 2.35, 0.12)
    box(0.398 * s, 1.466, -0.627, 0.072, 2.465, 0.079)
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
    for (const h of [0.511, 0.573, 2.276, 2.341]) {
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
  // Two more rails cross the whole leaf, and a small lever stands at its left edge.
  for (const y of [0.713, 2.181]) box(0, y, -0.607, 0.75, 0.007, 0.012)
  box(-0.351, 1.272, -0.578, 0.018, 0.05, 0.01)
  box(-0.305, 1.277, -0.557, 0.1, 0.012, 0.012)
  put(wire.geometry(), bronze, 0x241d1a, 0, 0, 0, 1, 1, 1)
  put(bars.geometry(), bronze, 0x39322c, 0, 0, 0, 1, 1, 1)
  // The river door repeats the leading and the notice.
  const rear = new Mold()
  grille(rear)
  for (const s of both) {
    rear.line(
      [
        [0.22 * s, 0.42, -0.606],
        [0.22 * s, 2.39, -0.606],
      ],
      0.0045,
      4,
    )
    for (const h of [2.21, 2.275])
      rear.line(
        [
          [0, h, -0.606],
          [0.11 * s, h + 0.026, -0.606],
          [0.22 * s, h, -0.606],
        ],
        0.004,
        4,
      )
    rear.line(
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
  put(rear.geometry(), bronze, 0x241d1a, -0.069, 0, -4.852, 1, 1, 1)
  box(-0.069, 2.08, -5.459, 0.75, 0.007, 0.012)
  for (const y of rails) {
    const w = y === 1.229 || y === 1.656 ? 0.75 : 0.446
    box(-0.069, y, -5.459, w, 0.006, 0.012)
  }
  // Skirts, gowns, cards, letters and the room, tools/storefront/dumas.mjs
  for (const { geometry, material } of m.dumas) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}

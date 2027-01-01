import * as T from 'three'
import { wireEdges } from '../../kit/wire.ts'

// Parts that Poiret's three barges share.
export const milk = 0xf1e9d8,
  wine = 0x985437 // rust, against the white posts in A73765X
export const deckThickness = 0.15

export function panel(vertices: number[], name: string) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  g.name = name
  return g
}

// Use six chords on the long inboard spans. Retain four on the
// shorter spans on the opposite side.
export const netChords = 6
export function cord(sag: number, pitch = 1) {
  return new T.QuadraticBezierCurve3(
    new T.Vector3(-pitch / 2, 0, 0),
    new T.Vector3(0, -sag * 2, 0),
    new T.Vector3(pitch / 2, 0, 0),
  )
}

// A47104S x1246–1462 y739–977. A rigid guard for Amours and the
// inclined access paths. A73765X x610–1165 y1210–1315 shows a hanging
// mesh instead on the quay side of Délices. Use the exact chords
// of the rope and interpolate between them to anchor every strand.
export type Span = { curve: T.QuadraticBezierCurve3; center: number }
export function meshGuard(spans?: Span[], tall = 0.43, rows = 7) {
  const v: number[] = []
  function wire(x: number, y: number, w: number, h: number, z: number, drop = 0) {
    const a = [x, y, z],
      b = [x + w, y + drop, z],
      c = [x + w, y + drop + h, z],
      d = [x, y + h, z]
    v.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  if (spans) {
    for (const { curve, center } of spans) {
      const path = curve.getSpacedPoints(netChords)
      const cells = Math.round((curve.v2.x - curve.v0.x) / 0.057)
      for (let i = 1; i < cells; i++) {
        const x = T.MathUtils.lerp(curve.v0.x, curve.v2.x, i / cells)
        const k = path.findIndex((p) => p.x >= x)
        const a = path[k - 1],
          b = path[k]
        const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
        wire(center + x - 0.0025, y, 0.005, tall, 0)
      }
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        for (let k = 1; k < rows; k++)
          wire(center + a.x, a.y + (k * tall) / rows - 0.0025, b.x - a.x, 0.005, 0.002, b.y - a.y)
      }
    }
    return wireEdges(panel(v, 'Délices net'))
  }
  for (let i = 1; i < 34; i++) wire(i / 34 - 0.001, 0, 0.002, 0.611, 0)
  for (let i = 1; i < 13; i++) wire(0, (i * 0.611) / 13, 1, 0.005, 0.002)
  return wireEdges(panel(v, 'amours-net'))
}

// A73765X: close-fitting gores with an independent scalloped skirt and a fringe of cords.
// Render the same membrane from above and below. A second skin would
// double the triangles and put two shadow casters in the same plane.
export function canopy() {
  // In A73765X the first yellow cap rises ~60 px in 277. Its hem
  // hangs another 19–39 px, spanning five lobes across the visible half.
  const positions: number[] = [0, 0.52, 0],
    normals: number[] = [0, 1, 0],
    indices: number[] = []
  const sides = 120
  const add = (a: number, r: number, y: number, tilt: number, twist = 0) => {
    positions.push(r * Math.cos(a), y, r * Math.sin(a))
    const n = new T.Vector3(Math.cos(a + twist), tilt, Math.sin(a + twist)).normalize()
    normals.push(n.x, n.y, n.z)
    return positions.length / 3 - 1
  }
  const ring = (at: (a: number) => number) =>
    Array.from({ length: sides }, (_, j) => at((2 * Math.PI * j) / sides))
  const band = (upper: number[], lower: number[]) =>
    upper.forEach((a, j) => {
      const b = upper[(j + 1) % sides]
      indices.push(a, b, lower[j], b, lower[(j + 1) % sides], lower[j])
    })
  // The cloth is drawn in by a hair's breadth halfway between the ten ribs.
  const drawnIn = (a: number) => 0.5 - 0.5 * Math.cos(10 * a)
  const edge = (a: number): [r: number, y: number] => [
    1 - 0.012 * drawnIn(a),
    0.089 - 0.013 * drawnIn(a),
  ]
  // Smooth folds run out from the ribs and die away towards the tip. The normals come from
  // the profile y = .52 - .05 r - .391 r² of the cap.
  const cap = [0.3, 0.54, 0.78, 1].map((r) =>
    ring((a) => {
      const [out, low] = edge(a),
        fold = r * r * (0.125 * Math.sin(10 * a) + 0.048 * Math.sin(20 * a))
      const y = 0.52 - 0.05 * r - 0.391 * r * r + r ** 4 * (low - 0.079)
      return add(a, r * out, y, 1 / (0.05 + 0.782 * r), fold)
    }),
  )
  indices.push(...cap[0].flatMap((k, j) => [0, cap[0][(j + 1) % sides], k]))
  cap.slice(1).forEach((lower, i) => band(cap[i], lower))
  // How the slack hangs between the ribs, as far down as the ends of the cords.
  const hem = (a: number) => {
    const span = Math.abs(Math.sin(5 * a)),
      sag = span * (0.72 + 0.28 * span)
    const drop = 0.134 + 0.007 * Math.cos(3 * a) - 0.005 * Math.cos(7 * a)
    const fold = 15 * a + 0.46 * Math.sin(3 * a)
    return {
      r: 0.998 - 0.01 * sag + 0.008 * Math.cos(fold),
      y: -0.042 - drop * sag,
      tilt: 0.023 * Math.cos(fold),
      twist: 0.12 * Math.sin(fold),
    }
  }
  // Independent normals at the crease.
  const top = ring((a) => add(a, ...edge(a), 0.09))
  const cords = 0.062
  const sewn = ring((a) => {
    const { r, y, tilt, twist } = hem(a)
    return add(a, r, y + cords, tilt, twist)
  })
  band(top, sewn)
  // Some ninety tufts of five cords, with about nine pixels between them in A73765X, where a lobe
  // is 80 wide. Each cord is a narrow strip, turned a little its own way.
  const tufts = 90
  for (let k = 0; k < 5 * tufts; k++) {
    const tuft = Math.floor(k / 5),
      wild = (n: number) => Math.sin(k * 12.9898 + n * 78.233)
    // The tuft spreads a little at its lower end, and hangs askew.
    const middle = (k % 5) - 2
    const at = (spread: number, askew: number) =>
      ((tuft + 0.5 + 0.17 * spread * middle + 0.1 * askew * Math.sin(2.1 * tuft)) * 2 * Math.PI) / tufts
    const wide = 0.0056,
      turn = 0.45 * wild(1)
    const rows = [0, 0.5, 1].map((t) => {
      const a = at(1.06 - 0.04 * t, t),
        { r, y } = hem(a)
      const half = (t === 1 ? 0.6 : 1) * wide
      const level = y + 1.12 * cords * (1 - t) + (t === 1 ? 0.007 * wild(2) : 0)
      const out = r + 0.002 + 0.005 * t * wild(3)
      return [-1, 1].map((s) => {
        const index = add(a, out, level, 0, turn)
        positions[3 * index] -= s * half * Math.sin(a + turn)
        positions[3 * index + 2] += s * half * Math.cos(a + turn)
        return index
      })
    })
    for (const [n, [a, b]] of rows.slice(0, 2).entries()) {
      const [c, d] = rows[n + 1]
      indices.push(a, b, c, b, d, c)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret canopy'
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setIndex(indices)
  return g
}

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

// A73765X: close-fitting gores with an independent scalloped skirt.
// Render the same membrane from above and below. A second skin would
// double the triangles and put two shadow casters in the same plane.
export function canopy() {
  // In A73765X the first yellow cap rises ~60 px in 277. Its hem
  // hangs another 19–39 px, spanning five lobes across the visible half.
  const positions: number[] = [0, 0.52, 0],
    normals: number[] = [0, 1, 0],
    indices: number[] = []
  const add = (a: number, r: number, y: number, tilt: number, twist = 0) => {
    positions.push(r * Math.cos(a), y, r * Math.sin(a))
    const n = new T.Vector3(Math.cos(a + twist), tilt, Math.sin(a + twist)).normalize()
    normals.push(n.x, n.y, n.z)
  }
  // Keep the apex and ribs. Derive the cloth normals from the curved
  // profile y = .52 - .05 r - .39 r² instead of averaging unequal faces.
  const step = Math.PI / 10
  for (let j = 0; j < 10; j++) add(j * 2 * step, 0.54, 0.379, 1 / 0.471)
  for (let j = 0; j < 20; j++) add(j * step, 1 - 0.012 * (j % 2), 0.089 - 0.013 * (j % 2), 1 / 0.83)
  // Independent normals at the crease. Use three short chords per half lobe
  // to carry the slack along the hanging edge.
  // Extra endpoints close the UV seam. X counts fringe intervals,
  // Y measures height above the scalloped bottom in metres.
  const uv: number[] = Array.from({ length: 31 * 2 }, (_, i) => (i % 2 ? 0.35 : 0))
  for (let j = 0; j <= 20; j++) {
    const y = 0.089 - 0.013 * (j % 2)
    add((j % 20) * step, 1 - 0.012 * (j % 2), y, 0.09)
    uv.push(j * 4.5, 0.81 * (y + 0.042 + 0.134 * (j % 2)))
  }
  for (let j = 0; j <= 60; j++) {
    uv.push(j * 1.5, 0)
    const a = ((j % 60) * step) / 3
    const span = Math.sin(((j % 6) * Math.PI) / 6)
    const sag = span * (0.72 + 0.28 * span)
    const drop = 0.134 + 0.007 * Math.cos(3 * a) - 0.005 * Math.cos(7 * a)
    const fold = 15 * a + 0.46 * Math.sin(3 * a)
    const radius = 0.998 - 0.01 * sag + 0.008 * Math.cos(fold)
    add(a, radius, -0.042 - drop * sag, 0.023 * Math.cos(fold), 0.12 * Math.sin(fold))
  }
  for (let j = 0; j < 10; j++) {
    const a = 1 + j,
      b = 1 + ((j + 1) % 10)
    const i = 11 + j * 2,
      n = 11 + ((j * 2 + 2) % 20)
    indices.push(0, b, a, a, i + 1, i, a, b, i + 1, b, n, i + 1)
  }
  for (let j = 0; j < 20; j++) {
    const a = 31 + j,
      b = a + 1
    const i = 52 + j * 3,
      n = i + 3
    indices.push(a, i + 1, i, a, i + 2, i + 1, a, b, i + 2, b, n, i + 2)
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret canopy'
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

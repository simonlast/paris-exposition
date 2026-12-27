import * as T from 'three'
import { acropoleHeights, acropoleUnit } from '../places/bridge/shops/acropoleCast.ts'
import { archHeights, archUnit, pierHeights, pierUnit } from '../places/bridge/bridgeCasts.ts'
import { grid } from '../geometry/measures.ts'

// Both are the carvings themselves, solved from the plates by tools/sculpture:
// the panel over the shops from A47195, the repeating front of the arches from
// eight copies of its tile in A47154.
export function carving(kind: 'panel' | 'repeat' = 'panel') {
  const repeat = kind === 'repeat'
  const [nx, ny] = repeat ? [240, 240] : [360, 226]
  const depth = new Float32Array((nx + 1) * (ny + 1))
  if (repeat) {
    const bytes = atob(archHeights)
    for (let y = 0; y <= ny; y++)
      for (let x = 0; x <= nx; x++)
        depth[y * (nx + 1) + x] = bytes.charCodeAt((y % ny) * nx + (x % nx)) * archUnit
  } else {
    const bytes = atob(acropoleHeights)
    // The profile below prints 1 at 0.385 mm once street.ts scales the panel.
    for (let i = 0; i < depth.length; i++) depth[i] = (bytes.charCodeAt(i) * acropoleUnit) / 0.3848
  }
  const geo = grid(nx, ny)
  const pos = geo.attributes.position
  // Folded panels read only color.x, including through both transitions.
  // The repeating arch source still uses RGB.
  const channels = repeat ? 3 : 1
  const colors = new T.BufferAttribute(new Float32Array(pos.count * channels), channels)
  // The edge of an isolated cast sees open space. The repeated panel
  // sees the adjacent tile, skipping the duplicated endpoint on each axis.
  // Compute the sample offsets once per row/column, outside the inner loop.
  const taps = [1, 3, 6, 12, 24]
  function neighbours(size: number, stride: number) {
    return Array.from({ length: size + 1 }, (_, u) =>
      [-1, 1].map((sign) =>
        taps.map((k) => {
          const v = u + k * sign
          if (repeat) return (((v + size) % size) - u) * stride
          return v < 0 || v > size ? 0 : (v - u) * stride
        }),
      ),
    )
  }
  const across = neighbours(nx, 1),
    down = neighbours(ny, nx + 1)
  // Physical dimensions of a typical cast, in millimetres.
  const sx = repeat ? 960 : 2754
  const sy = repeat ? 980 : 1730
  const widths = taps.map((k) => 1 / (18 + (k * sx) / nx))
  const heights = taps.map((k) => 1 / (18 + (k * sy) / ny))
  for (let i = 0; i < pos.count; i++) {
    const x = i % (nx + 1),
      y = Math.floor(i / (nx + 1))
    let shade = 0,
      z = depth[i] * 4
    for (let axis = 0; axis < 2; axis++) {
      const row = axis === 0 ? across[x] : down[y]
      const weights = axis === 0 ? widths : heights
      for (let side = 0; side < 2; side++) {
        const offset = row[side]
        z += depth[i + offset[0]]
        let horizon = 0
        for (let t = 0; t < taps.length; t++)
          horizon = Math.max(horizon, (depth[i + offset[t]] - depth[i]) * weights[t])
        shade += Math.min(1, horizon)
      }
    }
    const edge = repeat ? 2 : Math.min(x, y, nx - x, ny - y)
    pos.setZ(i, (z / 8 + 2) * (repeat ? 0.001 : 0.00074) * Math.min(edge * 0.6, 1))
    // The tone of the plates already darkens the creases.
    const recess = repeat ? 0.02 : 0.05
    const ao = (1 - recess * shade) * (repeat ? 1 : 0.76 + 0.24 * Math.min(1, edge * 0.33))
    if (repeat) colors.setXYZ(i, ao, ao, ao)
    else colors.setX(i, ao)
  }
  geo.setAttribute('color', colors)
  geo.computeVertexNormals()
  return geo
}

// The panel that hangs on the wide piers, one unit wide and high. Its grid
// follows the outline: a sagging head, square shoulders and two curves to a
// point. A last ring of points runs back into the wall.
const outline = [
  [0, 1408],
  [0.02, 1379],
  [0.04, 1355],
  [0.08, 1322],
  [0.12, 1295],
  [0.22, 1235],
  [0.3, 1197],
  [0.4, 1155],
  [0.51, 1108],
  [0.62, 1068],
  [0.73, 1041],
  [0.83, 1022],
  [1, 996],
]
export function hanging() {
  const bytes = atob(pierHeights)
  const [columns, lines] = [160, 472]
  const [wide, tall, top] = [480, 1416, 6] // the solved field, 2 mm a unit
  const [nx, ny] = [200, 560] // a point every 5 mm, closer than on the panels over the shops
  const height = (x: number, y: number) => {
    const u = Math.min(Math.max((x / wide) * columns, 0), columns - 0.001),
      v = Math.min(Math.max((y / tall) * lines, 0), lines - 0.001)
    const i = Math.floor(u),
      j = Math.floor(v)
    const at = (a: number, b: number) => bytes.charCodeAt((j + b) * (columns + 1) + i + a)
    const near = at(0, 0) * (1 - u + i) + at(1, 0) * (u - i),
      far = at(0, 1) * (1 - u + i) + at(1, 1) * (u - i)
    return (near * (1 - v + j) + far * (v - j)) * pierUnit * 0.001
  }
  const geo = grid(nx, ny)
  const { position, normal } = geo.attributes
  const color = new T.BufferAttribute(new Float32Array(position.count), 1)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const wall = i === 0 || j === 0 || i === nx || j === ny
      const s = Math.min(Math.max((i - 1) / (nx - 2), 0), 1) * 2 - 1,
        t = Math.min(Math.max((j - 1) / (ny - 2), 0), 1)
      const u = Math.abs(s)
      const k = Math.max(
        1,
        outline.findIndex(([a]) => a >= u),
      )
      const [a, b] = [outline[k - 1], outline[k]]
      const foot = a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])
      const y = T.MathUtils.lerp(66 - 60 * u * u, foot, t)
      const x = wide / 2 + s * 238
      const rim = Math.min(i, j, nx - i, ny - j) === 1
      // The floor of a pocket stays just clear of the shaft behind it.
      const z = wall ? -0.02 : rim ? 0.034 : 0.005 + height(x, y)
      const n = j * (nx + 1) + i
      position.setXYZ(n, x / wide - 0.5, 0.5 - (y - top) / 1402, z)
      color.setX(n, wall ? 0.62 : 1)
    }
  geo.setAttribute('color', color)
  geo.computeVertexNormals()
  // The front keeps its own normals at the arris. The map bends them further.
  for (let n = 0; n < position.count; n++) if (position.getZ(n) > 0.02) normal.setXYZ(n, 0, 0, 1)
  geo.name = 'Pier panel'
  return geo
}

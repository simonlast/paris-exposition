import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// Plate 37, Fig. 8. Local x increases to the right in the print. Heights
// are above the pavement at the shop centre. Maciet 309-20-69b gives
// the profile and tripod foot of the standard lamp, not its final station.
export function herbstDisplay(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const pair = [-1, 1]
  const floor = 0.285,
    walnut = 0x6a5348,
    edge = 0x826953,
    dark = 0x382f2b,
    bronze = 0x625746
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rx = 0) =>
    put(cube, m.stone, c, x, y, z, w, h, d, rx)
  // Rectangular struts with their long axis along the segment.
  function rod(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
    c: number,
  ) {
    const x = bx - ax,
      y = by - ay,
      z = bz - az
    put(
      cube,
      m.bronze,
      c,
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      r,
      Math.hypot(x, y, z),
      r,
      Math.atan2(z, y),
      -Math.atan2(x, Math.hypot(y, z)),
    )
  }
  // Four folded faces descending from the rectangular rim to the boss.
  // The triangle immediately above the curtain is on the porch side.
  const shade = new T.ConeGeometry(1, 1, 4, 1, false, Math.PI / 4).toNonIndexed()
  shade.rotateX(Math.PI)
  shade.computeVertexNormals()
  function lamp(x: number, y: number, z: number, w: number, d: number, h: number, ceiling: boolean) {
    put(shade, m.opal, ceiling ? 0xb7b0a2 : 0xa29a8c, x, y - h / 2, z, w / Math.SQRT2, h, d / Math.SQRT2)
    const r = ceiling ? 0.015 : 0.012
    for (const i of pair) {
      const a = x + (i * w) / 2,
        b = z + (i * d) / 2
      rod(x - w / 2, y, b, x + w / 2, y, b, r, bronze)
      rod(a, y, z - d / 2, a, y, z + d / 2, r, bronze)
      for (const j of pair) rod(x, y - h, z, a, y, z + (j * d) / 2, r, bronze)
    }
    if (ceiling) {
      for (const i of pair) rod(x + i * 0.071, y - h * 0.76, z + d * 0.12, x, y, z + d / 2, r, bronze)
    } else {
      rod(x, y - h, z, x - 0.107, y, z + d / 2, r, dark)
    }
  }
  lamp(-0.011, 2.763, -0.459, 1.156, 0.44, 0.208, true)
  const lx = -0.216,
    lz = -4.16
  lamp(lx, 2.092, lz, 0.506, 0.432, 0.194, false)
  box(lx, 1.177, lz, 0.076, 1.458, 0.073, dark)
  rod(lx - 0.03, 0.461, lz + 0.038, lx - 0.03, 1.925, lz + 0.038, 0.01, bronze)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    const x = lx + 0.256 * Math.cos(a),
      z = lz + 0.256 * Math.sin(a)
    rod(x, floor + 0.016, z, lx, 0.498, lz, 0.028, dark)
    box(x, floor + 0.009, z, 0.036, 0.018, 0.036, dark)
  }

  // Maciet 71c. The padded surfaces roll over the edge of a clipped
  // eight-sided frame. Firmer upholstery over the back and arms.
  const cloth = 0x564a43
  function pad(cut: number, crown: number) {
    const g = new T.BufferGeometry()
    const p: number[] = [],
      index: number[] = []
    const r = 0.5 - cut
    const plan = [
      [-0.5, -r],
      [-0.5, r],
      [-r, 0.5],
      [r, 0.5],
      [0.5, r],
      [0.5, -r],
      [r, -0.5],
      [-r, -0.5],
    ]
    for (const [scale, h] of [
      [0.92, -0.5],
      [1, -0.435],
      [1, 0.5 - crown],
      [0.96, 0.57 - crown],
      [0.71, 0.5 - crown * 0.38],
    ]) {
      const base = p.length / 3
      for (const [j, [x, z]] of plan.entries()) {
        p.push(x * scale, h, z * scale)
        if (base) {
          const a = base + j,
            b = base + ((j + 1) % 8)
          index.push(a - 8, b - 8, a, b - 8, b, a)
        }
      }
    }
    const top = p.length / 3
    p.push(0, 0.5, 0)
    for (let i = 0; i < 8; i++) index.push(top - 8 + i, top - 8 + ((i + 1) % 8), top)
    for (let i = 1; i < 7; i++) index.push(0, i + 1, i)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  const soft = pad(0.042, 0.21),
    ottoman = pad(0.152, 0.33)
  const cx = 0.716,
    cz = -3.86
  for (const side of pair) {
    for (const end of pair) {
      for (const split of pair)
        box(cx + side * 0.319 + split * 0.029, 0.408, cz + end * 0.298, 0.026, 0.246, 0.046, dark)
      box(cx + side * 0.344, 0.755, cz + end * 0.348, 0.047, 0.432, 0.044, dark)
    }
    put(soft, m.stone, cloth, cx + side * 0.347, 0.754, cz, 0.088, 0.684, 0.372, Math.PI / 2)
    box(cx + side * 0.347, 0.958, cz, 0.054, 0.04, 0.729, dark)
    box(cx + side * 0.32, 0.47, cz, 0.052, 0.083, 0.6, walnut)
    box(cx, 0.47, cz + side * 0.298, 0.62, 0.083, 0.045, walnut)
  }
  box(cx, 0.546, cz, 0.793, 0.078, 0.735, dark)
  put(soft, m.stone, cloth, cx, 0.644, cz + 0.045, 0.614, 0.14, 0.641)
  put(soft, m.stone, cloth, cx, 0.81, cz - 0.309, 0.615, 0.121, 0.484, Math.PI / 2)
  // Overlap at right is visible but the depth separation is uncertain.
  const ox = 0.873,
    oz = -1.53
  for (const side of pair) {
    for (const end of pair)
      for (const split of pair)
        box(ox + side * 0.191 + split * 0.023, 0.38, oz + end * 0.201, 0.022, 0.19, 0.034, dark)
    box(ox + side * 0.196, 0.42, oz, 0.026, 0.077, 0.396, walnut)
    box(ox, 0.42, oz + side * 0.201, 0.373, 0.077, 0.034, walnut)
  }
  put(ottoman, m.stone, dark, ox, 0.488, oz, 0.594, 0.076, 0.525)
  put(ottoman, m.stone, cloth, ox, 0.568, oz, 0.611, 0.128, 0.54)

  // Staggered shelves, raised stand and sloping folio. Preserve the
  // open dark rectangle beneath the central shelf.
  const desk = -3.063
  for (const side of pair) {
    for (const end of pair)
      box(-0.279 + side * 0.275, 0.573, desk + end * 0.153, 0.035, 0.576, 0.036, edge)
    box(-0.65, 0.39, desk + side * 0.145, 0.256, 0.21, 0.039, edge)
  }
  box(-0.65, 0.659, desk, 0.306, 0.346, 0.4, walnut)
  box(-0.303, 0.57, desk, 0.559, 0.029, 0.367, walnut)
  box(-0.365, 0.843, desk, 0.789, 0.03, 0.414, walnut)
  box(-0.681, 0.924, desk + 0.019, 0.211, 0.02, 0.264, dark, 0.58)
  box(-0.681, 0.935, desk + 0.026, 0.184, 0.007, 0.241, 0xc6baa8, 0.58)
  for (const s of pair)
    for (const e of pair)
      rod(
        0.125 + s * 0.084,
        floor,
        -3.43 + e * 0.109,
        0.125 + s * 0.084,
        0.899,
        -3.43 + e * 0.109,
        0.018,
        bronze,
      )
  for (const y of [0.628, 0.898]) box(0.125, y, -3.43, 0.219, 0.018, 0.274, walnut)

  // Table ornaments are resolved as light and dark volumes only.
  const bowl = new T.LatheGeometry(
    [
      [0, 0],
      [0.45, 0],
      [0.49, 0.2],
      [0.8, 0.38],
      [1, 0.87],
      [0.87, 1],
      [0.78, 0.8],
      [0.63, 0.51],
      [0, 0.33],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  for (const [x, y, z, r, h, c] of [
    [-0.268, 0.858, desk, 0.063, 0.042, 0x382d21],
    [-0.057, 0.858, desk, 0.047, 0.089, dark],
    [0.123, 0.907, -3.43, 0.071, 0.055, edge],
    [0.123, 0.637, -3.43, 0.078, 0.051, 0x594035],
  ])
    put(bowl, m.ceramic, c, x, y, z, r, h, r)
  box(-0.135, 0.937, desk - 0.054, 0.099, 0.158, 0.024, edge)
  const ring = new T.TorusGeometry(0.018, 0.0045, 5, 12)
  for (let i = 0; i < 4; i++)
    put(ring, m.bronze, 0xc5b493, -0.135, 0.88 + 0.038 * i, desk - 0.04, 1, 1, 1)

  // The narrow verticals behind the left pane resemble the folios on
  // 69b's low stand. The print does not resolve individual volumes.
  const stand = -1.012,
    front = -1.155
  for (const side of pair) {
    box(stand, 0.38, front + side * 0.145, 0.496, 0.19, 0.042, dark)
    box(stand + side * 0.233, 0.555, front, 0.033, 0.286, 0.301, walnut)
  }
  box(stand, 0.452, front, 0.484, 0.038, 0.302, edge)
  box(stand, 0.713, front, 0.518, 0.035, 0.37, dark)
  for (const [x, h, w, tilt, c] of [
    [-0.181, 0.208, 0.035, 0.13, edge],
    [-0.138, 0.206, 0.037, 0.138, walnut],
    [-0.098, 0.19, 0.038, 0.135, 0x716459],
    [-0.047, 0.213, 0.046, 0.083, 0xbbae95],
    [0.012, 0.196, 0.043, 0, walnut],
    [0.056, 0.204, 0.033, 0, edge],
    [0.147, 0.171, 0.037, -0.51, 0x53483d],
  ]) {
    const y = 0.466 + (h * Math.cos(tilt) + w * Math.abs(Math.sin(tilt))) / 2
    put(cube, m.stone, c, stand + x, y, front, w, h, 0.257, 0, tilt)
    put(cube, m.stone, 0x928473, stand + x, y, front + 0.124, w * 0.68, h - 0.012, 0.015, 0, tilt)
  }
  // A blank card, the inset folio and the stepped plinth directly
  // behind it. No wording is recoverable at the scale of plate 37.
  box(-0.16, 0.394, -1.519, 0.425, 0.218, 0.355, 0x66564b)
  box(-0.16, 0.518, -1.519, 0.409, 0.034, 0.342, dark)
  box(-0.16, 0.548, -1.519, 0.461, 0.034, 0.39, edge)
  box(-0.15, 0.578, -1.51, 0.309, 0.026, 0.231, walnut)
  box(-0.15, 0.588, -1.508, 0.294, 0.009, 0.224, 0x9e9381)
  box(-0.16, 0.366, -1.334, 0.327, 0.161, 0.02, 0x766651)
  box(-0.311, 0.331, -1.319, 0.143, 0.081, 0.011, 0xbdb19c)
}

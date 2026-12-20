import * as T from 'three'
import { layer, Mold } from './geometry/mold.ts'
import { britishFrame, tintedCasting } from './britishMetal.ts'

type P = [number, number, number]
const V = ([x, y, z]: P) => new T.Vector3(x, y, z)
const path = (n: number, at: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => at(i / n))

// Entrance-local dimensions. A45534 resolves the folds and hanging lines.
// A45536 separates the corner arches and shorter side blades.
export function britishCrown(scene: T.Scene) {
  const parts = new Map<number, Mold>()
  const pale = layer(parts, 0xc7af96),
    trim = layer(parts, 0xaf9779),
    rim = layer(parts, 0x776458),
    wire = layer(parts, 0x614f40),
    band = layer(parts, 0xb29d81)

  // A closed section with independent normals at each fold. Winding
  // follows the perimeter in the horizontal (x,z) plane.
  function loft(m: Mold, low: P[], high: P[]) {
    const n = low.length
    if (low.reduce((a, p, i) => a + p[0] * low[(i + 1) % n][2] - p[2] * low[(i + 1) % n][0], 0) < 0) {
      low.reverse()
      high.reverse()
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      m.span(1, (k) => [V(k ? low[j] : low[i]), V(k ? high[j] : high[i])], true)
    }
    const a = low.map((p) => m.vertex(V(p))),
      b = high.map((p) => m.vertex(V(p)))
    if (n > 6) {
      // Narrow ridges are concave at the shoulder. A fan from the back
      // centre avoids reversed triangles in the high and low caps.
      const middle = (r: P[]) =>
        m.vertex(V([(r[0][0] + r[1][0]) * 0.5, (r[0][1] + r[1][1]) * 0.5, r[0][2] + 0.02]))
      const centre = middle(low),
        top = middle(high)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        m.indices.push(centre, a[i], a[j], top, b[j], b[i])
      }
    } else {
      for (let i = 1; i < n - 1; i++) m.indices.push(a[0], a[i], a[i + 1], b[0], b[i + 1], b[i])
    }
  }
  function block(m: Mold, x: number, y: number, z: number, w: number, h: number, d: number) {
    const row = (v: number): P[] => [
      [x - w / 2, v, z - d / 2],
      [x + w / 2, v, z - d / 2],
      [x + w / 2, v, z + d / 2],
      [x - w / 2, v, z + d / 2],
    ]
    loft(m, row(y), row(y + h))
  }
  // The dark junction and lighter projecting roll are continuous beneath the folds.
  block(rim, 0, 12.382, -0.855, 8.22, 0.089, 2.044)
  block(trim, 0, 12.461, -0.855, 8.26, 0.062, 2.02)
  pale.line(
    [
      [-4.11, 12.494, 0.146],
      [4.11, 12.494, 0.146],
    ],
    0.051,
    8,
  )
  for (let j = -2; j <= 2; j++) {
    block(rim, 1.17 * j, 12.364, 0.172, 0.156, 0.172, 0.089)
    trim.line(
      [
        [1.17 * j - 0.074, 12.498, 0.166],
        [1.17 * j + 0.074, 12.498, 0.166],
      ],
      0.059,
      6,
    )
  }

  // Upright blades alternate a wide plane with a narrow folded ridge.
  // The slight fan is also present in A45535.
  for (let i = -10; i <= 10; i++) {
    const rise = (u: number) => 13.49 - 0.245 * (u / 10) ** 2
    function strip(top: boolean): P[] {
      const w = top ? 0.176 : 0.169
      const x = 2 * i * w,
        y = top ? rise(i) : 12.512,
        z = top ? 0.217 : 0.14
      const e = top ? 0.102 : 0
      const a = top ? rise(i - 0.5) - e : y,
        b = top ? rise(i + 0.5) - e : y
      return [
        [x - w, a, -0.129],
        [x + w, b, -0.129],
        [x + w, b, 0.006],
        [x + 0.036, y - e * 0.265, z - 0.068],
        [x + 0.008, y, z],
        [x - 0.008, y, z],
        [x - 0.036, y - e * 0.265, z - 0.068],
        [x - w, a, 0.006],
      ]
    }
    loft(pale, strip(false), strip(true))
  }

  // Five pale scallops in the wall below the darker top bead.
  const drip: P[] = [[-2.994, 12.241, 0.009]]
  for (let j = -2; j <= 2; j++) {
    const x = 1.17 * j
    drip.push(
      [x - 0.241, 12.241, 0.009],
      ...path(8, (t) => [
        x - 0.177 * Math.cos(Math.PI * t),
        12.241 - 0.205 * Math.sin(Math.PI * t),
        0.009,
      ]),
      [x + 0.241, 12.241, 0.009],
    )
  }
  drip.push([2.994, 12.241, 0.009])
  band.line(drip, 0.014, 5)

  // Fine arches split into paired drops, each with a tiny flaring foot.
  function drop(x: number, y: number, z: number, front = false) {
    const u = front ? 1 : 0,
      v = front ? 0 : 1
    wire.line(
      [
        [x - 0.044 * u, y - 0.016, z - 0.044 * v],
        [x, y + 0.019, z],
        [x + 0.044 * u, y - 0.016, z + 0.044 * v],
      ],
      0.012,
      4,
    )
    const tip = (r: number, h: number): P[] => [
      [x - r, h, z],
      [x, h, z + r],
      [x + r, h, z],
      [x, h, z - r],
    ]
    loft(trim, tip(0.031, y - 0.164), tip(0.009, y + 0.019))
  }
  for (const s of [-1, 1]) {
    // Return blades sit over four successive posts. The rising folds
    // are seen against the sky on the near corner of A45536.
    const corner = (x: number, y: number, z: number): P => [x * s, y, z]
    const shoulder = (top: boolean): P[] => {
      const y = top ? 13.024 : 12.512
      return [
        corner(3.536, y, -0.15),
        corner(4, y, -0.15),
        corner(4, y, 0.024),
        corner(3.817, y + (top ? 0.088 : 0), top ? 0.205 : 0.131),
        corner(3.536, y, 0.019),
      ]
    }
    loft(pale, shoulder(false), shoulder(true))
    pale.line([corner(4.095, 12.494, 0.137), corner(4.095, 12.494, -1.83)], 0.047, 8)
    for (let k = 0; k < 4; k++) {
      const z = -0.058 - 0.47 * k
      const fold = (top: boolean): P[] => {
        const y = top ? 13.0 - 0.04 * k : 12.511
        return [
          corner(3.828, y - (top ? 0.07 : 0), z + 0.225),
          corner(3.828, y - (top ? 0.07 : 0), z - 0.245),
          corner(4.024, y, z - 0.245),
          corner(top ? 4.153 : 4.114, y + (top ? 0.217 : 0), z),
          corner(4.024, y, z + 0.225),
        ]
      }
      loft(pale, fold(false), fold(true))
      block(rim, 4.105 * s, 12.373, z, 0.105, 0.16, 0.099)
    }
    // Thin fillet descends beside a rectangular terminal. No lettering
    // can be identified on either photograph.
    const stroke = path(7, (t) =>
      corner(
        2.994 + 0.406 * (1 - Math.cos((t * Math.PI) / 2)),
        12.241 - 0.36 * Math.sin((t * Math.PI) / 2),
        0.009,
      ),
    )
    band.line([...stroke, corner(3.4, 11.814, 0.009), corner(3.4, 10.918, 0.009)], 0.015, 6)
    band.line(
      [
        corner(3.32, 10.59, 0.01),
        corner(3.32, 10.92, 0.01),
        corner(3.48, 10.92, 0.01),
        corner(3.48, 10.59, 0.01),
        corner(3.32, 10.59, 0.01),
      ],
      0.014,
      6,
    )
    // A short volute at the top of the drop next to the wall.
    const curl = path(18, (t) => {
      const a = Math.PI * (-0.43 - 2.03 * t),
        r = 0.158 * (1 - 0.925 * t)
      return corner(3.44 + r * Math.cos(a), 12.151 - r * Math.sin(a), 0.014)
    })
    wire.line([corner(3.601, 12.395, 0.014), ...curl], 0.018, 5)
    for (let i = 0; i < 3; i++) {
      const x = 3.595 + i * 0.192,
        y = 10.442 - i * 0.071
      const at = (dx: number, h: number) => corner(x + dx, h, i === 2 ? 0.037 : 0.011)
      wire.line([at(0.043, 12.395), at(0.016, 12.28), at(0, 12.046), at(0, y)], 0.013, 4)
      if (i) wire.line([at(-0.178, 12.39), at(-0.112, 12.13), at(-0.041, 11.8), at(0, 11.264)], 0.012, 4)
      drop(x * s, y, i === 2 ? 0.038 : 0.012, true)
    }

    // Pendant wires hang from the lip outboard of the folded pilaster.
    const side = (z: number, y: number): P => corner(4.11, y, z)
    for (let k = 0; k < 3; k++) {
      const z = -0.075 - 0.47 * k
      const shoulder = path(10, (t) =>
        side(z - 0.235 + 0.235 * Math.cos(Math.PI * t), 11.615 + 0.765 * Math.sin(Math.PI * t)),
      )
      wire.line(shoulder, 0.015, 4)
      const y = 10.366 - 0.03 * (k % 2)
      for (const t of [0, 0.235]) {
        const end = side(z - t, y)
        wire.line([side(z - t, t === 0 ? 11.615 : 12.39), end], 0.012, 4)
        drop(...end)
      }
    }
    wire.line([side(-1.485, 11.615), side(-1.485, 11.49)], 0.015, 4)
    const reverse = path(11, (t) =>
      side(-1.762 + 0.024 * t + 0.061 * Math.sin(t * 2 * Math.PI), 12.39 - 0.778 * t),
    )
    wire.line(reverse, 0.015, 4)
    const turn = path(12, (t) =>
      side(-1.494 - 0.093 * t - 0.083 * Math.sin(2 * Math.PI * t), 12.39 - 0.831 * t),
    )
    wire.line(
      [...turn, side(-1.557, 11.508), side(-1.512, 11.516), side(-1.5, 11.556), side(-1.516, 11.587)],
      0.014,
      4,
    )
    // A45536 and Architectural Record, October 1925, p.368. The pale
    // rolled return rises above the side coping just behind the last fin.
    const stone = layer(parts, 0xd8cbb9)
    const top = [
      [-2.91, 12.515],
      [-2.89, 12.72],
      [-2.82, 12.851],
      [-2.71, 12.957],
      [-2.614, 13.045],
      [-2.53, 13.202],
      [-2.412, 13.389],
      [-2.282, 13.53],
      [-2.146, 13.634],
      [-2.013, 13.691],
      [-1.916, 13.699],
      [-1.847, 13.664],
      [-1.801, 13.597],
      [-1.8, 13.514],
    ]
    const ledge = (row: number, x: number): P => corner(x, top[row][1], top[row][0])
    for (const [x, back] of [
      [4.182, s > 0],
      [3.506, s < 0],
    ] as const)
      stone.span(top.length - 1, (i) => [new T.Vector3(x * s, 11.59, top[i][0]), V(ledge(i, x))], back)
    stone.span(top.length - 1, (i) => [V(ledge(i, 3.506)), V(ledge(i, 4.182))], s < 0)
    for (const j of [0, top.length - 1]) {
      const z = top[j][0]
      stone.span(
        1,
        (i) => [V(corner(3.506 + i * 0.676, 11.59, z)), V(ledge(j, 3.506 + i * 0.676))],
        j === 0 ? s > 0 : s < 0,
      )
    }
    const lip = path(12, (t) =>
      corner(
        4.198,
        13.551 + 0.164 * Math.sin(t * 2 * Math.PI),
        -1.926 + 0.164 * Math.cos(t * 2 * Math.PI),
      ),
    )
    for (const x of [3.497, 4.198]) {
      const a = stone.vertex(V(corner(x, 13.551, -1.926)))
      const points = lip.map(([, y, z]) => stone.vertex(V(corner(x, y, z))))
      for (let j = 0; j < 12; j++) {
        const l = points[j],
          r = points[j + 1]
        if (x > 4 === s < 0) stone.indices.push(a, l, r)
        else stone.indices.push(a, r, l)
      }
    }
    stone.line([corner(3.497, 13.551, -1.926), corner(4.198, 13.551, -1.926)], 0.164, 12)
    stone.line(
      [corner(4.185, 11.604, -2.91), ...top.slice(0, 11).map(([z, y]) => corner(4.185, y, z))],
      0.042,
      5,
    )
    pale.line(
      [
        corner(4.19, 11.606, -2.796),
        ...top
          .slice(0, 11)
          .map(([z, y], i) => corner(4.19, y - 0.134, Math.min(-1.92, z + 0.108 * (1 - i / 10)))),
      ],
      0.026,
      4,
    )
  }
  const mesh = new T.Mesh(
    tintedCasting(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.428,
      metalness: 0.38,
    }),
  )
  mesh.name = 'British entrance · folded crest'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.applyMatrix4(britishFrame())
  scene.add(mesh)
}

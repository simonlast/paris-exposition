import * as T from 'three'
import { layer, Mold } from '../../geometry/mold.ts'
import { britishFrame, tintedCasting } from './metal.ts'
import { steps } from './plan.ts'

type P = [number, number, number]
const V = ([x, y, z]: P) => new T.Vector3(x, y, z)
const path = (n: number, at: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => at(i / n))

// Entrance-local dimensions. A45534 resolves the folds and hanging lines.
// A45536 separates the corner arches and shorter side blades.
export function britishCrown(scene: T.Scene) {
  const parts = new Map<number, Mold>()
  // Weighed against the wall below, which is a third brighter (A45534).
  const pale = layer(parts, 0x9e957a),
    trim = layer(parts, 0x857a69),
    rim = layer(parts, 0x4d443c),
    rose = layer(parts, 0xa58573)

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
  // The gutter follows the stepped corners: a fat roll over a thin one, dark between them, and a
  // bowl under every corner and at five places along the front (A45534, A45536).
  const reach = (k: number) => ({ x: steps[k].x + 0.05, z: steps[k].z + (k ? 0.1 : 0.146) })
  const back = -1.86
  const slab = (m: Mold, y: number, h: number, inset: number) => {
    const { x, z } = reach(0)
    block(m, 0, y, (z - inset + back) / 2, 2 * (x - inset), h, z - inset - back)
    for (const s of [-1, 1])
      for (let k = 1; k < steps.length; k++) {
        const [from, to] = [reach(k - 1).x - inset, reach(k)]
        const front = to.z - inset
        block(
          m,
          (s * (from + to.x - inset)) / 2,
          y,
          (front + back) / 2,
          to.x - inset - from,
          h,
          front - back,
        )
      }
  }
  slab(rim, 12.36, 0.11, 0.035)
  slab(trim, 12.47, 0.045, 0.01)
  for (const [m, y, r, sides] of [
    [pale, 12.494, 0.051, 8],
    [trim, 12.408, 0.027, 6],
  ] as const) {
    const run = (a: P, b: P) => m.line([a, b], r, sides)
    const { x, z } = reach(0)
    run([-x, y, z], [x, y, z])
    for (const s of [-1, 1])
      for (let k = 0; k < steps.length; k++) {
        const [here, next] = [reach(k), steps[k + 1] && reach(k + 1)]
        run([s * here.x, y, here.z], [s * here.x, y, next ? next.z : back])
        if (next) run([s * here.x, y, next.z], [s * next.x, y, next.z])
      }
  }
  const bowl = (x: number, z: number) => {
    const rows = [
      [12.335, 0.012],
      [12.35, 0.052],
      [12.392, 0.082],
      [12.45, 0.097],
      [12.505, 0.095],
      [12.54, 0.068],
      [12.553, 0.01],
    ]
    for (let j = 1; j < rows.length; j++)
      trim.span(10, (i) => {
        const a = (i * Math.PI) / 5
        const at = ([y, r]: number[]) => V([x + 0.86 * r * Math.sin(a), y, z + 0.86 * r * Math.cos(a)])
        return [at(rows[j - 1]), at(rows[j])]
      })
  }
  for (let j = -2; j <= 2; j++) bowl(1.17 * j, reach(0).z)
  for (const s of [-1, 1]) for (let k = 0; k < steps.length; k++) bowl(s * reach(k).x, reach(k).z)

  // Broad ribs of a buff paint, sharp in front, stand between flat rose panels.
  // The slight fan is also present in A45535.
  for (let i = -10; i <= 10; i++) {
    const rise = (u: number) => 13.49 - 0.245 * (u / 10) ** 2
    function strip(top: boolean): P[] {
      const w = top ? 0.176 : 0.169
      const x = 2 * i * w,
        y = top ? rise(i) : 12.512,
        z = top ? 0.217 : 0.14,
        flat = z - 0.082
      const e = top ? 0.102 : 0
      const a = top ? rise(i - 0.5) - e : y,
        b = top ? rise(i + 0.5) - e : y
      return [
        [x - w, a, -0.129],
        [x + w, b, -0.129],
        [x + w, b, flat],
        [x + 0.096, y - e * 1.2, flat + 0.006],
        [x + 0.006, y, z],
        [x - 0.006, y, z],
        [x - 0.096, y - e * 1.2, flat + 0.006],
        [x - w, a, flat],
      ]
    }
    const [low, high] = [strip(false), strip(true)]
    // Rose panels between the pale ribs, a hair in front of the fold.
    const proud = ([x, y, z]: P) => new T.Vector3(x, y, z + 0.005)
    for (const [a, b] of [
      [7, 6],
      [3, 2],
    ])
      rose.span(1, (k) => [proud(k ? low[b] : low[a]), proud(k ? high[b] : high[a])])
    loft(pale, low, high)
  }

  for (const s of [-1, 1]) {
    // Over every corner a blade whose edge leans out as it rises. Between them the wall of the
    // crown follows the steps: small folds along the sides, a plain panel in front (A45536).
    const corner = (x: number, y: number, z: number): P => [x * s, y, z]
    for (let k = 0; k < steps.length; k++) {
      const { x, z } = steps[k]
      const blade = (top: boolean): P[] => {
        const [y, lean] = top ? [13.04 - 0.03 * k, 0.115] : [12.511, 0.05]
        return [
          corner(x - 0.13, y, z - 0.13),
          corner(x + 0.012, y + (top ? 0.03 : 0), z - 0.15),
          corner(x + lean, y + (top ? 0.2 - 0.03 * k : 0), z + lean),
          corner(x - (k ? 0.09 : 0.07), y + (top ? 0.03 : 0), z + 0.012),
        ]
      }
      loft(pale, blade(false), blade(true))
      const to = steps[k + 1]?.z ?? back
      const n = k < 3 ? 2 : 4
      const from = z - 0.15
      for (let i = 0; i < n; i++) {
        const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
        const fold = (top: boolean): P[] => {
          const y = top ? 13.02 - 0.03 * k : 12.511
          return [
            corner(x - 0.13, y, a),
            corner(x - 0.13, y, b),
            corner(x - 0.01, y, b),
            corner(x + (top ? 0.06 : 0.045), y + (top ? 0.075 : 0), (a + b) / 2),
            corner(x - 0.01, y, a),
          ]
        }
        const [low, high] = [fold(false), fold(true)]
        loft(pale, low, high)
        const out = ([u, y, w]: P) => new T.Vector3(u + 0.004 * s, y, w)
        rose.span(1, (j) => [out(low[2 + j]), out(high[2 + j])], s > 0)
      }
      if (k) {
        const inner = steps[k - 1].x - 0.06
        const y = 13.02 - 0.03 * k
        const panel = (at: number): P[] => [
          corner(inner, at, z - 0.12),
          corner(x - 0.08, at, z - 0.12),
          corner(x - 0.08, at, z),
          corner(inner, at, z),
        ]
        loft(rose, panel(12.511), panel(y))
      }
    }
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

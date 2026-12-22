import * as T from 'three'
import { acropoleHeights, acropoleUnit } from './acropoleCast.ts'

// The panel is the carving itself, solved from the shading of A47195. The scroll
// and the repeating arch are still traced with tapered ribs and planar cuts.
type Point = [number, number]
export function carving(kind: 'panel' | 'scroll' | 'repeat' = 'panel') {
  const floral = kind !== 'panel'
  const repeat = kind === 'repeat',
    pointed = kind === 'scroll',
    symmetric = pointed
  const [nx, ny, w, h] = {
    panel: [360, 226, 570, 356],
    scroll: [64, 74, 162, 428],
    repeat: [96, 96, 480, 480],
  }[kind]
  const depth = new Float32Array((nx + 1) * (ny + 1))
  function stroke(points: Point[], width: number, rise: number, base = 0, taper = false) {
    const path = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
    const n = Math.max(6, Math.ceil(path.getLength() / 2))
    const at = path.getPoints(n)
    for (let j = 0; j < n; j++) {
      const a = at[j],
        b = at[j + 1],
        dx = b.x - a.x,
        dy = b.y - a.y
      const r = width * (taper ? 0.075 + 0.925 * Math.sin((Math.PI * (j + 0.5)) / n) ** 0.7 : 1)
      for (
        let y = Math.max(0, Math.floor(((a.y - r - 2) * ny) / h));
        y <= Math.min(ny, ((a.y + r + 2) * ny) / h);
        y++
      ) {
        for (
          let x = Math.max(0, Math.floor(((a.x - r - 2) * nx) / w));
          x <= Math.min(!symmetric ? nx : nx / 2 + 1, ((a.x + r + 2) * nx) / w);
          x++
        ) {
          const u = (x * w) / nx - a.x,
            v = (y * h) / ny - a.y,
            k = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)))
          const f = 1 - ((u - dx * k) ** 2 + (v - dy * k) ** 2) / (r * r)
          if (f > 0) {
            const i = y * (nx + 1) + x
            const z = base + rise * (floral ? Math.sqrt(f) : f)
            // A negative cut sinks a channel into a completed raised surface.
            depth[i] = rise < 0 ? Math.min(depth[i], z) : Math.max(depth[i], z)
          }
        }
      }
    }
  }
  function plane(points: Point[], z: number, slope: number, bow = 0, skew = 0, root = points[0][1]) {
    const lo = Math.min(...points.map((p) => p[1]))
    const hi = Math.max(...points.map((p) => p[1]))
    for (let y = Math.max(0, Math.ceil((lo * ny) / h)); y <= Math.min(ny, (hi * ny) / h); y++) {
      const v = (h * y) / ny,
        hits: number[] = []
      points.forEach(([a, b], i) => {
        const [c, d] = points[(i + 1) % points.length]
        if (b > v !== d > v) hits.push(a + ((v - b) * (c - a)) / (d - b))
      })
      hits.sort((a, b) => a - b)
      for (let j = 0; j < hits.length; j += 2) {
        for (
          let x = Math.ceil((hits[j] * nx) / w);
          x <= Math.min(!symmetric ? nx : nx / 2, (nx * hits[j + 1]) / w);
          x++
        ) {
          const i = y * (nx + 1) + x
          const t = ((x * w) / nx - hits[j]) / (hits[j + 1] - hits[j] || 1)
          depth[i] = Math.max(
            depth[i],
            z + slope * (v - root) + 4 * bow * t * (1 - t) + skew * (t - 0.5),
          )
        }
      }
    }
  }
  function flower(x: number, y: number, r: number) {
    for (let j = 0; j < 8; j++) {
      const t = (j * Math.PI) / 4
      stroke(
        [
          [x, y],
          [x + 0.49 * r * Math.cos(t + 0.25), y + 0.49 * r * Math.sin(t + 0.25)],
          [x + r * Math.cos(t), y + r * Math.sin(t)],
        ],
        r * 0.24,
        59,
        12,
        true,
      )
    }
    stroke(
      [
        [x - 3, y],
        [x + 3, y],
      ],
      r * 0.24,
      55,
      40,
    )
  }
  if (repeat) {
    // One square of the repeating cast, traced by hand after rectifying A47154.
    // Asymmetric. The large rolled leaf is followed by two oblique folded leaves.
    const cut = (width: number, rise: number, ...points: Point[]) => stroke(points, width, rise, 4)
    const blade = (width: number, rise: number, ...points: Point[]) =>
      stroke(points, width, rise, 5, true)
    const curl = (x: number, y: number, r: number) => {
      cut(
        r * 0.38,
        38,
        [x - r, y + r * 0.7],
        [x - r * 0.9, y - r * 0.4],
        [x, y - r],
        [x + r * 0.8, y - r * 0.5],
        [x + r, y + r * 0.42],
        [x + r * 0.35, y + r * 0.9],
        [x - r * 0.3, y + r * 0.41],
      )
    }
    plane(
      [
        [52, 148],
        [82, 67],
        [147, 42],
        [212, 62],
        [242, 142],
        [207, 198],
        [105, 224],
      ],
      12,
      0.046,
    )
    cut(
      18,
      42,
      [87, 219],
      [61, 176],
      [62, 110],
      [91, 65],
      [151, 44],
      [210, 66],
      [240, 124],
      [215, 179],
      [141, 193],
      [111, 171],
      [120, 116],
      [171, 106],
      [182, 141],
      [164, 158],
      [148, 144],
    )
    blade(13, 33, [71, 188], [80, 103], [114, 81], [164, 69], [204, 98], [211, 137], [188, 169])
    blade(21, 47, [67, 155], [88, 215], [147, 242], [216, 218], [272, 185])
    cut(12, 35, [208, 451], [207, 392], [200, 330], [177, 274], [144, 240])
    blade(22, 30, [212, 402], [168, 344], [88, 314], [19, 248])
    blade(19, 40, [192, 305], [138, 281], [83, 246], [56, 204])
    blade(18, 34, [203, 431], [117, 405], [65, 376], [10, 374])
    blade(17, 33, [198, 396], [94, 368], [40, 327], [14, 287])
    cut(14, 42, [220, 242], [266, 217], [302, 169], [307, 94])
    blade(33, 51, [264, 85], [356, 106], [432, 156], [456, 213], [388, 247], [319, 203])
    for (let k = 0; k < 3; k++) {
      blade(14, 39, [305 + 31 * k, 96], [331 + 31 * k, 154], [378 + 23 * k, 192], [416 + 14 * k, 188])
      blade(15, 46, [190, 327 + 33 * k], [243, 243 + 39 * k], [292, 234 + 35 * k], [353, 258 + 27 * k])
    }
    blade(22, 38, [452, 216], [401, 274], [373, 314], [357, 374])
    blade(16, 46, [450, 301], [419, 334], [385, 393], [345, 400])
    cut(15, 41, [240, 360], [285, 326], [326, 338], [333, 374], [309, 389], [285, 378], [301, 363])
    cut(18, 44, [213, 466], [231, 418], [265, 399], [308, 409], [344, 446], [319, 461])
    for (const [x, y, r] of [
      [39, 98, 21],
      [29, 259, 16],
      [150, 341, 17],
      [137, 38, 24],
      [262, 109, 20],
      [126, 228, 18],
      [384, 42, 30],
      [421, 277, 20],
      [413, 427, 26],
      [192, 115, 15],
    ])
      curl(x, y, r)
  } else if (floral) {
    // A47154. A pointed, concave-bottomed palmette on the double-bay pier.
    const line = (width: number, rise: number, ...points: Point[]) => stroke(points, width, rise, 6)
    const blade = (width: number, rise: number, ...points: Point[]) =>
      stroke(points, width, rise, 6, true)
    line(4, 36, [6, 6], [6, 291], [37, 310], [63, 342], [81, 408])
    line(4, 37, [6, 6], [37, 19], [80, 23])
    line(5, 32, [81, 407], [81, 306], [81, 243], [76, 207], [81, 153], [81, 25])
    blade(8, 50, [74, 212], [66, 155], [54, 91], [35, 50], [9, 8])
    blade(7, 45, [58, 181], [45, 101], [14, 38])
    blade(7, 46, [51, 180], [38, 124], [10, 84])
    blade(7, 41, [40, 161], [25, 137], [11, 115])
    blade(6, 38, [24, 185], [14, 162], [8, 148])
    blade(8, 48, [75, 188], [68, 113], [66, 48], [79, 21])
    line(
      5,
      35,
      [82, 362],
      [64, 278],
      [20, 238],
      [11, 200],
      [31, 175],
      [59, 178],
      [71, 204],
      [56, 228],
      [33, 222],
      [27, 202],
      [40, 193],
      [51, 203],
    )
    line(
      6,
      45,
      [78, 338],
      [61, 270],
      [33, 246],
      [10, 255],
      [12, 284],
      [37, 301],
      [56, 283],
      [45, 266],
      [31, 270],
      [33, 279],
    )
    blade(7, 40, [75, 316], [62, 255], [69, 227], [77, 216])
    blade(6, 41, [73, 344], [43, 309], [14, 291])
    line(5, 45, [66, 154], [73, 141], [81, 147], [77, 159])
  } else {
    const bytes = atob(acropoleHeights)
    // The profile below prints 1 at 0.385 mm once street.ts scales the panel.
    for (let i = 0; i < depth.length; i++) depth[i] = (bytes.charCodeAt(i) * acropoleUnit) / 0.3848
  }
  const geo = new T.PlaneGeometry(1, 1, nx, ny)
  const pos = geo.attributes.position
  // Folded panels read only color.x, including through both transitions.
  // Standalone scrolls and the repeating arch source still use RGB.
  const channels = floral ? 3 : 1
  const colors = new T.BufferAttribute(new Float32Array(pos.count * channels), channels)
  if (symmetric)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < nx / 2; i++) depth[j * (nx + 1) + nx - i] = depth[j * (nx + 1) + i]
  if (repeat) {
    // Filter the cast before sampling on the inclined grids. Keep all four edges periodic.
    const kernel = [20, 15, 6, 1]
    const tmp = new Float32Array(depth.length)
    const at = (x: number, y: number) => ((x + nx) % nx) + ((y + ny) % ny) * (nx + 1)
    for (const horizontal of [true, false]) {
      tmp.set(depth)
      for (let y = 0; y <= ny; y++)
        for (let x = 0; x <= nx; x++) {
          let z = 0
          for (let j = -3; j <= 3; j++)
            z += tmp[horizontal ? at(x + j, y) : at(x, y + j)] * kernel[Math.abs(j)]
          depth[x + y * (nx + 1)] = z / 64
        }
    }
  }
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
  const sx = repeat || pointed ? 960 : 2754
  const sy = repeat ? 980 : pointed ? 2804 : 1730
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
    pos.setZ(i, (z / 8 + 2) * (floral ? 0.001 : 0.00074) * Math.min(edge * 0.6, 1))
    if (pointed) {
      const u = Math.abs((x * 2) / nx - 1),
        v = (h * y) / ny
      const dist = Math.min(v - 19 * (1 - u * u), 292 + 116 * (1 - Math.sqrt(2 * u - u * u)) - v)
      pos.setZ(i, pos.getZ(i) * Math.min(1, Math.max(0, 0.6 + dist * 0.1)))
    }
    // The plate's own tone already darkens the panel's creases.
    const recess = repeat ? 0.246 : pointed ? 0.21 : floral ? 0.145 : 0.05
    const ao = (1 - recess * shade) * (repeat || pointed ? 1 : 0.76 + 0.24 * Math.min(1, edge * 0.33))
    if (floral) colors.setXYZ(i, ao, ao, ao)
    else colors.setX(i, ao)
  }
  geo.setAttribute('color', colors)
  geo.computeVertexNormals()
  return geo
}

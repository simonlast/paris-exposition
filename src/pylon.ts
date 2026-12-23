import { setSmoothNormals } from './geometry/mold.ts'
import * as T from 'three'
import { gildedGroup, type Gilding } from './gilding.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { pylons, rad } from './model.ts'
import { agedMetal } from './renderer/agedMetal.ts'
import { siteOf } from './renderer/site.ts'

// Four-cap frame in research/bridge-survey/axes. The IGN points constrain
// the footprint, shaft envelope, projecting bed and steps under the figures.
// Approximate the in-between profiles from A73764X, Rol 753 and the modern
// SW oblique in research/renommee.md. The trophies remain relief studies.
type Section = [y: number, radius: number, shade?: number]
type Point = [x: number, y: number, z: number, shade: number]
const { sin, cos, PI } = Math
const axis = 1.35

// Lay up coursed stone and the more closely spaced mouldings as ruled
// surfaces. A single indexed casting is shared across the four towers.
class Pier {
  positions: number[] = []
  colors: number[] = []
  texels: number[] = []
  triangles: number[] = []
  soot: number[] = []
  // How far the part being laid is out of the rain, from 0 to 1.
  dry = 0
  bearing = 0
  near = true
  patch(n: number, m: number, at: (i: number, j: number) => Point) {
    const c = cos(this.bearing),
      s = sin(this.bearing)
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, v] = at(i, j)
        const p = this.positions.length / 3
        this.positions.push(x * c + z * s, y, z * c - x * s)
        this.colors.push(v, 0.98 * v, 0.94 * v)
        this.soot.push(this.dry)
        this.texels.push(0.56 * x + 0.37 * z, 0.55 * y - 0.16 * z)
        if (i && j) this.triangles.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
      }
  }
  // Split edges between faces. Sharing corner normals here would round
  // even the tall, flat masonry of the pedestal.
  square(profile: Section[], x = 0, z = 0) {
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2,
        c = cos(a),
        s = sin(a)
      this.patch(1, profile.length - 1, (i, k) => {
        const [y, r, v = 1] = profile[k]
        const t = i ? r : -r
        return [x + c * t + s * r, y, z + c * r - s * t, v]
      })
    }
  }
  column(profile: Section[]) {
    // Put the seam in the part embedded in the central pier.
    const steps = this.near ? 24 : 12
    // The distant model keeps the torus, shaft taper and neck, discarding
    // fillets below one pixel. Share the same dimensional controls.
    const rings = this.near
      ? profile
      : profile.filter(
          ([y], i) =>
            i === 0 || i === profile.length - 1 || (y < 5.7 || y > 14.6 ? i % 4 === 1 : i % 18 === 1),
        )
    // The back quarter is inside the square shaft all the way from
    // the plinth to the capital, including both circumferential seams.
    const buried = this.near ? 3 : 1
    this.patch(steps - 2 * buried, rings.length - 1, (i, j) => {
      const [y, r, v = 1] = rings[j],
        a = ((2 * (i + buried)) / steps + 0.75) * PI
      return [axis + cos(a) * r, y, axis - sin(a) * r, v]
    })
  }
  // A bead following a plane curve, sunk slightly into its backing stone.
  bead(path: Section[], z: number, r: number, sides = 6) {
    this.patch(sides, path.length - 1, (i, j) => {
      const [x, y, k = 1] = path[j]
      const a = path[j - 1] ?? path[j],
        b = path[j + 1] ?? path[j]
      const theta = Math.atan2(b[1] - a[1], b[0] - a[0]),
        t = (i * PI) / sides
      const w = r * k * cos(t)
      return [x - sin(theta) * w, y + cos(theta) * w, z + r * k * sin(t), 0.77 + 0.24 * sin(t)]
    })
  }
  // End disks close each terminal ring. The seam is duplicated by patch().
  solid(n: number, m: number, at: (i: number, j: number) => Point) {
    const start = this.positions.length / 3
    const end = start + (n + 1) * m
    this.patch(n, m, at)
    for (let j = 1; j < n - 1; j++)
      this.triangles.push(start, start + j + 1, start + j, end, end + j, end + j + 1)
  }
  // A round volute has an annular lip with a returning fillet. A short
  // drum closes its underside, which can be seen from the deck.
  capital(side: number) {
    const n = this.near ? 14 : 7
    for (const edge of [-1, 1]) {
      const x = side * axis + edge * 0.482
      const drum: Section[] = this.near
        ? [
            [0.237, 1.695, 0.91],
            [0.239, 2.035],
            [0.22, 2.068],
            [0.175, 2.064],
            [0.168, 2.048, 0.885],
          ]
        : [
            [0.237, 1.694, 0.78],
            [0.239, 2.043],
          ]
      this.solid(n, drum.length - 1, (i, j) => {
        const a = PI / 2 + (i * PI * 2) / n
        const [r, z, v = 1] = drum[j]
        // The returns abut on the corner diagonal, with a small buried overlap.
        const u = x + r * cos(a)
        return [u, 14.972 + r * sin(a), Math.max(z, Math.abs(u) - 0.023 + 0.036 * (z - 1.6)), v]
      })
      if (this.near) {
        const curl: Section[] = []
        for (let j = 0; j <= 16; j++) {
          const t = j / 16,
            a = t * PI * 2.88,
            r = 0.184 - 0.159 * t
          curl.push([x - edge * r * sin(a), 14.972 + r * cos(a), j === 16 ? 0.185 : 0.86 + 0.24 * t])
        }
        this.bead(curl, 2.039, 0.035, 4)
      }
      // Pendants follow the necking and project onto the shaft.
      const u = axis * side + edge * 0.238
      const tuft: Section[] = this.near
        ? [
            [14.236, 0.036, 0.68],
            [14.279, 0.096, 0.88],
            [14.382, 0.09],
            [14.417, 0.044, 0.73],
            [14.461, 0.099],
            [14.567, 0.085],
            [14.596, 0.049, 0.77],
            [14.644, 0.121],
            [14.738, 0.092],
            [14.769, 0.057, 0.79],
            [14.812, 0.101],
            [14.873, 0.055],
          ]
        : [
            [14.236, 0.042, 0.73],
            [14.388, 0.108],
            [14.876, 0.099],
          ]
      const count = this.near ? 7 : 4
      this.solid(count, tuft.length - 1, (i, j) => {
        const [y, r, v = 1] = tuft[j]
        const a = ((i * 2) / count + 1) * PI
        // In se2 and ne2 the skirts have broken edges that fall over
        // the pinched neck beneath. Keep each local return on the shaft.
        const fold = this.near ? cos(3 * a - 2.3 + 1.29 * Math.floor(j / 3)) : 0
        const lobe = 1 + (j % 3 === 1 ? 0.34 : 0.17) * fold
        const fall = j % 3 === 1 ? 0.038 * fold : j % 3 === 2 ? 0.009 * fold : 0
        return [u + cos(a) * r * lobe, y - fall, 1.831 - sin(a) * r * lobe + 0.053 * (y - 14.3), v]
      })
    }
    // Continuous shallow block beneath the fan and over the two drops.
    this.square(
      [
        [14.849, 0.019, 0.65],
        [14.856, 0.315, 0.8],
        [15.127, 0.336],
        [15.221, 0.293],
      ],
      side * axis,
      1.679,
    )
    if (this.near) {
      // Palmette between the two scrolls
      for (let i = -1; i <= 1; i++)
        this.bead(
          [
            [side * axis + 0.135 * i, 15.188, 0.23],
            [side * axis + 0.103 * i, 15.126],
            [side * axis + 0.054 * i, 15.018, 0.72],
            [side * axis + 0.029 * i, 14.862, 0.19],
          ],
          1.963,
          0.112,
          4,
        )
    }
  }
  entablature() {
    // 25 dentils between the returns. Only the three exposed sides
    // and the underside are modelled, extending into the stone course.
    for (let j = -12; j <= 12; j++) {
      const x = j * 0.194
      const corners = [
        [0.064, 2.352],
        [0.064, 2.489],
        [-0.064, 2.489],
        [-0.064, 2.352],
      ]
      this.patch(3, 1, (i, k) => [
        x + corners[3 - i][0],
        k ? 16.846 : 16.637,
        corners[3 - i][1],
        k ? 1 : 0.97,
      ])
      this.patch(1, 1, (i, k) => [x + (i ? 1 : -1) * 0.064, 16.637, k ? 2.489 : 2.352, 0.78])
    }
    if (this.near) {
      for (const side of [-1, 1]) {
        this.bead(
          [
            [2.044 * side, 15.975, 0.057],
            [1.998 * side, 16.102],
            [2.004 * side, 16.329],
            [2.051 * side, 16.442, 0.044],
          ],
          2.18,
          0.091,
          4,
        )
        this.bead(
          [
            [1.856 * side, 16.018, 0.038],
            [1.915 * side, 16.075, 0.87],
            [1.917 * side, 16.204],
            [1.89 * side, 16.369, 0.66],
            [1.962 * side, 16.449, 0.057],
          ],
          2.178,
          0.07,
          4,
        )
        const stem: Section[] = []
        for (let i = 0; i <= 11; i++)
          stem.push([side * (0.021 + i * 0.174), 16.198 + 0.053 * sin(i * 1.21), 0.9])
        this.bead(stem, 2.174, 0.055, 4)
        this.bead(
          [
            [-0.051 + 0.086 * side, 15.99, 0.05],
            [-0.008 + 0.086 * side, 16.132],
            [0.033 + 0.086 * side, 16.269],
            [0.083 + 0.086 * side, 16.401, 0.04],
          ],
          2.181,
          0.082,
          4,
        )
      }
    }
    // Keep the veins facing outwards on the distant casting. Both edges
    // and both ends of each leaf sink into the backing frieze.
    for (const side of [-1, 1]) {
      const leaves = this.near ? 7 : 5
      for (let j = 0; j < leaves; j++)
        for (const up of [-1, 1]) {
          const start = 0.048 + j * (this.near ? 0.252 : 0.359) + 0.064 * up * cos(1.72 * j)
          const k = 1 + 0.137 * cos(j * 2.4 + up)
          const d = 0.267 + 0.109 * sin(j * 1.69 + up)
          const n = this.near ? 3 : 2,
            m = this.near ? 6 : 2
          this.patch(n, m, (a, b) => {
            const u = up * ((a * 2) / n - 1),
              t = b / m
            const r = u * (this.near ? [0.034, 0.114, 0.08, 0.139, 0.107, 0.116, 0.026][b] : 0.139)
            const H = 1 - u * u
            const z = this.near
              ? 2.163 + 0.131 * H * (0.19 + 0.81 * sin(t * PI))
              : 2.173 + H * (0.085 + 0.018 * cos(1.8 * j)) * sin(t * PI)
            return [
              side * (start + d * t) + 0.646 * r,
              16.194 + up * 0.196 * k * t - 0.692 * up * side * r + 0.017 * sin(j + 1),
              z,
              0.82 + 0.18 * H,
            ]
          })
        }
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.texels, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('soot', new T.Float32BufferAttribute(this.soot, 1))
    g.setIndex(this.triangles)
    setSmoothNormals(g)
    return g
  }
}

// Shallow actual joints at the beds of the courses. The width reduction
// diminishes with height on the engaged columns.
function courses(y0: number, y1: number, r: number, top: number, n: number): Section[] {
  const out: Section[] = []
  for (let j = 0; j < n; j++) {
    const y = y0 + ((y1 - y0) * j) / n,
      a = r + ((top - r) * j) / n
    out.push([y, a - 0.006, 0.81], [y + 0.009, a, 0.98 + 0.05 * sin(4.2 * j)])
  }
  out.push([y1, top])
  return out
}
function pedestal(s: Pier, seat: number) {
  s.square([
    [-0.045, 2.75, 0.79],
    [0.09, 2.75, 0.84],
    [0.125, 2.72],
    [0.14, 2.69, 0.85],
    ...courses(0.15, 1.29, 2.69, 2.69, 3),
    [1.31, 2.72, 0.84],
    [1.36, 2.75],
    [1.43, 2.75],
    [1.48, 2.71, 0.87],
    [1.51, 2.68],
    [1.6, 2.61],
    [1.74, 2.49],
    [1.86, 2.39],
    [2.0, 2.31],
    [2.12, 2.25],
    [2.24, 2.21],
    [2.32, 2.18],
    ...courses(2.33, 3.56, 2.15, 2.15, 3),
    [3.58, 2.2],
    [3.63, 2.21],
    [3.65, 2.19, 0.86],
    [3.95, 2.2],
    [3.99, 2.26, 0.71],
    [4.02, 2.31],
    [4.06, 2.36, 0.68],
    [4.118, 2.44],
    [4.18, 2.6, 0.65],
    [4.21, 2.64],
    [4.28, 2.64],
    [4.32, 2.69],
    [4.38, 2.69],
    [4.41, 2.62],
    [4.47, 2.48],
    [4.57, 2.34],
    [4.69, 2.23],
    [4.76, 2.19],
    [4.99, 2.18],
    [5.05, 2.12],
    [5.09, 0.01],
  ])
  s.dry = 1
  s.square([...courses(5.04, 15.12, 1.36, 1.36, 21), [15.31, 1.37]])
  s.dry = 0
  s.square([
    [15.27, 0.01, 0.55],
    [15.29, 1.94, 0.61],
    [15.34, 2.01],
    [15.47, 2.024],
    [15.5, 2.073, 0.8],
    [15.63, 2.073],
    [15.67, 2.128],
    [15.79, 2.128],
    [15.83, 2.21, 0.82],
    [15.89, 2.238],
    [15.94, 2.19, 0.81],
    [16.5, 2.19],
    [16.55, 2.31, 0.69],
    [16.6, 2.31],
    [16.64, 2.38, 0.65],
    [16.84, 2.38, 0.8],
    [16.84, 2.498, 0.76],
    [16.88, 2.54],
    [16.91, 2.54],
  ])
  // The oblique se9 and the soffit of se2 show an overhanging
  // fascia above the dentils and a thinner drip above the roll.
  // Split their arrises to retain the independent soffit normals.
  s.square([
    [16.91, 2.54, 0.73],
    [16.925, 2.742, 0.81],
  ])
  s.square([
    [16.925, 2.742],
    [17.059, 2.742],
  ])
  s.square([
    [17.059, 2.742, 0.84],
    [17.082, 2.795],
    [17.117, 2.795],
    [17.129, 2.775, 0.76],
    [17.161, 2.816],
    [17.273, 2.877],
    [17.32, 2.894],
    [17.38, 2.954],
  ])
  s.square([
    [17.38, 2.954, 0.77],
    [17.38, 3.02, 0.83],
  ])
  s.square([
    [17.38, 3.02],
    [17.48, 3.02],
    // The water-shedding surface falls outwards from the raised stone.
    // Median of the upper bed returns at all four caps is +17.55 m.
    [17.63, 1.99, 0.93],
    [17.85, 1.98],
    [17.92, 1.963],
    [17.97, 1.923],
    [18.004, 1.858],
    [18.01, 1.835],
    [18.144, 1.835],
    [18.15, 1.802, 0.87],
    [18.154, 1.78],
    [18.22, 1.78],
    [18.25, 1.727],
    [18.57, 1.242],
    [18.61, 1.213],
    [18.68, 1.182],
    [18.74, 1.176],
    [18.79, 1.187],
    [18.827, 1.213],
    [18.86, 1.259],
    [18.88, 1.287],
    [18.91, 1.287],
    [18.92, 1.255, 0.75],
    [18.94, 1.277],
    [seat, 1.277],
  ])
  s.patch(1, 1, (i, j) => [(2 * i - 1) * 1.277, seat, (1 - 2 * j) * 1.277, 1])
}

function corner(s: Pier) {
  s.square(
    [
      [4.97, 0.001, 0.65],
      [4.974, 0.61],
      [5.069, 0.707],
      [5.209, 0.707],
      [5.24, 0.677],
      [5.26, 0.01],
    ],
    axis,
    axis,
  )
  s.column([
    [5.21, 0.665, 0.81],
    [5.267, 0.713],
    [5.309, 0.713],
    [5.345, 0.695],
    [5.388, 0.648],
    [5.405, 0.623, 0.71],
    [5.434, 0.675],
    [5.484, 0.689],
    [5.528, 0.68],
    [5.567, 0.633],
    [5.585, 0.604, 0.78],
    [5.608, 0.64],
    [5.645, 0.641],
    [5.671, 0.613],
    ...courses(5.677, 14.605, 0.604, 0.538, 19),
    [14.65, 0.565],
    [14.683, 0.579],
    [14.73, 0.565],
    [14.79, 0.557, 0.79],
    [14.849, 0.564],
    [14.924, 0.612],
    [14.993, 0.658],
    [15.033, 0.658],
    [15.07, 0.643, 0.71],
    [15.18, 0.645],
    [15.224, 0.584],
    [15.34, 0.592],
  ])
  s.square(
    [
      [15.16, 0.001, 0.56],
      [15.165, 0.47, 0.7],
      [15.23, 0.67],
      [15.31, 0.694],
      [15.34, 0.653],
    ],
    axis,
    axis,
  )
}
function face(s: Pier) {
  s.entablature()
  s.capital(-1)
  s.capital(1)
  if (!s.near) {
    // Keep the raised capitals and hanging relief visible across the river.
    for (const side of [-1, 1]) {
      s.bead(
        [
          [0.22 * side, 14.2, 0.62],
          [0.424 * side, 13.583],
          [0.335 * side, 12.89],
          [0.135 * side, 12.34, 0.54],
        ],
        1.342,
        0.188,
        5,
      )
      s.bead(
        [
          [0.45 * side, 11.946, 0.65],
          [0.37 * side, 11.44],
          [0.1 * side, 11.104, 0.29],
        ],
        1.341,
        0.185,
        5,
      )
    }
    return
  }
  for (const side of [-1, 1]) {
    // Paired curls and tapering leaves are visible beside the high relief;
    // the individual subjects differ and remain unmodelled.
    const mirror = (a: Section[]) => a.map(([x, y, k]) => [x * side, y, k] as Section)
    s.bead(
      mirror([
        [0.108, 14.232, 0.15],
        [0.36, 14.026],
        [0.478, 13.749],
        [0.407, 13.65],
        [0.343, 13.73, 0.19],
      ]),
      1.355,
      0.096,
    )
    s.bead(
      mirror([
        [0.41, 13.597],
        [0.496, 13.319],
        [0.452, 13.01],
        [0.375, 12.801],
        [0.292, 12.559],
        [0.173, 12.459],
        [0.069, 12.227, 0.35],
      ]),
      1.354,
      0.107,
    )
    for (let i = 0; i < 5; i++) {
      const h = 12.63 + 0.238 * i
      s.bead(
        mirror([
          [0.19, h - 0.148, 0.16],
          [0.383, h, 0.78],
          [0.538, h + 0.073],
          [0.687, h + 0.31, 0.024],
        ]),
        1.397,
        0.084,
      )
    }
    s.bead(
      mirror([
        [0.49, 12.003, 0.09],
        [0.564, 11.766],
        [0.415, 11.436],
        [0.306, 11.244],
        [0.151, 11.13],
        [0.055, 11.011, 0.32],
      ]),
      1.356,
      0.144,
    )
    // Projecting lower scrolls. Keep the middle field clear until the
    // different shield and figure groups can be studied independently.
    s.bead(
      mirror([
        [0.554, 3.171, 0.29],
        [0.639, 3.286],
        [0.549, 3.399],
        [0.402, 3.337],
        [0.41, 2.996],
        [0.356, 2.733],
        [0.258, 2.507],
        [0.126, 2.392],
        [0.045, 2.223, 0.057],
      ]),
      2.141,
      0.105,
    )
    s.bead(
      mirror([
        [0.356, 3.006, 0.4],
        [0.605, 2.815],
        [0.553, 2.502],
        [0.407, 2.359],
        [0.259, 2.114, 0.078],
      ]),
      2.139,
      0.089,
    )
  }
  // Repeating running-wave frieze visible just below the drip in 753.
  for (let i = -7; i <= 7; i++) {
    const path: Section[] = []
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        a = PI * (1.2 + 2.1 * t),
        r = 0.137 - 0.112 * t
      path.push([i * 0.285 + r * cos(a), 3.8 + r * sin(a), 1 - 0.44 * t])
    }
    s.bead(path, 2.195, 0.029)
  }
}

function casting(near: boolean, seat: number) {
  const s = new Pier()
  s.near = near
  pedestal(s, seat)
  for (let i = 0; i < 4; i++) {
    s.bearing = (i * PI) / 2
    corner(s)
    s.dry = 0.5
    face(s)
    s.dry = 0
  }
  return s.geometry()
}

export function pylon(scene: T.Scene, limestone: T.MeshStandardMaterial, gilding: Gilding) {
  const material = limestone.clone()
  material.vertexColors = true
  material.userData.shade = 0.62
  material.color.setRGB(0.895, 0.862, 0.806)
  material.normalScale.setScalar(0.29)
  // Preserve the pier UVs, converting the scanned plaster albedo into
  // limestone variation in the same way as the abutment.
  material.onBeforeCompile = (shader) => {
    // Pick out the gilded plinth in the same casting as the stone. Keep
    // this transition on the raised bed, below the separately fitted group.
    shader.vertexShader =
      'attribute float soot; varying float vSoot; varying float pierHeight; varying vec3 pierSite;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${siteOf('pierSite')}pierHeight = position.y; vSoot = soot;`,
      )
    shader.fragmentShader =
      'varying float vSoot; varying float pierHeight; varying vec3 pierSite;\n' +
      agedMetal +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #ifdef USE_MAP
        float pore=texture2D(map,vMapUv*3.29).g;
        float stone=texture2D(map,vMapUv).g;
        float wash=texture2D(map,vMapUv*vec2(.43,.16)).g;
        diffuseColor.rgb*=clamp(.35+.39*pore+.33*stone+.38*wash,.38,1.04);
        // Twenty-five years of coal smoke. Rain keeps the columns and the upper
        // faces pale. Soot stays where it never reaches: under the coping, round
        // the capitals and on the wall between the columns (A45499S).
        vec3 pierOut=normalize(vNormal)*mat3(viewMatrix);
        float smoke=.55*wash+.45*texture2D(map,vMapUv*.11+.37).g;
        float ledge=smoothstep(14.2,14.9,pierHeight+1.6*(smoke-.5))*(1.-smoothstep(17.40,17.47,pierHeight));
        float dry=vSoot*smoothstep(4.9,8.5,pierHeight+3.*(smoke-.5));
        float soot=max(ledge,.72*dry)*(1.-smoothstep(.35,.8,pierOut.y))*(.72+.5*smoke);
        diffuseColor.rgb*=1.-min(.80,.82*soot)*vec3(.97,1.,1.02);
      #endif
    `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
      #include <metalnessmap_fragment>
      if(pierHeight>18.15){
        // The sculptors' plinth is gilded with the group it carries.
        AgedMetal aged=agedGilt(pierSite,.8,(normalize(vNormal)*mat3(viewMatrix)).y,length(fwidth(pierSite)));
        diffuseColor.rgb=.78*vColor.rgb*aged.colour;
        roughnessFactor=aged.rough;
        metalnessFactor=aged.metal;
      }`,
        )
  }
  const close = casting(true, pylons[0].h),
    far = casting(false, pylons[0].h)
  for (const { x, z, rot, h } of pylons) {
    gildedGroup(scene, x, h, z, gilding)
    // Independent bounds. A window reflection can see a different tower
    // from the eye, and must never change the eye's active silhouette.
    const eye = new T.Mesh(close, material)
    eye.position.set(x, 0, z)
    eye.rotation.y = -rot * rad
    eye.layers.set(closeCity)
    eye.receiveShadow = eye.castShadow = true
    const mirror = new T.Mesh(far, material)
    mirror.position.copy(eye.position)
    mirror.rotation.copy(eye.rotation)
    mirror.layers.set(reflectedCity)
    mirror.receiveShadow = true
    scene.add(eye, mirror)
  }
}

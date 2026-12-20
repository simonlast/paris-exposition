import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { pylons, rad } from './model.ts'

// A73764X (2560 wide), SW and SE shafts ~107 / 84 px across including
// the round corners. The projecting cornices span ~158 / 120 px. At
// those stations the square silhouettes gain 30.46 / 23.63 px per metre.
// Rol 100313 (753, x6500–8350) resolves the lower steps, torus and joints.
// For capital returns also see commons:File:Pont_Alexandre_III_-_Pylon.jpg.
// Heights and profiles are estimates. The high trophies and pedestal
// cartouches are relief studies only. No unverified inscriptions or figures.
type Section = [y: number, radius: number, shade?: number]
type Point = [x: number, y: number, z: number, shade: number]
const { sin, cos, PI } = Math
const axis = 1.31

// Lay up coursed stone and the more closely spaced mouldings as ruled
// surfaces. A single indexed casting is shared across the four towers.
class Pier {
  positions: number[] = []
  colors: number[] = []
  texels: number[] = []
  triangles: number[] = []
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
            i === 0 || i === profile.length - 1 || (y < 4.9 || y > 13.4 ? i % 4 === 1 : i % 18 === 1),
        )
    this.patch(steps, rings.length - 1, (i, j) => {
      const [y, r, v = 1] = rings[j],
        a = ((2 * i) / steps + 0.75) * PI
      return [axis + cos(a) * r, y, axis - sin(a) * r, v]
    })
  }
  // A bead following a plane curve, sunk slightly into its backing stone.
  bead(path: Section[], z: number, r: number) {
    this.patch(6, path.length - 1, (i, j) => {
      const [x, y, k = 1] = path[j]
      const a = path[j - 1] ?? path[j],
        b = path[j + 1] ?? path[j]
      const theta = Math.atan2(b[1] - a[1], b[0] - a[0]),
        t = (i * PI) / 6
      const w = r * k * cos(t)
      return [x - sin(theta) * w, y + cos(theta) * w, z + r * k * sin(t), 0.77 + 0.24 * sin(t)]
    })
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.texels, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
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
function pedestal(s: Pier) {
  s.square([
    [-0.045, 1.8, 0.79],
    [0.09, 1.8, 0.84],
    [0.125, 1.77],
    [0.14, 1.745, 0.85],
    ...courses(0.15, 1.17, 1.745, 1.745, 3),
    [1.19, 1.795, 0.84],
    [1.24, 1.825],
    [1.29, 1.825],
    [1.32, 1.785, 0.87],
    [1.36, 1.78],
    [1.42, 1.7],
    [1.5, 1.642],
    [1.61, 1.612],
    [1.75, 1.6],
    ...courses(1.76, 3.12, 1.6, 1.6, 4),
    [3.14, 1.648],
    [3.186, 1.649],
    [3.202, 1.63, 0.86],
    [3.47, 1.64],
    [3.51, 1.69, 0.71],
    [3.542, 1.711],
    [3.575, 1.766, 0.68],
    [3.628, 1.814],
    [3.65, 1.984, 0.65],
    [3.706, 2.021],
    [3.77, 2.021],
    [3.796, 2.063],
    [3.84, 2.063],
    [3.861, 2.023],
    [3.92, 1.935],
    [4.03, 1.824],
    [4.16, 1.765],
    [4.18, 1.747],
    [4.43, 1.742],
    [4.45, 1.705],
    [4.46, 0.01],
  ])
  s.square([...courses(4.405, 13.95, 1.36, 1.36, 21), [14.14, 1.37]])
  s.square([
    [14.1, 0.01, 0.55],
    [14.12, 1.825, 0.61],
    [14.165, 1.946],
    [14.28, 1.954],
    [14.302, 1.977, 0.8],
    [14.42, 1.977],
    [14.45, 2.024],
    [14.55, 2.024],
    [14.59, 2.074, 0.82],
    [14.642, 2.087],
    [14.68, 2.051, 0.81],
    [15.23, 2.051],
    [15.253, 2.107, 0.69],
    [15.31, 2.107],
    [15.34, 2.155, 0.65],
    [15.54, 2.155, 0.8],
    [15.56, 2.25, 0.65],
    [15.62, 2.273],
    [15.65, 2.341],
    [15.72, 2.362],
    [15.77, 2.433, 0.76],
    [15.85, 2.483],
    [15.91, 2.546],
    [15.95, 2.581],
    [16.028, 2.581],
    [16.04, 2.54],
    [16.05, 1.68, 0.93],
    [16.18, 1.68],
    [16.248, 1.645],
    [16.29, 1.576],
    [16.314, 1.503],
    [16.32, 1.395],
    [16.63, 1.38],
    [16.665, 1.069, 0.87],
    [16.786, 1.069],
    [16.81, 1.123],
    [16.853, 1.123],
    [16.91, 1.173],
    [17.02, 1.173],
    [17.02, 0.001],
  ])
}

function corner(s: Pier) {
  s.square(
    [
      [4.22, 0.001, 0.65],
      [4.224, 0.61],
      [4.319, 0.707],
      [4.459, 0.707],
      [4.49, 0.677],
      [4.51, 0.01],
    ],
    axis,
    axis,
  )
  s.column([
    [4.46, 0.665, 0.81],
    [4.517, 0.713],
    [4.559, 0.713],
    [4.595, 0.695],
    [4.638, 0.648],
    [4.655, 0.623, 0.71],
    [4.684, 0.675],
    [4.734, 0.689],
    [4.778, 0.68],
    [4.817, 0.633],
    [4.835, 0.604, 0.78],
    [4.858, 0.64],
    [4.895, 0.641],
    [4.921, 0.613],
    ...courses(4.927, 13.435, 0.604, 0.538, 19),
    [13.48, 0.565],
    [13.513, 0.579],
    [13.56, 0.565],
    [13.62, 0.557, 0.79],
    [13.679, 0.564],
    [13.754, 0.612],
    [13.823, 0.658],
    [13.863, 0.658],
    [13.9, 0.643, 0.71],
    [14.01, 0.645],
    [14.054, 0.584],
    [14.17, 0.592],
  ])
  s.square(
    [
      [13.99, 0.001, 0.56],
      [13.995, 0.47, 0.7],
      [14.06, 0.67],
      [14.14, 0.694],
      [14.17, 0.697],
    ],
    axis,
    axis,
  )
}
function face(s: Pier) {
  if (!s.near) {
    // Keep the raised capitals and hanging relief visible across the river.
    for (const side of [-1, 1]) {
      s.square(
        [
          [13.61, 0.06, 0.72],
          [13.76, 0.23],
          [14.062, 0.253],
        ],
        side * axis,
        1.721,
      )
      s.bead(
        [
          [0.22 * side, 13.03, 0.62],
          [0.424 * side, 12.413],
          [0.335 * side, 11.72],
          [0.135 * side, 11.17, 0.54],
        ],
        1.342,
        0.188,
      )
      s.bead(
        [
          [0.45 * side, 10.776, 0.65],
          [0.37 * side, 10.27],
          [0.1 * side, 9.934, 0.29],
        ],
        1.341,
        0.185,
      )
    }
    return
  }
  // Dentils under the projecting bed of the upper cornice.
  for (let j = -12; j <= 12; j++)
    s.square(
      [
        [15.36, 0.001, 0.55],
        [15.365, 0.044, 0.7],
        [15.4, 0.06],
        [15.558, 0.06],
      ],
      j * 0.176,
      2.169,
    )
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      const x = side * axis + edge * 0.476
      const spiral: Section[] = []
      for (let i = 0; i <= 22; i++) {
        const t = i / 22,
          a = t * PI * 3.28,
          r = 0.224 - 0.211 * t
        spiral.push([x + edge * r * sin(a), 13.851 + r * cos(a), 1 - 0.61 * t])
      }
      s.square(
        [
          [13.632, 0.001, 0.55],
          [13.635, 0.03, 0.78],
          [13.65, 0.139, 0.92],
          [13.748, 0.163],
          [14.046, 0.171],
          [14.075, 0.14],
          [14.076, 0.001],
        ],
        x,
        1.808,
      )
      s.bead(spiral, 1.955, 0.061)
      s.bead(
        [
          [x, 13.713],
          [x - 0.046 * edge, 13.55, 0.92],
          [x - 0.047 * edge, 13.44, 0.36],
          [x - 0.059 * edge, 13.363, 0.05],
        ],
        1.83,
        0.093,
      )
    }
    // Paired curls and tapering leaves are visible beside the high relief;
    // the individual subjects differ and remain unmodelled.
    const mirror = (a: Section[]) => a.map(([x, y, k]) => [x * side, y, k] as Section)
    s.bead(
      mirror([
        [0.108, 13.062, 0.15],
        [0.36, 12.856],
        [0.478, 12.579],
        [0.407, 12.48],
        [0.343, 12.56, 0.19],
      ]),
      1.355,
      0.096,
    )
    s.bead(
      mirror([
        [0.41, 12.427],
        [0.496, 12.149],
        [0.452, 11.84],
        [0.375, 11.631],
        [0.292, 11.389],
        [0.173, 11.289],
        [0.069, 11.057, 0.35],
      ]),
      1.354,
      0.107,
    )
    for (let i = 0; i < 5; i++) {
      const h = 11.46 + 0.238 * i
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
        [0.49, 10.833, 0.09],
        [0.564, 10.596],
        [0.415, 10.266],
        [0.306, 10.074],
        [0.151, 9.96],
        [0.055, 9.841, 0.32],
      ]),
      1.356,
      0.144,
    )
    // Projecting lower scrolls. Keep the middle field clear until the
    // different shield and figure groups can be studied independently.
    s.bead(
      mirror([
        [0.554, 2.721, 0.29],
        [0.639, 2.836],
        [0.549, 2.949],
        [0.402, 2.887],
        [0.41, 2.546],
        [0.356, 2.283],
        [0.258, 2.057],
        [0.126, 1.942],
        [0.045, 1.773, 0.057],
      ]),
      1.591,
      0.105,
    )
    s.bead(
      mirror([
        [0.356, 2.556, 0.4],
        [0.605, 2.365],
        [0.553, 2.052],
        [0.407, 1.909],
        [0.259, 1.664, 0.078],
      ]),
      1.589,
      0.089,
    )
  }
  // Repeating running-wave frieze visible just below the drip in 753.
  for (let i = -5; i <= 5; i++) {
    const path: Section[] = []
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        a = PI * (1.2 + 2.1 * t),
        r = 0.137 - 0.112 * t
      path.push([i * 0.285 + r * cos(a), 3.339 + r * sin(a), 1 - 0.44 * t])
    }
    s.bead(path, 1.634, 0.029)
  }
}

function casting(near: boolean) {
  const s = new Pier()
  s.near = near
  pedestal(s)
  for (let i = 0; i < 4; i++) {
    s.bearing = (i * PI) / 2
    corner(s)
    face(s)
  }
  return s.geometry()
}

export function pylon(scene: T.Scene, limestone: T.MeshStandardMaterial) {
  const material = limestone.clone()
  material.vertexColors = true
  material.color.setRGB(0.895, 0.862, 0.806)
  material.normalScale.setScalar(0.29)
  // Preserve the pier UVs, converting the scanned plaster albedo into
  // limestone variation in the same way as the abutment.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
        float pore=texture2D(map,vMapUv*3.29).g;
        float stone=texture2D(map,vMapUv).g;
        float wash=texture2D(map,vMapUv*vec2(.43,.16)).g;
        diffuseColor.rgb*=clamp(.35+.39*pore+.33*stone+.38*wash,.38,1.04);
      #endif
    `,
    )
  }
  const close = casting(true),
    far = casting(false)
  for (const { x, z, rot } of pylons) {
    // Independent bounds. A window reflection can see a different tower
    // from the eye, and must never change the eye's active silhouette.
    const lod = new T.LOD()
    lod.position.set(x, 0, z)
    lod.rotation.y = -rot * rad
    lod.layers.set(closeCity)
    for (const g of [close, far]) {
      const mesh = new T.Mesh(g, material)
      mesh.layers.set(closeCity)
      mesh.receiveShadow = mesh.castShadow = true
      lod.addLevel(mesh, g === close ? 0 : 47, 0.06)
    }
    const mirror = new T.Mesh(far, material)
    mirror.position.copy(lod.position)
    mirror.rotation.copy(lod.rotation)
    mirror.layers.set(reflectedCity)
    mirror.receiveShadow = true
    scene.add(lod, mirror)
  }
}

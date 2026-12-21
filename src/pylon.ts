import { setSmoothNormals } from './geometry/mold.ts'
import * as T from 'three'
import { southwestGroup } from './gilding.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { pylons, rad } from './model.ts'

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
            i === 0 || i === profile.length - 1 || (y < 5.7 || y > 14.6 ? i % 4 === 1 : i % 18 === 1),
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
  s.square([...courses(5.04, 15.12, 1.36, 1.36, 21), [15.31, 1.37]])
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
    [16.86, 2.54, 0.65],
    [16.92, 2.58],
    [16.97, 2.66],
    [17.03, 2.71],
    [17.12, 2.81, 0.76],
    [17.24, 2.89],
    [17.34, 2.98],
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
      [15.34, 0.697],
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
          [14.78, 0.06, 0.72],
          [14.93, 0.23],
          [15.232, 0.253],
        ],
        side * axis,
        1.721,
      )
      s.bead(
        [
          [0.22 * side, 14.2, 0.62],
          [0.424 * side, 13.583],
          [0.335 * side, 12.89],
          [0.135 * side, 12.34, 0.54],
        ],
        1.342,
        0.188,
      )
      s.bead(
        [
          [0.45 * side, 11.946, 0.65],
          [0.37 * side, 11.44],
          [0.1 * side, 11.104, 0.29],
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
        [16.64, 0.001, 0.55],
        [16.645, 0.044, 0.7],
        [16.68, 0.068],
        [16.838, 0.06],
      ],
      j * 0.194,
      2.402,
    )
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      const x = side * axis + edge * 0.476
      const spiral: Section[] = []
      for (let i = 0; i <= 22; i++) {
        const t = i / 22,
          a = t * PI * 3.28,
          r = 0.224 - 0.211 * t
        spiral.push([x + edge * r * sin(a), 15.021 + r * cos(a), 1 - 0.61 * t])
      }
      s.square(
        [
          [14.802, 0.001, 0.55],
          [14.805, 0.03, 0.78],
          [14.82, 0.139, 0.92],
          [14.918, 0.163],
          [15.216, 0.171],
          [15.245, 0.14],
          [15.246, 0.001],
        ],
        x,
        1.808,
      )
      s.bead(spiral, 1.955, 0.061)
      s.bead(
        [
          [x, 14.883],
          [x - 0.046 * edge, 14.72, 0.92],
          [x - 0.047 * edge, 14.61, 0.36],
          [x - 0.059 * edge, 14.533, 0.05],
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
    face(s)
  }
  return s.geometry()
}

export function pylon(scene: T.Scene, limestone: T.MeshStandardMaterial, gilding: T.BufferGeometry[]) {
  const material = limestone.clone()
  material.vertexColors = true
  material.color.setRGB(0.895, 0.862, 0.806)
  material.normalScale.setScalar(0.29)
  // Preserve the pier UVs, converting the scanned plaster albedo into
  // limestone variation in the same way as the abutment.
  material.onBeforeCompile = (shader) => {
    // Pick out the gilded plinth in the same casting as the stone. Keep
    // this transition on the raised bed, below the separately fitted group.
    shader.vertexShader =
      'varying float pierHeight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npierHeight = position.y;',
      )
    shader.fragmentShader =
      'varying float pierHeight;\n' +
      shader.fragmentShader
        .replace(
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
        .replace(
          '#include <metalnessmap_fragment>',
          `
      #include <metalnessmap_fragment>
      if(pierHeight>18.15){
        diffuseColor.rgb=vColor.rgb*vec3(.845,.553,.147);
        roughnessFactor=.34;
        metalnessFactor=.84;
      }`,
        )
  }
  const close = casting(true, pylons[0].h),
    far = casting(false, pylons[0].h)
  for (const { x, z, rot, h } of pylons) {
    if (x < 0 && z > 0) southwestGroup(scene, x, h, z, gilding)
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

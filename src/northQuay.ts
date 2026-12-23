import { pi, type Profile, bevel, Masonry, floorExposure } from './quayStone.ts'
import * as T from 'three'
import { northGate } from './northGate.ts'

// Metres in the IGN four-cap frame. The outer stair string and rear walk
// follow the bank b=z+.106x, the gate between them and the pylon turns SE.
// The second vertex colour channel distinguishes the northern floor
// from the western slabs and upright stone in the shared shading pass.
function floorReceiver(g: T.BufferGeometry) {
  const c = g.attributes.color
  for (let i = 0; i < c.count; i++) c.setY(i, 2)
}
const floor = -5.95
// Straight spring height plus an equal-area rectangle for the arch.
const openingHeight = -4.5 - floor + (pi / 4) * 2.875
const footing = -4.816
const pitch = (-0.428 - footing) / 11
const bearing = Math.atan(0.106)
const roll = (t: number) => 0.084 * Math.sin(pi * t) ** 0.64
const shade = (t: number, i: number) =>
  (0.22 + 0.72 * Math.sin(pi * t) ** 0.32) * (0.97 + 0.03 * Math.cos(8 * i))

// Rol 751 x1960–2065 y3314–3376. The river-facing pilasters stand beside the
// bottom shoe. Pitch from the visible gaps, concealed count approximate.
function shoeGuard(inside: Masonry, origin: T.Vector3) {
  // Plan dimensions in the four-cap frame, placed on the reflected passage.
  function slab(x: number, y: number, z: number, w: number, h: number, d: number, t: number, edge = 0) {
    inside.block(origin.z - z, y, origin.x - x, d, h, w, edge, t)
  }
  // IGN strips 40/41, from the low shelf to the raised sill.
  // Keep the lower return behind the turned end of the first iron rib.
  slab(-21.065, -8.68, -53.243, 1.91, 2.558, 0.65, 0.39)
  slab(-21.065, -6.16, -53.112, 1.91, 0.167, 0.912, 0.64, 0.018)
  slab(-21.011, -6.016, -53.196, 2.018, 0.347, 0.732, 0.58)
  slab(-21.036, -5.696, -52.993, 2.04, 0.16, 0.315, 0.69)
  slab(-21.036, -4.925, -52.993, 2.04, 0.161, 0.32, 0.81, 0.014)
  for (let i = 0; i <= 7; i++) {
    const x = -21.594 + i * 0.214
    slab(x, -5.559, -52.993, 0.094, 0.657, 0.148, 0.76)
    slab(x, -5.003, -52.993, 0.15, 0.092, 0.22, 0.79)
  }
  slab(-21.843, -5.552, -52.993, 0.41, 0.645, 0.21, 0.73)
}

// Eleven rolled courses between plinth and cornice, facing the left of its run.
function face(s: Masonry, x0: number, z0: number, x1: number, z1: number) {
  const dx = x1 - x0,
    dz = z1 - z0,
    len = Math.hypot(dx, dz),
    nx = -dz / len,
    nz = dx / len
  for (let i = 0; i < 11; i++)
    s.patch(1, 9, (u, t) => {
      const d = roll(t)
      return [x0 + dx * u + nx * d, footing + (i + t) * pitch, z0 + dz * u + nz * d, shade(t, i)]
    })
  for (const [y, h, d] of [
    [-6.21, 1.398, 0.026],
    [-0.44, 0.202, 0.08],
    [-0.25, 0.092, 0.29],
    [-0.166, 0.28, 0.42],
    [0.102, 0.103, 0.3],
  ]) {
    s.patch(1, 1, (u, t) => [x0 + dx * u + nx * d, y + t * h, z0 + dz * u + nz * d, 0.92])
    for (const top of [false, true])
      s.patch(
        1,
        1,
        (u, t) => [
          x0 + dx * u + nx * (d - 1.23 * t),
          top ? y + h : y,
          z0 + dz * u + nz * (d - 1.23 * t),
          0.85,
        ],
        !top,
      )
  }
}

export function northwest(scene: T.Scene, mouth: T.Mesh, mat: T.MeshStandardMaterial) {
  const root = new T.Group()
  scene.add(root)
  root.name = 'North quay'
  root.position.set(-32.4, 0, -70.87)
  root.rotation.y = bearing
  const west = mouth.clone(false)
  west.name = 'Northwest passage'
  scene.add(west)
  west.position.set(-23.387, 0, -58.707)
  west.rotation.y = -pi / 2
  west.scale.set(-1, 1, 1)
  const inside = new Masonry()
  // At 16 m the straight lining gives way to the skew. The eastern
  // opening lies at x +24.061, across the full width of the deck.
  const threshold = inside.patch(
    24,
    6,
    (u, t) => {
      const x = (t - 0.5) * 5.76
      return [x, floor, -16 * u, 0.75, floorExposure(16 * u, x, 2.875, openingHeight, 47.448)]
    },
    true,
  )
  floorReceiver(threshold)
  // The walk and the bore use different axes. Continue the outside stone
  // grain in the quay frame so the map and normal map cross the threshold.
  west.updateMatrix()
  root.updateMatrix()
  const frame = root.matrix.clone().invert().multiply(west.matrix)
  const { position, uv } = threshold.attributes
  const p = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(frame)
    uv.setXY(i, p.x + 0.731 * p.z, floor - 0.57 * p.z)
  }
  // The west lamp bed extends inboard to meet the last iron post.
  inside.block(-4.58, 0.16, -2.87, 1.03, 1.048, 2.22, 0.021, 0.91)
  inside.block(-4.58, 1.049, -2.87, 1.22, 0.16, 2.22, 0.023)
  inside.block(-4.39, 0.167, -1.601, 2.108, 1.04, 0.39, 0.018, 0.84)
  // The iron bears against the projecting masonry immediately below
  // the lamp. The through passage ends before this bearing begins.
  inside.block(-4.21, -8.38, -8.6, 2.65, 2.48, 15.82, 0, 0.51)
  // Set back just the last 2.2 m to the existing passage lining. The stone
  // behind the short guard is recessed in both Rol and the Jarvis oblique.
  inside.block(-4.105, -6.08, -2.85, 2.41, 5.67, 2.2, 0, 0.215)
  inside.block(-4.19, -6.08, -10.2875, 2.58, 5.67, 12.675, 0, 0.47)
  shoeGuard(inside, west.position)
  inside.finish(west, mat).name = 'Northwest threshold'
  const s = new Masonry()
  const rear = -3.37
  // Rail behind both visible flights in 751. The continued pitch away
  // from the stair is estimated.
  s.block(-19.5, -8, rear - 2.86, 37, 7.93, 5.72, 0, 0.87)
  s.block(-18, -0.47, rear, 34, 0.23, 0.34, 0.025, 0.78)
  s.block(-18, -0.24, rear, 34, 0.26, 0.52, 0.039, 0.88)
  s.block(-18, 0.02, rear, 34, 0.23, 0.51, 0.032, 0.78)
  s.block(-18, 1.03, rear, 34, 0.24, 0.68, 0.046, 0.97)
  for (let j = 0; j <= 6; j++) {
    const x = -1.59 - 5.46 * j
    s.block(x, 0.17, rear, 1.03, 0.99, 0.62, 0.021, 0.87)
    s.block(x, 1.15, rear, 1.22, 0.19, 0.72, 0.023)
    if (j === 6) break
    for (let i = 0; i < 12; i++) {
      const p = x - 0.515 - ((i + 0.5) * 4.43) / 12
      s.patch(7, 7, (u, v) => {
        const k = Math.round(7 * v)
        const r = [0.144, 0.136, 0.082, 0.134, 0.068, 0.052, 0.137, 0.135][k]
        return [
          p + r * Math.cos(2 * pi * u),
          [0.235, 0.313, 0.405, 0.564, 0.772, 0.917, 0.938, 1.04][k],
          rear - r * Math.sin(2 * pi * u),
          0.84,
        ]
      })
    }
  }
  // The landing runs under the upper walk at its rear and eastern edges.
  // Allow for the different bank bearings and avoid coplanar top faces.
  const plan = new T.Shape()
  plan.moveTo(-1.27, 4.13)
  for (const [x, z] of [
    [11.9, -4.13],
    [11.9, 7.55],
    [8.15, 7.55],
    [8.03, 9.24],
    [4.46, 9.24],
    [4.46, 5.34],
    [2.92, 5.34],
    [-0.56, 0.05],
    [-1.27, 0.05],
  ])
    plan.lineTo(x, -z)
  const landing = new T.ExtrudeGeometry(plan, { depth: 0.437, bevelEnabled: false })
  s.add(landing.rotateX(-pi / 2).translate(0, -0.439, 0), 0.82)
  s.block(-0.53, -0.1, 0.06, 1.58, 1.19, 0.89, 0.016, 0.84)
  s.block(-0.53, 1.04, 0.06, 1.66, 0.18, 1, 0.021, 0.9)
  s.block(3.7, 0.08, 5.41, 1.88, 1.04, 0.75, 0.022)
  s.block(3.7, 1.08, 5.41, 1.92, 0.17, 0.82, 0.02)
  s.block(6.24, 0.05, 8.16, 3.88, 0.24, 2.19, 0.02)
  // Turn twice beneath the pylon, from the splay to the west mouth.
  face(s, -1.27, 0.166, -0.3, 0.166)
  face(s, 2.7, 5.39, 4.47, 5.39)
  face(s, 4.42, 5.23, 4.42, 9.35)
  face(s, 4.16, 9.3, 8.45, 9.3)
  // The lower landing runs to b≈−54.5. Trim the east side on the
  // constant world X plane of the arch to avoid a second overlapping floor.
  const end = 19.7
  const limit = (z: number) => (9.013 - Math.sin(bearing) * z) / Math.cos(bearing)
  const pavement = s.patch(16, 22, (u, t) => {
    const z = (end - 0.235) * u
    // Bias unchanged sample count towards the steep gradient at the wall.
    const x = T.MathUtils.lerp(-35, limit(z), t * (2 - t))
    const run = (x - limit(z)) * Math.cos(bearing)
    const sky = floorExposure(run, 0, 2.875, openingHeight, 47.448)
    return [x, floor, z, 0.75, Math.min(sky, 0.48 + 0.52 * Math.min(1, z / 4))]
  })
  floorReceiver(pavement)
  s.block(-13.94, -8.4, end, 42.12, 2.305, 0.44, 0, 0.71)
  for (let i = 0; i < 28; i++)
    s.block(-35 + (i + 0.5) * 1.504, -6.11, end, 1.504, 0.16, 0.52, 0.017, 0.93)
  flight(s)
  northUrn(s)
  s.finish(root, mat).name = 'Steps to the north quay'
  gateReveal(scene, mat, { x: -30.94, z: -68.15, turn: -50, deep: 8.2 }, 'North gate')
}
// Rol 751 x1074–1168, y2835–2976. One lidded urn on the stair-end
// pier. The scroll and vase depths are estimated from a later oblique.
function northUrn(s: Masonry) {
  const urn = new Masonry()
  const x = 0,
    y = 0,
    z = 0
  urn.block(x, y, z, 1.15, 0.123, 0.976, 0.023, 0.92)
  urn.turned(x, y, z, [
    [0.118, 0.495, 0.69],
    [0.146, 0.51],
    [0.19, 0.477],
    [0.243, 0.335],
    [0.267, 0.337, 0.71],
    [0.296, 0.381],
    [0.323, 0.362],
    [0.347, 0.283],
    [0.448, 0.267, 0.56],
    [0.467, 0.401, 0.78],
    [0.495, 0.405],
    [0.525, 0.407, 0.71],
    [0.576, 0.493],
    [0.647, 0.581],
    [0.759, 0.638],
    [0.846, 0.636],
    [0.918, 0.583],
    [0.949, 0.529, 0.74],
    [0.983, 0.54],
    [1.022, 0.53],
    [1.104, 0.543],
    [1.326, 0.606],
    [1.401, 0.657],
    [1.436, 0.645, 0.74],
    [1.466, 0.586],
    [1.572, 0.582, 0.65],
    [1.675, 0.689, 0.62],
    [1.71, 0.742],
    [1.763, 0.748],
    [1.814, 0.672],
    [1.84, 0.526, 0.75],
    [1.943, 0.498, 0.63],
    [1.998, 0.533],
    [2.036, 0.536],
    [2.067, 0.467],
    [2.173, 0.321],
    [2.211, 0.225],
    [2.236, 0.208, 0.62],
    [2.253, 0.241],
    [2.323, 0.238],
    [2.444, 0.187],
    [2.543, 0.145],
    [2.589, 0.073],
    [2.6, 0.012],
  ])
  for (const sign of [-1, 1]) {
    // The ears curl inward over a projecting rim. Sweep an oval section
    // along each spiral, thickest near the root at the lid.
    urn.patch(8, 22, (u, v) => {
      const a = pi * (1 - 2.38 * v),
        da = -2.38 * pi
      const r = 0.235 - 0.196 * v,
        c = Math.cos(a),
        b = Math.sin(a)
      const dx = sign * (-0.196 * c - r * b * da),
        dy = -0.196 * b + r * c * da
      const w = 2 * pi * u,
        taper = 1 - 0.37 * v - 0.59 * Math.pow(v, 24)
      const d = (0.073 * taper * Math.cos(w)) / Math.hypot(dx, dy)
      return [
        x + sign * (0.789 + r * c) - d * dy,
        y + 1.783 + r * b + d * dx,
        z + 0.158 * taper * Math.sin(w),
        0.96 - 0.32 * v,
      ]
    })
  }

  for (const part of urn.parts) {
    part.scale(0.76, 0.816, 0.76).translate(0.028, 1.21, 0.045)
    s.parts.push(part)
  }
}

// Rol 751 at x390–1080 y2950–3430 separates two rising runs, a
// short landing and a stone ball. Tread count and depth are inferred.
function flight(s: Masonry) {
  const top = -1.25,
    run = 3.67,
    landing = 1.26,
    middle = top - run,
    lower = middle - landing,
    foot = lower - run
  const rise = 1.9,
    slope = rise / run
  const line = (x: number) =>
    x > middle ? (x - top) * slope : x > lower ? -rise : -rise + (x - lower) * slope
  // Horizontal rustication dies into the sloping outer string. Continue
  // the wall behind the nosings so the recesses do not expose the stairs.
  const edge = (y: number) => (y >= -rise ? top + y / slope : lower + (y + rise) / slope)
  for (let i = 0; i < 11; i++) {
    const y = footing + i * pitch
    const h = pitch
    const a = Math.max(foot, edge(y - 0.05))
    s.patch(1, 12, (u, t) => [a + (top - a) * u, y + t * h, 0.166 + roll(t), shade(t, i - 4)])
  }
  s.patch(1, 1, (u, t) => [
    T.MathUtils.lerp(foot, top, u),
    T.MathUtils.lerp(-6.11, footing, t),
    0.225,
    0.79,
  ])
  s.patch(1, 1, (u, t) => [foot + u * (top - foot), footing, 0.225 - 0.105 * t, 0.69])
  function stone(a: number, b: number, y: number, h: number, w: number, bevelSize: number, tone = 1) {
    const g = bevelSize ? bevel(b - a, h, w, bevelSize) : new T.BoxGeometry(b - a, h, w)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (a + b) / 2
      p.setXYZ(i, x, p.getY(i) * 0.74 + line(x) + 0.74 * (y + h / 2), p.getZ(i) + 0.065)
    }
    g.computeVertexNormals()
    s.add(g, tone)
  }
  const shape: Profile = [
    [0, 0.127, 0.66],
    [0.043, 0.125],
    [0.066, 0.084, 0.64],
    [0.112, 0.092],
    [0.205, 0.132],
    [0.258, 0.127],
    [0.38, 0.081],
    [0.47, 0.053],
    [0.503, 0.057, 0.63],
    [0.528, 0.088],
    [0.552, 0.081, 0.75],
    [0.568, 0.078],
    [0.607, 0.127],
    [0.62, 0.126, 0.73],
  ]
  for (const [a, b] of [
    [foot, lower],
    [lower, middle],
    [middle, top],
  ]) {
    const level = a === lower
    const treads = level ? 1 : 11
    const pitch = (b - a) / treads
    for (let j = 0; j < treads; j++) {
      const x = a + j * pitch,
        y = line(x + pitch)
      s.block(x + pitch / 2, -7.21, -1.774, pitch, 7.145 + y, 3.36, 0, 0.81)
      s.block(x + pitch / 2 - 0.015, y - 0.068, -1.78, pitch + 0.03, 0.068, 3.38, 0.009, 0.95)
    }
    // Broad sill and a smaller roll under the cap follow each break.
    s.patch(1, 1, (u, t) => {
      const x = a + (b - a) * u
      return [x, t === 0 ? -7.2 : line(x), 0.097, 0.78]
    })
    stone(a, b, -0.255, 0.395, 0.38, 0, 0.69)
    stone(a, b, -0.008, 0.392, 0.692, 0.022, 0.81)
    stone(a, b, 0.374, 0.116, 0.812, 0.017, 0.97)
    stone(a, b, 0.487, 0.164, 0.542, 0.012, 0.76)
    stone(a, b, 1.483, 0.075, 0.458, 0.007, 0.77)
    stone(a, b, 1.556, 0.131, 0.62, 0.018, 0.97)
    if (level) {
      stone(a, b, 0.647, 0.84, 0.534, 0.026, 0.96)
      continue
    }
    const start = a + 0.53,
      end = b - 0.51
    stone(a, start, 0.646, 0.843, 0.514, 0.015)
    stone(end, b, 0.646, 0.843, 0.514, 0.015)
    // Ten dark intervals on each run. Turn the waists vertically and
    // rake both ends where they bear on the inclined stones.
    for (let i = 1; i <= 9; i++) {
      const x = start + ((end - start) * i) / 10
      stone(x - 0.133, x + 0.133, 0.644, 0.119, 0.27, 0.008, 0.87)
      stone(x - 0.131, x + 0.131, 1.375, 0.119, 0.268, 0.008, 0.86)
      s.patch(10, shape.length - 1, (u, v) => {
        const [h, r, c = 1] = shape[Math.round(v * (shape.length - 1))]
        const dx = r * Math.cos(2 * pi * u)
        return [x + dx, line(x + dx) + 0.74 * (0.759 + h), 0.065 - r * Math.sin(2 * pi * u), c]
      })
    }
  }

  // A second landing and lower run continue west of the ball. Their
  // height is constrained by the 2023 elevation samples, not visible
  // treads in the 1925 view. The railing turns out around the pedestal.
  s.block(foot - 0.855, -6.11, -1.75, 1.71, 2.31, 3.4, 0, 0.82)
  for (let i = 0; i < 12; i++) {
    const y = -3.8 - (i + 1) * (2.15 / 12)
    s.block(foot - 1.71 - (i + 0.5) * 0.34, -6.12, -1.75, 0.34, 6.12 + y, 3.4, 0.008, 0.84)
  }
  const post = -10.89
  s.block(-10.35, -6.05, 0.27, 1.03, 3.4, 0.79, 0.02, 0.78)
  for (const [y, h, w, c] of [
    [-6.05, 2.26, 1.48, 0.84],
    [-3.82, 0.13, 1.58, 0.72],
    [-3.71, 0.68, 1.44, 0.88],
    [-3.055, 0.1, 1.47, 0.71],
    [-2.98, 0.19, 1.65, 0.97],
    [-2.81, 0.16, 1.2, 0.82],
  ])
    s.block(post, y, 1.21, w, h, w, 0.028, c)
  s.turned(post, -2.66, 1.21, [
    [0, 0.44],
    [0.07, 0.45],
    [0.13, 0.28],
    [0.25, 0.25],
    [0.33, 0.266],
  ])
  s.add(new T.SphereGeometry(0.489, 20, 14).translate(post, -1.89, 1.21), 0.98)
}
// The 751 arch at (1240,3119) and the five-leaf grille behind it have
// different centres in projection. The splay turns through the corner on
// the diagonal between the surveyed stair and pylon rather than sliding
// the grille horizontally. Counts behind the cart remain uncertain.
type Gate = { x: number; z: number; turn: number; deep: number }
function gateReveal(
  scene: T.Scene,
  mat: T.MeshStandardMaterial,
  { x, z, turn, deep }: Gate,
  name: string,
) {
  const frame = new T.Group()
  frame.position.set(x, 0, z)
  frame.rotation.y = (turn * pi) / 180
  scene.add(frame)
  const s = new Masonry()
  const door = new T.Group()
  door.position.y = floor
  frame.add(door)
  const radius = 1.62,
    spring = 2.09,
    vault = 1.6,
    depth = 0.67
  northGate(door, radius, spring, vault, depth)
  const jamb = 2.17
  const widths = [2.58, 2.58, 2.58, 2.58, 2.56, 2.48, 2.39, 2.24, 2.06, 1.85, 1.58, 1.24, 0.83, 0.42, 0]
  const run = [0, 0.12, 0.28, 0.45, 0.56, 0.62, 0.67, 0.95, 1.6, 3.1, 5.9, 8.2].filter((d) => d <= deep)
  for (const sign of [-1, 1]) {
    const right = sign > 0
    for (let i = 0; i < 14; i++) {
      function profile(t: number, d = 0): [number, number, number, number, number] {
        const f = T.MathUtils.smoothstep(d, 0, 0.59)
        const a = ((pi / 2) * Math.max(0, i + t - 3)) / 11
        // The courses roll round the arris and continue into the splay
        // in 751. Fade the frontal projection first, retaining a rounded
        // inner ridge until the short transition to the grille seat.
        const ridge = roll(t)
        const cut = ridge * (1 - f)
        const relief = ridge * (0.52 + 0.22 * f) * (1 - T.MathUtils.smoothstep(d, 0.38, 0.59))
        const width = T.MathUtils.lerp(jamb, radius - 0.013, f) - relief
        const rise = T.MathUtils.lerp(2.48, vault - 0.013, f) - relief
        const level = T.MathUtils.lerp(2.08, spring, f)
        const y =
          i < 3 ? T.MathUtils.lerp(footing - floor, level, (i + t) / 3) : level + rise * Math.sin(a)
        const shadow = 1 / (1 + 3.7 * d * d)
        return [
          i + t === 14 ? 0 : sign * width * Math.cos(a),
          floor + y,
          cut - d,
          T.MathUtils.lerp(shade(t, i), 0.6, f),
          0.016 + 0.984 * shadow,
        ]
      }
      const bed = (t: number) => footing + pitch * Math.min(11, i + t)
      const bend = (t: number) => sign * T.MathUtils.lerp(widths[i], widths[i + 1], t)
      if (i < 11)
        s.patch(
          1,
          10,
          (u, t) => [T.MathUtils.lerp(sign * 3.22, bend(t), u), bed(t), roll(t), shade(t, i)],
          right,
        )
      s.patch(
        1,
        10,
        (u, t) => {
          const [x, y, z, c] = profile(t)
          return [T.MathUtils.lerp(bend(t), x, u), T.MathUtils.lerp(bed(t), y, u), z, c]
        },
        right,
      )
      s.patch(run.length - 1, 10, (u, t) => profile(t, run[Math.round(u * (run.length - 1))]), right)
    }
    // Return the dressed stone beneath the arch to the plain base.
    s.patch(
      run.length - 1,
      1,
      (u, t) => {
        const d = run[Math.round(u * (run.length - 1))]
        const f = T.MathUtils.smoothstep(d, 0, 0.59)
        return [
          sign * T.MathUtils.lerp(jamb, radius - 0.013, f),
          T.MathUtils.lerp(floor, footing, t),
          -d,
          0.8,
          0.016 + 0.984 / (1 + 3.7 * d * d),
        ]
      },
      right,
    )
    s.block(sign * 2.7, -6.1, -0.06, 1.07, 1.286, 0.132, 0.004, 0.82)
  }
  // The broad upper rail and two banks of balusters are visible in Rol.
  for (const [y, h, d] of [
    [-0.442, 0.194, 0.018],
    [-0.26, 0.125, 0.28],
    [-0.145, 0.26, 0.35],
    [0.11, 0.19, 0.208],
  ])
    s.block(0, y, d - 0.53, 6.52, h, 1.06, 0.018)
  // The hand rail is no deeper than its posts, or it reaches into the head of the stairs.
  s.block(0, 1.05, 0, 6.52, 0.177, 0.55, 0.018)
  s.block(0, 0.22, 0, 0.76, 0.859, 0.44, 0.019)
  for (const sign of [-1, 1]) {
    s.block(sign * 2.97, 0.22, 0, 0.53, 0.862, 0.49, 0.023)
    for (let i = 0; i < 8; i++)
      s.turned(sign * (0.53 + i * 0.29), 0.294, 0, [
        [0, 0.12],
        [0.095, 0.12],
        [0.18, 0.076],
        [0.32, 0.122],
        [0.57, 0.049],
        [0.69, 0.075],
        [0.71, 0.117],
        [0.77, 0.12],
      ])
  }
  s.patch(12, 1, (u, t) => [(t - 0.5) * 3.23, floor - 0.002, -deep * u, 0.64 / (1 + 36 * u * u)], true)
  s.block(0, floor, -deep - 0.09, 3.34, 4.4, 0.19, 0, 0.04)
  s.finish(frame, mat).name = name
}

// The twin of that gate beside the southwestern pylon. A73764X looks at it from
// the west: jambs, crown and the end of its wall fall within 30 cm of where
// the north gate comes to stand when it is carried over in the frame of the bank.
// The grille is taken over from the north side, where Rol 751 shows it.
export function southwestGate(scene: T.Scene, mat: T.MeshStandardMaterial) {
  gateReveal(scene, mat, { x: -30.26, z: 74.64, turn: -118.24, deep: 0.95 }, 'Southwest gate')
  const root = new T.Group()
  root.position.set(0, 0, 56)
  root.rotation.y = Math.atan(0.1)
  scene.add(root)
  const s = new Masonry()
  // Short returns to the pylon and to the wall of the stairs.
  face(s, -28.4, 12.87, -30.2, 12.87)
  face(s, -32.9, 17.05, -33.92, 17.05)
  // The walk behind the balustrade.
  const plan = new T.Shape()
  plan.moveTo(-26.98, -12.6)
  for (const [a, d] of [
    [-30.25, 12.8],
    [-33.05, 17],
    [-33.92, 17.05],
    [-33.92, 17.42],
    [-26.98, 17.42],
  ])
    plan.lineTo(a, -d)
  const walk = new T.ExtrudeGeometry(plan, { depth: 0.437, bevelEnabled: false })
  s.add(walk.rotateX(-pi / 2).translate(0, -0.434, 0), 0.82)
  s.block(-29.3, 0.08, 12.95, 1.75, 1.04, 0.6, 0.022)
  s.block(-29.3, 1.08, 12.95, 1.8, 0.17, 0.7, 0.02)
  // This pier stops short of the stairs, whose head lies just behind it.
  s.block(-33.6, 0.08, 17.42, 0.8, 1.08, 0.79, 0.022)
  s.block(-33.6, 1.12, 17.42, 0.9, 0.17, 0.89, 0.02)
  s.finish(root, mat).name = 'Southwest gate walls'
}

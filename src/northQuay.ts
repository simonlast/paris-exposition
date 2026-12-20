import {
  spring,
  pitch,
  lowerPitch,
  crown,
  pi,
  type Profile,
  bevel,
  Masonry,
  aperture,
  roll,
  shade,
  interior,
} from './quayStone.ts'
import * as T from 'three'
import { northGate } from './northGate.ts'

export function northwest(scene: T.Scene, mouth: T.Mesh, mat: T.MeshStandardMaterial) {
  const west = mouth.clone()
  west.name = 'Northwest passage'
  scene.add(west)
  west.position.set(-19.83, 0, -60.6)
  west.rotation.y = -pi / 2
  west.scale.x = -1
  const root = new T.Group()
  scene.add(root)
  root.name = 'North quay'
  root.position.set(-33.06, 0, -61.8)
  root.rotation.y = Math.atan(0.1)
  const portal = mouth.clone()
  portal.name = 'North gate'
  portal.scale.set(0.552, 1, 0.64)
  root.add(portal)
  const s = new Masonry()
  gateReveal(s, root)
  // Continue the upper walk behind the two flights. The gate is
  // recessed into the same embankment.
  // The high walk continues across the back of the stair in 751.
  // Preserve its silhouette with a turned rail above the ledge.
  const rear = -4.14
  s.block(-19.7, -8, rear - 2.87, 31.86, 8, 5.72, 0, 0.87)
  s.block(-19.7, -0.47, rear, 31.85, 0.23, 0.34, 0.025, 0.78)
  s.block(-19.7, -0.24, rear, 31.91, 0.26, 0.52, 0.039, 0.88)
  s.block(-19.7, 0.02, rear, 31.91, 0.23, 0.51, 0.032, 0.78)
  s.block(-19.7, 1.03, rear, 31.94, 0.24, 0.68, 0.046, 0.97)
  for (let j = 0; j <= 6; j++) {
    const x = -4.19 - 5.14 * j
    s.block(x, 0.17, rear, 1.03, 0.99, 0.62, 0.021, 0.87)
    s.block(x, 1.17, rear, 1.22, 0.19, 0.72, 0.023)
    if (j === 6) break
    for (let i = 0; i < 12; i++) {
      const p = x - 0.51 - ((i + 0.5) * 4.12) / 12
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

  s.block(-3.1, 0.47, 0.08, 1.43, 1.1, 0.69, 0.021, 0.86)
  s.block(-3.1, 1.544, 0.08, 1.51, 0.156, 0.78, 0.025, 0.91)
  s.block(5.29, 0.04, 0.08, 3.13, 1.57, 0.93, 0.029, 0.89)
  s.block(5.27, 1.554, 0.08, 3.22, 0.155, 1, 0.034, 0.95)
  s.block(8.58, 0.065, -0.65, 4.1, 0.31, 3.43, 0.037, 0.89)
  s.block(11.8, 0.025, 0.08, 2.94, 1.6, 0.85, 0.025, 0.89)
  s.block(11.84, 1.54, 0.08, 3.08, 0.152, 0.98, 0.021, 0.9)
  const edge = 3.74
  function course(a: number, b: number, z: number, bed: number, h: number) {
    s.patch(1, 10, (u, t) => [a + (b - a) * u, bed + t * h, z + roll(t), shade(t, Math.round(bed / h))])
  }
  // The north-west corner turns twice. The pylon stands over the
  // projection which interrupts the two horizontal runs at x 1490–1760.
  for (const [a, b, z] of [
    [edge, 6.66, 0.21],
    [6.66, 10.42, 0.48],
    [10.42, 12.95, 0.21],
  ]) {
    const w = b - a,
      x = a + w / 2
    s.block(x, -8, z - 5.1, w + 0.024, 7.65, 10.07, 0, 0.56)
    for (let i = 0; i < 11; i++) {
      const h = i < 4 ? lowerPitch : pitch
      const y = spring + (i - 4) * h
      course(a, b, z, y, h)
      if (a === 6.66)
        for (const side of [-1, 1])
          s.patch(
            1,
            10,
            (u, t) => [side > 0 ? b : a, y + t * h, z + roll(t) - u * 0.355, shade(t, i)],
            side < 0,
          )
    }
    s.block(x, -8, z - 0.06, w + 0.013, 1.641, 0.31, 0.021, 0.83)
    s.block(x, -6.51, z + 0.045, w, 0.119, 0.21, 0.013, 0.91)
    for (const [y, h, d, r] of [
      [crown, 0.24, 0.34, 0.02],
      [-0.411, 0.085, 0.49, 0.014],
      [-0.33, 0.063, 0.53, 0.01],
      [-0.27, 0.234, 0.65, 0.05],
      [-0.052, 0.141, 0.8, 0.026],
    ]) {
      s.block(x, y, z - 1.23, w, h, 2.46 + 2 * d, r)
    }
  }
  // A single course line runs across the river edge. Return beneath the
  // dark arch before the staggered edge of the bridge.
  s.block(-11.34, -8.37, 9.149, 48.94, 1.241, 0.49, 0.038, 0.78)
  for (let i = 0; i < 32; i++) {
    s.block(-35.2 + i * 1.537, -7.143, 9.116, 1.537, 0.166, 0.66, 0.021, 0.96)
  }
  // Inside the gate the apron is lit only through the iron leaves.
  for (const [x1, x2, run] of [
    [-1.61, 1.61, 9.15],
    [-35.8, 13.08, 0],
  ]) {
    s.patch(
      16,
      16,
      (u, t) => {
        const x = x1 + (x2 - x1) * t,
          z = run === 0 ? 9 * u : -9.15 * u
        const sky =
          z >= 0
            ? 0.48 + 0.52 * Math.min(1, z / 4)
            : Math.max(0.008, aperture(-z, 1.55 - x, 4.43) + aperture(-z, 1.55 + x, 4.43))
        return [x, -6.974, z, 0.75, sky]
      },
      run > 0,
    )
  }
  // Walkway through the west arch. Match the entrance exposure at
  // the threshold and retain the seam into the side passage.
  const inside = new Masonry()
  inside.patch(24, 6, (u, t) => [(t - 0.5) * 5.87, -6.974, -u * 14.47, 0.73, interior(u)], true)
  inside.finish(west, mat)
  flight(s)
  northUrn(s)
  s.finish(root, mat).name = 'Steps to the north quay'
}

// Rol 751 x1074–1168, y2835–2976. One lidded urn on the stair-end
// pier. The scroll and vase depths are estimated from a later oblique.
function northUrn(s: Masonry) {
  const x = -2.9,
    y = 1.698,
    z = 0.058
  s.block(x, y, z, 1.15, 0.123, 0.976, 0.023, 0.92)
  s.turned(x, y, z, [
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
    [0.505, 0.405],
    [0.525, 0.365, 0.71],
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
    s.patch(8, 22, (u, v) => {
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
}

// Rol 751 at x390–1080 y2950–3430 separates two rising runs, a
// short landing and a stone ball. Tread count and depth are inferred.
function flight(s: Masonry) {
  const top = -3.78,
    run = 5.36,
    landing = 1.58,
    middle = top - run,
    lower = middle - landing,
    foot = lower - run
  const rise = 3.49,
    slope = rise / run
  const line = (x: number) =>
    x > middle ? (x - top) * slope : x > lower ? -rise : -rise + (x - lower) * slope
  // Horizontal rustication dies into the sloping outer string. Continue
  // the wall behind the nosings so the recesses do not expose the stairs.
  const edge = (y: number) => (y >= -rise ? top + y / slope : lower + (y + rise) / slope)
  for (let i = 0; i < 11; i++) {
    const y = spring + (i < 4 ? lowerPitch : pitch) * (i - 4)
    const h = i < 4 ? lowerPitch : pitch
    const a = edge(y + 0.17)
    s.patch(1, 12, (u, t) => [a + (top - a) * u, y + t * h, 0.1536 + 0.64 * roll(t), shade(t, i - 4)])
  }
  const first = edge(-6.366 + 0.17)
  s.patch(2, 1, (u, t) => {
    const x = u === 0 ? foot : u === 0.5 ? first : top
    return [x, t === 0 ? -7.45 : Math.min(-6.366, line(x)), 0.225, 0.79]
  })
  s.patch(1, 1, (u, t) => [first + u * (top - first), -6.366, 0.225 - 0.105 * t, 0.69])
  function stone(a: number, b: number, y: number, h: number, w: number, bevelSize: number, tone = 1) {
    const g = bevelSize ? bevel(b - a, h, w, bevelSize) : new T.BoxGeometry(b - a, h, w)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (a + b) / 2
      p.setXYZ(i, x, p.getY(i) + line(x) + y + h / 2, p.getZ(i) + 0.065)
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
    const treads = level ? 1 : 20
    const pitch = (b - a) / treads
    for (let j = 0; j < treads; j++) {
      const x = a + j * pitch,
        y = line(x + pitch)
      s.block(x + pitch / 2, -7.21, -2.138, pitch, 7.145 + y, 3.976, 0, 0.81)
      s.block(x + pitch / 2 - 0.015, y - 0.068, -2.145, pitch + 0.03, 0.068, 4.03, 0.009, 0.95)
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
    const start = a + 0.86,
      end = b - 0.83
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
        return [x + dx, line(x + dx) + 0.759 + h, 0.065 - r * Math.sin(2 * pi * u), c]
      })
    }
  }
  const post = foot - 0.742
  for (const [y, h, w, shade] of [
    [-7.12, 0.98, 1.55, 0.87],
    [-6.17, 0.19, 1.68, 0.77],
    [-6, 0.48, 1.47, 0.91],
    [-5.54, 0.11, 1.49, 0.65],
    [-5.45, 0.224, 1.66, 0.99],
    [-5.24, 0.19, 1.17, 0.82],
  ])
    s.block(post, y, 0.065, w, h, w, 0.033, shade)
  s.turned(post, -5.06, 0.065, [
    [0, 0.49, 0.84],
    [0.08, 0.494],
    [0.14, 0.319],
    [0.214, 0.28],
    [0.28, 0.29, 0.78],
  ])
  const sphere = new T.SphereGeometry(0.545, 20, 14)
  s.add(sphere.translate(post, -4.315, 0.065), 0.98)
}
// In 751 the gate fills roughly four fifths of the outer opening.
// Carve a splayed return inside the shared shell. Each course turns
// into the recess and ends on the narrower elliptical frame.
function gateReveal(s: Masonry, root: T.Group) {
  const foot = -6.974
  const gate = new T.Group()
  gate.position.set(0.206, foot, 0)
  root.add(gate)
  const r = 1.27,
    h = 2.17,
    v = 1.77
  northGate(gate, r, h, v)
  for (let i = -4; i < 23; i++) {
    const slope = i < 0 ? -1 : i >= 19 ? 1 : 0
    s.patch(6, 8, (u, t) => {
      const a = ((i + t) * pi) / 19
      const reach = Math.min(1, 1.3 * u)
      const f = reach * reach * (3 - 2 * reach)
      const z = -0.092 - 1.428 * u
      const cut = (roll(t) + 0.042) * 0.53 * (1 - f)
      const radius = T.MathUtils.lerp(1.692, r - 0.009, f) - cut
      const x = 0.206 * f + radius * (slope || -Math.cos(a))
      const springY = T.MathUtils.lerp(2.644, h, f)
      const head = T.MathUtils.lerp(2.39, v - 0.009, f) - cut
      const y = slope
        ? springY * (slope < 0 ? (4 + i + t) / 4 : (23 - i - t) / 4)
        : springY + head * Math.sin(a)
      return [x, foot + y, z, 0.76 * shade(t, i), 0.67 - 0.49 * u]
    })
  }
}

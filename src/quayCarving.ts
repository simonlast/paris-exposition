import * as T from 'three'
import { Masonry, pi } from './quayStone.ts'

// Western sculpture on the south bank. Section ordinates are in scene metres.
// The lateral coordinate is relative to the landing drum. The back enters the
// rustication. Use a side profile and IGN returns for depth, the two views
// from the north for the changing width and split forehead.
export function southwestCarving(stone: Masonry) {
  fish(stone, false)
}

// Northwest return, Rol 751 x1820–1960 y3040–3420, the 2014 Jarvis
// photograph and IGN strips 40–41. The ledge is close to the adjoining
// apron. The body and the narrower shoulder rise against the rolled face.
export function northwestCarving(stone: Masonry) {
  const x = -22.56,
    z = -52.9
  const drum = stone.patch(20, 8, (u, v) => {
    const [y, r, shade] = [
      [-8.88, 0.718, 0.54],
      [-6.31, 0.742, 0.67],
      [-6.27, 0.785, 0.7],
      [-6.22, 0.793, 0.73],
      [-6.175, 0.933, 0.8],
      [-6.056, 0.933, 0.84],
      [-5.996, 0.904, 0.84],
      [-5.996, 0.606, 0.84],
      [-5.725, 0.592, 0.83],
    ][Math.round(v * 8)]
    return [x + r * Math.sin(2 * pi * u), y, z + r * Math.cos(2 * pi * u), shade]
  })
  const { uv, position } = drum.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, ((i % 21) / 20) * 4, position.getY(i) - position.getZ(21 * Math.floor(i / 21)))
  stone.add(new T.CircleGeometry(0.592, 20).rotateX(-pi / 2).translate(x, -5.725, z), 0.83)
  stone.add(new T.CircleGeometry(0.718, 20).rotateX(pi / 2).translate(x, -8.88, z), 0.54)
  const first = stone.parts.length
  fish(stone, true)
  // Both carvings bend to the east above the forehead. Keep that handedness
  // when reversing the depth axis, including the winding of the triangles.
  const reversal = new T.Matrix4().makeScale(1, 1, -1).setPosition(x + 23.04, 0.1, z + 57.74)
  for (const g of stone.parts.slice(first)) {
    g.applyMatrix4(reversal)
    const indices = g.index!.array
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]
      indices[i] = indices[i + 1]
      indices[i + 1] = a
    }
  }
}

function fish(stone: Masonry, north: boolean) {
  const axis = -23.04
  type Row = [y: number, half: number, front: number, back: number, dx?: number, shade?: number]
  // Form the hooked profile as one surface, including the undercut mouth.
  // Start the UV seam at the back, then join the shading normals there.
  function shell(n: number, rows: Row[], shape?: (p: T.Vector3, a: number, k: number) => void) {
    const p = new T.Vector3()
    const g = stone.patch(n, rows.length - 1, (u, v) => {
      const k = Math.round(v * (rows.length - 1))
      const [y, r, f, b, dx = 0, t = 0.84] = rows[k]
      const angle = 2 * pi * (u - 0.5)
      // Reserve samples for the pendant ends. The back enters masonry.
      const a = north && n === 40 ? angle - 0.39 * Math.sin(angle) : angle
      p.set(dx - r * Math.sin(a), y, f + (b - f) * (0.5 - 0.5 * Math.cos(a)))
      shape?.(p, a, k)
      if (north) {
        // The shaft turns just below the projecting rolls. The flukes
        // spread out under the overhang, with no intermediate bare course.
        p.y += 0.174 * T.MathUtils.smoothstep(p.y, -2.03, -0.78)
      }
      return [axis + p.x, p.y, p.z, t]
    })
    const { normal, uv, position } = g.attributes
    // Arc length along each meridian preserves the stone grain around lips.
    const s = new T.Vector3(),
      t = new T.Vector3()
    for (let j = 0; j < rows.length; j++) {
      const i = j * (n + 1)
      s.fromBufferAttribute(normal, i)
        .add(t.fromBufferAttribute(normal, i + n))
        .normalize()
      for (const ix of [i, i + n]) normal.setXYZ(ix, s.x, s.y, s.z)
      for (let ix = i; ix <= i + n; ix++) {
        const arc = j
          ? s.fromBufferAttribute(position, ix).distanceTo(t.fromBufferAttribute(position, ix - n - 1)) +
            uv.getY(ix - n - 1)
          : 0
        uv.setXY(ix, ((ix - i) / n) * 3.4, arc)
      }
    }
  }
  // The pendent tongues above the plain band are legible on h18
  // at a related corner. Their exact number here is uncertain.
  shell(
    north ? 40 : 80,
    [
      [-5.84, 0.587, 57.145, 58.33],
      [-5.804, 0.603, 57.137, 58.34],
      [-5.69, 0.603, 57.137, 58.34],
      [-5.67, 0.562, 57.178, 58.31],
      [-5.626, 0.54, 57.2, 58.31],
      [-5.41, 0.535, 57.205, 58.3],
      [-5.384, 0.577, 57.163, 58.318],
      [-5.33, 0.604, 57.136, 58.344],
      [-4.886, 0.604, 57.136, 58.344],
      [-4.811, 0.599, 57.141, 58.339],
      [-4.794, 0.57, 57.17, 58.31],
      [-4.791, 0.486, 57.254, 58.224],
      [-4.786, 0.369, 57.371, 58.109],
    ],
    (p, a, k) => {
      if (k < 5 || k > 9) return
      const lobe = Math.cos(10 * a)
      // Secondary split near the tips. Blunt ends return into the neck.
      const split = Math.pow(0.5 + 0.5 * lobe, 7)
      const breadth = Math.pow(0.5 - 0.5 * lobe, 4)
      const drop =
        0.124 +
        0.07 * Math.cos(4 * a) +
        0.032 * Math.cos(3 * a) -
        (north ? 0.145 : 0.1) * breadth -
        0.042 * split
      p.y -= drop * [0.997, 1, 0.96, 0.18, 0][k - 5]
      const bulge =
        (0.015 + 0.032 * lobe - 0.028 * split - 0.014 * breadth) * [0, 0.4, 1, 0.89, 0.16][k - 5]
      if (north) {
        const groove = 0.041 * Math.pow(0.5 - 0.5 * lobe, 2) * [0, 0.6, 1, 1, 0.5][k - 5]
        p.x += groove * Math.sin(a)
        p.z += groove * Math.cos(a)
      }
      p.x -= bulge * Math.sin(a)
      p.z -= bulge * Math.cos(a)
    },
  )
  // h38, west side. Shoulder and raised central forehead split visible
  // in the winter view from midstream. Narrowest return at the open jaw.
  const drops = [
    0, 0.005, 0.009, 0.025, 0.042, 0.061, 0.072, 0.083, 0.113, 0.138, 0.147, 0.152, 0.16, 0.153, 0.153,
    0.15, 0.148, 0.078,
  ]
  const pinches = [
    0, 0, 0.072, 0.17, 0.269, 0.386, 0.603, 0.722, 0.7, 0.53, 0.295, 0.11, 0.08, 0.18, 0.2, 0.18, 0.12,
    0,
  ]
  shell(
    north ? 24 : 40,
    [
      [-4.873, 0.412, 57.312, 58.176, 0, 0.65],
      [-4.808, 0.425, 57.179, 58.199, 0, 0.75],
      [-4.8, 0.428, 57.028, 58.207],
      [-4.765, 0.442, 56.938, 58.212],
      [-4.703, 0.452, 56.916, 58.208],
      [-4.658, 0.457, 56.973, 58.206],
      [-4.644, 0.449, 57.105, 58.206, 0, 0.49],
      [-4.632, 0.44, 57.219, 58.215, 0, 0.3],
      [-4.566, 0.45, 57.211, 58.215, 0, 0.45],
      [-4.526, 0.44, 56.962, 58.215, 0, 0.62],
      [-4.501, 0.445, 56.876, 58.215],
      [-4.462, 0.45, 56.823, 58.221],
      [-4.413, 0.45, 56.855, 58.226],
      [-4.391, 0.45, 56.91, 58.237],
      [-4.38, 0.456, 56.974, 58.251],
      [-4.351, 0.469, 56.947, 58.265],
      [-4.312, 0.486, 56.99, 58.271],
      [-4.276, 0.503, 57.177, 58.281],
      [-4.207, 0.514, 57.234, 58.287],
      [-4.154, 0.52, 57.124, 58.294],
      [-4.07, 0.531, 57.093, 58.291],
      [-3.945, 0.528, 57.121, 58.273],
      [-3.851, 0.509, 57.176, 58.264, 0.023],
      [-3.749, 0.449, 57.374, 58.263, 0.046],
      [-3.592, 0.293, 57.754, 58.28, 0.047],
      [-3.445, 0.233, 57.799, 58.272, 0.11],
      [-3.23, 0.246, 57.815, 58.28, 0.12],
      [-2.91, 0.298, 57.732, 58.278, 0.144],
      [-2.62, 0.313, 57.671, 58.274, 0.119],
      [-2.402, 0.281, 57.703, 58.26, 0.068],
      [-2.19, 0.205, 57.782, 58.272, 0.026],
      [-1.9, 0.17, 57.889, 58.278, -0.038],
      [-1.57, 0.149, 57.923, 58.285, -0.058],
      [-1.22, 0.13, 57.901, 58.271, -0.015],
      [-1.023, 0.152, 57.85, 58.273, 0.038],
      [-0.877, 0.16, 57.81, 58.29, 0.06],
      [-0.8, 0.118, 57.939, 58.295, 0.072],
      [-0.744, 0.095, 58.212, 58.31, 0.071],
    ],
    (p, a, k) => {
      // Pinch the mouth in plan, leaving a continuous hinge behind the flared rim.
      const c = Math.max(0, Math.cos(a)),
        w = Math.sin(a)
      if (k <= 17) {
        p.x *= 1 - 0.21 * c
        p.z += 0.022 * c - pinches[k] * w * w * 0.429 * (1 - 0.65 * c * c)
        p.y -= drops[k] * w * w * (0.36 + 1.17 * c)
      }
      if (k >= 2 && k <= 16) {
        const lift = [
          0, 0, -0.007, -0.012, -0.016, -0.018, -0.014, 0.012, 0.031, 0.023, 0.024, 0.031, 0.026, 0.022,
          0.021, 0.019, 0,
        ]
        const cut = [
          0, 0, 0, -0.008, -0.011, -0.01, 0.025, 0.12, 0.101, -0.043, -0.033, -0.026, 0, 0, 0, 0, 0,
        ]
        p.y += lift[k] * Math.pow(c, 5)
        p.z += cut[k] * Math.pow(c, 6)
      }
      if (k >= 18 && k <= 24) {
        const split = 0.219 * Math.pow(c, 86) - 0.091 * Math.cos(7 * a)
        p.z += split * c * [0.24, 0.68, 1, 0.95, 0.83, 0.48, 0.11][k - 18]
        p.y += 0.069 * (1 - 2 * Math.cos(a * 6)) * c * [0, 0.1, 0.25, 0.37, 0.4, 0.17, 0.01][k - 18]
      }
      if (k >= 25 && k < 36)
        p.z += (0.031 * Math.cos(8 * a) + (north ? 0 : 0.012 * Math.cos(15 * a))) * c
      if (north && k >= 25 && k <= 32) {
        p.x -= 0.042 * Math.sin(a)
        p.z += 0.042 * c
      }
    },
  )
  const fan = [
    [57.391, 0.314, 0.041, -4.562],
    [57.447, 0.395, 0.054, -4.551],
    [57.522, 0.459, 0.09, -4.508],
    [57.623, 0.565, 0.155, -4.426],
    [57.701, 0.609, 0.232, -4.363],
    [57.826, 0.63, 0.297, -4.301],
    [57.944, 0.658, 0.385, -4.269],
    [58.004, 0.591, 0.415, -4.252],
    [58.081, 0.526, 0.331, -4.237],
    [58.244, 0.43, 0.183, -4.15],
  ]
  for (const side of [-1, 1]) {
    // Three narrow flutes follow the swept rim to the corners of the jaw.
    // In h18 the lowest ridge ends above the tongue at the cheek.
    stone.patch(
      north ? 8 : 18,
      11,
      (u, v) => {
        const k = Math.round(v * 11)
        const [z, w, y, depth] = [
          [56.908, 0.056, -4.411, 0.012],
          [56.923, 0.124, -4.423, 0.048],
          [56.969, 0.175, -4.436, 0.076],
          [57.009, 0.216, -4.459, 0.101],
          [57.069, 0.263, -4.485, 0.121],
          [57.136, 0.313, -4.529, 0.145],
          [57.206, 0.35, -4.572, 0.144],
          [57.273, 0.389, -4.604, 0.127],
          [57.348, 0.429, -4.638, 0.119],
          [57.404, 0.447, -4.65, 0.107],
          [57.468, 0.432, -4.65, 0.096],
          [57.496, 0.368, -4.636, 0.043],
        ][k]
        const a = 2 * pi * (u - 0.5),
          t = Math.sin(a)
        const c = Math.cos(a),
          f = Math.min(1, depth / 0.09)
        const ridge =
          (0.032 + 0.011 * Math.cos(3 * pi * t)) * c * f - 0.022 * Math.pow(Math.min(0, c), 2) * f
        return [axis + side * (w + ridge - 0.016 * t), y + (t * depth) / 2, z, 0.84]
      },
      side < 0,
    )
    // Four approximate flutes spread back from the cheek.
    stone.patch(
      north ? 12 : 24,
      9,
      (u, v) => {
        const i = Math.round(v * 9),
          a = u * 2 * pi
        const [z, w, h, r] = fan[i]
        const t = Math.sin(a),
          c = Math.cos(a)
        const rib = Math.cos((north ? 3 : 4) * pi * t) * (1 - t * t) * h * (north ? 0.22 : 0.145)
        const bulge = (0.14 + rib) * c * Math.min(1, h / 0.2) - 0.025 * t
        return [axis + side * (w + bulge), r + h * t, z - 0.036 * t, 0.84]
      },
      side < 0,
    )
    // Recess the socket under the brow. Cap the centre with a shallow disk.
    const sides = north ? 10 : 20
    const eye = stone.patch(
      sides,
      8,
      (u, v) => {
        const i = Math.round(v * 8),
          a = u * 2 * pi
        const r = [0.214, 0.17, 0.131, 0.098, 0.083, 0.075, 0.061, 0.042, 0.018][i]
        const lift = [-0.116, -0.012, 0.019, 0.016, -0.008, -0.001, 0.016, 0.028, 0.033][i]
        const h = r * Math.sin(a)
        const w = 0.96 * r * Math.cos(a)
        const d = lift + Math.max(0, h) * 0.41
        return [
          axis + side * (0.407 + 0.745 * d + 0.667 * w),
          -4.207 + h * 0.774,
          57.419 - 0.667 * d + 0.745 * w,
          i === 4 ? 0.46 : 0.841,
        ]
      },
      side === 1,
    )
    const idx = Array.from(eye.index!.array)
    const ix = 8 * (sides + 1)
    for (let j = 1; j < sides - 1; j++) {
      if (side > 0) idx.push(ix, ix + j + 1, ix + j)
      else idx.push(ix, ix + j, ix + j + 1)
    }
    eye.setIndex(idx)
    // Raised branches flanking the turn in the body. The angled returns
    // lean out from the rolls. Only their outline resolves in the winter view.
    for (const j of [0, 1, 2]) {
      const root = -3.935 + j * 0.406
      if (north) {
        // Jarvis 2014, x1120–1280 y2840–2990. Narrow curled returns
        // sweep up beside the neck. Their internal cuts are indistinct.
        const w = 0.582 - j * 0.067
        const y = root - j * 0.118
        shell(
          8,
          [
            [y, 0.078, 57.98, 58.198, side * 0.16],
            [y + 0.256, 0.131, 57.797, 58.23, side * w * 0.57],
            [y + 0.493, 0.107, 57.721, 58.242, side * w * 0.83],
            [y + 0.643, 0.111, 57.666, 58.23, side * w],
            [y + 0.79, 0.114, 57.674, 58.251, side * (w + 0.042)],
            [y + 0.89, 0.105, 57.799, 58.26, side * w],
            [y + 0.936, 0.086, 57.904, 58.27, side * (w - 0.055)],
            [y + 1.03, 0.046, 58.193, 58.266, side * (w - 0.08)],
          ],
          (p, a, k) => {
            const f = Math.sin((pi * k) / 7)
            const c = Math.max(0, Math.cos(a))
            p.z += c * f * (0.056 * Math.cos(3 * a) + 0.038 * j)
            p.y += (side * 0.063 - 0.081 * c) * f
          },
        )
        continue
      }
      shell(
        16,
        [
          [root, 0.06, 57.942, 58.189, side * 0.072],
          [root + 0.147, 0.102, 57.835, 58.217, side * 0.133],
          [root + 0.295, 0.128, 57.776, 58.225, side * 0.209],
          [root + 0.414, 0.119, 57.747, 58.243, side * 0.292],
          [root + 0.564, 0.143, 57.674, 58.248, side * 0.421],
          [root + 0.676, 0.145, 57.604, 58.251, side * 0.495],
          [root + 0.762, 0.121, 57.663, 58.261, side * 0.477],
          [root + 0.83, 0.083, 57.822, 58.273, side * 0.426],
          [root + 0.879, 0.062, 57.968, 58.28, side * 0.391],
          [root + 0.944, 0.035, 58.212, 58.287, side * 0.383],
        ],
        (p, a, k) => {
          p.x += 0.052 - 0.029 * j * side
          const curl = Math.sin((pi * k) / 9)
          const c = Math.max(0, Math.cos(a))
          p.z += (0.067 * Math.cos(4 * a) + 0.012 * Math.cos(8 * a)) * c * curl
          p.y += ((-0.05 * j + 0.04 * side) * k) / 9 + 0.031 * Math.cos(4 * a) * curl * c
          p.z += 0.038 * j * curl
        },
      )
    }
    // The flukes turn down from the narrow neck at the soffit.
    shell(
      north ? 10 : 14,
      [
        [-1.36, 0.048, 58.19, 58.245, side * 0.431],
        [-1.283, 0.129, 58.052, 58.236, side * 0.418],
        [-1.19, 0.209, 57.965, 58.269, side * 0.353],
        [-1.054, 0.299, 57.914, 58.277, side * 0.294],
        [-0.946, 0.336, 57.884, 58.281, side * 0.288],
        [-0.865, 0.307, 57.972, 58.29, side * 0.296],
        [-0.782, 0.212, 58.221, 58.312, side * 0.308],
      ],
      (p, a, k) => {
        if (north) {
          p.x += 0.07 * side * Math.sin((k * pi) / 6)
          p.z -= 0.06 * Math.max(0, Math.cos(a)) * Math.sin((k * pi) / 6)
        }
        if (k > 0 && k < 6) p.z += (north ? 0.012 : 0.027) * Math.cos(a * 6) * Math.max(0, Math.cos(a))
        p.y += (north ? 0.007 : 0.011) * Math.cos(a * 3)
      },
    )
  }
}

import * as T from 'three'
import { Masonry, pi, type Profile } from '../quays/quayStone.ts'

// Fabricate one post in local metres. Both landings share this shape.
export function landingPost() {
  const s = new Masonry()
  // Rol 751, x5110–5510 y4360–5170. Angular steps, the flared stem,
  // two neck grooves and a small bud. Only the near relief is legible.
  // Continue the paired curls on the opposite side, without the diagonal lines
  // which cross the silhouette and continue over the water.
  const point = (a: number, y: number, r: number, t = 1): [number, number, number, number] => [
    r * Math.sin(a),
    y,
    r * Math.cos(a),
    t,
  ]
  function rings(n: number, rows: Profile) {
    const turned = s.patch(n, rows.length - 1, (u, v) => {
      const i = Math.round(v * (rows.length - 1))
      const [y, r, t] = rows[i]
      const a = u * 2 * pi + (7 * pi) / 8
      const lobe = Math.cos((a + pi / 8) * 8)
      const bud = Math.cos((a + pi / 8) * 4)
      if (y > 1.41 && y < 1.57) {
        const fold = Math.sin(((y - 1.41) * pi) / 0.16)
        return point(a, y - 0.012 * bud * fold, r + 0.016 * fold * (lobe - bud * 0.45), t)
      }
      // Rol 751 x5215–5415, y4525–4575. The raised lip below
      // the bulb is interrupted by deep flutes. Continue the shoulder's
      // rhythm behind the wire and around the hidden back by symmetry.
      if (y > 1.604 && y < 1.733) {
        const roll = Math.sin((pi * (y - 1.604)) / 0.129)
        const cut = ((1 - lobe) * 0.5) ** 3
        return point(
          a,
          y - 0.006 * cut * roll,
          r - 0.026 * cut * roll,
          (t ?? 1) * (1 - 0.25 * cut * roll),
        )
      }
      if (y > 1.756 && y < 1.93) {
        const flute = (1 - lobe) * 0.5 * Math.sin((pi * (y - 1.756)) / 0.174)
        return point(a, y, r + 0.005 - 0.011 * flute, (t ?? 1) * (1 - 0.1 * flute))
      }
      if (y > 2.04 && y < 2.16) return point(a, y, r + 0.007 * bud, t)
      return point(a, y, r, t)
    })
    // Unroll by the length of the turned section. Mapping onto a fixed
    // plane stretches the mineral grain at each tangency and undercut.
    const { uv, normal } = turned.attributes
    const edge = new T.Vector3(),
      end = new T.Vector3()
    let run = 0
    const wraps = rows === stem ? 2 : 1
    for (let j = 0; j < rows.length; j++) {
      if (j) run += Math.hypot(rows[j][0] - rows[j - 1][0], rows[j][1] - rows[j - 1][1])
      const start = j * (n + 1)
      edge
        .fromBufferAttribute(normal, start)
        .add(end.fromBufferAttribute(normal, start + n))
        .normalize()
      for (const k of [start, start + n]) normal.setXYZ(k, edge.x, edge.y, edge.z)
      for (let i = 0; i <= n; i++) uv.setXY(start + i, (wraps * i) / n, run)
    }
  }
  // In the two exposed tiers each octagonal facet has its own plane.
  // The narrow arris on the lower course follows the upper course round it.
  const plinth: Profile = [
    [-0.055, 0.687, 0.76],
    [0.055, 0.687, 0.85],
    [0.069, 0.674],
    [0.076, 0.663, 0.58],
    [0.084, 0.688, 0.9],
    [0.12, 0.688],
    [0.132, 0.606, 0.72],
    [0.143, 0.606, 0.7],
    [0.238, 0.606],
    [0.25, 0.587],
    [0.268, 0.324],
  ]
  for (let k = 0; k < 8; k++) {
    s.patch(1, plinth.length - 1, (u, v) => {
      const [y, r, t] = plinth[Math.round(v * (plinth.length - 1))]
      return point(((k + u + 0.5) * pi) / 4, y, r, t)
    })
  }
  s.add(
    new T.CircleGeometry(0.687, 8)
      .rotateX(pi / 2)
      .rotateY(pi / 8)
      .translate(0, -0.055, 0),
    0.63,
  )
  const stem: Profile = [
    [0.252, 0.334, 0.71],
    [0.268, 0.365, 0.85],
    [0.318, 0.396],
    [0.406, 0.409],
    [0.5, 0.412],
    [0.6, 0.37],
    [0.716, 0.319],
    [0.844, 0.288],
    [0.989, 0.245],
    [1.14, 0.228],
    [1.255, 0.226],
    [1.325, 0.237],
    [1.37, 0.254],
  ]
  rings(24, stem)
  rings(48, [
    [1.358, 0.243, 0.69],
    [1.397, 0.289, 0.83],
    [1.426, 0.313],
    [1.457, 0.346],
    [1.489, 0.363],
    [1.519, 0.362],
    [1.548, 0.344],
    [1.571, 0.311],
    [1.583, 0.272],
    [1.593, 0.209, 0.57],
    [1.603, 0.206, 0.58],
    [1.622, 0.265],
    [1.64, 0.286],
    [1.663, 0.297],
    [1.683, 0.285],
    [1.7, 0.245],
    [1.718, 0.161, 0.62],
    [1.73, 0.128, 0.57],
    [1.781, 0.169],
    [1.811, 0.182],
    [1.852, 0.17],
    [1.879, 0.155],
    [1.908, 0.12],
    [1.933, 0.093, 0.6],
    [1.944, 0.132],
    [1.965, 0.153],
    [1.991, 0.151],
    [2.003, 0.123],
    [2.014, 0.085, 0.56],
    [2.038, 0.09, 0.62],
    [2.069, 0.121],
    [2.107, 0.113],
    [2.149, 0.093],
    [2.19, 0.078],
    [2.209, 0.072],
    [2.229, 0.067],
    [2.24, 0.058],
    [2.249, 0.045],
    [2.254, 0.025],
  ])
  s.add(
    new T.CircleGeometry(0.025, 48)
      .rotateX(-pi / 2)
      .rotateY(pi / 8)
      .translate(0, 2.254, 0),
  )
  function skin(y: number) {
    const i = Math.max(
      1,
      stem.findIndex((p) => p[0] >= y),
    )
    const [low, r0] = stem[i - 1],
      [high, r1] = stem[i]
    return T.MathUtils.lerp(r0, r1, (y - low) / (high - low))
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * pi) / 2 - 0.3
    if (k % 2 === 0) {
      // Folded central shoot. The edges enter the flared stem.
      s.patch(24, 10, (u, v) => {
        const f = 2 * u - 1
        // The side blades turn out from the tall centre about halfway up.
        const lobe = Math.cos(3 * pi * f)
        const y = 0.281 + v * (0.401 - 0.045 * f * f + 0.025 * lobe)
        const w = 0.091 + 0.347 * (1 - Math.cos((v * pi) / 2))
        const crest = Math.sin(pi * v)
        const r = skin(y) - 0.015 + (0.059 + 0.027 * lobe) * crest
        return point(a - 0.071 + f * w + 0.014 * crest, y, r - 0.036 * f * f)
      })
      for (const side of [-1, 1]) {
        // From either side of the tall shoot a raised blade opens outward,
        // curling back on itself above the lower rim.
        s.patch(36, 6, (u, v) => {
          const f = side * (2 * v - 1)
          const q = 9.73 * u
          const t = 1 - u
          const h = 0.177 * t + 0.023
          const w = 0.049 * t + 0.014
          const angle =
            a - 0.038 + side * (0.708 - (h + f * w) * 2.33 * Math.cos(q) - 0.236 * t * t * t * t)
          const y =
            0.45 -
            0.157 * t * t * t * t +
            (h + f * w) * Math.sin(q) +
            0.087 * Math.sin(pi * Math.min(1, u * 2.26)) ** 2
          const r =
            skin(y) -
            0.012 +
            (0.046 + 0.027 * t) * Math.cos((f * pi) / 2) ** 1.25 * Math.sin(pi * Math.pow(u, 0.59))
          return point(angle, y, r)
        })
      }
    }
    // The tips flank the rounded central bud in the silhouette.
    // Each small lobe returns into the bud at either end.
    s.patch(10, 10, (u, v) => {
      const f = 2 * u - 1
      const [y, r] = [
        [2.043, 0.066],
        [2.065, 0.12],
        [2.091, 0.134],
        [2.118, 0.136],
        [2.159, 0.124],
        [2.187, 0.12],
        [2.2, 0.115],
        [2.204, 0.108],
        [2.198, 0.098],
        [2.158, 0.083],
        [2.094, 0.073],
      ][Math.round(v * 10)]
      return point(a + f * (0.48 - 0.32 * v), y - 0.052 * f * f, r - 0.056 * f * f)
    })
  }
  return s.parts
}

import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Only the shared silhouette of the seated, draped subjects is attempted.
// The raised bundle and the crossing fold over the lap are clearest in
// plate 193. Do not assign a named allegory to a given corner.
type Ring = [number, number, number, number, number?]
export function seated() {
  const p: number[] = [],
    ix: number[] = []
  // Cloth cut in flat planes: `pleats` sharp ridges, `cut` deep, that turn by
  // `twist` along the form.
  let pleats = 0,
    cut = 0,
    twist = 0
  function sweep(...coarse: Ring[]) {
    const n = pleats ? 56 : 18,
      steps = pleats ? 5 : 3
    const curve = new CatmullRomCurve3(
      coarse.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'centripetal',
    )
    const rings: Ring[] = []
    for (let i = 0; i <= (coarse.length - 1) * steps; i++) {
      const at = i / steps,
        k = Math.min(Math.floor(at), coarse.length - 2),
        f = at - k
      const c = curve.getPoint(at / (coarse.length - 1))
      const [r0, s0] = [coarse[k][3], coarse[k][4] ?? coarse[k][3]],
        [r1, s1] = [coarse[k + 1][3], coarse[k + 1][4] ?? coarse[k + 1][3]]
      rings.push([c.x, c.y, c.z, r0 + (r1 - r0) * f, s0 + (s1 - s0) * f])
    }
    const centres = rings.map(([x, y, z]) => new Vector3(x, y, z))
    const tangents = centres.map((_, i) =>
      centres[Math.min(i + 1, centres.length - 1)]
        .clone()
        .sub(centres[Math.max(i - 1, 0)])
        .normalize(),
    )
    let axis = new Vector3(1, 0, 0)
    if (Math.abs(axis.dot(tangents[0])) > 0.748) axis.set(0, 1, 0)
    for (const [i, [, , , r, s = r]] of rings.entries()) {
      const t = tangents[i],
        second = new Vector3().crossVectors(t, axis).normalize()
      axis.crossVectors(second, t).normalize()
      const k = p.length / 3
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n
        // A slow lean and a sharp drop, so each fold has a lit and a dark side.
        const w = pleats
          ? ((((a * pleats) / (2 * Math.PI) +
              (twist * i) / rings.length +
              0.12 * Math.sin(3 * a + i * 0.4)) %
              1) +
              1) %
            1
          : 0
        const e = pleats ? 1 + cut * (w < 0.7 ? w / 0.7 : (1 - w) / 0.3) - 0.5 * cut : 1
        const v = centres[i]
          .clone()
          .addScaledVector(axis, Math.cos(a) * r * e)
          .addScaledVector(second, Math.sin(a) * s * e)
        p.push(v.x, v.y, v.z)
        const u = k + j,
          b = k + ((j + 1) % n)
        if (i) ix.push(u - n, b - n, u, b - n, b, u)
        if (j && j < n - 1) {
          if (!i) ix.push(k, b, u)
          if (i === rings.length - 1) ix.push(k, u, b)
        }
      }
    }
  }
  // Draped seat, leaning torso in a cut tunic, turned head.
  ;[pleats, cut, twist] = [17, 0.2, 1.6]
  sweep(
    [0, -0.012, 0, 0.46, 0.432],
    [0, 0.089, 0, 0.524, 0.495],
    [-0.034, 0.174, -0.012, 0.466, 0.452],
    [-0.105, 0.287, -0.06, 0.334, 0.31],
  )
  ;[pleats, cut, twist] = [11, 0.17, 1.1]
  sweep(
    [-0.134, 0.147, -0.12, 0.217, 0.17],
    [-0.129, 0.317, -0.109, 0.227, 0.173],
    [-0.152, 0.491, -0.073, 0.172, 0.145],
    [-0.155, 0.657, -0.041, 0.202, 0.155],
    [-0.151, 0.773, -0.036, 0.244, 0.137],
    [-0.153, 0.836, -0.046, 0.178, 0.117],
    [-0.154, 0.882, -0.041, 0.073],
  )
  pleats = 0
  sweep(
    [-0.141, 0.791, -0.045, 0.09],
    [-0.139, 0.886, -0.007, 0.07],
    [-0.127, 0.943, 0.032, 0.105, 0.118],
    [-0.148, 1.017, 0.025, 0.127, 0.147],
    [-0.166, 1.117, -0.008, 0.121, 0.13],
    [-0.168, 1.166, -0.02, 0.067, 0.09],
  )
  sweep(
    [-0.201, 1.018, -0.112, 0.096],
    [-0.168, 1.08, -0.065, 0.141, 0.112],
    [-0.16, 1.165, -0.034, 0.111, 0.085],
    [-0.15, 1.202, -0.026, 0.038],
  )
  // The thigh under its cloth.
  ;[pleats, cut, twist] = [7, 0.24, 0.8]
  sweep(
    [-0.203, 0.385, -0.013, 0.126],
    [-0.137, 0.422, 0.201, 0.122],
    [0.126, 0.363, 0.338, 0.108],
    [0.339, 0.297, 0.375, 0.068],
    [0.501, 0.286, 0.307, 0.039],
  )
  pleats = 0
  sweep(
    [-0.349, 0.765, -0.026, 0.088],
    [-0.38, 0.636, 0.11, 0.079],
    [-0.39, 0.53, 0.199, 0.066],
    [-0.27, 0.467, 0.243, 0.066],
    [0.024, 0.504, 0.353, 0.064],
    [0.153, 0.518, 0.342, 0.043],
  )
  sweep(
    [0.005, 0.791, -0.052, 0.097],
    [0.121, 0.637, 0.004, 0.078],
    [0.18, 0.599, 0.059, 0.063],
    [0.237, 0.735, 0.147, 0.058],
    [0.217, 0.861, 0.158, 0.044],
  )
  // The raised bundle: broad folds that fan out and fall outward at the top,
  // as on the inner left column in A47095.
  ;[pleats, cut, twist] = [9, 0.42, 0.7]
  sweep(
    [0.24, 0.12, 0.02, 0.24, 0.3],
    [0.3, 0.36, 0.01, 0.17, 0.24],
    [0.31, 0.6, 0.0, 0.15, 0.22],
    [0.3, 0.84, 0.02, 0.19, 0.25],
    [0.36, 1.03, 0.04, 0.23, 0.27],
    [0.44, 1.13, 0.05, 0.12, 0.17],
  )
  sweep(
    [0.02, 0.3, -0.24, 0.19, 0.15],
    [0.08, 0.62, -0.23, 0.17, 0.12],
    [0.2, 0.93, -0.16, 0.18, 0.1],
    [0.34, 1.1, -0.1, 0.1, 0.07],
  )
  // Folds running off the lap over the front of the seat.
  ;[pleats, cut, twist] = [6, 0.4, 0.5]
  for (let k = -2; k <= 2; k++)
    sweep(
      [k * 0.15 - 0.03, -0.02, 0.44 - 0.03 * k * k, 0.075, 0.06],
      [k * 0.14 - 0.03, 0.16, 0.42 - 0.03 * k * k, 0.085, 0.06],
      [k * 0.11 - 0.02, 0.33, 0.27 - 0.02 * k * k, 0.07, 0.05],
    )
  const g = new BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  // Chisel planes: a crease wherever two faces turn by more than 24 degrees.
  const crisp = toCreasedNormals(g, 0.42)
  return crisp
}

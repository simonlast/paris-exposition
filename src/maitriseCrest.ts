import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

// Only the shared silhouette of the seated, draped subjects is attempted.
// The raised bundle and the crossing fold over the lap are clearest in
// plate 193. Do not assign a named allegory to a given corner.
type Ring = [number, number, number, number, number?]
export function seated() {
  const p: number[] = [],
    ix: number[] = []
  function sweep(...rings: Ring[]) {
    const n = 9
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
        const v = centres[i]
          .clone()
          .addScaledVector(axis, Math.cos(a) * r)
          .addScaledVector(second, Math.sin(a) * s)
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
  // Rounded seat, leaning torso, turned head.
  sweep(
    [0, -0.012, 0, 0.46, 0.432],
    [0, 0.089, 0, 0.524, 0.495],
    [-0.034, 0.174, -0.012, 0.466, 0.452],
    [-0.105, 0.287, -0.06, 0.334, 0.31],
  )
  sweep(
    [-0.134, 0.147, -0.12, 0.217, 0.17],
    [-0.129, 0.317, -0.109, 0.227, 0.173],
    [-0.152, 0.491, -0.073, 0.172, 0.145],
    [-0.155, 0.657, -0.041, 0.202, 0.155],
    [-0.151, 0.773, -0.036, 0.244, 0.137],
    [-0.153, 0.836, -0.046, 0.178, 0.117],
    [-0.154, 0.882, -0.041, 0.073],
  )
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
  sweep(
    [-0.203, 0.385, -0.013, 0.126],
    [-0.137, 0.422, 0.201, 0.122],
    [0.126, 0.363, 0.338, 0.108],
    [0.339, 0.297, 0.375, 0.068],
    [0.501, 0.286, 0.307, 0.039],
  )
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
  // Folded planes under the hand. Vary the ridge direction with height.
  sweep(
    [0.268, 0.303, 0.06, 0.149, 0.182],
    [0.329, 0.455, 0.012, 0.159, 0.213],
    [0.324, 0.603, -0.012, 0.128, 0.173],
    [0.295, 0.736, 0.027, 0.177, 0.164],
    [0.328, 0.849, 0.051, 0.138, 0.191],
    [0.374, 0.938, 0.072, 0.076, 0.123],
  )
  for (let k = -1; k <= 1; k++) {
    sweep(
      [0.317 + k * 0.061, 0.536, 0.122, 0.029],
      [0.291 + k * 0.097, 0.711, 0.183, 0.036],
      [0.362 + k * 0.094, 0.887, 0.217, 0.044],
      [0.422 + k * 0.051, 0.933, 0.159, 0.022],
    )
    sweep(
      [-0.339 + k * 0.076, 0.055, 0.348 + k * 0.051, 0.052],
      [-0.261 + k * 0.053, 0.149, 0.388 + k * 0.03, 0.048],
      [-0.104 + k * 0.063, 0.196, 0.408, 0.045],
      [0.219 + k * 0.04, 0.149, 0.396, 0.031],
    )
  }
  const g = new BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}

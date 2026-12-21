import * as T from 'three'

// Three scales of wood and leaf geometry share the same UV and flex conventions.
// The fine layer folds into a pin. Only permanent sprays can yield to shoots.
export function branchGeometry(layer: 'core' | 'fine' | 'shoot') {
  const fine = layer === 'fine',
    compact = layer === 'shoot'
  const offsets: number[] = []
  const xyz: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    bend: number[] = [],
    index: number[] = []
  const pin = new T.Vector3()
  function vertex(
    p: T.Vector3,
    n: T.Vector3,
    u: number,
    v: number,
    tone: number,
    flex = 0,
    anchor?: T.Vector3,
  ) {
    xyz.push(p.x, p.y, p.z)
    if (layer === 'core') {
      if (anchor) offsets.push(p.x - anchor.x, p.y - anchor.y, p.z - anchor.z)
      else offsets.push(0, 0, 0)
    }
    normals.push(n.x, n.y, n.z)
    colors.push(tone, tone, tone)
    uv.push(u, v)
    bend.push(fine ? p.x - pin.x : 0, fine ? p.y - pin.y : 0, fine ? p.z - pin.z : 0, flex)
  }
  function quad(a: number, b: number, c: number, d: number) {
    index.push(a, b, c, c, b, d)
  }
  // Tapered, continuous rings. Flare the butt and carry the grain up the bole.
  function wood(points: T.Vector3[], radii: number[], sides: number) {
    const axis = points.at(-1)!.clone().sub(points[0]).normalize()
    const right = new T.Vector3(1, 0, 0).cross(axis).normalize()
    const across = new T.Vector3().crossVectors(axis, right)
    points.forEach((p, j) => {
      for (let i = 0; i <= sides; i++) {
        const a = (i * 2 * Math.PI) / sides,
          n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        const k = xyz.length / 3
        const r = radii[j] * (1 + (j === 0 ? 0.19 : 0.086) * Math.cos(a * 3 + j * 0.42))
        vertex(
          p.clone().addScaledVector(n, r),
          n,
          0.515 + (0.47 * i) / sides,
          0.015 + (0.47 * j) / (points.length - 1),
          sides > 5 && j < 2 ? 0.28 + j * 0.18 : 0.57 + 0.21 * (j / (points.length - 1)),
        )
        if (j && i) quad(k - sides - 2, k - sides - 1, k - 1, k)
      }
    })
  }

  function finish() {
    const g = new T.BufferGeometry()
    if (offsets.length) g.setAttribute('fromStem', new T.Float32BufferAttribute(offsets, 3))
    for (const [name, arr, components] of [
      ['position', xyz, 3],
      ['normal', normals, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
      ['bend', bend, 4],
    ] as const) {
      let attr: T.BufferAttribute
      if (compact && name === 'normal')
        attr = new T.Int16BufferAttribute(
          arr.map((x) => Math.round(32767 * x)),
          components,
          true,
        )
      else if (compact && name === 'uv')
        attr = new T.Uint16BufferAttribute(
          arr.map((x) => Math.round(65535 * x)),
          components,
          true,
        )
      else if (compact && name === 'bend')
        attr = new T.Uint8BufferAttribute(
          arr.map((x) => Math.round(255 * x)),
          components,
          true,
        )
      else if (compact && name === 'color')
        attr = new T.Float16BufferAttribute(
          arr.map((x) => T.DataUtils.toHalfFloat(x)),
          components,
        )
      else attr = new T.Float32BufferAttribute(arr, components)
      g.setAttribute(name, attr)
    }
    g.setIndex(index)
    g.computeBoundingBox()
    g.computeBoundingSphere()

    // Shoots are culled by their own world boxes, padded for wind there.
    if (!compact) {
      g.boundingBox!.expandByScalar(0.16)
      g.boundingSphere!.radius += 0.16
    } else g.boundingBox!.expandByPoint(new T.Vector3())
    return g
  }
  return { vertex, wood, quad, pin, count: () => xyz.length / 3, finish }
}

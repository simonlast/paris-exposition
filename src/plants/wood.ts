import * as T from 'three'

// Stems and limbs that are set by hand, for the bark of the grown trees (barkMaterial in
// treeMaterial.ts). Each limb is a row of rings that follows its path.
export function woodwork() {
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  /** `tone` goes from 0.3, old wood in deep shade, to 0.9, bark in the open. `open` is how much sky it sees. */
  function limb(
    points: T.Vector3[],
    radii: number[],
    sides: number,
    { tone = () => 0.96, open = 0.5 }: { tone?: (t: number) => number; open?: number } = {},
  ) {
    const axis = new T.Vector3(),
      last = points[1].clone().sub(points[0]).normalize()
    const right = new T.Vector3(1, 0, 0).cross(last).normalize()
    const across = new T.Vector3(),
      n = new T.Vector3(),
      turn = new T.Quaternion()
    const girth = 2 * Math.PI * radii[0]
    let along = 0
    points.forEach((p, j) => {
      const before = points[j - 1] ?? p,
        after = points[j + 1] ?? p
      along += p.distanceTo(before)
      // Carry the ring along the path, so that the bark does not twist at a bend.
      axis.subVectors(after, before).normalize()
      right.applyQuaternion(turn.setFromUnitVectors(last, axis))
      last.copy(axis)
      across.crossVectors(axis, right)
      const taper =
        (radii[Math.max(0, j - 1)] - radii[Math.min(radii.length - 1, j + 1)]) / after.distanceTo(before)
      for (let i = 0; i <= sides; i++) {
        const a = (2 * Math.PI * (i % sides)) / sides
        n.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        // Bark wood is never quite round. The first ring flares.
        const r = radii[j] * (1 + (j ? 0.06 : 0.14) * Math.cos(3 * a + 0.42 * j))
        position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r)
        n.addScaledVector(axis, taper).normalize()
        normal.push(n.x, n.y, n.z)
        uv.push(i / sides, along / girth)
        leaf.push(open, 0, 0, tone(j / (points.length - 1)))
        if (j && i) {
          const q = position.length / 3 - 1
          index.push(q - sides - 2, q - sides - 1, q - 1, q - 1, q - sides - 1, q)
        }
      }
    })
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('leaf', new T.Float32BufferAttribute(leaf, 4))
    g.setIndex(index)
    return g
  }
  return { limb, finish }
}

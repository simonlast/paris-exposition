import * as T from 'three'

/** The first squares are those of the fair, eight by six. The others are of the city around it. */
export const fairSquares = 48

type Uniforms = Record<'siteMatrix' | 'cityMatrix', { value: T.Matrix4 }>

/**
 * The squares of the large shadow map whose shade can fall on anything between the river and
 * the roofs in view, by the light through their middle. A photograph has a sun of its own, so
 * no stored map fits it, and all other squares may stay as rough as they are.
 */
export function shadeInView(
  { siteMatrix, cityMatrix }: Uniforms,
  /** Towards the sun. */
  sun: T.Vector3,
  { planes }: T.Frustum,
  eye: T.Vector3,
) {
  const found: { i: number; middle: T.Vector3 }[] = []
  // As siteSun lays them out: the fair first, then the city around it.
  const parts = [
    { matrix: siteMatrix, wide: 8, high: 6, first: 0 },
    { matrix: cityMatrix, wide: 8, high: 2, first: fairSquares },
  ]
  for (const { matrix, wide, high, first } of parts) {
    const back = matrix.value.clone().invert()
    const at = (x: number, y: number, height: number) => {
      const p = new T.Vector3(x / wide, y / high, 0.5).applyMatrix4(back)
      return p.addScaledVector(sun, (height - p.y) / sun.y)
    }
    for (let k = 0; k < wide * high; k++) {
      const x = k % wide,
        y = Math.floor(k / wide)
      const rim = [-12, 60].flatMap((height) =>
        [0, 1, 2, 3].map((c) => at(x + (c & 1), y + (c >> 1), height)),
      )
      if (planes.every((plane) => rim.some((p) => plane.distanceToPoint(p) > 0)))
        found.push({ i: first + k, middle: at(x + 0.5, y + 0.5, 0) })
    }
  }
  return found.sort((a, b) => a.middle.distanceTo(eye) - b.middle.distanceTo(eye))
}

/** The squares that whatever stands within so many metres of the eye looks its shade up in. */
export function shadeAround({ siteMatrix }: Pick<Uniforms, 'siteMatrix'>, eye: T.Vector3, wide: number) {
  const found = new Set<number>(),
    at = new T.Vector3()
  for (const x of [-1, 0, 1])
    for (const z of [-1, 0, 1])
      for (const y of [-6, 24]) {
        at.set(eye.x + x * wide, y, eye.z + z * wide).applyMatrix4(siteMatrix.value)
        if (at.x < 0 || at.x >= 1 || at.y < 0 || at.y >= 1) continue
        found.add(Math.floor(at.x * 8) + 8 * Math.floor(at.y * 6))
      }
  return [...found]
}

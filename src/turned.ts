import * as T from 'three'

// Section in (radius, height), from the centre of the foot to the axis
// at the top. Share the seam and each pole, including the inside of bowls.
export function turned(name: string, profile: readonly (readonly [number, number])[], sides = 12) {
  const p: number[] = []
  const indices: number[] = []
  let previous: number[] = []
  for (const [r, y] of profile) {
    const ring: number[] = []
    for (let i = 0; i < sides; i++) {
      const angle = (2 * Math.PI * i) / sides
      ring.push(!r && i ? ring[0] : p.length / 3)
      if (r || !i) p.push(r * Math.sin(angle), y, r * Math.cos(angle))
    }
    if (previous.length) {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        if (previous[i] !== previous[j]) indices.push(previous[i], previous[j], ring[i])
        if (ring[i] !== ring[j]) indices.push(previous[j], ring[j], ring[i])
      }
    }
    previous = ring
  }
  const g = new T.BufferGeometry()
  g.name = name
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

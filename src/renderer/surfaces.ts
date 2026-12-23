import * as T from 'three'

// Only tessellate scaled unit primitives. Small castings already modelled in
// metres must retain their profiles and periodic vertex order.
const parts = new Map<string, T.BufferGeometry>()
function casting(w: number, h: number, d: number, a: number, b: number, c: number) {
  const size = new T.Vector3(w, h, d)
  // Plaster on a pier or plinth is blunter than a window frame.
  const least = Math.min(w, h, d)
  const radius = Math.min(least > 0.2 ? 0.013 : 0.006, least * 0.18)
  const g = new T.BoxGeometry(1, 1, 1, a + 2, b + 2, c + 2)
  const { position, normal } = g.attributes
  const inner = size.clone().multiplyScalar(0.5).addScalar(-radius)
  const lower = inner.clone().negate()
  const p = new T.Vector3(),
    q = new T.Vector3(),
    n = new T.Vector3()
  const stretch = new T.Vector3((a + 2) / a, (b + 2) / b, (c + 2) / c).multiply(inner).multiplyScalar(2)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).multiply(stretch)
    q.copy(p).clamp(lower, inner)
    n.subVectors(p, q).multiplyScalar(1e5).clampScalar(-1, 1).normalize()
    q.addScaledVector(n, radius).divide(size)
    n.multiply(size).normalize()
    position.setXYZ(i, q.x, q.y, q.z)
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}
export function refine(geo: T.BufferGeometry, w: number, h: number, d: number) {
  const spacing = Math.max(w, h, d) > 1.5 ? 0.08 : 0.05
  const segments = (l: number) => Math.max(1, Math.ceil(l / spacing))
  if (
    geo instanceof T.BoxGeometry &&
    geo.parameters.width === 1 &&
    geo.parameters.height === 1 &&
    geo.parameters.depth === 1 &&
    geo.parameters.widthSegments === 1 &&
    geo.parameters.heightSegments === 1 &&
    geo.parameters.depthSegments === 1
  ) {
    const a = segments(w),
      b = segments(h),
      c = segments(d)
    const key = 'box-' + [w, h, d].join('-')
    if (!parts.has(key)) parts.set(key, casting(w, h, d, a, b, c))
    return parts.get(key)!
  }
  if (
    geo instanceof T.CylinderGeometry &&
    geo.parameters.height === 1 &&
    geo.parameters.radiusBottom === 1 &&
    geo.parameters.radiusTop === 1 &&
    !geo.parameters.openEnded &&
    geo.parameters.heightSegments === 1 &&
    h > 0.23
  ) {
    const k = geo.parameters.radialSegments,
      n = Math.ceil(h / 0.04)
    const key = 'tube-' + [k, n].join('-')
    if (!parts.has(key)) parts.set(key, new T.CylinderGeometry(1, 1, 1, k, n))
    return parts.get(key)!
  }
  return geo
}

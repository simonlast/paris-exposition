import { createHash } from 'node:crypto'
export function reviewedRegion(projection, crop) {
  const { indices, points, marks } = projection
  const ids = new Map()
  const triangles = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    const [x, y] = points[a],
      [u, v] = points[b],
      [s, t] = points[c]
    // Conservative. Include crossing triangles even if no corner lies inside.
    if (
      Math.max(x, u, s) < 0 ||
      Math.min(x, u, s) > crop.w ||
      Math.max(y, v, t) < 0 ||
      Math.min(y, v, t) > crop.h
    )
      continue
    for (const j of [a, b, c]) {
      if (!ids.has(j)) ids.set(j, ids.size)
      triangles.push(ids.get(j))
    }
  }
  const round = (p) => p.map((n) => Math.round(n * 4096))
  return {
    crop,
    points: Array.from(ids.keys(), (i) => round(points[i])),
    triangles,
    marks: Object.keys(marks)
      .sort()
      .map((k) => [k, round(marks[k])]),
  }
}
export const fingerprint = (projection, crop) =>
  createHash('sha256')
    .update(JSON.stringify(reviewedRegion(projection, crop)))
    .digest('hex')

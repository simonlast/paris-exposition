// Offline only. Intersect the measured viewing rays, keeping every
// withheld observation out of the solve. Coordinates stay in object space.
import { Matrix3, Vector3 } from 'three'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { projectPoint } from '../src/archive/scoring/camera.ts'

function solve(views) {
  if (views.length < 2) throw Error('Need at least two fit cameras')
  const normal = new Matrix3().multiplyScalar(0),
    rhs = new Vector3()
  // Minimize squared distance to each ray. I - d dᵀ projects onto
  // its perpendicular plane. A single ray has no depth constraint.
  for (const { matrix, uv } of views) {
    const inverse = new Matrix3().set(...matrix.flatMap((row) => row.slice(0, 3))).invert()
    const centre = new Vector3(...matrix.map((r) => -r[3])).applyMatrix3(inverse)
    const ray = new Vector3(...uv, 1).applyMatrix3(inverse).normalize()
    if (!ray.lengthSq()) throw Error('Singular camera')
    rhs.add(centre).addScaledVector(ray, -centre.dot(ray))
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++)
        normal.elements[3 * j + i] += Number(i === j) - ray.getComponent(i) * ray.getComponent(j)
  }
  if (!(normal.determinant() > 1e-9 * views.length ** 3)) throw Error('Insufficient parallax')
  return rhs.applyMatrix3(normal.invert()).toArray()
}
export function reconstruct({ cameras }) {
  const ids = new Set()
  const groups = new Map()
  for (const { id, fit, matrix, marks } of cameras) {
    if (!id || ids.has(id) || typeof fit !== 'boolean')
      throw Error('Expected unique camera IDs and explicit fit flags')
    ids.add(id)
    if (matrix.length !== 3 || matrix.some((r) => r.length !== 4 || !r.every(Number.isFinite)))
      throw Error('Invalid camera')
    for (const [label, uv] of Object.entries(marks)) {
      if (uv.length !== 2 || !uv.every(Number.isFinite)) throw Error('Invalid image point')
      if (!groups.has(label)) groups.set(label, [])
      groups.get(label).push({ id, fit, matrix, uv })
    }
  }
  if (!groups.size) throw Error('No observations')
  return Object.fromEntries(
    Array.from(groups, ([label, obs]) => {
      const used = obs.filter((v) => v.fit)
      const point = solve(used)
      const errors = obs.map(({ id, fit, matrix, uv }) => {
        const [x, y] = projectPoint(matrix, point)
        return { id, fit, pixels: Math.hypot(x - uv[0], y - uv[1]) }
      })
      // Re-solve with each coordinate displaced by a pixel. This measures
      // local sensitivity to picking, not uncertainty in camera calibration.
      let sensitivity = 0
      for (const v of used)
        for (const axis of [0, 1])
          for (const shift of [-1, 1]) {
            const perturbed = used.map((o) =>
              o === v ? { ...o, uv: o.uv.map((x, i) => x + (i === axis ? shift : 0)) } : o,
            )
            const p = solve(perturbed)
            sensitivity = Math.max(sensitivity, Math.hypot(...p.map((x, i) => x - point[i])))
          }
      return [label, { point, errors, sensitivity }]
    }),
  )
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  if (!paths.length)
    paths.push('research/measurements/ronde.json', 'research/measurements/renommee.json')
  mkdirSync('.test/reconstruction', { recursive: true })
  for (const path of paths) {
    const { frame, cameras, guides } = JSON.parse(readFileSync(path))
    const anchors = reconstruct({ cameras })
    const prefix = '.test/reconstruction/' + basename(path, '.json')
    const rows = guides ? guides.map((id) => anchors[id]) : Object.values(anchors)
    writeFileSync(prefix + '.json', JSON.stringify({ frame, guides, anchors }, null, 2) + '\n')
    writeFileSync(
      prefix + '.ply',
      [
        'ply',
        'format ascii 1.0',
        'element vertex ' + rows.length,
        'property float x',
        'property float y',
        'property float z',
        'end_header',
        ...rows.map((a) => a.point.join(' ')),
        '',
      ].join('\n'),
    )
    console.log(prefix, rows.length, '3D anchors')
    const errors = Object.values(anchors).flatMap((a) => a.errors)
    for (const { id, fit } of cameras) {
      const values = errors
        .filter((e) => e.id === id)
        .map((e) => e.pixels)
        .sort((a, b) => a - b)
      const n = values.length
      console.log(
        id,
        fit ? 'fit' : 'check',
        n,
        'p50',
        ((values[(n - 1) >> 1] + values[n >> 1]) / 2).toFixed(2),
        'worst',
        values.at(-1).toFixed(2),
        'px',
      )
    }
  }
}

import type { Form, XYZ } from './form.ts'
import { Vector3 } from 'three'

// Small sculptures as smooth unions of tapered limbs, polygonised once while
// the district loads. Units are fractions of the figure's height.
export type Limb = [a: XYZ, b: XYZ, r: number, R: number]
// Cloth hung across a figure. Its upper edge climbs with x by rise, and the
// folds sag between the two sides.
export type Fold = {
  hem: number
  top: number
  rise: number
  sag: number
  count: number
  depth: number
  pleats?: number
}
const soft = 0.022
function distance(limbs: Limb[], x: number, y: number, z: number, blend = soft) {
  let d = 1
  for (const [a, b, r, R] of limbs) {
    const bx = b[0] - a[0],
      by = b[1] - a[1],
      bz = b[2] - a[2]
    const px = x - a[0],
      py = y - a[1],
      pz = z - a[2]
    const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)))
    const e = Math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - (r + (R - r) * t)
    const h = Math.max(blend - Math.abs(d - e), 0) / blend
    d = Math.min(d, e) - h * h * blend * 0.25
  }
  return d
}
// Surface nets. One vertex per crossed cell, one quad per crossed edge.
// `blend` is how far a limb melts into the next.
export function sculpt(
  f: Form,
  limbs: Limb[],
  at: XYZ,
  height: number,
  cell = 0.0125,
  drape?: Fold,
  blend = soft,
) {
  const lo = [1, 1, 1],
    hi = [-1, -1, -1]
  for (const [a, b, r, R] of limbs)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], a[k] - r, b[k] - R)
      hi[k] = Math.max(hi[k], a[k] + r, b[k] + R)
    }
  const n = lo.map((v, k) => Math.ceil((hi[k] - v) / cell) + 5)
  const origin = lo.map((v) => v - 2 * cell)
  const [nx, ny, nz] = n
  const value = (x: number, y: number, z: number, near: Limb[]) => {
    let d = distance(near, x, y, z, blend)
    if (drape && Math.abs(d) < 0.04) {
      const edge = drape.top + drape.rise * x
      const fade = Math.min(1, Math.max(0, (edge - y) * 22), Math.max(0, (y - drape.hem) * 40))
      const phase = (y - (0.55 * x + drape.sag * x * x)) * drape.count * Math.PI
      if (drape.pleats) d += drape.depth * fade * Math.sin(Math.atan2(x, z) * drape.pleats)
      else d += drape.depth * fade * (0.62 - Math.abs(Math.cos(phase)) ** 0.8) * (z > -0.03 ? 1 : 0.4)
    }
    return d
  }
  const grid = new Float32Array(nx * ny * nz)
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  // Sample in blocks. A block far from the surface keeps one value, and the
  // others only ask the limbs that can reach them.
  const block = 5,
    reach = ((block - 1) / 2) * Math.sqrt(3) * cell
  const [bx, by] = [Math.ceil(nx / block), Math.ceil(ny / block)]
  const nearby: Limb[][] = []
  const blockOf = (i: number, j: number, k: number) =>
    Math.floor(i / block) + bx * (Math.floor(j / block) + by * Math.floor(k / block))
  for (let k = 0; k < nz; k += block)
    for (let j = 0; j < ny; j += block)
      for (let i = 0; i < nx; i += block) {
        const at = (v: number, m: number) => origin[m] + (v + (block - 1) / 2) * cell
        const centre: XYZ = [at(i, 0), at(j, 1), at(k, 2)]
        const d = distance(limbs, ...centre, blend)
        const near = limbs.filter(
          (limb) => distance([limb], ...centre, blend) < d + 2 * (reach + cell) + blend,
        )
        nearby[blockOf(i, j, k)] = near
        const far = Math.abs(d) > reach + 0.045 + cell
        for (let c = k; c < Math.min(nz, k + block); c++)
          for (let b = j; b < Math.min(ny, j + block); b++)
            for (let a = i; a < Math.min(nx, i + block); a++)
              grid[id(a, b, c)] = far
                ? d
                : value(origin[0] + a * cell, origin[1] + b * cell, origin[2] + c * cell, near)
      }
  const verts = new Map<number, { p: XYZ; n: Vector3 }>()
  const e = cell * 0.7
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let count = 0
        const sum = [0, 0, 0]
        for (let a = 0; a < 8; a++)
          for (let axis = 0; axis < 3; axis++) {
            if (a & (1 << axis)) continue
            const b = a | (1 << axis)
            const va = grid[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))],
              vb = grid[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]
            if (va < 0 === vb < 0) continue
            const t = va / (va - vb)
            const c = [a & 1, (a >> 1) & 1, a >> 2]
            c[axis] += t
            for (let m = 0; m < 3; m++) sum[m] += c[m]
            count++
          }
        if (!count) continue
        const p: XYZ = [
          origin[0] + (i + sum[0] / count) * cell,
          origin[1] + (j + sum[1] / count) * cell,
          origin[2] + (k + sum[2] / count) * cell,
        ]
        const [x, y, z] = p
        const near = nearby[blockOf(i, j, k)]
        // Four samples on a tetrahedron give the slope of the field.
        const q = value(x + e, y - e, z - e, near),
          r = value(x - e, y - e, z + e, near),
          s = value(x - e, y + e, z - e, near),
          w = value(x + e, y + e, z + e, near)
        const normal = new Vector3(q - r - s + w, s - q - r + w, r - q - s + w).normalize()
        verts.set(id(i, j, k), {
          p: [at[0] + x * height, at[1] + y * height, at[2] + z * height],
          n: normal,
        })
      }
  const step = [1, nx, nx * ny]
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const c = id(i, j, k)
        for (let axis = 0; axis < 3; axis++) {
          const inside = grid[c] < 0
          if (inside === grid[c + step[axis]] < 0) continue
          const u = step[(axis + 1) % 3],
            v = step[(axis + 2) % 3]
          const quad = [c - u - v, c - v, c, c - u].map((q) => verts.get(q)!)
          if (!inside) quad.reverse()
          const [a, b, d, g] = quad
          f.tri(a.p, b.p, d.p, [a.n, b.n, d.n])
          f.tri(a.p, d.p, g.p, [a.n, d.n, g.n])
        }
      }
}
// A standing woman. The pose arguments place elbows and hands.
export function standing(
  elbows: [XYZ, XYZ],
  hands: [XYZ, XYZ],
  tilt = 0,
  hip = 0.012,
  girth = 1,
): Limb[] {
  const limbs: Limb[] = [
    [[hip, 0.52, 0], [hip * 0.4, 0.61, 0.002], 0.072, 0.056],
    [[hip * 0.4, 0.61, 0.002], [0, 0.735, -0.004], 0.056, 0.066],
    [[-0.075, 0.795, -0.006], [0.075, 0.795, -0.006], 0.034, 0.034],
    [[0, 0.73, 0], [0, 0.79, -0.008], 0.066, 0.05],
    [[-0.037, 0.727, 0.045], [-0.037, 0.727, 0.05], 0.029, 0.025],
    [[0.037, 0.727, 0.045], [0.037, 0.727, 0.05], 0.029, 0.025],
    [[0, 0.8, -0.006], [tilt * 0.25, 0.87, 0.004], 0.027, 0.025],
    [[tilt * 0.45, 0.9, 0.018], [tilt, 0.955, 0.004], 0.036, 0.05],
    [[tilt * 0.9, 0.945, -0.02], [tilt * 0.9, 0.93, -0.036], 0.044, 0.03],
  ]
  for (const [k, s] of [-1, 1].entries()) {
    limbs.push(
      [[s * 0.082, 0.795, -0.006], elbows[k], 0.03, 0.022],
      [elbows[k], hands[k], 0.022, 0.014],
      [hands[k], [hands[k][0] + s * 0.004, hands[k][1] + 0.028, hands[k][2] + 0.004], 0.016, 0.009],
      [[hip + s * 0.043, 0.5, 0], [s * 0.04, 0.285, 0.012], 0.061, 0.036],
      [[s * 0.04, 0.285, 0.012], [s * 0.038, 0.19, -0.006], 0.036, 0.036],
      [[s * 0.038, 0.19, -0.006], [s * 0.035, 0.045, -0.004], 0.036, 0.019],
      [[s * 0.035, 0.018, -0.012], [s * 0.043, 0.012, 0.06], 0.02, 0.012],
    )
  }
  // Fuller limbs keep their joints and heads their size.
  return limbs.map(([a, b, r, R], i) =>
    i > 6 && i < 9 ? [a, b, r * 1.12, R * 1.12] : [a, b, r * girth, R * girth],
  )
}

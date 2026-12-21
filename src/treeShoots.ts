import * as T from 'three'
import { branchGeometry } from './treeGeometry.ts'

// Local +Z runs down the shoot. Alternate the side branches and vary
// the blade normals around each stem so light can filter between them.
export function shootGeometry(form: number) {
  const { vertex, wood, quad, count, finish } = branchGeometry('shoot')
  const up = new T.Vector3(0, 1, 0)
  const a = 1.4 + form * 1.3,
    roll = form * 0.73,
    across = new T.Vector3(1, 0, 0),
    forward = new T.Vector3(0, 0, 1)
  const normal = new T.Vector3().crossVectors(forward, across)
  const phase = a * 4.68 + roll * 1.76
  const point = (t: number) =>
    forward
      .clone()
      .multiplyScalar(t)
      .addScaledVector(up, 0.13 * t - 0.19 * t * t)
      .addScaledVector(across, 0.09 * t * Math.cos(phase))
  const src = [0, 0.38, 0.79].map(point)
  wood(src, [0.006, 0.0037, 0.0019], 3)
  const rand = (key: number) => {
    const v = Math.sin(phase * 83.159 + key * 7919.21) * 1013.77
    return v - Math.floor(v)
  }
  function blade(base: T.Vector3, d: T.Vector3, seed: number, openness: number) {
    const height = 0.055 * (0.63 + 0.58 * rand(seed))
    const shape = Math.floor(9 * rand(seed + 1))
    const direction = d.clone().normalize()
    const side = direction.clone().cross(up)
    if (side.lengthSq() < 0.0001) side.copy(across)
    side.normalize().applyAxisAngle(direction, (rand(seed + 2) - 0.5) * 2.3)
    const cross = side.clone().cross(direction).normalize()
    const n = base.clone().addScaledVector(direction, 0.48).normalize()
    if (cross.dot(n) < 0) cross.negate()
    n.addScaledVector(cross, 0.66).normalize()
    const u0 = (shape % 3) / 6,
      v0 = (2 - Math.floor(shape / 3)) / 6
    const start = count()
    const tone = (0.48 + openness * 0.53) * (0.6 + 0.49 * rand(seed + 3))
    for (const t of [0, 0.48, 1]) {
      const pos = base.clone().addScaledVector(direction, t * height)
      pos.y += 0.25 * height * t * (0.76 - t)
      const norm = n
        .clone()
        .addScaledVector(direction, 0.42 * (t - 0.5))
        .normalize()
      for (const sign of [-1, 1]) {
        vertex(
          pos.clone().addScaledVector(side, 0.51 * sign * height),
          norm,
          u0 + (0.5 + 0.45 * sign) / 6,
          v0 + (0.15 + 0.804 * t) / 6,
          tone * (0.84 + 0.18 * t),
          0.24 * t,
        )
      }
    }
    quad(start, start + 2, start + 1, start + 3)
    quad(start + 2, start + 4, start + 3, start + 5)
  }
  for (let j = 0; j < 13; j++) {
    const t = 0.09 + (0.7 * (j + 0.75 * rand(j + 11))) / 13
    const base =
      t < 0.38 ? src[0].clone().lerp(src[1], t / 0.38) : src[1].clone().lerp(src[2], (t - 0.38) / 0.41)
    const ang = 2.4 * j + phase * 0.77 + 0.74 * rand(97 + j)
    const spread = across.clone().multiplyScalar(Math.cos(ang)).addScaledVector(normal, Math.sin(ang))
    const stem = spread
      .clone()
      .multiplyScalar(0.82)
      .addScaledVector(forward, 0.45 + 0.37 * t)
      .normalize()
    const end = base
      .clone()
      .addScaledVector(stem, (0.125 + 0.19 * Math.sin(t * 3.6)) * (0.63 + 0.63 * rand(j + 55)))
    wood([base, end], [0.0033, 0.0012], 3)
    const perp = stem.clone().cross(forward).normalize()

    const vec = perp.clone().cross(stem).normalize()
    for (let k = 0; k < 3; k++) {
      const alt = rand(j * 71 + k)
      const q = base.clone().lerp(end, k === 2 ? 1 : 0.21 + 0.35 * k + 0.16 * alt)
      const side = k % 2 ? 1 : -1
      const dir = stem
        .clone()
        .addScaledVector(perp, (k === 2 ? 0.32 : 1.6) * side)
        .addScaledVector(vec, rand(j * 61 + k) * 1.15 - 0.57)
        .normalize()
      const next = q.clone().addScaledVector(dir, (0.045 + 0.11 * alt) * (1 - k * 0.19))
      wood([q, next], [0.00172, 0.00065], 3)
      const cnt = Math.floor(7 * (0.5 + 0.58 * rand(85 * j + k)))
      for (let l = 0; l < cnt; l++) {
        const param = (l + 1) / cnt
        const pos = q
          .clone()
          .lerp(next, l === cnt - 1 ? 1 : 0.08 + 0.87 * param + 0.07 * rand(21 * j + l))
        const theta = l * 2.47 + 4 * alt + rand(90 * l + j)
        const v = dir
          .clone()
          .multiplyScalar(0.64 * param + 0.2)
          .addScaledVector(perp, 1.35 * Math.cos(theta))
          .addScaledVector(vec, 1.08 * Math.sin(theta))
        blade(pos, v, 177 * j + 31 * k + 5 * l, t)
      }
    }
  }
  blade(src[2], forward, 798, 1)

  return finish()
}

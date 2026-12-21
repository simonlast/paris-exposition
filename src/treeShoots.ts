import * as T from 'three'
import { branchGeometry } from './treeGeometry.ts'

// Local +Z runs down the shoot. Alternate the side branches and vary
// the blade normals around each stem so light can filter between them.
export function shootGeometry(form: number) {
  const geometry = branchGeometry('shoot')
  const { wood, finish } = geometry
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
  const { rand, blade } = leaves(geometry, phase, 0.055, 0)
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
        if (l === cnt - 1) v.normalize().lerp(dir, 0.32)
        blade(pos, v, 177 * j + 31 * k + 5 * l, t)
      }
    }
  }
  blade(src[2], forward, 798, 1)

  return finish()
}

// One compact template replaces the four cards on a low fine fork.
export function terminalGeometry() {
  const geometry = branchGeometry('shoot')
  const { wood, finish } = geometry
  const up = new T.Vector3(0, 1, 0)
  const forward = new T.Vector3(0, 0, 1)
  const phase = 2.13
  const tip = new T.Vector3(0, 0, 0.8)
  const end = new T.Vector3(0.113, -0.063, 1.13)
  const knuckle = new T.Vector3(-0.042, 0.058, 0.31)
  wood([new T.Vector3(), knuckle, tip, end], [0.0137, 0.0101, 0.0065, 0.0028], 3)
  const { rand, blade } = leaves(geometry, phase, 0.135, 1.27)
  for (let j = 0; j < 6; j++) {
    // Stagger the attachments along both sides of the crook.
    const start =
      j === 1 || j === 4
        ? knuckle.clone().lerp(tip, j === 1 ? 0.12 : 0.635)
        : tip.clone().lerp(end, j === 0 ? 1 : rand(17 * j))
    const angle = j * 2.4 + 0.6 * rand(j * 71)
    const radial = new T.Vector3(Math.sin(angle), Math.cos(angle), 0)
    const side = radial.clone().cross(forward)
    const next = start
      .clone()
      .addScaledVector(forward, 0.28 + 0.39 * rand(21 * j))
      .addScaledVector(radial, 0.17 + 0.3 * rand(j * 3 + 11))
    const elbow = start.clone()
    // Keep the shortest lateral straight and spend its middle
    // ring on the much more visible bend of the main axis.
    if (j === 3) {
      elbow.lerpVectors(start, next, 0.45)
      wood([start, next], [0.0052, 0.0022], 3)
    } else {
      elbow
        .lerp(next, 0.41 + 0.16 * rand(4 + 14 * j))
        .addScaledVector(up, 0.025)
        .addScaledVector(radial, -0.058 * rand(17 * j + 38))
        .addScaledVector(side, 0.091 * (rand(24 * j) - 0.5))
      wood([start, elbow, next], [0.0052, 0.0033, 0.0022], 3)
    }
    const axis = next.clone().sub(start).normalize()
    for (let k = 0; k < 4; k++) {
      const root = k === 0 ? next : elbow.clone().lerp(k <= 1 ? start : next, 0.83 * rand(k + 51 * j))
      const v = side
        .clone()
        .multiplyScalar(k % 2 ? 1 : -1)
        .addScaledVector(axis, 0.25 + 0.62 * rand(k + j))
        .addScaledVector(radial, 1.3 * (rand(44 * j + k + 1) - 0.5))
        .normalize()
      const q = root.clone().addScaledVector(v, 0.11 + 0.098 * rand(21 * j + k))
      wood([root, q], [0.0028, 0.00165], 3)
      for (let l = 0; l < 6; l++) {
        const t = (l + 1) / 6,
          a = 2.4 * l + angle + rand(19 * l + k)
        const d = v
          .clone()
          .multiplyScalar(0.27 + 0.36 * t)
          .addScaledVector(axis, Math.sin(a))
          .addScaledVector(radial, Math.cos(a))
        if (l === 5) d.normalize().lerp(v, 0.32)
        blade(
          root.clone().lerp(q, t),
          d,
          753 * j + 35 * k + 5 * l,
          0.13 + 0.29 * t + 0.45 * rand(47 * j + 9 * k),
        )
      }
    }
  }
  return finish()
}

function leaves(
  geometry: ReturnType<typeof branchGeometry>,
  phase: number,
  size: number,
  centre: number,
) {
  const { vertex, quad, count } = geometry
  const up = new T.Vector3(0, 1, 0)
  const across = new T.Vector3(1, 0, 0)
  const rand = (key: number) => {
    const v = Math.sin(phase * 83.159 + key * 7919.21) * 1013.77
    return v - Math.floor(v)
  }
  function blade(base: T.Vector3, d: T.Vector3, seed: number, openness: number) {
    const height = size * (0.63 + 0.58 * rand(seed))
    const shape = Math.floor(9 * rand(seed + 1))
    const direction = d.clone().normalize()
    const side = direction.clone().cross(up)
    if (side.lengthSq() < 0.0001) side.copy(across)
    side.normalize().applyAxisAngle(direction, (rand(seed + 2) - 0.5) * 2.3)
    const cross = side.clone().cross(direction).normalize()
    // Bend the normal out from the leafy section rather than the root
    // of the long bare twig, which flattens the whole spray into one tone.
    const n = base.clone()
    n.z -= centre
    n.addScaledVector(direction, centre ? 0.35 : 0.48).normalize()
    if (cross.dot(n) < 0) cross.negate()
    n.addScaledVector(cross, 0.97).normalize()
    const u0 = (shape % 3) / 6,
      v0 = (2 - Math.floor(shape / 3)) / 6
    // Close to the midrib the blade is flatter. Across its width, the
    // edges turn away from the vein. Keep the actual strips untwisted.
    const cup = 0.8 * (0.37 + 0.63 * rand(seed + 3.4))
    const edge = side.clone().addScaledVector(n, -side.dot(n)).normalize()
    const start = count()
    const tone = (0.48 + openness * 0.53) * (0.6 + 0.49 * rand(seed + 3))
    // Adjacent pairs of rows stay parallel. A twisted quad kinks
    // the screen footprint across its internal diagonal.
    const width = height * (0.51 + 0.15 * (rand(seed + 6.2) - 0.5))
    const roll = 0.12 * (rand(seed + 4.2) - 0.5)
    const turn = 0.15 * (rand(seed + 5.2) - 0.5)
    for (const t of [0, 0.48, 1]) {
      const pos = base.clone().addScaledVector(direction, t * height)
      pos.addScaledVector(side, height * turn * t * t)
      pos.addScaledVector(cross, height * roll * t * t)
      pos.y += 0.25 * height * t * (0.76 - t)
      const norm = n
        .clone()
        .addScaledVector(direction, 0.42 * (t - 0.5) - 2 * roll * t)
        .normalize()
      for (const sign of [-1, 1]) {
        vertex(
          pos.clone().addScaledVector(side, width * sign),
          norm
            .clone()
            .addScaledVector(edge, cup * sign * (0.46 + 2 * t * (1 - t)))
            .normalize(),
          u0 + (0.5 + 0.45 * sign) / 6,
          // In all nine cells the petiole reaches v ≈ .075.
          v0 + (0.087 + 0.867 * t) / 6,
          tone * (0.84 + 0.18 * t),
          0.24 * t,
        )
      }
    }
    quad(start, start + 2, start + 1, start + 3)
    quad(start + 2, start + 4, start + 3, start + 5)
  }
  return { blade, rand }
}

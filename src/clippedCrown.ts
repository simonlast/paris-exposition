import * as T from 'three'
import { both } from './kit.ts'
import { branchGeometry } from './treeGeometry.ts'

// Coordinates in units of the clipped width and height. The plate
// constrains the envelope. The internal habit is a reconstruction.
export function clippedCrown() {
  const { vertex, quad, count, wood, finish } = branchGeometry('shoot')
  const up = new T.Vector3(0, 1, 0)
  const polar = (a: number, r: number, y: number) => new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  const axis = (y: number) => polar(0, 0, y)
  const skirt = 0.365
  wood([axis(0.089), axis(0.36), axis(0.615), axis(0.81)], [0.012, 0.014, 0.011, 0.004], 6)
  // Walk up a cylindrical skirt and over an ellipsoidal cap. Spread the
  // side shoots across the cut surface instead of stacking rings of leaves.
  function site(a: number, y: number, inset: number) {
    const h = Math.max(0, (y - skirt) / 0.635)
    return polar(a, (0.5 - inset) * Math.sqrt(Math.max(0, 1 - h * h)), y - inset * h)
  }
  function spray(root: T.Vector3, goal: T.Vector3, id: number) {
    const dir = goal.clone().sub(root)
    const length = dir.length()
    dir.normalize()
    const along = new T.Vector3()
      .crossVectors(up, dir)
      .normalize()
      .applyAxisAngle(dir, id * 2.4 + 0.48 * Math.sin(6.09 * id))
    // Both sprays use nearly square tiles. Widen longer shoots and give
    // them the finer leaf cluster so the perimeter stays leafy in profile.
    const width = Math.min(0.102, 0.035 + 0.224 * length + 0.009 * Math.cos(4.81 * id))
    const u = length > 0.203 ? 0.2515 : 0.7515
    const value = 0.6 + 0.17 * Math.sin(1.62 * id)
    const offset = count()
    // Each cutout starts at the stem, which is slightly off the tile centre.
    const baseWidth = Math.min(width, (root.y - 0.04) / Math.max(0.001, Math.abs(along.y)))
    for (const t of [0, 1]) {
      const p = root.clone().addScaledVector(dir, t * length)
      const normal = p.clone().sub(axis(skirt)).normalize().addScaledVector(dir, 0.15).normalize()
      for (const side of both) {
        const tip = p.clone().addScaledVector(along, side * (t ? width : baseWidth))
        if (t) {
          const dy = Math.max(0, tip.y - skirt)
          const ratio = Math.hypot(tip.x / 0.5, tip.z / 0.5, dy / 0.635)
          if (ratio > 1) {
            const scale = (1 + 0.042 * Math.tanh((ratio - 1) / 0.042)) / ratio
            tip.x *= scale
            tip.z *= scale
            tip.y -= dy * (1 - scale)
          }
          tip.y = Math.max(0.045 + 0.018 * Math.cos(1.78 * id), tip.y)
        }
        const tone = value * (0.61 + 0.37 * t + 0.39 * p.y)
        vertex(tip, normal, u + side * 0.242, 0.5165 + 0.477 * t, tone, 0.106 * t)
      }
    }
    quad(offset, offset + 2, offset + 1, offset + 3)
  }
  let index = 0
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4
    spray(
      axis(0.736 + (0.073 * j) / 17),
      polar(a, 0.145 + 0.103 * Math.cos(j * 2.85), 0.95 + 0.03 * Math.sin(j * 1.8)),
      index++,
    )
  }
  for (const [level, arms] of [7, 6, 5, 3].entries()) {
    for (let i = 0; i < arms; i++) {
      const theta = (i * 2 * Math.PI) / arms + level * 2.4
      const y = 0.184 + 0.21 * level + 0.029 * Math.cos(2.73 * i)
      const base = axis(0.117 + 0.148 * level + 0.05 * Math.sin(2.01 * i + level) ** 2)
      const leader = site(theta + 0.28 * Math.sin(2.76 * i + level), y, 0.285)
      const elbow = base
        .clone()
        .lerp(leader, 0.51)
        .add(polar(theta + 1.57, 0.046 * Math.sin(i * 3.8 + level), 0.018 + 0.036 * Math.cos(i * 2.38)))
      wood([base, elbow, leader], [0.012, 0.009, 0.0055], 4, true)
      if (level === 0)
        for (let k = 0; k < 5; k++) {
          const anchor = elbow.clone().lerp(leader, 0.17 + 0.19 * k)
          const goal = polar(
            theta + 0.36 * Math.cos(2.4 * k + i),
            0.285 + 0.043 * Math.sin(3.19 * i + k),
            0.066 + 0.017 * Math.sin(2.2 * k),
          )
          spray(anchor, goal, 1237 + i * 5 + k)
        }
      for (let j = 0; j < 4; j++) {
        const a = theta + ((j - 1.5) * Math.PI) / (2 * arms) + 0.071 * Math.sin(2.64 * index)
        const height = y + (j % 2 ? -0.049 : 0.057)
        // Keep the hard fork at 35% of crown width. Only flexible tips reach the cut.
        const fork = site(a, height, 0.15)
        const root = leader.clone().lerp(elbow, 0.08 + 0.36 * (j % 2))
        wood([root, fork], [0.0055, 0.0025], 3)
        // Short side shoots fill the shaded layer inside the clipped edge.
        for (let q = 0; q < 3; q++) {
          const dir = a + (q === 0 ? -1 : 1) * (0.37 + 0.17 * Math.sin(3.4 * index))
          const end = site(dir, Math.max(0.108, height + 0.15 * Math.sin(index * 2.74)), 0.127)
          spray(root.clone().lerp(fork, 0.22 + 0.17 * q), end, index++)
        }
        for (let k = 0; k < 7; k++) {
          const angle = index++ * 2.39996
          const point = site(
            a + Math.min(0.58, 2.48 / arms) * Math.cos(angle),
            Math.max(0.06, height + 0.145 * Math.sin(angle)),
            0.019 * Math.cos(3.51 * index),
          )
          spray(fork, point, index)
        }
      }
    }
  }
  const g = finish()
  g.boundingBox!.expandByScalar(0.02)
  g.boundingSphere!.radius += 0.02
  return g
}

function stock() {
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // Keep the buried foot and top centred. A short swelling beneath the
  // junction takes the load of the pruned leaders.
  wood(
    [
      p(0, 0, 0),
      p(0, 0.062, 0),
      p(0.009, 0.249, 0.004),
      p(0.008, 0.54, -0.005),
      p(-0.004, 0.82, -0.002),
      p(0, 0.985, 0),
      p(0, 1, 0),
    ],
    [0.039, 0.026, 0.023, 0.021, 0.018, 0.021, 0.008],
    9,
  )
  const g = finish()
  const { position, color } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const c = color.getX(i) * (1 - 0.58 * T.MathUtils.smoothstep(position.getY(i), 0.78, 1))
    color.setXYZ(i, c, c, c)
  }
  return g
}

type Standard = {
  x: number
  z: number
  top: number
  width: number
  height: number
  angle: number
  soil: number
}

// Share one pair of geometries across the gardens, but keep independent
// bounds so seeing one pavilion does not submit plants across the river.
export function standards(
  scene: T.Scene,
  foliage: T.MeshStandardMaterial,
  bark: T.MeshStandardMaterial,
) {
  const crown = clippedCrown()
  const stem = stock()
  return (name: string, plants: Standard[], tint?: T.Color) => {
    const heads = new T.InstancedMesh(crown, foliage, plants.length)
    const stems = new T.InstancedMesh(stem, bark, plants.length)
    heads.name = name + ' · clipped standards'
    stems.name = name + ' · standard stems'
    plants.forEach(({ x, z, width, height, top, angle, soil }, i) => {
      const seat = top - height
      const matrix = new T.Matrix4().makeRotationY(angle)
      heads.setMatrixAt(
        i,
        matrix
          .clone()
          .scale(new T.Vector3(width, height, width))
          .setPosition(x, seat, z),
      )
      if (tint) heads.setColorAt(i, tint)
      stems.setMatrixAt(
        i,
        matrix.scale(new T.Vector3(width, seat + height * 0.115 - soil, width)).setPosition(x, soil, z),
      )
    })
    for (const mesh of [heads, stems]) {
      mesh.castShadow = mesh.receiveShadow = true
      mesh.renderOrder = 1
      mesh.userData.customFinish = true
      scene.add(mesh)
    }
  }
}

export type StandardPlanting = ReturnType<typeof standards>

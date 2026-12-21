import * as T from 'three'
import { both } from './kit.ts'
import { branchGeometry } from './treeGeometry.ts'
import sky from './crownSky.json' with { type: 'json' }

// Coordinates in units of the clipped width and height. The plate
// constrains the envelope. The internal habit is a reconstruction.
export function clippedCrown() {
  const { vertex, quad, count, wood, finish } = branchGeometry('shoot')
  const up = new T.Vector3(0, 1, 0)
  const polar = (a: number, r: number, y: number) => new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  const axis = (y: number) => polar(0, 0, y)
  const skirt = 0.365
  wood([axis(0.065), axis(0.36), axis(0.615), axis(0.81)], [0.0122, 0.014, 0.011, 0.004], 6)
  const collarEnd = count()
  // Walk up a cylindrical skirt and over an ellipsoidal cap. Spread the
  // side shoots across the cut surface instead of stacking rings of leaves.
  function site(a: number, y: number, inset: number) {
    const h = Math.max(0, (y - skirt) / 0.635)
    return polar(a, (0.5 - inset) * Math.sqrt(Math.max(0, 1 - h * h)), y - inset * h)
  }
  function spray(root: T.Vector3, goal: T.Vector3, id: number, inside = false) {
    const dir = goal.clone().sub(root)
    const length = dir.length()
    dir.normalize()
    const along = new T.Vector3()
      .crossVectors(up, dir)
      .normalize()
      .applyAxisAngle(dir, id * 2.4 + 0.48 * Math.sin(6.09 * id) + (inside ? 2.1 : 0))
    // Both sprays use nearly square tiles. Widen longer shoots and give
    // them the finer leaf cluster so the perimeter stays leafy in profile.
    const width = Math.min(inside ? 0.074 : 0.102, 0.035 + 0.224 * length + 0.009 * Math.cos(4.81 * id))
    const u = !inside && length > 0.214 ? 0.2515 : 0.7515
    const value = 0.6 + 0.17 * Math.sin(1.62 * id)
    const offset = count()
    // Each cutout starts at the stem, which is slightly off the tile centre.
    const baseWidth = Math.min(width, (root.y - 0.04) / Math.max(0.001, Math.abs(along.y)))
    for (const t of [0, 1]) {
      const p = root.clone().addScaledVector(dir, t * length)
      const normal = p.clone().sub(axis(skirt))
      normal.y *= normal.y < 0 ? 0.78 : 0.85
      normal
        .normalize()
        .addScaledVector(dir, 0.15)
        .addScaledVector(along, 0.25 * Math.cos(id * 2.65))
        .normalize()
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
          // Keep small variations in the lower cut coherent within a cluster.
          if (tip.y < 0.081)
            tip.y = Math.max(0.048 + 0.032 * Math.sin(9 * Math.atan2(tip.x, tip.z) + 0.025 * id), tip.y)
        }
        const tone = value * (0.89 + 0.12 * t + 0.16 * p.y)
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
  // Some arching lower leaders divide before they reach the foliage.
  // Keep their sisters seated on the preceding physical bough.
  let joint = axis(0.14)
  for (const [level, arms] of [7, 6, 5, 3].entries()) {
    for (let i = 0; i < arms; i++) {
      const theta = (i * 2 * Math.PI) / arms + level * 2.4
      const y = 0.184 + 0.21 * level + 0.029 * Math.cos(2.73 * i)
      const low = level === 0
      const sister = low && i % 2 === 1
      const base = sister
        ? joint
        : low
          ? axis(0.13 + 0.078 * Math.sin(i * 2.12) ** 2)
          : axis(0.117 + 0.148 * level + 0.05 * Math.sin(2.01 * i + level) ** 2)
      const leader = site(theta + 0.28 * Math.sin(2.76 * i + level), y, 0.285)
      const elbow = base
        .clone()
        .lerp(leader, low ? 0.49 + 0.092 * Math.sin(3.27 * i) : 0.51)
        .add(
          polar(
            theta + 1.57,
            (low ? 0.021 : 0.046) * Math.sin(i * 3.8 + level),
            (low ? 0.014 : 0.018) + (low ? 0.014 : 0.036) * Math.cos(i * 2.38),
          ),
        )
      if (sister) elbow.y -= 0.022
      if (low && !sister) {
        joint = base.clone().lerp(elbow, 0.33 + 0.082 * Math.cos(3.71 * i))
        joint.y -= 0.006 * (0.72 + 0.29 * Math.sin(i * 3.9))
        joint.add(polar(theta + 1.57, 0.009 + 0.005 * Math.sin(4.17 * i), 0))
        wood([base, joint, elbow, leader], [0.012, 0.0095, 0.0069, 0.0048], 4, true)
      } else
        wood([base, elbow, leader], sister ? [0.007, 0.0058, 0.004] : [0.012, 0.009, 0.0055], 4, true)
      if (low)
        for (let k = 0; k < 5; k++) {
          const anchor =
            k < 2
              ? joint.clone().lerp(elbow, 0.16 + 0.69 * k)
              : elbow.clone().lerp(leader, 0.18 + 0.35 * (k - 2))
          const angle = theta + (0.84 - 0.097 * k) * Math.cos(2.87 * k + i * 2.19)
          const goal = polar(
            angle,
            0.142 + 0.032 * k + 0.021 * Math.sin(3.19 * i + k),
            0.062 + 0.032 * Math.sin(2.74 * k + i * 1.53),
          )
          spray(anchor, goal, 1237 + i * 5 + k, true)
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
            Math.max(
              0.046,
              height +
                0.145 * Math.sin(angle) +
                (level === 0 ? 0.045 * Math.cos(2.91 * a + 0.6 * k) : 0),
            ),
            0.019 * Math.cos(3.51 * index),
          )
          // Spread the seven tips over four points on this woody fork.
          const bud = fork.clone().lerp(root, ((low ? 0.28 : 0.14) * ((k + j) % 4)) / 3)
          spray(bud, point, index)
        }
      }
    }
  }
  const g = finish()
  // The six-sided graft reuses a generic trunk profile, whose first
  // ring is shaded for burial in soil. Here the ring meets living bark.
  const { color } = g.attributes
  for (let i = 0; i < collarEnd; i++) {
    const c = Math.max(0.6, color.getX(i))
    color.setXYZ(i, c, c, c)
  }
  g.boundingBox!.expandByScalar(0.02)
  g.boundingSphere!.radius += 0.02
  return g
}

function stock() {
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // Taper the stock over the last part of the collar. Both open sleeves
  // overlap, with their rims inside the opposing surface.
  wood(
    [
      p(0, 0, 0),
      p(0, 0.062, 0),
      p(0.009, 0.249, 0.004),
      p(0.008, 0.54, -0.005),
      p(-0.004, 0.82, -0.002),
      p(0, 0.972, 0),
      p(0, 1, 0),
    ],
    [0.039, 0.026, 0.023, 0.021, 0.019, 0.0175, 0.0078],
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
  // RGB is grey before the per-instance tint. Replace three half floats
  // with four normalized bytes including local light access. All of the
  // standards share this buffer, even across different pots and scales.
  const color = crown.getAttribute('color')
  const access = atob(sky.exposure)
  if (color.count !== access.length) throw Error('Rebake the clipped crown with node tools/crownSky.mjs')
  const packed = new Uint8Array(color.count * 4)
  for (let i = 0; i < color.count; i++) {
    const tone = Math.round(255 * color.getX(i))
    packed.fill(tone, 4 * i, 4 * i + 3)
    packed[4 * i + 3] = access.charCodeAt(i)
  }
  crown.setAttribute('color', new T.Uint8BufferAttribute(packed, 4, true))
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

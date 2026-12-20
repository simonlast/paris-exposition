import { britishArms } from './britishArms.ts'
import { beam, both, box, drum, group, oval, trim } from './kit.ts'
import type { Place } from './model.ts'
import { britishPots, sites, chairs, lampSite, mastSite, type Vessel } from './britainGarden.ts'
export { britishTrees } from './britainGarden.ts'
import * as T from 'three'

// Easton & Robertson, Architects' Journal, 20 Aug 1924 pp. 266 and 269.
// Use the competition plan for the broad hall and narrower gallery. A45534
// and A45536 supersede the competition rendering for the entrance itself.
const plaster = 0xf2e9d9,
  bronze = 0x70553d,
  gilt = 0xc19a60,
  base = 0xded4c2,
  lead = 0x3a3735

// Local +z faces out of the entrance. The arch is elliptical on the plates.
function arch(rx: number, ry: number, spring: number, z: number, w: number, depth: number, c: number) {
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 24,
      b = (Math.PI * (i + 1)) / 24
    beam(
      rx * Math.cos(a),
      spring + ry * Math.sin(a),
      z,
      rx * Math.cos(b),
      spring + ry * Math.sin(b),
      z,
      depth,
      w,
      c,
    )
  }
}

function height(w: number, vessel: Vessel) {
  return w * (vessel === 'crate' ? 0.82 : 0.94)
}

// The front plate distinguishes thin wire backs and crossed folding chairs.
// The following positions use the chairs visible clear of their neighbours.
function seats() {
  function chair(x: number, z: number, angle: number, folding: boolean) {
    const c = folding ? 0x846545 : 0x47423b
    group(x, 0, z, angle, () => {
      for (const s of both) {
        const a = s * 0.193
        beam(a, 0, 0.213, a, folding ? 0.803 : 0.56, folding ? -0.27 : 0.185, 0.016, 0.015, c)
        if (folding) beam(a, 0, -0.212, a, 0.434, 0.182, 0.015, 0.016, c)
        else {
          beam(a, 0, -0.2, a, 0.775, -0.212, 0.016, 0.015, c)
          beam(a, 0.56, 0.185, a, 0.59, -0.213, 0.016, 0.014, c)
          beam(a, 0.777, -0.214, a * 0.819, 0.815, -0.238, 0.016, 0.015, c)
        }
      }
      if (folding) {
        for (const y of [0.736, 0.802]) box(0, y, -0.256, 0.391, 0.047, 0.021, c)
      } else {
        beam(-0.164, 0.815, -0.241, 0.164, 0.815, -0.241, 0.016, 0.015, c)
        beam(-0.192, 0.75, -0.215, 0.192, 0.75, -0.215, 0.016, 0.015, c)
        for (let i = -2; i <= 2; i++)
          beam(i * 0.055, 0.427, -0.18, i * 0.067, 0.755, -0.22, 0.011, 0.012, c)
      }
      for (let i = 0; i < 6; i++) box(0, 0.424, -0.174 + 0.07 * i, 0.406, 0.019, 0.058, c)
    })
  }
  for (const [x, z, b, f] of chairs) chair(x, z, b, Boolean(f))
}

// Frontal A45534 and oblique A45536. The two opposed pendants are at
// different heights. Estimate pavement positions from the verge endpoints.
function verge() {
  group(lampSite.x, 0, lampSite.z, 0, () => {
    box(-0.74, 0, 0, 2.91, 0.121, 1.51, base)
    drum(0, 0.119, 0, 0.288, 8.14, base, 4, 0.49)
    drum(0, 8.259, 0, 0.069, 1.361, 0x615441, 8)
    drum(0, 8.851, 0, 0.141, 0.039, 0xb1a282, 10)
    oval(0, 9.451, 0, 0.18, 0.18, 0.18, 0xcebd96)
    for (const side of both) {
      const top = side < 0 ? 9.75 : 9.07
      for (let j = 0; j < 9; j++) {
        const part = (n: number) => [
          side * 0.461 * (0.5 - 0.5 * Math.cos((n * Math.PI) / 9)),
          top - 0.458 + 0.408 * Math.sin((n * Math.PI) / 9),
        ]
        const [x, y] = part(j),
          [u, v] = part(j + 1)
        beam(x, y, 0, u, v, 0, 0.048, 0.05, 0x6d624e)
      }
      const x = side * 0.461,
        y = top - 0.601
      drum(x, y - 0.39, 0, 0.015, 0.553, bronze, 6)
      drum(x, y - 0.715, 0, 0.224, 0.145, 0x574536, 10, 0.582)
      drum(x, y - 0.57, 0, 0.13, 0.201, 0x756046, 10)
      drum(x, y - 0.376, 0, 0.157, 0.075, 0x5f4d38, 10, 0.43)
      oval(x, y - 1.052, 0, 0.344, 0.399, 0.344, 0xe3d5bd)
    }
  })
  group(mastSite.x, 0, mastSite.z, 0, () => {
    box(1.04, 0, 0, 5.12, 0.165, 2.26, base)
    drum(0, 0.165, 0, 0.219, 0.315, lead, 12)
    drum(0, 0.48, 0, 0.161, 17.58, 0x68584f, 12, 0.583)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      drum(0.166 * Math.sin(a), 0.48, 0.166 * Math.cos(a), 0.026, 2.041, 0xaf8952, 6)
    }
  })
}
function upperTrim() {
  for (const s of both) {
    // Arch, lower swag and pendant return continuously around the corner.
    const sample = (v: number) => {
      const d = v * (2.2 + 0.65 * Math.PI + 7.4)
      const a = Math.max(0, Math.min(Math.PI / 2, (d - 2.2) / 1.3))
      const x = Math.min(6.2, 4 + d) + 1.315 * Math.sin(a)
      const z = -3.1 + 1.315 * Math.cos(a) - Math.max(0, d - 2.2 - 0.65 * Math.PI)
      return [s * x, z, a]
    }
    for (let j = 0; j < 13; j++) {
      for (let k = 0; k < 7; k++) {
        const [x, z] = sample((j + k / 7) / 13),
          [u, v] = sample((j + (k + 1) / 7) / 13)
        const y = (n: number) => 11.167 + 0.306 * Math.sin((Math.PI * n) / 7)
        beam(x, y(k), z, u, y(k + 1), v, 0.019, 0.024, bronze)
        const h = (n: number) => 11.058 - 0.102 * Math.sin((Math.PI * n) / 7)
        beam(x, h(k), z, u, h(k + 1), v, 0.017, 0.019, 0xa88e62)
      }
      for (let k = 0; k < 7; k++) {
        if (j >= 6 && j < 12) continue
        const [x, z, da] = sample((j + k / 7) / 13),
          [u, v, db] = sample((j + (k + 1) / 7) / 13)
        const h = (n: number) => 1.046 + 0.088 * (1 - n / 7) ** 5 + 0.061 * (n / 7) ** 3
        beam(
          x + s * 0.041 * Math.sin(da),
          h(k),
          z + 0.041 * Math.cos(da),
          u + s * 0.041 * Math.sin(db),
          h(k + 1),
          v + 0.041 * Math.cos(db),
          0.023,
          0.033,
          0x544d45,
        )
      }
      const [q, r] = sample(j / 13)
      beam(q, 11.061, r, q, 10.781, r, 0.025, 0.023, bronze)
      const [x, z, a] = sample((j + 0.5) / 13)
      group(x, 0, z, (-s * a * 180) / Math.PI, () => {
        for (const n of both) box(n * 0.104, 11.29, 0, 0.137, 0.115, 0.031, 0xc9b187, 0, 0, Math.PI / 4)
        box(0, 11.22, 0, 0.154, 0.157, 0.031, 0xc9b187, 0, 0, Math.PI / 4)
      })
    }
  }
}

function standards() {
  for (const [x, z, top, w, vessel] of sites) {
    const h = height(w, vessel)
    const floor = vessel === 'sill' ? 1 : 0
    const depth = vessel === 'blue' ? 0.858 : vessel === 'sill' ? 0.436 : 0.5
    group(x, floor, z, vessel === 'crate' ? 35 : 0, () => {
      if (vessel === 'blue') {
        box(0, 0, 0, 0.54, 0.37, 0.54, base)
        drum(0, 0.37, 0, 0.32, 0.05, 0x506065, 8)
        drum(0, 0.42, 0, 0.36, 0.37, 0x758c9c, 8, 1.1)
        drum(0, 0.455, 0, 0.376, 0.046, 0x617784, 8)
        drum(0, 0.753, 0, 0.402, 0.037, 0x627e90, 8)
        drum(0, 0.79, 0, 0.401, 0.068, 0x9aaeb6, 8)
        for (let i = 0; i < 8; i++) {
          group(0, 0, 0, i * 45, () => {
            box(0, 0.509, 0.351, 0.237, 0.212, 0.017, 0x829daa, 0, 0.083)
            box(0, 0.561, 0.361, 0.073, 0.084, 0.012, 0x9bb2bb, 0, 0.083, Math.PI / 4)
          })
        }
        drum(0, 0.835, 0, 0.359, 0.025, 0x372b22, 8)
      } else if (vessel === 'sill') {
        drum(0, 0, 0, 0.264, 0.376, 0x655a50, 4, 1.3)
        drum(0, 0.376, 0, 0.371, 0.06, 0x9a8b70, 4)
        drum(0, 0.412, 0, 0.308, 0.03, 0x382d24, 4)
      } else {
        box(0, 0.046, 0, 0.495, 0.426, 0.495, 0xba9d69)
        box(0, 0.452, 0, 0.528, 0.048, 0.528, 0x8b764d)
        box(0, 0.476, 0, 0.442, 0.03, 0.442, 0x382d24)
        for (const side of [0, 90, 180, 270]) {
          group(0, 0, 0, side, () => {
            box(0.232, 0, 0.232, 0.048, 0.5, 0.048, 0x8d7d5b)
            box(0, 0.234, 0.25, 0.132, 0.13, 0.016, 0x544e47)
            for (const sign of both) box(0.042 * sign, 0.274, 0.264, 0.018, 0.066, 0.026, 0xb3a689)
            box(0, 0.26, 0.275, 0.101, 0.021, 0.017, 0xc9bc9d)
          })
        }
      }
      drum(0, depth, 0, 0.032 * w, top - floor - h * 0.46 - depth, 0x4e3823, 7, 0.76)
    })
  }
}

// Fixed sprays on a rounded dome, with a steep side down to the clipped
// underside. One shared crown and the same leaf material as the avenue.
function clippedCrown() {
  const xyz: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    bend: number[] = [],
    index: number[] = []
  const up = new T.Vector3(0, 1, 0)
  const count = 219
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996
    const t = (i + 0.5) / count
    const b = t * 2.06 - 0.52
    const side = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const radial = 0.417 * Math.cos(Math.max(b, 0)) + 0.014 * Math.sin(8.32 * i)
    const center = side.clone().multiplyScalar(radial)
    center.y = b < 0 ? 0.37 + b * 0.525 : 0.37 + 0.542 * Math.sin(b)
    const n = side.clone().multiplyScalar(Math.cos(b)).addScaledVector(up, Math.sin(b))
    const across = new T.Vector3().crossVectors(side, up).applyAxisAngle(n, 1.53 * i)
    const along = new T.Vector3()
      .crossVectors(across, n)
      .applyAxisAngle(across, 0.78 * Math.cos(0.57 * i))
    const r = 0.114 + 0.027 * Math.sin(2.94 * i)
    const k = xyz.length / 3
    for (const j of both)
      for (const s of both) {
        const tip = center
          .clone()
          .addScaledVector(across, r * s)
          .addScaledVector(along, r * j)
        const light = 0.62 + 0.23 * Math.sin(i * 4.63) + 0.4 * tip.y
        xyz.push(tip.x, tip.y, tip.z)
        normal.push(n.x, n.y, n.z)
        color.push(light, light, light)
        uv.push((i % 4 === 0 ? 0.25 : 0.75) + s * 0.244, 0.75 + j * 0.244)
        bend.push(0, 0, 0, j === 1 ? 0.1 : 0)
      }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', xyz, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['color', color, 3],
    ['bend', bend, 4],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  g.computeBoundingSphere()
  g.boundingSphere!.radius += 0.02
  return g
}

export function britishPlanting(scene: T.Scene, material: T.MeshStandardMaterial) {
  const mesh = new T.InstancedMesh(clippedCrown(), material, sites.length)
  sites.forEach(([, , top, w, vessel], i) => {
    const { x, z } = britishPots[i]
    const h = height(w, vessel)
    const matrix = new T.Matrix4()
      .makeRotationY(2.72 * i + 1.67045)
      .scale(new T.Vector3(w, h, w))
      .setPosition(x, top - h, z)
    mesh.setMatrixAt(i, matrix)
  })
  mesh.castShadow = mesh.receiveShadow = true
  mesh.renderOrder = 1
  mesh.userData.customFinish = true
  mesh.name = 'Britain · clipped standards'
  scene.add(mesh)
}

function fanlight() {
  // The serrated sunburst above the canopy and the narrower zigzags down its jambs.
  const ray = (i: number) => {
    const a = (i * Math.PI) / 32
    const r = i % 2 === 0 ? 1.67 : 1.32
    return [r * Math.cos(a), 6.52 + (r + 0.46) * Math.sin(a)]
  }
  for (let i = 0; i < 32; i++) {
    const [x, y] = ray(i),
      [u, v] = ray(i + 1)
    beam(x, y, -1.71, u, v, -1.71, 0.067, 0.051, gilt)
  }
  arch(1.79, 2.31, 6.52, -1.74, 0.082, 0.08, bronze)
  for (const s of both) {
    for (let i = 0; i < 18; i++) {
      const y = 1 + i * 0.288
      const zig = i % 2 === 0 ? 0.095 : -0.095
      beam(s * (1.62 + zig), y, -1.71, s * (1.62 - zig), y + 0.288, -1.71, 0.067, 0.056, gilt)
    }
    box(1.79 * s, 1, -1.74, 0.08, 5.52, 0.08, bronze)
  }
  // Open door, with the visible left leaf folded into the entrance.
  box(-0.84, 1, -1.69, 0.36, 5.12, 0.09, 0x62492e)
  for (let i = 0; i < 5; i++) box(-0.84, 1.16 + i, -1.625, 0.25, 0.74, 0.06, 0x493020)
}

function entrance() {
  britishArms()
  // Five steps run back into the reveal up to the door sill.
  for (let i = 0; i < 5; i++)
    box(0, 0, (-0.05 - 0.35 * i) / 2, 5.7 - 0.25 * i, (i + 1) * 0.2, 3.55 - 0.35 * i, base)
  for (const s of both) {
    box(3.155 * s, 0, -0.9, 1.69, 12.47, 1.8, plaster)
    box(3.155 * s, 0, -0.9, 1.7, 1, 1.84, base)
    box(2.325 * s, 1, -0.9, 0.048, 5.86, 1.8, 0xc3aa84)
    // Tapered, tiered sconces and the narrow ribs at each return.
    const x = s * 2.95
    for (const k of [-1, 0, 1]) box(x + k * 0.146, 1, 0.042, 0.026, 3.12, 0.074, bronze)
    for (let j = 0; j < 6; j++) box(x, 2.66 + j * 0.244, 0.14, 0.66 - j * 0.054, 0.061, 0.33, bronze)
    box(x, 2.72, 0.08, 0.32, 1.2, 0.17, gilt)
    oval(x, 4.08, 0.055, 0.17, 0.22, 0.12, bronze)
    for (let i = 0; i < 4; i++) box(4 * s, 1, -0.075 - i * 0.47, 0.14, 11.47, 0.155, plaster, 45)
  }

  // A recessed, open arch. Narrow vertical spandrel sections stop above
  // the curved soffit, which returns all the way to the inner screen.
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * i) / 48,
      b = (Math.PI * (i + 1)) / 48
    const l = 2.31 * Math.cos(b),
      r = 2.31 * Math.cos(a)
    const y = 6.86 + 2.82 * Math.max(Math.sin(a), Math.sin(b))
    box((l + r) / 2, y, -0.9, r - l, 12.47 - y, 1.8, plaster)
  }
  arch(2.39, 2.9, 6.86, -0.9, 0.16, 1.796, plaster)
  arch(2.31, 2.82, 6.86, -0.9, 0.052, 1.799, 0xc3aa84)
  arch(2.36, 2.87, 6.86, 0, 0.08, 0.12, base)
  for (const i of [-1, 0, 1]) {
    const a = i * 0.71
    oval(2.27 * Math.sin(a), 6.86 + 2.78 * Math.cos(a) - 0.055, -0.9, 0.55, 0.11, 0.56, bronze, -a)
    oval(2.24 * Math.sin(a), 6.86 + 2.745 * Math.cos(a) - 0.049, -0.9, 0.45, 0.098, 0.46, base, -a)
  }
  // Recessed diamond fanlight above the open double doors.
  fanlight()
  box(0, 1, -1.78, 2.1, 5.12, 0.06, 0x211e21)
  box(0, 6.12, -1.78, 2.12, 0.42, 0.066, lead)
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * 0.12
    box(x, 6.52, -1.78, 0.12, 1.55 * Math.sqrt(1 - (x / 1.08) ** 2), 0.067, lead)
  }
  arch(1.1, 1.55, 6.52, -1.69, 0.128, 0.18, base)
  for (const s of both) {
    box(s * 1.08, 1, -1.68, 0.115, 5.18, 0.18, gilt)
    box(s * 1.38, 1, -1.7, 0.065, 5.18, 0.15, bronze)
    beam(0, 6.54, -1.56, 1.76 * s, 6.18, -1.56, 0.46, 0.12, base)
    for (let i = -4; i <= 4; i++) {
      // Clip each glazing bar to the half-ellipse and the sill.
      const x0 = 0.33 * i,
        slope = 0.6 * s
      const A = (slope / 1.08) ** 2 + 1 / 1.55 ** 2,
        B = (2 * slope * x0) / 1.08 ** 2,
        C = (x0 / 1.08) ** 2 - 1
      const discriminant = B * B - 4 * A * C
      if (discriminant < 0) continue
      const root = Math.sqrt(discriminant)
      const lo = Math.max(0, (-B - root) / (2 * A)),
        hi = (-B + root) / (2 * A)
      if (hi > lo)
        beam(x0 + slope * lo, 6.52 + lo, -1.71, x0 + slope * hi, 6.52 + hi, -1.71, 0.032, 0.035, trim)
    }
    for (let i = 0; i < 4; i++) {
      const y = 1.57 + i * 1.43
      oval(2.29 * s, y, -0.9, 0.054, 0.67, 0.5, bronze)
      oval(2.264 * s, y + 0.057, -0.9, 0.046, 0.556, 0.414, base)
    }
  }
  // The stepped crown is a series of folded fins, with the lower pairs
  // wrapping around the two sides in A45536.
  box(0, 12.39, -0.87, 8.25, 0.12, 1.95, bronze)
  for (let i = -10; i <= 10; i++) {
    const h = 1.04 - 0.46 * (i / 10) ** 4
    box(i * 0.38, 12.51, -0.134, 0.27, h, 0.27, gilt, 45)
  }
  for (const s of both) {
    for (let i = 1; i <= 3; i++) box(s * 3.865, 12.51, -0.134 - i * 0.452, 0.28, 0.62, 0.28, gilt, 45)
    for (let j = 0; j < 3; j++) {
      const x = (3.61 + j * 0.175) * s
      box(x, 10.35 - j * 0.105, 0.02, 0.024, 2.05 + j * 0.105, 0.044, bronze)
    }
  }
}

function hall() {
  // Rounded shoulders of the 15 by 10 metre entrance hall.
  for (const [y, h, r, c] of [
    [0, 1, 1.34, base],
    [1, 10.49, 1.3, plaster],
    [11.49, 0.13, 1.39, trim],
  ]) {
    box(0, y, -6.8, 12.4, h, 7.4 + 2 * r, c)
    box(0, y, -6.8, 12.4 + 2 * r, h, 7.4, c)
    for (const s of both) for (const t of both) drum(s * 6.2, y, -6.8 + t * 3.7, r, h, c, 24)
  }
  // River-facing ceramic fountain niche, A46152S. Figure not yet modeled.
  group(-7.5, 0, -7, 90, () => {
    oval(0, 4.2, 0.035, 3.66, 4.72, 0.08, 0x334257)
    box(0, 1, 0.11, 2.92, 5.58, 0.075, 0xb8925d)
    oval(0, 4.75, 0.1, 2.92, 3.7, 0.088, 0xb8925d)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.2
      const rise = Math.sqrt(1 - (x / 1.46) ** 2)
      box(x, 1, 0.15, 0.034, 5.5 + 1.36 * rise, 0.04, bronze)
      box(x, 7.15 + 1.36 * (rise - 1), 0.15, 0.034, 0.34, 0.04, bronze)
    }
    arch(1.46, 1.85, 6.58, 0.16, 0.16, 0.23, base)
    arch(1.85, 2.36, 6.58, 0.11, 0.11, 0.35, base)
    for (const s of both) {
      box(s * 1.5, 1, 0.16, 0.19, 5.58, 0.24, base)
      drum(s * 2.7, 0.43, 0.33, 0.092, 15.83, bronze, 10, 0.415)
      oval(s * 2.7, 16.251, 0.33, 0.176, 0.176, 0.176, gilt)
      box(s * 2.7, 0, 0.33, 0.46, 0.55, 0.46, base)
    }
  })
}

export function britain(p: Place) {
  group(p.w / 2 - 1.75, 0, 0, -90, () => {
    const length = p.w - 1.75
    box(0, 0, -(length + 11.8) / 2, p.d, 8.85, length - 11.8, plaster)
    box(0, 8.85, -(length + 11.8) / 2, p.d + 0.22, 0.17, length - 11.8, base)
    // Only the three tall south bays seen in A45536 and A46152S.
    for (const z of [-15, -20.5, -26]) {
      box(-p.d / 2, 1.22, z, 0.12, 5.33, 2.06, lead)
      for (const i of [-1, 0, 1]) box(-p.d / 2 - 0.075, 1.22, z + i * 0.5, 0.081, 5.33, 0.056, bronze)
      box(-p.d / 2 - 0.09, 1.15, z, 0.23, 0.13, 2.27, base)
    }
    // The lantern over the concert hall, approximated from the section and A45536.
    box(0, 8.85, -36, 11.6, 3.1, 11.5, plaster)
    box(0, 11.95, -36, 5.2, 6.3, 5.2, 0x847f74)
    for (const s of both)
      for (const t of both) {
        box(2.59 * s, 11.95, -36 + 2.59 * t, 0.31, 7.24, 0.31, base)
        oval(2.59 * s, 19.19, -36 + 2.59 * t, 0.25, 0.58, 0.25, gilt)
      }
    for (const s of both) {
      for (let i = -1; i <= 1; i++) {
        box(s * 2.62, 11.95, -36 + i, 0.11, 6.3, 0.08, bronze)
        box(i, 11.95, -36 + 2.62 * s, 0.08, 6.3, 0.11, bronze)
      }
      for (let i = 1; i <= 6; i++) {
        box(s * 2.62, 11.95 + i, -36, 0.08, 0.064, 5.2, bronze)
        box(0, 11.95 + i, -36 + 2.62 * s, 5.2, 0.064, 0.08, bronze)
      }
    }
    drum(0, 18.25, -36, 3.68, 4.1, 0x807768, 4, 0.18)
    drum(0, 22.35, -36, 0.1, 1.37, bronze)
    for (const z of [-4.3, -9.7]) {
      drum(7.83, 0, z, 0.089, 16.26, bronze, 10, 0.415)
      oval(7.83, 16.251, z, 0.176, 0.176, 0.176, gilt)
    }
    hall()
    entrance()
    verge()
    upperTrim()
    standards()
    seats()
  })
}

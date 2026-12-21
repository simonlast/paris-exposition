import * as T from 'three'
import { box, drum, group, relief } from './kit.ts'
import { plots, spires, tubs, freestanding, paired } from './lambertSites.ts'
const turf = 0.137,
  cap = 0.152,
  soil = 0.416
const cream = 0xe5dbbf,
  ochre = 0xb37f5e,
  grass = 0x939652
const turn = 2 * Math.PI
// An axial profile, with alternate folds at the creases of the buds.
// Positive radius is outside. Returning to the axis closes each end.
function lobes(profile: number[][], n: number) {
  const positions: number[] = [],
    indices: number[] = []
  let k = 0
  for (const [i, [y, r, recess = 0]] of profile.entries()) {
    for (let j = 0; j < (r === 0 ? 1 : n); j++) {
      const a = (turn * j) / n,
        reach = r - (j % 4 === 0 ? recess : j % 2 ? recess * 0.1 : 0)
      positions.push(Math.sin(a) * reach, y, Math.cos(a) * reach)
    }
    if (i) {
      const prev = profile[i - 1][1] === 0 ? 1 : n
      for (let j = 0; j < n; j++) {
        const j1 = (j + 1) % n
        if (prev === 1) indices.push(k - 1, k + j1, k + j)
        else if (!r) indices.push(k - n + j, k - n + j1, k)
        else indices.push(k - n + j, k - n + j1, k + j, k + j, k - n + j1, k + j1)
      }
    }
    k += r === 0 ? 1 : n
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.computeVertexNormals()
  return g
}
function bud() {
  return lobes(
    [
      [0, 0],
      [0, 0.126],
      [0.13, 0.179, 0.041],
      [0.52, 0.278, 0.081],
      [0.746, 0.285, 0.093],
      [0.96, 0.222, 0.085],
      [1.07, 0.142, 0.065],
      [1.214, 0],
    ],
    32,
  )
}

// A pair of scallops follows each side, with their upper ends
// returned into the square shaft. Share a continuous folded section.
function swags() {
  const xyz: number[] = [],
    idx: number[] = []
  for (const [y, dip, depth] of [
    [6.37, 0.745, 0.254],
    [5.707, 0.824, 0.254],
  ]) {
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        a = Math.atan2(dip * (2 * t - 1), 0.49 * Math.sqrt(t * (1 - t)))
      for (let k = 0; k < 4; k++) {
        const w = 0.024 * Math.cos((turn * k) / 4)
        const i = xyz.length / 3,
          q = k < 3 ? i + 1 : i - 3
        xyz.push(
          0.49 * (t - 0.5) - w * Math.sin(a),
          y - dip * Math.sqrt(4 * t * (1 - t)) + w * Math.cos(a),
          depth + 0.106 * Math.sin(Math.PI * t) + 0.019 * Math.sin((turn * k) / 4),
        )
        if (j > 0) idx.push(i - 4, q - 4, i, i, q - 4, q)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.computeVertexNormals()
  return g
}
// Flat panels retain the light break at each corner of the tapered shaft.
function shaft() {
  const g = new T.BoxGeometry(0.712, 1, 0.712)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5,
      width = y === 0 ? 1 : 0.809
    p.setXYZ(i, p.getX(i) * width, y, p.getZ(i) * width)
  }
  g.computeVertexNormals()
  return g
}
function beacon(h: number) {
  const drop = 7.664 - h
  const copper = 0x856045
  box(0, turf - 0.003, 0, 0.913, 0.311, 0.904, 0x765945)
  relief('lambert-shaft', shaft, 0, 0.43, 0, 1, 4.97 - drop, 1, ochre)
  box(0, 5.398 - drop, 0, 0.554, 1.031, 0.554, cream)
  drum(0, 6.417 - drop, 0, 0.237, 0.083, copper, 8)
  relief('lambert-bud', bud, 0, 6.45 - drop, 0, 1, 1, 1, 0xded3b7)
  for (let i = 0; i < 8; i++) {
    const a = (turn * i) / 8
    drum(Math.cos(a) * 0.221, 6.422 - drop, Math.sin(a) * 0.221, 0.069, 0.151, 0xac8058, 8)
  }
  for (let i = 0; i < 4; i++) relief('lambert-swags', swags, 0, -drop, 0, 1, 1, 1, copper, 90 * i)
}

// A47096S. A recessed soil pan and the cream hairline on a scalloped
// terracotta cover. The number of hidden teeth follows the visible pitch.
function skirt() {
  const xyz: number[] = [],
    idx: number[] = []
  const n = 56
  for (let j = 0; j < n; j++) {
    const a = (turn * j) / n
    const h = j % 4 === 0 ? 0.033 : 0.177
    for (const y of [h, 0.279]) xyz.push(0.876 * Math.sin(a), y, 0.876 * Math.cos(a))
    const k = j * 2,
      q = (k + 2) % (2 * n)
    idx.push(k, q, k + 1, q, q + 1, k + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.computeVertexNormals()
  return geo
}
function tub() {
  drum(0, turf - 0.002, 0, 0.87, soil - turf + 0.002, 0x544238, 28)
  relief('lambert-cover', skirt, 0, turf - 0.009, 0, 1, 1, 1, cream)
  relief('lambert-cover', skirt, 0, turf + 0.002, 0, 1.004, 1, 1.004, ochre)
}

// The seven pale rosettes sit in front of a stepped grid, with the
// outer petals partly masking the lattice. Their hidden backs are plain.
function rosette() {
  const xyz: number[] = [],
    idx: number[] = [],
    n = 48
  for (let i = 0; i < n; i++) {
    const a = (i * turn) / n
    const fold = 1 - Math.cos(12 * a),
      centre = 1 - Math.cos(6 * a)
    const points = [
      [0.39 - 0.018 * fold, -0.075],
      [0.415 - 0.021 * fold, 0.026],
      [0.345, 0.095 - 0.038 * fold],
      [0.262, 0.038 - 0.009 * fold],
      [0.249 - 0.022 * centre, 0.084],
      [0.174, 0.14 - 0.033 * centre],
      [0.086, 0.105],
      [0.068, 0.161],
    ]
    const s = points.length
    for (const [k, [r, d]] of points.entries()) {
      xyz.push(Math.sin(a) * r, Math.cos(a) * r, d)
      if (k) {
        const j = s * i + k,
          q = (j + s) % (n * s)
        idx.push(j - 1, q - 1, j, q - 1, q, j)
      }
    }
  }
  const k = xyz.length / 3
  xyz.push(0, 0, 0.184, 0, 0, -0.075)
  for (let i = 0; i < n; i++) {
    const j = i * 8,
      q = (j + 8) % k
    idx.push(j + 7, q + 7, k, j, k + 1, q)
  }
  const g = new T.BufferGeometry()
  g.setIndex(idx.reverse())
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.computeVertexNormals()
  return g
}
function screen() {
  const z = 139.12,
    start = 21.09,
    step = 0.96
  for (const x of [start, start + step * 7]) box(x, turf - 0.002, z, 0.136, 1.776, 0.18, ochre)
  for (let i = 0; i < 29; i++) box(start + (i * step) / 4, turf + 0.167, z, 0.061, 1.524, 0.079, cream)
  for (let i = 0; i < 5; i++)
    box(start + step * 3.5, turf + 0.16 + i * 0.381, z, step * 7, 0.092, 0.121, cream)
  for (let i = 0; i < 7; i++)
    relief('lambert-bloom', rosette, start + (i + 0.5) * step, 1.093, z + 0.091, 0.99, 1, 1, cream)
}

// A47096S places a row of small pale pots above the dark foot.
// Continue the visible shelf around the exposed corner only.
const cups = [
  [-0.502, -0.262],
  [-0.502, 0],
  [-0.502, 0.262],
  [-0.502, 0.524],
  [-0.24, 0.524],
  [0.022, 0.524],
  [0.284, 0.524],
]
// The pot feet must clear the top of the plinth, even on the inside of the turn.
const shelf = turf + 0.311,
  cupTop = shelf + 0.224
export function lambert() {
  for (const { west, east, north, south } of plots) {
    const w = east - west,
      d = south - north,
      x = (west + east) / 2,
      z = (north + south) / 2
    box(x, -0.018, z, w - 0.382, turf + 0.018, d - 0.382, grass)
    for (const sign of [-1, 1]) {
      box(x + sign * (w / 2 - 0.096), -0.015, z, 0.193, cap + 0.015, d, cream)
      box(x, -0.015, z + sign * (d / 2 - 0.096), w - 0.384, cap + 0.013, 0.193, cream)
    }
  }
  for (const [x, z] of tubs) group(x, 0, z, 0, tub)
  for (const [i, z] of spires.entries())
    group(i === 0 ? freestanding : paired, 0, z, 0, () => beacon(i === 0 ? 7.54 : 7.1))
  group(freestanding, 0, spires[0], 0, () => {
    box(-0.495, shelf - 0.04, 0.015, 0.153, 0.04, 0.82, 0x765945)
    box(-0.067, shelf - 0.042, 0.504, 1.013, 0.042, 0.146, 0x765945)
    for (const [x, z] of cups) drum(x, shelf - 0.002, z, 0.091, 0.226, 0xe8d4a2, 8, 1.32)
  })
  screen()
}

// Reuse the planting atlas and wind. Root each tuft at its own soil
// level. A narrow stem and shallow petal cup sample the opaque quadrant.
function sprig(flowers: boolean) {
  const pos: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    bend: number[] = [],
    index: number[] = []
  const n = new T.Vector3()
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      u = Math.sin(a),
      v = Math.cos(a),
      trailing = j % 4 === 0
    const r = trailing ? 0.318 : 0.12 + 0.09 * Math.sin(3.4 * j)
    const h = trailing ? (flowers ? -0.042 : 0.025) : 0.258 + 0.068 * Math.cos(4.3 * j)
    const k = pos.length / 3
    for (const t of trailing ? [0, 0.56, 1] : [0, 1]) {
      const reach = r * t,
        width = 0.177 + 0.048 * Math.sin(4.8 * j)
      for (const b of [-1, 1]) {
        pos.push(
          u * reach + b * v * width,
          h * t + 0.084 * Math.sin(Math.PI * t) - 0.025 * (1 - t),
          v * reach - b * u * width,
        )
        const c = 0.69 + 0.75 * t + 0.32 * Math.cos(j * 4.6)
        color.push(c * 1.04, c, c * 0.86)
        n.set(u + 0.3 * v * b, 0.4 + 0.75 * t, v - 0.3 * u * b).normalize()
        normal.push(n.x, n.y, n.z)
        uv.push((j % 3 ? 0.75 : 0.25) + b * 0.244, 0.506 + t * 0.488)
        bend.push(0, 0, 0, 0.09 * t)
      }
    }
    for (let i = k; i < k + (trailing ? 4 : 2); i += 2) index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  if (flowers)
    for (let j = 0; j < 3; j++) {
      const a = j * 2.095,
        u = Math.sin(a),
        v = Math.cos(a)
      const x = 0.142 * u,
        y = j === 2 ? 0.182 : 0.287 + 0.059 * Math.cos(4.01 * j),
        z = 0.142 * v,
        k = pos.length / 3
      for (const t of [0, 1])
        for (const b of [-1, 1]) {
          pos.push(x * t + b * v * 0.002, t * y - 0.021 * (1 - t), z * t - b * u * 0.002)
          normal.push(u, 0.2, v)
          bend.push(0, 0, 0, 0.089 * t)
          color.push(0.88, 1.56, 0.38)
          uv.push(0.75 + b * 0.003, 0.25)
        }
      index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      pos.push(x, y, z)
      normal.push(0.54 * u, 0.84, 0.54 * v)
      color.push(4.3, 2, 0.43)
      uv.push(0.75, 0.25)
      bend.push(0, 0, 0, 0.089)
      for (let i = 0; i < 10; i++) {
        const t = (i * turn) / 10,
          r = i % 2 ? 0.041 : 0.026,
          dx = r * Math.cos(t),
          dy = r * Math.sin(t),
          h = i % 2 ? 0.016 : 0.007
        pos.push(
          x + dx * v + u * (0.53 * dy + 0.85 * h),
          y + 0.53 * h - 0.85 * dy,
          z - dx * u + v * (0.53 * dy + 0.85 * h),
        )
        n.set(0.85 * u - dx * v * 7, 0.53 + dy * 5, 0.85 * v + dx * u * 7).normalize()
        normal.push(n.x, n.y, n.z)
        color.push(7.49, 7.96, 10.6)
        uv.push(0.75 + 0.06 * dx, 0.25 + 0.06 * dy)
        bend.push(0, 0, 0, 0.089)
        index.push(k + 4, k + 5 + ((i + 1) % 10), k + 5 + i)
      }
    }
  const g = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['color', color, 3],
    ['bend', bend, 4],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(data, size))
  return g.setIndex(index)
}
export function lambertPlanting(scene: T.Scene, material: T.MeshStandardMaterial) {
  type Tuft = [x: number, y: number, z: number, w: number, h: number]
  const creamBeds: Tuft[] = [],
    goldBeds: Tuft[] = [],
    leaf: Tuft[] = []
  function add(positions: Tuft[], name: string, flowers: boolean) {
    const mesh = new T.InstancedMesh(sprig(flowers), material, positions.length)
    const m = new T.Matrix4(),
      s = new T.Vector3(),
      tone = new T.Color()
    for (const [i, [x, y, z, w, h]] of positions.entries()) {
      const colour = flowers ? (i < creamBeds.length ? 0xfcf7ff : 0xffc670) : 0xb0a78f
      m.makeRotationY(i * 2.4 + x)
        .scale(s.set(w, h, w))
        .setPosition(x, y, z)
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, tone.setHex(colour).multiplyScalar(0.91 + 0.22 * Math.cos(i * 12.1)))
    }
    mesh.name = 'Lambert · ' + name
    mesh.castShadow = mesh.receiveShadow = mesh.userData.customFinish = true
    mesh.renderOrder = 1
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius += 0.01
    scene.add(mesh)
  }
  for (const [x, z] of tubs) {
    for (let i = 0; i < 37; i++) {
      const t = Math.sqrt((i + 0.5) / 37),
        r = 0.812 * t
      creamBeds.push([
        x + Math.cos(i * 2.4) * r,
        soil,
        z + Math.sin(i * 2.4) * r,
        1 + 0.17 * Math.sin(5 * i),
        1.63 - 0.53 * t + 0.16 * Math.cos(3.3 * i),
      ])
    }
  }
  for (const [x, z] of cups) creamBeds.push([freestanding + x, cupTop, spires[0] + z, 0.56, 0.61])
  // A45593S shows a dense yellow ribbon, taller sparse heads on the left
  // and an uninterrupted green strip between the two.
  for (let i = 0; i < 54; i++) {
    for (let j = 0; j < 3; j++) {
      const t = i + 27 * j
      goldBeds.push([
        17.51 + j * 0.31 + 0.119 * Math.sin(i * 1.53),
        turf,
        149.29 + 0.263 * i + 0.105 * Math.cos(t * 4),
        1.14 + 0.25 * Math.sin(1.3 * t),
        0.91 + 0.24 * Math.cos(4.71 * t),
      ])
    }
  }
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 10; j++) {
      const t = i * 9 + j
      creamBeds.push([
        11.21 + j * 0.476 + 0.078 * Math.cos(8 * t),
        turf,
        159.34 + 0.502 * i + 0.15 * Math.sin(3 * t),
        1.23 + 0.29 * Math.cos(t),
        1.37 + 0.71 * Math.cos(2.33 * t),
      ])
    }
  for (let i = 0; i < 21; i++)
    for (let j = 0; j < 3; j++) {
      const t = i + j * 23
      leaf.push([
        21.73 + i * 0.32 + 0.09 * Math.sin(t),
        turf,
        137.68 + j * 0.394 + 0.104 * Math.cos(t * 4.1),
        2.12 + 0.31 * Math.sin(t * 3),
        7.44 + 1.34 * Math.cos(t * 8) + 0.68 * Math.cos(i * 1.26),
      ])
    }
  // The dark, low planting beneath the paired shafts is clear in June.
  // Leave the end of this run out of the oblique September foreground.
  for (let i = 0; i < 41; i++)
    for (let j = 0; j < 2; j++) {
      const t = i * 2 + j
      leaf.push([
        19.48 + j * 0.32 + 0.086 * Math.cos(t * 7),
        turf,
        152.36 + i * 0.303 + 0.083 * Math.cos(t * 4.54),
        1.53 + 0.21 * Math.cos(t * 8),
        2.1 + 0.54 * Math.sin(t * 3.41),
      ])
    }
  add([...creamBeds, ...goldBeds], 'lawn and tubs', true)
  add(leaf, 'shrubbery', false)
}

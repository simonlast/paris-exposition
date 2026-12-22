import * as T from 'three'
import { box, drum, group, relief } from './kit.ts'
import { grow, pelargoniumTub, pottedPelargoniums, thicket } from './bedding.ts'
import { lawn } from './gardens.ts'
import { plots, spires, tubs, freestanding, paired } from './lambertSites.ts'
const turf = 0.137,
  cap = 0.152,
  soil = 0.416
const cream = 0xe5dbbf,
  ochre = 0xb37f5e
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
    box(x, -0.018, z, w - 0.382, turf + 0.01, d - 0.382, 0x4a452c)
    lawn(x, z, w - 0.382, d - 0.382, turf, 0.3)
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

// Read plant by plant from the two plates. Heights follow from the fitted
// cameras; species are inferred from habit, leaf and flower.
export function lambertPlanting() {
  for (const { west, east, north, south } of plots) {
    const sod: { x: number; y: number; z: number; turn: number; height: number }[] = []
    for (let x = west + 0.5; x < east - 0.4; x += 0.55)
      for (let z = north + 0.5; z < south - 0.4; z += 0.55)
        sod.push({ x, y: turf, z, turn: Math.floor(x * 7.3 + z * 3.1) * 1.571, height: 0.85 + 0.3 * Math.sin(x * 1.7 + z) })
    grow('sward', sod)
  }
  for (const [x, z] of tubs) pelargoniumTub(x, z, 0.87, { y: soil, rim: soil + 0.03 })
  pottedPelargoniums(
    cups.map(([x, z]) => ({ x: freestanding + x, y: cupTop, z: spires[0] + z, radius: 0.085 })),
    [0xd9764a, 0xe0b088, 0xc9543a],
  )
  // A47096S, behind the rosettes: airy shrubs up to 4 m, olive to the west
  // and bronze in the middle, over a dark thicket that tops the screen.
  grow('olive', [
    { x: 20.5, y: turf, z: 137.65, size: 1.05, height: 0.98, turn: 0.4 },
    { x: 21.9, y: turf, z: 137.9, size: 0.9, height: 0.74, turn: 2.1 },
    { x: 22.7, y: turf, z: 137.7, size: 0.8, height: 0.62, turn: 5.9 },
    { x: 25.9, y: turf, z: 137.95, size: 1, height: 1.02, turn: 3.9 },
    { x: 27.35, y: turf, z: 138.3, size: 0.95, height: 1.05, turn: 5.2 },
    { x: 28.6, y: turf, z: 137.9, size: 0.8, height: 0.72, turn: 1.1 },
  ])
  grow('bronze', [
    { x: 23.55, y: turf, z: 137.95, size: 0.95, height: 0.93, turn: 1.3 },
    { x: 24.75, y: turf, z: 138.2, size: 1.05, height: 1.08, turn: 4.4 },
  ])
  thicket('laurel', [21.4, 138.45], [28.9, 138.45], 12, { y: turf, size: 0.98, depth: 0.35, uneven: 0.16 })
  // Low shrubs in flower at the foot of the front shaft.
  thicket('bedding', [20.55, 138.5], [20.6, 140.95], 6, { y: turf, size: 1.05, depth: 0.25, uneven: 0.35, colours: [0xe3a27c, 0xe8d9c4, 0xd97f55] })
  thicket('privet', [28.9, 139.6], [29.3, 140.6], 3, { y: turf, size: 1.05 })
  // The ribbon runs out unevenly on both sides.
  const ribbon: { x: number; y: number; z: number; size: number; height: number; turn: number; colour: number }[] = []
  const gold = [0xe2902c, 0xe5b23c, 0xd8702a, 0xeac65a, 0xcf5a2c]
  for (let i = 0; i < 53; i++)
    for (let j = 0; j < 4; j++) {
      const t = 4 * i + j
      const wide = 1 + 0.2 * Math.sin(i * 0.61) + 0.12 * Math.sin(i * 1.7)
      const size = 0.95 + 0.25 * Math.sin(t * 2.33)
      ribbon.push({
        x: 17.82 + (j - 1.5) * 0.235 * wide + 0.07 * Math.sin(t * 5.1),
        y: turf - 0.01,
        z: 149.4 + 0.268 * i + 0.09 * Math.cos(t * 4),
        size,
        height: size * (1 + 0.22 * Math.sin(i * 0.9 + j)),
        turn: t * 2.4,
        // Drifts of orange among yellow.
        colour: gold[(Math.floor(2 + 1.6 * Math.sin(i * 0.43 + j * 0.8)) + (t % 3 === 0 ? 1 : 0)) % 5],
      })
    }
  grow('nasturtium', ribbon)
  // A45593S. Hollyhocks past their best fill the south-west corner.
  const stems: typeof ribbon = []
  const cream = [0xf3efdc, 0xefe6b8, 0xf0dccb]
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 12; j++) {
      const t = i * 12 + j
      const x = 11.05 + 0.4 * j + 0.17 * Math.sin(t * 3.7),
        z = 159.6 + 0.39 * i + 0.15 * Math.cos(t * 2.9)
      // The bed thins out towards the open lawn.
      if (x > 14.4 + 0.16 * i * (i > 8 ? 1 : 0.4) * 0.6 + 0.5 * Math.sin(i * 0.8) - 0.2 * Math.sin(t)) continue
      const size = 0.82 + 0.2 * Math.sin(t * 1.93)
      stems.push({ x, y: turf - 0.01, z, size, height: size * (0.92 + 0.22 * Math.sin(t * 0.77)), turn: t * 2.4, colour: cream[t % 3] })
    }
  grow('hollyhock', stems)
  // Small-leaved shrubs either side of the bronzes, and up to the shafts.
  thicket('privet', [19.35, 164.4], [21.0, 165.9], 8, { y: turf, size: 1.12, depth: 1.1, uneven: 0.2 })
  thicket('privet', [18.9, 151.2], [19.7, 156.4], 10, { y: turf, size: 1.1, depth: 0.7, uneven: 0.24 })
  thicket('privet', [19.75, 157], [19.9, 162.6], 9, { y: turf, size: 0.85, depth: 0.4, uneven: 0.3 })
  // Dark growth under the flower stand, with red flowers among it.
  thicket('laurel', [21.05, 156.2], [21.05, 163.4], 10, { y: turf, size: 0.42, depth: 0.4, uneven: 0.25 })
  thicket('pelargonium', [20.55, 156], [20.6, 163.4], 15, { y: turf, size: 1.35, depth: 0.5, uneven: 0.35, colours: [0xb8261d, 0xc4392a] })
  // The dense dark corner at the right edge of A47096S.
  thicket('laurel', [20.9, 149.2], [21.4, 150.9], 5, { y: turf, size: 0.5, depth: 0.5, uneven: 0.2 })
}

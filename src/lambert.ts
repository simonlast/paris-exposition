import * as T from 'three'
import { box, drum, group, relief } from './kit.ts'
import { bush, lawn, mound, petals, sow } from './gardens.ts'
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
    lawn(x, z, w - 0.382, d - 0.382, turf)
    for (const sign of [-1, 1]) {
      box(x + sign * (w / 2 - 0.096), -0.015, z, 0.193, cap + 0.015, d, cream)
      box(x, -0.015, z + sign * (d / 2 - 0.096), w - 0.384, cap + 0.013, 0.193, cream)
    }
  }
  // A raised stone walk, one metre wide, follows the west curb. The curb has
  // a lower course. Both are measured in A47096S.
  const { west, north, south } = plots[0]
  for (let z = north + 1.7, i = 0; z < south - 0.3; z += 1.9, i++) {
    const end = Math.min(z + 1.9, south)
    const tone = [0xebe5d6, 0xe3dccb, 0xe8e0cf][(i * 5) % 3]
    box(west - 0.6, -0.015, (z + end) / 2, 0.98, 0.09, end - z - 0.012, tone)
  }
  box(west - 0.06, -0.015, (north + south) / 2, 0.13, 0.13, south - north, cream)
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

// A47096S fills the tubs with pale pelargoniums. A45593S shows a dense
// yellow ribbon, sparser white heads to its west, and an uninterrupted
// green strip between the two. Shrubs screen both rows of shafts.
export function lambertPlanting() {
  // The heads stand as high again as the tub and hang to the turf on one side.
  for (const [x, z] of tubs) mound(x, z, 0.87, { y: soil, rim: soil + 0.03, rise: 0.42, drop: 0.36 })
  sow(
    'geranium',
    cups.map(([x, z]) => [freestanding + x, cupTop, spires[0] + z, 0.5, petals.pale[1]]),
  )
  const gold = [0xe0a02c, 0xd58a22, 0xe8b548]
  const ribbon: [number, number, number, number, number][] = [],
    white: [number, number, number, number][] = []
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 3; j++) {
      const t = i + 27 * j
      ribbon.push([
        17.51 + j * 0.31 + 0.119 * Math.sin(i * 1.53),
        turf,
        149.4 + 0.295 * i + 0.105 * Math.cos(t * 4),
        0.72 + 0.14 * Math.cos(4.71 * t),
        gold[t % 3],
      ])
    }
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 11; j++) {
      const t = i * 9 + j
      white.push([
        11.21 + j * 0.44 + 0.12 * Math.cos(8 * t),
        turf,
        159.34 + 0.44 * i + 0.17 * Math.sin(3 * t),
        1.15 + 0.4 * Math.cos(2.33 * t),
      ])
    }
  sow('geranium', ribbon)
  sow('daisy', white)
  for (let i = 0; i < 9; i++)
    bush(22.0 + i * 0.75, 138.25 + 0.2 * Math.cos(i * 4.1), 0.62, 2.35 + 0.65 * Math.cos(i * 1.9))
  // The dark, low planting beneath the paired shafts is clear in June.
  // Leave the end of this run out of the oblique September foreground.
  for (let i = 0; i < 19; i++)
    bush(19.62 + 0.12 * Math.cos(i * 7), 152.6 + i * 0.65, 0.45, 0.8 + 0.25 * Math.sin(i * 3.4))
}

import * as T from 'three'
import { box, drum, group, oval, relief } from './kit.ts'
import { grow, pelargoniumTub, pottedPelargoniums, thicket, type Seedling } from './bedding.ts'
import { beaconForm, lambertStand, rosetteForm } from './lambertStand.ts'
import { lawn } from './gardens.ts'
import { lastSpire, plots, stand, standPots, footPots, spires, tubs, freestanding, paired } from './lambertSites.ts'
const turf = 0.137,
  cap = 0.152,
  soil = 0.416
const cream = 0xe5dbbf,
  ochre = 0xb37f5e,
  // Orange paint bleached by the September sun.
  lath = 0xd9b299
const turn = 2 * Math.PI

function beacon(h: number, form: () => T.BufferGeometry) {
  box(0, turf - 0.003, 0, 0.913, 0.311, 0.904, 0x765945)
  relief('lambert-beacon-' + h, form, 0, 0, 0, 1, 1, 1, 0xffffff)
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

// Seven pale rosettes on a stepped grid. A47096S.
function screen() {
  const z = 139.12,
    start = 21.09,
    step = 0.96
  for (const x of [start, start + step * 7]) {
    box(x, turf - 0.002, z, 0.136, 1.776, 0.18, ochre)
    oval(x, turf + 1.76, z, 0.156, 0.156, 0.156, 0x8d8472)
  }
  for (let i = 0; i < 29; i++) box(start + (i * step) / 4, turf + 0.167, z, 0.061, 1.524, 0.079, lath)
  for (let i = 0; i < 5; i++)
    box(start + step * 3.5, turf + 0.16 + i * 0.381, z, step * 7, 0.092, 0.121, lath)
  for (let i = 0; i < 7; i++)
    relief(
      'lambert-shell',
      rosetteForm,
      start + (i + 0.5) * step,
      1.093,
      z + 0.091,
      0.98,
      1,
      1,
      0xffffff,
    )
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
// The solitary shaft is stouter than the rest. Both read against their plates.
const tall = () => beaconForm(7.54, 0.75, 0.55, 0.5),
  slender = () => beaconForm(7.22, 0.5, 0.41, 0.4)
export function lambert() {
  for (const { west, east, north, south } of plots) {
    const w = east - west,
      d = south - north,
      x = (west + east) / 2,
      z = (north + south) / 2
    box(x, -0.018, z, w - 0.382, turf + 0.01, d - 0.382, 0x4a452c)
    lawn(x, z, w - 0.382, d - 0.382, turf, 0)
    for (const sign of [-1, 1]) {
      box(x + sign * (w / 2 - 0.096), -0.015, z, 0.193, cap + 0.015, d, cream)
      box(x, -0.015, z + sign * (d / 2 - 0.096), w - 0.384, cap + 0.013, 0.193, cream)
    }
  }
  for (const [x, z] of tubs) group(x, 0, z, 0, tub)
  for (const [i, z] of spires.entries())
    group(i === 0 ? freestanding : paired, 0, z, 0, () =>
      i === 0 ? beacon(7.54, tall) : beacon(7.22, slender),
    )
  group(paired, 0, lastSpire, 0, () => beacon(7.22, slender))
  group(freestanding, 0, spires[0], 0, () => {
    box(-0.495, shelf - 0.04, 0.015, 0.153, 0.04, 0.82, 0x765945)
    box(-0.067, shelf - 0.042, 0.504, 1.013, 0.042, 0.146, 0x765945)
    for (const [x, z] of cups) drum(x, shelf - 0.002, z, 0.091, 0.226, 0xe8d4a2, 8, 1.32)
  })
  screen()
  lambertStand()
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
  flowerStand()
  // A47096S, behind the rosettes and round the recess to the Gant door: airy
  // shrubs of 3 to 4.5 m, olive to the west and reddish in the middle.
  const tall = (kind: 'olive' | 'bronze', at: [x: number, z: number, size: number, height: number][]) =>
    grow(kind, at.map(([x, z, size, height], i) => ({ x, y: turf, z, size, height, turn: 2.3 * i + x })))
  tall('olive', [
    [17.8, 137.75, 0.85, 0.88],
    [18.3, 137.6, 0.95, 1.1],
    [18.85, 137.6, 0.85, 0.82],
    [19.35, 137.55, 0.75, 1.02],
    [21.75, 137.75, 0.9, 0.8],
    [22.5, 137.7, 0.85, 0.72],
    [26.35, 137.8, 1.05, 1.14],
    [27.1, 137.9, 1, 1.06],
    [27.9, 137.7, 0.85, 0.86],
    [28.6, 137.9, 0.85, 0.66],
  ])
  tall('bronze', [
    [23.3, 137.75, 0.9, 0.86],
    [24.2, 137.8, 1.05, 1.1],
    [24.9, 137.7, 1, 1.24],
    [25.6, 137.85, 1, 1],
  ])
  // A dark leafy layer tops the screen along its whole length.
  thicket('laurel', [21.4, 138.15], [28.7, 138.15], 18, { y: turf, size: 1.22, depth: 0.3, uneven: 0.12 })
  thicket('laurel', [21.5, 138.62], [28.5, 138.62], 14, { y: turf, size: 1.03, depth: 0.2, uneven: 0.16 })
  thicket('laurel', [17.4, 138.1], [19.7, 138.15], 7, { y: turf, size: 0.6, depth: 0.5, uneven: 0.3 })
  // Low dark shrubs, some in flower, from the shaft to the end of the lawn.
  thicket('laurel', [16.3, 138.8], [19.9, 138.9], 17, { y: turf, size: 0.38, depth: 0.9, uneven: 0.28 })
  thicket('bedding', [16.5, 139.4], [19.6, 139.45], 8, { y: turf, size: 1.35, depth: 0.5, uneven: 0.35, colours: [0xecc4a8, 0xf0e4d2, 0xefe2d6, 0xe3a27c] })
  thicket('laurel', [28.55, 138.6], [29.1, 139.7], 4, { y: turf, size: 0.62 })
  // The ribbon runs out unevenly on both sides.
  const ribbon: { x: number; y: number; z: number; size: number; height: number; turn: number; colour: number }[] = []
  const gold = [0xe79a4c, 0xecc067, 0xdf7d40, 0xf0d58c, 0xd4683a]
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
  // Loose small-leaved shrubs, waist high: a mass before the flower stand, and
  // a rough hedge from the near bronze back to the first shafts.
  thicket('privet', [19.15, 163.5], [19.2, 166.9], 14, { y: turf, size: 0.98, depth: 0.32, uneven: 0.2 })
  thicket('privet', [19.35, 166.35], [19.5, 167], 4, { y: turf, size: 1, depth: 0.3, uneven: 0.2 })
  thicket('privet', [19.15, 151.3], [19.45, 160.2], 25, { y: turf, size: 0.88, depth: 0.8, uneven: 0.24 })
  // Behind it red pelargoniums, then dark evergreens under the shafts.
  thicket('pelargonium', [20.05, 154.4], [20.1, 159.9], 16, { y: turf, size: 1.75, depth: 0.5, uneven: 0.25, colours: scarlet })
  thicket('laurel', [21.2, 154.4], [21.25, 159.8], 10, { y: turf, size: 0.62, depth: 0.4, uneven: 0.3 })
  // The dense dark corner at the right edge of A47096S.
  thicket('laurel', [19.85, 149.45], [21.35, 149.9], 9, { y: turf, size: 0.5, depth: 0.5, uneven: 0.16 })
  thicket('laurel', [19.4, 150.8], [20.9, 151.1], 5, { y: turf, size: 0.5, depth: 0.4, uneven: 0.2 })
}

const scarlet = [0x9c2b22, 0x8c2220, 0xb04030]
// Red pelargoniums heaped shelf upon shelf to a peak before the scalloped
// panel, their stems hanging over the pots. Dark foliage stands below, with
// red flowers in the buff pots. A45593S.
function flowerStand() {
  const heads: Seedling[] = [],
    leaves: Seedling[] = [],
    dark: Seedling[] = []
  const wave = (i: number, k: number) => Math.sin(i * k + 1.3 * k)
  for (const [i, { x, y, z }] of standPots.entries()) {
    const edge = y < stand.shelf + 0.25
    const size = 1.02 + 0.16 * wave(i, 2.7)
    const lean = (out: number) => new T.Vector3(-out, 1, 0.3 * wave(i, 5.1)).normalize()
    const plant = { x, y: y - 0.01, z, size, turn: i * 2.4 }
    // Every third pot is between flushes.
    ;(i % 3 === 1 ? leaves : heads).push({ ...plant, height: 1 + 0.2 * wave(i, 1.9), tilt: lean(0.28), colour: scarlet[i % 3] })
    if (i % 3 || !edge)
      leaves.push({ ...plant, size: 0.85, height: 0.78 + 0.2 * wave(i, 3.3), turn: i, colour: scarlet[i % 3], tilt: lean(edge ? 1.5 + 0.9 * wave(i, 0.8) : 0.9) })
  }
  for (const [i, { x, y, z }] of footPots.entries()) {
    const plant = { x, y: y - 0.01, z, turn: i * 2.4 }
    dark.push({ ...plant, size: 0.5, height: 0.36 + 0.09 * wave(i, 2.1), shade: 0.2 })
    heads.push({ ...plant, size: 1.15, height: 1.05 + 0.2 * wave(i, 1.7), tilt: new T.Vector3(-0.5, 1, 0.2 * wave(i, 3)).normalize(), colour: scarlet[i % 3] })
  }
  grow('pelargonium', heads)
  grow('foliage', leaves)
  grow('laurel', dark)
}

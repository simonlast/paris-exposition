import * as T from 'three'
import { box, drum, group, oval, relief } from './kit.ts'
import { beaconForm, lambertStand, rosetteForm } from './lambertStand.ts'
import { bush, lawn, mound, petals, sow } from './gardens.ts'
import { lastSpire, plots, spires, tubs, freestanding, paired } from './lambertSites.ts'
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

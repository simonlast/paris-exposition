import * as T from 'three'
import { beam, box, both, drum, finish, groundBox, quayBox, relief, stone, trim } from '../kit.ts'
import { lcg } from '../backdrop/haze.ts'
import { farBank } from '../model.ts'
import trunks from '../northTrees.json' with { type: 'json' }
import type { Planting } from '../foliage.ts'

// The tram line on its ledge between the river and the street wall, east of
// the fair. Rol 100133 (21 April 1925) looks along it towards the bridge, and
// its solved camera gives the distances between things here. Plan VI places
// them: rails, trees and parapet are all drawn. The
// line ran in under the terraces of the riverside pavilions. Metres along the
// bank and inland from it. The heap of rubble in the plate is left out: it
// lay there for the works.
const { start, back, street, end, ledge } = farBank
const bed = 5.8
const tracks = [15.15, 17.45]
const gauge = 1.44
const steel = 0x8d8a85,
  rust = 0x4f4038,
  timber = 0x4a4036,
  iron = 0x3d4442,
  wire = 0x2c2b29,
  gravel = 0x9d968b

// The wall across the end of the ledge, with the opening the line runs into.
function mouth(x: number, toward: number, river: number) {
  const [a, b, head] = [back + 0.7, 19.5, -1.25]
  const middle = x - toward * 0.4
  quayBox(middle, -9, -(a + river) / 2, 1.46, 9.01, a - river, 0xb9a482)
  quayBox(middle, -9, -(b + street) / 2, 1.46, 9, street - b, 0xb9a482)
  quayBox(middle, head, -(a + b) / 2, 1.46, -head, b - a, 0xb9a482)
  // Ten metres of the covered way, with timber sides, then darkness.
  const deep = 10,
    x1 = x - toward * (deep / 2)
  groundBox(x1, -10, -(a + river) / 2, deep, 10, a - river, 0xcdc8c1)
  box(x1, -9, -(a + b) / 2, deep, 9 + ledge - 0.1, b - a, gravel)
  box(x1, -0.9, -(a + b) / 2, deep, 0.89, b - a, 0x3a342d)
  for (const d of [a - 0.05, b + 0.05]) box(x1, ledge - 0.2, -d, deep, 5.6, 0.12, timber)
  for (let i = 1; i < 5; i++) {
    const at = x - toward * i * 2.1
    for (const d of [a + 0.1, b - 0.1]) box(at, ledge - 0.1, -d, 0.2, 4.7, 0.2, 0x5b4d3e)
    box(at, head - 0.05, -(a + b) / 2, 0.22, 0.28, b - a, 0x5b4d3e)
  }
  box(x - toward * (deep - 0.05), ledge - 0.2, -(a + b) / 2, 0.1, 5.6, b - a, 0x0d0c0a)
}

// Loose stones on four sleepers' length of gravel, a few centimetres each.
// Only their upper faces are built.
const heap = 3.04
function ballast() {
  const random = lcg(1925)
  const position: number[] = []
  const wide = bed - 0.45
  for (let k = 0; k < 640; k++) {
    const x = (random() - 0.5) * heap,
      z = (random() - 0.5) * wide,
      r = 0.028 + 0.034 * random() ** 2,
      turn = random() * 6.28
    const rim = Array.from({ length: 5 }, (_, i) => {
      const a = turn - i * 1.2566 + 0.7 * (random() - 0.5),
        reach = r * (0.8 + 0.5 * random())
      return [x + reach * Math.cos(a), -0.012, z + reach * Math.sin(a)]
    })
    const peak = [x + r * (random() - 0.5), r * (0.7 + 0.5 * random()), z + r * (random() - 0.5)]
    for (let i = 0; i < 5; i++) position.push(...rim[i], ...rim[(i + 1) % 5], ...peak)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.computeVertexNormals()
  g.name = 'Tram ballast'
  return g
}

function pole(x: number) {
  const d = 19.4,
    y = ledge - 0.1
  drum(x, y, -d, 0.17, 1.9, iron, 14, 0.94)
  drum(x, y + 1.88, -d, 0.185, 0.07, iron, 14)
  drum(x, y + 1.9, -d, 0.13, 3.1, iron, 12, 0.9)
  drum(x, y + 4.98, -d, 0.142, 0.06, iron, 12)
  drum(x, y + 5, -d, 0.104, 2.7, iron, 12, 0.86)
  drum(x, y + 7.7, -d, 0.1, 0.12, iron, 12, 0.1)
  // The arm over both tracks, held by a stay from the head of the pole.
  beam(x, y + 6.25, -d, x, y + 6.42, -14.2, 0.06, 0.06, iron)
  beam(x, y + 7.4, -d, x, y + 6.42, -15.6, 0.02, 0.02, wire)
  for (const track of tracks) {
    beam(x, y + 6.28, -track + 0.5, x, y + 6.08, -track, 0.02, 0.02, wire)
    beam(x, y + 6.28, -track - 0.5, x, y + 6.08, -track, 0.02, 0.02, wire)
  }
  // The small enamelled lamp on its bracket.
  beam(x, y + 3.35, -d + 0.1, x, y + 3.62, -d + 0.42, 0.03, 0.03, iron)
  drum(x, y + 3.4, -d + 0.42, 0.17, 0.12, 0xd9d6cb, 16, 0.35)
  drum(x, y + 3.52, -d + 0.42, 0.045, 0.16, iron, 8)
}

export function tramway() {
  const run = end - start,
    mid = (start + end) / 2
  // The river wall stands where it stood, lower. A pale kerb closes the gravel.
  quayBox(mid, -9, -back - 0.33, run, 9 + ledge, 1.6, 0xb9a482)
  quayBox(mid, ledge - 0.35, -back - 0.25, run, 0.48, 0.52, trim)
  groundBox(mid, -9, -(back + street) / 2, run, 9 + ledge - 0.02, street - back - 0.6, 0xb5aa98)
  groundBox(mid, ledge - 0.3, -(back + 0.5 + bed / 2), run, 0.345, bed - 0.35, gravel)
  for (let x = start - heap * 3 + heap / 2, i = 0; x < end + heap * 3; x += heap, i++)
    relief(
      'tram-ballast',
      ballast,
      x,
      ledge + 0.05,
      -(back + 0.5 + bed / 2),
      1,
      1,
      1,
      i % 2 ? 0x8f8a80 : 0x99938a,
    )
  // The thin edging on the far side of the gravel.
  box(mid, ledge - 0.3, -19.2, run, 0.36, 0.14, 0xbdb6a8)
  for (const track of tracks) {
    for (let x = start - 9.6; x < end + 9.6; x += 0.76) {
      const shift = Math.sin(x * 12.9)
      box(x, ledge - 0.07, -track + 0.05 * shift, 0.23, 0.15, 2.45, shift > 0.3 ? 0x5a4c3f : 0x4a3f35)
    }
    for (const s of both) {
      const d = -track + (s * gauge) / 2
      box(mid, ledge + 0.08, d, run + 19.6, 0.016, 0.13, rust)
      box(mid, ledge + 0.09, d, run + 19.6, 0.1, 0.02, rust)
      box(mid, ledge + 0.185, d, run + 19.6, 0.034, 0.066, steel)
    }
    finish('timber', () => box(mid, ledge + 6, -track, run + 19, 0.011, 0.011, 0x1c1a18))
  }
  // Dressed courses, a string course at half height and a heavy coping.
  quayBox(mid, -9, -street - 0.25, run, 8.99, 1.06, 0xc9bda7)
  quayBox(mid, -2.75, -street + 0.3, run, 0.32, 0.36, trim)
  quayBox(mid, -0.62, -street + 0.2, run, 0.22, 0.3, 0xc9bda7)
  for (let x = start; x < end - 0.1; x += 2.05)
    box(x + 1.02, -0.42, -street, Math.min(2.04, end - x), 0.86 + 0.004 * Math.sin(x * 7), 0.78, stone)
  mouth(start, 1, back - 0.33)
  mouth(end, -1, back - 0.33)
  for (let x = 121; x < end - 10; x += 36) pole(x)
  // The braced iron railing begins beside the first tall pole of the plate.
  const rail = ledge + 0.13
  for (let x = 203; x < end - 1; x += 2) {
    const d = -back + 0.02
    box(x, rail - 0.3, d, 0.045, 1.3, 0.045, iron)
    if (x + 2 >= end - 1) break
    box(x + 1, rail + 0.96, d, 2, 0.045, 0.05, iron)
    beam(x, rail + 0.02, d, x + 0.95, rail + 0.96, d, 0.022, 0.022, iron)
    beam(x + 0.95, rail + 0.96, d, x + 2, rail + 0.3, d, 0.012, 0.012, iron)
  }
}

// The row below the street wall, each at its circle on plan VI. In the plate two
// great trunks part at the foot beside the pole. In the view from the air only
// small crowns show over the parapet further west, so those trees were young.
export const ledgeTrees: Planting[] = (trunks as [number, number, number][])
  .filter(([x, , row]) => row === 0 && x > start)
  .map(([x, z], i) => ({
    x,
    z,
    height: x < 168 ? 12.2 + 0.5 * (i % 3) : 16.5 + ((i * 1.7) % 4.4),
    width: x < 168 ? 0.6 : 0.8 + 0.03 * (i % 4),
    angle: 2.4 * i + 0.6,
    lift: ledge,
    elm: true,
  }))

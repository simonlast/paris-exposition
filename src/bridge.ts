import type { Scene } from 'three'
import { bridgeIron } from './bridgeIron.ts'
import { drift } from './bridgeSurvey.ts'
import { deck, deckSlope, pylons } from './model.ts'
import { groundBox, box, group, drum, oval, beam, both, dark, gold } from './kit.ts'

export function lamp(x: number, z: number, h = 5, base = 0, fancy = false) {
  group(x, base, z, 0, () => {
    drum(0, 0, 0, 0.19, h, dark, 8, 0.46)
    drum(0, 0, 0, 0.32, 1, dark, 8, 0.7)
    for (const y of [0.15, 0.9, h - 0.6, h - 0.22]) drum(0, y, 0, y < 1 ? 0.28 : 0.17, 0.09, gold, 8)
    for (const i of fancy ? [-1, 0, 1] : [0]) {
      const y = h + (i ? -0.45 : 0.3)
      beam(0, h - 0.8, 0, i * 0.6, y, 0, 0.085, 0.09, dark)
      drum(i * 0.6, y, 0, 0.13, 0.18, dark, 8, 2)
      oval(i * 0.6, y + 0.12, 0, 0.53, 0.68, 0.53, 0xfff5d4)
      drum(i * 0.6, y + 0.77, 0, 0.14, 0.26, dark, 8, 0)
    }
  })
}
function fame() {
  // Small gilded silhouette study of the winged horse groups.
  oval(0, 0.78, 0, 2.45, 1.14, 1, gold, 0.35)
  oval(0.83, 1.31, 0, 0.84, 1.7, 0.8, gold, 0.28)
  oval(1.27, 2.5, 0, 1.34, 0.64, 0.65, gold, -0.28)
  for (const i of both) {
    beam(-0.83, 1, 0, -1.3, 0.56, i * 0.25, 0.33, 0.32, gold)
    beam(-1.3, 0.56, i * 0.25, -0.96, 0, i * 0.4, 0.22, 0.21, gold)
    beam(0.58, 1.45, 0, 1.54, 1.48, i * 0.27, 0.25, 0.23, gold)
    beam(1.54, 1.48, i * 0.27, 1.89, 0.99, i * 0.32, 0.18, 0.21, gold)
    for (let j = 0; j < 7; j++)
      oval(
        -0.5 - j * 0.18,
        1.43,
        i * (0.4 + j * 0.087),
        0.54,
        2.48 - j * 0.29,
        0.25,
        gold,
        0.61 + j * 0.09,
        i * 0.31,
      )
    beam(1.05, 2.8, i * 0.18, 1, 3.38, i * 0.2, 0.12, 0.1, gold)
  }
  oval(-1.42, 0.12, 0, 0.59, 1.32, 0.59, gold, -0.56)
  oval(-0.22, 0, 0.7, 0.83, 1.91, 0.73, gold, -0.13)
  oval(-0.09, 1.86, 0.7, 0.48, 0.57, 0.48, gold)
  beam(0, 1.53, 0.7, 1, 2.5, 0.4, 0.16, 0.18, gold)
}
export function bridge(scene: Scene) {
  for (let z = -70; z < 70; z += 2) {
    const y = deck(0, z + 1)
    box(drift * (z + 1), y - 0.87, z + 1, 40, 0.87, 2.03, 0xc4afa0, 0, deckSlope(z + 1))
    box(0, y + 0.005, z + 1, 15, 0.016, 2.04, 0xb6a48d, 0, deckSlope(z + 1))
  }
  bridgeIron(scene)

  for (const { x, z, rot } of pylons)
    group(x, 0, z, rot, () => {
      if (x > 0 || z < 0) group(0, 18.99, 0, 37, fame)
    })
  for (const s of both) {
    // Central bearing between the two 16 m vault segments.
    box(0, -9, 63.75 * s, 15.6, 8.92, 16, 0x514940)
    // Support the narrow eastern walk behind the surveyed lamp returns.
    box(20.28, -0.78, 65.8 * s, 2.82, 0.92, 18, 0xc4afa0)
    groundBox(0, -0.22, s * 74, 40, 0.25, 9, 0xc4afa0)
  }
}

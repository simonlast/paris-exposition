import { Finish, type Mass } from './mass.ts'
import { type Limb, place, skin, type Skin } from './sculpture.ts'

// The stone urns on the parapet of the Grand Palais, 3.9 m tall with their
// block. A46137S shows two of them against the sky at 48 pixels to the metre:
// a slender foot, a body that swells to its shoulder, a heavy festoon of fruit
// hung from four masks, and a bud of flame for a lid.
const color = 0x948975
let carved: Skin | undefined
function festoon(): Skin {
  const limbs: Limb[] = []
  const at = (angle: number, r: number, y: number): [number, number, number] => [
    r * Math.sin(angle),
    y,
    r * Math.cos(angle),
  ]
  for (let k = 0; k < 4; k++) {
    const start = (k * Math.PI) / 2
    // Swags sag between the masks, thickest in the middle.
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26,
        sag = 4 * t * (1 - t),
        ring = i * 2.4,
        thick = 0.05 + 0.1 * sag
      const p = at(
        start + (t * Math.PI) / 2,
        0.68 + thick * Math.max(0, Math.cos(ring)),
        2.6 - 0.44 * sag + thick * Math.sin(ring),
      )
      const fruit = 0.085 + 0.03 * Math.sin(i * 1.9 + k)
      limbs.push([p, p, fruit, fruit])
    }
    limbs.push([at(start, 0.62, 2.82), at(start, 0.7, 2.5), 0.17, 0.13])
    limbs.push([at(start, 0.7, 2.45), at(start, 0.62, 1.86), 0.12, 0.05])
  }
  // The flame of the lid twists as it rises.
  limbs.push([[0, 3.2, 0], [0, 3.62, 0], 0.2, 0.2])
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05
    limbs.push([at(a, 0.15, 3.32), at(a + 0.7, 0.2, 3.66), 0.09, 0.08])
    limbs.push([at(a + 0.7, 0.19, 3.66), at(a + 1.2, 0.06, 3.93), 0.075, 0.02])
  }
  return skin(limbs, 0.065, 0.022)
}

export function festoonUrn(m: Mass, x: number, y: number, z: number) {
  m.box(x, y, z, 1.36, 0.53, 1.36, color)
  m.box(x, y + 0.53, z, 1.2, 0.17, 1.2, color)
  m.turned(
    x,
    z,
    (
      [
        [0.52, 0.7],
        [0.5, 0.78],
        [0.27, 0.94],
        [0.22, 1.04],
        [0.31, 1.1],
        [0.26, 1.16],
        [0.42, 1.45],
        [0.57, 1.9],
        [0.65, 2.35],
        [0.63, 2.65],
        [0.5, 2.88],
        [0.27, 3.04],
        [0.17, 3.1],
        [0.24, 3.16],
        [0.12, 3.24],
      ] as const
    ).map(([r, h]): [number, number] => [r, y + h]),
    14,
    color,
  )
  m.at(x, y, z, 0, () => place(m, (carved ??= festoon()), color, Finish.stone))
}

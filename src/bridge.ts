import { deck } from './model'
import { box, group, drum, oval, beam, both, cream, stone, trim, dark, gold } from './kit'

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
function pylon() {
  for (const [y, w, h, c] of [
    [0, 5.7, 0.6, stone],
    [0.6, 5.35, 1.95, cream],
    [2.55, 5.64, 0.4, trim],
    [2.95, 5.16, 0.38, stone],
    [3.33, 4.64, 11.35, cream],
    [14.68, 4.97, 0.41, trim],
    [15.09, 5.23, 0.25, gold],
    [15.34, 5.61, 0.54, stone],
    [15.88, 5.87, 0.27, trim],
    [16.15, 4.38, 0.68, cream],
    [16.83, 4.72, 0.2, gold],
  ])
    box(0, y, 0, w, h, w, c)
  for (const side of [0, 90, 180, 270])
    group(0, 0, 0, side, () => {
      for (const i of both) {
        drum(i * 1.72, 3.33, 2.26, 0.39, 10.43, trim, 12, 0.84)
        drum(i * 1.72, 13.76, 2.26, 0.33, 0.76, stone, 12, 1.65)
        drum(i * 1.72, 14.5, 2.26, 0.58, 0.17, gold)
        beam(i * 1.55, 13.65, 2.39, 0, 12.26, 2.42, 0.14, 0.16, gold)
        oval(i * 0.55, 10.65, 2.32, 0.42, 1.21, 0.31, stone, i * 0.34)
      }
      oval(0, 11.31, 2.37, 1.36, 1.86, 0.4, stone)
      oval(0, 11.58, 2.51, 1, 1.32, 0.3, gold)
      box(0, 13.25, 2.34, 0.73, 0.73, 0.16, gold, 0, 0, Math.PI / 4)
    })
  group(0, 17.02, 0, 37, fame)
}
export function bridge() {
  const parapet = 0x344647
  for (let z = -70; z < 70; z += 2) {
    const y = deck(0, z + 1)
    box(0, y - 0.87, z + 1, 40, 0.87, 2.03, 0xc4afa0, 0, (z + 1) * 0.00056)
    box(0, y + 0.005, z + 1, 15, 0.016, 2.04, 0xb6a48d, 0, (z + 1) * 0.00056)
    for (const i of both) {
      const x = i * 19.78
      box(x, y - 0.83, z + 1, 0.63, 0.91, 2.1, parapet)
      box(x, y + 1, z + 1, 0.32, 0.16, 2.1, parapet)
      box(x, y, z, 0.25, 1.22, 0.25, parapet)
      for (let j = 0; j < 5; j++) box(x, y, z + 0.4 * j, 0.08, 1, 0.08, parapet)
      box(x + i * 0.34, y - 0.47, z + 1, 0.08, 0.12, 2.1, gold)
      if (Math.abs(z) < 54) {
        const t = -2.19 - 0.00174 * z * z
        box(x, t, z, 0.6, y - t - 0.64, 0.39, parapet)
        box(x, t - 0.75, z, 0.85, 1, 2.23, parapet, 0, 0.00348 * z)
        box(x + i * 0.44, t - 0.67, z, 0.06, 0.1, 2.25, gold, 0, 0.00348 * z)
        if (z % 6 === 0) oval(x + i * 0.34, y - 1.49, z, 0.42, 0.8, 0.76, gold)
      }
    }
  }
  for (let z = -54; z <= 54; z += 3)
    box(0, -2.95 - 0.00174 * z * z, z, 39, 0.82, 3.23, parapet, 0, 0.00348 * z)
  for (const s of both) {
    box(0, -9, 64 * s, 44, 8.92, 20, stone)
    box(0, -0.22, s * 74, 40, 0.25, 9, 0xc4afa0)
    for (const i of both) {
      box(i * 23, -9, 66 * s, 9, 9, 13, stone)
      group(i * 24, 0, s * 66, s > 0 ? 0 : 180, pylon)
      lamp(i * 19, 58 * s, 5.3, deck(19, 58), true)
      lamp(i * 19, 32 * s, 5.3, deck(19, 32), true)
      lamp(i * 19, 0, 5.3, deck(19, 0), true)
      for (let j = 0; j < 7; j++) box(i * 23, -j * 1.15 - 0.26, s * 66, 9.2, 0.25, 13.25, cream)
    }
  }
}

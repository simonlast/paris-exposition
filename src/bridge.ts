import { deck, pylons } from './model'
import { groundBox, box, group, drum, oval, beam, both, cream, stone, trim, dark, gold } from './kit'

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
    [-0.04, 5.7, 0.64, stone], // Bed the plinth into the sloped quay without raising its top.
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
// The lower quays pass through rusticated openings under the pylons.
// Rol 100132 shows the western mouth, with a shallow, nearly circular head.
function quayMouth() {
  const r = 2.55,
    spring = -3.98
  box(0, -6, -1.35, 6, 5.78, 0.18, 0x302b28)
  for (const side of both) {
    box(side * 4.82, -9, -1.9, 4.54, 8.96, 4.1, stone)
    for (let i = 0; i < 10; i++) {
      const y = -5.85 + i * 0.56
      const opening = y < spring ? r : Math.sqrt(Math.max(0, r * r - (y - spring) ** 2))
      const w = 7.1 - opening
      box(side * (7.1 - w / 2), y, 0.13, w, 0.45, 0.28, cream)
    }
  }
  for (let j = 0; j < 21; j++) {
    const ang = (Math.PI * (j + 0.5)) / 21,
      a = Math.sin(ang),
      b = Math.cos(ang)
    const h = Math.min(1.55, -spring / a - r)
    box(
      (r + h / 2) * b,
      (r + h / 2) * a + spring - h / 2,
      -1.69,
      0.46,
      h,
      4.07,
      j % 2 ? stone : cream,
      0,
      0,
      ang - Math.PI / 2,
    )
  }
  box(0, -1.43, -1.87, 14.2, 1.4, 3.96, stone)
  box(0, -0.36, 0.1, 14.42, 0.35, 0.76, trim)
  box(0, -6.2, -1.8, 14.2, 0.42, 4.5, stone)
}

// The arch has a 107 m clear span and a rise/span ratio of 1/17 (AFGC).
// Keep the steel visible between the piers and the hanging swags.
export const archSoffit = (z: number) => -1.63 - (107 / 17) * (z / 53.5) ** 2
function ironwork(i: number) {
  const x = i * 19.78,
    steel = 0x415250
  for (let j = -15; j < 15; j++) {
    const a = (j * 107) / 30,
      b = ((j + 1) * 107) / 30
    const bottom = archSoffit(a) + 0.83
    const top = deck(0, a) - 0.73
    if (j !== 0) {
      box(x, bottom, a, 0.59, top - bottom, 0.34, steel)
      box(x, bottom, a, 0.76, 0.27, 0.54, 0x68736a)
    }
    const swags = 8
    const edge = (t: number) =>
      deck(0, a + (b - a) * t) - 0.87 - Math.min(0.94, (top - bottom) * 0.66) * 4 * t * (1 - t)
    for (let k = 0; k < swags; k++) {
      const l = k / swags,
        r = (k + 1) / swags
      beam(
        x + i * 0.36,
        edge(l),
        a + (b - a) * l,
        x + i * 0.36,
        edge(r),
        a + (b - a) * r,
        0.19,
        0.22,
        0x837b5e,
      )
    }
  }
  for (let j = -27; j < 27; j++) {
    const a = (j * 107) / 54,
      b = ((j + 1) * 107) / 54
    for (const d of [0, 0.78])
      beam(
        x + i * 0.421,
        archSoffit(a) + d,
        a,
        x + i * 0.421,
        archSoffit(b) + d,
        b,
        0.12,
        0.123,
        0x9c8a65,
      )
  }
  for (const s of both)
    for (const z of [6, 17, 28, 39, 50]) {
      const y = deck(0, z)
      box(x, y, s * z, 0.77, 1.25, 0.9, steel)
      lamp(x, s * z, 4.69, y + 0.48, true)
    }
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
    }
  }
  for (const side of both) ironwork(side)
  for (let j = -27; j < 27; j++) {
    const a = (j * 107) / 54,
      b = ((j + 1) * 107) / 54
    box(
      0,
      (archSoffit(a) + archSoffit(b)) / 2,
      (a + b) / 2,
      40.28,
      0.84,
      b - a + 0.12,
      parapet,
      0,
      Math.atan2(archSoffit(a) - archSoffit(b), b - a),
    )
  }
  for (const { x, z, rot } of pylons) group(x, 0, z, rot, pylon)
  for (const s of both) {
    box(0, -9, 63.75 * s, 44, 8.92, 20.5, stone)
    groundBox(0, -0.22, s * 74, 40, 0.25, 9, 0xc4afa0)
    for (const i of both) {
      group(i * 27.5, 0, s * 63.7, -90 * i, quayMouth)
      lamp(i * 19, 58 * s, 5.3, deck(19, 58), true)

      box(i * 22.85, -9, s * 63.7, 1.8, 9, 14.1, stone)
      box(i * 24.65, -1.04, s * 70.7, 5.62, 1.04, 5, stone)
    }
  }
}

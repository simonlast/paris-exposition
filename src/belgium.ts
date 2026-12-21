import { belgianRelief } from './belgianRelief.ts'
import { both, box, backedPane, drum, group, relief } from './kit.ts'
import { inscription } from './lettering.ts'
import { belgianSteps } from './model.ts'

// A47136S, A47137S, A45555. Local z = 0 is the face of the three
// portals. Depth increases into the plot along -z. See research/belgium.py.
const face = 0xe9e0d1,
  cap = 0xf6efe0,
  bed = 0xc6b9a7,
  joint = 0xaaa399
const iron = 0x433e38,
  recess = 0x665d54
function cornice(length: number, y: number, z: number, n: number) {
  box(0, y, z, length, 0.26, 0.65, face)
  box(0, y + 0.255, z + 0.035, length + 0.12, 0.085, 0.83, cap)
  for (let i = 0; i < n; i++)
    box(length * ((i + 0.5) / n - 0.5), y - 0.21, z - 0.025, 0.228, 0.23, 0.42, cap)
}
function light(x: number, y: number, z: number, width: number, h: number) {
  box(x, y - 0.09, z, width + 0.25, h + 0.2, 0.085, bed)
  backedPane(x, y, z + 0.042, width, h, 0.032, 0x353330)
  for (const sign of both) {
    box(x + sign * (width / 2 + 0.045), y - 0.03, z + 0.084, 0.1, h + 0.13, 0.146, face)
    box(x + sign * width * 0.246, y, z + 0.069, 0.03, h, 0.035, iron)
  }
  box(x, y + h * 0.75, z + 0.063, width, 0.045, 0.06, iron)
  box(x, y - 0.09, z + 0.092, width + 0.31, 0.108, 0.26, cap)
}
function entrance() {
  const { count, tread, rise, stepWidth, foot } = belgianSteps
  for (let i = 0; i < count; i++) {
    const length = foot - i * tread
    box(0, i * rise, length / 2 - 0.7, stepWidth, rise, length + 1.42, bed)
  }
  const top = count * rise
  for (const side of both) {
    box(side * (stepWidth / 2 + 0.195), 0, 0.39, 0.41, 1.45, 3.68, face)
    box(side * (stepWidth / 2 + 0.195), 1.45, 0.42, 0.46, 0.088, 3.73, cap)
  }
  // Real reveals with paired dark doors at the back and three separate
  // transoms. The central opening rises higher and is wider.
  for (const i of [-1, 0, 1]) {
    const w = i ? 1.86 : 2.36,
      x = i * 3.08,
      high = i ? 7.01 : 7.45
    box(x, high, -0.682, w + 0.02, 9.05 - high, 1.39, face)
    box(x, top, -1.365, w, high - top, 0.12, 0x292621)
    for (const sign of both) {
      const u = x + sign * w * 0.245
      backedPane(u, top + 0.24, -1.297, w * 0.434, 3.24, 0.039, 0x514b40)
      box(u, top + 0.04, -1.287, w * 0.476, 0.21, 0.075, iron)
      box(x + sign * 0.064, top + 1.12, -1.253, 0.032, 0.63, 0.082, bed)
    }
    box(x, top + 3.49, -1.27, w, 0.088, 0.09, iron)
    box(x, high + 0.05, 0.028, w, 0.13, 0.12, bed)
  }
  for (const side of both) {
    for (const [x, width] of [
      [1.665, 0.97],
      [4.36, 0.7],
    ]) {
      box(side * x, top, -0.644, width, 9.39 - top, 1.51, face)
      box(side * x, top, 0.125, width - 0.18, 0.24, 0.12, bed)
      box(side * x, 9.39, -0.59, width + 0.14, 0.12, 1.58, cap)
    }
    for (let i = 0; i < 14; i++) box(side * 4.74, top + 0.25 + i * 0.575, -0.336, 0.18, 0.28, 0.34, cap)
  }
  cornice(9.57, 8.82, 0.03, 17)
  box(0, 9.17, -0.69, 9.36, 0.26, 1.38, face)
  relief('belgique', () => inscription('BELGIQUE'), 0, 10.51, -1.345, 3.04, 0.43, 0.065, iron)
  for (const sign of both) light(sign * 2.92, 9.82, -1.37, 1.05, 0.35)
}

function hall() {
  box(0, 0, -9.2, 10.42, 12.86, 15.66, face)
  box(0, 12.86, -9.2, 10.66, 0.33, 15.91, cap)
  for (const a of [0, 180, 90, -90]) {
    const side = a % 180 !== 0,
      n = side ? 15.66 : 10.42
    group(0, 0, -9.2, a, () =>
      group(0, 0, side ? 5.21 : 7.83, 0, () => {
        cornice(n + 0.68, 12.81, 0.07, side ? 25 : 17)
        for (const k of both) {
          box(k * (n / 2 - 0.38), 0.04, 0.08, 0.59, 13.39, 0.32, face)
          box(k * (n / 2 - 0.38), 13.43, 0.08, 0.36, 0.22, 0.32, cap)
        }
        if (a === 0) {
          box(0, 10.87, 0.006, 8.19, 1.66, 0.025, recess)
          relief('belgian-procession', belgianRelief, 0, 11.7, 0.017, 8.16, 1.66, 1, cap)
          box(0, 10.82, 0.064, 8.26, 0.084, 0.15, cap)
          return
        }
        // The long face has a different procession, partly occluded.
        for (const k of [-1, 0, 1]) {
          const width = (n - 1.82) / 3
          box(k * width, 10.94, 0.005, width - 0.13, 1.51, 0.028, joint)
          box(k * width, 10.88, 0.064, width - 0.03, 0.084, 0.15, cap)
        }
      }),
    )
  }
  box(0, 13.18, -8.82, 6.78, 1.79, 9.4, face)
  box(0, 14.97, -8.82, 7.12, 0.19, 9.74, cap)
  drum(0, 15.155, -8.82, 2.32, 0.55, joint, 24)
  for (const k of both) {
    box(0, 14.14, -8.82 + k * 4.7, 6.85, 0.16, 0.33, cap)
    group(5.21 * k, 0, -8.82, -90 * k, () => {
      for (const i of [-1, 0, 1]) backedPane(i * 1.54, 14.38, -1.81, 1.18, 0.28, 0.05, recess)
    })
    // Side wings project beyond the upper hall. Narrow front lights
    // and three deeply divided window bays along the flank.
    box(k * 6.15, 0, -9.35, 1.92, 9.27, 13.34, face)
    light(k * 6.04, 1.68, -2.68, 0.77, 2.78)
    group(k * 6.15, 0, -2.68, 0, () => cornice(2.22, 9.22, 0, 4))
    group(k * 7.09, 0, -9.66, -90 * k, () => {
      box(0, 0, 0, 10.62, 9.82, 0.62, face)
      box(0, 0.61, 0.327, 10.7, 0.18, 0.18, bed)
      cornice(10.98, 9.64, 0.33, 19)
      for (const i of [-1.5, -0.5, 0.5, 1.5]) {
        box(i * 3.29, 0.65, 0.395, 0.45, 9.55, 0.38, face)
        box(i * 3.29, 10.2, 0.39, 0.32, 0.27, 0.32, cap)
      }
      for (const i of [-1, 0, 1]) {
        light(i * 3.29, 1.51, 0.31, 0.87, 2.75)
        box(i * 3.29, 7.86, 0.335, 2.42, 0.087, 0.115, bed)
      }
    })
  }
}

function belfry() {
  box(0, 0, -36.69, 14, 22.83, 6.52, face)
  for (const a of [0, 180, 90, -90])
    group(0, 0, -36.69, a, () => {
      const end = a % 180 !== 0,
        width = end ? 6.52 : 14,
        fields = end ? 1 : 3
      group(0, 0, end ? 7 : 3.26, 0, () => {
        cornice(width + 0.5, 22.58, 0.095, end ? 10 : 21)
        cornice(width + 0.26, 13.65, 0.083, end ? 10 : 21)
        const pitch = (width - 0.66) / fields
        for (let j = 0; j <= fields; j++) {
          const x = (j - fields / 2) * pitch
          box(x, 13.94, 0.08, 0.49, 10.12, 0.32, cap)
          box(x, 24.06, 0.08, 0.28, 0.44, 0.27, face)
          if (j === fields) continue
          if (!end) light(x + pitch / 2, 16.98, 0, 0.23, 2.11)
          box(x + pitch / 2, 22.9, 0.018, pitch - 0.57, 0.59, 0.2, face)
          box(x + pitch / 2, 23.49, 0.04, pitch - 0.9, 0.22, 0.26, cap)
          for (let l = 0; l < (end ? 7 : 5); l++)
            box(x + (pitch * (l + 1)) / (end ? 8 : 6), 21.66, 0.045, 0.25, 0.47, 0.17, cap)
        }
      })
    })
  box(0, 22.79, -36.69, 12.2, 1.17, 5.92, bed)
  for (const k of both) {
    box(5.06 * k, 23.94, -36.68, 1.21, 1.28, 3.8, joint)
    for (const l of both) box(5.06 * k + l * 0.37, 25.22, -36.68, 0.26, 0.44, 3.62, bed)
  }
}

export function belgium() {
  group(-belgianSteps.front, 0, 0, 90, () => {
    hall()
    entrance()
    box(0, 0, -25.2, 10.15, 6.33, 16.6, face)
    box(0, 6.33, -25.2, 10.51, 0.21, 16.92, cap)
    for (const k of both)
      group(k * 5.075, 0, -25.2, -90 * k, () => {
        for (let i = -3; i <= 3; i++) light(i * 2.23, 1.11, 0, 0.85, 3.91)
      })
    belfry()
  })
}

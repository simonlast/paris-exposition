import { belgianCrown } from './belgianCrown.ts'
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
    box(0, i * rise, (length - 2.1) / 2, stepWidth, rise, length + 2.1, bed)
  }
  const top = count * rise
  // Low walls close the ends of the steps and hold the beds along the wings.
  const { cheek } = belgianSteps
  for (const side of both) {
    const x = side * (stepWidth / 2 + cheek.width / 2)
    box(x, 0, foot - 0.45, cheek.width, cheek.height, 0.9, face)
    box(
      x,
      0,
      (foot - 0.9 + cheek.back) / 2,
      cheek.width - 0.4,
      cheek.height - 0.05,
      foot - 0.9 - cheek.back,
      face,
    )
    box(
      x,
      cheek.height - 0.05,
      (foot + cheek.back) / 2,
      cheek.width - 0.32,
      0.07,
      foot - cheek.back,
      cap,
    )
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
      // Plate 85 shows the piers standing in front of the cornice, cut off
      // square above it.
      box(side * x, top, -0.48, width, 9.5 - top, 1.84, face)
      box(side * x, top, 0.455, width - 0.18, 0.24, 0.12, bed)
    }
    for (let i = 0; i < 14; i++) box(side * 4.74, top + 0.25 + i * 0.575, -0.336, 0.18, 0.28, 0.34, cap)
  }
  cornice(9.57, 8.98, -0.09, 17)
  box(0, 9.28, -0.69, 8.7, 0.24, 1.3, face)
}

function hall() {
  belgianCrown()
  for (const k of both) wing(k)
  link()
}

const { sideWing: wingPlan } = belgianSteps
// Low wing on each side, with deep piers between three windows. Heights come
// from plate 85 and depths from the long side seen in A47136S. The far wing is
// only visible from the front, so its flank repeats the near one.
function wing(k: number) {
  const { inner, half, front, back } = wingPlan,
    bays = 3,
    pier = 0.45
  const wall = half - 0.75,
    top = 9.55,
    long = front - back
  const mid = (front + back) / 2
  // From the hall out to the window wall, along the avenue front.
  const span = (a: number, b: number, y: number, z: number, h: number, d: number, c: number) =>
    box((k * (a + b)) / 2, y, z, b - a, h, d, c)
  span(inner, wall, 0, mid - 0.1, 9.4, long - 0.2, face)
  // Corner pier with its stepped head.
  span(8.6, 9.5, 0, front - 0.05, 9.62, 0.9, face)
  span(8.86, 9.22, 9.4, front + 0.02, 0.62, 0.86, face)
  span(8.92, 9.16, 9.86, front - 0.05, 0.32, 0.6, cap)
  // Front field: sunk panel, window, dentils and slab.
  span(6.2, 8.6, 0.6, front - 0.17, 0.12, 0.2, bed)
  span(6.2, 6.42, 2.3, front - 0.17, 5.9, 0.13, face)
  span(8.28, 8.6, 2.3, front - 0.17, 5.9, 0.13, face)
  span(6.42, 8.28, 7.17, front - 0.17, 1.03, 0.13, face)
  span(6.42, 6.72, 2.3, front - 0.2, 4.87, 0.1, cap)
  span(7.98, 8.28, 2.3, front - 0.2, 4.87, 0.1, cap)
  tallLight(k * 7.38, front - 0.2)
  slab(k * 7.3, 8.35, front - 0.1, 2.9, 4)
  span(6.35, 8.28, 8.72, front - 0.2, 0.52, 0.3, face)
  span(6.75, 7.9, 9.24, front - 0.28, 0.2, 0.3, cap)
  for (const x of [6.68, 8.08]) {
    box(k * x, 1.85, front + 0.02, 0.045, 1.45, 0.05, iron)
    drum(k * x, 3.26, front + 0.02, 0.06, 0.16, iron, 8, 0.3)
  }
  group(k * wall, 0, front - 0.1, -90 * k, () => {
    // Local x runs along the flank, z outwards.
    const pitch = (long - 0.1 - pier) / bays
    for (let i = 0; i <= bays; i++) {
      const x = k * (pier / 2 + i * pitch)
      box(x, 0, 0.375, pier, top, 0.75, face)
      box(x, top, 0.3, pier - 0.12, 0.13, 0.62, cap)
      if (i === bays) continue
      const m = x + (k * pitch) / 2,
        w = pitch - pier
      tallLight(m, 0)
      slab(m, 8.35, 0, w + 0.02, 3)
      box(m, 7.16, 0.02, w - 0.5, 0.06, 0.08, bed)
      for (const s of both) box(m + s * (w / 2 - 0.25), 4.5, 0.02, 0.05, 2.7, 0.08, bed)
      box(m, 8.72, -0.06, w, 0.72, 0.34, face)
      box(m - k * 0.5, 9.05, 0.18, 0.5, 0.6, 0.24, face)
    }
  })
  // Two slabs step up behind the flank and carry the flag.
  span(inner, 7.62, 9.4, -7.7, 1.2, 3, face)
  span(inner, 8, 10.6, -7.6, 0.26, 3.1, face)
  span(inner, 8.05, 10.84, -7.6, 0.07, 3.2, cap)
  span(inner, 7.4, 10.86, -8.1, 0.55, 2.4, face)
  span(inner, 8.1, 9.4, -9.95, 0.62, 1.5, face)
  span(inner, 8.45, 10.02, -10, 0.24, 2.2, cap)
  flag(k * 7.26, 11.41, -8.75)
}
function slab(x: number, y: number, z: number, length: number, n: number) {
  box(x, y, z + 0.17, length, 0.24, 0.66, face)
  box(x, y + 0.235, z + 0.18, length + 0.06, 0.07, 0.72, cap)
  for (let i = 0; i < n; i++)
    box(x + length * ((i + 0.5) / n - 0.5), y - 0.27, z + 0.1, 0.33, 0.19, 0.4, cap)
}
// Window with a raised surround and thin wrought bars.
function tallLight(x: number, z: number) {
  const w = 0.78,
    y = 1.45,
    h = 2.85
  backedPane(x, y, z + 0.03, w, h, 0.03, 0x353330)
  for (const s of both) box(x + s * (w / 2 + 0.13), 1.05, z + 0.08, 0.26, h + 0.72, 0.2, cap)
  box(x, y + h, z + 0.08, w, 0.32, 0.2, cap)
  box(x, 1.05, z + 0.08, w, 0.4, 0.2, cap)
  for (const i of [-0.4, -0.24, 0, 0.24, 0.4])
    box(x + i * w, y, z + 0.08, i ? 0.016 : 0.028, h * (i ? 0.84 : 1), 0.02, iron)
  for (const t of [0.5, 0.62, 0.84])
    box(x, y + h * t, z + 0.085, w * (t > 0.8 ? 0.5 : 0.82), 0.018, 0.022, iron)
}
// Flag furled round a tall pole, as on both dates.
function flag(x: number, y: number, z: number) {
  drum(x, y, z, 0.3, 0.12, cap, 12)
  drum(x, y + 0.12, z, 0.2, 0.34, bed, 10, 0.7)
  drum(x, y + 0.4, z, 0.055, 2.3, 0x4a4540, 8)
  for (const [from, h, r, taper, off] of [
    [2.5, 1.9, 0.09, 2, 0.03],
    [4.4, 2, 0.18, 0.72, 0.05],
    [6.4, 2.1, 0.13, 0.2, 0.02],
  ])
    drum(x + off, y + from, z - off, r, h, 0x37322f, 9, taper)
}
// Lower block between the hall and the galleries, with two rows of pierced
// ornament on the side.
function link() {
  box(0, 0, -17.8, 10.3, 8.78, 4.4, face)
  for (const k of both)
    group(k * 5.15, 0, -17.8, -90 * k, () => {
      slab(0, 8.75, -0.1, 4.5, 7)
      for (const [y, lean] of [
        [7.65, 1],
        [6.8, 0],
      ]) {
        box(0, y, 0.0, 3.5, 0.52, 0.03, 0x5b5348)
        for (let i = 0; i < 6; i++)
          for (const s of lean ? both : [1])
            box(-1.45 + i * 0.58, y + 0.01, 0.03, 0.11, 0.56, 0.07, cap, 0, 0, s * 0.62)
      }
    })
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
    box(0, 0, -24.6, 10.15, 6.33, 17.8, face)
    box(0, 6.33, -24.6, 10.51, 0.21, 18.1, cap)
    for (const k of both)
      group(k * 5.075, 0, -25.2, -90 * k, () => {
        for (let i = -3; i <= 3; i++) light(i * 2.23, 1.11, 0, 0.85, 3.91)
      })
    belfry()
  })
}

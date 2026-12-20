import { beam, both, box, drum, group, oval, trim } from './kit'
import type { Place } from './model'

// Easton & Robertson, Architects' Journal, 20 Aug 1924 pp. 266 and 269.
// Use the competition plan for the broad hall and narrower gallery. A45534
// and A45536 supersede the competition rendering for the entrance itself.
const plaster = 0xf2e9d9,
  bronze = 0x70553d,
  gilt = 0xc19a60,
  base = 0xded4c2,
  lead = 0x3a3735

// Local +z faces out of the entrance. The arch is elliptical on the plates.
function arch(rx: number, ry: number, spring: number, z: number, w: number, depth: number, c: number) {
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 24,
      b = (Math.PI * (i + 1)) / 24
    beam(
      rx * Math.cos(a),
      spring + ry * Math.sin(a),
      z,
      rx * Math.cos(b),
      spring + ry * Math.sin(b),
      z,
      depth,
      w,
      c,
    )
  }
}

function topiary(x: number, z: number, s: number) {
  box(x, 0, z, 0.56 * s, 0.55 * s, 0.56 * s, 0xb19a68)
  box(x, 0.48 * s, z, 0.61 * s, 0.09 * s, 0.61 * s, bronze)
  drum(x, 0.53 * s, z, 0.035 * s, 1.3 * s, bronze, 8)
  oval(x, 1.65 * s, z, 1.18 * s, 0.98 * s, 1.16 * s, 0x3b4933)
}

function fanlight() {
  // The serrated sunburst above the canopy and the narrower zigzags down its jambs.
  const ray = (i: number) => {
    const a = (i * Math.PI) / 32
    const r = i % 2 === 0 ? 1.67 : 1.32
    return [r * Math.cos(a), 6.52 + (r + 0.46) * Math.sin(a)]
  }
  for (let i = 0; i < 32; i++) {
    const [x, y] = ray(i),
      [u, v] = ray(i + 1)
    beam(x, y, -1.71, u, v, -1.71, 0.067, 0.051, gilt)
  }
  arch(1.79, 2.31, 6.52, -1.74, 0.082, 0.08, bronze)
  for (const s of both) {
    for (let i = 0; i < 18; i++) {
      const y = 1 + i * 0.288
      const zig = i % 2 === 0 ? 0.095 : -0.095
      beam(s * (1.62 + zig), y, -1.71, s * (1.62 - zig), y + 0.288, -1.71, 0.067, 0.056, gilt)
    }
    box(1.79 * s, 1, -1.74, 0.08, 5.52, 0.08, bronze)
    group(0, 1, 0, 0, () => topiary(s * 1.48, -0.98, 0.67))
  }
  // Open door, with the visible left leaf folded into the entrance.
  box(-0.84, 1, -1.69, 0.36, 5.12, 0.09, 0x62492e)
  for (let i = 0; i < 5; i++) box(-0.84, 1.16 + i, -1.625, 0.25, 0.74, 0.06, 0x493020)
}

function entrance() {
  // Five steps run back into the reveal up to the door sill.
  for (let i = 0; i < 5; i++)
    box(0, 0, (-0.05 - 0.35 * i) / 2, 5.7 - 0.25 * i, (i + 1) * 0.2, 3.55 - 0.35 * i, base)
  for (const s of both) {
    box(3.155 * s, 0, -0.9, 1.69, 12.47, 1.8, plaster)
    box(3.155 * s, 0, -0.9, 1.7, 1, 1.84, base)
    box(2.325 * s, 1, -0.9, 0.048, 5.86, 1.8, 0xc3aa84)
    // Tapered, tiered sconces and the narrow ribs at each return.
    const x = s * 2.95
    for (const k of [-1, 0, 1]) box(x + k * 0.146, 1, 0.042, 0.026, 3.12, 0.074, bronze)
    for (let j = 0; j < 6; j++) box(x, 2.66 + j * 0.244, 0.14, 0.66 - j * 0.054, 0.061, 0.33, bronze)
    box(x, 2.72, 0.08, 0.32, 1.2, 0.17, gilt)
    oval(x, 4.08, 0.055, 0.17, 0.22, 0.12, bronze)
    for (let i = 0; i < 4; i++) box(4 * s, 1, -0.075 - i * 0.47, 0.14, 11.47, 0.155, plaster, 45)
    for (const [u, z, r] of [
      [4.23, 0.84, 1],
      [7.24, -0.8, 0.95],
    ])
      topiary(u * s, z, r)
  }

  // A recessed, open arch. Narrow vertical spandrel sections stop above
  // the curved soffit, which returns all the way to the inner screen.
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * i) / 48,
      b = (Math.PI * (i + 1)) / 48
    const l = 2.31 * Math.cos(b),
      r = 2.31 * Math.cos(a)
    const y = 6.86 + 2.82 * Math.max(Math.sin(a), Math.sin(b))
    box((l + r) / 2, y, -0.9, r - l, 12.47 - y, 1.8, plaster)
  }
  arch(2.39, 2.9, 6.86, -0.9, 0.16, 1.796, plaster)
  arch(2.31, 2.82, 6.86, -0.9, 0.052, 1.799, 0xc3aa84)
  arch(2.36, 2.87, 6.86, 0, 0.08, 0.12, base)
  for (const i of [-1, 0, 1]) {
    const a = i * 0.71
    oval(2.27 * Math.sin(a), 6.86 + 2.78 * Math.cos(a) - 0.055, -0.9, 0.55, 0.11, 0.56, bronze, -a)
    oval(2.24 * Math.sin(a), 6.86 + 2.745 * Math.cos(a) - 0.049, -0.9, 0.45, 0.098, 0.46, base, -a)
  }
  // Recessed diamond fanlight above the open double doors.
  fanlight()
  box(0, 1, -1.78, 2.1, 5.12, 0.06, 0x211e21)
  box(0, 6.12, -1.78, 2.12, 0.42, 0.066, lead)
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * 0.12
    box(x, 6.52, -1.78, 0.12, 1.55 * Math.sqrt(1 - (x / 1.08) ** 2), 0.067, lead)
  }
  arch(1.1, 1.55, 6.52, -1.69, 0.128, 0.18, base)
  for (const s of both) {
    box(s * 1.08, 1, -1.68, 0.115, 5.18, 0.18, gilt)
    box(s * 1.38, 1, -1.7, 0.065, 5.18, 0.15, bronze)
    beam(0, 6.54, -1.56, 1.76 * s, 6.18, -1.56, 0.46, 0.12, base)
    for (let i = -4; i <= 4; i++) {
      // Clip each glazing bar to the half-ellipse and the sill.
      const x0 = 0.33 * i,
        slope = 0.6 * s
      const A = (slope / 1.08) ** 2 + 1 / 1.55 ** 2,
        B = (2 * slope * x0) / 1.08 ** 2,
        C = (x0 / 1.08) ** 2 - 1
      const discriminant = B * B - 4 * A * C
      if (discriminant < 0) continue
      const root = Math.sqrt(discriminant)
      const lo = Math.max(0, (-B - root) / (2 * A)),
        hi = (-B + root) / (2 * A)
      if (hi > lo)
        beam(x0 + slope * lo, 6.52 + lo, -1.71, x0 + slope * hi, 6.52 + hi, -1.71, 0.032, 0.035, trim)
    }
    for (let i = 0; i < 4; i++) {
      const y = 1.57 + i * 1.43
      oval(2.29 * s, y, -0.9, 0.054, 0.67, 0.5, bronze)
      oval(2.264 * s, y + 0.057, -0.9, 0.046, 0.556, 0.414, base)
    }
  }
  // The stepped crown is a series of folded fins, with the lower pairs
  // wrapping around the two sides in A45536.
  box(0, 12.39, -0.87, 8.25, 0.12, 1.95, bronze)
  for (let i = -10; i <= 10; i++) {
    const h = 1.04 - 0.46 * (i / 10) ** 4
    box(i * 0.38, 12.51, -0.134, 0.27, h, 0.27, gilt, 45)
  }
  for (const s of both) {
    for (let i = 1; i <= 3; i++) box(s * 3.865, 12.51, -0.134 - i * 0.452, 0.28, 0.62, 0.28, gilt, 45)
    for (let j = 0; j < 3; j++) {
      const x = (3.61 + j * 0.175) * s
      box(x, 10.35 - j * 0.105, 0.02, 0.024, 2.05 + j * 0.105, 0.044, bronze)
    }
  }
}

function hall() {
  // Rounded shoulders of the 15 by 10 metre entrance hall.
  for (const [y, h, r, c] of [
    [0, 1, 1.34, base],
    [1, 10.49, 1.3, plaster],
    [11.49, 0.13, 1.39, trim],
  ]) {
    box(0, y, -6.8, 12.4, h, 7.4 + 2 * r, c)
    box(0, y, -6.8, 12.4 + 2 * r, h, 7.4, c)
    for (const s of both) for (const t of both) drum(s * 6.2, y, -6.8 + t * 3.7, r, h, c, 24)
  }
  // River-facing ceramic fountain niche, A46152S. Figure not yet modeled.
  group(-7.5, 0, -7, 90, () => {
    oval(0, 4.2, 0.035, 3.66, 4.72, 0.08, 0x334257)
    box(0, 1, 0.11, 2.92, 5.58, 0.075, 0xb8925d)
    oval(0, 4.75, 0.1, 2.92, 3.7, 0.088, 0xb8925d)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.2
      const rise = Math.sqrt(1 - (x / 1.46) ** 2)
      box(x, 1, 0.15, 0.034, 5.5 + 1.36 * rise, 0.04, bronze)
      box(x, 7.15 + 1.36 * (rise - 1), 0.15, 0.034, 0.34, 0.04, bronze)
    }
    arch(1.46, 1.85, 6.58, 0.16, 0.16, 0.23, base)
    arch(1.85, 2.36, 6.58, 0.11, 0.11, 0.35, base)
    for (const s of both) {
      box(s * 1.5, 1, 0.16, 0.19, 5.58, 0.24, base)
      drum(s * 2.7, 0.43, 0.33, 0.092, 12.44, bronze)
      box(s * 2.7, 0, 0.33, 0.46, 0.55, 0.46, base)
    }
  })
}

export function britain(p: Place) {
  group(p.w / 2 - 1.75, 0, 0, -90, () => {
    const length = p.w - 1.75
    box(0, 0, -(length + 11.8) / 2, p.d, 8.85, length - 11.8, plaster)
    box(0, 8.85, -(length + 11.8) / 2, p.d + 0.22, 0.17, length - 11.8, base)
    // Only the three tall south bays seen in A45536 and A46152S.
    for (const z of [-15, -20.5, -26]) {
      box(-p.d / 2, 1.22, z, 0.12, 5.33, 2.06, lead)
      for (const i of [-1, 0, 1]) box(-p.d / 2 - 0.075, 1.22, z + i * 0.5, 0.081, 5.33, 0.056, bronze)
      box(-p.d / 2 - 0.09, 1.15, z, 0.23, 0.13, 2.27, base)
    }
    // The lantern over the concert hall, approximated from the section and A45536.
    box(0, 8.85, -36, 11.6, 3.1, 11.5, plaster)
    box(0, 11.95, -36, 5.2, 6.3, 5.2, 0x847f74)
    for (const s of both)
      for (const t of both) {
        box(2.59 * s, 11.95, -36 + 2.59 * t, 0.31, 7.24, 0.31, base)
        oval(2.59 * s, 19.19, -36 + 2.59 * t, 0.25, 0.58, 0.25, gilt)
      }
    for (const s of both) {
      for (let i = -1; i <= 1; i++) {
        box(s * 2.62, 11.95, -36 + i, 0.11, 6.3, 0.08, bronze)
        box(i, 11.95, -36 + 2.62 * s, 0.08, 6.3, 0.11, bronze)
      }
      for (let i = 1; i <= 6; i++) {
        box(s * 2.62, 11.95 + i, -36, 0.08, 0.064, 5.2, bronze)
        box(0, 11.95 + i, -36 + 2.62 * s, 5.2, 0.064, 0.08, bronze)
      }
    }
    drum(0, 18.25, -36, 3.68, 4.1, 0x807768, 4, 0.18)
    drum(0, 22.35, -36, 0.1, 1.37, bronze)
    hall()
    entrance()
  })
}

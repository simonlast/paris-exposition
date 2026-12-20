import { beam, both, box, drum, group } from './kit'

// Roux-Spitz, Bâtiments et jardins, figs. 26–27. Coordinates are relative
// to the central hall, +z toward the entrance stair. Heights from A47152S
// and A45587S. The 45 degree turn toward the bridge is an interpretation.
const wall = 0xe4d8c4,
  lip = 0xf0e6d6,
  base = 0x514941,
  casing = 0x836f52
const steel = 0xc4bfb0,
  pane = 0x494341,
  frame = 0x91856e,
  leaves = 0x506038

// Slim cut strokes of the lettering within the transom, in a 6 by 8 grid.
// Each pair of digits is a vertex. Spaces separate strokes.
const strokes: Record<string, string> = {
  A: '003860 1353',
  B: '000848675504 045463514000',
  C: '6748180602104061',
  D: '000838576642513000',
  E: '68080060 0454',
  H: '0008 6068 0464',
  I: '3038',
  L: '080060',
  M: '0008326860',
  N: '00086068',
  O: '022040626648280602',
  P: '00084867655404',
  R: '00084867655404 3460',
  T: '0868 3830',
  S: '67481806054462504001',
  U: '080220406268',
  "'": '3836',
}
function letters(text: string, y: number, width: number, height: number, depth: number) {
  const advance = width / text.length
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ') continue
    for (const path of strokes[text[i]].split(' ')) {
      const x = (k: number) => -width / 2 + advance * (i + 0.12 + Number(path[k]) * 0.127)
      const h = (k: number) => y + (Number(path[k]) * height) / 8
      for (let j = 2; j < path.length; j += 2)
        beam(x(j - 2), h(j - 1), depth, x(j), h(j + 1), depth, height * 0.09, 0.017, steel)
    }
  }
}
function transom() {
  // Major arcs and intersecting leads traced in the rectified field of
  // A47152S. The mosaic figures within the lights are unresolved.
  const w = 5.34,
    h = 4.35
  box(0, 4.2, 7.016, w, h, 0.035, 0x5a5651)
  // Larger panes behind the arcing framework. The small cut pieces in
  // the photograph break up the reflections across each of these fields.
  for (const [x, y, width, height, angle, tint] of [
    [0.45, 0.68, 0.59, 1.14, 0.44, 0x514f4a],
    [0.65, 0.53, 0.56, 1.08, -0.32, 0x605e59],
    [0.34, 0.42, 0.62, 0.57, 0.47, 0x615d58],
    [0.78, 0.26, 0.67, 0.42, 0.69, 0x51504e],
    [0.21, 0.21, 0.65, 0.46, -0.46, 0x615c57],
    [0.53, 0.37, 0.66, 0.59, 0.32, 0x56524c],
    [0.87, 0.7, 0.83, 0.58, 0.48, 0x605d59],
    [0.59, 0.81, 1, 0.47, -0.36, 0x635f55],
    [0.35, 0.83, 0.61, 0.7, -0.94, 0x56504a],
    [0.17, 0.65, 0.73, 0.63, 0.85, 0x635f5a],
  ])
    box((x - 0.5) * w, 4.2 + y * h - height / 2, 7.039, width, height, 0.009, tint, 0, 0.003, angle)
  function lead(x: number, y: number, X: number, Y: number, t: number) {
    beam(
      (x - 0.5) * w,
      4.2 + y * h,
      7.064,
      (X - 0.5) * w,
      4.2 + Y * h,
      7.064,
      t,
      0.047,
      t < 0.03 ? 0x90877a : steel,
    )
  }
  for (const [x, y, X, Y] of [
    [0, 0, 1, 0],
    [0, 1, 1, 1],
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0.07, 0.98, 0.29, 0.75],
    [0.46, 0.01, 0.78, 0.9],
    [0.87, 0.32, 1, 0.42],
    [0.89, 0.38, 1, 0.31],
  ])
    lead(x, y, X, Y, 0.057)
  for (const [x, y, X, Y] of [
    [0, 0.23, 0.22, 0.41],
    [0.61, 0.66, 0.74, 0.73],
    [0.7, 0.29, 0.71, 0.58],
    [0.33, 0.56, 0.5, 0.56],
    [0.91, 0.4, 0.98, 0.69],
    [0.75, 0.67, 0.85, 0.49],
    [0.33, 0.79, 0.39, 0.57],
    [0.52, 0.3, 0.7, 0.33],
    [0.12, 0.59, 0.26, 0.49],
  ])
    lead(x, y, X, Y, 0.018)
  for (const [cx, cy, r, start, end] of [
    [0.483, 0.07, 0.432, 0, 180],
    [0.57, 0.565, 0.321, -27, 190],
    [0.37, 0.56, 0.277, 125, 218],
    [0.27, 0.69, 0.242, 101, 196],
    [0.074, 0.44, 0.176, 61, 116],
    [0.934, 0.55, 0.162, 67, 106],
  ]) {
    const n = Math.ceil((end - start) / 8)
    const angle = (i: number) => ((start + ((end - start) * i) / n) * Math.PI) / 180
    const x = (i: number) => cx + r * Math.cos(angle(i)),
      y = (i: number) => cy + ((r * w) / h) * Math.sin(angle(i))
    for (let j = 0; j < n; j++) lead(x(j), y(j), x(j + 1), y(j + 1), 0.065)
  }
  for (const [cx, cy] of [
    [0.42, 0.64],
    [0.48, 0.64],
    [0.45, 0.69],
    [0.41, 0.75],
    [0.47, 0.76],
    [0.61, 0.38],
    [0.67, 0.4],
    [0.28, 0.31],
    [0.22, 0.3],
    [0.19, 0.21],
    [0.12, 0.66],
    [0.83, 0.61],
    [0.77, 0.6],
    [0.14, 0.91],
    [0.87, 0.93],
  ]) {
    const x = (i: number) => cx + 0.034 * Math.cos((i * Math.PI) / 4),
      y = (i: number) => cy + 0.042 * Math.sin((i * Math.PI) / 4)
    for (let i = 0; i < 8; i++) lead(x(i), y(i), x(i + 1), y(i + 1), 0.015)
  }
  for (const [y, width, height] of [
    [4.31, 4.95, 0.32],
    [4.68, 1.98, 0.58],
  ]) {
    for (const z of [y, y + height]) box(0, z, 7.102, width, 0.023, 0.018, steel)
    for (const s of both) box((s * width) / 2, y, 7.102, 0.025, height, 0.018, steel)
  }
  box(0, 4.84, 7.102, 1.98, 0.02, 0.018, steel)
  letters('AU BON MARCHE', 4.34, 4.9, 0.265, 7.11)
  letters("ATELIER D'ART", 4.71, 1.91, 0.113, 7.11)
  letters('POMONE', 4.88, 1.92, 0.345, 7.11)
}
function entrance() {
  transom()
  group(-1.54, 0, 0, 0, () => letters('SORTIE', 3.94, 0.84, 0.135, 7.093))
  group(1.54, 0, 0, 0, () => letters('ENTREE', 3.94, 0.84, 0.135, 7.093))
  // Open leaf at the left jamb. The other leaf is almost edge-on.
  group(-2.61, 1.42, 7.1, -79, () => {
    for (const y of [0, 2.69]) box(-1.1, y, 0, 2.24, 0.063, 0.07, frame)
    for (const x of [-2.2, 0]) box(x, 0, 0, 0.063, 2.7, 0.07, frame)
    for (let i = 0; i < 5; i++) {
      const t = i * 0.32
      beam(-0.1, 2.55 - t * 0.28, 0, -0.54 - t, 1.74 - t * 0.39, 0, 0.037, 0.037, casing)
      beam(-0.54 - t, 1.74 - t * 0.39, 0, -0.98 - t * 0.62, 0, 0, 0.037, 0.037, casing)
    }
  })
  box(0, 1.42, 7.016, 5.34, 2.78, 0.036, pane)
  for (let k = -2; k <= 2; k++) box(k * 0.19, 1.42, 7.055, 0.054, 2.78, 0.075, steel)
  for (const s of both) {
    box(s * 1.54, 1.42, 7.045, 0.98, 2.18, 0.025, 0x272527)
    box(s * 1.54, 3.6, 7.06, 1.04, 0.063, 0.08, steel)
    for (const x of [1.02, 2.06, 2.65]) box(x * s, 1.42, 7.064, 0.05, 2.78, 0.07, steel)
    // Clipped corners of the two staircase enclosures. Their successive
    // setbacks are visible in the section as well as the exterior view.
    for (const [z, y, top] of [
      [9.99, 1.42, 6.05],
      [9.22, 6.05, 7.13],
      [8.43, 7.13, 8.23],
    ]) {
      const x = 4.8,
        r = 1.66
      box(s * x, y, (z + 7) / 2, r * 2, top - y, z - 7, wall)
      box(s * x, y, z + 0.34, 2, top - y, 0.69, wall)
      box(s * x, top - 0.15, (z + 7) / 2, 3.48, 0.15, z - 6.86, casing)
      box(s * x, top - 0.15, z + 0.48, 2.08, 0.15, 0.59, casing)
      box(s * x, Math.max(y, 4.26), z + 0.693, 1.53, top - Math.max(y, 4.26) - 0.13, 0.04, pane)
      for (let j = -2; j <= 2; j++) {
        const x0 = x * s + j * 0.28,
          bottom = Math.max(y, 4.26),
          crest = top - 0.19
        for (const dir of both)
          beam(x0, bottom, z + 0.72, x0 + 0.14 * dir, crest, z + 0.72, 0.024, 0.02, casing)
      }
      for (const side of both) {
        const a = side * s
        box(x * s + a, z === 9.99 ? 0 : y, z + 0.706, 0.15, top - (z === 9.99 ? 0 : y), 0.091, casing)
        box(x * s + a, y, z, 0.96, top - y, 0.96, wall, 45)
        box(x * s + a, top - 0.15, z, 1.03, 0.14, 1.03, casing, 45)
      }
      box(s * x, top - 0.12, z + 0.76, 2.04, 0.046, 0.045, frame)
    }
    box(s * 4.8, 0, 8.5, 3.37, 1.42, 3.01, base)
    box(s * 4.8, 0, 10.34, 2.13, 1.42, 0.69, base)
    for (const a of both) box(s * 4.8 + a, 0, 10, 0.965, 1.42, 0.965, base, 45)
    box(s * 4.72, 0, 10.52, 1.39, 1.42, 2.08, base)
    box(s * 4.72, 1.42, 11.02, 1.4, 0.12, 1.2, casing)
    for (let j = -2; j <= 2; j++)
      box(s * 4.72 + j * 0.205, 1.54, 11.04, 0.176, 1.43 - 0.12 * Math.abs(j), 0.85, frame)
  }
  box(0, 0, 8.32, 6.25, 1.42, 2.94, base)
  for (let k = 0; k < 9; k++) {
    const z = 12.18 - 0.28 * k,
      w = 9.36 - 0.39 * k,
      y = (k * 1.42) / 9
    box(0, 0, z - 0.14, w, y + 0.129, 0.284, frame)
    box(0, y + 0.129, z - 0.131, w + 0.025, 1.42 / 9 - 0.129, 0.302, lip)
    for (let i = -7; i <= 7; i++) box((i * w) / 16, y, z + 0.005, 0.041, 0.127, 0.013, base)
  }
}
// Roof planting has a broken silhouette in both plates. Vary its profile
// locally so that edits here cannot perturb the seeded landscape.
function hedge(y: number, z: number, w: number) {
  const n = Math.ceil(w / 0.38)
  for (let i = 0; i < n; i++) {
    const t = i * 2.399 + y + z
    box(
      ((i + 0.5) / n - 0.5) * w,
      y,
      z + 0.045 * Math.cos(3 * t),
      0.57,
      0.42 + 0.084 * Math.sin(t) + 0.039 * Math.sin(t * 3),
      0.62,
      i % 2 ? leaves : 0x646f41,
      9 * Math.sin(t),
      0,
      0.071 * Math.cos(t),
    )
  }
}
function wing(backLettering: boolean) {
  // Side salons and the back room have three tall glazed openings.
  for (const [r, y, h, c] of [
    [10, 0, 1.42, base],
    [9.92, 1.42, 4.4, wall],
    [10, 5.82, 0.18, lip],

    [7.9, 6, 2.24, wall],
    [7.97, 8.24, 0.16, lip],
  ]) {
    const w = 8.4
    box(0, y, (r + 6.98) / 2, w, h, r - 6.98, c)
  }
  hedge(6, 9.38, 7.64)
  for (const s of both) box(s * 3.69, 6, 8.72, 0.6, 0.44, 1.49, leaves)
  for (const x of [-2.16, 0, 2.16]) {
    box(x, 1.42, 9.927, 1.11, 3.05, 0.027, pane)
    box(x, 1.42, 9.946, 0.038, 3.05, 0.028, steel)
    for (const y of [2.18, 2.94, 3.7]) box(x, y, 9.946, 1.11, 0.039, 0.028, steel)
    for (const a of both) box(x + 0.56 * a, 1.42, 9.95, 0.062, 3.05, 0.079, frame)
  }
  if (backLettering) letters('AU BON MARCHE', 4.88, 4.72, 0.225, 9.95)
}
export function pomone() {
  group(0, 0, 0, 135, () => {
    box(0, 0, 0, 14, 1.42, 14, base)
    box(0, 1.42, 0, 14, 8.04, 14, wall)
    box(0, 9.46, 0, 14.2, 0.19, 14.2, lip)
    // Short planters flanking the steps and returning along the rear
    // corner. Keep the salon windows and the terrace approach clear.
    for (const s of both) {
      box(s * 6.55, 0, 8.7, 1.88, 0.34, 4.95, wall)
      group(s * 6.55, 0, 0, 0, () => {
        for (let j = 0; j < 4; j++) hedge(0.34, 9 + j * 0.59, 1.6)
      })
    }
    group(7.48, 0, -7.48, -135, () => {
      box(0, 0, 0, 8.34, 0.29, 2.81, wall)
      for (let j = -1; j <= 1; j++) hedge(0.29, j * 0.66, 8.02)
    })
    for (const side of [90, 180, 270]) group(0, 0, 0, side, () => wing(side !== 90))
    for (const side of [0, 90, 180, 270])
      group(0, 0, 0, side, () => {
        hedge(9.65, 6.48, 13.15)
        for (let k = -5; k <= 5; k++)
          for (const s of both)
            beam(k * 1.24, 9.14, 7.022, k * 1.24 + s * 0.62, 9.36, 7.022, 0.065, 0.059, lip)
      })
    const radius = 5.95 / Math.cos(Math.PI / 8)
    drum(0, 9.65, 0, radius, 2.35, wall, 8)
    drum(0, 12, 0, radius + 0.11, 0.1, lip, 8)
    drum(0, 12.1, 0, radius - 0.14, 0.4, wall, 8)
    for (let j = 0; j < 8; j++)
      group(0, 0, 0, 45 * j, () => {
        box(0, 10.16, 5.956, 3.97, 0.87, 0.022, pane)
        for (const s of both) {
          box(s * 0.65, 10.16, 5.979, 0.042, 0.87, 0.052, steel)
          box(s * 2.34, 9.65, 5.982, 0.183, 2.35, 0.142, lip)
        }
      })
    entrance()
  })
}

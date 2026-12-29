import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { leads, move, plate, stepped } from './espagneTile.ts'
import { floor } from './espagnePlan.ts'

// Leaded windows by Maumejean Hermanos and the bronze door. The leads of the east side are
// traced from A45645S, down to where the standard trees hide them. Below that the lines
// carry on in the same manner, which is inferred. The great north window and the light with a
// cartouche follow the plate of the patio in La Construction moderne.
const lead = 0xaab0ae
const glassy = 0x7f93a4

// Traced runs in the pixels of the squared-up plate: 700 by 800 for the middle, 420 by 800 for a side.
const wide: number[][] = [
  [10, 20, 90, 65, 150, 100, 185, 165, 215, 235, 270, 300, 340, 345],
  [20, 80, 75, 135, 120, 205, 180, 270, 250, 320, 330, 350],
  [15, 165, 60, 190, 110, 250, 165, 315, 215, 350],
  [75, 135, 150, 210, 215, 285, 300, 335, 380, 350],
  [15, 300, 60, 340, 115, 365, 170, 372],
  [205, 40, 260, 95, 330, 140, 400, 205, 470, 265, 540, 320, 610, 362, 685, 378],
  [225, 105, 222, 170, 245, 240, 290, 295, 350, 335, 420, 352],
  [320, 85, 350, 55, 385, 50, 405, 85, 440, 135, 490, 185, 540, 215, 595, 260, 640, 320, 685, 365],
  [395, 215, 390, 270, 410, 330, 440, 355],
  [440, 60, 455, 120, 490, 170, 530, 205],
  [470, 245, 555, 240, 610, 225],
  [520, 110, 560, 95, 595, 150, 610, 200, 650, 250, 690, 300],
  [600, 60, 625, 110, 660, 145, 695, 165],
  [625, 55, 655, 95, 695, 120],
  [480, 265, 520, 330, 570, 375],
  [10, 355, 130, 365, 280, 352, 430, 372, 560, 385, 695, 392],
  [10, 380, 110, 385, 230, 400, 330, 392, 470, 402, 690, 410],
  [170, 430, 240, 405, 330, 392, 400, 412, 330, 432, 240, 438, 170, 430],
  [15, 410, 90, 430, 170, 452, 210, 470],
  [210, 470, 260, 440, 330, 430, 385, 465],
  [385, 465, 460, 430, 560, 425, 690, 440],
  [10, 488, 150, 500, 330, 490, 520, 505, 690, 500],
  [10, 515, 170, 528, 350, 520, 540, 535, 690, 525],
  [120, 560, 240, 545, 420, 565, 560, 555, 690, 575],
  [130, 610, 265, 605],
  [380, 610, 545, 605],
  [20, 650, 28, 595, 55, 555, 90, 560, 118, 600, 122, 660],
  [265, 640, 275, 585, 315, 560, 355, 590, 375, 640, 365, 685],
  [545, 690, 550, 630, 590, 598, 625, 630, 645, 690],
  [122, 660, 200, 690, 290, 690, 365, 685, 420, 720, 480, 750, 560, 760],
  [365, 685, 450, 690, 545, 690],
  [560, 715, 620, 740, 660, 790],
  [640, 700, 680, 745, 696, 770],
]
const slim: number[][] = [
  [45, 120, 110, 130, 150, 150, 190, 170, 250, 170, 330, 180, 415, 205],
  [45, 155, 100, 158, 150, 178],
  [150, 178, 95, 205, 62, 260, 50, 320, 62, 380, 100, 410],
  [180, 180, 135, 215, 105, 270, 95, 330, 120, 385, 170, 385],
  [170, 385, 240, 400, 310, 412, 415, 405],
  [120, 385, 118, 440, 130, 500],
  [195, 395, 215, 435, 280, 445, 415, 432],
  [230, 110, 270, 150, 285, 165],
  [190, 70, 250, 100, 300, 150],
  [320, 130, 350, 160, 345, 185],
  [340, 130, 380, 140, 418, 150],
  [40, 520, 110, 505, 150, 520, 190, 560, 230, 600],
  [265, 440, 270, 500, 255, 540, 285, 560, 330, 590, 355, 630],
  [270, 495, 340, 505, 418, 490],
  [290, 545, 350, 540, 418, 520],
  [40, 605, 100, 610, 150, 640, 210, 670, 270, 695, 330, 690],
  [45, 545, 100, 580, 130, 630],
  [150, 520, 160, 580, 185, 640],
  [255, 540, 240, 600, 220, 660],
  [320, 600, 290, 650, 270, 695],
  [355, 630, 350, 670, 390, 700],
  [40, 680, 90, 715, 170, 735, 240, 745],
  [240, 745, 300, 735, 390, 740],
  [395, 640, 418, 632],
]
type Frame = { l: number; r: number; b: number; t: number; seen: number }
const scaled = (runs: number[][], w: number, h: number, { l, r, t, seen }: Frame, flip = false) =>
  runs.map((run) =>
    run.map((v, i) => {
      if (i % 2) return t - (v / h) * seen
      const u = flip ? 1 - v / w : v / w
      return l + u * (r - l)
    }),
  )
// Rounds off a run so that no lead has a corner.
const soft = (run: number[]) => {
  const p: P[] = []
  for (let i = 0; i < run.length; i += 2) p.push([run[i], run[i + 1]])
  if (p.length < 3) return run
  const out: number[] = [...p[0]]
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]
    for (const t of [0.34, 0.67, 1])
      for (const k of [0, 1])
        out.push(
          0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
        )
  }
  return out
}
function sheet(f: Form, { l, r, b, t }: Omit<Frame, 'seen'>, z: number, colour = glassy) {
  f.use('pane', colour)
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
  f.quad([r, b, z - 0.004], [l, b, z - 0.004], [l, t, z - 0.004], [r, t, z - 0.004])
  f.use('plaster', 0x47505a)
  for (const x of [l + 0.018, r - 0.018]) f.box(x, b, z, 0.036, t - b, 0.05, 0.004)
  for (const y of [b, t - 0.036]) f.box((l + r) / 2, y, z, r - l, 0.036, 0.05, 0.004)
}
// Low waves with a leaf between them, under the traced part.
function swell(l: number, r: number, b: number, t: number) {
  const runs: number[][] = []
  const n = Math.round((t - b) / 0.085)
  for (let j = 0; j < n; j++) {
    const y = b + 0.06 + ((t - b - 0.06) * j) / n
    const run: number[] = []
    for (let i = 0; i <= 10; i++)
      run.push(
        l + ((r - l) * i) / 10,
        y + 0.026 * Math.sin(i * 0.95 + j * 1.7) + 0.012 * Math.sin(i * 2.1 + j),
      )
    runs.push(run)
  }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < 3; i++) {
      const x = l + (r - l) * ((i + 0.3 + 0.37 * (j % 2)) / 3),
        y = b + 0.07 + ((t - b - 0.06) * j) / n
      runs.push([x, y, x + 0.03, y + 0.04, x + 0.035, y + 0.085])
    }
  return runs
}
export function eastGlass(f: Form, hole: readonly P[]) {
  const [l, b] = [hole[0][0], hole[0][1]],
    [r, t] = [hole[2][0], hole[2][1]]
  const z = -0.15
  sheet(f, { l, r, b, t }, z)
  const seen = 1.2
  leads(
    f,
    [...scaled(wide, 700, 800, { l, r, b, t, seen }).map(soft), ...swell(l, r, b, t - seen * 0.96)],
    z + 0.008,
    0.008,
    lead,
  )
  f.use('plaster', 0x47505a)
  for (const x of [l + (r - l) / 3, l + (2 * (r - l)) / 3]) f.box(x, b, z - 0.02, 0.014, t - b, 0.02)
}
export function eastLight(
  f: Form,
  x: number,
  pane: { l: number; r: number; b: number; t: number },
  side: number,
) {
  const area = { l: x + pane.l, r: x + pane.r, b: pane.b, t: pane.t, seen: 1.3 }
  sheet(f, area, -0.15)
  leads(
    f,
    [
      ...scaled(slim, 420, 800, area, side < 0).map(soft),
      ...swell(area.l, area.r, area.b, area.t - 1.24),
    ],
    -0.142,
    0.007,
    lead,
  )
}
// The side door to the west, from the sharp corner of A45634S: one broad leaf painted dark blue, studded
// along its free edge and foot, with a tall grooved field over an oval moulding. Above it boards in
// chevrons, paler, with a stud at every end. The knot in the oval is too small to read and stays plain.
export function westDoor(f: Form) {
  const [l, r, b, t, head] = [-0.68, 0.68, floor, 3.3, 2.6]
  const [frame, boards, leaf, line] = [0x7b838c, 0x868d95, 0x525a6c, 0x949eae]
  f.use('plaster', frame)
  for (const x of [l + 0.03, r - 0.03]) f.box(x, b, -0.2, 0.06, t - b, 0.1, 0.006)
  f.box(0, head, -0.2, r - l, 0.07, 0.1, 0.006)
  f.box(0, t - 0.05, -0.2, r - l, 0.05, 0.1, 0.006)
  const stud = (x: number, y: number, z: number) =>
    f.lathe(
      x,
      z,
      [
        [y - 0.009, 0.001],
        [y - 0.006, 0.008],
        [y, 0.011],
        [y + 0.006, 0.008],
        [y + 0.009, 0.001],
      ],
      8,
    )
  for (let y = b + 0.06; y < t; y += 0.115) stud(r - 0.03, y, -0.149)
  // Chevrons that point down: each board runs from the middle up to the side.
  const [low, high, half] = [head + 0.07, t - 0.05, r - 0.06]
  f.use('plaster', boards, 0.8)
  f.box(0, low, -0.225, 2 * half, high - low, 0.02)
  const wide = 0.118,
    rise = 0.95
  for (const s of [-1, 1])
    for (let k = -6; k < 6; k++) {
      const y0 = low + k * wide * 1.38
      const board: P[] = [
        [0.004, y0 + 0.006],
        [half, y0 + half * rise + 0.006],
        [half, y0 + half * rise + wide * 1.38 - 0.006],
        [0.004, y0 + wide * 1.38 - 0.006],
      ]
      const inside: P[] = within(within(board, 1, low, 1), 1, high, -1)
      if (inside.length < 3) continue
      f.use('plaster', boards, f.vary(0.07))
      const side = inside.map(([x, y]) => [s * x, y])
      f.slab(s > 0 ? side : side.reverse(), -0.215, 0.022, [], true)
      f.use('plaster', 0x9aa0a5)
      const ends: P[] = [
        [0.03, y0 + wide * 0.69 + 0.03],
        [half - 0.03, y0 + (half - 0.03) * rise + wide * 0.69],
      ]
      for (const [x, y] of ends) if (y > low + 0.02 && y < high - 0.02) stud(s * x, y, -0.191)
    }
  // The leaf.
  const [z, free, tall] = [-0.225, half - 0.045, head - b]
  f.use('plaster', 0x1f232b)
  f.box(0, b, z - 0.03, 2 * half, tall, 0.02)
  f.use('plaster', leaf)
  f.box((free - half) / 2, b + 0.012, z, free + half, tall - 0.016, 0.045, 0.006)
  const face = z + 0.023
  // Hammered from behind in two halves alike: a tall band that bends over at the top like a stem, two
  // upright lines beside it, a ringed roundel and a rail. Plate II-75 shows both halves square on and
  // the museum's scan of A45634S the lines of one. What fills the roundels can't be read.
  const middle = (free - half) / 2
  const ridge = (points: XYZ[], r: number) => f.tube(points, r, 6)
  const up = (k: number) => b + k * tall
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, lift = 0): XYZ => [middle + s * x, y, face + lift]
    f.use('plaster', line)
    const [cx, bend, turn] = [0.3, up(0.79), 0.125]
    for (const [r, wide] of [
      [turn, 0.017],
      [turn - 0.05, 0.012],
    ]) {
      const arc = Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (1 - i / 12)
        return at(cx + r * Math.cos(a), bend + r * 1.25 * Math.sin(a))
      })
      ridge([at(cx - r, up(0.62)), ...arc, at(cx + r, up(0.7)), at(cx + r * 0.72, up(0.51))], wide)
    }
    ridge([at(0.075, up(0.5)), at(0.075, up(0.94))], 0.014)
    ridge([at(0.125, up(0.5)), at(0.125, up(0.82))], 0.011)
    const [x, y] = [0.275, up(0.343)]
    const ring = (r: number) =>
      Array.from({ length: 33 }, (_, i) =>
        at(x + r * Math.cos((i * Math.PI) / 16), y + r * Math.sin((i * Math.PI) / 16)),
      )
    ridge(ring(0.215), 0.018)
    ridge(ring(0.165), 0.012)
    // The boss swells a little within its ring.
    f.use('plaster', leaf, 1.12)
    const dome = (r: number, a: number): XYZ => {
      const lift = 0.004 + 0.018 * (1 - (r / 0.15) ** 2)
      return [middle + s * x + r * Math.cos(a), y + r * Math.sin(a), face + lift]
    }
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 24; i++) {
        const [r0, r1] = [(k * 0.15) / 4, ((k + 1) * 0.15) / 4]
        const [a0, a1] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12]
        if (k) f.quad(dome(r0, a0), dome(r1, a0), dome(r1, a1), dome(r0, a1))
        else f.tri(dome(0, 0), dome(r1, a0), dome(r1, a1))
      }
  }
  f.use('plaster', line)
  ridge(
    [
      [middle - 0.5, up(0.19), face],
      [middle + 0.5, up(0.19), face],
    ],
    0.009,
  )
  f.use('plaster', 0x8d929a)
  for (let y = b + 0.06; y < head - 0.03; y += 0.115) stud(free - 0.03, y, face)
  for (let x = -half + 0.12; x < free - 0.1; x += 0.16) stud(x, b + 0.06, face)
  f.use('metal', 0x8b8b86)
  f.box(-0.49, b + 0.47 * tall - 0.03, face + 0.03, 0.13, 0.022, 0.022, 0.006)
}
// Keeps the part of a shape above (or below) a level.
function within(shape: P[], axis: 0 | 1, level: number, sign: number) {
  const out: P[] = []
  shape.forEach((a, i) => {
    const c = shape[(i + 1) % shape.length]
    const [da, dc] = [sign * (a[axis] - level), sign * (c[axis] - level)]
    if (da >= 0) out.push(a)
    if (da >= 0 !== dc >= 0) {
      const k = da / (da - dc)
      out.push([a[0] + k * (c[0] - a[0]), a[1] + k * (c[1] - a[1])])
    }
  })
  return out
}
// From inside the patio: broad panes with bent leads round a dark bird-like mass, by upright bars.
export function northGlass(f: Form) {
  const area = { l: -1.5, r: 1.5, b: 1.95, t: 4.1 }
  sheet(f, area, 0, 0xb7bda8)
  f.use('plaster', 0x3d3f3c)
  for (const x of [-0.9, -0.3, 0.3, 0.9]) f.box(x, area.b, 0, 0.026, area.t - area.b, 0.03, 0.003)
  // Traced from the plate of the patio, whose window shows its last two fields: u across, v down.
  const runs: number[][] = [
    [0, 9, 9, 6, 20, 9, 17, 18, 5, 17],
    [0, 24, 14, 26, 28, 33, 33, 45],
    [28, 33, 45, 25, 62, 27, 78, 36, 86, 50, 88, 66],
    [45, 25, 52, 15, 66, 14, 80, 22, 94, 27],
    [52, 34, 64, 30, 74, 36, 66, 42, 55, 40, 52, 34],
    [38, 38, 48, 44, 56, 46, 52, 56, 50, 68, 54, 78],
    [56, 46, 70, 44, 80, 50, 74, 58, 66, 54],
    [60, 54, 58, 64, 62, 76, 74, 84, 88, 88],
    [68, 57, 66, 68, 70, 78],
    [78, 58, 76, 68, 79, 78],
    [86, 60, 84, 72, 87, 82],
    [2, 38, 14, 42, 24, 52, 27, 64],
    [0, 52, 12, 54, 20, 64, 26, 74],
    [8, 62, 14, 74, 24, 82],
    [2, 66, 4, 80, 14, 86, 24, 82],
    [30, 70, 34, 82, 46, 90, 62, 90, 78, 86],
    [32, 78, 42, 94, 58, 99, 72, 96],
    [36, 62, 32, 70, 38, 78, 48, 76],
    [0, 94, 14, 98, 28, 97],
    [28, 97, 44, 103, 60, 101, 78, 104, 96, 100],
    [44, 103, 48, 114, 58, 120, 64, 112, 60, 101],
    [2, 106, 14, 110, 27, 116],
    [2, 116, 14, 122, 27, 126],
    [66, 104, 74, 116, 84, 128],
    [74, 104, 84, 114, 94, 122],
    [34, 104, 32, 116, 38, 128],
    [40, 112, 44, 122, 40, 130],
  ]
  const put = (l: number, r: number) =>
    runs.map((run) =>
      soft(run.map((v, i) => (i % 2 ? area.t - (v / 132) * (area.t - area.b) : l + (v / 97) * (r - l)))),
    )
  leads(f, [...put(-1.5, 0), ...put(1.5, 0)], 0.01, 0.0085, 0x33363a)
  f.at(0, 0, 0, 180, () => leads(f, [...put(-1.5, 0), ...put(1.5, 0)], 0.01, 0.0085, 0x5a6066))
  // Darker glass at the back of the figure and along the head.
  f.use('leaf', 0x2f3a45)
  for (const s of [-1, 1]) {
    const body: P[] = [
      [0.41, 3.55],
      [0.5, 3.66],
      [0.72, 3.64],
      [0.78, 3.4],
      [0.72, 3.18],
      [0.62, 2.95],
      [0.52, 3.05],
      [0.5, 3.3],
    ]
    f.slab(
      body.map(([x, y]) => [s * (1.5 - x), y]),
      0.006,
      0,
    )
  }
}

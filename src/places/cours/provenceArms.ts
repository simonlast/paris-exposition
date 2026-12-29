import type { Form } from './form.ts'

// The glazed tiles and the painted coats of arms on the tower of Provence, in the frame of its
// east face: x from the front towards the river, y up, z out of the wall. Read tile by tile from
// the museum's scan of A45671S, straightened through its camera.
type P = [number, number]

// The band: nineteen tiles wide, three high, up to the corner. The window sits in eight by six.
export const chequers = {
  wide: 0.2211,
  high: 0.2505,
  foot: 7.47,
  window: [12.53, 13.41, 8.23, 9.23],
} as const
const glazes: Record<string, number> = {
  D: 0x323f7a, // dark blue
  L: 0x6a7ab0, // pale blue
  T: 0x40586a, // blue green
  G: 0x434b32, // dark olive
  M: 0x465940, // green
  Y: 0x81812f, // yellow green
}
const band = ['TGYLMTYDLMDMYDTMYML', 'MLMDGYMGTMYDMLMYDMY', 'DGTYDGYDYTMGMYDGTYM']
const frame = ['GYTMYDGY', 'DLGYTGMT', 'GY....YD', 'LM....GY', 'DT....LM', 'MY....YT']
export function chequer(f: Form, south: number, north: number) {
  const { wide, high, foot, window } = chequers
  const columns = band[0].length
  const start = north - columns * wide
  const left = start + 4 * wide
  const upper = foot + 3 * high
  const cell = (glaze: string, x: number, y: number) => {
    f.use('tile', glazes[glaze], f.vary(0.1))
    f.box(x + wide / 2, y + 0.005, 0.012, wide - 0.01, high - 0.01, 0.03, 0.002)
  }
  // Pale mortar shows between the tiles.
  f.use('plaster', 0xcfccbf)
  const [l, r, , t] = window
  const top = upper + frame.length * high
  for (const [x0, x1, y0, y1] of [
    [Math.max(start, south), north, foot, upper],
    [left, l, upper, top],
    [r, left + 8 * wide, upper, top],
    [l, r, t, top],
  ])
    f.box((x0 + x1) / 2, y0, 0.012, x1 - x0, y1 - y0, 0.024)
  band.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) cell(row[i], start + i * wide, foot + (2 - j) * high)
  })
  frame.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] !== '.') cell(row[i], left + i * wide, upper + (frame.length - 1 - j) * high)
  })
  // The band turns the corner in one dark blue piece.
  f.use('tile', 0x27325c)
  f.box(north + 0.03, foot, -0.1, 0.05, 3 * high, 0.26, 0.004)
  arms(f)
}

// Window of two leaves, deep in the wall.
export function towerWindow(f: Form) {
  const [l, r, b, t] = chequers.window
  const z = -0.29
  f.use('plaster', 0x23282a)
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
  f.use('wood', 0x8b9d8c)
  const mid = (l + r) / 2
  for (const [x, w] of [
    [l + 0.035, 0.07],
    [mid - 0.034, 0.058],
    [mid + 0.034, 0.058],
    [r - 0.035, 0.07],
  ])
    f.box(x, b, z + 0.025, w, t - b, 0.05, 0.004)
  for (const y of [b, t - 0.06]) f.box(mid, y, z + 0.02, r - l, 0.06, 0.04, 0.004)
}

// Aix with its red pales, a white cross and the seated lion of Arles, each under a mural crown,
// and Provence below under a count's coronet. The writing round the last can't be read and is left out.
function arms(f: Form) {
  // The points were read on the straightened plate, which lies this far beside the wall.
  const at = ([x, y]: P): P => [x + 0.22, y - 0.07]
  const paint = (colour: number, layer: number, pts: P[]) => {
    f.use('plaster', colour)
    let area = 0
    pts.forEach(([x, y], i) => {
      const [X, Y] = pts[(i + 1) % pts.length]
      area += x * Y - X * y
    })
    f.slab((area > 0 ? pts : [...pts].reverse()).map(at), 0.004 * layer, 0.004)
  }
  const box = (l: number, r: number, b: number, t: number): P[] => [
    [l, b],
    [r, b],
    [r, t],
    [l, t],
  ]
  const shield = (x: number, k = 0): P[] => {
    const w = 0.225 - k
    const side: P[] = [
      [w, 7.155 - k],
      [w, 6.8],
      [w - 0.025, 6.75],
      [w - 0.08, 6.71 + k * 0.4],
      [0.035, 6.685 + k],
    ]
    return [
      ...side.map(([p, q]): P => [x + p, q]),
      [x, 6.655 + k],
      ...[...side].reverse().map(([p, q]): P => [x - p, q]),
    ]
  }
  // Aix.
  const aix = 12.1
  paint(0x6f4a35, 0, shield(aix))
  paint(0xa36a35, 1, shield(aix, 0.012))
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const x = aix + i * 0.1
    paint(0x8c4029, 2, box(x - 0.024, x + 0.024, Math.abs(i) > 1 ? 6.745 : 6.7, 6.99))
  }
  paint(0x716863, 2, box(aix - 0.213, aix - 0.08, 7, 7.143))
  paint(0xbabfcb, 2, box(aix - 0.076, aix + 0.07, 7, 7.143))
  paint(0xaaa5a2, 2, box(aix + 0.076, aix + 0.213, 7, 7.143))
  // The white cross.
  const cross = 12.753
  paint(0x74797c, 0, shield(cross))
  paint(0x868a8a, 1, shield(cross, 0.01))
  paint(0xb7bcca, 2, box(cross - 0.043, cross + 0.047, 6.68, 7.145))
  paint(0xb7bcca, 2, box(cross - 0.215, cross + 0.215, 6.905, 6.975))
  // Arles.
  const arles = 13.4
  paint(0x8f95a2, 0, shield(arles))
  paint(0xb4bac8, 1, shield(arles, 0.01))
  const hide = 0x8a7848
  paint(hide, 2, [
    [13.35, 7.04],
    [13.39, 7.048],
    [13.418, 7.025],
    [13.415, 6.975],
    [13.43, 6.925],
    [13.47, 6.87],
    [13.51, 6.83],
    [13.522, 6.785],
    [13.5, 6.762],
    [13.43, 6.762],
    [13.365, 6.775],
    [13.42, 6.79],
    [13.395, 6.83],
    [13.345, 6.88],
    [13.325, 6.935],
    [13.335, 6.965],
    [13.32, 7.0],
  ])
  paint(hide, 2, [
    [13.35, 6.9],
    [13.33, 6.872],
    [13.285, 6.915],
    [13.255, 6.945],
    [13.262, 6.968],
    [13.283, 6.96],
    [13.3, 6.932],
  ])
  paint(0x7f7d74, 2, [
    [13.27, 6.778],
    [13.3, 6.778],
    [13.355, 6.815],
    [13.345, 6.832],
    [13.3, 6.8],
    [13.27, 6.796],
  ])
  mural(paint, 12.095, 0x93794f, 0.115)
  mural(paint, 12.755, 0x92835a, 0.115)
  mural(paint, 13.4, 0x796e5a, 0.175)
  // Provence: gold lily and red label on blue, in an oval.
  const [cx, cy] = [12.775, 6.06]
  const egg = (k: number): P[] =>
    Array.from({ length: 32 }, (_, i): P => {
      const a = (i * Math.PI) / 16
      const down = Math.sin(a) < 0 ? 0.36 : 0.22
      return [cx + (0.258 - k) * Math.cos(a), cy + (down - k) * Math.sin(a)]
    })
  paint(0x7d8590, 0, egg(0))
  paint(0xb1b8c7, 1, egg(0.012))
  const red = 0xa05c2f
  paint(red, 2, box(12.63, 12.9, 6.168, 6.197))
  for (const x of [12.64, 12.772, 12.9])
    paint(red, 2, [
      [x - 0.016, 6.17],
      [x - 0.034, 6.118],
      [x + 0.034, 6.118],
      [x + 0.016, 6.17],
    ])
  const gold = 0x75693f
  const x = 12.777
  paint(gold, 2, [
    [x, 6.092],
    [x + 0.045, 6.035],
    [x + 0.028, 5.985],
    [x + 0.016, 5.93],
    [x + 0.022, 5.8],
    [x, 5.765],
    [x - 0.022, 5.8],
    [x - 0.016, 5.93],
    [x - 0.028, 5.985],
    [x - 0.045, 6.035],
  ])
  for (const s of [-1, 1])
    paint(
      gold,
      2,
      (
        [
          [0.014, 5.955],
          [0.04, 5.985],
          [0.085, 5.996],
          [0.12, 5.975],
          [0.13, 5.93],
          [0.112, 5.908],
          [0.098, 5.94],
          [0.07, 5.95],
          [0.045, 5.925],
          [0.014, 5.9],
        ] as P[]
      ).map(([p, q]): P => [x + s * p, q]),
    )
  paint(gold, 2, box(x - 0.06, x + 0.06, 5.838, 5.853))
  // Its coronet: nine pearls on spikes.
  rim(paint, 12.767, 6.345, 0.165, 0.2, 0.1, 0x8b7f55)
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) / 4
    const [a, b]: P[] = [
      [12.767 + 0.195 * t, 6.44 + 0.02 * (1 - t * t)],
      [12.767 + 0.268 * t, 6.5 + 0.045 * (1 - t * t)],
    ]
    paint(0x8b7f55, 0, [
      [a[0] - 0.016, a[1]],
      [a[0] + 0.016, a[1]],
      [b[0] + 0.004, b[1]],
      [b[0] - 0.004, b[1]],
    ])
    paint(
      0x7d7663,
      1,
      Array.from({ length: 10 }, (_, k): P => {
        const g = (k * Math.PI) / 5
        return [b[0] + 0.017 * Math.cos(g), b[1] + 0.026 * Math.sin(g)]
      }),
    )
  }
}
type Paint = (colour: number, layer: number, pts: P[]) => void
// The round body of a crown, seen a little from below, with its dark inside.
function rim(
  paint: Paint,
  x: number,
  y: number,
  foot: number,
  head: number,
  high: number,
  tone: number,
) {
  const n = 12
  const row = (half: number, base: number, bow: number) =>
    Array.from({ length: n + 1 }, (_, i): P => {
      const t = (2 * i) / n - 1
      return [x + half * t, base + bow * (1 - t * t)]
    })
  paint(tone, 0, [...row(foot, y, -0.01), ...row(head, y + high, 0.022).reverse()])
  paint(0x4b3a30, 1, [
    ...row(foot * 0.97, y + 0.004, -0.008).slice(1, -1),
    ...row(foot * 0.97, y + 0.005, 0.022).reverse(),
  ])
}
// A town's crown with five battlements. The tall one of Arles has three low ones and two rows of windows.
function mural(paint: Paint, x: number, tone: number, high: number) {
  const tall = high > 0.15
  const [foot, head] = [0.17, 0.215]
  rim(paint, x, 7.225, foot, head, high, tone)
  const count = tall ? 3 : 5
  for (let i = 0; i < count; i++) {
    const t = (2 * i) / (count - 1) - 1
    const [a, b] = [x + (head - 0.02) * t, x + (head + 0.008) * t]
    const base = 7.225 + high - 0.01 + 0.022 * (1 - t * t)
    const up = tall ? 0.03 : 0.058
    const [p, q] = tall ? [0.026, 0.03] : [0.02, 0.027]
    paint(tone, 0, [
      [a - p, base],
      [a + p, base],
      [b + q, base + up],
      [b - q, base + up],
    ])
  }
  if (!tall) return
  for (const [y, half] of [
    [7.29, 0.165],
    [7.35, 0.185],
  ])
    for (let i = 0; i < 9; i++) {
      const t = (i - 4) / 4.3
      const c: P = [x + half * t, y + 0.016 * (1 - t * t)]
      paint(0x4d443c, 1, [
        [c[0] - 0.006, c[1] - 0.014],
        [c[0] + 0.006, c[1] - 0.014],
        [c[0] + 0.006, c[1] + 0.014],
        [c[0] - 0.006, c[1] + 0.014],
      ])
    }
}

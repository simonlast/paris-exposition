import { Shape } from './shape.ts'

// Brandt's iron. A47920 and A46338S show square cage piers with a glass
// cap, and leaves hung with glass drops between overlapping scrolls.
export const pier = { w: 0.66, h: 1.74 }
export function cage() {
  const g = new Shape()
  const r = pier.w / 2
  g.block(0, 0, 0, pier.w, 0.24, pier.w)
  g.prism(
    [
      [-r - 0.03, r + 0.03],
      [r + 0.03, r + 0.03],
      [r + 0.03, -r - 0.03],
      [-r - 0.03, -r - 0.03],
    ],
    pier.h - 0.07,
    pier.h,
    true,
  )
  g.block(0, 0.24, 0, pier.w * 0.45, pier.h - 0.3, pier.w * 0.45)
  g.block(0, pier.h, 0, 0.46, 0.035, 0.46)
  for (const turn of [0, 90, 180, 270])
    g.at(0, 0, 0, turn, () =>
      g.at(0, 0, r, 0, () => {
        g.block(-r + 0.025, 0.24, -0.025, 0.05, pier.h - 0.3, 0.05)
        const n = 5
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.112
          g.block(x, 0.24, -0.02, 0.03, pier.h - 0.3, 0.035)
          for (let k = 0; k < 6; k++) {
            const y = 0.33 + k * 0.225
            g.sweep(
              [
                [x - 0.042, y + 0.15],
                [x - 0.05, y + 0.09],
                [x - 0.03, y + 0.02],
                [x, y],
                [x + 0.03, y + 0.02],
                [x + 0.05, y + 0.09],
                [x + 0.042, y + 0.15],
              ],
              [
                [-0.009, 0.004],
                [0.009, 0.004],
                [0.009, -0.03],
                [-0.009, -0.03],
              ].reverse(),
              false,
            )
          }
        }
      }),
    )
  return g.geometry()
}
// Eight pale lobes between dark ribs.
export function capGlass() {
  const g = new Shape()
  for (let k = 0; k < 8; k++)
    g.at(0, pier.h + 0.03, 0, k * 45, () => {
      const row = (t: number) => {
        const y = 0.27 * Math.sin((t * Math.PI) / 2),
          r = 0.2 * (0.25 + 0.75 * Math.cos((t * Math.PI) / 2) ** 0.7)
        return [-1, -0.6, 0, 0.6, 1].map((u) => [u * r * 0.33, y, r + 0.035 * (1 - u * u)])
      }
      g.sheet([0, 0.25, 0.5, 0.75, 0.95].map(row))
    })
  return g.geometry()
}
export function capRibs() {
  const g = new Shape()
  g.prism(
    Array.from({ length: 16 }, (_, i) => [
      0.185 * Math.cos((-i * Math.PI) / 8),
      0.185 * Math.sin((-i * Math.PI) / 8),
    ]),
    pier.h + 0.03,
    pier.h + 0.285,
    false,
    0.32,
  )
  return g.geometry()
}

export const leaf = { w: 1.34, h: 1.72 }
const cell = { x: leaf.w / 3, y: 0.235 }
const cells = (fn: (x: number, y: number) => void) => {
  for (let k = 0; k < 6; k++)
    for (let i = -2; i <= 2; i++) {
      const x = (i + (k % 2 ? 0.5 : 0)) * cell.x
      if (Math.abs(x) < leaf.w / 2 - 0.02) fn(x, 0.42 + k * cell.y)
    }
}
export function scrolls() {
  const g = new Shape()
  const { w, h } = leaf
  const bar = [
    [-0.009, 0.014],
    [0.009, 0.014],
    [0.009, -0.014],
    [-0.009, -0.014],
  ].reverse()
  g.block(0, 0.03, 0, w, 0.25, 0.03)
  for (const y of [0.27, 0.9, h - 0.05]) g.block(0, y, 0, w, 0.03, 0.045)
  for (const s of [-1, 1]) g.block(s * (w / 2 - 0.018), 0.03, 0, 0.036, h - 0.03, 0.05)
  cells((x, y) => {
    for (const s of [-1, 1]) {
      const path: number[][] = []
      // From the inward curl beside the drop, up and over, down to the join.
      for (let i = 0; i <= 9; i++) {
        const t = i / 9,
          p = -Math.PI * 1.1 + t * Math.PI * 1.5,
          r = 0.028 + 0.012 * t
        path.push([x + s * (0.105 + r * Math.cos(p)), y + 0.135 + r * Math.sin(p)])
      }
      path.push(
        [x + s * 0.165, y + 0.05],
        [x + s * 0.12, y - 0.06],
        [x + s * 0.06, y - 0.135],
        [x, y - 0.165],
      )
      const clip = path.filter(([u, v]) => Math.abs(u) < w / 2 - 0.02 && v < h - 0.04 && v > 0.28)
      if (clip.length > 2) g.sweep(clip, bar, false)
    }
  })
  return g.geometry()
}
export function drops() {
  const g = new Shape()
  cells((x, y) => {
    if (Math.abs(x) > leaf.w / 2 - 0.08) return
    const n = 10
    g.sheet(
      [
        [-0.1, 0.006],
        [-0.055, 0.03],
        [0.005, 0.054],
        [0.05, 0.062],
        [0.082, 0.045],
        [0.095, 0.005],
      ].map(([v, r]) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const p = (-i * 2 * Math.PI) / n
          return [x + r * Math.cos(p), y + v, r * Math.sin(p)]
        }),
      ),
    )
  })
  return g.geometry()
}

// Barrier of a turnstile: rails, uprights and two counters.
export function barrier() {
  const g = new Shape()
  const l = 0.78
  g.block(0, 0, 0, l, 0.05, 0.3)
  g.block(0, 1.03, 0, l + 0.06, 0.045, 0.14)
  for (let i = 0; i <= 6; i++) g.block(-l / 2 + (i * l) / 6, 0.05, 0, 0.03, 0.98, 0.03)
  for (const x of [-0.17, 0.12]) g.block(x, 0.68, 0.03, 0.16, 0.24, 0.1)
  return g.geometry()
}

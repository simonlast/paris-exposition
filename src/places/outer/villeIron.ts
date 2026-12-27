import type { Form, XYZ } from '../cours/form.ts'

// Ironwork by Baguès on the Ville de Paris, blue-black. The grille before every opening follows
// A45409S: two leaves, each with a U of two rods over an oval boss and an arch under it, and a
// narrow ladder at either side. The door of the portal follows A47657S and 00159085.
const iron = 0x3c444e
const bend = (n: number, at: (t: number) => readonly [number, number], z = 0): XYZ[] =>
  Array.from({ length: n + 1 }, (_, i) => [...at(i / n), z] as unknown as XYZ)

export function grille(f: Form, half: number) {
  f.use('metal', iron)
  const [top, boss] = [2.45, 1.42]
  const flat = (x: number, y: number, w: number, h: number, d = 0.03) => f.box(x, y, 0, w, h, d, 0.004)
  flat(0, 0.02, 2 * half, 0.07, 0.05)
  flat(0, top - 0.05, 2 * half, 0.06, 0.05)
  for (const x of [-half + 0.02, -half + 0.3, 0, half - 0.3, half - 0.02])
    flat(x, 0.02, 0.035, top, 0.035)
  // A plate along the foot.
  flat(0, 0.05, 2 * half - 0.6, 0.17, 0.012)
  // The head of the two leaves rises to a small peak.
  for (const e of [-1, 1])
    f.tube(
      [
        [e * (half - 0.3), top + 0.02, 0],
        [e * 0.3, top + 0.08, 0],
        [0, top + 0.12, 0],
      ],
      0.02,
      7,
    )
  f.lathe(
    0,
    0,
    [
      [top + 0.08, 0.04],
      [top + 0.14, 0.05],
      [top + 0.19, 0],
    ],
    10,
  )
  for (const e of [-1, 1]) {
    // Ladder at the side.
    for (let y = 0.3; y < top - 0.1; y += 0.2) flat(e * (half - 0.16), y, 0.25, 0.014, 0.014)
    flat(e * (half - 0.16), 0.05, 0.014, top - 0.1, 0.014)
    const c = (e * (half - 0.3)) / 2
    const w = (half - 0.3) / 2 - 0.04
    // Measured on the middle door: over the boss a deep U that hugs the rails, under it a
    // narrower arch on upright legs, each of two rods.
    const bow = (s: number, wide: number, from: number, to: number) => (u: number) =>
      [c + s * wide * Math.sqrt(1 - (1 - u) ** 3), from + (to - from) * u] as const
    for (const s of [-1, 1]) {
      for (const k of [0, 0.045])
        for (const at of [
          bow(s, w - k, boss + 0.16 + k, top - 0.04),
          bow(s, 0.68 * w - k, boss - 0.16 - k, 0.21),
        ])
          f.tube(
            bend(16, (t) => at(t * t)),
            0.0095,
            6,
          )
      // Beads along the bow.
      const beads = bow(s, w - 0.085, boss + 0.24, top - 0.08)
      for (let i = 1; i < 8; i++)
        f.at(...beads((i / 8) ** 1.5), 0, 0, () =>
          f.lathe(
            0,
            0,
            [
              [-0.016, 0],
              [0, 0.016],
              [0.016, 0],
            ],
            7,
          ),
        )
    }
    // Boss: an oval ring with a flower, and small scrolls over and under it.
    f.tube(
      bend(22, (t) => [c + 0.085 * Math.cos(t * 2 * Math.PI), boss + 0.13 * Math.sin(t * 2 * Math.PI)]),
      0.014,
      7,
    )
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 2 * Math.PI
      f.tube(
        [
          [c, boss, 0.01],
          [c + 0.03 * Math.cos(a), boss + 0.045 * Math.sin(a), 0.022],
          [c + 0.055 * Math.cos(a), boss + 0.085 * Math.sin(a), 0.006],
        ],
        (t) => 0.014 * (1 - 0.6 * t),
        6,
      )
    }
    for (const s of [-1, 1])
      for (const y of [boss + 0.19, boss - 0.19])
        f.tube(
          bend(12, (t) => {
            const a = 4.8 * t
            const r = 0.06 * (1 - 0.65 * t)
            return [c + s * (0.065 - r * Math.cos(a)), y + r * Math.sin(a)]
          }),
          0.009,
          6,
        )
  }
}

// The door: a broad border of small scrolls round dark glass, clouds and blossom over the
// transom, two plain leaves below. The foot is a metre and more under the vase in both
// colour plates; 00159085 shows it.
export function portalDoor(f: Form, half: number, high: number, cut: number) {
  f.use('metal', 0x33383f)
  const eight = (o: number, low: number) => [
    [-half - o, low],
    [half + o, low],
    [half + o, high - cut + o * 0.41],
    [half - cut + o * 0.41, high + o],
    [-half + cut - o * 0.41, high + o],
    [-half - o, high - cut + o * 0.41],
  ]
  const wide = 0.3
  f.slab(eight(0.02, 0), -0.04, 0.02)
  f.slab(eight(0.02, 0), -0.02, 0.05, [eight(-0.05, 0.05)])
  f.slab(eight(-wide + 0.04, 0.02), -0.02, 0.06, [eight(-wide, 0.06)])
  // Scrolls in the border, two and two.
  const pair = (x: number, y: number, turn: number) => {
    for (const s of [-1, 1]) {
      const curl = Array.from({ length: 11 }, (_, i): XYZ => {
        const a = (i / 10) * 4.6
        const r = 0.052 * (1 - 0.13 * a)
        const [u, v] = [s * (0.055 - r * Math.cos(a)), r * Math.sin(a)]
        return [
          x + u * Math.cos(turn) - v * Math.sin(turn),
          y + u * Math.sin(turn) + v * Math.cos(turn),
          0.01,
        ]
      })
      f.tube(curl, 0.0105, 6)
    }
  }
  for (const e of [-1, 1])
    for (let y = 0.14; y < high - cut - 0.02; y += 0.128) pair(e * (half - wide / 2 - 0.01), y, 0)
  for (let x = -half + cut + 0.05; x < half - cut; x += 0.128)
    pair(x, high - wide / 2 - 0.02, Math.PI / 2)
  for (const e of [-1, 1])
    for (const t of [0.2, 0.5, 0.8])
      pair(
        e * (half - wide / 2 - (cut - 0.05) * t),
        high - cut - 0.08 + (cut - 0.02) * t,
        (-e * Math.PI) / 4,
      )
  const inner = half - wide
  const bar = 3.62
  f.box(0, bar, 0.01, 2 * inner, 0.12, 0.08, 0.008)
  f.box(0, 0.02, 0.01, 0.09, bar, 0.07, 0.008)
  f.use('pane', 0x8d9699)
  f.slab(
    [
      [-inner, 0.06],
      [inner, 0.06],
      [inner, high - wide - 0.1],
      [-inner, high - wide - 0.1],
    ],
    0.0,
    0,
  )
  // Clouds of wire and flowers with round hearts.
  f.use('metal', 0x59605f)
  const mid = (bar + high - wide) / 2 + 0.05
  for (const e of [-1, 1])
    for (const [x, y, r] of [
      [0.28, 0.32, 0.3],
      [0.78, 0.2, 0.27],
      [0.45, -0.25, 0.33],
      [0.98, -0.35, 0.22],
      [0.12, -0.55, 0.2],
    ])
      for (const q of [1, 0.72])
        f.tube(
          bend(
            16,
            (t) => {
              const a = e * (0.6 + 4.9 * t)
              return [
                e * x + r * q * (1 - 0.35 * t) * Math.cos(a),
                mid + y + r * q * (1 - 0.35 * t) * Math.sin(a),
              ]
            },
            0.02,
          ),
          0.011,
          6,
        )
  for (const [x, y] of [
    [0, 0.62],
    [-0.62, 0.52],
    [0.62, 0.52],
    [-0.88, -0.02],
    [0.88, -0.02],
    [0, -0.1],
    [-0.55, -0.62],
    [0.55, -0.62],
  ]) {
    f.at(x, mid + y, 0.02, 0, () => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 2 * Math.PI
        f.tube(
          [
            [0.02 * Math.cos(a), 0.02 * Math.sin(a), 0],
            [0.07 * Math.cos(a), 0.07 * Math.sin(a), 0.02],
            [0.115 * Math.cos(a), 0.115 * Math.sin(a), 0],
          ],
          (t) => 0.012 + 0.016 * Math.sin(Math.PI * t),
          6,
        )
      }
    })
  }
  // Handles.
  f.use('metal', 0x9a8a66)
  for (const e of [-1, 1]) f.box(e * 0.11, 1.15, 0.07, 0.04, 0.5, 0.04, 0.01)
}

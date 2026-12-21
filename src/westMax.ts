import type * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { script } from './clichySigns.ts'
import { maxDark, maxLight } from './westStock.ts'

// Rapport général XI pl. XXIII. The central gate has a small wrought
// sign. Work in metres above its bottom rail. The silhouette reads
// more reliably than the subject of the pierced panel.
function grille() {
  const { strip, geometry } = script()
  const gate = (p: number[][], w = 0.014, z = 0.012) =>
    strip(
      p.map(([x, y]) => [x * 0.0057, y * 0.0057]),
      w,
      z,
    )
  gate([
    [-50, 0],
    [-50, 140],
    [-24, 153],
    [0, 157],
    [24, 153],
    [50, 140],
    [50, 0],
  ])
  gate([
    [-50, 24],
    [50, 24],
  ])
  // The small, sloping MAX mark beneath the ornament.
  gate(
    [
      [-47, 6],
      [-39, 18],
      [-37, 4],
      [-22, 20],
      [-26, 4],
      [-18, 6],
    ],
    0.018,
  )
  gate(
    [
      [-22, 3],
      [0, 20],
      [-5, 5],
      [6, 5],
    ],
    0.018,
  )
  gate([
    [-13, 10],
    [0, 10],
  ])
  gate(
    [
      [7, 3],
      [38, 21],
      [45, 18],
    ],
    0.017,
  )
  gate(
    [
      [13, 21],
      [22, 14],
      [31, 3],
      [43, 7],
    ],
    0.018,
  )
  // Rising stems, the two masses across the waist and a crown of
  // curls filling the light. Carry the ends right into the frame.
  gate(
    [
      [-28, 24],
      [-12, 44],
      [-12, 91],
      [-28, 104],
      [-36, 128],
    ],
    0.022,
  )
  gate(
    [
      [-18, 24],
      [-7, 43],
      [-5, 103],
      [5, 119],
      [12, 148],
    ],
    0.019,
    0.013,
  )
  gate(
    [
      [-32, 34],
      [-9, 48],
      [-1, 38],
      [15, 25],
    ],
    0.022,
    0.016,
  )
  gate(
    [
      [-10, 56],
      [7, 78],
      [28, 73],
      [34, 63],
      [20, 67],
      [-7, 66],
    ],
    0.023,
  )
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const y = 39 + j * 23
      gate(
        [
          [-50, y - 12],
          [-41, y + 2],
          [-27, y + 8],
          [-13, y + 4],
          [0, y + 11],
        ].map(([x, v]) => [sign * x, v]),
      )
      gate(
        [
          [-39, y - 0.5],
          [-32, y - 7],
          [-23, y - 7],
          [-19, y - 0.5],
          [-24, y + 7],
        ].map(([x, v]) => [sign * x, v]),
        0.013,
        0.019,
      )
    }
    gate([
      [sign * 45, 140],
      [sign * 23, 133],
      [0, 154],
    ])
    gate(
      [
        [sign * 5, 24],
        [sign * 7, 98],
        [sign * 30, 142],
      ],
      0.012,
      0.015,
    )
  }
  for (const side of [-1, 1]) {
    for (const j of [0, 1, 2, 3]) {
      const x = 35 * side,
        y = 45 + 24 * j
      const curl = Array.from({ length: 10 }, (_, i) => {
        const a = 0.64 * i
        return [x + side * (15 - 1.1 * i) * Math.cos(a), y + (10 - 0.63 * i) * Math.sin(a)]
      })
      gate(curl, 0.013, 0.017)
    }
    gate(
      [
        [side * 39, 136],
        [side * 28, 147],
        [side * 19, 151],
        [side * 11, 144],
        [0, 140],
      ],
      0.016,
    )
  }
  const g = geometry()
  g.name = 'West · MAX'
  g.computeBoundingBox()
  g.translate(0, -g.boundingBox!.min.y, 0)
  return g
}
const sign = grille()
export function maxDisplay(put: Put, m: Finishes, cube: T.BufferGeometry, river: boolean) {
  const dark = 0x423b37,
    light = 0xcebb95
  function bar(x: number, y: number, z: number, w: number, h: number, d: number, c = dark, angle = 0) {
    put(cube, m.bronze, c, x, y + h / 2, z, w, h, d, 0, angle)
  }
  // Full-depth lining spanning the two glass planes. Each half stops at
  // the bridge axis. This is the only opening with that cut on the west.
  for (const side of [-1, 1]) bar(side * 1.869, 0, -1.382, 0.148, 3.72, 2.736, 0x684937)
  bar(0, 0.168, -1.375, 3.792, 0.062, 2.75, 0x704c31)
  bar(0, 3.685, -1.375, 3.798, 0.07, 2.75, 0x77604c)
  for (const side of [-1, 1]) {
    bar(side * 0.578, 0.23, -0.017, 0.045, 3.337, 0.064)
    bar(side * 0.577, 0.234, 0.018, 0.012, 3.305, 0.017, light)
  }
  function brace(a: number, y: number, b: number, t: number) {
    const h = Math.hypot(a - b, y - t)
    bar((a + b) / 2, (t + y - h) / 2, -0.025, 0.032, h, 0.057, dark, Math.atan2(a - b, t - y))
  }
  if (river) {
    bar(0, 2.616, -0.02, 3.58, 0.043, 0.06)
    // Secondary angular divisions are visible through the avenue case.
    for (const cx of [-1.185, 0, 1.185]) {
      brace(cx - 0.547, 3.548, cx, 2.648)
      brace(cx, 2.648, cx + 0.545, 3.548)
    }
    put(maxDark, m.relief, 0xfff4ec, -1.02, 0.23, -0.805, 0.984, 0.982, 0.984)
    return
  }
  bar(0, 2.573, -0.021, 3.58, 0.044, 0.065)
  brace(-1.763, 3.548, -1.196, 2.595)
  brace(-1.196, 2.595, -0.589, 3.548)
  brace(-0.561, 2.595, 0, 3.548)
  brace(0, 3.548, 0.561, 2.595)
  bar(0, 2.721, -0.024, 0.978, 0.024, 0.057)
  brace(0.591, 2.595, 1.763, 3.548)
  brace(1.763, 2.595, 0.591, 3.548)
  // Gate crest has two short outriggers on each side.
  bar(0, 1.283, -0.041, 0.656, 0.024, 0.059, light)
  for (const y of [1.507, 2.122]) bar(0, y, -0.048, 1.17, 0.017, 0.032)
  put(sign, m.stone, light, 0, 1.307, -0.032, 1.127, 1.109, 1)
  put(maxLight, m.relief, 0xffffff, -1.079, 0.23, -0.723, 1.089, 1.134, 1.08)
  put(maxDark, m.relief, 0xffead9, 1.108, 0.23, -0.793, 1.104, 1.12, 1.108)
}

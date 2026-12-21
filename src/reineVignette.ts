// Small painted scene over the furrier's door. Design space spans
// Maciet 309-19-15 x609–773 y588–766. Draw flat layers, like the paint
// on the old panel. The dimensions and tonal hierarchy come from the print.
// Colours and unresolved folds, reflections and foliage are interpretations.
import { ShapeUtils, Vector2 } from 'three'
import { layer, Mold } from './geometry/mold.ts'

function vignette() {
  const paint = new Map<number, Mold>()
  const ink = 0x3c322f,
    dark = 0x62534c,
    sepia = 0x96836e,
    slate = 0x7b7b6b,
    mist = 0xbeb39e,
    ivory = 0xf0e4c9,
    pale = 0xd2c1a3
  // Contour and stroke widths in the same design units, without bevels.
  let z = 0
  function fill(c: number, ...a: number[]) {
    const g = layer(paint, c),
      first = g.p.length / 3,
      loop = []
    for (let i = 0; i < a.length; i += 2) {
      const u = (a[i] - 82) * 0.00466,
        v = (88 - a[i + 1]) * 0.00444
      loop.push(new Vector2(u, v))
      g.p.push(u, v, z)
    }
    for (const face of ShapeUtils.triangulateShape(loop, []))
      g.indices.push(...face.map((n) => first + n))
  }
  function stroke(c: number, width: number, ...a: number[]) {
    const g = layer(paint, c)
    for (let i = 0; i < a.length; i += 2) {
      const j = Math.max(i - 2, 0),
        k = Math.min(i + 2, a.length - 2)
      const x = a[k + 1] - a[j + 1],
        y = a[j] - a[k],
        m = width / (2 * Math.hypot(x, y))
      const n = g.p.length / 3
      for (const s of [-1, 1])
        g.p.push((a[i] - 82 + s * x * m) * 0.00466, (88 - a[i + 1] - s * y * m) * 0.00444, z + 0.00022)
      if (i) g.indices.push(n - 2, n, n - 1, n - 1, n, n + 1)
    }
  }
  function wheel(x: number, y: number, rx: number, ry: number) {
    const rim = []
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 8,
        u = x + rx * Math.cos(a),
        v = y + ry * Math.sin(a)
      rim.push(u, v)
      if (i % 2 === 0 && i < 8) stroke(sepia, 0.7, u, v, 2 * x - u, 2 * y - v)
    }
    stroke(dark, 1.7, ...rim)
  }
  // Left shop window and receding upper windows. At right, only the dark
  // diagonal edge of the farther building and awning are identifiable.
  fill(pale, 12, 24, 85, 56, 85, 119, 12, 135)
  fill(slate, 127, 91, 143, 57, 152, 50, 152, 131, 124, 131)
  stroke(mist, 4, 13, 32, 83, 59)
  stroke(sepia, 1.5, 13, 48, 86, 69)
  z = 0.0006
  fill(dark, 21, 87, 21, 64, 26, 62, 31, 62, 36, 64, 36, 74, 40, 75, 40, 90)
  for (const x of [52, 65, 76]) {
    fill(sepia, x, 68 + (x - 52) * 0.23, x + 5, 69 + (x - 52) * 0.23, x + 5, 88, x, 88)
    stroke(pale, 0.9, x + 2.5, 68, x + 2.5, 89)
    stroke(pale, 1, x, 76, x + 5, 77)
  }
  fill(sepia, 13, 97, 42, 98, 42, 133, 13, 137)
  fill(ink, 146, 113, 152, 110, 152, 133, 142, 133)
  z = 0.0012
  fill(ivory, 25, 87, 26, 77, 30, 71, 31, 69, 33, 72, 35, 77, 37, 89)
  fill(ivory, 20, 134, 21, 118, 24, 111, 25, 109, 26, 114, 30, 119, 33, 132)
  for (let x = 16; x < 43; x += 5) stroke(pale, 1.3, x, 94, x, 111)
  stroke(pale, 1.4, 13, 102, 44, 103)
  stroke(pale, 1.4, 13, 108, 44, 109)
  // Overhanging canopy, short lamp bracket on the upper right.
  stroke(sepia, 1.2, 91, 74, 95, 48, 104, 26, 107, 25)
  stroke(sepia, 1, 94, 50, 85, 34, 62, 25)
  stroke(sepia, 1, 94, 54, 110, 49, 121, 43)
  for (const [x, y, w, h] of [
    [49, 23, 11, 5],
    [63, 26, 10, 7],
    [83, 21, 17, 6],
    [106, 24, 11, 5],
    [116, 33, 13, 6],
    [94, 39, 9, 4],
    [76, 34, 7, 6],
    [118, 53, 12, 5],
    [103, 48, 6, 6],
    [119, 66, 8, 3],
    [58, 36, 5, 6],
  ]) {
    fill(
      mist,
      x - w,
      y + 1,
      x - 0.79 * w,
      y - h * 0.56,
      x - 0.6 * w,
      y - h * 0.28,
      x - 0.27 * w,
      y - h,
      x + 0.38 * w,
      y - h * 0.98,
      x + w,
      y + 1,
      x + 0.45 * w,
      y + h,
      x + 0.09 * w,
      y + h * 0.34,
      x - 0.46 * w,
      y + h,
    )
    stroke(
      sepia,
      1.4,
      x - 0.67 * w,
      y + 0.17 * h,
      x - 0.29 * w,
      y - 0.17 * h,
      x - 0.19 * w,
      y + 0.22 * h,
      x + 0.27 * w,
      y,
      x + 0.62 * w,
      y + 0.63 * h,
    )
  }
  stroke(
    dark,
    1.7,
    150,
    16,
    146,
    13,
    139,
    12,
    134,
    14,
    131,
    18,
    131,
    24,
    134,
    28,
    139,
    29,
    143,
    26,
    144,
    22,
    142,
    19,
    139,
    18,
    137,
    20,
    137,
    23,
    140,
    23,
  )
  stroke(sepia, 1.2, 139, 30, 139, 38)
  fill(dark, 135, 39, 139, 37, 143, 39, 142, 40, 136, 40)
  stroke(slate, 1, 136, 40, 137, 46, 141, 46, 142, 40)
  // Carriage body and wheels in front of the rail.
  z = 0.002
  wheel(42, 128, 8, 16)
  wheel(74, 129, 8, 16)
  fill(dark, 37, 102, 37, 96, 52, 93, 62, 92, 69, 97, 74, 105, 56, 99)
  fill(sepia, 43, 106, 57, 103, 73, 106, 68, 124, 50, 124)
  stroke(dark, 1.3, 60, 112, 58, 119, 51, 121, 44, 117, 41, 111)
  stroke(dark, 1.1, 51, 121, 57, 125, 66, 126, 71, 123)
  stroke(dark, 2, 50, 96, 49, 89, 51, 86)
  stroke(dark, 1.1, 31, 134, 23, 137, 14, 137)
  stroke(sepia, 1.2, 87, 146, 63, 157)
  // Dark overcoat, narrow boots and high hat.
  z = 0.0026
  fill(ink, 77, 119, 89, 122, 88, 139, 88, 147, 90, 149, 84, 153, 80, 154, 84, 147, 84, 130, 79, 128)
  fill(ink, 74, 122, 80, 125, 78, 140, 76, 143, 73, 143, 75, 137)
  z = 0.003
  fill(
    dark,
    74,
    128,
    72,
    97,
    73,
    91,
    77,
    84,
    81,
    76,
    85,
    71,
    92,
    70,
    101,
    80,
    104,
    86,
    100,
    100,
    97,
    114,
    89,
    130,
  )
  fill(ink, 82, 69, 84, 66, 83, 59, 93, 58, 94, 66, 96, 68, 90, 69, 88, 76, 84, 73)
  z = 0.0035
  fill(pale, 85, 69, 91, 69, 90, 74, 87, 76, 85, 74)
  stroke(ink, 1.6, 84, 75, 87, 82, 85, 104, 87, 128)
  stroke(ink, 1.7, 79, 81, 77, 96, 81, 99, 85, 98)
  stroke(ink, 1.2, 98, 82, 96, 91, 91, 96, 87, 96)
  stroke(sepia, 1.2, 83, 65, 94, 65)
  // Three overlapping scalloped tiers on the pale dress.
  z = 0.004
  fill(
    ivory,
    90,
    152,
    92,
    124,
    99,
    110,
    100,
    95,
    106,
    82,
    111,
    79,
    124,
    79,
    136,
    94,
    144,
    112,
    151,
    132,
    152,
    147,
    144,
    152,
    126,
    155,
    110,
    157,
    97,
    155,
  )
  stroke(dark, 1.6, 91, 152, 104, 156, 114, 157, 136, 154, 147, 150, 152, 146, 151, 135)
  stroke(
    sepia,
    1.3,
    126,
    81,
    136,
    94,
    144,
    112,
    151,
    132,
    149,
    136,
    137,
    140,
    128,
    141,
    119,
    139,
    111,
    132,
    105,
    137,
    97,
    139,
    90,
    137,
  )
  for (const [x, d] of [
    [95, 139],
    [99, 139],
    [106, 137],
    [113, 137],
    [125, 142],
    [133, 141],
    [142, 140],
    [147, 137],
  ])
    stroke(mist, 1.2, x, d, x + (x - 112) * 0.102, 154 - Math.max(0, x - 127) * 0.2)
  fill(pale, 119, 94, 127, 92, 135, 97, 143, 113, 134, 113, 130, 109, 123, 105)
  stroke(sepia, 1.5, 95, 125, 101, 125, 106, 121, 109, 113, 111, 113, 111, 132)
  stroke(sepia, 1.6, 120, 109, 122, 119, 129, 125, 137, 126, 145, 124, 147, 120)
  stroke(sepia, 1.2, 120, 109, 114, 113, 106, 113, 102, 109)
  stroke(sepia, 1.3, 125, 93, 129, 104, 132, 110, 142, 113)
  stroke(sepia, 1.1, 111, 87, 118, 88, 125, 78)
  z = 0.0045
  fill(dark, 109, 73, 114, 67, 119, 66, 125, 69, 127, 75, 125, 80, 119, 80, 117, 77)
  z = 0.005
  fill(ivory, 110, 72, 114, 68, 121, 69, 124, 74, 121, 73, 116, 73)
  fill(pale, 112, 74, 117, 75, 120, 78, 116, 82, 113, 81)
  stroke(dark, 1.2, 111, 72, 119, 74, 122, 76)
  stroke(
    dark,
    1.3,
    18,
    13,
    147,
    9,
    152,
    11,
    153,
    158,
    150,
    161,
    20,
    165,
    14,
    163,
    11,
    158,
    10,
    22,
    13,
    16,
    18,
    13,
  )
  return [...paint].map(([colour, geometry]) => ({ colour, geometry: geometry.geometry() }))
}
export const paintings = vignette()

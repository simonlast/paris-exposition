import { Vector3 } from 'three'
import { Mold } from './geometry/mold.ts'
import { honourGate } from './model.ts'
import { both, box, group, relief } from './kit.ts'

// Favier and Ventre, Porte d’honneur. Four staggered openings on each
// side of the road, with three openwork returns. See 696 and A46137S.
// The staff was silvered. A46138S and A47920 show a cool, pale grey beside
// the warm brick of Italy and the stone of the Grand Palais.
const chalk = 0xe2e3df,
  shade = 0xb4b6b3,
  stone = 0xd3d5d1
const { inner, pitch, run } = honourGate

// The terminal ribs fold inwards at their tops in A47920. Run the fins
// up all four faces, leaving a recessed band between successive steps.
function crown() {
  const g = new Mold()
  for (const [base, r, h, n] of [
    [0, 0.61, 1.11, 9],
    [1.11, 0.464, 0.79, 7],
    [1.9, 0.3, 0.56, 5],
    [2.46, 0.14, 0.36, 3],
  ]) {
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a)
      const point = (i: number, y: number, end = false) => {
        const width = end ? r * 0.67 : r
        const x = (i / n - 1) * width
        const z = width + (end ? 0 : 0.052) * (i % 2)
        return new Vector3(c * x + s * z, base + y, c * z - s * x)
      }
      g.span(2 * n, (i) => [point(i, 0), point(i, h - 0.113)])
      g.span(2 * n, (i) => [point(i, h - 0.113), point(i, h, true)])
    }
  }
  return g.geometry()
}

function post() {
  box(0, 0, 0, 1.226, 9.1, 1.226, chalk)
  box(0, 0, 0, 1.3, 0.222, 1.3, shade)
  for (const angle of [0, 90, 180, 270])
    group(0, 0, 0, angle, () => {
      for (let i = -3; i <= 3; i++) box(i * 0.169, 0.218, 0.621, 0.104, 8.65, 0.047, chalk)
    })
  box(0, 8.86, 0, 1.313, 0.39, 1.313, stone)
  box(0, 9.25, 0, 1.37, 0.13, 1.37, chalk)
  // Solid seats below the folded ribs.
  box(0, 9.38, 0, 1.158, 1.128, 1.158, stone)
  box(0, 10.45, 0, 0.91, 0.833, 0.91, stone)
  box(0, 11.245, 0, 0.587, 0.609, 0.587, stone)
  box(0, 11.808, 0, 0.277, 0.392, 0.277, stone)
  relief('honour-cap', crown, 0, 9.38, 0, 1, 1, 1, 0xd6d8d5)
}

// Half a vertical strip. Coordinates are in a rectified 500-unit-high
// return. The longest arches touch the next staggered stem.
const step = (run - 1.19) / 10,
  scale = 5.38 / 500
function jets(odd: boolean) {
  const g = new Mold()
  function sweep(y: number, points: number[][], r = 0.03) {
    const path: Vector3[] = []
    const point = (x: number, v: number) => new Vector3(x * step, (500 - y - v) * scale, 0)
    function end() {
      if (path.length > 1) {
        const a = g.p.length / 3
        g.cord(path, r, 4)
        const b = g.p.length / 3 - 4
        g.indices.push(a, a + 2, a + 1, a, a + 3, a + 2, b, b + 1, b + 2, b, b + 2, b + 3)
      }
      path.length = 0
    }
    for (let k = 1; k < points.length; k++) {
      const [x0, v0] = points[k - 1],
        [x1, v1] = points[k]
      if (Math.min(v0, v1) + y > 502 || Math.max(v0, v1) + y < -2) continue
      const at = (v: number, x: number) => {
        const h = Math.min(502, Math.max(-2, y + v)) - y
        return point(h === v ? x : x0 + ((x1 - x0) * (h - v0)) / (v1 - v0), h)
      }
      if (!path.length) path.push(at(v0, x0))
      path.push(at(v1, x1))
      if (y + v1 < -2 || y + v1 > 502) end()
    }
    end()
  }
  for (let y = odd ? 194 : 66; y < 650; y += 256) {
    // Fall to the next nozzle in overlapping arcs. The intervening
    // loops meet the next tier at the bridge below the ring.
    sweep(y, [
      [0.031, -67],
      [0.07, -139],
      [0.131, -157],
      [0.244, -166],
      [0.354, -164],
      [0.431, -152],
      [0.46, -136],
    ])
    sweep(y, [
      [0.052, -53],
      [0.131, -107],
      [0.233, -128],
      [0.372, -136],
      [0.518, -134],
      [0.611, -123],
      [0.624, -106],
    ])
    sweep(y, [
      [0.052, -58],
      [0.175, -91],
      [0.358, -106],
      [0.546, -109],
      [0.686, -103],
      [0.767, -89],
      [0.777, -52],
    ])
    sweep(y, [
      [0.045, -42],
      [0.142, -65],
      [0.279, -78],
      [0.435, -81],
      [0.572, -75],
      [0.604, -61],
      [0.58, -32],
      [0.44, -27],
    ])
    sweep(y, [
      [0, 61],
      [0.121, 65],
      [0.218, 75],
      [0.246, 91],
    ])
    sweep(
      y,
      [
        [0.047, -11],
        [0.23, -29],
        [0.383, -37],
        [0.447, -27],
        [0.319, -15],
        [0.057, -2],
      ],
      0.032,
    )
    sweep(
      y,
      [
        [0.044, -23],
        [0.176, -49],
        [0.302, -57],
        [0.386, -56],
        [0.363, -43],
        [0.24, -32],
      ],
      0.031,
    )
  }
  return g.geometry()
}

function screen() {
  box(0, 0, 0, run - 1.15, 0.81, 0.96, 0x5c573e)
  box(0, 0.806, 0, run - 1.18, 0.62, 0.82, chalk)
  box(0, 1.425, 0, run - 1.19, 0.136, 0.86, stone)
  for (const sign of both) {
    box(0, 1.29, sign * 0.412, run - 1.19, 0.071, 0.044, stone)
    box(0, 6.91, sign * 0.268, run - 1.19, 0.099, 0.081, chalk)
  }
  box(0, 6.94, 0, run - 1.18, 0.302, 0.54, stone)
  box(0, 7.24, 0, run - 1.1, 0.15, 0.77, chalk)
  for (let i = -5; i <= 5; i++) {
    const odd = i % 2 === 0
    const x = i * step
    for (const sign of both)
      if (sign * i < 5)
        relief('honour-jet-' + odd, () => jets(odd), x, 1.56, 0, 1, 1, 1, 0xbcbfbc, sign < 0 ? 180 : 0)
    if (Math.abs(i) === 5) continue
    for (let y = odd ? 194 : 66; y < 650; y += 256) {
      const a = Math.max(-2, y - 134),
        b = Math.min(502, y + 64)
      if (a >= b) continue
      box(x, 1.56 + (500 - b) * scale, 0, 0.123, (b - a) * scale, 0.112, stone)
      if (y < 500) box(x, 1.56 + (500 - y) * scale, 0, 0.264, 0.09, 0.177, shade)
    }
  }
}

// Five figures on A46338S, repeated in the two central openings.
// Work in the visible 700 x 350 outline. Keep the folds and tools low
// against the backing, with no invented facial details.
function trades() {
  const g = new Mold()
  function strip(points: number[][], height = 0.12) {
    const rows = points.map(([x, y, r], i) => {
      const [a, b] = points[Math.max(i - 1, 0)],
        [c, d] = points[Math.min(i + 1, points.length - 1)]
      const l = Math.hypot(c - a, d - b),
        row: number[] = []
      for (let k = 0; k <= 4; k++) {
        const angle = (k * Math.PI) / 4,
          w = -r * Math.cos(angle)
        row.push(
          g.vertex(
            new Vector3(
              (x - 350 - (w * (d - b)) / l) * 0.0053,
              (350 - y - (w * (c - a)) / l) * 0.00546,
              i === 0 || i === points.length - 1 ? -0.008 : height * Math.sin(angle) - 0.006,
            ),
          ),
        )
      }
      return row
    })
    for (let j = 1; j < rows.length; j++)
      for (let k = 0; k < 4; k++) {
        const a = rows[j - 1][k],
          b = rows[j][k]
        g.indices.push(a, a + 1, b + 1, a, b + 1, b)
      }
  }
  for (const [x, y] of [
    [121, 39],
    [284, 38],
    [380, 36],
    [478, 42],
    [649, 39],
  ])
    strip(
      [
        [x + 3, y - 31, 7],
        [x, y - 23, 23],
        [x - 3, y, 26],
        [x - 4, y + 18, 21],
        [x, y + 38, 17],
      ],
      0.14,
    )
  strip(
    [
      [122, 50, 14],
      [112, 89, 44],
      [94, 189, 38],
      [78, 284, 62],
      [96, 344, 45],
    ],
    0.116,
  )
  strip(
    [
      [110, 66, 15],
      [133, 99, 23],
      [88, 149, 19],
      [52, 201, 15],
      [13, 205, 12],
    ],
    0.17,
  )
  strip([
    [265, 52, 28],
    [269, 101, 44],
    [239, 174, 36],
    [203, 304, 53],
    [184, 349, 39],
  ])
  strip(
    [
      [286, 82, 18],
      [243, 76, 23],
      [195, 61, 19],
      [220, 22, 15],
    ],
    0.141,
  )
  strip([
    [364, 51, 29],
    [354, 109, 46],
    [329, 214, 56],
    [299, 315, 52],
    [319, 349, 38],
  ])
  strip(
    [
      [400, 69, 14],
      [384, 133, 18],
      [360, 218, 14],
      [374, 237, 11],
    ],
    0.177,
  )
  strip([
    [480, 55, 18],
    [472, 98, 45],
    [455, 185, 39],
    [447, 300, 49],
    [436, 349, 32],
  ])
  strip(
    [
      [502, 76, 9],
      [501, 141, 21],
      [493, 230, 17],
      [484, 261, 11],
    ],
    0.174,
  )
  strip([
    [659, 52, 8],
    [644, 111, 40],
    [620, 187, 35],
    [598, 305, 52],
    [570, 349, 41],
  ])
  strip(
    [
      [674, 60, 12],
      [649, 100, 23],
      [585, 86, 20],
      [550, 77, 14],
    ],
    0.16,
  )
  for (const x of [137, 153, 169])
    strip(
      [
        [x + 43, 336, 9],
        [x, 242, 10],
        [x + 22, 182, 9],
        [x + 15, 124, 9],
      ],
      0.089,
    )
  strip(
    [
      [573, 95, 8],
      [566, 147, 10],
      [540, 272, 10],
      [530, 337, 7],
    ],
    0.12,
  )
  // Raised forearm of the leftmost worker, tool and folded hems.
  strip(
    [
      [109, 65, 9],
      [88, 106, 19],
      [60, 107, 16],
      [43, 80, 13],
      [54, 39, 10],
    ],
    0.154,
  )
  strip(
    [
      [27, 37, 10],
      [49, 28, 16],
      [76, 23, 11],
    ],
    0.087,
  )
  strip(
    [
      [359, 79, 10],
      [344, 122, 21],
      [312, 158, 13],
      [294, 211, 10],
      [264, 312, 5],
    ],
    0.169,
  )
  strip(
    [
      [386, 157, 13],
      [410, 194, 12],
      [433, 221, 10],
      [424, 262, 4],
    ],
    0.133,
  )
  strip(
    [
      [419, 166, 7],
      [417, 240, 20],
      [392, 313, 15],
      [398, 348, 10],
    ],
    0.12,
  )
  strip(
    [
      [620, 59, 8],
      [603, 95, 14],
      [569, 81, 11],
      [536, 63, 9],
    ],
    0.117,
  )
  strip(
    [
      [474, 188, 6],
      [460, 251, 11],
      [458, 320, 10],
      [454, 345, 8],
    ],
    0.161,
  )
  strip(
    [
      [663, 159, 7],
      [664, 208, 15],
      [656, 262, 12],
      [647, 319, 9],
      [650, 345, 6],
    ],
    0.133,
  )
  return g.geometry()
}

function door() {
  for (const j of both) {
    box(j * 2.334, 0, 0, 0.87, 7.14, 0.76, chalk)
    for (const side of both) box(j * 1.99, 0, side * 0.393, 0.16, 4.7, 0.09, stone)
  }
  for (const side of both) {
    box(0, 4.75, side * 0.435, 3.835, 0.065, 0.052, chalk)
    box(0, 6.872, side * 0.47, 3.93, 0.058, 0.14, chalk)
  }
  box(0, 4.575, 0, 5.56, 0.35, 0.88, stone)
  box(0, 4.92, 0, 5.55, 1.93, 0.63, shade)
  for (const side of both)
    relief('honour-trades', trades, 0, 4.93, side * 0.315, 1, 1, 1.22, 0xcdcec9, side < 0 ? 180 : 0)
  box(0, 6.85, 0, 5.55, 0.36, 0.91, stone)
  box(0, 7.21, 0, 5.55, 0.18, 1.084, chalk)
}

export function honour() {
  for (const j of both)
    for (let k = 0; k < 4; k++) {
      const x = j * (inner + k * pitch),
        z = (1.5 - k) * run
      for (const offset of [0, pitch]) group(x + j * offset, 0, z, 0, post)
      group(x + (j * pitch) / 2, 0, z, 0, door)
      if (k < 3) group(x + j * pitch, 0, z - run / 2, 90, screen)
    }
}

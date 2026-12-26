import * as T from 'three'
import { Mold } from '../../geometry/mold.ts'
import { both, box, drum, group, oval, relief } from '../../kit/kit.ts'
import { spread } from '../../kit/signs/block.ts'
import { solid } from '../../kit/signs/solid.ts'

// Small things on the pavements round the main gate.
const iron = 0x25282a

// Low fence of plain iron uprights between two rails.
export function pickets([x0, z0]: number[], [x1, z1]: number[]) {
  const long = Math.hypot(x1 - x0, z1 - z0),
    turn = (-Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI
  group((x0 + x1) / 2, 0, (z0 + z1) / 2, turn, () =>
    relief(
      'honour-pickets' + long.toFixed(2),
      () => {
        const g = new Mold()
        const n = Math.round(long / 0.115)
        for (let i = 0; i <= n; i++) {
          const x = (i / n - 0.5) * long,
            post = i % 18 === 0
          g.line(
            [
              [x, 0, 0],
              [x, post ? 1.02 : 0.88, 0],
            ],
            post ? 0.022 : 0.009,
            4,
          )
        }
        for (const y of [0.12, 0.78])
          g.line(
            [
              [-long / 2, y, 0],
              [long / 2, y, 0],
            ],
            0.014,
            4,
          )
        return g.geometry()
      },
      0,
      0,
      0,
      1,
      1,
      1,
      iron,
    ),
  )
}
// The tall slim street lamp of Paris, with its glazed lantern and crown.
// CNAM-III-5 and A46137S.
const lampPost: [number, number][] = [
  [0, 0.24],
  [0.1, 0.24],
  [0.14, 0.19],
  [0.3, 0.17],
  [0.38, 0.2],
  [0.46, 0.13],
  [0.95, 0.105],
  [1.05, 0.135],
  [1.13, 0.085],
  [1.5, 0.062],
  [2.6, 0.045],
  [2.68, 0.075],
  [2.76, 0.042],
  [2.98, 0.038],
  [3.04, 0.07],
  [3.1, 0.05],
  [3.2, 0.13],
  [3.23, 0.13],
]
export function streetLamp(x: number, z: number) {
  const tone = 0x1d211f
  group(x, 0, z, 0, () => {
    for (let i = 1; i < lampPost.length; i++) {
      const [y0, r0] = lampPost[i - 1],
        [y1, r1] = lampPost[i]
      if (y1 > y0) drum(0, y0, 0, r0, y1 - y0, tone, 12, r1 / r0)
    }
    // Lantern: four leaning panes in thin bars, a deep hood and a small crown.
    drum(0, 3.23, 0, 0.17, 0.58, 0xd9d6c4, 4, 1.62)
    relief('street-lantern', lantern, 0, 3.23, 0, 1, 1, 1, tone)
  })
}
function lantern() {
  const g = new Mold()
  const at = (k: number, r: number, y: number): [number, number, number] => {
    const a = (k * Math.PI) / 2
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  for (let k = 0; k < 4; k++) {
    g.line([at(k, 0.175, 0), at(k, 0.285, 0.58)], 0.013, 4)
    g.line([at(k, 0.175, 0), at(k + 1, 0.175, 0)], 0.014, 4)
    g.line([at(k, 0.3, 0.58), at(k + 1, 0.3, 0.58)], 0.026, 4)
    // Scrolls that stand on the corners of the hood.
    g.line([at(k, 0.31, 0.58), at(k, 0.34, 0.66), at(k, 0.29, 0.68)], 0.014, 4)
    g.line([at(k, 0.24, 0.69), at(k, 0.13, 0.77), at(k, 0.1, 0.9), at(k, 0.14, 0.97)], 0.016, 4)
  }
  for (const [y0, y1, r0, r1] of [
    [0.58, 0.72, 0.29, 0.21],
    [0.72, 0.76, 0.21, 0.1],
    [0.76, 0.9, 0.1, 0.1],
    [0.9, 0.96, 0.13, 0.06],
  ]) {
    const n = 16
    for (let i = 0; i < n; i++) {
      const p = (j: number, r: number, y: number) => {
        const a = (j * 2 * Math.PI) / n
        return g.vertex(new T.Vector3(r * Math.sin(a), y, r * Math.cos(a)))
      }
      const [a, b, c, d] = [p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)]
      g.indices.push(a, b, c, a, c, d)
    }
  }
  return g.geometry()
}

// The lamp of the avenue in A46137S and A46138S: a square foot, a ribbed urn,
// a plain column and an acorn of milky glass under a pale cap.
const column: [number, number][] = [
  [0, 0.25],
  [0.42, 0.25],
  [0.42, 0.17],
  [0.52, 0.17],
  [0.54, 0.12],
  [0.62, 0.165],
  [0.82, 0.175],
  [0.98, 0.13],
  [1.02, 0.1],
  [1.06, 0.115],
  [1.12, 0.09],
  [4.4, 0.075],
  [4.42, 0.105],
  [4.52, 0.1],
  [4.58, 0.12],
]
export function avenueLamp(x: number, z: number) {
  const tone = 0x24302b
  group(x, 0, z, 38, () => {
    box(0, 0, 0, 0.5, 0.42, 0.5, tone)
    for (let i = 2; i < column.length; i++) {
      const [y0, r0] = column[i - 1],
        [y1, r1] = column[i]
      if (y1 > y0) drum(0, y0, 0, r0, y1 - y0, tone, 16, r1 / r0)
    }
    const glass: [number, number][] = [
      [4.58, 0.1],
      [4.66, 0.155],
      [4.78, 0.195],
      [4.92, 0.21],
    ]
    for (let i = 1; i < glass.length; i++) {
      const [y0, r0] = glass[i - 1],
        [y1, r1] = glass[i]
      drum(0, y0, 0, r0, y1 - y0, 0xf2ecd4, 20, r1 / r0)
    }
    drum(0, 4.92, 0, 0.222, 0.04, 0xe2e0d2, 20)
    drum(0, 4.96, 0, 0.21, 0.07, 0xb9b59a, 20, 0.86)
    drum(0, 5.03, 0, 0.18, 0.06, 0xb9b59a, 20, 0.66)
    drum(0, 5.09, 0, 0.12, 0.05, 0xb9b59a, 20, 0.35)
  })
}

// Three rings and a point on the posts of the chain, A46138S.
export function trefoil() {
  const g = new Mold()
  const ring = (cx: number, cy: number, r: number) =>
    g.line(
      Array.from({ length: 13 }, (_, i): [number, number, number] => {
        const a = (i * Math.PI) / 6
        return [cx + r * Math.sin(a), cy + r * Math.cos(a), 0]
      }),
      0.011,
      5,
    )
  ring(-0.058, 0.055, 0.045)
  ring(0.058, 0.055, 0.045)
  ring(0, 0.15, 0.045)
  g.line(
    [
      [0, 0, 0],
      [0, 0.24, 0],
    ],
    0.012,
    5,
  )
  g.line(
    [
      [-0.11, 0.012, 0],
      [0.11, 0.012, 0],
    ],
    0.014,
    5,
  )
  return g.geometry()
}

// A money changer's board under a small yellow parasol, with his sign on the
// lamp in front. The words on the board are too soft to read, so they are
// left as lines of paint.
const words = (text: string, w: number, h: number) => () =>
  solid(spread(text, 0, 0, w, h, h * 0.17), 0, 0.006)
export function writtenBoard(x: number, z: number, bearing: number) {
  const straw = 0xc98a22,
    wood = 0x2c211b
  group(x, 0, z, 180 + bearing, () => {
    for (let i = 0; i < 4; i++)
      group(0, 0, 0, 45 + i * 90, () => {
        box(0.14, 0.05, 0, 0.3, 0.05, 0.05, 0xa89a78, 0, 0, -0.35)
      })
    drum(0, 0.06, 0, 0.018, 2.02, 0x7c6a4c, 8)
    // Black frame, white panel and its lines.
    box(0, 0.62, 0.03, 0.76, 0.76, 0.035, wood)
    box(0, 0.675, 0.049, 0.65, 0.65, 0.006, 0xd9d5c8)
    relief('honour-board-title', words('CHANGE', 0.42, 0.06), 0, 1.22, 0.052, 1, 1, 1, 0x7c2a20)
    for (let i = 0; i < 6; i++)
      for (let k = 0, at = -0.29; at < 0.24; k++) {
        const w = 0.05 + 0.05 * Math.abs(Math.sin(i * 7.3 + k * 3.1))
        box(at + w / 2, 1.135 - i * 0.075, 0.053, w, 0.022, 0.003, k % 5 === 4 ? 0x7c2a20 : 0x3a3732)
        at += w + 0.022
      }
    // A narrow tray for the papers.
    box(0, 0.6, 0.09, 0.72, 0.02, 0.13, wood)
    for (const [u, t] of [
      [-0.22, 5],
      [-0.03, -8],
      [0.19, 3],
    ])
      box(u, 0.62, 0.09, 0.15, 0.012, 0.1, 0xe5dfcd, t)
    relief('honour-parasol', parasol, 0, 0, 0, 1, 1, 1, straw)
  })
}
// Eight panels that sag between their ribs, and a scalloped valance.
function parasol() {
  const g = new Mold()
  const n = 64,
    rib = (i: number) => Math.abs(Math.sin((i * Math.PI * 8) / n))
  const at = (i: number, t: number, drop = 0) => {
    const a = (i * 2 * Math.PI) / n,
      r = 0.76 * t * (1 - 0.035 * rib(i) * t)
    return new T.Vector3(
      r * Math.sin(a),
      2.12 - 0.36 * t ** 1.7 - 0.03 * rib(i) * t * t - drop,
      r * Math.cos(a),
    )
  }
  const skin = (off: number, flip: boolean) => {
    for (let j = 0; j < 8; j++) {
      const t0 = j / 8,
        t1 = (j + 1) / 8
      g.span(n, (i) => [at(i, t0, off), at(i, t1, off)], flip)
    }
    const hang = (i: number) =>
      at(i, 1.01, off + 0.075 + 0.055 * Math.abs(Math.sin((i * Math.PI * 16) / n)))
    g.span(n, (i) => [at(i, 1, off), hang(i)], flip)
  }
  skin(0, false)
  skin(0.006, true)
  g.line(
    [
      [0, 2.1, 0],
      [0, 2.2, 0],
    ],
    0.012,
    6,
  )
  return g.geometry()
}
// The eight-sided plate on the lamp: CHANGE between dark lines.
export function changeSign(x: number, z: number, y: number, bearing: number) {
  group(x, y, z, 180 + bearing, () => {
    const plate = (w: number, h: number, t: number) => () => {
      const s = new T.Shape(
        [
          [-0.5, -0.22],
          [-0.22, -0.5],
          [0.22, -0.5],
          [0.5, -0.22],
          [0.5, 0.22],
          [0.22, 0.5],
          [-0.22, 0.5],
          [-0.5, 0.22],
        ].map(([u, v]) => new T.Vector2(u * w, v * h)),
      )
      return new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false })
    }
    relief('honour-change', plate(0.31, 0.52, 0.02), 0, 0, 0.1, 1, 1, 1, 0x1f2624)
    relief('honour-change-face', plate(0.285, 0.495, 0.004), 0, 0, 0.12, 1, 1, 1, 0xe4e1d6)
    for (const s of both)
      for (const v of [0.1, 0.17]) box(0, s * v - 0.008, 0.126, 0.26 - v * 0.45, 0.016, 0.004, 0x1f2624)
    relief('honour-change-word', words('CHANGE', 0.255, 0.105), 0, -0.052, 0.124, 1, 1, 1, 0x1f2624)
  })
}

// Postcards for sale on a leaning rack above a narrow table. A46138S shows
// rows of cards. What they show can't be made out, so they are plain tints.
export function postcards(x: number, z: number, bearing: number) {
  const wood = 0x4a3a2c
  const tints = [0xcfc4a8, 0xb7a988, 0x9a8a6d, 0xd8d0ba, 0x7f8a86, 0xb08a62, 0x8d7c69]
  group(x, 0, z, 180 + bearing, () => {
    for (const u of both) for (const v of both) box(u * 0.62, 0, v * 0.2, 0.045, 0.78, 0.045, wood)
    box(0, 0.78, 0, 1.36, 0.03, 0.5, wood)
    for (const u of both) box(u * 0.66, 0.8, -0.16, 0.035, 1.12, 0.035, wood, 0, 0.13)
    for (let i = 0; i < 6; i++) {
      const y = 0.86 + i * 0.175,
        back = -0.09 - i * 0.023
      box(0, y - 0.018, back, 1.34, 0.014, 0.04, wood)
      for (let k = 0; k < 9; k++) {
        const n = (i * 5 + k * 3 + ((i * k) % 4)) % tints.length
        if ((i * 7 + k * 11) % 17 === 3) continue
        box(
          -0.585 + k * 0.146,
          y,
          back,
          k % 4 === i % 4 ? 0.09 : 0.138,
          k % 4 === i % 4 ? 0.138 : 0.09,
          0.004,
          tints[n],
          0,
          0.13,
        )
      }
    }
    // Piles on the table.
    for (let k = 0; k < 7; k++)
      box(
        -0.54 + k * 0.18,
        0.81,
        0.12,
        0.14,
        0.015 + 0.012 * (k % 3),
        0.09,
        tints[(k * 3) % 7],
        6 * Math.sin(k * 5),
      )
  })
}

// The great lamp before Italy: a tapering eight-sided concrete post on a taller
// foot, a double swan neck and two bell lamps. Proportions are read from A45523S,
// the spread from A45525. The one on the island stands 9.1 m high.
export function tallLamp(x: number, z: number, y = 0, turn = 4, height = 7.96) {
  const post = 0xbdb7a9,
    bell = 0x6a5b48,
    pale = 0xc9c5b8,
    k = height / 7.96
  const turned = (y: number, r: number, h: number, c: number, sides: number, taper = 1) =>
    drum(0, y * k, 0, r * k, h * k, c, sides, taper)
  group(x, y, z, turn, () => {
    // Its foot reaches the road, for the lamps that stand on no island.
    turned(0, 0.28, 0.114, post, 8)
    turned(0.111, 0.264, 1.742, post, 8, 0.9)
    turned(1.853, 0.237, 0.102, post, 8, 0.66)
    turned(1.955, 0.151, 5.397, post, 8, 0.7)
    turned(7.353, 0.085, 0.357, pale, 12, 0.6)
    turned(7.327, 0.128, 0.051, pale, 12)
    oval(0, 7.811 * k, 0, 0.153 * k, 0.153 * k, 0.153 * k, pale)
    relief('honour-swan', swan, 0, 0, 0, 0.85 * k, 0.85 * k, 0.85 * k, pale)
    for (const s of both)
      group(s * 0.51 * k, 0, 0, 0, () => {
        turned(7.5, 0.019, 0.15, pale, 8)
        // Cap, neck, flaring hood and broad brim, then a small bowl of glass.
        turned(7.36, 0.13, 0.14, bell, 20, 0.35)
        turned(7.335, 0.148, 0.025, bell, 24)
        turned(7.2, 0.122, 0.135, bell, 24, 0.94)
        turned(7.085, 0.2, 0.115, bell, 24, 0.61)
        turned(7.06, 0.232, 0.025, bell, 28, 0.86)
        turned(7.03, 0.17, 0.03, bell, 24)
        oval(0, 6.72 * k, 0, 0.34 * k, 0.5 * k, 0.32 * k, 0xe4e1d6)
      })
  })
}
// Two arms that rise from the post, bend over and hang down to the lamps.
function swan() {
  const g = new Mold()
  for (const s of both) {
    const arch = Array.from({ length: 15 }, (_, i): [number, number, number] => {
      const a = (i / 14) * Math.PI
      return [s * (0.35 - 0.25 * Math.cos(a)), 8.98 + 0.33 * Math.sin(a), 0]
    })
    g.line([[s * 0.06, 8.7, 0], ...arch], 0.026, 8)
    // A small curl fills the bend.
    g.line(
      Array.from({ length: 13 }, (_, i): [number, number, number] => {
        const a = (i / 12) * 1.7 * Math.PI
        return [s * (0.24 + 0.09 * Math.cos(a)), 8.98 + 0.09 * Math.sin(a), 0]
      }),
      0.011,
      6,
    )
  }
  return g.geometry()
}

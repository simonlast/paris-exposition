// Study of the Hôtel du Collectionneur, south of the gallery and open to it. Solved
// from plate 35 of Ruhlmann's album (camera to about 2 px). A view in the ministry's
// library, 158896, shows the wall behind the desk and the corner with the tall
// curtains, A47061S that corner in colour, and plate 50 the opening to the gallery.
// La Construction moderne of 3 January 1926 names the stuffs: rosewood panelling
// between a fluted plinth and cornice, white above; desk and bookcase in Macassar
// ebony; black morocco chairs; lamps of silvered bronze and alabaster.
// x runs west from the wall with the bookcase, z north from the four slit windows,
// y up from the floor.
import * as T from 'three'
import { both, group } from '../../kit/kit.ts'
import { paintedForm, painting } from '../../kit/paintings.ts'
import { clamp, ease, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { named, put } from './grandSalon.ts'
import { study } from './hotelSites.ts'
import { cloud, mix, shade } from './plumet.ts'
import { cloth, ebony, leg, pad, plank, polished } from './salonFurniture.ts'

const { wide: W, deep: D, alcove, west, high, frieze, slits, window: tall } = study
const white = 0xe6e2d8,
  silver = 0xb9b7ae
type Paint = (x: number, y: number, z: number) => number
// Rosewood: red-brown with near-black veins that run upward and part round a heart.
const rosewood: Paint = (x, y, z) => {
  const q = x + z
  const vein = cloud(q * 26 + 1.6 * cloud(q * 3, y * 1.3), y * 1.1)
  return mix(0x24130c, 0x5c3a28, clamp(0.25 + 0.55 * vein + 0.35 * cloud(q * 2.4, y * 1.6)))
}
const leather: Paint = (x, y, z) => shade(0x1b1714, 0.85 + 0.35 * cloud((x + z) * 22, y * 22 + x * 9))
const hide = (...parts: T.BufferGeometry[]) => named('satin', fuse(...parts))
const seat = (...a: Parameters<typeof pad>) => painted(pad(...a), leather)
const indoors = (...parts: T.BufferGeometry[]) => named('indoors', fuse(...parts))

// Walls named after the side they look to: a run from p to q in plan, seen from its left.
type Point = [number, number]
const wall = (p: Point, q: Point, y: number, Y: number, tone: Paint | number, cut = 0.06) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  return sheet(
    Math.max(1, Math.round(l / cut)),
    Math.max(1, Math.round((Y - y) / cut)),
    (u, v) => [p[0] + (q[0] - p[0]) * u, y + (Y - y) * v, p[1] + (q[1] - p[1]) * u],
    tone,
  )
}
// The band of upright flutes under the ceiling and above the floor, with a fillet.
const fluted = (p: Point, q: Point, y: number, Y: number, out = 0.02) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
  const n = Math.round(l / 0.028)
  const at = (u: number, h: number, off: number): V3 => [
    p[0] + a * l * u - b * off,
    h,
    p[1] + b * l * u + a * off,
  ]
  return fuse(
    sheet(
      n * 6,
      1,
      (u, v) => at(u, y + 0.02 + (Y - y - 0.04) * v, out - 0.009 * Math.abs(Math.sin(u * n * Math.PI))),
      rosewood,
    ),
    ...[y, Y - 0.02].flatMap((h) => [
      sheet(24, 1, (u, v) => at(u, h + 0.02 * v, out + 0.012), rosewood),
      sheet(24, 1, (u, v) => at(u, h + 0.02, (out + 0.012) * (1 - v)), rosewood),
      sheet(24, 1, (u, v) => at(u, h, (out + 0.012) * v), rosewood),
    ]),
  )
}
// Slim mouldings that cross into tall diamonds. s runs along the wall as seen, from
// 0 to l; `middle` is the place of one upper crossing.
function lattice(
  p: Point,
  q: Point,
  y: number,
  Y: number,
  half: number,
  rise: number,
  middle: number,
  node: number,
) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
  const parts: T.BufferGeometry[] = []
  const inside = (s: number, h: number) => s >= 0.01 && s <= l - 0.01 && h >= y && h <= Y
  const step = 0.02
  for (const way of both)
    for (let k = -20; k <= 20; k++) {
      // Follow the line and lay a moulding along each stretch that is free.
      let from: Point | undefined, last: Point | undefined
      const lay = () => {
        if (from && last && last[0] - from[0] > 0.02) {
          const [s0, h0] = from,
            [s1, h1] = last
          const long = Math.hypot(s1 - s0, h1 - h0)
          const [c, d] = [(s1 - s0) / long, (h1 - h0) / long]
          const ridge: Point[] = [
            [-0.013, 0],
            [-0.011, 0.009],
            [-0.003, 0.012],
            [0.003, 0.012],
            [0.011, 0.009],
            [0.013, 0],
          ]
          parts.push(
            sheet(
              5,
              Math.max(1, Math.round(long / 0.08)),
              (u, v) => {
                const [w, off] = ridge[Math.round(u * 5)]
                const s = s0 + c * long * v + d * w,
                  h = h0 + d * long * v - c * w
                return [p[0] + a * s - b * off, h, p[1] + b * s + a * off]
              },
              (x, h, z) => shade(rosewood(x, h, z), 0.72),
            ),
          )
        }
        from = last = undefined
      }
      for (let s = -1; s <= l + 1; s += step) {
        const h = node + way * (rise / half) * (s - middle - 2 * half * k)
        if (inside(s, h)) {
          from ??= [s, h]
          last = [s, h]
        } else lay()
      }
      lay()
    }
  return fuse(...parts)
}
const post = 0.12
function panelling() {
  const parts: T.BufferGeometry[] = []
  const [foot, head] = [0.24, 2.24]
  const [A, B] = [alcove.wide, alcove.deep]
  // The wall with the bookcase runs through into the alcove.
  const east: [Point, Point] = [
    [0, D],
    [0, 0],
  ]
  parts.push(
    wall(...east, foot, head, rosewood),
    fluted(...east, 0, foot),
    fluted([0, D], [0, B], head, frieze),
    lattice(...east, foot, head, 0.2975, 0.515, D - 1.72, 1.75),
    // A flat pilaster where the alcove begins.
    plank(0.018, 0, B - 0.05, 0.036, head, 0.1, rosewood),
  )
  // Behind the desk, cut by the slits.
  const cuts = [0, ...slits.at.flatMap((x) => [x - slits.half, x + slits.half]), A]
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [p, q] = [cuts[i], cuts[i + 1]]
    if (i % 2)
      parts.push(
        wall([p, 0], [q, 0], foot, slits.sill, rosewood),
        wall([p, 0], [q, 0], slits.top, alcove.high, rosewood),
        wall([p, 0], [p, -0.16], slits.sill, slits.top, rosewood),
        wall([q, -0.16], [q, 0], slits.sill, slits.top, rosewood),
        slab((p + q) / 2, slits.sill - 0.012, -0.08, q - p, 0.012, 0.16, 0x3a2016),
        slab((p + q) / 2, slits.top, -0.08, q - p, 0.012, 0.16, 0x3a2016),
      )
    else parts.push(wall([p, 0], [q, 0], foot, alcove.high, rosewood))
  }
  parts.push(
    fluted([0, 0], [A, 0], 0, foot),
    wall([0, B], [0, 0], head, alcove.high, rosewood),
    wall([A, 0], [A, B], foot, alcove.high, rosewood),
    fluted([A, 0], [A, B], 0, foot),
    lattice([A, 0], [A, B], foot, alcove.high, 0.2975, 0.515, 0.71, 1.235),
    // The beam over the alcove, fluted like the cornice, and its underside.
    fluted([0, B], [A, B], alcove.beam + 0.05, frieze),
    plank(A / 2, alcove.beam, B - 0.06, A, 0.055, 0.12, rosewood),
    wall([A, B - 0.12], [0, B - 0.12], alcove.beam, alcove.high, rosewood),
  )
  // Lintel of the broad opening toward the gallery.
  const lintel = 2.5
  parts.push(
    wall([W - 0.265, D], [0.135, D], lintel, high, rosewood),
    wall([0.135, D + 0.33], [W - 0.265, D + 0.33], lintel, 2.77, rosewood),
    sheet(1, 1, (u, v) => [0.135 + (W - 0.4) * u, lintel, D + 0.33 * v], 0x2c170f),
  )
  return polished(...parts)
}
// White plaster above the panelling, the ceilings, and the corner with the windows.
function plasterwork() {
  const parts: T.BufferGeometry[] = []
  const B = alcove.deep,
    A = alcove.wide
  const plaster: Paint = (x, y, z) => shade(white, 0.97 + 0.04 * cloud((x + z) * 1.7, y * 1.7))
  const lid = (x: number, X: number, z: number, Z: number, y: number) =>
    parts.push(sheet(8, 8, (u, v) => [x + (X - x) * u, y, z + (Z - z) * v], plaster))
  parts.push(
    wall([0, D], [0, B], frieze, high, plaster),
    wall([0, B], [A, B], frieze, high, plaster),
    wall([A, B], [A + post, B], 0, high, plaster),
  )
  // Two windows meet at the corner; one wall looks north, the other east.
  const pierced = (p: Point, q: Point, from: number, to: number) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const at = (s: number, off = 0): Point => {
      const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
      return [p[0] + a * s + b * off, p[1] + b * s - a * off]
    }
    parts.push(
      wall(at(0), at(from), 0, high, plaster),
      wall(at(to), at(l), 0, high, plaster),
      wall(at(from), at(to), 0, tall.sill, plaster),
      wall(at(from), at(to), tall.top, high, plaster),
      wall(at(from), at(from, 0.2), tall.sill, tall.top, plaster),
      wall(at(to, 0.2), at(to), tall.sill, tall.top, plaster),
    )
  }
  pierced([A + post, B], [W, B], tall.south[0] - A - post, tall.south[1] - A - post)
  pierced([W, B], [W, west], tall.west[0] - B, tall.west[1] - B)
  parts.push(wall([W, west], [W, D], 0, high, plaster))
  // Pale post in the corner between the curtains.
  parts.push(slab(W - 0.05, 0, B + 0.05, 0.1, high, 0.1, white))
  lid(0, W, B - 0.13, D, high)
  lid(0, A, 0, B, alcove.high)
  // Pier between the opening and the outer wall.
  parts.push(slab(W - 0.035, 0, D + 0.17, 0.46, 2.77, 0.34, white))
  return indoors(...parts)
}
const floor = () =>
  indoors(
    sheet(
      70,
      80,
      (u, v) => [W * u, 0.001, (D + 0.35) * (1 - v)],
      (x, _y, z) => {
        const joint = Math.min(Math.abs(((x + 0.3) % 1) - 0.5), Math.abs(((z + 0.1) % 1) - 0.5))
        return shade(0x9c9186, (joint < 0.02 ? 0.9 : 0.97) + 0.06 * cloud(x * 3, z * 3))
      },
    ),
  )

// ------------------------------------------------------------------ curtains
// White cloth behind the slits, tall enough for the room and for the street side.
const panes = () =>
  named(
    'lit both',
    fuse(
      ...slits.at.map((x) =>
        sheet(
          10,
          6,
          (u, v) => [
            x + slits.half * (2 * u - 1),
            slits.sill + (slits.outer - slits.sill) * v,
            -0.165 + 0.004 * Math.sin(u * 22),
          ],
          (X, y) => shade(0xaaa69b, 0.9 + 0.08 * cloud(X * 30, y * 2)),
        ),
      ),
    ),
  )
// White net to the floor, as bright as the window behind each part of it; the colour
// plates A47061S and A47062S show it bright and heaped at the foot, with bobbles. Local x
// runs along the wall from 0 to l, the window lies between the two marks.
const net = (l: number, [from, to]: readonly [number, number]) =>
  named(
    'lit high net',
    sheet(
      Math.round(l * 110),
      40,
      (u, v) => {
        const y = 0.02 + (high - 0.05) * v
        const full = 1 + 0.6 * ease(0.5, 0.02, y)
        return [
          l * u,
          y,
          0.02 * full * Math.sin(u * l * 78 + 2 * cloud(u * 9, y * 0.5)) + 0.05 * ease(0.35, 0.02, y),
        ]
      },
      (x, y, z) => {
        const near =
          ease(from - 0.16, from + 0.06, x) *
          ease(to + 0.16, to - 0.06, x) *
          (0.5 + 0.5 * ease(0.1, tall.sill + 0.1, y)) *
          ease(tall.top + 0.1, tall.top - 0.06, y)
        return shade(0xaaa69b, (0.32 + 0.6 * near) * (0.9 + 5 * z * (1 - 0.4 * near)))
      },
    ),
  )
// Its hem lies on the floor in a loose heap, edged with cotton bobbles.
function fringe(l: number) {
  const n = Math.round(l / 0.045)
  const heap = (u: number) => 0.11 + 0.05 * cloud(u * l * 5, 3) + 0.018 * Math.sin(u * l * 40)
  return cloth(
    sheet(
      n * 5,
      10,
      (u, v) => [
        l * u,
        0.012 +
          (0.035 + 0.02 * Math.sin(u * l * 52)) * Math.sin(v * Math.PI) ** 0.7 +
          0.05 * (1 - v) ** 3,
        0.05 + heap(u) * v,
      ],
      (x, y) => shade(0xb9b5aa, 0.8 + 3 * y + 0.12 * cloud(x * 30, y * 40)),
      true,
    ),
    ...Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n
      return painted(
        new T.IcosahedronGeometry(0.011, 1).translate(
          l * u,
          0.012,
          0.062 + heap(u) + 0.012 * cloud(i * 3.7, 1),
        ),
        0xc4c0b4,
      )
    }),
  )
}
// Heavy velvet drawn to the side, held by a tassel at the height of the hip.
function velvet() {
  const wide = 0.3
  const h = high - 0.03
  return cloth(
    sheet(
      90,
      50,
      (u, v) => {
        const y = 0.01 + (h - 0.01) * v
        const tie = 1 - 0.16 * Math.exp(-(((y - 1.28) / 0.22) ** 2))
        const g = (u - 0.5) * 2
        const fold = Math.sin(u * 5.5 * Math.PI * 2 + 1.4 * cloud(u * 7, y * 0.5))
        return [
          (wide / 2) * g * tie,
          y,
          (0.075 * Math.sqrt(Math.max(0, 1 - g * g * 0.96)) + 0.022 * fold) * tie + 0.01,
        ]
      },
      (x, y, z) => shade(0x5a5245, 0.6 + 7 * z + 0.25 * cloud(x * 40, y * 5)),
    ),
    // A cord round it and the tassel it ends in.
    painted(
      new T.TorusGeometry(0.1, 0.011, 8, 40)
        .rotateX(Math.PI / 2)
        .scale(1.08, 1, 0.72)
        .translate(0, 1.28, 0.025),
      0x6f6246,
    ),
    turned(
      [
        [0.024, 0],
        [0.02, 0.12],
        [0.013, 0.15],
        [0.021, 0.17],
        [0.017, 0.195],
        [0.004, 0.21],
        [0.004, 0.26],
      ],
      16,
      (x, y, z) => shade(0x6f6246, 0.8 + 0.3 * Math.abs(Math.sin(Math.atan2(x, z) * 9 + y))),
    ).translate(0.05, 1.03, 0.1),
  )
}

// ----------------------------------------------------------- pictures and lamps
// A tube of alabaster over each picture, on two cords, with a comb of glass under it.
function tube(l: number, r: number) {
  const n = Math.round(l / 0.028)
  return indoors(
    ...Array.from({ length: n }, (_, i) =>
      slab(((i + 0.5) / n - 0.5) * l * 0.86, -r - 0.055, r + 0.02, 0.011, 0.05, 0.011, 0xb5b0a2),
    ),
    slab(0, -r - 0.006, r + 0.02, l * 0.88, 0.012, 0.03, 0x8c8a82),
  )
}
// The tube itself, brightest where its bulbs are.
const glow = (l: number, r: number) =>
  named(
    'lit alabaster',
    fuse(
      painted(
        new T.CylinderGeometry(r, r, l, 24, 40).rotateZ(Math.PI / 2).translate(0, 0, r + 0.045),
        (x, y, z) =>
          shade(
            0xc4b994,
            0.78 +
              0.14 * Math.cos((x / l) * Math.PI * 6) ** 2 +
              0.12 * (cloud(x * 9, y * 14 + z * 9) - 0.5),
          ),
      ),
      ...both.map((s) =>
        painted(
          new T.SphereGeometry(r, 20, 10).scale(0.35, 1, 1).translate((s * l) / 2, 0, r + 0.045),
          0x958c6f,
        ),
      ),
    ),
  )
const cords = (l: number, h: number) =>
  named(
    'cast silver',
    fuse(
      ...both.flatMap((s) => [
        slab((s * l) / 2, 0, 0.012, 0.003, h, 0.003, 0x4a463f),
        painted(new T.SphereGeometry(0.011, 12, 8).translate((s * l) / 2, h, 0.012), silver),
      ]),
    ),
  )
function framed(w: number, h: number, t: number, tone: number) {
  const parts = [
    ...both.map((s) => slab(s * (w / 2 + t / 2), -h / 2 - t, 0.018, t, h + 2 * t, 0.036, tone)),
    ...both.map((s) => slab(0, s > 0 ? h / 2 : -h / 2 - t, 0.018, w, t, 0.036, tone)),
  ]
  return named('cast frame', fuse(...parts))
}
function pictures() {
  // On the wall with the bookcase, x to the viewer's right.
  group(0.004, 0, 0, -90, () => {
    const hang = (
      key: string,
      name: string,
      z: number,
      y: number,
      w: number,
      h: number,
      tone: number,
    ) => {
      group(-z, y, 0, 0, () => {
        painting(
          name,
          [
            [-w / 2, -h / 2],
            [w / 2, -h / 2],
            [w / 2, h / 2],
            [-w / 2, h / 2],
          ],
          0,
          0,
          0.02,
          { tone: 0xa89d86 },
        )
        put('study frame ' + key, () => framed(w, h, 0.028, tone))
        put('study cords ' + key, () => cords(w - 0.04, 2.31 - y))
      })
    }
    hang('ship', 'house-ship', 2.58, 1.575, 0.86, 0.71, 0x9a9483)
    hang('rider', 'house-rider', 0.655, 1.48, 0.48, 0.44, 0xc9c6ba)
    group(-2.6, 2.12, 0, 0, () => {
      put('study tube', () => tube(0.86, 0.048))
      put('study glow', () => glow(0.86, 0.048))
    })
    group(-0.72, 1.92, 0, 0, () => {
      put('study short tube', () => tube(0.36, 0.042))
      put('study short glow', () => glow(0.36, 0.042))
    })
  })
  // Its fellow on the far side of the alcove; the picture under it can't be read.
  group(alcove.wide - 0.004, 1.92, 0.72, 90, () => {
    put('study short tube', () => tube(0.36, 0.042))
    put('study short glow', () => glow(0.36, 0.042))
  })
}

// ---------------------------------------------------------------- furniture
// Low bookcase of five bays with an ivory line under its top.
const shelf = { z: 1.88, Z: 3.34, d: 0.35, high: 1.13, foot: 0.11 }
function bookcase() {
  const { z, Z, d, high: h, foot } = shelf
  const m = (z + Z) / 2,
    l = Z - z
  const cuts = [Z - 0.02, 3.06, 2.76, 2.48, 2.19, z + 0.02]
  const parts = [
    plank(d / 2, foot, m, d, 0.13, l, ebony),
    plank(0.012, foot, m, 0.02, h - foot - 0.04, l, () => 0x120d0a),
    plank(d / 2 + 0.01, h - 0.045, m, d + 0.03, 0.045, l + 0.06, ebony),
  ]
  for (const [i, c] of cuts.entries()) {
    parts.push(plank(d / 2, foot, c, d, h - foot - 0.045, i % 5 ? 0.022 : 0.04, ebony))
    if (i === 5) break
    const next = cuts[i + 1]
    for (const y of i ? [0.91, 0.72, 0.57] : [0.91, 0.71, 0.49])
      parts.push(plank(d / 2, y - 0.016, (c + next) / 2, d - 0.01, 0.016, c - next, ebony))
  }
  return polished(...parts)
}
const shelfTrim = () => {
  const { z, Z, d, high: h, foot } = shelf
  const m = (z + Z) / 2,
    l = Z - z
  return indoors(
    slab(d / 2 + 0.012, h - 0.05, m, d + 0.03, 0.008, l + 0.062, 0xd9cfb6),
    // It stands on a step of pale stone.
    slab(d / 2 + 0.05, 0, m, d + 0.1, foot, l + 0.16, 0xb5ac9b),
  )
}
// Books and papers lie where plate 35 shows them; their titles can't be read.
function books() {
  const parts: T.BufferGeometry[] = []
  const paper = 0xcfc6b0
  const upright = (z: number, y: number, t: number, h: number, w: number, tone: number, lean = 0) => {
    const g = fuse(
      slab(0, 0, 0, w, h, t, tone),
      slab(-0.004, 0.004, 0, w, h - 0.001, t - 0.006, paper),
      ...[0.18, 0.5, 0.82].map((k) => slab(w / 2, h * k, 0, 0.003, 0.004, t + 0.001, shade(tone, 1.5))),
    )
    parts.push(g.rotateX(lean).translate(0.3 - w / 2, y + 0.002, z))
  }
  const lying = (z: number, y: number, t: number, w: number, l: number, tone: number, turn = 0) =>
    parts.push(
      fuse(slab(0, 0, 0, w, t, l, tone), slab(0.002, 0.004, 0, w, t - 0.008, l - 0.012, paper))
        .rotateY(turn)
        .translate(0.19, y + 0.002, z),
    )
  // Upper row.
  for (const [i, t] of [0.024, 0.022, 0.02].entries())
    upright(3.285 - i * 0.027, 0.91, t, 0.165 - 0.004 * i, 0.12, 0xb9ae96)
  upright(3.19, 0.912, 0.022, 0.165, 0.12, 0xc4bba4, 0.2)
  upright(3.035, 0.91, 0.02, 0.145, 0.11, 0x8d7f66)
  lying(2.92, 0.91, 0.026, 0.13, 0.17, 0x6a5139)
  for (const [i, tone] of [0x9b8c70, 0x7c6a50, 0xa3977e, 0x5d4a37].entries())
    upright(2.735 - i * 0.03, 0.91, 0.026, 0.155 + 0.006 * (i % 2), 0.12, tone)
  for (let i = 0; i < 9; i++)
    lying(2.335, 0.91 + i * 0.012, 0.011, 0.2, 0.22 - 0.01 * (i % 3), 0xc9c1ad, 0.03 * ((i % 3) - 1))
  // Second row.
  for (let i = 0; i < 3; i++)
    lying(2.91, 0.72 + i * 0.041, 0.04, 0.17, 0.25, [0x4b3426, 0x5a4431, 0x3f3029][i], 0.03 * (i - 1))
  for (let i = 0; i < 2; i++) lying(2.33, 0.72 + i * 0.013, 0.012, 0.2, 0.21, 0xbfb69f, 0.05 * i)
  for (let i = 0; i < 4; i++) lying(2.05, 0.72 + i * 0.012, 0.011, 0.2, 0.22, 0xd0c8b4, 0.04 * i)
  // Tall volumes at the bottom.
  for (let i = 0; i < 7; i++)
    upright(
      3.02 - i * 0.036,
      0.29,
      0.033,
      0.245 - 0.008 * ((i * 5) % 3),
      0.17,
      [0x4a3a2b, 0x3a2d25, 0x54432f][i % 3],
    )
  return named('glazed books', fuse(...parts))
}
// Desk in ebony with a leather field, its edge cut in fine flutes.
// Solved from plate 35, as is the chair behind it.
const table = { x: 1.25, z: 0.695, w: 1.38, d: 0.88, h: 0.752 }
function desk() {
  const { w, d, h } = table
  const rim: T.BufferGeometry[] = []
  for (const s of both)
    for (const [l, turn, off] of [
      [w, 0, d / 2],
      [d, Math.PI / 2, w / 2],
    ]) {
      const n = Math.round(l / 0.014)
      rim.push(
        sheet(
          n * 4,
          1,
          (u, v) => [
            (u - 0.5) * l,
            h - 0.045 + 0.04 * v,
            off - 0.004 * Math.abs(Math.sin(u * n * Math.PI)),
          ],
          (x, y) => shade(ebony(x, y, off), 1.25),
        ).rotateY(turn + (s > 0 ? 0 : Math.PI)),
      )
    }
  const parts = [
    ...rim,
    plank(0, h - 0.006, 0, w, 0.006, d, ebony),
    plank(0, h - 0.052, 0, w - 0.012, 0.008, d - 0.012, ebony),
    // Two deep boxes of drawers and a shallow one between them.
    ...both.map((s) => plank(s * (w / 2 - 0.19), 0.285, 0, 0.31, h - 0.335, d - 0.1, ebony)),
    plank(0, 0.6, 0, w - 0.66, h - 0.65, d - 0.14, ebony),
  ]
  // Each box stands on four slim legs; the outer ones climb its corners to a pale tip.
  for (const s of both)
    for (const q of both)
      parts.push(
        ...leg(s * (w / 2 - 0.022), q * (d / 2 - 0.032), 0.6, 0.032, 0.02, ebony, [0, 0], 0.05),
        ...leg(s * (w / 2 - 0.36), q * (d / 2 - 0.1), 0.29, 0.034, 0.022, ebony, [0, 0], 0.05),
      )
  return polished(...parts)
}
const deskTop = () => {
  const { w, d, h } = table
  return hide(
    sheet(20, 10, (u, v) => [(u - 0.5) * (w - 0.24), h + 0.001, (0.5 - v) * (d - 0.16)], leather),
    // Writing slide in the front, edged in ivory, over the fluted rim.
    slab(-0.05, h - 0.084, d / 2 + 0.002, 0.69, 0.082, 0.016, 0xc9bfa6),
    slab(-0.05, h - 0.072, d / 2 + 0.009, 0.655, 0.05, 0.004, 0x1d1815),
    ...both.map((s) => slab(s * (w / 2 - 0.022), 0.6, d / 2 - 0.032, 0.03, 0.022, 0.03, 0xc9bfa6)),
    // A blotter.
    slab(-0.05, h, -0.12, 0.5, 0.012, 0.32, 0x211b17),
  )
}
// Table lamp: three stems of silvered bronze round a shaft, under a plain shade.
function lamp() {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.084, 0],
        [0.084, 0.018],
        [0.078, 0.024],
        [0.03, 0.026],
        [0.022, 0.05],
        [0.034, 0.066],
        [0, 0.07],
      ],
      32,
      silver,
    ),
    painted(new T.CylinderGeometry(0.007, 0.009, 0.5, 12).translate(0, 0.31, 0), silver),
    painted(new T.SphereGeometry(0.012, 12, 8).scale(0.8, 2, 0.8).translate(0, 0.58, 0), silver),
  ]
  for (let k = 0; k < 3; k++) {
    const line = new T.CatmullRomCurve3(
      [
        [0.02, 0.055],
        [0.05, 0.08],
        [0.08, 0.15],
        [0.092, 0.26],
        [0.09, 0.4],
      ].map(([r, y]) => new T.Vector3(r, y, 0)),
    )
    const g = new T.TubeGeometry(line, 28, 0.009, 8)
    g.deleteAttribute('uv')
    parts.push(painted(g.rotateY((k * Math.PI * 2) / 3 + 0.5), silver))
  }
  return named('cast silver', fuse(...parts))
}
const lampshade = () => {
  const cone = (back: boolean) =>
    sheet(
      40,
      6,
      (u, v) => {
        const g = u * Math.PI * 2,
          r = 0.195 - 0.07 * v - (back ? 0.002 : 0)
        return [r * Math.sin(g), 0.4 + 0.14 * v, r * Math.cos(g)]
      },
      (x, y) => shade(0xb3a888, 0.92 + 0.1 * cloud(x * 14, y * 14)),
      back,
    )
  return indoors(cone(false), cone(true))
}

// Low armchair in black morocco: the back runs forward into the arms in one sweep.
// Local +z is forward.
const sides: Point[] = (() => {
  const line: Point[] = []
  for (let i = 0; i <= 12; i++) line.push([-0.335 + 0.012 * (1 - i / 12), 0.34 - (0.36 * i) / 12])
  for (let i = 1; i < 40; i++) {
    const g = (i / 40) * Math.PI
    line.push([
      -0.335 * Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.8,
      -0.02 - 0.37 * Math.sin(g) ** 0.85,
    ])
  }
  for (let i = 12; i >= 0; i--) line.push([0.335 - 0.012 * (1 - i / 12), 0.34 - (0.36 * i) / 12])
  return line
})()
function armchair() {
  const n = sides.length - 1
  const rim = (z: number) => 0.615 + 0.185 * ease(0.12, -0.3, z)
  // Point of the upholstery, `off` inward from its outer face.
  const at = (i: number, y: number, off: number): V3 => {
    const [x, z] = sides[i]
    const [a, b] = sides[Math.max(0, i - 1)],
      [c, d] = sides[Math.min(n, i + 1)]
    const l = Math.hypot(c - a, d - b)
    const lean = 0.035 * clamp((y - 0.2) / 0.6) * clamp(-z / 0.35)
    return [x - ((d - b) / l) * off, y, z + ((c - a) / l) * off - lean]
  }
  const thick = 0.085
  put('morocco chair', () =>
    hide(
      sheet(
        n,
        12,
        (u, v) => at(Math.round(u * n), 0.2 + (rim(sides[Math.round(u * n)][1]) - 0.22) * v, 0),
        leather,
        true,
      ),
      // Over the top and down inside to the seat.
      sheet(
        n,
        18,
        (u, v) => {
          const i = Math.round(u * n),
            Y = rim(sides[i][1]) - 0.02
          if (v <= 0.5) {
            const g = v * 2 * Math.PI
            return at(i, Y + 0.022 * Math.sin(g), (thick / 2) * (1 - Math.cos(g)))
          }
          const t = (v - 0.5) * 2
          return at(i, Y - (Y - 0.36) * t, thick + 0.018 * Math.sin(t * Math.PI))
        },
        leather,
        true,
      ),
      // Fronts of the arms, and the apron under the seat.
      ...both.map((s) => slab(s * 0.281, 0.2, 0.325, 0.085, 0.4, 0.034, 0x1b1714)),
      slab(0, 0.2, 0.31, 0.5, 0.17, 0.04, 0x1b1714),
      seat([0, 0.4, 0.02], [0.49, 0.13, 0.62], 0.04, [0.004, 0.03, 0.012], (p) => {
        const back = clamp((-0.02 - p.z) / 0.3)
        p.x *= 1 - 0.45 * back ** 2.4
      }),
      // A corded seam along the outer edge.
      sheet(
        n,
        6,
        (u, v) => {
          const i = Math.round(u * n),
            g = v * Math.PI * 2
          return at(i, rim(sides[i][1]) - 0.022 + 0.005 * Math.sin(g), 0.002 - 0.005 * Math.cos(g))
        },
        () => 0x2b2520,
        true,
      ),
    ),
  )
  put('morocco chair wood', () => {
    const outline = new T.Shape(sides.map(([x, z]) => new T.Vector2(x * 1.035, -z * 1.035)))
    const ring = (y: number, h: number, k: number) => {
      const g = new T.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false, curveSegments: 1 })
        .rotateX(-Math.PI / 2)
        .scale(k, 1, k)
        .translate(0, y, 0)
      g.deleteAttribute('uv')
      return painted(g, ebony)
    }
    return polished(
      ring(0.145, 0.06, 1),
      ring(0.16, 0.012, 1.012),
      ring(0.186, 0.008, 1.012),
      ...both.flatMap((s) => [
        ...leg(s * 0.29, 0.29, 0.15, 0.07, 0.05, ebony, [0, 0], 0),
        ...leg(s * 0.25, -0.25, 0.15, 0.06, 0.045, ebony, [s * 0.03, -0.05], 0),
      ]),
    )
  })
}
// Chair with a high wrapped back, all in leather, on thin ebony legs.
function shellChair(key: string, top: number, R: number) {
  const reach = 1.78
  const rim = (g: number) => 0.46 + (top - 0.46) * (1 - Math.abs(g / reach) ** 2.3)
  const at = (g: number, y: number, off: number): V3 => {
    const lean = 0.13 * clamp((y - 0.42) / 0.55) ** 1.2 * (0.6 + 0.4 * Math.cos(g))
    const r = R + off
    return [r * Math.sin(g), y, -r * 0.95 * Math.cos(g) - lean]
  }
  put(key, () =>
    hide(
      sheet(
        48,
        14,
        (u, v) => {
          const g = (u - 0.5) * 2 * reach
          return at(-g, 0.4 + (rim(g) - 0.4) * v, 0.018)
        },
        leather,
      ),
      sheet(
        48,
        14,
        (u, v) => {
          const g = (u - 0.5) * 2 * reach
          return at(
            g,
            0.4 + (rim(g) - 0.4) * v,
            -0.018 - 0.014 * Math.sin(v * Math.PI) * Math.cos(g / 1.2),
          )
        },
        leather,
      ),
      sheet(
        48,
        6,
        (u, v) => {
          const g = (u - 0.5) * 2 * reach
          return at(-g, rim(g) + 0.012 * Math.sin(v * Math.PI), 0.018 * Math.cos(v * Math.PI))
        },
        leather,
      ),
      seat([0, 0.42, 0.03], [2 * R - 0.03, 0.09, 2 * R + 0.02], 0.035, [0.004, 0.022, 0.01], (p) => {
        const back = clamp((0.02 - p.z) / 0.24),
          front = clamp((p.z - 0.08) / 0.2)
        p.x *= 1 - 0.4 * back ** 2 - 0.22 * front ** 2
      }),
    ),
  )
  put(key + ' wood', () =>
    polished(
      turned(
        [
          [R - 0.03, 0.335],
          [R - 0.005, 0.34],
          [R - 0.005, 0.38],
          [R - 0.03, 0.385],
        ],
        40,
        ebony,
      ),
      ...both.flatMap((s) => [
        ...leg(s * 0.15, 0.15, 0.36, 0.042, 0.02, ebony, [s * 0.01, 0.02], 0.045),
        ...leg(s * 0.13, -0.15, 0.36, 0.042, 0.022, ebony, [s * 0.03, -0.07], 0),
      ]),
    ),
  )
}

export function studyRoom() {
  put('study panelling', panelling)
  put('study plaster', plasterwork)
  put('study floor', floor)
  put('study panes', panes)
  const [A, B] = [alcove.wide + post, alcove.deep]
  // Nets hang before both windows, the velvet is drawn to their outer sides.
  const [p, q] = tall.south
  group(A, 0, B + 0.07, 0, () => {
    put('study net south', () => net(W - A - 0.08, [p - A, q - A]))
    put('study fringe south', () => fringe(W - A - 0.08))
  })
  const [r, t] = tall.west
  group(W - 0.07, 0, B + 0.08, 90, () => {
    put('study net west', () => net(west - B - 0.08, [r - B - 0.08, t - B - 0.08]))
    put('study fringe west', () => fringe(west - B - 0.08))
  })
  group(A + 0.15, 0, B + 0.12, 0, () => put('study velvet', velvet))
  group(W - 0.12, 0, west - 0.08, 90, () => put('study velvet', velvet))
  pictures()
  put('study bookcase', bookcase)
  put('study bookcase trim', shelfTrim)
  put('study books', books)
  group(table.x, 0, table.z, 0, () => {
    put('study desk', desk)
    put('study desk leather', deskTop)
    group(0.36, table.h + 0.001, 0.01, 0, () => {
      put('study lamp', lamp)
      put('study lamp shade', lampshade)
    })
  })
  const c = { x: 0.38, z: 1.1, w: 3.5, d: 2.46 }
  const rug = new T.BufferGeometry()
  rug.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [c.x, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z, c.x, 0.012, c.z],
      3,
    ),
  )
  rug.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  rug.setIndex([0, 1, 2, 0, 2, 3])
  rug.computeVertexNormals()
  paintedForm('house-study-carpet', rug, 0xc4bcab, 0.95)
  // Bearings are of this room: 0 faces the gallery, 90 the bookcase.
  group(1.14, 0.012, 2.75, -143, armchair)
  group(2.44, 0.012, 2.1, 97, armchair)
  group(0.87, 0.012, 1.68, -122, () => shellChair('study tall chair', 0.99, 0.23))
  group(1.14, 0, 0.27, 12, () => shellChair('study desk chair', 0.92, 0.27))
}

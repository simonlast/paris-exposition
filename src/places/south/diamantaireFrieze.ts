// The cast frieze of the Diamantaires: discs, spirals, toothed wheels and
// triangles heaped like cut stones. Every motif is placed where A47092S and
// A47963 show it, on one face squared up at 500 px a metre. Its left edge is
// at 0 and the cornice at 0. All eight faces had the same casting.
import * as T from 'three'
import { dice, fuse, painted, sheet, turned, type V3 } from '../../kit/southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

type Kind =
  | 'disc' // Plain, slightly domed
  | 'rim' // A disc inside a wide ring
  | 'rings' // Concentric ridges
  | 'spiral'
  | 'wheel' // A disc inside a scalloped ring
  | 'cog' // A solid scalloped plate
  | 'waves' // Scalloped ridges, most of them cut by the arris
  | 'three'
  | 'four'
  | 'six' // Flat plates with so many sides
type Motif = [Kind, number, number, number, number?]
// Later ones lie over earlier ones. The last number turns a plate, in degrees.
const motifs: Motif[] = [
  // Left of the hood.
  ['rim', 222, 28, 66],
  ['cog', 130, 92, 48],
  ['rim', 38, 48, 64],
  ['six', 320, 30, 40],
  ['disc', 463, 30, 36],
  ['four', 240, 118, 56, 45],
  ['rings', 352, 118, 70],
  ['disc', 442, 102, 43],
  ['three', 510, 165, 36, 180],
  ['disc', 40, 160, 40],
  ['disc', 78, 145, 32],
  ['disc', 40, 240, 38],
  ['rim', 225, 185, 46],
  ['spiral', 128, 218, 70],
  ['disc', 385, 290, 35],
  ['disc', 435, 205, 41],
  ['wheel', 297, 250, 64],
  ['rim', 500, 278, 64],
  ['disc', 182, 290, 46],
  ['three', 70, 325, 42, 190],
  ['rings', 240, 345, 42],
  ['disc', 265, 365, 38],
  ['disc', 425, 380, 37],
  ['spiral', 345, 360, 50],
  ['cog', 158, 395, 62],
  ['rim', 35, 438, 64],
  ['disc', 105, 475, 28],
  ['disc', 262, 430, 36],
  ['disc', 350, 445, 46],
  ['disc', 290, 472, 41],
  ['six', 308, 540, 39, 30],
  ['disc', 190, 585, 38],
  ['spiral', 202, 505, 66],
  ['rings', 262, 660, 62],
  ['disc', 200, 720, 32],
  ['disc', 176, 802, 28],
  ['rings', 118, 555, 34],
  ['disc', 545, 40, 22],
  // Right of the hood.
  ['waves', 1392, 58, 135],
  ['rim', 805, 45, 56],
  ['disc', 898, 70, 32],
  ['six', 968, 38, 36],
  ['cog', 1050, 58, 48],
  ['three', 1140, 74, 34],
  ['disc', 1232, 58, 34],
  ['disc', 830, 125, 20],
  ['disc', 918, 155, 42],
  ['rings', 1003, 165, 64],
  ['disc', 1160, 165, 19],
  ['disc', 1095, 172, 37],
  ['disc', 1245, 140, 42],
  ['disc', 1350, 160, 28],
  ['three', 868, 215, 26, 180],
  ['disc', 975, 285, 30],
  ['disc', 930, 250, 41],
  ['disc', 975, 345, 38],
  ['wheel', 1070, 305, 64],
  ['disc', 1175, 340, 46],
  ['disc', 1325, 215, 38],
  ['disc', 1285, 200, 35],
  ['spiral', 1230, 270, 72],
  ['disc', 1305, 285, 46],
  ['three', 1290, 380, 36, 90],
  ['rim', 1345, 352, 44],
  ['disc', 1095, 420, 41],
  ['disc', 1090, 482, 38],
  ['spiral', 1023, 412, 50],
  ['wheel', 1195, 450, 62],
  ['disc', 1026, 478, 34],
  ['three', 1062, 530, 44, 90],
  ['rim', 1340, 475, 60],
  ['disc', 1262, 518, 34],
  ['disc', 1180, 640, 40],
  ['disc', 1235, 602, 30],
  ['rim', 1165, 552, 64],
  ['rings', 1128, 690, 48],
  ['disc', 1175, 760, 29],
  ['disc', 1225, 818, 38],
  ['rings', 1262, 880, 34],
  ['three', 1080, 608, 30, 180],
  // Behind it, round the badge.
  ['rings', 675, 165, 42],
  ['disc', 610, 215, 25],
  ['disc', 598, 262, 22],
  ['rim', 555, 330, 40],
  ['disc', 552, 405, 38],
  ['rings', 575, 455, 36],
  ['disc', 500, 450, 36],
  ['spiral', 465, 540, 58],
  ['three', 555, 580, 32],
  ['disc', 760, 230, 20],
  ['disc', 800, 296, 18],
  ['three', 830, 372, 30],
  ['rim', 818, 425, 46],
  ['disc', 885, 455, 36],
  ['rings', 830, 525, 56],
  ['disc', 776, 585, 32],
  ['disc', 930, 548, 26],
  ['disc', 920, 600, 20],
]
const S = 500,
  edge = 1.4

// Under the hoods the plaster takes the gold of the glass.
export const gilt = (paint: number, x: number, y: number) =>
  Math.abs(x) < 0.52 * (4.98 - y) + 0.02 ? mix(paint, 0xc9a75c, 0.3) : paint

// A ridge along a curve of radius r(u), with a rounded top.
function ridge(
  steps: number,
  r: (u: number) => number,
  turns: number,
  w: number,
  h: number,
  paint: number,
) {
  return sheet(
    steps,
    3,
    (u, v): V3 => {
      const a = u * turns * 2 * Math.PI,
        q = r(u) + w * (v - 0.5)
      return [q * Math.cos(a), q * Math.sin(a), v > 0.1 && v < 0.9 ? h : 0]
    },
    paint,
    true,
  )
}
const plate = (r: number, h: number, sides: number, paint: number, turn = 0) =>
  turned(
    [
      [r, 0],
      [r, 0.85 * h],
      [r, 0.85 * h],
      [r - 0.15 * h, h],
      [r - 0.15 * h, h],
      [0.62 * r, 1.1 * h],
      [0, 1.02 * h],
    ],
    sides,
    paint,
  )
    .rotateX(Math.PI / 2)
    .rotateZ((turn * Math.PI) / 180)
const scallop = (r: number, n: number) => (u: number) =>
  r * (0.9 + 0.12 * Math.abs(Math.sin(u * n * Math.PI)))

// Small plain discs close the ground between the motifs, as in the plates, where
// hardly any plaster shows. Their exact places are inferred.
function filler(): Motif[] {
  const roll = dice(36),
    list: Motif[] = []
  for (const size of [44, 34, 27, 21, 16])
    for (let i = 0; i < 1500; i++) {
      const x = 1390 * roll(),
        y = 1130 * roll()
      // Only on the wall above the window and the hood's feet.
      const side = Math.abs(x - 695)
      if (y > 600 && side < 340 + 0.53 * (y - 600)) continue
      // Clear of the badge.
      if (side < 105 + size && y > 200 - size && y < 575 + size) continue
      const near = ([, X, Y, R]: Motif) => Math.hypot(X - x, Y - y) - R
      if (motifs.every((m) => near(m) > 0.28 * size) && list.every((m) => near(m) > 0.72 * size))
        list.push(['disc', Math.round(x), Math.round(y), Math.round(size * (0.9 + 0.2 * roll()))])
    }
  return list
}
export function heap() {
  const parts: T.BufferGeometry[] = []
  const small = filler()
  ;[...small, ...motifs].forEach(([kind, px, py, size, turn = 0], i) => {
    const r = size / S,
      x = px / S - 1.39,
      y = 4.98 - py / S
    const bright = gilt(shade(0xe1dfda, 0.9 + 0.1 * ((i * 0.618) % 1)), x, y),
      low = shade(bright, 0.86)
    const h = i < small.length ? 0.006 + 0.004 * ((i * 0.382) % 1) : 0.013 + 0.009 * ((i * 0.382) % 1)
    const g: T.BufferGeometry[] = []
    if (kind === 'disc') g.push(plate(r, h, 22, bright))
    else if (kind === 'three')
      g.push(
        turned(
          [
            [r * 1.2, 0],
            [r * 1.2, h],
            [r, h + 0.004],
            [0, h + 0.012],
          ],
          3,
          bright,
        )
          .rotateX(Math.PI / 2)
          .rotateZ(Math.PI + (turn * Math.PI) / 180),
      )
    else if (kind === 'four' || kind === 'six')
      g.push(plate(r, h, kind === 'four' ? 4 : 6, bright, turn))
    else if (kind === 'rim')
      g.push(
        plate(r, 0.005, 26, low),
        ridge(30, () => r - 0.012, 1, 0.022, 0.013, bright),
        plate(r * 0.64, h, 20, bright),
      )
    else if (kind === 'rings') {
      g.push(plate(r, 0.005, 26, low), plate(r * 0.3, h, 16, bright))
      for (const t of [0.5, 0.72, 0.93]) g.push(ridge(28, () => r * t, 1, r * 0.13, 0.013, bright))
    } else if (kind === 'spiral')
      g.push(
        plate(r, 0.005, 28, low),
        ridge(84, (u) => r * (0.12 + 0.82 * u), 3, r * 0.17, 0.016, bright),
      )
    else if (kind === 'cog')
      g.push(ridge(60, scallop(r * 0.93, 10), 1, 0.02, h * 0.9, bright), plate(r * 0.9, h, 30, bright))
    else if (kind === 'wheel')
      g.push(
        plate(r * 0.9, 0.005, 24, low),
        ridge(66, scallop(r * 0.96, 11), 1, 0.022, 0.016, bright),
        ridge(44, scallop(r * 0.72, 11), 1, 0.012, 0.01, low),
        plate(r * 0.52, h, 20, bright),
      )
    else
      for (const t of [0.3, 0.48, 0.66, 0.84, 1])
        g.push(ridge(96, scallop(r * t, 14), 1, 0.024, 0.015, bright))
    // Cast from a mould cut by hand: none is quite round or lies quite flat, and
    // the silvering has worn from their edges and gathered dust below.
    const lean = 0.05 * Math.sin(i * 2.4),
      nod = 0.05 * Math.cos(i * 3.7)
    for (const q of g) {
      const p = q.attributes.position,
        tint = q.attributes.color.array
      for (let k = 0; k < p.count; k++) {
        const X = p.getX(k),
          Y = p.getY(k),
          Z = p.getZ(k)
        const a = Math.atan2(Y, X)
        const out = 1 + 0.022 * Math.sin(2 * a + i) + 0.014 * Math.sin(5 * a + 2.3 * i)
        p.setXYZ(k, X * out, Y * out, Z > 0.001 ? Math.max(0.002, Z + lean * X + nod * Y) : Z)
        const wear =
          (0.8 + 0.3 * cloud((x + X) * 13, (y + Y) * 13)) *
          (cloud((x + X) * 47 + 5, (y + Y) * 47) > 0.76 ? 0.8 : 1) *
          (0.95 + (0.06 * Y) / r)
        for (let c = 0; c < 3; c++) tint[4 * k + c] = Math.min(255, tint[4 * k + c] * wear)
      }
      p.needsUpdate = true
      q.translate(x, y, (i % 5) * 0.0012)
      // The casting ends at the arris and under the cornice.
      for (let k = 0; k < p.count; k++) {
        const X = p.getX(k),
          Y = p.getY(k)
        if (Math.abs(X) > edge) p.setX(k, Math.sign(X) * edge)
        if (Y > 4.965) p.setY(k, 4.965)
      }
      parts.push(q)
    }
  })
  const g = fuse(...parts)
  g.name = 'glazed diamond frieze'
  return g
}
// Rough silvered ground between the motifs, with the window cut out.
export function ground(outline: [number, number][]) {
  const q = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  return painted(new T.ShapeGeometry(q).toNonIndexed(), (x, y) =>
    gilt(mix(0x8f8b82, 0xa8a49a, cloud(x * 6, y * 6)), x, y),
  )
}

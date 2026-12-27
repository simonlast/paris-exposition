import type { Form, XYZ } from '../cours/form.ts'

// The tiles of the Turkish pavilion, traced from the postcard after its camera had turned the
// front square on. Lines are true to a few centimetres. The picture has no colour: blue, turquoise
// and red on white are the glazes of Kütahya, where the tiles were made.
export type P = [number, number]
const cobalt = 0x4a6597
const turquoise = 0x5f9d9c
const red = 0xb0604c
const pale = 0xc9c1a4

// A line of even width that ends in points where `taper` says so.
function stroke(f: Form, points: P[], w: number, z: number, taper = 0) {
  const line: P[] = []
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [
      points[Math.max(0, i - 1)],
      points[i],
      points[i + 1],
      points[Math.min(points.length - 1, i + 2)],
    ]
    const n = 5
    for (let k = 0; k < n; k++) {
      const t = k / n
      const mix = (j: 0 | 1) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
      line.push([mix(0), mix(1)])
    }
  }
  line.push(points[points.length - 1])
  const side = line.map((p, i): [XYZ, XYZ] => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const d = Math.hypot(dx, dy) || 1
    const h = (w / 2) * (taper ? Math.min(1, 0.25 + (line.length - 1 - i) / (line.length * taper)) : 1)
    return [
      [p[0] - (dy / d) * h, p[1] + (dx / d) * h, z],
      [p[0] + (dy / d) * h, p[1] - (dx / d) * h, z],
    ]
  })
  for (let i = 0; i + 1 < side.length; i++)
    f.quad(side[i][1], side[i + 1][1], side[i + 1][0], side[i][0])
}
// A closed shape with its corners rounded off, by cutting them twice.
const round = (q: P[]) => {
  for (let k = 0; k < 2; k++)
    q = q.flatMap((a, i) => {
      const b = q[(i + 1) % q.length]
      return [
        [a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22],
        [a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78],
      ] as P[]
    })
  return q
}
const disc = (x: number, y: number, r: number, n = 20): P[] =>
  Array.from({ length: n }, (_, i): P => [
    x + r * Math.cos((i * 2 * Math.PI) / n),
    y + r * Math.sin((i * 2 * Math.PI) / n),
  ])
function ring(f: Form, x: number, y: number, z: number, r: number, w: number, n = 20) {
  const at = (i: number, q: number): XYZ => [
    x + q * Math.cos((i * 2 * Math.PI) / n),
    y + q * Math.sin((i * 2 * Math.PI) / n),
    z,
  ]
  for (let i = 0; i < n; i++) f.quad(at(i, r - w), at(i, r), at(i + 1, r), at(i + 1, r - w))
}

// One tile of the field: a ring round a flower with a dot, and a quarter flower at each corner.
export function rosette(f: Form, x: number, y: number, z: number, w: number, h: number, dark = false) {
  const r = Math.min(w, h) * 0.39
  if (dark) {
    f.use('glaze', cobalt, f.vary(0.05))
    f.quad(
      [x - w * 0.43, y - h * 0.43, z],
      [x + w * 0.43, y - h * 0.43, z],
      [x + w * 0.43, y + h * 0.43, z],
      [x - w * 0.43, y + h * 0.43, z],
    )
    z += 0.0015
  }
  if (!dark) {
    // A pale disc on the tinted ground.
    f.use('glaze', 0xdfdac8, f.vary(0.04))
    f.slab(disc(x, y, r * 0.95, 16), z - 0.0005, 0)
  }
  f.use('glaze', dark ? 0xeee9da : cobalt, f.vary(0.07))
  ring(f, x, y, z, r, r * 0.12)
  ring(f, x, y, z, r * 0.38, r * 0.09, 12)
  f.use('glaze', turquoise, f.vary(0.07))
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    const at = (q: number, d: number): XYZ => [
      x + r * q * Math.cos(a + d),
      y + r * q * Math.sin(a + d),
      z,
    ]
    f.tri(at(0.46, 0), at(0.62, -0.2), at(0.8, 0))
    f.tri(at(0.46, 0), at(0.8, 0), at(0.62, 0.2))
  }
  f.use('glaze', red, f.vary(0.07))
  f.slab(disc(x, y, r * 0.16, 10), z, 0)
  f.use('glaze', turquoise, f.vary(0.07))
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const [cx, cy] = [x + a * w * 0.495, y + b * h * 0.495]
      const s = Math.min(w, h) * 0.17
      const line: XYZ[] = [
        [cx, cy, z],
        [cx - a * s, cy, z],
        [cx - a * s * 0.42, cy - b * s * 0.42, z],
        [cx, cy - b * s, z],
      ]
      if (a * b < 0) line.reverse()
      f.quad(line[0], line[1], line[2], line[3])
    }
  // Joints between the tiles.
  f.use('glaze', 0xbdb6a3)
  f.quad(
    [x - w / 2, y - h / 2, z - 0.001],
    [x + w / 2, y - h / 2, z - 0.001],
    [x + w / 2, y - h / 2 + 0.004, z - 0.001],
    [x - w / 2, y - h / 2 + 0.004, z - 0.001],
  )
  f.quad(
    [x - w / 2, y - h / 2, z - 0.001],
    [x - w / 2 + 0.004, y - h / 2, z - 0.001],
    [x - w / 2 + 0.004, y + h / 2, z - 0.001],
    [x - w / 2, y + h / 2, z - 0.001],
  )
}

// The vase with its flowering stem, in the blind arches. Points are read on the postcard at 300 to
// the metre from the axis, 4.3 m above the ground.
export function flowers(f: Form) {
  const p = (x: number, y: number): P => [(x - 760) / 300, 4.3 - y / 300]
  const both = (fn: (m: (q: P[]) => P[]) => void) => {
    fn((q) => q)
    fn((q) => q.map(([x, y]): P => [-x, y]))
  }
  const line = (q: number[][]) => q.map(([x, y]) => p(x, y))
  const fill = (colour: number, q: P[], z = 0.001) => {
    f.use('glaze', colour)
    f.slab(q, z, 0)
  }
  const soft = (colour: number, q: P[], z = 0.001) => fill(colour, round(q), z)
  const draw = (colour: number, q: P[], w: number, taper = 0, z = 0.002) => {
    f.use('glaze', colour)
    stroke(f, q, w, z, taper)
  }
  // Vase.
  const vase = [
    [760, 800],
    [794, 800],
    [789, 818],
    [799, 838],
    [816, 868],
    [821, 890],
    [813, 910],
    [794, 926],
    [776, 938],
    [760, 932],
  ]
  fill(0xe7e6d6, [
    ...line(vase),
    ...line(vase)
      .reverse()
      .map(([x, y]): P => [-x, y]),
  ])
  both((m) => draw(cobalt, m(line(vase)), 0.022))
  both((m) =>
    draw(
      turquoise,
      m(
        line([
          [760, 862],
          [775, 866],
          [790, 880],
          [800, 900],
        ]),
      ),
      0.016,
      1,
    ),
  )
  fill(red, disc(...p(760, 872), 0.026))
  // Stem.
  fill(
    cobalt,
    line([
      [751, 800],
      [769, 800],
      [766, 600],
      [765, 395],
      [755, 395],
      [754, 600],
    ]),
  )
  both((m) => {
    fill(
      cobalt,
      m(
        line([
          [760, 536],
          [793, 519],
          [778, 528],
          [762, 512],
        ]),
      ),
      0.003,
    )
    // The lower scrolls with their hanging leaf and two round flowers.
    draw(
      cobalt,
      m(
        line([
          [772, 716],
          [788, 712],
          [798, 700],
          [792, 687],
          [778, 690],
          [782, 700],
        ]),
      ),
      0.016,
      1,
    )
    draw(
      turquoise,
      m(
        line([
          [768, 700],
          [784, 672],
          [812, 655],
          [845, 653],
          [880, 663],
        ]),
      ),
      0.03,
    )
    soft(
      turquoise,
      m(
        line([
          [874, 652],
          [916, 646],
          [908, 674],
          [888, 670],
        ]),
      ),
      0.003,
    )
    soft(
      red,
      m(
        line([
          [856, 658],
          [880, 676],
          [888, 704],
          [876, 736],
          [866, 726],
          [871, 700],
          [858, 682],
        ]),
      ),
      0.003,
    )
    draw(
      turquoise,
      m(
        line([
          [904, 668],
          [922, 695],
          [928, 728],
          [914, 766],
        ]),
      ),
      0.02,
    )
    // The middle pair of curled leaves.
    draw(
      turquoise,
      m(
        line([
          [766, 640],
          [792, 648],
          [822, 632],
          [835, 600],
          [822, 572],
          [796, 564],
          [776, 578],
          [782, 600],
          [796, 600],
        ]),
      ),
      0.022,
      1,
    )
    soft(
      red,
      m(
        line([
          [766, 588],
          [786, 582],
          [792, 606],
          [770, 626],
        ]),
      ),
      0.003,
    )
    // Branches from the head of the stem to a spade and a long bud.
    draw(
      cobalt,
      m(
        line([
          [764, 402],
          [778, 380],
          [800, 372],
          [822, 384],
          [834, 404],
        ]),
      ),
      0.024,
    )
    soft(
      pale,
      m(
        line([
          [856, 402],
          [884, 414],
          [876, 440],
          [857, 460],
          [838, 438],
          [832, 414],
        ]),
      ),
    )
    draw(
      cobalt,
      m(
        line([
          [856, 396],
          [874, 404],
          [891, 418],
          [882, 444],
          [857, 467],
          [833, 442],
          [826, 416],
          [842, 402],
          [856, 396],
        ]),
      ),
      0.017,
    )
    draw(
      cobalt,
      m(
        line([
          [892, 396],
          [906, 424],
          [908, 456],
          [894, 486],
        ]),
      ),
      0.014,
    )
    // The heart.
    draw(
      cobalt,
      m(
        line([
          [760, 396],
          [778, 364],
          [804, 330],
          [826, 296],
          [833, 264],
          [818, 240],
          [794, 236],
          [776, 250],
          [772, 272],
          [786, 288],
          [803, 282],
          [802, 264],
        ]),
      ),
      0.022,
    )
    // Drawn as one half, so its straight side meets the other half.
    fill(
      red,
      m(
        line([
          [760, 380],
          [768, 367],
          [778, 353],
          [788, 342],
          [795, 331],
          [797, 320],
          [792, 311],
          [783, 306],
          [773, 306],
          [765, 310],
          [760, 316],
        ]),
      ),
    )
    // Feathered leaves along the edge.
    soft(
      turquoise,
      m(
        line([
          [872, 246],
          [894, 252],
          [906, 290],
          [912, 340],
          [906, 392],
          [886, 380],
          [873, 330],
          [866, 284],
        ]),
      ),
    )
    for (let i = 0; i < 7; i++)
      draw(
        0xe9e4d5,
        m(
          line([
            [870 + i * 1.6, 268 + i * 17],
            [888 + i, 262 + i * 18],
            [907, 262 + i * 17.5],
          ]),
        ),
        0.008,
        0,
        0.003,
      )
    draw(
      cobalt,
      m(
        line([
          [838, 252],
          [848, 290],
          [846, 330],
          [832, 372],
        ]),
      ),
      0.016,
    )
    draw(
      cobalt,
      m(
        line([
          [868, 246],
          [866, 290],
          [876, 340],
          [892, 392],
        ]),
      ),
      0.016,
    )
    // The canopy of the point.
    soft(
      pale,
      m(
        line([
          [776, 224],
          [812, 236],
          [850, 244],
          [898, 240],
          [880, 252],
          [842, 254],
          [812, 244],
          [786, 240],
        ]),
      ),
    )
    draw(
      cobalt,
      m(
        line([
          [760, 158],
          [767, 184],
          [786, 208],
          [820, 226],
          [862, 236],
          [906, 238],
        ]),
      ),
      0.018,
    )
    draw(
      turquoise,
      m(
        line([
          [760, 184],
          [774, 214],
          [760, 246],
        ]),
      ),
      0.012,
    )
  })
  for (const e of [-1, 1])
    for (const [x, y, r, colour] of [
      [883, 780, 0.12, red],
      [888, 513, 0.106, turquoise],
      [885, 897, 0.105, turquoise],
    ]) {
      const [u, v] = p(x, y)
      if (y === 897) {
        f.use('glaze', colour)
        ring(f, e * u, v, 0.002, r, 0.02, 24)
        fill(pale, disc(e * u, v, r * 0.7))
        f.use('glaze', colour)
        ring(f, e * u, v, 0.003, r * 0.42, 0.014, 16)
        continue
      }
      fill(colour, disc(e * u, v, r, 24), 0.0035)
      f.use('glaze', 0xeae5d6)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        fill(
          0xeae5d6,
          disc(e * u + r * 0.58 * Math.cos(a), v + r * 0.58 * Math.sin(a), r * 0.17, 9),
          0.005,
        )
      }
      fill(0xeae5d6, disc(e * u, v, r * 0.22, 12), 0.005)
    }
}

import { backedPane, beam, both, box, drum, finish, group, oval } from '../../kit/kit.ts'
import { globe, ledge } from '../../plants/gardens.ts'
import { Sheet, type Point } from './sheet.ts'

// The dancing boat La Tamise, painted as on 22 June in A45566S and A45567S.
// Its plan comes from the air on 24 May, its heights from A45418. x runs from
// the stern at 0 back to the bow, z to the river, y up from the water. The
// side to the quay repeats the river side. The bow is out of every picture.
const cream = 0xece7d8,
  brown = 0x8a4a34,
  yellow = 0xc8ab52,
  dark = 0x26282b,
  pale = 0xa9b9b3
const long = 33,
  half = 2.75,
  deck = 1.95
const cabin = { from: -3.4, to: -11.6, half: 2.8, floor: 2.0, sill: 2.62, roof: 5.35 },
  bay = { to: -14.8, half: 3.9 },
  hall = { to: -30.6, half: 3.35 }

// Half breadth of the hull at x, full amidships with a round stern and bow.
const breadth = (x: number) => {
  const t = Math.min(1, -x / 3.2),
    b = Math.min(1, (long + x) / 6)
  return half * Math.sqrt(1 - (1 - t) ** 2) * Math.sqrt(1 - (1 - b) ** 2.4)
}
function hull(s: Sheet) {
  // Pale rubbing strakes round the stern break up the blue.
  const rows: [number, number, string][] = [
    [-0.5, 0.2, 'hull'],
    [0.2, 0.34, 'stripe'],
    [0.34, 0.72, 'hull'],
    [0.72, 0.86, 'stripe'],
    [0.86, 1.2, 'hull'],
    [1.2, 1.34, 'stripe'],
    [1.34, 1.88, 'hull'],
    [1.88, 2.04, 'stripe'],
  ]
  const n = 40
  const x = (i: number) => (-long * (1 - Math.cos((Math.PI * i) / n))) / 2
  for (const side of both)
    for (const [low, high, look] of rows)
      for (let i = 0; i < n; i++) {
        const plain = x(i) < -7.4 && look === 'stripe' && high < 2
        const proud = look === 'stripe' && !plain ? 0.035 : 0
        const at = (j: number, y: number): Point => {
          const flare = 0.86 + 0.14 * Math.min(1, Math.max(0, y) / 1.2)
          return [x(j) + (x(j) > -1.6 ? 0.18 * (y / 2) : 0), y, side * (breadth(x(j)) * flare + proud)]
        }
        const p = [at(i + 1, low), at(i, low), at(i, high), at(i + 1, high)]
        s.quad(p, plain ? 'hull' : look, undefined, side < 0)
      }
  // Seams between the planks, following the sheer of the hull.
  for (const side of both)
    for (const y of [-0.12, 0.09, 0.27, 0.53, 0.79, 1.03, 1.27, 1.52, 1.7])
      for (let i = 0; i < n; i++) {
        const at = (j: number, h: number): Point => {
          const flare = 0.86 + 0.14 * Math.min(1, Math.max(0, h) / 1.2)
          return [x(j) + (x(j) > -1.6 ? 0.18 * (h / 2) : 0), h, side * (breadth(x(j)) * flare + 0.006)]
        }
        s.quad(
          [at(i + 1, y), at(i, y), at(i, y + 0.016), at(i + 1, y + 0.016)],
          'seam',
          undefined,
          side < 0,
        )
      }
  // Deck and the raised rim round the stern.
  for (let i = 0; i < n; i++) {
    const [a, b] = [x(i), x(i + 1)]
    s.quad(
      [
        [a, deck - 0.2, breadth(a)],
        [a, deck - 0.2, -breadth(a)],
        [b, deck - 0.2, -breadth(b)],
        [b, deck - 0.2, breadth(b)],
      ],
      'shade',
      undefined,
      true,
    )
    if (b > -4)
      for (const side of both)
        s.quad(
          [
            [a, deck - 0.2, side * (breadth(a) - 0.06)],
            [b, deck - 0.2, side * (breadth(b) - 0.06)],
            [b, 2.04, side * breadth(b)],
            [a, 2.04, side * breadth(a)],
          ],
          'stripe',
          undefined,
          side < 0,
        )
  }
}

// Low zinc dome with raised seams, over the bay.
function dome(s: Sheet, x: number, y: number) {
  const n = 28
  const at = (i: number, t: number, grow = 0): Point => {
    const a = (i / n) * Math.PI * 2
    // Full and round above, turning out to a flared foot.
    const r = 3.25 * t + grow * 0.2,
      h = 1.95 * (t < 0.8 ? 1 - 0.86 * (t / 0.8) ** 2 : 0.14 * ((1 - t) / 0.2) ** 1.6) + grow
    return [x + Math.sin(a) * r, y + h, Math.cos(a) * r * 0.95]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 8; j++) {
      const [t, u] = [j / 8, (j + 1) / 8]
      s.quad([at(i, u), at(i + 1, u), at(i + 1, t), at(i, t)], 'lead')
      s.quad(
        [at(i - 0.09, u, 0.035), at(i + 0.09, u, 0.035), at(i + 0.09, t, 0.035), at(i - 0.09, t, 0.035)],
        'rib',
      )
    }
}

// One pointed-oval side light of the after cabin.
function lights(s: Sheet, z: number, side: number) {
  const at = (x: number, y: number, out = 0.02): Point => [x, y, z + side * out]
  const face = (x: number, w: number, y: number, h: number, look: string, out: number) => {
    // Fan from the foot, following a half ellipse at the head.
    const spring = h * 0.55
    const rim: [number, number][] = [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, spring],
    ]
    for (let i = 1; i <= 10; i++)
      rim.push([
        (w / 2) * Math.cos((Math.PI * i) / 10),
        spring + (h - spring) * Math.sin((Math.PI * i) / 10),
      ])
    for (let i = 1; i < rim.length - 1; i++) {
      const tri = [rim[0], rim[i], rim[i + 1]]
      const p = tri.map(([a, b]) => at(x + a * side, y + b, out)),
        t = tri.map(([a, b]) => [0.5 + a / w, b / h])
      s.triangle(p, look, t)
    }
  }
  const [first, last] = [cabin.from - 1.35, cabin.to + 1.45]
  for (let i = 0; i < 3; i++) {
    const x = first + ((last - first) * i) / 2
    face(x, 1.62, cabin.sill + 0.04, 2.2, 'red', 0.012)
    if (i === 1) {
      face(x, 1.5, cabin.sill + 0.08, 2.1, 'glass', 0.02)
      s.quad(
        [
          at(x - 0.75 * side, cabin.sill + 0.08, 0.06),
          at(x + 0.75 * side, cabin.sill + 0.08, 0.06),
          at(x + 0.75 * side, cabin.sill + 1.05, 0.06),
          at(x - 0.75 * side, cabin.sill + 1.05, 0.06),
        ],
        'shutter',
      )
      box(x, cabin.sill + 1.05, z + side * 0.05, 0.05, 1.05, 0.04, cream)
      for (const k of both)
        box(x + k * 0.36, cabin.sill + 1.05, z + side * 0.05, 0.035, 0.88, 0.035, cream)
    } else face(x, 1.5, cabin.sill + 0.08, 2.1, 'arch', 0.02)
  }
  // Small square lights in the low strip.
  for (const c of [-4.7, -7.6])
    for (const k of both) {
      backedPane(c + k * 0.42, cabin.floor + 0.14, z + side * 0.012, 0.62, 0.34, 0.03, dark)
      box(c + k * 0.42, cabin.floor + 0.14, z + side * 0.03, 0.03, 0.34, 0.03, cream)
    }
}

export function houseboat() {
  const s = new Sheet()
  hull(s)
  finish('paint', () => {
    const block = (from: number, to: number, w: number, y: number, h: number, c: number, out = 0) =>
      box((from + to) / 2, y, 0, from - to + out * 2, h, (w + out) * 2, c)
    // After cabin.
    block(cabin.from, cabin.to, cabin.half, cabin.floor - 0.1, cabin.sill - cabin.floor + 0.1, 0xe3d6a8)
    block(cabin.from, cabin.to, cabin.half, cabin.sill, cabin.roof - cabin.sill, cream)
    block(cabin.from, cabin.to, cabin.half, cabin.sill - 0.03, 0.07, brown, 0.04)
    block(cabin.from, cabin.to, cabin.half, cabin.floor + 0.02, 0.05, brown, 0.03)
    block(cabin.from, bay.to, cabin.half, cabin.roof - 0.02, 0.32, yellow, 0.06)
    block(cabin.from, bay.to, cabin.half, cabin.roof + 0.3, 0.12, brown, 0.16)
    for (const k of both) lights(s, k * cabin.half, k)
    // Glazed bays swell from both sides and hang over the water.
    for (const k of both) {
      const [a, b] = [cabin.to, bay.to]
      const plan: [number, number][] = [
        [a, cabin.half],
        [a - 0.5, bay.half - 0.25],
        [a - 1.1, bay.half],
        [b + 0.1, bay.half],
        [b, hall.half],
      ]
      for (let i = 0; i < plan.length - 1; i++) {
        const [[x0, z0], [x1, z1]] = [plan[i], plan[i + 1]]
        const wide = Math.hypot(x1 - x0, z1 - z0)
        const bearing = (Math.atan2(k * (z1 - z0), x1 - x0) * 180) / Math.PI
        group((x0 + x1) / 2, 0, (k * (z0 + z1)) / 2, bearing, () => {
          box(0, cabin.floor - 0.15, 0, wide + 0.08, 0.95, 0.12, cream)
          box(0, cabin.floor + 0.8, 0, wide + 0.1, 0.07, 0.2, brown)
          box(0, cabin.roof - 0.1, 0, wide + 0.08, 0.38, 0.14, yellow)
          box(0, cabin.roof + 0.3, 0, wide + 0.2, 0.12, 0.34, brown)
          if (i === 3) return box(0, cabin.floor, 0, wide, 3.2, 0.12, cream)
          backedPane(0, cabin.floor + 0.86, 0, wide, 2.5, 0.03, 0x3b4550)
          for (const e of both) box((e * wide) / 2, cabin.floor + 0.85, 0, 0.1, 2.5, 0.12, brown)
          if (i === 2) box(0, cabin.floor + 0.85, 0, 0.07, 2.5, 0.1, brown)
          for (const y of [0.9, 1.45]) box(0, cabin.floor + y, k * -0.02, wide, 0.06, 0.12, cream)
          const n = Math.max(2, Math.round(wide / 0.3))
          for (let j = 1; j < n; j++)
            box(-wide / 2 + (j * wide) / n, cabin.floor + 0.9, 0, 0.035, 0.58, 0.1, cream)
          for (const e of both)
            box(e * (wide / 2 - 0.17), cabin.floor + 1.5, 0, 0.24, 1.85, 0.05, 0xb9c4d4)
        })
      }
      // Curved white underside of the bay.
      s.field(
        (u, v) => {
          const x = a - u * (a - b)
          const out =
            cabin.half + (bay.half - cabin.half) * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8)) * 1.02
          return [x, 0.95 + v * 0.95, k * (2.5 + (out - 2.5) * Math.sin((v * Math.PI) / 2))]
        },
        8,
        4,
        'white',
        { back: k > 0 },
      )
    }
    box(
      (cabin.to + bay.to) / 2,
      cabin.floor - 0.12,
      0,
      cabin.to - bay.to,
      0.1,
      bay.half * 2 - 0.3,
      0xc4bdaf,
    )
    box(
      (cabin.to + bay.to) / 2,
      cabin.roof + 0.3,
      0,
      cabin.to - bay.to + 0.1,
      0.11,
      bay.half * 2 - 0.1,
      0xbfc0ba,
    )
    // Long saloon with open windows and flower boxes, carried on brackets.
    block(bay.to, hall.to, hall.half, cabin.floor - 0.2, 1.15, cream)
    block(bay.to, hall.to, hall.half, cabin.floor - 0.24, 0.08, brown, 0.03)
    block(bay.to, hall.to, hall.half - 0.25, cabin.floor + 0.9, 2.3, 0x4d4640)
    block(bay.to, hall.to, hall.half, 4.7, 0.42, cream)
    block(bay.to, hall.to, hall.half, 5.0, 0.24, yellow, 0.05)
    block(bay.to, hall.to, hall.half, 5.22, 0.11, brown, 0.14)
    // The bow end is out of every picture: a plain wall with a door.
    box(hall.to + 0.12, cabin.floor + 0.9, 0, 0.26, 1.9, hall.half * 2, cream)
    backedPane(hall.to - 0.02, cabin.floor, 0, 0.03, 2.2, 0.95, dark)
    for (const k of both) {
      box(hall.to - 0.02, cabin.floor, k * 0.52, 0.06, 2.25, 0.1, brown)
      backedPane(hall.to - 0.02, cabin.floor + 0.95, k * 1.9, 0.03, 1.3, 1.1, 0x343a40)
    }
    const bays = 6,
      step = (bay.to - hall.to) / bays
    for (const k of both)
      for (let i = 0; i <= bays; i++) {
        const x = bay.to - i * step
        box(x, cabin.floor + 0.9, k * (hall.half - 0.1), 0.44, 1.9, 0.2, cream)
        if (i === bays) continue
        const c = x - step / 2
        backedPane(c, cabin.floor + 0.95, k * (hall.half - 0.24), step - 0.4, 1.8, 0.02, 0x343a40)
        for (const e of both) {
          box(
            c + e * (step / 2 - 0.26),
            cabin.floor + 0.95,
            k * (hall.half - 0.06),
            0.07,
            1.8,
            0.08,
            brown,
          )
          box(
            c + e * (step / 2 - 0.42),
            cabin.floor + 0.95,
            k * (hall.half - 0.16),
            0.24,
            1.75,
            0.05,
            0xc3ccd6,
          )
        }
        box(c, cabin.floor + 0.72, k * (hall.half + 0.14), step - 0.5, 0.2, 0.26, pale)
        group(c, 0, k * (hall.half + 0.16), k > 0 ? 0 : 180, () =>
          ledge(0, cabin.floor + 0.88, 0, step - 0.5, {
            depth: 0.2,
            rise: 0.3,
            drop: 0.3,
            flowers: 'pale',
            bloom: 0.8,
          }),
        )
        beam(x, 0.95, k * 2.62, x, cabin.floor - 0.2, k * (hall.half - 0.08), 0.5, 0.12, cream)
      }
    // Boarded roofs with a slight camber.
    for (const [a, b, w, y] of [
      [cabin.from + 0.1, bay.to, cabin.half + 0.1, cabin.roof + 0.42],
      [bay.to, hall.to - 0.1, hall.half + 0.08, 5.33],
    ])
      for (const k of both)
        s.field(
          (u, v) => [a + (b - a) * u, y + 0.22 * (1 - (1 - v) ** 2), k * w * (1 - v)],
          1,
          4,
          'lead',
          { back: k > 0 },
        )
    // Painted trellis across the stern of the cabin.
    const z = cabin.half - 0.04,
      x = cabin.from + 0.02
    s.quad(
      [
        [x, cabin.sill + 0.05, z],
        [x, cabin.sill + 0.05, -z],
        [x, cabin.roof - 0.03, -z],
        [x, cabin.roof - 0.03, z],
      ],
      'lattice',
    )
  })
  dome(s, (cabin.to + bay.to) / 2, cabin.roof + 0.4)
  // The name follows the round stern.
  const n = 10
  for (let i = 0; i < n; i++) {
    const at = (u: number, y: number): Point => {
      // Walk round the stern by angle, 26 degrees either way.
      const a = (0.5 - u) * 0.95 + 0.12
      const z = 2.62 * Math.sin(a) * 0.72
      const t = Math.sqrt(1 - Math.min(0.999, (z / half) ** 2))
      return [-3.2 * (1 - t) + 0.24, y, z]
    }
    s.quad([at(i / n, 1.4), at((i + 1) / n, 1.4), at((i + 1) / n, 1.82), at(i / n, 1.82)], 'name', [
      i / n,
      0,
      (i + 1) / n,
      1,
    ])
  }
  s.hang(true)
  // Three clipped trees in blue tubs, a winch and mooring posts on the stern.
  for (const z of [-1.5, 0.1, 1.5]) {
    box(-1.75, deck - 0.2, z, 0.5, 0.45, 0.5, 0x6474a4)
    drum(-1.75, deck + 0.2, z, 0.035, 0.75, 0x4a3a2a, 6)
    globe(-1.75, z, 0.9, 0.85, deck + 0.72)
  }
  for (const k of both) drum(-1, deck - 0.2, k * 1.4, 0.09, 0.6, dark, 8)
  // Carved red beasts on the roof, here only their mass (A45566S).
  for (const [x, y] of [
    [cabin.from - 0.5, cabin.roof + 0.45],
    [(cabin.to + bay.to) / 2, cabin.roof + 2.1],
  ]) {
    box(x, y, 0, 0.5, 0.16, 0.3, brown)
    oval(x - 0.06, y + 0.1, 0, 0.55, 0.42, 0.3, brown)
    oval(x + 0.16, y + 0.34, 0, 0.26, 0.42, 0.22, brown, -0.4)
  }
  // Tarred rowing boat alongside.
  group(-9.2, 0, 4.4, 4, () => {
    const b = new Sheet()
    for (const k of both)
      b.field(
        (u, v) => {
          const w = 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.7
          return [
            1.9 - u * 3.8,
            -0.05 + v * 0.42 + 0.12 * (2 * u - 1) ** 2 * v,
            k * w * (0.62 + 0.38 * v),
          ]
        },
        12,
        2,
        'tar',
        { back: k > 0 },
      )
    b.hang(true)
    box(0, 0.05, 0, 3, 0.03, 0.9, 0x5d5140)
    for (const x of [-0.9, 0.3, 1.2]) box(x, 0.22, 0, 0.24, 0.04, 1, 0x7a6a52)
  })
  // Railed gangway to the quay.
  group(-3, 0, -3.9, 90, () => {
    box(0, 2.0, 0, 3.4, 0.09, 1.3, 0xb8a98c)
    for (const k of both) {
      box(0, 2.95, k * 0.62, 3.4, 0.08, 0.08, cream)
      for (const x of [-1.6, 0, 1.6]) box(x, 2.05, k * 0.62, 0.08, 0.95, 0.08, cream)
      for (const x of [-0.8, 0.8])
        beam(x - 0.75, 2.1, k * 0.62, x + 0.75, 2.92, k * 0.62, 0.05, 0.05, cream)
    }
  })
}

import * as T from 'three'
import { both, relief } from '../../kit/kit.ts'
import { fuse, painted, slab, softSlab, type V3, sheet } from '../../kit/southKit.ts'
import { archKiosk as at, booth as hut } from './courtSites.ts'
import { mix, noise } from './plumet.ts'
// A stand at the edge of the trees, on the way in from the gate by the rue de Grenelle: a
// broad upright slab whose shoulders lean in, raised on posts, with half a dome standing out
// over its mouth. Only pc-esplanade-day shows it, from its left. Measured there, to about
// 0.2 m, with the turn of the front from the feet of its two posts. The right side repeats
// the left and the back is plain. Three letters near the top can't be read and are left out.
const plaster = 0xf0eeea,
  flank = 0xd3d3d0,
  cement = 0xa9abab,
  inside = 0x5b5953
const top = 5.8,
  knee = 3.1,
  foot = 1.2,
  spring = 2,
  deep = 1.2,
  drop = 0.35,
  wide = 2.3,
  narrow = 1.07
const dome = { across: 1.45, up: 2.4, out: 2.2 }
const mouth = 1.12
function form() {
  const outline = (y: number) =>
    [
      [-wide, foot],
      [wide, foot],
      [wide, knee],
      [narrow, y],
      [-narrow, y],
      [-wide, knee],
    ] as const
  const front = outline(top),
    back = outline(top - drop)
  // Lime plaster, a little uneven and greyer toward its lower edge.
  const limed = (colour: number) => (x: number, y: number, z: number) =>
    mix(
      mix(colour, 0xb9b6ae, 0.3 * noise(x * 1.3 + z * 2, y * 0.8)),
      0x9b978d,
      0.25 * Math.max(0, 1 - (y - foot) / 0.6),
    )
  const face = (points: typeof front) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  // The front is cut out between the posts, up to the foot of the dome.
  const open = new T.Shape(
    [
      [-wide, foot],
      [-mouth, foot],
      [-mouth, spring],
      [mouth, spring],
      [mouth, foot],
      ...front.slice(1),
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  const parts = [
    painted(new T.ShapeGeometry(open), limed(plaster)),
    painted(new T.ShapeGeometry(face(back)).rotateY(Math.PI).translate(0, 0, -deep), limed(flank)),
  ]
  // The way round between front and back, underside included.
  front.forEach((p, i) => {
    const q = front[(i + 1) % front.length],
      r = back[i],
      s = back[(i + 1) % back.length]
    parts.push(
      sheet(
        6,
        3,
        (u, v) => [
          r[0] + (s[0] - r[0]) * u + (p[0] + (q[0] - p[0]) * u - r[0] - (s[0] - r[0]) * u) * v,
          r[1] + (s[1] - r[1]) * u + (p[1] + (q[1] - p[1]) * u - r[1] - (s[1] - r[1]) * u) * v,
          -deep * (1 - v),
        ],
        limed(flank),
      ),
    )
  })
  for (const s of both) {
    for (const z of [-0.14, 0.14 - deep])
      parts.push(softSlab(s * 1.3, 0, z, 0.42, spring, 0.26, plaster))
    // The sides of the mouth, between the posts.
    parts.push(slab(s * (mouth + 0.05), 0, -deep / 2, 0.1, spring, deep - 0.5, inside))
  }
  parts.push(
    // The mouth is dark and stands open. What it held is not seen, so it is bare.
    slab(0, 0, 0.1 - deep, 2 * mouth, spring, 0.06, inside),
    slab(0, spring, -deep / 2, 2 * mouth, 0.04, deep - 0.1, inside),
    softSlab(0, 0, -0.42, 2 * mouth, 0.09, 0.84, 0x6b6861),
    // The dome is a thin shell: its outside, its inside and the edge between them.
    hood(1),
    hood(0.955, true),
    sheet(
      36,
      1,
      (u, v) => {
        const a = Math.PI * u,
          k = v ? 1 : 0.955
        return [-dome.across * k * Math.cos(a), spring, dome.out * k * Math.sin(a)]
      },
      0x8d8f8e,
      true,
    ),
  )
  return fuse(...parts)
}
function hood(k: number, within = false) {
  return sheet(
    36,
    18,
    (u, v) => {
      const a = Math.PI * u,
        b = (Math.PI / 2) * v
      return [
        -dome.across * k * Math.cos(a) * Math.cos(b),
        spring + dome.up * k * Math.sin(b),
        dome.out * k * Math.sin(a) * Math.cos(b),
      ]
    },
    (x, y, z) =>
      // Cement, cloudy, and paler on top where it dries first.
      within
        ? 0x77797a
        : mix(
            mix(cement, 0x8b8d8c, noise(x * 1.7 + 3, y * 1.4 + z)),
            0xc0c0bb,
            0.4 * ((y - spring) / dome.up),
          ),
    within,
  )
}

// The hut beside it: upright boards under a flat roof, its two front corners cut off, with
// a ledge round it and a window in the south-east corner. The same photograph shows its
// south side and that corner. The north end mirrors them, and the back is closed.
const board = 0.145
function booth() {
  const { w, d } = hut,
    ledge = 0.88,
    eave = 2.49,
    [cut, along] = [0.84, 0.54]
  // Seen from above, x to the front and z to the south.
  const plan: [number, number][] = [
    [-w / 2, d / 2],
    [w / 2 - cut, d / 2],
    [w / 2, d / 2 - along],
    [w / 2, along - d / 2],
    [w / 2 - cut, -d / 2],
    [-w / 2, -d / 2],
  ]
  const parts: T.BufferGeometry[] = []
  plan.forEach(([x, z], i) => {
    const [X, Z] = plan[(i + 1) % plan.length],
      long = Math.hypot(X - x, Z - z),
      turn = Math.atan2(-(Z - z), X - x)
    const wall: T.BufferGeometry[] = []
    const n = Math.round(long / board),
      each = long / n
    const glazed = i >= 1 && i <= 3
    const [from, to] = [0.17, long - 0.17]
    for (let k = 0; k < n; k++) {
      const q = (k + 0.5) * each,
        tone = mix(0xaaa394, 0x938b7b, noise(i * 7 + k * 3.7, 1.5))
      const plank = (y: number, high: number, dull = 0) =>
        wall.push(
          slab(q, y, -0.02, each - 0.006, high, 0.03, (_x, h) =>
            mix(tone, 0x5f594e, dull + 0.3 * Math.max(0, 1 - h / 0.5)),
          ),
        )
      plank(0, ledge, 0.3)
      if (glazed) {
        plank(ledge, 1.2 - ledge)
        plank(2.08, eave - 2.08)
        for (const [a, b] of [
          [q - each / 2, Math.min(q + each / 2, from)],
          [Math.max(q - each / 2, to), q + each / 2],
        ])
          if (b - a > 0.01) wall.push(slab((a + b) / 2, 1.2, -0.02, b - a, 0.88, 0.03, tone))
      } else plank(ledge, eave - ledge)
    }
    // Dark behind the joints between the boards.
    wall.push(slab(long / 2, 0, -0.05, long, eave, 0.03, 0x3a372f))
    wall.push(softSlab(long / 2, ledge - 0.03, 0.03, long + 0.05, 0.05, 0.12, 0xb5afa1))
    if (glazed) {
      const mid = long / 2,
        wideness = to - from
      wall.push(slab(mid, 1.2, -0.034, wideness, 0.88, 0.012, 0x23262a))
      for (const s of both)
        wall.push(softSlab(mid + (s * wideness) / 2, 1.17, 0, 0.055, 0.94, 0.05, 0xc2bdb0))
      for (const y of [1.16, 2.06])
        wall.push(softSlab(mid, y, 0.005, wideness + 0.05, 0.055, 0.06, 0xc2bdb0))
    }
    for (const g of wall) parts.push(g.rotateY(turn).translate(x, 0, z))
  })
  const [west, east, north, south] = hut.roof
  const [rx, rz] = [(west + east) / 2, (north + south) / 2]
  parts.push(
    softSlab(rx, eave, rz, east - west, 0.38, south - north, 0xcfccc2, 0.012),
    // Zinc on top, and the boards of the soffit.
    slab(rx, eave + 0.38, rz, east - west - 0.12, 0.012, south - north - 0.12, 0xc4c6c5),
    slab(rx, eave - 0.012, rz, east - west - 0.1, 0.014, south - north - 0.1, 0x8f897c),
  )
  return fuse(...parts)
}
export const archKiosk = () => {
  relief('arch-kiosk', form, at.x, 0, at.z, 1, 1, 1, 0xffffff, at.turn)
  relief('grove-booth', booth, hut.x, 0, hut.z, 1, 1, 1, 0xffffff)
}

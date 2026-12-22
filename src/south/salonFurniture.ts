// Furniture of Ruhlmann's grand salon, measured in the photographs listed in
// grandSalon.ts. Heights and widths come from the solved cameras. The makers:
// Ruhlmann for the seats, tables, piano case, lamps and small cabinets, Jean
// Dunand after Jean Lambert-Rucki for the lacquer, Émile Gaudissard for the
// tapestry. Pieces were moved between photographs; most stand as in ar-ruhl-01
// and ruhlmann-1925-12. The bronzes and busts are left to a sculptor.
import * as T from 'three'
import { both, finish, group } from '../kit.ts'
import { paintedForm, painting } from '../paintings.ts'
import { clamp, ease, fuse, painted, sheet, slab, sown, turned, type V3 } from '../southKit.ts'
import { named, onWall, put } from './grandSalon.ts'
import { cloud, mix, shade } from './plumet.ts'

type Paint = Parameters<typeof slab>[6]
const ivory = 0xd9cfb6,
  silver = 0xa9a69c
// Macassar ebony: near black with long brown stripes.
const ebony = (x: number, y: number, z: number) =>
  mix(
    0x150d0a,
    0x332219,
    clamp(
      0.35 +
        0.5 * cloud((x + z) * 38, y * 1.6) +
        0.25 * Math.sin((x + z) * 95 + 3 * cloud(x * 6, y * 2)),
    ),
  )
const black = (x: number, y: number) => shade(0x14100f, 0.9 + 0.3 * cloud(x * 8, y * 2))
// Amboyna and other burrs, a warm speckle.
const burr = (x: number, y: number, z: number) =>
  mix(0x2c180e, 0x4f3622, clamp(0.45 + 0.6 * cloud((x + z) * 26, y * 26) + 0.25 * cloud(x * 90, y * 90)))
// The plain grey under the figure of the damask.
const damask = (x: number, y: number, z: number) =>
  shade(0x7d797a, 0.93 + 0.1 * cloud((x + z) * 60, (y + z) * 60))
// A board fine enough across its grain to carry the figure of the wood.
function plank(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint) {
  const cut = (l: number, step: number) => Math.min(90, Math.max(1, Math.round(l / step)))
  const across = paint === burr ? 0.016 : 0.011,
    along = paint === burr ? 0.016 : 0.12
  return painted(
    new T.BoxGeometry(w, h, d, cut(w, across), cut(h, along), cut(d, across)).translate(x, y + h / 2, z),
    paint,
  )
}
const polished = (...parts: T.BufferGeometry[]) => named('glazed wood', fuse(...parts))
// Black lacquer and varnish, brushed downwards, which mirror the room.
const gloss = (x: number, y: number, z: number) =>
  shade(0x24221f, 0.75 + 0.3 * cloud((x + z) * 30, y * 1.4) + 0.12 * Math.sin((x + z) * 60))
// Hollows and reeds of lacquer catch the windows in long streaks.
const flute = (x: number, y: number, z: number) =>
  shade(0x33302c, 0.8 + 0.4 * cloud((x + z) * 40, y * 0.8))
const mirrored = (...parts: T.BufferGeometry[]) => named('glazed lacquer', fuse(...parts))
const cloth = (...parts: T.BufferGeometry[]) => named('indoors', fuse(...parts))
// Tapering leg from its head down to a thin silvered foot.
function leg(
  x: number,
  z: number,
  h: number,
  w: number,
  W: number,
  paint: Paint = ebony,
  lean: [number, number] = [0, 0],
  shoe = 0.06,
  flare = 0,
) {
  const at = (y: number) => {
    const t = 1 - y / h
    return [w + (W - w) * t + flare * (1 - t) ** 9, x + lean[0] * t * t, z + lean[1] * t * t]
  }
  const part = (y: number, Y: number, tone: Paint, n: number) =>
    sheet(
      16,
      n,
      (u, v) => {
        const k = y + (Y - y) * v,
          [s, cx, cz] = at(k)
        const g = u * Math.PI * 2 + Math.PI / 4
        // A square with softened arrises.
        const c = Math.cos(g),
          d = Math.sin(g),
          m = Math.max(Math.abs(c), Math.abs(d)) ** 0.75
        return [cx + ((s / 2) * d) / m, k, cz + ((s / 2) * c) / m]
      },
      tone,
    )
  return shoe ? [part(shoe, h, paint, flare ? 24 : 5), part(0, shoe, silver, 1)] : [part(0, h, paint, 5)]
}
// Cushion with round edges.
function cushion(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  paint: Paint,
  r = 0.04,
) {
  const s = new T.Shape()
  const [a, b] = [w / 2 - r, d / 2 - r]
  s.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b).lineTo(-a, b).closePath()
  const g = new T.ExtrudeGeometry(s, {
    depth: h - 2 * r,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 4,
    steps: 1,
  })
    .rotateX(-Math.PI / 2)
    .translate(x, y + r, z)
  g.deleteAttribute('uv')
  return painted(g, paint)
}
const nails = (from: V3, to: V3, n: number, r = 0.0075) =>
  sown(
    new T.SphereGeometry(r, 6, 4),
    Array.from({ length: n }, (_, i) =>
      new T.Matrix4().makeTranslation(
        from[0] + ((to[0] - from[0]) * i) / (n - 1),
        from[1] + ((to[1] - from[1]) * i) / (n - 1),
        from[2] + ((to[2] - from[2]) * i) / (n - 1),
      ),
    ),
    () => 0xc2beb2,
  )

// ----------------------------------------------------- strings of crystal
const tier = (r: number, y: number, Y: number, strands: number, sweep = Math.PI * 2, pitch = 0.0265) => {
  const rows = Math.round((Y - y) / pitch)
  const frames: T.Matrix4[] = []
  const whole = sweep > 6
  for (let i = 0; i < strands; i++)
    for (let j = 0; j < rows; j++) {
      const g = (whole ? i / strands : i / (strands - 1) - 0.5) * sweep
      // Hand-strung drops: no two hang quite alike.
      const odd = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453,
        luck = odd - Math.floor(odd)
      const long = 0.72 + 0.36 * luck,
        out = r + 0.004 * Math.sin(i * 2.4)
      frames.push(
        new T.Matrix4()
          .makeRotationY(g)
          .scale(new T.Vector3(0.86 + 0.28 * luck, long, 0.86 + 0.28 * luck))
          .setPosition(out * Math.sin(g), Y - (j + 0.4 + 0.2 * luck) * pitch, out * Math.cos(g)),
      )
    }
  return frames
}
// Six sides and two shoulders: round at a step's distance, and still light.
const drop = (() => {
  const at = [0, -1, 0],
    index: number[] = []
  for (const [r, y] of [
    [0.82, -0.42],
    [0.9, 0.3],
  ])
    for (let i = 0; i < 6; i++)
      at.push(r * Math.sin((i * Math.PI) / 3), y, r * Math.cos((i * Math.PI) / 3))
  at.push(0, 1, 0)
  for (let i = 0; i < 6; i++) {
    const a = 1 + i,
      b = 1 + ((i + 1) % 6)
    index.push(0, b, a, a, b, b + 6, a, b + 6, a + 6, a + 6, b + 6, 13)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
})()
const beads = (frames: T.Matrix4[], size = 1, lit = false) => {
  const tones = lit ? [0xa39a86, 0x857c6b, 0x686052, 0x958c78] : [0xfaf5ea, 0xe9e4d8, 0xcfcabf, 0xf4ecdc]
  const h = 0.0135 * size
  return named(
    lit ? 'lit crystal' : 'glazed crystal',
    sown(drop.clone().scale(0.0092 * size, h, 0.0092 * size), frames, (_x, y, _z, k) => {
      const up = (y - frames[k].elements[13]) / h
      return shade(tones[(k * 7 + (k >> 3)) % 4], lit ? 0.62 + 0.55 * ease(-0.9, 0.7, up) : 1)
    }),
  )
}
const hoop = (r: number, y: number, h = 0.012, sweep = Math.PI * 2) =>
  sheet(
    Math.ceil(40 * Math.max(0.5, r / 0.4) * (sweep / 6.3) + 8),
    1,
    (u, v) => {
      const g = (u - 0.5) * sweep
      return [r * Math.sin(g), y + h * v, r * Math.cos(g)]
    },
    0x8f897c,
  )
// The chandelier: five tiers of strings, two rings inside below, a glass ball.
const tiers: [number, number, number, number][] = [
  [0.205, 4.23, 4.61, 40],
  [0.278, 3.79, 4.22, 54],
  [0.325, 3.55, 3.78, 62],
  [0.41, 3.3, 3.54, 78],
  [0.635, 2.8, 3.24, 122],
  [0.57, 2.76, 2.92, 108],
  [0.5, 2.72, 2.88, 94],
  [0.43, 2.68, 2.83, 80],
  [0.35, 2.64, 2.78, 66],
  [0.27, 2.6, 2.73, 50],
  [0.18, 2.57, 2.69, 34],
]
const veil = (r: number, y: number, Y: number, sweep = Math.PI * 2) => {
  const n = Math.max(12, Math.round((r * sweep) / 0.017)) * 2
  return sheet(
    n,
    1,
    (u, v) => {
      const g = (u - 0.5) * sweep,
        q = r + (Math.round(u * n) % 2 ? 0.006 : -0.006)
      return [q * Math.sin(g), y + (Y - y) * v, q * Math.cos(g)]
    },
    (x, h, z) => (Math.hypot(x, z) > r ? 0xcfc9bb : mix(0x7a7365, 0x9a9281, ease(y, Y, h))),
  )
}
function chandelier() {
  // One quarter, hung four times. Every row holds a whole number of strings in it.
  const quarter = (r: number, y: number, Y: number, all: number, pitch?: number) => {
    const n = Math.round(all / 4)
    return tier(r, y, Y, n, ((Math.PI / 2) * (n - 1)) / n, pitch)
  }
  for (const turn of [0, 90, 180, 270])
    put(
      'chandelier beads',
      () =>
        beads(
          tiers.flatMap(([r, y, Y, n]) => [
            ...quarter(r, y, Y, n * 1.45),
            // A close row round the top and the foot of every tier.
            ...quarter(r + 0.008, Y - 0.012, Y + 0.012, n * 2.6, 0.024),
            ...quarter(r + 0.004, y - 0.03, y, n * 2.2, 0.03),
          ]),
          1,
          true,
        ),
      0,
      0,
      0,
      turn,
    )
  // Behind the strings in front hang those of the far side, seen as one veil.
  put('chandelier veil', () => cloth(...tiers.map(([r, y, Y]) => veil(r - 0.03, y + 0.01, Y))))
  put('chandelier frame', () =>
    named(
      'cast silver',
      fuse(
        ...tiers.map(([r, , Y]) => hoop(r + 0.002, Y, 0.007)),
        painted(new T.CylinderGeometry(0.02, 0.02, 2.6, 8).translate(0, 5.9, 0), 0x8c7a58),
        ...[0, 1, 2].map((i) =>
          painted(
            new T.TubeGeometry(
              new T.CatmullRomCurve3(
                Array.from({ length: 40 }, (_, j) => {
                  const g = j * 0.9 + (i * Math.PI * 2) / 3
                  return new T.Vector3(0.026 * Math.cos(g), 4.6 + j * 0.068, 0.026 * Math.sin(g))
                }),
              ),
              160,
              0.02,
              6,
            ),
            0x9a8560,
          ),
        ),
      ),
    ),
  )
  put('chandelier ball', () =>
    named('glazed ball', painted(new T.SphereGeometry(0.045, 28, 20).translate(0, 2.53, 0), 0x7d7768)),
  )
}
function sconces() {
  const parts: [number, number, number, number][] = [
    [0.075, 2.7, 2.82, 10],
    [0.19, 2.3, 2.7, 26],
    [0.13, 2.14, 2.42, 18],
  ]
  for (const s of both)
    for (const t of [18.3, 57.4, 122])
      onWall(s * t, 0, () => {
        put(
          'sconce beads',
          () =>
            beads(
              parts.flatMap(([r, y, Y, n]) => tier(r, y, Y, Math.round(n * 1.4), Math.PI * 1.04)),
              0.95,
            ),
          0,
          0,
          0.02,
        )
        put(
          'sconce veil',
          () => cloth(...parts.map(([r, y, Y]) => veil(r - 0.02, y + 0.03, Y, Math.PI))),
          0,
          0,
          0.02,
        )
        put(
          'sconce frame',
          () =>
            named(
              'cast silver',
              fuse(
                ...parts.map(([r, , Y]) => hoop(r + 0.004, Y, 0.012, Math.PI * 1.05)),
                painted(new T.CylinderGeometry(0.02, 0.02, 0.26, 12).translate(0, 2.05, 0.07), silver),
                painted(new T.ConeGeometry(0.02, 0.1, 10).translate(0, 2.88, 0.03), silver),
              ),
            ),
          0,
          0,
          0.02,
        )
      })
}

// ------------------------------------------------------------- the seats
// A flat picture laid over upholstery, given by its four corners.
function laid(name: string, tone: number, [p, q, r, s]: [V3, V3, V3, V3]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([...p, ...q, ...r, ...s], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.computeVertexNormals()
  paintedForm(name, g, tone)
}
// Ruhlmann's grey damask, unrolled from the side of the bergère in
// ruhlmann-1925-11. Seen from the side a cover shows that piece of cloth; every
// other face has the lozenge in its middle, at `y`.
function damasked(y: number, ...parts: T.BufferGeometry[]) {
  const g = fuse(...parts).toNonIndexed()
  const at = g.getAttribute('position'),
    n = g.getAttribute('normal')
  const uv = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i += 3) {
    const sum = (k: 'getX' | 'getY' | 'getZ') => Math.abs(n[k](i) + n[k](i + 1) + n[k](i + 2))
    const [x, up, z] = [sum('getX'), sum('getY'), sum('getZ')]
    for (let j = i; j < i + 3; j++) {
      const X = at.getX(j) / 0.82,
        Y = at.getY(j),
        Z = at.getZ(j)
      const [u, v] =
        x > up && x > z
          ? [Z / 0.82 + 0.5, (Y - 0.07) / 0.88]
          : [0.555 + X, 0.276 + (up > z ? -Z : Y - y) / 0.88]
      uv.set([clamp(u), clamp(v)], j * 2)
    }
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.deleteAttribute('color')
  paintedForm('salon-damask', g, 0x6a6968, 0.85)
}
const wool = 0x262b42
// Armchair and settee with Gaudissard's tapestry: a square frame, arms ending
// in silvered caps on turned posts, and a row of nails round each cover.
function tapestrySeat(seats: number) {
  const w = seats === 1 ? 0.56 : 1.56,
    one = w / seats
  const key = seats === 1 ? 'armchair' : 'settee'
  put(key + ' frame', () => {
    const parts: T.BufferGeometry[] = []
    const side = w / 2 + 0.05
    parts.push(
      plank(0, 0.24, 0.3, 2 * side, 0.1, 0.05, ebony),
      plank(0, 0.24, -0.26, 2 * side, 0.1, 0.05, ebony),
    )
    for (const s of both) {
      parts.push(
        plank(s * side, 0.24, 0.02, 0.045, 0.1, 0.6, ebony),
        ...leg(s * side, 0.3, 0.26, 0.062, 0.042, ebony),
        ...leg(s * side, -0.27, 0.26, 0.055, 0.045, ebony, [0, -0.09]),
        painted(new T.CylinderGeometry(0.026, 0.03, 0.4, 16).translate(s * side, 0.44, 0.3), ebony),
        painted(new T.CylinderGeometry(0.031, 0.031, 0.022, 20).translate(s * side, 0.628, 0.3), silver),
        painted(new T.CylinderGeometry(0.031, 0.031, 0.014, 20).translate(s * side, 0.575, 0.3), silver),
        // The arm, dipping a little toward the back.
        sheet(
          4,
          10,
          (u, v) => {
            const z = 0.33 - 0.62 * v
            const [p, q] = [
              [-1, 0],
              [-1, 1],
              [1, 1],
              [1, 0],
              [-1, 0],
            ][Math.round(u * 4)]
            return [s * side + p * (0.03 - 0.01 * v), 0.587 + q * 0.034 + 0.05 * v * v, z]
          },
          ebony,
        ),
        // Back posts, raked.
        painted(
          new T.BoxGeometry(0.04, 0.68, 0.05).rotateX(-0.2).translate(s * (w / 2 + 0.03), 0.6, -0.33),
          ebony,
        ),
      )
    }
    parts.push(
      painted(new T.BoxGeometry(w + 0.1, 0.05, 0.05).rotateX(-0.2).translate(0, 0.93, -0.4), ebony),
    )
    return polished(...parts)
  })
  put(key + ' cover', () => {
    const parts = [
      painted(new T.BoxGeometry(w + 0.02, 0.56, 0.1).rotateX(-0.2).translate(0, 0.655, -0.335), wool),
    ]
    for (let i = 0; i < seats; i++)
      parts.push(cushion((i - (seats - 1) / 2) * one, 0.33, 0.03, one - 0.006, 0.15, 0.6, wool, 0.03))
    parts.push(nails([-w / 2 - 0.03, 0.335, 0.328], [w / 2 + 0.03, 0.335, 0.328], Math.round(w / 0.02)))
    for (const s of both)
      parts.push(nails([s * (w / 2 + 0.008), 0.42, -0.225], [s * (w / 2 + 0.008), 0.9, -0.325], 25))
    return cloth(...parts)
  })
  const e = 0.012
  // Its back leans; the picture lies on the face of it.
  const [y0, z0, y1, z1] = [0.395, -0.228, 0.915, -0.334]
  laid(seats === 1 ? 'salon-chair' : 'salon-sofa', 0x5d6a80, [
    [-w / 2 + e, y0, z0],
    [w / 2 - e, y0, z0],
    [w / 2 - e, y1, z1],
    [-w / 2 + e, y1, z1],
  ])
  for (let i = 0; i < seats; i++) {
    const x = (i - (seats - 1) / 2) * one,
      m = one / 2 - 0.035
    laid('salon-seat', 0x7d8794, [
      [x - m, 0.4815, 0.3],
      [x + m, 0.4815, 0.3],
      [x + m, 0.4815, -0.2],
      [x - m, 0.4815, -0.2],
    ])
    laid('salon-seat-front', 0x5d6a80, [
      [x - m, 0.355, 0.3315],
      [x + m, 0.355, 0.3315],
      [x + m, 0.455, 0.3315],
      [x - m, 0.455, 0.3315],
    ])
  }
}
// Small chair with a rolled back and sabre legs, in grey damask.
function chair(arms: boolean) {
  const key = arms ? 'elbow' : 'side'
  const w = arms ? 0.56 : 0.46
  const back = (v: number): [number, number] => [
    0.44 + 0.44 * v,
    -0.2 - 0.1 * v - 0.035 * ease(0.75, 1, v),
  ]
  put(key + ' chair', () => {
    const parts: T.BufferGeometry[] = []
    for (const s of both) {
      parts.push(
        ...leg(s * (w / 2 - 0.03), 0.2, 0.4, 0.045, 0.024, ebony, [0, 0], 0.05),
        ...leg(s * (w / 2 - 0.03), -0.2, 0.42, 0.045, 0.026, ebony, [0, -0.1], 0.05),
      )
      if (!arms) continue
      const line = new T.CatmullRomCurve3([
        new T.Vector3(s * (w / 2 - 0.01), 0.36, 0.2),
        new T.Vector3(s * (w / 2 + 0.03), 0.5, 0.22),
        new T.Vector3(s * (w / 2 + 0.035), 0.61, 0.17),
        new T.Vector3(s * (w / 2 + 0.02), 0.65, 0),
        new T.Vector3(s * (w / 2 - 0.01), 0.7, -0.25),
      ])
      parts.push(painted(new T.TubeGeometry(line, 30, 0.02, 8), ebony))
    }
    parts.push(plank(0, 0.35, 0, w, 0.06, 0.44, ebony))
    return polished(...parts)
  })
  damasked(
    0.66,
    cushion(0, 0.4, 0.01, w, 0.085, 0.45, damask, 0.03),
    ...both.map((s) =>
      sheet(
        12,
        14,
        (u, v) => {
          const [y, z] = back(v)
          const x = (s > 0 ? u : 1 - u) * 2 - 1
          return [
            x * (w / 2) * (1 - 0.06 * v),
            y,
            z + s * 0.028 * Math.sqrt(1 - Math.abs(x) ** 6) * Math.sqrt(1 - (2 * v - 1) ** 10 + 1e-6),
          ]
        },
        damask,
      ),
    ),
    painted(
      new T.CylinderGeometry(0.035, 0.035, w * 0.94, 14)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.875, -0.345),
      damask,
    ),
  )
}
// The winged bergère, its frame a thin dark line round the grey damask.
function bergere() {
  damasked(
    0.64,
    cushion(0, 0.12, 0.02, 0.5, 0.33, 0.74, damask, 0.045),
    cushion(0, 0.42, -0.35, 0.6, 0.52, 0.12, damask, 0.045),
    ...both.flatMap((s) => [
      cushion(s * 0.31, 0.09, 0, 0.1, 0.466, 0.82, damask, 0.015),
      cushion(s * 0.31, 0.48, -0.3, 0.1, 0.47, 0.22, damask, 0.015),
    ]),
  )
  put('bergere frame', () => {
    const parts: T.BufferGeometry[] = [plank(0, 0.07, 0, 0.74, 0.03, 0.84, ebony)]
    for (const s of both) {
      const x = s * 0.31
      parts.push(
        plank(x, 0.09, 0.414, 0.104, 0.466, 0.012, ebony),
        plank(x, 0.556, 0.115, 0.104, 0.014, 0.61, ebony),
        plank(x, 0.556, -0.186, 0.104, 0.4, 0.014, ebony),
        plank(x, 0.95, -0.3, 0.104, 0.014, 0.24, ebony),
        painted(new T.SphereGeometry(0.03, 10, 8).translate(x, 0.035, 0.36), silver),
        painted(new T.SphereGeometry(0.03, 10, 8).translate(x, 0.035, -0.36), silver),
      )
    }
    return polished(...parts)
  })
}
// Bench before the fire, covered in blue tapestry (A47059S).
function bench() {
  const w = 1.36,
    d = 0.42
  put('bench', () =>
    polished(
      plank(0, 0.33, 0, w, 0.05, d, ebony),
      ...both.flatMap((s) =>
        both.flatMap((q) => leg(s * (w / 2 - 0.04), q * (d / 2 - 0.04), 0.34, 0.05, 0.028)),
      ),
    ),
  )
  put('bench cover', () =>
    cloth(
      cushion(0, 0.38, 0, w + 0.01, 0.1, d + 0.01, 0x1d2238, 0.025),
      ...[0.392, 0.402, 0.412].map((y, i) =>
        slab(0, y, 0, w + 0.014, 0.004, d + 0.014, i === 1 ? 0xb9bcc0 : 0x46619a),
      ),
    ),
  )
  laid('salon-bench', 0x51607c, [
    [-w / 2 + 0.03, 0.4815, d / 2 - 0.03],
    [w / 2 - 0.03, 0.4815, d / 2 - 0.03],
    [w / 2 - 0.03, 0.4815, -d / 2 + 0.03],
    [-w / 2 + 0.03, 0.4815, -d / 2 + 0.03],
  ])
}
// Day bed on two stepped feet, an ivory line hanging across its front.
function dayBed() {
  const w = 1.98,
    d = 0.86
  put('day bed', () => {
    const parts: T.BufferGeometry[] = []
    for (const s of both) {
      parts.push(plank(s * (w / 2 - 0.09), 0.1, 0, 0.18, 0.5, d, ebony))
      for (const [y, m] of [
        [0, 0.34],
        [0.03, 0.29],
        [0.06, 0.24],
      ])
        for (const q of both)
          parts.push(plank(s * (w / 2 - 0.16), y, q * (d / 2 - 0.12), m, 0.032, m * 0.8, ebony))
      for (let i = 0; i < 24; i++)
        parts.push(
          slab(s * (w / 2 - 0.16) - 0.14 + i * 0.0122, 0.031, d / 2 + 0.0, 0.006, 0.012, 0.02, ivory),
        )
    }
    parts.push(
      // The front rail sinks in a long curve between the two ends.
      ...both.map((q) =>
        sheet(
          40,
          3,
          (u, v) => {
            const t = q > 0 ? u : 1 - u
            const top = 0.46 - 0.2 * Math.sin(Math.PI * t) ** 0.8
            return [(t - 0.5) * (w - 0.36), 0.1 + (top - 0.1) * v, q * (d / 2 - 0.004)]
          },
          ebony,
        ),
      ),
      ...both.map((q) =>
        painted(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(
              Array.from(
                { length: 21 },
                (_, i) =>
                  new T.Vector3(
                    (i / 20 - 0.5) * (w - 0.36),
                    0.465 - 0.2 * Math.sin((Math.PI * i) / 20) ** 0.8,
                    q * (d / 2 + 0.002),
                  ),
              ),
            ),
            60,
            0.007,
            6,
          ),
          ivory,
        ),
      ),
    )
    return polished(...parts)
  })
  // Damask of grey and dark red, with a bolster on each arm (Goissaud, 1926).
  const rich = (x: number, y: number, z: number) =>
    mix(
      0x40272a,
      0x6d6160,
      ease(
        0.1,
        0.35,
        Math.sin(x * 88 + 1.6 * Math.sin(z * 60)) * Math.sin(z * 88 + 1.6 * Math.sin(x * 60 + y * 90)),
      ),
    )
  put('day bed cover', () =>
    cloth(
      cushion(0, 0.3, 0, w - 0.36, 0.19, d - 0.05, 0x40272a, 0.05),
      // The top of the mattress, fine enough to carry its small figure.
      sheet(
        130,
        66,
        (u, v) => {
          const [x, z] = [u * 2 - 1, 1 - v * 2]
          const fall = 0.035 * (Math.abs(x) ** 24 + Math.abs(z) ** 12)
          return [(x * (w - 0.37)) / 2, 0.497 - fall, (z * (d - 0.06)) / 2]
        },
        rich,
      ),
      ...both.map((s) =>
        painted(
          new T.CylinderGeometry(0.085, 0.085, d - 0.02, 40, 60)
            .rotateX(Math.PI / 2)
            .translate(s * (w / 2 - 0.17), 0.575, 0),
          rich,
        ),
      ),
      ...both.flatMap((s) =>
        both.map((q) =>
          painted(
            new T.ConeGeometry(0.035, 0.11, 10).translate(s * (w / 2 - 0.17), 0.52, q * (d / 2 + 0.01)),
            0x5a3a38,
          ),
        ),
      ),
    ),
  )
}

// ----------------------------------------------------- tables and cabinets
// Round table with a lower shelf held by six uprights.
function roundTable() {
  const r = 0.42
  put('round table', () =>
    mirrored(
      turned(
        [
          [r - 0.02, 0.555],
          [r, 0.562],
          [r, 0.592],
          [0, 0.592],
        ],
        56,
        gloss,
      ),
      turned(
        [
          [0.35, 0.07],
          [0.36, 0.08],
          [0.36, 0.115],
          [0, 0.115],
        ],
        48,
        gloss,
      ),
      turned(
        [
          [0.2, 0.1155],
          [0.18, 0.116],
        ],
        40,
        ivory,
      ),
      ...Array.from({ length: 6 }, (_, i) => {
        const g = (i * Math.PI) / 3
        return fuse(
          plank(0, 0, 0.35, 0.05, 0.56, 0.05, gloss),
          slab(0, 0, 0.35, 0.053, 0.025, 0.053, silver),
          slab(0, 0.125, 0.35, 0.053, 0.012, 0.053, silver),
        ).rotateY(g)
      }),
      ...Array.from({ length: 130 }, (_, i) =>
        slab(0, 0.569, r, 0.008, 0.012, 0.004, ivory).rotateY((i / 130) * Math.PI * 2),
      ),
    ),
  )
}
// Gueridon on three legs that sweep down from one stem.
function gueridon() {
  put('gueridon', () =>
    mirrored(
      turned(
        [
          [0.24, 0.615],
          [0.265, 0.625],
          [0.265, 0.64],
          [0, 0.64],
        ],
        48,
        gloss,
      ),
      turned(
        [
          [0.035, 0.3],
          [0.05, 0.4],
          [0.05, 0.6],
          [0.09, 0.62],
        ],
        20,
        gloss,
      ),
      ...[0, 1, 2].map((i) =>
        painted(
          new T.TubeGeometry(
            new T.CatmullRomCurve3([
              new T.Vector3(0, 0.44, 0.03),
              new T.Vector3(0, 0.47, 0.1),
              new T.Vector3(0, 0.38, 0.19),
              new T.Vector3(0, 0.18, 0.25),
              new T.Vector3(0, 0.0, 0.27),
            ]),
            26,
            0.019,
            8,
          )
            .scale(1.25, 1, 1)
            .rotateY((i * Math.PI * 2) / 3),
          gloss,
        ),
      ),
    ),
  )
}
// Slim table with a small round shelf, a branched lamp and a tulip glass.
function lampTable() {
  put('lamp table', () =>
    mirrored(
      plank(0, 0.665, 0, 0.72, 0.022, 0.42, gloss),
      ...both.flatMap((s) =>
        both.flatMap((q) => leg(s * 0.34, q * 0.19, 0.67, 0.03, 0.018, gloss, [0, 0], 0.05)),
      ),
      turned(
        [
          [0.2, 0.44],
          [0.2, 0.455],
          [0, 0.455],
        ],
        36,
        gloss,
      ),
    ),
  )
  put(
    'branched lamp',
    () =>
      named(
        'cast silver',
        fuse(
          turned(
            [
              [0.085, 0],
              [0.085, 0.02],
              [0.05, 0.035],
              [0, 0.035],
            ],
            28,
            silver,
          ),
          ...both.flatMap((s) =>
            [0.045, 0.1].map((w) =>
              painted(
                new T.TubeGeometry(
                  new T.CatmullRomCurve3([
                    new T.Vector3(s * 0.012, 0.03, 0),
                    new T.Vector3(s * w * 0.7, 0.1, 0),
                    new T.Vector3(s * w, 0.2, 0),
                    new T.Vector3(s * w, 0.36, 0),
                  ]),
                  20,
                  0.008,
                  8,
                ),
                silver,
              ),
            ),
          ),
        ),
      ),
    0.14,
    0.687,
    0,
  )
  put(
    'branched shades',
    () =>
      named(
        'lit shades',
        fuse(
          ...[-0.1, 0, 0.1].map((x) =>
            sheet(
              40,
              1,
              (u, v) => {
                const g = u * Math.PI * 2,
                  r = 0.048 + 0.002 * Math.cos(g * 20)
                return [x + r * Math.sin(g), 0.36 + 0.13 * v, (x ? 0 : 0.05) + r * Math.cos(g)]
              },
              (_x, y) => mix(0x9d8a64, 0xd0bb90, ease(0.34, 0.45, y)),
            ),
          ),
        ),
      ),
    0.14,
    0.687,
    0,
  )
}
// Cabinet with a rounded front on thin legs, two ivory discs at its lock.
function roundedCabinet() {
  const w = 0.92,
    d = 0.4
  const front = (u: number): [number, number] => {
    const x = (u * 2 - 1) * (w / 2)
    return [x, d * (0.55 + 0.45 * (1 - Math.abs(u * 2 - 1) ** 3))]
  }
  put('rounded cabinet', () => {
    const parts: T.BufferGeometry[] = [
      sheet(28, 6, (u, v) => [front(u)[0], 0.28 + 0.94 * v, front(u)[1]], ebony),
      sheet(28, 1, (u, v) => [front(u)[0] * 1.02, 1.245, v ? 0 : front(u)[1] + 0.012], ebony),
      sheet(28, 1, (u, v) => [front(u)[0] * 1.02, 1.22 + 0.025 * v, front(u)[1] + 0.012], ebony),
      sheet(28, 1, (u, v) => [front(u)[0] * 1.01, 0.26 + 0.02 * v, front(u)[1] + 0.005], ivory),
    ]
    for (const s of both)
      parts.push(
        plank(s * (w / 2 - 0.01), 0.28, 0.11, 0.02, 0.94, 0.22, ebony),
        ...leg(s * (w / 2 - 0.05), 0.2, 0.28, 0.055, 0.026),
        ...leg(s * (w / 2 - 0.05), 0.05, 0.28, 0.055, 0.026),
        painted(
          new T.CylinderGeometry(0.03, 0.03, 0.01, 24)
            .rotateX(Math.PI / 2)
            .translate(s * 0.045, 0.88, d + 0.003),
          ivory,
        ),
      )
    return polished(...parts)
  })
}
// Jallot's tall case in varnished rosewood, its front in broad reeds.
function reededCabinet() {
  const w = 1.1
  put('reeded cabinet', () => {
    const face = (u: number): V3 => [
      (u - 0.5) * w,
      0,
      0.4 + 0.025 * Math.abs(Math.sin(u * 6 * Math.PI)) - 0.12 * Math.abs(u * 2 - 1) ** 4,
    ]
    return mirrored(
      sheet(96, 2, (u, v) => [face(u)[0], 0.16 + 1.14 * v, face(u)[2]], flute),
      sheet(30, 1, (u, v) => [face(u)[0], 1.3, v ? 0 : face(u)[2]], gloss),
      ...both.map((s) => slab(s * (w / 2 - 0.01), 0.16, 0.14, 0.02, 1.14, 0.28, gloss)),
      ...both.flatMap((s) => leg(s * (w / 2 - 0.06), 0.25, 0.16, 0.05, 0.035, gloss)),
      ...both.flatMap((s) => leg(s * (w / 2 - 0.06), 0.05, 0.16, 0.05, 0.035, gloss)),
    )
  })
}
// Chiffonier in amboyna with a fall front and drawers under it.
function chiffonier() {
  const w = 0.72,
    d = 0.36
  put('chiffonier', () => {
    const parts: T.BufferGeometry[] = [
      plank(0, 0.32, d / 2, w, 1.0, d, burr),
      plank(0, 1.32, d / 2, w + 0.02, 0.022, d + 0.01, ebony),
    ]
    for (const y of [0.55, 0.78]) parts.push(slab(0, y, d, w - 0.05, 0.003, 0.004, ivory))
    for (let i = 0; i < 50; i++)
      parts.push(slab((i / 49 - 0.5) * (w - 0.01), 1.305, d + 0.002, 0.006, 0.01, 0.004, ivory))
    for (const s of both)
      for (const z of [0.05, d - 0.04]) parts.push(...leg(s * (w / 2 - 0.03), z, 0.34, 0.05, 0.026))
    parts.push(
      painted(
        new T.CylinderGeometry(0.022, 0.022, 0.008, 20)
          .rotateX(Math.PI / 2)
          .translate(0, 1.06, d + 0.004),
        ivory,
      ),
    )
    return polished(...parts)
  })
  // The little clock, a round head on a square foot.
  put(
    'clock',
    () =>
      polished(
        plank(0, 0, 0, 0.17, 0.03, 0.1, black),
        plank(0, 0.03, 0, 0.13, 0.12, 0.08, black),
        painted(
          new T.CylinderGeometry(0.065, 0.065, 0.08, 28).rotateX(Math.PI / 2).translate(0, 0.15, 0),
          black,
        ),
        painted(
          new T.CylinderGeometry(0.046, 0.046, 0.005, 28).rotateX(Math.PI / 2).translate(0, 0.15, 0.042),
          0xe8e2d0,
        ),
        slab(0, 0.15, 0.046, 0.004, 0.034, 0.002, 0x1a1715),
        slab(0.011, 0.148, 0.046, 0.022, 0.004, 0.002, 0x1a1715),
      ),
    0,
    1.342,
    0.18,
  )
}
// The great black cabinet in Dunand's lacquer, a donkey and a hedgehog drawn
// on its doors in crushed eggshell and silver after Lambert-Rucki.
function lacquerCabinet() {
  const w = 2.3,
    foot = 0.27,
    top = 1.77,
    d = 0.4
  const p = { half: 0.68, y: 0.355, Y: 1.665 }
  put('lacquer cabinet', () => {
    const parts: T.BufferGeometry[] = []
    const bay = (w / 2 - p.half - 0.02) / 3
    for (const s of both)
      parts.push(
        // Three broad hollows on each side of the doors.
        sheet(
          48,
          2,
          (u, v) => {
            const t = s > 0 ? u : 1 - u
            const x = p.half - 0.01 + t * (3 * bay + 0.03)
            return [
              s * x,
              foot + (top - foot) * v,
              d + 0.02 - 0.045 * Math.abs(Math.sin(t * 3 * Math.PI)) - 0.05 * ease(0.75, 1, t),
            ]
          },
          flute,
        ),
        plank(s * (w / 2 - 0.005), foot, d / 2 - 0.03, 0.02, top - foot, d - 0.05, gloss),
        // Scrolled feet with silver bands.
        painted(
          new T.CylinderGeometry(0.075, 0.075, 0.42, 24)
            .rotateZ(Math.PI / 2)
            .translate(s * (w / 2 - 0.3), 0.195, d - 0.02),
          gloss,
        ),
        ...[-0.2, -0.12, 0, 0.12, 0.2].map((x) =>
          painted(
            new T.CylinderGeometry(0.0765, 0.0765, 0.02, 24)
              .rotateZ(Math.PI / 2)
              .translate(s * (w / 2 - 0.3) + x, 0.195, d - 0.02),
            silver,
          ),
        ),
      )
    parts.push(
      plank(0, top - 0.005, d / 2, w, 0.02, d + 0.02, gloss),
      plank(0, top, d / 2, 1.4, 0.055, d - 0.1, gloss),
      plank(0, foot, d / 2, 2 * p.half + 0.05, p.y - foot, d, gloss),
      plank(0, p.Y, d / 2, 2 * p.half + 0.05, top - p.Y, d, gloss),
      plank(0, 0.12, d / 2 - 0.05, w - 0.5, 0.15, d - 0.15, gloss),
    )
    for (let i = 0; i < 17; i++)
      parts.push(slab((i / 16 - 0.5) * 1.34, top + 0.014, d - 0.048, 0.045, 0.024, 0.006, silver))
    return mirrored(...parts)
  })
  const g = new T.PlaneGeometry(2 * p.half, p.Y - p.y).translate(0, (p.y + p.Y) / 2, d + 0.004)
  paintedForm('salon-lacquer', g, 0x1d1615, 0.24)
  put('lacquer platform', () =>
    slab(0, 0, 0.32, 2.5, 0.11, 0.7, (x, _y, z) => shade(0x8f8b83, 0.94 + 0.1 * cloud(x * 5, z * 5))),
  )
}
// Open bookcase with slanting shelves.
function bookcase() {
  put('bookcase', () => {
    const parts: T.BufferGeometry[] = [plank(0, 0.04, 0.02, 0.52, 1.46, 0.02, black)]
    for (const s of both) parts.push(plank(s * 0.255, 0, 0.14, 0.022, 1.5, 0.27, ebony))
    for (const y of [0.05, 0.45, 0.85, 1.24, 1.49])
      parts.push(plank(0, y, 0.14, 0.53, 0.02, 0.27, ebony))
    const tones = [0xb9a98a, 0x8c5a3c, 0xd2c7ae, 0x6c3a2c, 0xa89a80, 0x4c4f4a, 0xc8b995]
    for (const [row, y] of [0.07, 0.47, 0.87].entries()) {
      let x = -0.225
      for (let i = 0; x < 0.17; i++) {
        const n = Math.abs(Math.sin(row * 17.3 + i * 5.1) * 43758.5) % 1
        const w = 0.018 + 0.022 * n,
          h = 0.24 + 0.05 * ((n * 7) % 1)
        parts.push(
          painted(
            new T.BoxGeometry(w, h, 0.17).rotateZ(0.2).translate(x + 0.03, y + h / 2 + 0.008, 0.14),
            tones[(i * 3 + row) % 7],
          ),
        )
        x += w + 0.002
      }
    }
    return cloth(...parts)
  })
}
// Lamp under a pleated shade.
function pleatedLamp(r: number, h: number) {
  const key = 'pleated ' + Math.round(r * 100)
  put(key + ' foot', () =>
    named(
      'cast bronze',
      fuse(
        turned(
          [
            [r * 0.5, 0],
            [r * 0.5, 0.02],
            [r * 0.2, 0.05],
            [r * 0.09, h * 0.35],
            [r * 0.07, h * 0.6],
          ],
          28,
          0x3d352b,
        ),
      ),
    ),
  )
  put(key + ' shade', () =>
    named(
      'lit pleats',
      sheet(
        144,
        3,
        (u, v) => {
          const g = u * Math.PI * 2,
            q = r * (1 - 0.3 * v) + 0.006 * Math.cos(g * 36)
          return [q * Math.sin(g), h * (0.48 + 0.52 * v), q * Math.cos(g)]
        },
        (x, y, z) =>
          shade(
            mix(0x8a7348, 0xccb482, ease(h * 0.4, h * 0.8, y)),
            0.93 + 0.07 * Math.cos(Math.atan2(x, z) * 36),
          ),
      ),
    ),
  )
}
// Gaveau's grand in Macassar ebony, its pedals hung from a bronze crescent.
function piano() {
  const w = 1.44,
    long = 1.72
  const side = (t: number): [number, number] => {
    // Bent side from the treble end of the keys to the tail.
    const z = -0.3 - (long - 0.42) * t
    return [w / 2 - 0.62 * ease(0.15, 0.85, t) - 0.12 * t ** 4, z]
  }
  const outline: [number, number][] = [
    [-w / 2, 0.02],
    [w / 2, 0.02],
    ...Array.from({ length: 17 }, (_, i) => side(i / 16)),
    [-0.1, -long + 0.03],
    [-0.45, -long],
    [-w / 2, -long + 0.06],
  ]
  put('piano', () => {
    const veneer = (x: number, y: number, z: number) =>
      mix(
        0x2b2119,
        0x65533f,
        clamp(0.45 + 0.45 * cloud((x + z) * 22, y * 16) + 0.25 * cloud((x - z) * 60, y * 50)),
      )
    // Where the back of the case lies, west to east.
    const line = outline.slice(1).map(([x, z]) => [x, z])
    const tail = (x: number) => {
      for (let i = 1; i < line.length; i++) {
        const [[p, q], [P, Q]] = [line[i - 1], line[i]]
        if (x <= p && x >= P && p > P) return q + ((Q - q) * (p - x)) / (p - P)
      }
      return line[line.length - 1][1]
    }
    const path = new T.CurvePath<T.Vector2>()
    outline.forEach(([x, z], i) => {
      const [X, Z] = outline[(i + 1) % outline.length]
      path.add(new T.LineCurve(new T.Vector2(x, z), new T.Vector2(X, Z)))
    })
    const around = path.getSpacedPoints(420)
    const rim = (y: number, Y: number, out: number, paint: Paint = veneer) =>
      sheet(
        420,
        1,
        (u, v) => {
          const p = around[Math.round(u * 420)]
          return [p.x * (1 + out), y + (Y - y) * v, p.y * (1 + out)]
        },
        paint,
      )
    const parts: T.BufferGeometry[] = [
      rim(0.632, 0.91, 0),
      // Dark lines along both edges of the case.
      rim(0.62, 0.634, 0.004, 0x0f0d0c),
      rim(0.915, 0.9485, 0.008, 0x15110f),
      // The lid, its grain running back from the keys.
      sheet(
        130,
        3,
        (u, v) => {
          const x = (u - 0.5) * w
          return [x, 0.947, 0.02 + (tail(x) - 0.02) * v]
        },
        veneer,
      ),
      // Key bed with its cheeks, the keys and the fall behind them.
      plank(0, 0.6, 0.16, w, 0.06, 0.3, veneer),
      ...both.map((s) => plank(s * (w / 2 - 0.045), 0.66, 0.16, 0.09, 0.11, 0.3, veneer)),
      slab(0, 0.66, 0.17, w - 0.19, 0.035, 0.16, 0xe6dfcc),
      painted(
        new T.BoxGeometry(w - 0.18, 0.2, 0.02, 84, 14, 1).rotateX(-0.12).translate(0, 0.81, 0.045),
        veneer,
      ),
      // The maker's round badge.
      painted(
        new T.CylinderGeometry(0.02, 0.02, 0.004, 24)
          .rotateX(Math.PI / 2 - 0.12)
          .translate(0.53, 0.83, 0.058),
        ivory,
      ),
      plank(0, 0.655, 0.27, w - 0.18, 0.03, 0.03, veneer),
      painted(
        new T.BoxGeometry(0.78, 0.32, 0.016, 70, 8, 1).rotateX(-0.28).translate(0, 1.1, -0.18),
        // Macassar ebony, its stripes upright.
        (x, y) =>
          mix(0x17100c, 0x5a4230, ease(-0.5, 0.7, Math.sin(x * 110 + 2.2 * cloud(x * 9, y * 2)))),
      ),
    ]
    for (let i = 0; i < 52; i++) {
      const x = (i / 52 - 0.5) * (w - 0.19)
      parts.push(slab(x, 0.6945, 0.17, 0.0015, 0.001, 0.16, 0x6d675a))
      if ([0, 2, 3, 5, 6].includes(i % 7) && i)
        parts.push(slab(x, 0.69, 0.13, 0.012, 0.016, 0.09, 0x121010))
    }
    for (const [x, z] of [
      [-w / 2 + 0.09, 0.05],
      [w / 2 - 0.09, 0.05],
      [-0.4, -long + 0.22],
    ])
      parts.push(...leg(x, z, 0.64, 0.085, 0.036, veneer, [0, 0], 0.09, 0.13))
    return polished(...parts)
  })
  put('piano lyre', () => {
    const arcOf = (r: number, y: number) =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          Array.from({ length: 21 }, (_, i) => {
            const g = Math.PI * (1.08 + (0.84 * i) / 20)
            return new T.Vector3(r * Math.cos(g), y + r * 0.62 * Math.sin(g), -0.14)
          }),
        ),
        50,
        0.014,
        8,
      )
    return named(
      'cast silver',
      fuse(
        painted(arcOf(0.56, 0.47), 0x2b2723),
        ...both.map((s) =>
          painted(
            new T.CylinderGeometry(0.01, 0.01, 0.5, 8)
              .rotateZ(s * 0.16)
              .translate(s * 0.045, 0.37, -0.14),
            silver,
          ),
        ),
        slab(0, 0.1, -0.12, 0.17, 0.03, 0.08, silver),
        ...both.map((s) => slab(s * 0.045, 0.095, -0.05, 0.028, 0.012, 0.12, silver)),
      ),
    )
  })
  group(-0.42, 0.95, -0.5, 0, () => pleatedLamp(0.25, 0.5))
  group(0.6, 0.95, -0.16, 0, () => pleatedLamp(0.095, 0.24))
  put('music books', () =>
    cloth(
      slab(-0.42, 0.947, -0.78, 0.3, 0.03, 0.24, 0x6e5a44),
      slab(-0.41, 0.977, -0.78, 0.27, 0.025, 0.22, 0xa9987c),
    ),
  )
}
// Pressed glass bowl of round leaves on the bookcase, left plain.
const bowl = () =>
  named(
    'glazed bowl',
    turned(
      [
        [0.04, 0],
        [0.1, 0.05],
        [0.12, 0.1],
        [0.09, 0.16],
        [0.05, 0.17],
      ],
      24,
      0x5a5348,
    ),
  )

export const stands = {
  piano: { x: 1.12, z: -1.62, turn: 128 },
  settee: { x: -2.35, z: -1.62, turn: -58 },
  bed: { x: 0.05, z: 2.82, turn: 180 },
  bench: { x: 2.72, z: -0.03, turn: 90 },
  bergere: { x: 1.98, z: 1.52, turn: 62 },
  elbow: { x: 1.72, z: 0.42, turn: 58 },
  table: { x: 0.86, z: 1.55, turn: 0 },
  south: { x: -2.35, z: 1.75, turn: -125 },
  north: { x: -0.72, z: -2.82, turn: -12 },
  gueridon: { x: -1.45, z: 0.85, turn: 20 },
  lamp: { x: -1.55, z: -2.62, turn: -30 },
  chair: { x: 0.42, z: -0.98, turn: 218 },
  corner: { x: 2.62, z: -1.55, turn: 60 },
} as const
const stand = (key: keyof typeof stands, fn: () => void) => {
  const { x, z, turn } = stands[key]
  group(x, 0.014, z, turn, fn)
}
export function salonFurniture() {
  finish('coat', () => {
    chandelier()
    sconces()
    stand('piano', piano)
    stand('chair', () => chair(false))
    stand('corner', () => chair(false))
    stand('settee', () => tapestrySeat(3))
    stand('south', () => tapestrySeat(1))
    stand('north', () => tapestrySeat(1))
    stand('bed', dayBed)
    stand('bench', bench)
    stand('bergere', bergere)
    stand('elbow', () => chair(true))
    stand('table', roundTable)
    stand('gueridon', gueridon)
    stand('lamp', lampTable)
    for (const s of both) onWall(s * 18.3, 0.06, roundedCabinet)
    onWall(122, 0.05, reededCabinet)
    onWall(-122, 0.05, chiffonier)
    onWall(60.5, 0.05, () => {
      bookcase()
      put('bowl', bowl, 0, 1.51, 0.14)
    })
    // The print of a woman in a tall hat beside the hearth (A47059S).
    onWall(68.3, 0.04, () => {
      put('print frame', () => cloth(slab(0, 1.42, 0, 0.42, 0.54, 0.02, 0x7d6c4c)))
      painting(
        'salon-print',
        [
          [-0.195, 1.435],
          [0.195, 1.435],
          [0.195, 1.945],
          [-0.195, 1.945],
        ],
        0,
        0,
        0.012,
        { tone: 0x8c8476, oil: true },
      )
    })
    group(-3.6, 0, -0.03, -90, lacquerCabinet)
  })
}

// Pacon's rose garden with a fountain, between the contemporary museum and his pavilion for the
// review Art et Décoration, I.97 bis. Built from plate LXXXIX of the report's volume on gardens,
// the ministry's notice 00158873 and the air photograph of 24 May 1925. The three beds south of
// the walk come from plans II and III and the air. Its neighbour across the avenue is in
// greberGarden.ts.
import * as T from 'three'
import { grow, thicket, type Seedling } from '../../plants/bedding.ts'
import { boxEdge, rosePier } from '../../plants/flowerBeds.ts'
import { conifer, grassPlot, lawn, sapling } from '../../plants/gardens.ts'
import { both, box, finish, group, relief } from '../../kit/kit.ts'
import {
  dice,
  fuse,
  hewn,
  painted,
  planting,
  sheet,
  slab,
  softSlab,
  vase,
  type V3,
} from '../../kit/southKit.ts'
import { mix, noise } from './plumet.ts'
import { terraceFloor as floor, westBeds } from './jardinSites.ts'

const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0) =>
  relief(key, make, x, y, z, 1, 1, 1, 0xffffff)

// Pacon's terrace and his fountain for mosaic by Billard and Tétard, seen from the walk: x from
// the middle, z southward from the museum's middle. Measured from plate LXXXIX of the report's
// volume on gardens and the ministry's notice 00158873, whose two cameras were solved together
// on the museum's wall. The air photograph gives the same width of steps and terrace.
function terrace() {
  // Smooth pale slabs. Joints run in from the corners and across before the fountain, and the
  // two side fields are a shade greyer, as the air photograph has them.
  const top = (x: number, z: number) => {
    const across = Math.abs(x),
      reach = (z - 10.2) / 3.4
    const side = across > 3.15 * (1 - reach) + 0.2 && across > 3.15 * reach - 0.4
    return mix(
      side ? 0xdedad0 : 0xe9e5dc,
      0xc6bfb0,
      0.45 * noise(x * 2.3, z * 2.3) + 0.12 * noise(x * 19, z * 19),
    )
  }
  const face = (x: number, y: number, z: number) =>
    mix(0xe2ddd2, 0xaaa294, 0.4 * noise(x * 3 + z, y * 8) + 0.5 * Math.max(0, 1 - y / 0.09))
  const step = (x0: number, x1: number, z0: number, z1: number, h: number) => [
    slab((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h - 0.004, z1 - z0, face),
    sheet(
      Math.round((x1 - x0) * 12),
      Math.round((z1 - z0) * 12),
      (u, v): V3 => [x0 + (x1 - x0) * u, h, z1 + (z0 - z1) * v],
      (x, _y, z) => top(x, z),
    ),
  ]
  const joint = (x0: number, z0: number, x1: number, z1: number) =>
    slab(0, 0, 0, Math.hypot(x1 - x0, z1 - z0), 0.002, 0.007, 0x9b9486)
      .rotateY(-Math.atan2(z1 - z0, x1 - x0))
      .translate((x0 + x1) / 2, floor, (z0 + z1) / 2)
  return fuse(
    ...step(-3.15, 3.15, 10.2, 13.6, floor),
    ...step(-1.58, 1.58, 13.6, 14.17, floor),
    ...step(-1.66, 1.66, 14.17, 14.47, floor / 2),
    joint(-1.55, 11.86, 1.55, 11.86),
    ...both.flatMap((s) => [
      joint(s * 1.55, 11.86, s * 3.15, 13.6),
      joint(s * 1.55, 11.86, s * 3.15, 10.5),
    ]),
    // A low kerb closes the back of the terrace on either side of the wall.
    ...both.map((s) => slab(s * 2.68, floor, 10.29, 0.94, 0.1, 0.16, face)),
  )
}
const limed = (x: number, y: number, z: number) =>
  mix(0xebe7de, 0xc9c2b4, 0.4 * noise(x * 3.1 + z * 2, y * 3.1) + 0.12 * noise(x * 23, y * 23 + z * 9))
// A block of the wall with softened arrises.
const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  softSlab((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, limed, 0.012)
// A wall cast in one piece: its outline seen from the front, from z0 to z1.
const cast = (line: [number, number][], z0: number, z1: number) =>
  painted(
    hewn(new T.Shape(line.map(([x, y]) => new T.Vector2(x, y))), z1 - z0, 0.012).translate(0, 0, z0),
    limed,
  )
const mouth = { half: 0.86, from: 0.46, to: 1.56, back: 0.2, front: 10.86 }
function fountainWall() {
  const { half, from, to, back, front } = mouth
  const face = (x: number, y: number) => mix(0xe6e1d7, 0xbcb4a5, 0.5 * noise(x * 5, y * 5))
  return fuse(
    // The tall frame in the middle, in one piece round the mosaic, and the stepped wings.
    cast(
      [
        [-1.09, floor],
        [-half, floor],
        [-half, to],
        [half, to],
        [half, floor],
        [1.09, floor],
        [1.09, 1.83],
        [-1.09, 1.83],
      ],
      10.42,
      front,
    ),
    slab(0, floor, 10.5, 2 * half, to - floor, 0.12, face),
    cast(
      [
        [1.08, floor],
        [2.2, floor],
        [2.2, 0.84],
        [1.92, 0.84],
        [1.92, 1.18],
        [1.08, 1.18],
      ],
      10.25,
      10.79,
    ),
    cast(
      [
        [-1.08, 1.18],
        [-1.92, 1.18],
        [-1.92, 0.84],
        [-2.2, 0.84],
        [-2.2, floor],
        [-1.08, floor],
      ],
      10.25,
      10.79,
    ),
    // The trough: its lip, two ends and the water that has gathered.
    block(-1.04, 1.04, floor, from + 0.01, front + 0.38, front + 0.44),
    ...both.map((s) =>
      block(
        Math.min(s * 0.88, s * 1.04),
        Math.max(s * 0.88, s * 1.04),
        floor,
        from + 0.03,
        front,
        front + 0.39,
      ),
    ),
    slab(0, floor, front + 0.1, 1.76, 0.02, 0.56, 0x6f736c),
    sheet(
      12,
      3,
      (u, v): V3 => [1.76 * (u - 0.5), from - 0.05, front + 0.38 - (0.38 + back) * v],
      0x5c6a66,
    ),
  )
}
// Six hollow flutes set in small stones, dark in their depth, with pale ridges between them.
// Both pictures are black and white: the tones are theirs, the grey blue and cream are inferred.
function mosaic() {
  const { from, to, back, front } = mouth
  const size = 0.0245,
    flutes = 6,
    wide = 1.56 / flutes,
    roll = dice(1925)
  const around = 14,
    rows = Math.round((to - from + 0.05) / size)
  const p: number[] = [],
    n: number[] = [],
    c: number[] = []
  const tone = new T.Color()
  const at = (t: number): [number, number] => {
    // Across one flute: half of a ridge 6 cm wide on each side of a half ellipse.
    const x = (t - 0.5) * wide,
      half = wide / 2 - 0.03,
      k = Math.max(-1, Math.min(1, x / half))
    return [x, front - back + 0.13 - 0.13 * Math.sqrt(1 - k * k)]
  }
  // One stone on each half ridge, the others round the hollow, closer at its steep sides.
  const across = (i: number) => {
    if (!i || i === around) return i / around
    const ridge = 0.03 / wide
    return ridge + (1 - 2 * ridge) * (0.5 - 0.5 * Math.cos((Math.PI * (i - 1)) / (around - 2)))
  }
  for (let f = 0; f < flutes; f++)
    for (let i = 0; i < around; i++) {
      const a = across(i),
        b = across(i + 1)
      const [ax, az] = at(a),
        [bx, bz] = at(b),
        l = Math.hypot(bx - ax, bz - az),
        gap = Math.min(0.12, 0.0016 / l)
      const middle = (f - (flutes - 1) / 2) * wide,
        edge = Math.abs((a + b) / 2 - 0.5) * 2
      const nx = -(bz - az) / l,
        nz = (bx - ax) / l
      // The mortar lies 4 mm behind the stones, as one strip.
      const strip: [number, number, number][] = [
        [middle + ax - nx * 0.004, from - 0.05, az - nz * 0.004],
        [middle + bx - nx * 0.004, from - 0.05, bz - nz * 0.004],
        [middle + bx - nx * 0.004, to + 0.005, bz - nz * 0.004],
        [middle + ax - nx * 0.004, to + 0.005, az - nz * 0.004],
      ]
      tone.setHex(0x9d998c)
      for (const k of [0, 1, 2, 0, 2, 3]) {
        p.push(...strip[k])
        n.push(nx * 127, 0, nz * 127, 0)
        c.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
      }
      for (let j = 0; j < rows; j++) {
        const y0 = from - 0.05 + j * size + 0.0008,
          y1 = Math.min(to + 0.005, y0 + size - 0.0016)
        tone.setHex(
          mix(
            i % (around - 1) ? mix(0x93a3a8, 0xc3cac3, edge ** 3) : 0xeee5cd,
            i % (around - 1) ? 0x5d7078 : 0xc9bd9c,
            0.5 * roll(),
          ),
        )
        // No two stones lie quite in one plane, so they catch the light unevenly.
        const lx = nx + 0.16 * (roll() - 0.5),
          ly = 0.16 * (roll() - 0.5)
        const x0 = middle + ax + (bx - ax) * gap,
          x1 = middle + bx - (bx - ax) * gap,
          z0 = az + (bz - az) * gap,
          z1 = bz - (bz - az) * gap
        for (const [x, y, z] of [
          [x0, y0, z0],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y0, z0],
          [x1, y1, z1],
          [x0, y1, z0],
        ]) {
          p.push(x, y, z)
          n.push(lx * 118, ly * 118, nz * 118, 0)
          c.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
        }
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('normal', new T.BufferAttribute(new Int8Array(n), 4, true))
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c), 4, true))
  return fuse(g)
}
// A long low seat of stone on a foot that stands back.
const seat = () =>
  fuse(
    slab(0, floor, 12.93, 0.47, 0.06, 1.1, 0x8f887a),
    block(-0.295, 0.295, floor + 0.05, 0.68, 12.32, 13.54),
  )
// A square tub with its corners cut and grooved, on a round foot.
function tub() {
  const half = 0.305,
    cut = 0.055,
    top = 0.52
  const paint = (x: number, y: number, z: number) =>
    mix(0xe8e3d8, 0xbdb4a2, 0.35 * noise(x * 6 + z * 5, y * 6) + 0.45 * Math.max(0, 1 - y / 0.12))
  const line = (h: number, c: number): [number, number][] =>
    (
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ] as const
    ).flatMap(([a, b]) => {
      const one: [number, number] = [a * h, b * (h - c)],
        two: [number, number] = [a * (h - c), b * h]
      return a * b > 0 ? [one, two] : [two, one]
    })
  const solidOf = (h: number, c: number, y: number, tall: number, hole = 0) => {
    const shape = new T.Shape(line(h, c).map(([x, z]) => new T.Vector2(x, -z)))
    if (hole) shape.holes.push(new T.Path(line(hole, c).map(([x, z]) => new T.Vector2(x, -z))))
    return painted(
      new T.ExtrudeGeometry(shape, { depth: tall, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, y, 0),
      paint,
    )
  }
  return fuse(
    painted(new T.CylinderGeometry(0.4, 0.41, 0.045, 40).translate(0, 0.022, 0), paint),
    solidOf(half, cut, 0.04, top - 0.04, half - 0.05),
    // Two raised lines run down beside each corner.
    ...[0, 1, 2, 3].flatMap((k) =>
      both.map((s) =>
        slab(s * (half - cut - 0.022), 0.04, half + 0.002, 0.014, top - 0.075, 0.012, paint).rotateY(
          (k * Math.PI) / 2,
        ),
      ),
    ),
    slab(0, top - 0.07, 0, 2 * half - 0.09, 0.02, 2 * half - 0.09, (x, _y, z) =>
      mix(0x3f3429, 0x5b4c3b, noise(x * 11, z * 11)),
    ),
  )
}

// Turf with a rounded tip beside the steps, out to the gravel. One side; x is mirrored.
const turf: [number, number][] = [
  [3.17, 9.9],
  [3.17, 13.62],
  [1.72, 13.62],
  [1.72, 14.5],
  [1.5, 15.2],
  [1.62, 15.9],
  [2.05, 16.35],
  [2.7, 16.5],
  [8.1, 16.5],
  [8.1, 12.95],
  [5.7, 9.9],
]
// Low roses in loose masses: middle, reach along and across the walk, height. The two before the
// seats are in both pictures, the others behind and beyond them on plate LXXXIX.
const masses: [number, number, number, number, number][] = [
  [2.62, 14.75, 0.8, 0.5, 0.62],
  [4.35, 13.2, 0.75, 0.75, 0.8],
  [4.1, 11.4, 0.7, 0.8, 0.95],
  [4.9, 15.0, 0.9, 0.6, 0.6],
]
// Loose bushes with small flowers, and upright shoots among them. The colour is inferred.
function roses(side: number) {
  for (const [kind, grown, many, size] of [
    ['spray', 0.72, 13, 0.66],
    ['caneRose', 1.1, 16, 0.7],
  ] as const) {
    const r = dice(side * 31 + 890 + many)
    const plants: Seedling[] = []
    for (const [mx, mz, w, d, tall] of masses) {
      const count = Math.round(w * d * Math.PI * many * 0.6)
      for (let i = 0; i < count; i++) {
        const t = Math.sqrt((i + 0.5) / count),
          a = i * 2.39996 + 0.5 * r()
        const x = Math.sin(a) * t,
          z = Math.cos(a) * t
        plants.push({
          x: side * (mx + x * w),
          y: 0.03,
          z: mz + z * d,
          size: size * (0.85 + 0.35 * r()),
          height: (tall / grown) * (1.05 - 0.35 * t * t) * (0.8 + 0.4 * r()),
          turn: 6.3 * r(),
          tilt: new T.Vector3(
            side * 0.2 * x + 0.2 * (r() - 0.5),
            1,
            0.2 * z + 0.2 * (r() - 0.5),
          ).normalize(),
          colour: [0xdf8f98, 0xd6737f, 0xe9b3b0][Math.floor(3 * r())],
          shade: 0.15 * r(),
        })
      }
    }
    grow(kind, plants)
  }
}

// White glazed bowl on the head of a post.
const bowl = () =>
  vase(
    [
      [0.05, 0],
      [0.06, 0.04],
      [0.12, 0.1],
      [0.14, 0.2],
      [0.125, 0.22],
      [0.09, 0.14],
      [0, 0.12],
    ],
    12,
    0xf0efeb,
  )

// Pacon's rose garden. The left half repeats the right, as the front view shows.
function roseGarden() {
  finish('stone', () => whole('pacon-terrace', terrace))
  finish('plaster', () => {
    whole('pacon-wall', fountainWall)
    for (const s of both) {
      whole('pacon-seat', seat, s * 2.585)
      whole('pacon-tub', tub, s * 3.3, 0, 16.2)
    }
  })
  whole('pacon-mosaic', mosaic)
  // A hedge under the museum's name, shaggy on top, and a lower one on both sides.
  planting('box', 0, 0, 9.55, 5, 1.98, 0.8)
  thicket('privetSprig', [-2.45, 9.55], [2.45, 9.55], 70, {
    y: 1.9,
    size: 0.8,
    depth: 0.55,
    uneven: 0.35,
    shade: 0.1,
  })
  for (const s of both) {
    const line = turf.map(([x, z]): [number, number] => [s * x, z])
    grassPlot('pacon-turf' + s, s > 0 ? line : line.reverse(), () => 0.05)
    planting('box', s * 3.75, 0, 9.35, 2.5, 1.6, 0.8)
    group(s * 6.0, 0, 10.35, s * 50, () => planting('box', 0, 0, 0, 2.4, 1.28, 0.7))
    sapling(s * 4.9, 8.95, 3.45, 1.15)
    conifer(s * 1.93, 14.1, 0.19, 1.55, 0.03)
    planting('ball', s * 3.3, 0.5, 16.2, 0.74, 0.68, 0.74)
    roses(s)
  }
}
export function museumGarden() {
  group(-26, 0, 432.1, 0, roseGarden)
  // Toward the gallery loose shrubs, by the air photograph.
  thicket('privet', [-33.1, 444.4], [-33.1, 447.3], 11, { size: 1.5, depth: 0.7, shade: 0.12 })
  // Toward the avenue a clipped hedge, then climbers on brown posts that
  // carry white bowls. A45504S.
  planting('box', -19.3, 0, 443.8, 0.95, 1.46, 3.7)
  thicket('privet', [-21.4, 447.6], [-18.8, 448.0], 18, { size: 1.7, depth: 0.5, shade: 0.45 })
  for (const [i, u] of [-22.05, -20.04, -18.06].entries()) {
    const v = 448.45 + 0.07 * i
    finish('timber', () => box(u, 0, v, 0.13, 2.3, 0.13, 0x4e2c22))
    whole('jardin-bowl', bowl, u, 2.3, v)
    rosePier(u, 0.05, v, 0.2, 0.2, i + 2, 0.95)
  }
  // Three beds across the walk before the review.
  for (const [i, { x0, x1, z0, z1 }] of westBeds.entries()) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0
    lawn(x, z, w, d, 0.05)
    for (const [a, b] of [
      [
        [x0, z0],
        [x1, z0],
      ],
      [
        [x1, z0],
        [x1, z1],
      ],
      [
        [x1, z1],
        [x0, z1],
      ],
      [
        [x0, z1],
        [x0, z0],
      ],
    ] as [[number, number], [number, number]][])
      boxEdge(a, b, 0.04, dice(i * 7 + a[0] + b[1]))
    if (i === 1) {
      // Two small balls stand by the walk, one on either side of the fountain's axis (00158873).
      for (const s of both) planting('ball', x + 0.1 + s * 1.6, 0.03, 453.1, 0.42, 0.4, 0.42)
      continue
    }
    // Tall shrubs keep to the west side. A45504S looks over the third bed.
    const s = -1
    thicket('privet', [x + s * (w / 2 - 0.7), z0 + 0.5], [x + s * (w / 2 - 0.7), z1 - 0.5], 17, {
      size: 1.9,
      depth: 0.9,
      shade: 0.12,
    })
    planting('ball', x - s * (w / 2 - 0.85), 0, z0 + 0.95, 0.9, 0.9, 0.9)
  }
}

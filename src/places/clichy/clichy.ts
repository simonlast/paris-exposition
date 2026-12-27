import { court, seated } from './clichyCourt.ts'
import {
  BufferGeometry,
  Float32BufferAttribute,
  ExtrudeGeometry,
  Shape,
  Vector2,
  Vector3,
  BoxGeometry,
  Color,
  SplineCurve,
} from 'three'
import { beam, both, box, drum, flagstone, group, relief } from '../../kit/kit.ts'
import { hangPane } from '../bridge/shops/shopPanes.ts'
import { dice, ease, fuse, painted, sheet, type V3 } from '../../kit/southKit.ts'
import {
  beds,
  bows,
  courtFloor,
  depth,
  fall,
  figure,
  floorAt,
  gallery,
  jar,
  pylons,
  terrace,
  turn,
  width,
} from './clichySites.ts'
import { grow, thicket, type Species } from '../../plants/bedding.ts'
import { mound, sward } from '../../plants/gardens.ts'
import { clichySign, type ClichyFace } from '../../kit/signs/clichy.ts'
import { inscribe } from '../../kit/signs/relief.ts'
import { turned } from '../../kit/turned.ts'

const plaster = 0xf5f2ec,
  edge = 0xf8f5ef,
  base = 0xcfcbc0,
  lead = 0x55504b,
  // Slate blue paint. The film deepens dark tones, so this is lighter than the plate shows it.
  ink = 0x666a7c,
  bronze = 0x5d5450,
  lip = 0x85868a,
  // Feet go down past the lower court.
  deep = -0.4,
  tread = 0xdcd9d1,
  sill = 0.816,
  head = 3.4,
  // Under side of the lowest metal lip.
  rim = 4.92
// The three oblique views share the same chamfer. Preserve it on the
// sill and all the stepped cornices. The aerial shows it again at the
// north-west corner and square corners on the river road.
const cx = width / 2,
  cz = turn - depth / 2
const perimeter = [
  [0, -3.02],
  [0, 0],
  [turn, turn],
  [width, turn],
  [width, turn - depth],
  [turn, turn - depth],
  [0, 2 * turn - depth],
]
// One smooth quarter round, swept along the same outline as every course.
function cove() {
  const parts: BufferGeometry[] = []
  perimeter.forEach(([ax, az], i) => {
    const [bx, bz] = perimeter[(i + 1) % perimeter.length]
    parts.push(
      sheet(
        1,
        14,
        (u, v) => {
          const a = (v * Math.PI) / 2,
            out = v < 1 ? 0.012 + 0.1 * (1 - Math.cos(a)) : 0.112
          const px = ax + (bx - ax) * u - cx,
            pz = az + (bz - az) * u - cz
          return [px * (1 + out / cx), 0.12 * Math.sin(a), pz * (1 + out / (depth / 2))]
        },
        0xffffff,
      ),
    )
  })
  return fuse(...parts)
}
function course(y: number, h: number, out: number, c: number) {
  relief(
    'clichy-shell',
    () => {
      const s = new Shape(perimeter.map(([x, z]) => new Vector2(x - cx, cz - z)))
      return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2)
    },
    cx,
    y,
    cz,
    1 + out / cx,
    h,
    1 + out / (depth / 2),
    c,
  )
}
function lettering(face: ClichyFace, x: number, y: number, z: number, bearing = 0) {
  inscribe('clichy-' + face, clichySign(face), x, y, z, ink, bearing)
}
// The windows are read from A45499S and A45568S. Behind dark glass with one
// thin bar stand few things: at the corner a dark cloth sewn all over with
// ringed rosettes, spread over a stand under an open white lozenge, and in the
// long window a tall pleated length of stuff with a small card. What the other
// windows held cannot be made out, so they repeat the pleats.
type Spread = (u: number, v: number, out?: number) => V3
const spread: Spread = (u, v, out = 0) => {
  const half = (0.92 - 0.26 * v) * (v < 0.7 ? 1 : Math.sqrt(1 - 0.985 * ((v - 0.7) / 0.3) ** 2))
  const a = 2 * u - 1,
    folds = (1 - v) * (0.014 * Math.sin(a * 17) + 0.02 * Math.sin(a * 7.3 + 1))
  // The lower corners are rounded and the hem hangs a little uneven.
  const hem = 0.06 + 0.16 * Math.max(0, Math.abs(a) - 0.72) ** 1.5
  return [a * half, hem + v * (1.56 - hem), 0.05 - 0.12 * a * a - 0.05 * v + folds + out]
}
function rosetteCloth() {
  const cloth = 0x10121b
  const parts = [sheet(40, 26, (u, v) => spread(u, v), cloth)]
  const roll = dice(45499)
  const placed: V3[] = []
  // A flat ring laid on the cloth.
  const ring = (u: number, v: number, r: number, wide: number, colour: number) => {
    const n = 18
    parts.push(
      sheet(
        n,
        1,
        (t, k) => {
          const a = -t * Math.PI * 2,
            // Hand-sewn cord: no ring is quite round.
            q =
              r * (1 + 0.07 * Math.sin(2 * a + 40 * u) + 0.05 * Math.sin(3 * a + 70 * v)) -
              (1 - k) * wide
          return spread(u + (Math.cos(a) * q) / 1.7, v + (Math.sin(a) * q) / 1.5, 0.004)
        },
        colour,
      ),
    )
  }
  for (let i = 0; i < 9000 && placed.length < 120; i++) {
    const u = 0.07 + 0.86 * roll(),
      v = 0.05 + 0.84 * roll(),
      r = 0.034 + 0.085 * roll() ** 1.3
    // They crowd each other, and smaller ones ride over the rims of larger ones.
    if (
      placed.some(
        ([a, b, q]) => Math.hypot((a - u) * 1.7, (b - v) * 1.5) < Math.max(q, r) + 0.35 * Math.min(q, r),
      )
    )
      continue
    placed.push([u, v, r])
    const tone = [0x82858f, 0x62656f, 0x8c8478][placed.length % 3]
    for (const k of r > 0.055 ? [1, 0.78, 0.54, 0.3] : [1, 0.6])
      ring(u, v, r * k, k === 1 ? 0.013 : 0.009, tone)
    ring(u, v, r * 0.14, r * 0.14, tone)
  }
  // The broad pale border. At the lower right corner it is turned in, and cuts
  // across the rings. A45499S.
  for (const [a, b] of [
    [0.006, 0.05],
    [0.95, 0.994],
  ])
    parts.push(sheet(2, 26, (u, v) => spread(a + (b - a) * u, v, 0.006), 0x6e717c))
  const turnedIn = (u: number, v: number, w: number) =>
    spread(0.72 + 0.23 * v + 0.05 * u * w, 0.02 + 0.2 * v - 0.03 * u * w, 0.012)
  parts.push(sheet(2, 8, (u, v) => turnedIn(1 - u, v, 1), 0x767983))
  return fuse(...parts)
}
// Gathers of uneven depth and spacing.
const fold = (u: number) =>
  0.034 *
  (0.55 + 0.45 * Math.sin(u * 13 + 2)) *
  Math.sin(u * 92 + 3.1 * Math.sin(u * 9) + 1.4 * Math.sin(u * 23))
function pleated() {
  return sheet(
    112,
    3,
    (u, v) => [
      (u - 0.5) * (1 + 0.03 * Math.sin(3 * v)),
      v,
      fold(u + 0.006 * Math.sin(5 * v)) + 0.03 * Math.sin(u * 11) * (1 - 0.6 * v),
    ],
    (x) => (fold(x + 0.5) > 0.006 ? 0x332e36 : 0x17151b),
  )
}
function lozenge(x: number, y: number, z: number) {
  const at: [number, number][] = [
    [0, 0.6],
    [0.2, 0.38],
    [0, 0],
    [-0.2, 0.38],
  ]
  relief(
    'clichy-lozenge',
    () => {
      const g = new BufferGeometry()
      g.setAttribute(
        'position',
        new Float32BufferAttribute(
          at.flatMap(([a, b]) => [a, b, 0]),
          3,
        ),
      )
      g.setIndex([0, 3, 2, 0, 2, 1])
      return painted(g, 0x8b929a)
    },
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
  )
  at.forEach(([a, b], i) => {
    const [c, d] = at[(i + 1) % 4]
    beam(x + a, y + b, z + 0.006, x + c, y + d, z + 0.006, 0.012, 0.012, 0x9da2a6)
  })
  beam(x, y, z + 0.008, x, y + 0.6, z + 0.008, 0.01, 0.01, lead)
  beam(x - 0.2, y + 0.38, z + 0.008, x + 0.2, y + 0.38, z + 0.008, 0.01, 0.01, lead)
}
// Each window is two panes that meet in a flat point towards the court. In A45499S the pane
// to the right of the bar in the cut corner mirrors the nude on the lawn, 36.22, 205.27. So it
// turns 24 degrees from the wall, and a degree less loses her behind the reveal. The sunlit
// ledge before the glass in the same plate, and the bent sill, show the point as well.
const point = -0.07,
  ends = -0.64,
  behind = -1.2
// Dull dark linings that close in behind the glass, as the windows meet at the cut corners.
function showroom(half: number, bar: number) {
  const narrow = half - 0.29,
    dark = 0x0a0a0e
  const front = (u: number) =>
    [
      [-half, ends],
      [bar, point],
      [half, ends],
    ][Math.round(u * 2)]
  const wall = (x: number, z: number, X: number, Z: number) =>
    sheet(1, 1, (u, v) => [x + (X - x) * u, v * (head - sill), z + (Z - z) * u], dark)
  const level = (y: number, up: boolean, colour: number) =>
    sheet(
      2,
      1,
      (u, v) => {
        const [x, z] = front(u),
          far = -narrow + 2 * narrow * u
        return [x + (far - x) * v, y, z + (behind - z) * v]
      },
      colour,
      !up,
    )
  return fuse(
    wall(-half, ends, -narrow, behind),
    wall(-narrow, behind, narrow, behind),
    wall(narrow, behind, half, ends),
    level(0.012, true, 0x2b2826),
    level(head - sill - 0.002, false, dark),
  )
}
function showcase(w: number, i: number) {
  const open = w - 0.47,
    half = open / 2,
    high = head - sill,
    bar = i === 1 ? -0.02 : 0.13
  relief(
    `clichy-showroom ${w.toFixed(2)} ${bar}`,
    () => showroom(half, bar),
    0,
    sill,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  for (const s of both) {
    // Deep white reveals.
    flush(s * (w / 2 - 0.118), -0.34, 0.242, 0.68)
    box(s * (half - 0.014), sill, ends, 0.028, high, 0.045, lead)
    // The arms of the rolled awning hang down either side.
    const x = s * (half + 0.07)
    beam(x, head - 0.02, 0.035, x + 0.02 * s, head - 1.04, 0.05, 0.012, 0.012, ink)
    // A cord with a wooden toggle hangs from the left one. A45499S.
    if (s < 0) {
      beam(x - 0.02, head - 1.04, 0.05, x - 0.045, sill + 0.14, 0.02, 0.004, 0.004, ink)
      drum(x - 0.037, sill + 0.34, 0.03, 0.017, 0.055, ink, 8)
    }
    // One pane, from the bar to the reveal, in its own frame.
    const long = s * half - bar,
      wide = Math.hypot(long, ends - point),
      turned = (Math.atan2(point - ends, Math.abs(long)) * 180) / Math.PI
    group(bar + long / 2, 0, (point + ends) / 2, -s * turned, () => {
      for (const y of [sill, head - 0.032]) box(0, y, 0, wide, 0.032, 0.04, lead)
      hangPane(0, (sill + head) / 2, 0.012, wide - 0.05, high - 0.06)
    })
  }
  box(0, head - 0.045, 0.03, open + 0.24, 0.03, 0.035, 0x4b4640)
  box(bar, sill, point, 0.028, high, 0.03, 0x6d665c)
  if (i === 1) {
    relief('clichy-cloth', rosetteCloth, 0.13, sill + 0.012, -0.62, 1.02, 1.02, 1, 0xa09ea2)
    lozenge(0.19, sill + 1.75, -0.55)
    return
  }
  const at = i === 2 ? 0.42 : i === 0 ? -0.35 : 0.2
  relief('clichy-pleats', pleated, at, sill + 0.012, -0.76, 1.09, 1.83, 1, 0xffffff)
  box(at, sill + 1.83, -0.76, 1.14, 0.02, 0.05, 0x6b6156)
  // The long window holds a second, lower length to the left. A45499S.
  if (i === 2) relief('clichy-pleats', pleated, -0.67, sill + 0.012, -0.76, 0.78, 1.12, 0.8, 0xffffff)
  if (i === 2) box(at + 0.43, sill + 1.63, -0.68, 0.18, 0.08, 0.006, 0x8f8d86)
}
// Only a stand-in until the shop windows' own mirrors take the panes over.
function vase() {
  // A full shoulder over a narrow foot, drawn as one curve. A45499S.
  const body: [r: number, y: number][] = [
    [0.27, 0],
    [0.345, 0.05],
    [0.43, 0.155],
    [0.485, 0.29],
    [0.5, 0.41],
    [0.488, 0.54],
    [0.45, 0.67],
    [0.392, 0.79],
    [0.338, 0.885],
    [0.33, 0.93],
  ]
  const curve = new SplineCurve(body.map(([r, y]) => new Vector2(r, y)))
  return turned(
    'Clichy vase',
    [
      [0, 0],
      ...curve.getPoints(26).map(({ x, y }): [number, number] => [x, y]),
      [0.366, 0.952],
      [0.378, 0.968],
      [0.378, 0.99],
      [0.366, 1],
      [0.286, 1],
      [0.262, 0.92],
      [0, 0.87],
    ],
    48,
  )
}
// Two gilded fins stand one behind the other, each under a crystal of leaded
// glass. A white blade wall carries the taller one back over the roof. The
// gilding is flat and weathered into long dark runs: A45499S, and nearly clean
// in A45568S. Their western corners are cut: A45499S, A45568S and A45590 all
// show a lighter face a third as wide as the whole beside the southern one. In A45571X the open finial is square-shouldered with two clipped
// upper corners.
const fins = { x: -0.05, wide: 0.82, deep: 0.8, cut: 0.28, tall: 7, low: 6.8, gap: 3 }
// Smooth noise on a square lattice.
function drift(x: number, y: number) {
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return n - Math.floor(n)
  }
  const i = Math.floor(x),
    j = Math.floor(y),
    a = ease(0, 1, x - i),
    b = ease(0, 1, y - j)
  const low = hash(i, j) * (1 - a) + hash(i + 1, j) * a,
    top = hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a
  return low * (1 - b) + top * b
}
// Leaf over a dark ground, rubbed through in short upright strokes. They are
// thickest above a seam at 45% of the height, and the shaft below is a warmer
// ochre, almost whole. Read from A45499S.
function gilded(high: number, wear: number) {
  const { wide, deep, cut } = fins
  const gold = new Color(0xa39470),
    pale = new Color(0xb6ab8a),
    worn = new Color(0x3b342c),
    earth = new Color(0xa08855),
    tone = new Color()
  const seam = 0.45 * high
  const paint = (x: number, y: number, z: number) => {
    const s = x + 1.31 * z + (Math.abs(z) > deep / 2 - 0.001 ? 0 : 7)
    const upper = ease(seam - 0.04, seam + 0.04, y + 0.05 * Math.sin(s * 9))
    tone.copy(gold).lerp(pale, (0.35 + 0.45 * wear) * ease(0.4, 0.85, drift(s * 7, y * 2.6)))
    tone.lerp(earth, (0.4 + 0.6 * wear) * (1 - upper) * (0.35 + 0.4 * drift(s * 3, y * 0.6)))
    // Three sizes of stroke, each broken along its length.
    // They wander and are no longer than a forearm, or the gilding reads as wood.
    const lean = s + 0.05 * drift(s * 6, y * 2.2) + 0.012 * Math.sin(y * 11 + s * 5)
    const strokes = Math.max(
      ease(0.52, 0.68, drift(lean * 40, y * 4.2)),
      ease(0.56, 0.72, drift(lean * 23 + 40, y * 2.6)),
      0.7 * ease(0.5, 0.75, drift(s * 46 + 9, y * 11)),
    )
    const rubbed = 0.6 + 0.4 * drift(s * 1.9 + 5, y * 0.9)
    tone.lerp(worn, wear * strokes * rubbed * (0.18 + 0.67 * upper))
    // Rain and hands have dulled the foot, and the seam shows as a dark line.
    tone.lerp(worn, 0.35 * ease(0.5, 0, y) + 0.4 * ease(0.025, 0, Math.abs(y - seam)))
    return tone.getHex()
  }
  const X = wide / 2,
    Z = deep / 2
  const plan = [
    [cut - X, Z],
    [X, Z],
    [X, -Z],
    [cut - X, -Z],
    [-X, cut - Z],
    [-X, Z - cut],
  ]
  return fuse(
    ...plan.map(([ax, az], i) => {
      const [bx, bz] = plan[(i + 1) % plan.length]
      const across = Math.round(96 * Math.hypot(bx - ax, bz - az))
      return sheet(
        across,
        Math.round(high * 19),
        (u, v) => [ax + (bx - ax) * u, v * high, az + (bz - az) * u],
        paint,
      )
    }),
  )
}
function fin(z: number, high: number, wear: number) {
  const { x, wide, deep, cut } = fins
  relief('clichy-fin-' + high + wear, () => gilded(high, wear), x, 0, z, 1, 1, 1, 0xffffff)
  relief(
    'clichy-fin-cap',
    () => {
      const X = wide / 2 + 0.015,
        Z = deep / 2 + 0.015
      const plan = [
        [cut - X, Z],
        [X, Z],
        [X, -Z],
        [cut - X, -Z],
        [-X, cut - Z],
        [-X, Z - cut],
      ]
      return new ExtrudeGeometry(new Shape(plan.map(([a, b]) => new Vector2(a, -b))), {
        depth: 0.04,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2)
    },
    x,
    high,
    z,
    1,
    1,
    1,
    0x6f5f48,
  )
  crystal(x - 0.1, high + 0.04, z)
}
// Pale panes in thin leads. Six five-sided panes stand round the foot, twelve
// tall ones rise from their points and hollows, and six diamonds close the
// head. A45499S shows every lead.
function crystal(x: number, y: number, z: number) {
  const r = 0.265,
    top = 1.09
  // Even corners are the edges of the prism, odd ones lie between them.
  const at = (k: number, h: number): V3 => {
    const a = (k * Math.PI) / 6,
      q = k % 2 ? r * 0.965 : r
    return [q * Math.cos(a), h, q * Math.sin(a)]
  }
  const low = (k: number) => at(k, k % 2 ? 0.29 : 0.225),
    high = (k: number) => at(k, k % 2 ? 0.945 : 0.855)
  const hub = (k: number): V3 => [
    0.045 * Math.cos((k * Math.PI) / 6),
    top,
    0.045 * Math.sin((k * Math.PI) / 6),
  ]
  relief(
    'clichy-crystal',
    () => {
      const parts: BufferGeometry[] = []
      const pane = (colour: number, ...p: V3[]) => {
        const g = new BufferGeometry()
        const fan = p.slice(2).flatMap((q, i) => [...p[0], ...q, ...p[i + 1]])
        g.setAttribute('position', new Float32BufferAttribute(fan, 3))
        g.computeVertexNormals()
        parts.push(painted(g, colour))
      }
      const tones = [0xc3ced2, 0xd9dfdd, 0xb4c1c7, 0xcdd6d6, 0xdfe3df]
      for (let k = 0; k < 12; k++) {
        pane(tones[(k * 3) % 5], low(k), low(k + 1), high(k + 1), high(k))
        if (k % 2) continue
        pane(tones[(k + 1) % 5], at(k, 0), at(k + 2, 0), low(k + 2), low(k + 1), low(k))
        pane(tones[(k + 3) % 5], high(k), high(k + 1), hub(k + 1), hub(k + 11), high(k + 11))
      }
      const glass = fuse(...parts)
      glass.name = 'glazed crystal'
      return glass
    },
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
  )
  const came = (a: V3, b: V3, t = 0.012) =>
    beam(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2], t, t, lead)
  for (let k = 0; k < 12; k++) {
    came(low(k), low(k + 1))
    came(low(k), high(k), k % 2 ? 0.013 : 0.01)
    came(high(k), high(k + 1))
    if (k % 2) came(high(k), hub(k))
    else {
      came(at(k, 0), low(k), 0.014)
      came(at(k, 0.01), at(k + 2, 0.01), 0.02)
    }
  }
}
// Bent rods in the screen draw a fountain between saplings, over a rail with
// stems below it. Traced from A45571X laid flat on the four clipped corners.
// Metres as that plate shows them, from the middle and up from the foot.
const screenRods = [
  [
    [-0.52, 1.5],
    [-0.47, 1.58],
    [-0.4, 1.72],
    [-0.33, 1.83],
    [-0.2, 1.93],
    [-0.06, 1.88],
    [0.02, 1.92],
    [0.15, 1.85],
    [0.25, 1.74],
    [0.33, 1.66],
    [0.4, 1.6],
    [0.55, 1.61],
  ],
  [
    [-0.74, 1.56],
    [-0.68, 1.48],
    [-0.6, 1.46],
    [-0.57, 1.35],
    [-0.58, 1.2],
    [-0.56, 1.1],
    [-0.6, 0.95],
    [-0.6, 0.75],
    [-0.6, 0.58],
  ],
  [
    [-0.57, 1.31],
    [-0.68, 1.34],
    [-0.77, 1.29],
  ],
  [
    [-0.58, 1.25],
    [-0.67, 1.24],
    [-0.76, 1.23],
  ],
  [
    [-0.6, 0.83],
    [-0.53, 0.87],
    [-0.49, 1],
  ],
  [
    [-0.47, 0.57],
    [-0.47, 0.7],
  ],
  [
    [-0.46, 1.32],
    [-0.4, 1.38],
    [-0.3, 1.41],
    [-0.24, 1.36],
    [-0.24, 1.15],
    [-0.21, 1],
    [-0.24, 0.85],
    [-0.23, 0.72],
    [-0.28, 0.55],
  ],
  [
    [-0.1, 1.86],
    [-0.1, 1.65],
    [-0.04, 1.5],
    [0, 1.4],
    [0, 1.28],
    [0.05, 1.12],
    [0.1, 0.9],
    [0.15, 0.75],
    [0.17, 0.58],
    [0.3, 0.55],
    [0.42, 0.58],
    [0.44, 0.72],
    [0.42, 0.95],
    [0.4, 1.1],
    [0.38, 1.28],
    [0.3, 1.35],
    [0.2, 1.5],
  ],
  [
    [-0.21, 1],
    [-0.12, 0.87],
    [0, 0.78],
    [0.12, 0.82],
  ],
  [
    [-0.24, 0.72],
    [-0.1, 0.69],
    [0.16, 0.7],
  ],
  [
    [0.4, 1.02],
    [0.47, 1],
    [0.53, 0.95],
    [0.6, 0.82],
    [0.72, 0.82],
    [0.79, 0.76],
    [0.82, 0.58],
  ],
  [
    [0.5, 1.26],
    [0.54, 1.36],
    [0.62, 1.4],
    [0.7, 1.4],
    [0.73, 1.2],
    [0.76, 1.05],
    [0.77, 0.81],
  ],
  [
    [0.6, 1.41],
    [0.66, 1.5],
    [0.7, 1.52],
  ],
  [
    [-0.74, 0],
    [-0.7, 0.3],
    [-0.62, 0.42],
    [-0.5, 0.38],
    [-0.42, 0.2],
    [-0.4, 0],
  ],
  [
    [-0.33, 0.35],
    [-0.33, 0.1],
    [-0.28, 0],
  ],
  [
    [-0.55, 0.1],
    [-0.4, 0.12],
    [-0.33, 0.2],
  ],
  [
    [0.08, 0.3],
    [0.08, 0.1],
    [0.13, 0],
  ],
  [
    [0.26, 0.36],
    [0.28, 0.2],
    [0.3, 0],
  ],
  [
    [0.6, 0.35],
    [0.62, 0.15],
    [0.66, 0],
  ],
  [
    [0.88, 0.35],
    [0.95, 0.2],
    [0.97, 0],
  ],
].map((line) =>
  line.map(([u, y]): [number, number] => {
    // What perspective the four corners left: wider and tilted toward the foot.
    const low = 0.1 * (1.5 - y)
    return [-u / (1 + low), Math.max(0, y + (y > 0 && y < 1.5 ? low * u : 0))]
  }),
)
function mast(turn: number, pylon: number, wear: number) {
  const { x, tall, low, gap } = fins
  group(0, 0, pylon, 0, () => {
    fin(0, tall, wear)
    fin(-gap, low, wear)
    // The blade wall, and the wire that steadies the finial.
    box(2.1, head, 0, 3.4, tall - head - 0.06, 0.42, plaster)
    box(2.1, tall - 0.06, 0, 3.46, 0.05, 0.5, edge)
    box(-0.55, deep, -gap / 2 + 0.05, 1.3, sill - 0.05 - deep, gap + 1.75, plaster)
    box(-0.55, sill - 0.05, -gap / 2 + 0.05, 1.36, 0.05, gap + 1.81, edge)
    // Beside the crystal stands an open screen of two bent tubes with clipped
    // upper corners, 2 m each way. Seen from its side in A45590 and A45568S, and
    // nearly full in A45571X.
    const rod = (line: [number, number][], t: number, tone = 0xa9a493) => {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]]
        beam(0, a[1], a[0], 0, b[1], b[0], t, t, tone)
      }
    }
    const outline = (r: number): [number, number][] => {
      const w = 1 - r,
        top = 2.1 - r,
        cut = 0.41 * r
      return [
        [-w, 0],
        [-w, 1.55 - cut],
        [-w + 0.5 - cut, top],
        [w - 0.5 + cut, top],
        [w, 1.55 - cut],
        [w, 0],
      ]
    }
    group(x - 0.03, tall, 0, turn, () => {
      rod(outline(0), 0.028)
      rod(outline(0.15), 0.022)
      rod(
        [
          [-0.85, 0.52],
          [0.85, 0.52],
        ],
        0.018,
      )
      for (const line of screenRods) rod(line, 0.012, bronze)
    })
    beam(x + 0.1, tall + 0.95, 0, 3.7, tall, 0, 0.02, 0.02, lead)
  })
}
// The outline moved in by the same distance on every side.
function inset(by: number) {
  const line = perimeter.slice(1).map(([x, z], i, all) => {
    const [X, Z] = all[(i + 1) % all.length],
      long = Math.hypot(X - x, Z - z)
    return {
      x: x + (by * (Z - z)) / long,
      z: z - (by * (X - x)) / long,
      u: (X - x) / long,
      v: (Z - z) / long,
    }
  })
  return line.map((b, i) => {
    const a = line[(i + line.length - 1) % line.length]
    const t = ((b.x - a.x) * b.v - (b.z - a.z) * b.u) / (a.u * b.v - a.v * b.u)
    return [a.x + a.u * t, a.z + a.v * t]
  })
}
// One upper step of the roof, `by` back from the front, under its metal lip.
function step(y: number, high: number, by: number, thin: number) {
  const slabOf = (name: string, ring: number[][], from: number, h: number, colour: number) =>
    relief(
      name + by,
      () =>
        new ExtrudeGeometry(new Shape(ring.map(([x, z]) => new Vector2(x, -z))), {
          depth: 1,
          bevelEnabled: false,
        }).rotateX(-Math.PI / 2),
      0,
      from,
      0,
      1,
      h,
      1,
      colour,
    )
  slabOf('clichy-step', inset(by), y, high, plaster)
  slabOf('clichy-step-lip', inset(by - 0.065), y + high, thin, lip)
  // White again behind the lip. An air photograph of 9 October 1925 (IGN D-117_0035)
  // shows every tread white, and only the flat top grey.
  slabOf('clichy-tread', inset(by + 0.03), y + high + thin - 0.003, 0.006, tread)
  clips(y + high + thin, inset(by - 0.04))
}
// Small clips hold the lips down, 1.3 m apart.
function clips(y: number, ring: number[][]) {
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]
    const long = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round(long / 1.3))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.08) / n
      group(
        ax + (bx - ax) * t,
        y,
        az + (bz - az) * t,
        (Math.atan2(bz - az, bx - ax) * 180) / Math.PI,
        () => {
          box(0, 0, -0.03, 0.05, 0.035, 0.09, 0xb9b5ab)
          box(0.03, 0.025, -0.05, 0.09, 0.012, 0.03, 0xb9b5ab)
        },
      )
    }
  })
}
// Wall between sill and window head. A plain box would round its edges and show a
// joint, but this wall is one coat. A45499S.
const flush = (x: number, z: number, w: number, d: number) =>
  relief(
    'clichy-wall',
    () =>
      new ExtrudeGeometry(
        new Shape(
          [
            [-0.5, -0.5],
            [0.5, -0.5],
            [0.5, 0.5],
            [-0.5, 0.5],
          ].map(([a, b]) => new Vector2(a, b)),
        ),
        { depth: 1, bevelEnabled: false },
      ).rotateX(-Math.PI / 2),
    x,
    sill,
    z,
    w,
    head - sill,
    d,
    plaster,
  )
function pavilion(turn: number, pylon: number, wear: number) {
  course(deep, courtFloor + 0.126 - deep, 0.184, base)
  course(courtFloor + 0.124, 0.057, 0.196, edge)
  course(courtFloor + 0.181, sill - courtFloor - 0.181, 0, plaster)
  course(sill - 0.036, 0.036, 0.024, edge)
  course(sill, head - sill, -1.45, 0x141317)
  course(head, rim - 0.116 - head, 0, plaster)
  // A shallow cove, then on every step a sheet-metal lip that stands clear of
  // the wall and throws a thin shadow on it. A45499S.
  relief('clichy-cove', cove, cx, rim - 0.12, cz, 1, 1, 1, edge)
  course(rim, 0.013, 0.138, lip)
  course(rim + 0.01, 0.006, 0.03, tread)
  // The upper steps stand well back, so their cut corners grow shorter. A45499S
  // shows 285 and 135 pixels of them over the 478 of the front.
  step(4.932, 0.685, 1.45, 0.013)
  step(5.63, 0.64, 2.75, 0.013)
  clips(
    4.933,
    perimeter.map(([x, z]) => [cx + (x - cx) * (1 + 0.11 / cx), cz + (z - cz) * (1 + 0.22 / depth)]),
  )
  mast(turn, pylon, wear)
  // The glazed roof light, dark from above in the aerial plan.
  box(7.35, 6.27, -6, 5.6, 0.3, 6.7, plaster)
  box(7.35, 6.57, -6, 5.3, 0.1, 6.4, 0xb0b2b0)
  for (let i = -3; i <= 3; i++) box(7.35 + i * 0.84, 6.61, -6, 0.05, 0.09, 6.4, lead)
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i],
      [X, Z] = perimeter[(i + 1) % perimeter.length],
      w = Math.hypot(X - x, Z - z)
    group((x + X) / 2, 0, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      const wall = (from: number, to: number) => {
        flush((from + to - w) / 2, -0.32, to - from, 0.64)
      }
      if (i === 2) {
        // One window beside the corner, then plain wall. A45499S.
        group((3 - w) / 2, 0, 0, 0, () => showcase(3, 2))
        wall(3, w)
      } else if (i === 4 && turn) {
        // The southern pavilion has one towards the gallery as well, a little
        // wider, from the corner to the porch. A47098.
        const wide = 3.55,
          from = w - 0.075 - wide
        group(from + (wide - w) / 2, 0, 0, 0, () => showcase(wide, 4))
        wall(0, from)
        wall(w - 0.075, w)
        lettering('north', w / 2 - 1.56, head, 0)
      } else if (i === 4) {
        // The northern one has a window by the corner and a doorway toward the road by the
        // river. IGN D-117_0035. The leaves of the door are inferred.
        const wide = 3.2,
          from = w - 0.075 - wide,
          [a, b] = [2.5, 4.15]
        group(from + (wide - w) / 2, 0, 0, 0, () => showcase(wide, 4))
        wall(0, from)
        wall(w - 0.075, w)
        const mid = (a + b - w) / 2
        box(mid, 0, 0.03, b - a + 0.2, head, 0.1, edge)
        for (const k of both) {
          box(mid + (k * (b - a)) / 4, 0.03, 0.055, (b - a) / 2 - 0.02, head - 0.13, 0.07, 0x2b2927)
          box(mid + (k * (b - a)) / 4, 0.9, 0.06, (b - a) / 2 - 0.22, head - 1.2, 0.07, 0x1c1f22)
          box(mid + k * 0.07, 1.25, 0.11, 0.025, 0.35, 0.03, lip)
        }
      } else if (i < 2 || i === 5) showcase(w, i === 5 ? 6 : i)
      else wall(0, w)
      // The west face carries three lines too. Too oblique to read, so they repeat.
      if (i === 0) lettering('front', 0.1, head, 0)
      if (i === 1) lettering('corner', 0, head, 0)
      if (i === 2) lettering('front', 1.5 - w / 2, head, 0)
    })
  }
}

// A stone edge filled with earth, from one corner to the other.
function trough(x: number, X: number, z: number, Z: number) {
  const u = (x + X) / 2,
    v = (z + Z) / 2,
    level = floorAt(u) - 0.02
  for (const s of both) {
    box(u + s * ((X - x) / 2 - 0.045), level, v, 0.09, 0.17, Z - z, base)
    box(u, level, v + s * ((Z - z) / 2 - 0.045), X - x - 0.18, 0.17, 0.09, base)
  }
  box(u, level, v, X - x - 0.18, 0.12, Z - z - 0.18, 0x463528)
}
const reds = [0x7d2420, 0x8f2f27, 0x6f1f20, 0xa03a30, 0x842722]
const mixed = [0xa32d22, 0xc24a2c, 0xd9a0a6, 0xeee3da, 0xc56f80, 0xb5311f]
// A strip of plants along z. Rows stagger, so no line of heads can be seen.
function strip(
  kind: Species,
  x: number,
  X: number,
  z: number,
  Z: number,
  each: number,
  size: number,
  colours: number[],
  { lift = 0.11, uneven = 0.35, shade = 0.06 } = {},
) {
  const rows = Math.max(1, Math.round((X - x) / (each * 1.1)))
  for (let i = 0; i < rows; i++) {
    const u = x + ((i + 0.5) * (X - x)) / rows
    thicket(kind, [u, z + 0.02 * i], [u, Z - 0.015 * i], Math.max(1, Math.round((Z - z) / each)), {
      y: floorAt(u) + lift,
      size,
      depth: (0.8 * (X - x)) / rows,
      uneven,
      shade,
      colours,
    })
  }
}
// Toward the avenue a dark mass of red pelargoniums behind a blue ribbon of
// ageratum (A45590). Toward the shops every colour, thrown together, with
// cannas over them, and stems that hang over the stone (A45571X).
function inner(z: number, Z: number, cannas: number[]) {
  const { from, to } = beds[0]
  trough(from, to, z, Z)
  strip('ageratum', from + 0.05, from + 0.5, z + 0.1, Z - 0.1, 0.2, 0.95, [0x55576c, 0x63637a, 0x4b4d64])
  // Dark as wine from the court. A45590.
  strip(
    'pelargonium',
    from + 0.5,
    to - 0.75,
    z + 0.12,
    Z - 0.12,
    0.31,
    1.02,
    [0x5a1a1c, 0x6b2020, 0x4c1719, 0x7a2824],
  )
  strip('pelargonium', to - 0.75, to - 0.1, z + 0.12, Z - 0.12, 0.27, 1.05, [
    ...reds,
    ...mixed,
    0xeee3da,
  ])
  strip('foliage', to - 0.6, to - 0.02, z + 0.12, Z - 0.12, 0.42, 0.95, [0xffffff])
  strip('ageratum', to - 0.4, to - 0.08, z + 0.12, Z - 0.12, 0.55, 1.15, [0x7d79ae, 0x9d8fc0, 0xd9d4e2])
  strip('phlox', to - 0.3, to + 0.02, z + 0.12, Z - 0.12, 0.5, 1.1, [0xe9e2ea, 0xb58fc0, 0xc56f80])
  for (const [i, v] of cannas.entries())
    grow('canna', [
      {
        x: to - 0.62 + 0.12 * Math.sin(i * 5),
        y: floorAt(to) + 0.1,
        z: v,
        size: 0.95,
        height: 0.86 - 0.12 * (i % 2),
        turn: i * 2.1,
        colour: i % 3 ? 0xd4622a : 0xb83a22,
      },
    ])
}
function outer(z: number, Z: number) {
  const { from, to } = beds[1]
  trough(from, to, z, Z)
  strip('pelargonium', from + 0.08, to - 0.12, z + 0.1, Z - 0.1, 0.35, 0.92, mixed, { uneven: 0.5 })
  strip('foliage', from + 0.08, to - 0.05, z + 0.1, Z - 0.1, 0.38, 0.9, [0xffffff], { uneven: 0.5 })
  strip(
    'marigold',
    from + 0.15,
    to - 0.05,
    z + 0.1,
    Z - 0.1,
    0.48,
    1.25,
    [0xe3c33c, 0xeedb6a, 0xd9a02e],
    { uneven: 0.5 },
  )
  strip('ageratum', from + 0.2, to - 0.1, z + 0.1, Z - 0.1, 0.9, 1, [0x8375b4, 0xb9aed0], {
    uneven: 0.5,
  })
  strip('foliage', to - 0.25, to + 0.02, z + 0.1, Z - 0.1, 0.5, 0.75, [0xffffff], { uneven: 0.5 })
  strip('phlox', to - 0.3, to - 0.02, z + 0.1, Z - 0.1, 0.42, 1.2, [0xeddfe8, 0xd68aa8, 0xc4412f], {
    uneven: 0.5,
  })
}
function grass() {
  const g = new BoxGeometry(1, 1, 1),
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < 0 ? 0 : p.getX(i) + 0.5 + 0.22)
  g.computeVertexNormals()
  return g
}
// Turf on a slope, from the foot at x to the head at X.
function slope(key: string, x: number, X: number, z: number, d: number, low: number, high: number) {
  sward(key, () => {
    const g = new BufferGeometry(),
      a = z - d / 2,
      b = z + d / 2
    g.setAttribute(
      'position',
      new Float32BufferAttribute([x, low, a, x, low, b, X, high, a, X, high, b], 3),
    )
    g.setIndex(x < X ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1])
    g.computeVertexNormals()
    return g
  })
  const n = Math.max(1, Math.round(d / 0.56)),
    m = Math.max(1, Math.round(Math.abs(X - x) / 0.56))
  const lean = new Vector3(low - high, X - x, 0).normalize()
  if (lean.y < 0) lean.negate()
  grow(
    'sward',
    Array.from({ length: n * m }, (_, i) => {
      const t = ((i % m) + 0.5) / m,
        v = z - d / 2 + ((Math.floor(i / m) + 0.5) * d) / n
      return {
        x: x + (X - x) * t,
        y: low + (high - low) * t,
        z: v,
        height: 0.9 + 0.25 * Math.sin(i * 1.7),
        turn: (i * 7 * Math.PI) / 2,
        tilt: lean,
      }
    }),
  )
}
function steps() {
  const g = gallery,
    center = g.entry,
    span = g.tread * g.count,
    x = g.edge - span,
    level = floorAt(g.edge),
    w = g.half * 2
  for (let i = 0; i < g.count; i++) {
    box(x + (i + 0.5) * g.tread, deep, center, g.tread, courtFloor + (i + 1) * g.rise - deep, w, plaster)
    box(x + i * g.tread - 0.007, courtFloor + (i + 1) * g.rise - 0.029, center, 0.017, 0.029, w, edge)
  }
  for (const l of both) {
    const z = center + l * (g.half + 0.1)
    relief(
      'clichy-grade',
      grass,
      (x + g.edge) / 2,
      courtFloor,
      z,
      span,
      level - courtFloor,
      0.2,
      plaster,
    )
    const a = l < 0 ? g.north : center + g.half + 0.2,
      b = l < 0 ? center - g.half - 0.2 : g.south
    const side = (a + b) * 0.5
    slope('clichy-slope' + l, g.bank + 0.12, g.edge, side, b - a, courtFloor + 0.19, level + 0.03)
    // The kerb is a little higher than the plinth it meets, under a thin coping.
    box(g.bank + 0.075, deep, side, 0.13, courtFloor + 0.165 - deep, b - a, base)
    box(g.bank + 0.075, courtFloor + 0.163, side, 0.15, 0.057, b - a, edge)
    box(g.edge + 0.069, level - 0.04, z, 0.139, 0.202, 0.2, edge)
    box(x - 0.05, deep, z + l * 0.07, 0.34, courtFloor + 0.26 - deep, 0.34, edge)
  }
}
function arcade() {
  const g = gallery,
    d = g.south - g.north,
    z = (g.north + g.south) * 0.5,
    center = (g.west + g.east) * 0.5,
    w = g.east - g.west,
    h = g.soffit,
    deep = g.roof - h,
    // The raised part runs from the outer side of one pier to that of the next.
    [near, far] = [g.piers[1] - 0.2, g.piers[2] + 0.17],
    middle = (near + far) / 2,
    long = far - near,
    cap = 0.31
  // Cast in large slabs, like the walk before the shops, which it joins without
  // a kerb. A45571X.
  const slabs = 13,
    each = d / slabs,
    joints = [g.edge, beds[0].to - 0.05, 49.4, beds[1].from + 0.1, beds[1].to - 0.05, g.back + 0.36]
  for (let j = 1; j < joints.length; j++) {
    const X = Math.min(g.back, joints[j])
    box(
      (joints[j - 1] + X) / 2 - 0.01,
      0,
      z,
      X - joints[j - 1] + 0.02,
      floorAt(joints[j - 1]) - 0.06,
      d,
      0xb5aa97,
    )
  }
  for (let i = 0; i < slabs; i++)
    for (let j = 1; j < joints.length; j++) {
      const u = joints[j - 1],
        X = joints[j]
      flagstone(
        (u + X) / 2,
        floorAt((u + X) / 2) - 0.05,
        g.north + (i + 0.5) * each,
        X - u - 0.006,
        0.05,
        each - 0.006,
        [0xdad7cf, 0xd3d0c7, 0xdfdcd4][(i * 5 + j * 2) % 3],
        0,
        Math.atan(fall),
      )
    }
  steps()
  // Continuous roof. Over the way through it is a foot higher from side to side,
  // with the name to the east (A45571X) and the device to the west (A45590).
  const end = g.porches[1] - 0.18
  box(center, h + 0.2, (g.north + end) / 2, w, deep - 0.2, end - g.north, plaster)
  box(center, g.roof, z, w - 0.3, 0.03, d, edge)
  box(center, g.roof, middle, w, cap, long, plaster)
  box(center, g.roof + cap, middle, w + 0.4, 0.018, long + 0.05, lip)
  box(center, g.roof + cap + 0.012, middle, w + 0.3, 0.01, long - 0.05, tread)
  // Where it meets each pavilion a taller, broader bay carries the fascia out
  // to the west. A45590 shows its corner pier, the aerial both of them.
  for (const [a, b] of [
    [g.north, g.porches[0] + 0.18],
    [g.porches[1] - 0.18, g.south],
  ]) {
    const lo = g.porch - 0.18,
      hi = g.east + 0.18
    // Beams hang round a ceiling as high as the gallery's. Under them the name over
    // the door can be read, as in A45590. The southern one is higher (A47098).
    const rim = 0.36,
      inner = a === g.north ? b - rim / 2 : a + rim / 2,
      up = a === g.north ? 0.2 : 0.38
    box((lo + hi) / 2, h + up, (a + b) / 2, hi - lo, 0.98 - up, b - a, plaster)
    box((lo + hi) / 2, h - 0.03, inner, hi - lo, up + 0.03, rim, plaster)
    for (const x of [lo + rim / 2, hi - rim / 2])
      box(x, h - 0.03, (a + b) / 2, rim, up + 0.03, b - a, plaster)
    box((lo + hi) / 2, h + 0.98, (a + b) / 2, hi - lo + 0.06, 0.03, b - a + 0.06, lip)
    box((lo + hi) / 2, h + 1.005, (a + b) / 2, hi - lo - 0.02, 0.01, b - a - 0.02, tread)
    const pier = a === g.north ? g.porches[0] : g.porches[1]
    box(g.porch, 0, pier, 0.346, h, 0.346, plaster)
    box(g.porch, 0, pier, 0.36, floorAt(g.porch) + 0.188, 0.362, base)
  }
  for (const x of [g.west, g.east]) {
    const west = x === g.west,
      face = x + (west ? -0.183 : 0.183)
    const lo = g.porches[0] + 0.18,
      hi = g.porches[1] - 0.18
    // Beam and raised part are one coat, with no seam between them.
    box(x, h, (lo + near) / 2, 0.36, deep, near - lo, plaster)
    box(x, h, middle, 0.36, deep + cap, long, plaster)
    box(x, h, (far + hi) / 2, 0.36, deep, hi - far, plaster)
    // Sheet zinc covers the edge, in lengths with a raised seam. A45590.
    for (const [a, b] of [
      [lo, near],
      [far, hi],
    ]) {
      box(x, g.roof, (a + b) / 2, 0.39, 0.016, b - a, tread)
      const n = Math.round((b - a) / 0.95)
      for (let i = 1; i < n; i++) box(x, g.roof + 0.012, a + ((b - a) * i) / n, 0.394, 0.012, 0.022, lip)
    }
    if (west) lettering('west', face, 3.885, 170.95, 90)
    else lettering('east', face, h, 170.97, -90)
    for (const a of west ? g.piers : g.eastPiers) {
      box(x, 0, a, 0.346, h, 0.346, plaster)
      box(x, 0, a, 0.359, floorAt(x) + 0.188, 0.362, base)
    }
    // A ledge inside either beam carries small dark lamp holders, with the wire
    // hanging a little from one to the next. A45571X.
    const inside = x + (west ? 0.205 : -0.205)
    box(inside, h + 0.03, (lo + hi) * 0.5, 0.05, 0.07, hi - lo, edge)
    const n = Math.round((hi - lo) / 0.42)
    for (let i = 0; i < n; i++) {
      const at = lo + ((i + 0.5) * (hi - lo)) / n
      drum(inside + (west ? 0.035 : -0.035), h + 0.045, at, 0.02, 0.035, 0x3d3934, 8)
      drum(inside + (west ? 0.035 : -0.035), h + 0.012, at, 0.024, 0.036, 0x9a958a, 8)
      if (i + 1 < n)
        for (const [a, b] of [
          [0, 0.5],
          [0.5, 1],
        ]) {
          const wire = inside + (west ? 0.035 : -0.035),
            hang = (t: number) => h + 0.072 - 0.1 * t * (1 - t)
          beam(
            wire,
            hang(a),
            at + (a * (hi - lo)) / n,
            wire,
            hang(b),
            at + (b * (hi - lo)) / n,
            0.005,
            0.005,
            0x3d3934,
          )
        }
    }
  }
  inner(g.north + 0.1, beds[0].gap[0], [167.6, 163.4])
  inner(beds[0].gap[1], g.south - 0.1, [173.75, 174.15, 174.5, 176.9])
  outer(g.north + 0.1, beds[1].gap[0])
  outer(beds[1].gap[1], g.south - 0.1)
  // The doors of both pavilions open under the gallery, with the name again
  // over them. A45590.
  for (const [v, s] of [
    [g.north, 1],
    [g.south, -1],
  ]) {
    // The southern door is as high as the windows, with the name on the same
    // line as their lettering. A47098.
    const at = s > 0 ? 49.35 : 48.95,
      level = floorAt(at) - 0.01,
      high = s > 0 ? 2.5 : head - level
    box(at, level, v + s * 0.02, 1.73, high, 0.09, 0x2c2a2b)
    for (const u of [-0.43, 0.43]) {
      box(at + u, level + 0.06, v + s * 0.075, 0.8, high - 0.12, 0.035, 0x40383a)
      box(at + u, level + 0.4, v + s * 0.1, 0.6, high - 0.6, 0.02, 0x4f5358)
    }
    const line = s > 0 ? level + 2.55 : head + 0.08
    lettering('door', s > 0 ? at + 0.2 : at - 0.06, line, v + s * 0.005, s > 0 ? 0 : 180)
  }
  // A strip of turf lies level between the flowers and the head of the slope.
  const lawn = beds[0].from - g.edge
  for (const [a, b] of [
    [g.north, g.entry - g.half],
    [g.entry + g.half, g.south],
  ])
    slope(
      'clichy-strip' + a,
      g.edge,
      g.edge + lawn,
      (a + b) / 2,
      b - a,
      floorAt(g.edge) + 0.03,
      floorAt(g.edge + lawn) + 0.03,
    )
}
// Two ends replace both generic towers. The open arcade is emitted once.
export function clichy() {
  bows.forEach((b, i) => group(b.x, 0, b.z, 0, () => pavilion(i ? 13 : 0, pylons[i], i ? 1 : 0.12)))
  arcade()
  court()
  seated(figure.x, figure.z)
  // A45499S. A great jar on the ledge beside the south window, with loose
  // flowering stems over its lip.
  relief('clichy-vase', vase, jar.x, terrace.high, jar.z, 1.04, 1.26, 1.04, plaster)
  drum(jar.x, terrace.high + 1.15, jar.z, 0.27, 0.067, 0x544433)
  mound(jar.x, jar.z, 0.25, {
    y: terrace.high + 1.18,
    rim: terrace.high + 1.25,
    rise: 0.42,
    drop: 0.24,
    flowers: 'pale',
  })
}

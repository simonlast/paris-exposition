// The first court of the French gallery, between its northern halls, with a second door
// of class 7. A46158S looks into it from the avenue and gave every size to about 5 cm.
// The air photograph of 24 May 1925 shows the rest from above: two rows of clipped hedge
// with white fences and piers, open in the middle, a seat before each half, a dark
// strip that closes the back, and a small tree at each end of the northern front.
// Everything is in site metres: x runs east, z south.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { both, group, relief } from '../../kit/kit.ts'
import { classe } from '../../kit/signs/classe.ts'
import { solid } from '../../kit/signs/solid.ts'
import { dice, fuse, painted, slab, turned } from '../../kit/southKit.ts'
import { classFront, firstFront } from './classSeven.ts'
import { clayPot, potSoil } from './dutchFront.ts'
import { cloud, mix, shade } from './plumet.ts'
import { east, firstCourt as plan, line } from './towerSites.ts'

const white = 0xffffff,
  chalk = 0xf1eee9
const paint = (x: number, y: number, z: number) =>
  mix(
    chalk,
    0xd2cabb,
    0.55 * cloud(x * 5 + z * 4, y * 3) * cloud(x * 23, y * 19 + z * 13) + (y < 0.12 ? 0.25 : 0),
  )

// Heights of the rails and of the thin bars between them.
const top = 1.65,
  low = 0.4,
  bars = [0.71, 1.01, 1.31]

// One step of the fence along x: a stout upright that stands above the rail with a
// blunt point, and a thin one.
const step = 0.44
function fence() {
  const parts: T.BufferGeometry[] = []
  parts.push(slab(-step / 4, 0, 0.004, 0.055, 1.79, 0.055, paint))
  parts.push(
    painted(
      new T.CylinderGeometry(0.018, 0.0385, 0.022, 4)
        .rotateY(Math.PI / 4)
        .translate(-step / 4, 1.801, 0.004),
      chalk,
    ),
  )
  parts.push(slab(step / 4, 0, 0, 0.028, top - 0.03, 0.028, paint))
  for (const y of bars) parts.push(slab(0, y - 0.011, 0, step, 0.022, 0.022, paint))
  parts.push(
    slab(0, top - 0.075, 0, step, 0.075, 0.07, paint),
    slab(0, low - 0.07, 0, step, 0.07, 0.06, paint),
  )
  return fuse(...parts)
}
// A pier, 0.6 m square: the fence's own bars carried round four corner posts, a panelled
// block, a smaller cap, and a lamp of frosted glass on a banded ring.
const pierWidth = 0.6
function pier() {
  const parts: T.BufferGeometry[] = [],
    h = pierWidth / 2,
    c = h - 0.045
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  for (const x of both) for (const z of both) add(slab(x * c, 0, z * c, 0.09, top - 0.05, 0.09, paint))
  for (const i of both) {
    for (const [y, t, d] of [
      [top - 0.075, 0.075, 0.08],
      [low - 0.07, 0.07, 0.07],
      ...bars.map((y) => [y - 0.011, 0.022, 0.024]),
    ])
      add(slab(0, y, i * c, 2 * c, t, d, paint), slab(i * c, y, 0, d, t, 2 * c, paint))
    for (const j of [-0.09, 0.09])
      add(slab(j, 0, i * c, 0.034, top, 0.034, paint), slab(i * c, 0, j, 0.034, top, 0.034, paint))
  }
  // Each side of the block is a frame round a sunk panel of rough cast.
  add(
    slab(0, top - 0.005, 0, 2 * h - 0.03, 0.36, 2 * h - 0.03, (x, y, z) =>
      mix(
        0xe3dfda,
        0xa89f90,
        0.75 * cloud(x * 17 + 3, y * 21) * cloud(z * 17, y * 9 + x * 5) + 0.15 * cloud(x * 60, z * 60),
      ),
    ),
  )
  for (const x of both)
    for (const z of both)
      add(slab(x * (h - 0.0325), top - 0.004, z * (h - 0.0325), 0.065, 0.36, 0.065, paint))
  for (const y of [top - 0.004, top + 0.31])
    for (const i of both)
      add(
        slab(0, y, i * (h - 0.02), 2 * h, 0.05, 0.04, paint),
        slab(i * (h - 0.02), y, 0, 0.04, 0.05, 2 * h, paint),
      )
  add(slab(0, top + 0.352, 0, 0.5, 0.055, 0.5, paint), slab(0, top + 0.402, 0, 0.44, 0.02, 0.44, paint))
  add(
    turned(
      [
        [0.1, 2.06],
        [0.105, 2.105],
      ],
      24,
      0x8a8172,
    ),
    turned(
      [
        [0, 2.1],
        [0.168, 2.1],
        [0.176, 2.108],
        [0.176, 2.2],
        [0.17, 2.205],
        [0.17, 2.215],
        [0.176, 2.22],
        [0.176, 2.322],
        [0.15, 2.33],
      ],
      32,
      (x, y, z) => mix(0xe6e3de, 0xb3ab9d, cloud(Math.atan2(x, z) * 9, y * 24)),
    ),
  )
  return fuse(...parts)
}
const globe = () =>
  turned(
    Array.from({ length: 13 }, (_, k): [number, number] => {
      const a = (k / 12) * (Math.PI / 2)
      return [0.172 * Math.cos(a) ** 0.92, 2.325 + 0.235 * Math.sin(a) ** 0.95]
    }),
    32,
    0xfffdf6,
  )

// The cast seat, 3.15 m long, with its back to -z: broad arms with a flower tile, a
// strip of blue triangles along the seat and another under the arch of the back.
const half = 1.575,
  armHigh = 0.95,
  blue = 0x4f5868
function seat() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const cement = (x: number, y: number, z: number) =>
    mix(
      0xb1aca1,
      0x89857b,
      0.6 * cloud(x * 1.7 + z * 2, y * 2.6) +
        0.25 * cloud(x * 21 + z * 9, y * 23) +
        (y < 0.15 ? 0.2 : 0),
    )
  // Shoulders at 1.2 m, then one low arch over nearly the whole length.
  const reach = 1.22,
    shoulder = 1.2
  const arch = (t: number, less = 0): [number, number] => {
    const x = reach * (2 * t - 1)
    return [
      x * (1 - less * 0.5),
      shoulder + 0.33 * Math.sqrt(Math.max(0, 1 - ((0.96 * x) / reach) ** 2)) - 0.08 - less,
    ]
  }
  const q = new T.Shape()
  q.moveTo(-half + 0.02, 0)
  q.lineTo(half - 0.02, 0)
  q.lineTo(half - 0.02, shoulder)
  for (let k = 32; k >= 0; k--) q.lineTo(...arch(k / 32))
  q.lineTo(-half + 0.02, shoulder)
  q.closePath()
  add(
    painted(
      new T.ExtrudeGeometry(q, {
        depth: 0.13,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 2,
        curveSegments: 1,
      }).translate(0, 0, 0.012),
      cement,
    ),
  )
  const pan = 2 * (half - 0.34)
  add(
    slab(0, 0, 0.35, pan, 0.42, 0.46, cement),
    slab(0, 0.42, 0.36, pan, 0.16, 0.5, cement),
    slab(0, 0.575, 0.37, pan, 0.03, 0.53, cement),
  )
  for (const i of both) {
    const arm = new T.Shape()
    const [w, r] = [0.17, 0.03]
    arm.moveTo(-w, 0)
    arm.lineTo(w, 0)
    arm.lineTo(w, armHigh - r)
    arm.quadraticCurveTo(w, armHigh, w - r, armHigh)
    arm.lineTo(-w + r, armHigh)
    arm.quadraticCurveTo(-w, armHigh, -w, armHigh - r)
    arm.closePath()
    const X = i * (half - w)
    add(
      painted(
        new T.ExtrudeGeometry(arm, {
          depth: 0.74,
          bevelEnabled: true,
          bevelSize: 0.01,
          bevelThickness: 0.012,
          bevelSegments: 2,
          curveSegments: 4,
        }).translate(X, 0, 0.012),
        cement,
      ),
    )
    // Eight pale petals on blue, in a tile set flush.
    add(slab(X, 0.7, 0.764, 0.155, 0.155, 0.006, blue))
    for (let k = 0; k < 8; k++)
      add(
        painted(
          new T.CircleGeometry(0.018, 8)
            .scale(1, 1.5, 1)
            .translate(0, 0.046, 0)
            .rotateZ((k * Math.PI) / 4)
            .translate(X, 0.7775, 0.7685),
          0xd3d0ca,
        ),
      )
    add(painted(new T.CircleGeometry(0.014, 10).translate(X, 0.7775, 0.769), 0xc2a566))
    // A row of small dark tiles near the foot, round the front and the outer side.
    for (let k = 0; k < 6; k++)
      add(slab(X + (k - 2.5) * 0.054, 0.17, 0.764, 0.034, 0.045, 0.005, k % 2 ? 0x5c5f63 : 0x474d5c))
    for (let k = 0; k < 13; k++)
      add(
        slab(
          X + i * (w + 0.01),
          0.17,
          0.09 + k * 0.054,
          0.005,
          0.045,
          0.034,
          k % 2 ? 0x5c5f63 : 0x474d5c,
        ),
      )
  }
  // Triangles, point up and point down in turn, over the strip from a to b.
  const zigzag = (
    at: (t: number) => [number, number, number],
    n: number,
    high: number,
    z: number,
    tone: number,
  ) => {
    const position: number[] = []
    for (let k = 0; k < n; k++) {
      const [x, y, turn] = at((k + 0.5) / n),
        w = 0.8 * (high * 0.62)
      const c = Math.cos(turn),
        s = Math.sin(turn)
      for (const [a, b] of [
        [-w, 0],
        [w, 0],
        [0, high],
      ])
        position.push(x + a * c - b * s, y + a * s + b * c, z)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setIndex(Array.from({ length: 3 * n }, (_, k) => k))
    g.computeVertexNormals()
    return painted(g, tone)
  }
  add(slab(0, 0.445, 0.609, pan, 0.115, 0.004, 0xcbc4b4))
  add(zigzag((t) => [pan * (t - 0.5), 0.455, 0], 44, 0.085, 0.6125, blue))
  for (const y of [0.446, 0.549]) add(slab(0, y, 0.61, pan, 0.01, 0.005, 0x6b7080))
  add(
    zigzag(
      (t) => {
        const [x, y] = arch(0.06 + 0.88 * t, 0.13),
          [X, Y] = arch(0.06 + 0.88 * t + 0.01, 0.13)
        return [x, y, Math.atan2(Y - y, X - x)]
      },
      40,
      0.055,
      0.1555,
      0x596279,
    ),
  )
  return fuse(...parts)
}

// The seat under each picture: a rounded cement end, and along its edge dark tiles with
// small pale ones between them, each crossed.
function wallSeat() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const w = 1.5,
    d = 0.78,
    h = 0.4,
    r = 0.3
  const cast = (x: number, y: number, z: number) =>
    mix(0xd8d5cf, 0xb7ae9e, 0.6 * cloud(x * 2.4 + z, y * 4) + 0.25 * cloud(x * 19, z * 17 + y * 13))
  const outline = (e: number) => {
    const q = new T.Shape()
    q.moveTo(-w - e, 0)
    q.lineTo(w + e, 0)
    q.lineTo(w + e, d - r)
    q.absarc(w - r, d - r, r + e, 0, Math.PI / 2, false)
    q.lineTo(-w + r, d + e)
    q.absarc(-w + r, d - r, r + e, Math.PI / 2, Math.PI, false)
    q.closePath()
    return q
  }
  for (const [e, y, H] of [
    [0, 0, h - 0.07],
    [0.012, h - 0.07, 0.07],
  ])
    add(
      painted(
        new T.ExtrudeGeometry(outline(e), { depth: H, curveSegments: 10, bevelEnabled: false })
          .rotateX(Math.PI / 2)
          .translate(0, y + H, 0),
        cast,
      ),
    )
  const n = 10,
    span = 2 * (w - r),
    cell = span / n,
    roll = dice(77)
  for (let k = 0; k <= n; k++) {
    const x = -span / 2 + k * cell
    // The pale tile and its dark cross.
    add(slab(x, 0.2, d + 0.002, 0.075, 0.105, 0.006, 0xe4dfd5))
    for (const i of both)
      for (const j of both)
        add(slab(x + i * 0.021, 0.2525 + j * 0.03 - 0.012, d + 0.0055, 0.02, 0.024, 0.002, 0x6d4a3a))
    add(slab(x, 0.2525 - 0.013, d + 0.0055, 0.022, 0.026, 0.002, 0x6d4a3a))
    if (k === n) continue
    const tone = mix(0x55525a, 0x7a7472, roll())
    add(
      slab(x + cell / 2, 0.2, d + 0.001, cell - 0.085, 0.105, 0.006, (X, y) =>
        mix(tone, 0x9a928a, 0.6 * cloud(X * 31, y * 37)),
      ),
    )
  }
  return fuse(...parts)
}

// Blue tile under the left picture, 0.47 m square: sixteen white drops round an oval
// ring, and a pale face or flower within, too small to read.
function plaque() {
  const s = 0.47,
    parts = [slab(0, 0, 0, s, s, 0.012, (x, y) => mix(0x3f4a78, 0x5a6590, cloud(x * 15, y * 15)))]
  const disc = (x: number, y: number, a: number, b: number, turn: number, z: number, tone: number) =>
    parts.push(
      painted(
        new T.CircleGeometry(1, 20)
          .scale(a, b, 1)
          .rotateZ(turn)
          .translate(x, s / 2 + y, z),
        tone,
      ),
    )
  for (let k = 0; k < 16; k++) {
    const a = ((k + 0.5) / 16) * Math.PI * 2,
      far = 0.198 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.75
    disc(Math.sin(a) * far, Math.cos(a) * far, 0.013, 0.027, -a, 0.0125, 0xeeece7)
  }
  disc(0, 0, 0.125, 0.155, 0, 0.0127, 0xe7e5e0)
  disc(0, 0, 0.103, 0.132, 0, 0.0131, 0x8f9ab8)
  disc(0, 0, 0.094, 0.122, 0, 0.0135, 0xdcdad4)
  return fuse(...parts)
}

// Dark stained box of the small trees, of three broad boards a side, .8 m square.
function chest() {
  const parts: T.BufferGeometry[] = []
  const wood = (x: number, y: number, z: number) => {
    const board = Math.floor(y / 0.32)
    return mix(
      shade(0x4c4a44, 0.9 + 0.2 * cloud(board * 3.1, 2)),
      0x6f6a5f,
      0.7 * cloud((x + z) * 1.8 + board * 5, y * 34),
    )
  }
  for (let k = 0; k < 3; k++) parts.push(slab(0, 0.02 + k * 0.319, 0, 0.8, 0.313, 0.8, wood))
  parts.push(slab(0, 0, 0, 0.74, 0.96, 0.74, 0x25231f), slab(0, 0.957, 0, 0.72, 0.008, 0.72, 0x3b2f22))
  return fuse(...parts)
}
// Low box of a hedge, one metre along x, in weathered boards.
const boxLong = 1
const hedgeBox = () =>
  fuse(
    ...[0, 1].map((k) =>
      slab(0, 0.01 + k * 0.198, 0, boxLong, 0.194, plan.hedge.wide, (x, y, z) =>
        mix(0x8f8b7a, 0x6f6c5f, 0.8 * cloud(x * 1.4 + k * 5 + z, y * 26)),
      ),
    ),
    slab(0, 0.4, 0, boxLong, 0.01, plan.hedge.wide - 0.05, 0x44392b),
  )

// The board that hung from the rear beam: dark, with the words of the door in gilt.
function board() {
  const [w, h, foot] = [4.15, 0.61, 4.54]
  const wood = (x: number, y: number) => mix(0x33271f, 0x46372c, cloud(x * 1.6, y * 21))
  const parts = [slab(0, foot, 0, w, h, 0.045, wood)]
  const words = solid(classe(), 0, 0.004)
  // The lower line runs from 0.5 m to 3.73 m along the board.
  parts.push(painted(words.scale(1.0986, 1.0986, 1).translate(0.5 - w / 2, 4.476, 0.0226), 0xcdb173))
  for (const x of [0.39, 3.74])
    for (let k = 0; k < 7; k++)
      parts.push(
        painted(
          new T.TorusGeometry(0.014, 0.0035, 4, 8)
            .scale(0.75, 1.25, 1)
            .rotateY(k % 2 ? Math.PI / 2 : 0)
            .translate(x - w / 2, foot + h + 0.014 + k * 0.034, 0),
          0x4a4137,
        ),
      )
  return fuse(...parts)
}

function floor(x0: number, x1: number, z0: number, z1: number) {
  const parts: T.BufferGeometry[] = [
    slab((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 0.045, z1 - z0, 0xb7ae9e),
  ]
  const [n, m] = [Math.round((x1 - x0) / 1.27), Math.round((z1 - z0) / 1.27)],
    [w, d] = [(x1 - x0) / n, (z1 - z0) / m]
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++)
      parts.push(
        slab(x0 + (i + 0.5) * w, 0, z0 + (k + 0.5) * d, w - 0.009, 0.05, d - 0.009, (x, _y, z) =>
          mix(
            shade(0xe3dfda, 0.96 + 0.05 * cloud(i * 3.3, k * 5.1)),
            0xcbc2b3,
            0.7 * cloud(x * 2, z * 2),
          ),
        ),
      )
  return fuse(...parts)
}

// A fence from pier to pier along x; `piers` are their middles.
function run(piers: readonly number[]) {
  piers.forEach((x, k) => {
    relief('first-court-pier', pier, x, 0, 0, 1, 1, 1, white)
    relief('first-court-globe', globe, x, 0, 0, 1, 1, 1, white)
    if (!k) return
    const from = piers[k - 1] + pierWidth / 2,
      long = x - pierWidth / 2 - from,
      n = Math.max(1, Math.round(long / step))
    for (let i = 0; i < n; i++)
      relief(
        'first-court-fence',
        fence,
        from + ((i + 0.5) * long) / n,
        0,
        0,
        long / n / step,
        1,
        1,
        white,
      )
  })
}
// Clipped privet in its box, from a to b along x.
function clipped(a: number, b: number, seed: number) {
  const n = Math.round((b - a) / boxLong),
    roll = dice(seed)
  for (let i = 0; i < n; i++)
    relief('first-court-box', hedgeBox, a + ((i + 0.5) * (b - a)) / n, 0, 0, (b - a) / n, 1, 1, white)
  grow(
    'privet',
    Array.from({ length: Math.round((b - a) / 0.17) }, (_, k) => ({
      x: a + 0.12 + 0.17 * k,
      y: 0.38,
      z: 0.2 * (roll() - 0.5),
      size: 0.62 + 0.14 * roll(),
      height: 1.02 * (0.93 + 0.12 * roll()),
      turn: 6.3 * roll(),
    })),
  )
}

export function firstCourt() {
  const { north, south, rows, piers, back, hedge } = plan,
    porch = line.east.post - east.court
  group(firstFront.middle, 0, north, 0, () => {
    group(0, 0, 0, 0, () => classFront(true))
    for (const x of firstFront.panels) relief('first-court-seat', wallSeat, x, 0.05, 0, 1, 1, 1, white)
    relief('first-court-plaque', plaque, firstFront.panels[0], 0.86, -0.02, 1, 1, 1, white)
    // Only its leaves and rim show past the post.
    relief('gallery-pot', clayPot, firstFront.panels[0] + 1.95, 0.05, 0.6, 1, 1, 1, white)
    grow('pelargonium', [
      {
        x: firstFront.panels[0] + 1.95,
        y: 0.05 + potSoil,
        z: 0.56,
        size: 0.5,
        height: 0.52,
        turn: 1,
        colour: 0xc4513e,
      },
    ])
  })
  // No plate shows the opposite front, which must have matched this one.
  group(firstFront.middle, 0, south, 180, () => classFront(false))
  relief(
    'first-court-floor',
    () => floor(porch + 0.3, 60.9, north - 0.1, south + 0.1),
    0,
    0,
    0,
    1,
    1,
    1,
    white,
  )
  for (const [k, x] of plan.trees.entries()) {
    relief('first-court-chest', chest, x, 0.05, north + 0.47, 1, 1, 1, white)
    // The spruce of the nursery stands 6 m high; these reached 3.6 m with the chest.
    grow('spruce', [{ x, y: 1, z: north + 0.47, size: 0.34, height: 0.45, turn: 1 + 2 * k }])
  }
  const middle = (piers[1] + piers[2]) / 2
  for (const [k, z] of rows.entries()) {
    const out = k ? 1 : -1
    for (const side of both)
      // The eastern half is taken to mirror the western, as in the air photograph.
      group(plan.middle, 0, z, 0, () => {
        const across = (...x: number[]) => x.map((q) => side * (q - plan.middle)).sort((a, b) => a - b)
        run(across(...piers))
        const [a, b] = across(piers[0] + 0.05, piers[3] + 0.25)
        group(0, 0, out * hedge.out, 0, () => clipped(a, b, 411 + 7 * k + side))
        relief(
          'first-court-bench',
          seat,
          side * (middle - plan.middle),
          0.05,
          -out * 0.08,
          1,
          1,
          1,
          white,
          k ? 180 : 0,
        )
      })
  }
  // The fence along the porch, with the seat that faces the avenue.
  const [a, b] = [rows[0] + pierWidth / 2, rows[1] - pierWidth / 2]
  const side = (n: number) => {
    for (let i = 0; i < n; i++)
      relief(
        'first-court-fence',
        fence,
        a + ((i + 0.5) * (b - a)) / n - (a + b) / 2,
        0,
        0,
        (b - a) / n / step,
        1,
        1,
        white,
      )
  }
  const cells = Math.round((b - a) / step)
  group(piers[0] - 0.23, 0, (a + b) / 2, 90, () => side(cells))
  group(line.east.post - east.court + 0.66, 0.1, 334.93, 90, () =>
    relief('first-court-bench', seat, 0, 0, 0, 1, 1, 1, white),
  )
  // At the back the air photograph has a dark strip between the rows, taken for the same
  // hedge, and a thin line beyond them, taken for the fence.
  group(back, 0, (a + b) / 2, 90, () => {
    side(cells)
    group(0, 0, -hedge.out, 0, () => clipped((a - b) / 2, (b - a) / 2, 433))
  })
  for (const [from, to] of [
    [north + 0.1, rows[0] - pierWidth / 2],
    [rows[1] + pierWidth / 2, south - 0.1],
  ]) {
    const n = Math.round((to - from) / step)
    group(back, 0, 0, 90, () => {
      for (let i = 0; i < n; i++)
        relief(
          'first-court-fence',
          fence,
          from + ((i + 0.5) * (to - from)) / n,
          0,
          0,
          (to - from) / n / step,
          1,
          1,
          white,
        )
    })
  }
  group(line.east.post - east.court, 0, 334.755, 90, () =>
    relief('first-court-board', board, 0, 0, 0, 1, 1, 1, white),
  )
}

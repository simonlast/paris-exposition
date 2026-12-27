import * as T from 'three'
import { Strips } from '../quays/boats/hullForm.ts'
import { rope, water } from '../quays/boats/parts.ts'
import {
  beam,
  both,
  box,
  drum,
  finish,
  group,
  groundForm,
  placement,
  quayBox,
  relief,
  stone,
  trim,
  within,
} from '../../kit/kit.ts'
import { farBank, farStreet, farWall } from '../../world/model.ts'
import { northLine } from '../quays/concorde.ts'
import { rampAt } from './tramway.ts'

// The right bank between the Porte de la Concorde and the bridge, below the street: a timber
// promenade that climbs beside the tram, the low quay that curves away under the bridge with
// a road down to it, a landing stage and a moored boat. A-144_0005 (May 1925) and D-117_0002
// (October) show all of it, and their two cameras together place it to about a metre.
//
// In the axes of the bank: X along it, d inland from its line, so that z = -d. The street
// here stands 8 m above the river and stood about 7 m, so the levels are stretched to fit.
const { back, turn, inner, end } = farBank

// Straight lines between the rows of a table, by its first column.
function read(table: readonly (readonly number[])[], X: number, column: number) {
  const i = Math.min(table.length - 1, Math.max(1, table.findIndex(([at]) => at >= X) || 1))
  const [a, b] = [table[i - 1], table[i]]
  const t = Math.max(0, Math.min(1, (X - a[0]) / (b[0] - a[0])))
  return a[column] + (b[column] - a[column]) * t
}
const share = (i: number, step: number) => (i * step) % 1

// Along the promenade: its level, and the line of its edge above the river.
const walkway = [
  [290, -5.68, back],
  [turn, -5.2, back],
  [340, -3.5, back],
  [352, -2.9, 13],
  [360, -2, 13.2],
  [368, -1.15, 13.9],
  [end + 1.5, 0, 15.9],
] as const
const inland = back + 4.2
const head = end + 1.5
const planks = [0xb3a995, 0xaaa08c, 0xbbb19d, 0xa59b88],
  timber = 0x8c806c,
  pale = 0xc4baa6

function promenade() {
  const level = (X: number) => read(walkway, X, 1),
    edge = (X: number) => read(walkway, X, 2)
  const slope = (X: number) => Math.atan2(level(X + 0.5) - level(X - 0.5), 1)
  finish('timber', () => {
    // Boards across the walk.
    const pitch = 0.235
    for (let i = 0; 290 + i * pitch < head; i++) {
      const X = 290 + (i + 0.5) * pitch,
        d = edge(X) - 0.12 - 0.05 * share(i, 0.618)
      box(
        X,
        level(X) - 0.06,
        -(d + inland) / 2,
        pitch - 0.012,
        0.055,
        inland - d,
        planks[(i * 7) % 4],
        0,
        0,
        slope(X),
      )
    }
    // Posts in the river from the end of the masonry to the low quay. From the foot of each a
    // strut rises to the head of the next.
    const bay = 2.45,
      foot = (X: number) => (X > 366 ? -5.2 : -9.2)
    for (let i = 0, X = turn + 0.6; X < head - 0.6; i++, X += bay) {
      const y = level(X) - 0.42,
        d = edge(X) + 0.16
      drum(X, foot(X), -d, 0.13, y - foot(X), timber, 10, 0.92)
      drum(X, foot(X), -d - 2.9, 0.12, y - foot(X), 0x776c5a, 10, 0.92)
      // The cross beams stick out over the water, with pale ends.
      box(X, y, -(d - 0.55 + inland) / 2, 0.2, 0.24, inland - d + 0.55, timber)
      box(X, y + 0.005, -(d - 0.565), 0.19, 0.23, 0.03, 0xd8d0bf)
      const next = X + bay
      if (next < 367) {
        const e = edge(next) + 0.16
        beam(X, -7.9, -d + 0.15, next, level(next) - 0.5, -e + 0.15, 0.13, 0.09, 0x968a76)
        beam(X, -7.72, -d + 0.17, next, -7.72, -e + 0.17, 0.2, 0.12, pale)
      }
      if (next < head) {
        const e = edge(next) + 0.16
        for (const [q, s] of [
          [d, e],
          [d + 1.9, e + 1.9],
          [inland - 0.15, inland - 0.15],
        ])
          beam(X, y + 0.24 + 0.05, -q, next, level(next) - 0.13, -s, 0.1, 0.12, timber)
      }
    }
    // A low rail of squared timber over the water.
    const step = 1.96
    for (let X = turn + 0.3; X < head - 0.2; X += step) {
      const y = level(X),
        d = edge(X) + 0.1
      box(X, y - 0.3, -d, 0.09, 1.3, 0.09, 0x9c917d)
      const next = Math.min(head, X + step)
      for (const h of [0.5, 0.97])
        beam(X, y + h, -d, next, level(next) + h, -edge(next) - 0.1, 0.055, 0.1, 0xaaa08c)
    }
    // One more length of it stands beside the wall, and leaves the way down open.
    const { from } = farWall
    for (const X of [-2.3, -1.2, -0.1]) box(from[0] + X, 0, -from[1] - 0.15, 0.09, 1.02, 0.09, 0x9c917d)
    for (const h of [0.45, 0.92]) box(from[0] - 1.2, h, -from[1] - 0.15, 2.3, 0.1, 0.055, 0xaaa08c)
    // Thin posts between the walk and the tram, a man's height and more.
    for (let X = turn + 2; X < end - 0.5; X += 2.42) {
      const { level: y, shift } = rampAt(X)
      box(X, y, -back - 0.62 - shift + 0.12, 0.075, 2.05, 0.075, 0x6d6353)
    }
  })
}

// The low quay from below the promenade to the bridge, under it, and up again to the quai des
// Tuileries: the edge of the river wall and its top, the level of the road, and the foot of
// the street wall behind.
const lowQuay = [
  [366, 13.75, -4.4, -4.36],
  [376, 12.05, -4.55, -0.6],
  [382.8, 9.45, -4.7, -0.22],
  [391, 5.6, -4.85, -1.1],
  [400.1, 1.2, -5, -2.1],
  [415, -6.6, -5.4, -3.7],
  [426, -12.6, -5.7, -4.85],
  [435.5, -18.6, -5.9, -5.55],
  [451, -28.7, -6, -5.95],
  [462, -36.3, -6, -5.95],
  [474, -41.7, -6, -5.95],
  [484.6, -46.9, -6, -5.95],
  [493, -51.8, -6, -5.95],
  [506, -56.6, -6, -5.95],
  [533, -68.8, -6, -5.95],
  [546.5, -77, -4.45, -4.4],
  [565, -88, -2.33, -2.3],
  [585, -98, -0.05, -0.04],
  [601, -105.5, -0.02, -0.01],
  [620, -109.5, -0.02, -0.01],
  [640, -111, -0.02, -0.01],
] as const
const wall = (() => {
  const line = northLine().map(([X, z]) => [X, -z])
  return (X: number) =>
    X < line[0][0] ? Math.min(17.8, farStreet(line[0][0]) + (line[0][0] - X) * 0.4) : read(line, X, 1)
})()
const stations = Array.from({ length: 70 }, (_, i) => 366 + (i * (640 - 366)) / 69)

// One band of ground along the quay, between two lines across it.
function band(
  line: (X: number) => readonly (readonly [d: number, y: number])[],
  along: readonly number[],
) {
  const p: number[] = [],
    index: number[] = []
  let wide = 0
  for (const [i, X] of along.entries()) {
    const row = line(X)
    wide = row.length
    for (const [k, [d, y]] of row.entries()) {
      p.push(X, y, -d)
      if (i && k) {
        const at = i * wide + k
        index.push(at - wide - 1, at - 1, at, at - wide - 1, at, at - wide)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function quay(tone: number) {
  const at = (X: number) => {
    const [d, y, road] = [1, 2, 3].map((k) => read(lowQuay, X, k))
    return { d, y, road, lip: d + 0.75, top: d + 0.78 + Math.max(0, road - y) * 0.56 }
  }
  const low = stations.filter((X) => X < 586)
  // The road, and the strip along the edge.
  groundForm(
    'concorde-low-road',
    () =>
      band((X) => {
        const { road, top } = at(X)
        return [
          [top, road],
          [wall(X) + 0.3, road + 0.02],
        ]
      }, low),
    tone,
  )
  groundForm(
    'concorde-low-edge',
    () =>
      band((X) => {
        const { d, y, lip } = at(X)
        return [
          [d + 0.1, y],
          [lip + 0.05, y + 0.01],
        ]
      }, low),
    tone,
  )
  // Pitched stone between them, where the road stands higher.
  const pitched = Array.from({ length: 40 }, (_, i) => 366 + 2 * i)
  relief(
    'concorde-low-slope',
    () =>
      band((X) => {
        const { y, road, lip, top } = at(X)
        return [
          [lip, y - 0.02],
          [top, road + 0.01],
        ]
      }, pitched),
    0,
    0,
    0,
    1,
    1,
    1,
    0xb3a78f,
  )
  for (let i = 1; i < pitched.length; i++) {
    const [p, q] = [at(pitched[i - 1]), at(pitched[i])]
    const corner = (X: number, { y, road, lip, top }: typeof p) => [
      new T.Vector3(X, y - 0.05, -lip),
      new T.Vector3(X, road + 0.03, -top),
    ]
    const [a, b] = corner(pitched[i - 1], p),
      [c, d] = corner(pitched[i], q)
    const foot = a.clone().add(c).multiplyScalar(0.5),
      head = b.clone().add(d).multiplyScalar(0.5)
    if (head.y - foot.y < 0.15) continue
    // A flat slab in the quay's own masonry, laid back on the bank. Its upper edge follows the
    // road, and its foot runs in behind the edge stones.
    const along = d.clone().sub(b).normalize(),
      face = along.clone().cross(head.clone().sub(foot)).normalize(),
      up = face.clone().cross(along)
    const tall = Math.max(a.distanceTo(b), c.distanceTo(d)) + 0.25
    const lay = new T.Matrix4().makeBasis(along, up, face).setPosition(head)
    within(placement().multiply(lay), () =>
      quayBox(0, -tall, -0.17, b.distanceTo(d) + 0.05, tall, 0.4, 0xb9a482),
    )
  }
  // The river wall, its edge stones and, beside the way up at the far end, a parapet.
  for (let i = 1; i < stations.length; i++) {
    const [a, b] = [stations[i - 1], stations[i]],
      [p, q] = [at(a), at(b)]
    const long = Math.hypot(b - a, q.d - p.d),
      turned = (Math.atan2(p.d - q.d, b - a) * 180) / Math.PI,
      tilt = Math.atan2(q.y - p.y, long)
    group((a + b) / 2, 0, -(p.d + q.d) / 2, turned, () => {
      const y = (p.y + q.y) / 2
      quayBox(0, -9, -0.45, long + 0.06, 9 + Math.min(p.y, q.y) - 0.06, 0.9, 0xb9a482)
      box(0, y - 0.3, -0.24, long + 0.05, 0.33, 0.6, i % 2 ? 0xd0c5b0 : 0xc6bba4, 0, 0, tilt)
      if (a > 541) {
        box(0, y - 0.05, -0.2, long + 0.05, 0.9, 0.45, 0xd8cfbd, 0, 0, tilt)
        box(0, y + 0.84, -0.2, long + 0.05, 0.13, 0.55, 0xebe5d8, 0, 0, tilt)
      }
    })
  }
  quayBox(366.1, -9, -15.75, 0.4, 4.58, 4.2, 0xb9a482)
  // Loose stone lies along the foot of the street wall.
  for (let i = 0; i < 210; i++) {
    const X = 387 + 54 * share(i + 1, 0.618),
      r = share(i + 1, 0.4142),
      q = share(i + 1, 0.7321),
      size = 0.22 + 0.42 * r * q
    box(
      X,
      at(X).road - 0.06,
      -(wall(X) - 0.35 - 1.5 * q),
      size * 1.3,
      size * 0.7,
      size,
      [0xb4a992, 0xa3977f, 0xc4b9a3][i % 3],
      360 * r,
      0.3 * (q - 0.5),
      0.3 * (r - 0.5),
    )
  }
  // A buttress carries one lamp of the street.
  const { from, to } = farWall
  const lean = (Math.atan2(from[1] - to[1], to[0] - from[0]) * 180) / Math.PI
  group(443.2, 0, -wall(443.2), lean, () => {
    quayBox(0, -9, 0.55, 2.6, 9, 1.5, 0xc2b493)
    box(0, 0, 0.35, 2.75, 1.05, 1.75, 0xd8cfbd)
    box(0, 1.02, 0.35, 2.95, 0.16, 1.95, 0xebe5d8)
  })
}

// The landing stage: a pontoon with a low roof, boarded at its west end, and a white
// parapet towards the river.
function stage() {
  const long = 16.4,
    half = 3.5,
    deck = 0.95,
    eave = deck + 2.55
  const white = 0xe9e4d6,
    tar = 0x2b2723
  group(306.4 + long / 2, water, -3.5, 0, () => {
    const s = new Strips({ long, half, bow: 1.5, stern: 1.5, full: 2.6 })
    for (const k of both) {
      s.course('tar', k, 0, long, -0.7, deck, -0.12, 0)
      s.strake('wood', k, 0.02, long - 0.02, deck - 0.2, 0.16, 0.07)
    }
    s.deck('planks', 0.03, long - 0.03, deck, 0.03)
    s.hang('concorde-stage', {
      tar: [tar, 'paint'],
      wood: [0x6a5c48, 'timber'],
      planks: [0x9b8d77, 'timber'],
    })
    // The roof covers the side of the quay and most of the deck.
    const [w, e, n, r] = [-15.7, -0.8, -3, 2.1]
    const middle = (w + e) / 2,
      across = (n + r) / 2
    finish('paint', () => {
      for (let i = 0; i <= 6; i++)
        for (const z of [n + 0.12, r - 0.12])
          box(w + 0.12 + ((e - w - 0.24) * i) / 6, deck, z, 0.11, eave - deck, 0.11, white)
      for (const z of [n + 0.12, r - 0.12]) box(middle, eave - 0.16, z, e - w, 0.2, 0.09, white)
      // The end towards the fair is boarded, with one small opening.
      const boards = 24,
        p = (r - n) / boards
      for (let i = 0; i < boards; i++) {
        const z = n + (i + 0.5) * p
        const open = Math.abs(z - across + 0.3) < 0.45
        for (const [y, h] of open
          ? [
              [deck, 1.05],
              [deck + 1.75, 0.8],
            ]
          : [[deck, 2.55]])
          box(w + 0.03, y, z, 0.035, h, p - 0.008, i % 5 ? white : 0xdfd9ca)
      }
      box(w + 0.05, deck + 1.05, across - 0.3, 0.03, 0.7, 0.92, 0x3b3a37)
      // Parapet of white boards along the river, and round the end upstream.
      for (let i = 0; i < 13; i++)
        box(
          -long + 1.3 + (i + 0.5) * 1.06,
          deck,
          half - 0.16,
          1.05,
          0.98,
          0.05,
          i % 4 ? white : 0xdfd9cb,
        )
      box(-long / 2, deck + 0.98, half - 0.16, 13.9, 0.06, 0.12, white)
      for (const x of [-1.2, 1.2 - long])
        for (const y of [0.45, 0.95]) box(x, deck + y, (half + r) / 2, 0.05, 0.05, half - r + 0.3, white)
      // A bench under the roof.
      box(middle + 1, deck + 0.44, n + 0.5, 9, 0.05, 0.42, 0x8b7a60)
      for (let i = 0; i < 6; i++) box(middle - 3.2 + i * 1.7, deck, n + 0.5, 0.06, 0.44, 0.36, tar)
    })
    finish('zinc', () => {
      const tilt = 0.075
      for (const k of both)
        box(
          middle,
          eave + 0.12,
          across + (k * (r - n + 0.7)) / 4,
          e - w + 0.8,
          0.05,
          (r - n + 0.8) / 2,
          0xaaa99f,
          0,
          k * tilt,
        )
      for (let x = w - 0.2; x < e + 0.4; x += 0.92)
        for (const k of both)
          box(
            x,
            eave + 0.16,
            across + (k * (r - n + 0.7)) / 4,
            0.035,
            0.04,
            (r - n + 0.8) / 2,
            0x98978e,
            0,
            k * tilt,
          )
    })
    // Gangway from the promenade, and a spar at each end that keeps the pontoon off the wall.
    finish('timber', () => {
      const x = -long / 2 - 2.6,
        X = 306.4 + long / 2 + x
      const y = read(walkway, X, 1) - water,
        [z, Z] = [n + 0.2, 3.5 - back + 0.1]
      const run = Math.hypot(z - Z, y - deck),
        tilt = Math.atan2(y - deck, z - Z)
      const n1 = Math.round(run / 0.22)
      for (let i = 0; i < n1; i++) {
        const t = (i + 0.5) / n1
        box(
          x,
          deck + (y - deck) * t,
          z + (Z - z) * t,
          2.1,
          0.045,
          run / n1 - 0.012,
          planks[(i * 3) % 4],
          0,
          tilt,
        )
      }
      for (const k of both) {
        const side = x + k * 1.02
        beam(side, deck - 0.12, z, side, y - 0.12, Z, 0.1, 0.2, timber)
        for (let i = 0; i <= 5; i++)
          box(side, deck + ((y - deck) * i) / 5, z + ((Z - z) * i) / 5, 0.06, 1, 0.06, 0xa39985)
        for (const h of [0.52, 0.98]) beam(side, deck + h, z, side, y + h, Z, 0.05, 0.07, 0xb0a692)
      }
      for (const [u, v] of [
        [-0.9, 1.6],
        [0.9 - long, -long - 1.8],
      ])
        beam(u, deck + 0.12, -half + 0.6, v, 2.1, 3.5 - back + 0.1, 0.2, 0.2, 0xa89d88)
    })
  })
  // The keeper's hut on the quay beside it.
  finish('paint', () => {
    const [X, z, y] = [283.3, -14.9, -5.72]
    box(X, y, z, 2.3, 2.15, 1.9, 0xd9d1be)
    for (let i = 0; i < 12; i++)
      for (const k of both) box(X - 1.06 + i * 0.193, y, z + k * 0.955, 0.012, 2.12, 0.01, 0x9f9782)
    box(X, y + 0.02, z + 0.965, 0.82, 1.9, 0.03, 0x67705f)
  })
  finish('zinc', () => box(283.3, -3.58, -14.9, 2.7, 0.06, 2.3, 0x9b9d98, 0, 0.09))
}

// The long white-decked boat: rooms in the hull with windows towards the river, and two
// cabins on deck. Its name and use are not known, so nothing is written on it.
function boat() {
  const long = 39,
    half = 3.25,
    deck = 2.25
  const white = 0xece8dc,
    grey = 0x85837b,
    dark = 0x34332f
  group(425.4, water, 17.6, 27.9, () => {
    const s = new Strips({ long, half, bow: 3.2, stern: 3.4, full: 2.2 })
    for (const k of both) {
      s.course('tar', k, 0, long, -0.7, 0.35, -0.12, 0)
      s.course('grey', k, 0, long, 0.35, deck)
      s.strake('rail', k, 0.03, long - 0.03, deck - 0.12, 0.2, 0.06, -0.12)
      s.strake('rail', k, 0.03, long - 0.03, 0.32, 0.09, 0.05)
    }
    s.deck('dim', 0.04, 3.4, deck - 0.02, 0.05)
    s.deck('white', 3.4, 34.6, deck, 0.05)
    s.deck('dim', 34.6, long - 0.04, deck - 0.02, 0.05)
    s.hang('concorde-boat', {
      tar: [0x24211e, 'paint'],
      grey: [grey, 'paint'],
      rail: [0xc9c4b6, 'paint'],
      white: [white, 'paint'],
      dim: [0x8f8a7d, 'timber'],
    })
    finish('paint', () => {
      // Windows and closed shutters, as they follow each other in the photograph of May,
      // from the west. The side towards the quay is taken to be the same.
      const row: [part: number, wide: number, open: boolean][] = [
        [0.163, 1.5, false],
        [0.213, 1, true],
        [0.252, 0.55, false],
        [0.302, 1.5, true],
        [0.353, 0.5, false],
        [0.403, 1.5, true],
        [0.473, 1.5, true],
        [0.52, 1.3, false],
        [0.58, 1.5, true],
        [0.69, 3.6, false],
        [0.783, 1.5, true],
        [0.841, 0.8, false],
        [0.893, 1.5, true],
      ]
      for (const k of both)
        for (const [part, w, open] of row) {
          const x = -long * (1 - part),
            z = k * (half + 0.02)
          box(x, 0.86, z, w + 0.18, 0.92, 0.05, open ? white : 0x6d6b63)
          box(x, 0.94, z + k * 0.012, w, 0.76, 0.05, open ? dark : 0x5b5952)
          if (open)
            for (const m of w > 1.2 ? [-0.25, 0, 0.25] : [0])
              box(x + m * w, 0.94, z + k * 0.025, 0.04, 0.76, 0.05, white)
        }
      const cabin = (x: number, w: number, d: number, h: number, panes: number) => {
        box(x, deck, 0, w, h, d, white)
        box(x, deck + h, 0, w + 0.34, 0.09, d + 0.34, 0xa7a59c)
        box(x, deck + h - 0.12, 0, w + 0.12, 0.12, d + 0.12, white)
        for (const [side, n, span] of [
          [0, 3, w],
          [180, 3, w],
          [90, panes, d],
          [-90, panes, d],
        ])
          group(x, 0, 0, side, () => {
            const out = (side % 180 ? w : d) / 2,
              pitch = (span - 0.7) / n
            for (let i = 0; i < n; i++) {
              const u = (i - (n - 1) / 2) * pitch
              box(u, deck + 0.95, out, pitch - 0.28, 0.85, 0.05, 0x55534c)
              box(u, deck + 1.01, out + 0.01, pitch - 0.4, 0.73, 0.05, dark)
              box(u, deck + 1.01, out + 0.025, 0.04, 0.73, 0.045, white)
            }
          })
      }
      cabin(-long * 0.855, 4.1, 4.9, 2.1, 3)
      cabin(-long * 0.335, 4.4, 4.7, 2.25, 4)
      // The hood of the companionway.
      box(-long * 0.77, deck, -0.6, 1, 1.35, 1.2, white)
      box(-long * 0.77 + 0.5, deck + 0.05, -0.6, 0.03, 1.2, 0.9, dark)
      // Bitts and a windlass on the ends.
      for (const u of [1.5, long - 1.6])
        for (const k of both) {
          drum(-u, deck - 0.05, k * 0.75, 0.09, 0.5, dark, 12)
          drum(-u, deck + 0.42, k * 0.75, 0.13, 0.05, dark, 12)
        }
      box(-long + 2.8, deck, 0, 0.9, 0.55, 1.5, 0x57544c)
      // The rudder hangs over the west end.
      box(-long - 0.55, 0.1, 0, 1.3, 1.7, 0.09, 0x4b473f)
      box(-long + 0.6, deck + 0.75, 0, 2.6, 0.08, 0.1, 0x7a6d58)
      // Two lifebuoys hang on the rail at the east end.
      for (const k of both)
        for (let i = 0; i < 12; i++) {
          const [a, b] = [i, i + 1].map((j) => (j / 12) * 2 * Math.PI)
          beam(
            -3.3,
            deck + 0.42 + 0.27 * Math.sin(a),
            k * 0.8 + 0.27 * Math.cos(a),
            -3.3,
            deck + 0.42 + 0.27 * Math.sin(b),
            k * 0.8 + 0.27 * Math.cos(b),
            0.09,
            0.07,
            i % 3 ? white : 0xa8402f,
          )
        }
      for (const x of [-3.42])
        for (const k of [-2, -1, 0, 1, 2]) box(x, deck, k * 1.25, 0.04, 0.95, 0.04, white)
      box(-3.42, deck + 0.93, 0, 0.04, 0.04, 5, white)
    })
    // The gangway to the quay lies almost level.
    finish('timber', () => {
      const x = -long * 0.445,
        near = -half + 0.3,
        far = -half - 3.1,
        rise = 0.45
      for (let i = 0; i < 15; i++) {
        const t = (i + 0.5) / 15
        box(
          x,
          deck + 0.05 + rise * t,
          near + (far - near) * t,
          1,
          0.045,
          0.215,
          planks[(i * 3) % 4],
          0,
          rise / 3.4,
        )
      }
      for (const k of both) {
        for (const t of [0, 0.5, 1])
          box(x + k * 0.47, deck + rise * t, near + (far - near) * t, 0.05, 1, 0.05, 0xb0a692)
        beam(x + k * 0.47, deck + 1, near, x + k * 0.47, deck + rise + 1, far, 0.05, 0.05, 0xb0a692)
      }
    })
    finish('plain', () => {
      rope([-1.5, deck + 0.4, -0.75], [3.4, 2.35, -half - 3.2], 0.4)
      rope([-long + 1.6, deck + 0.4, -0.75], [-long - 3.2, 2.95, -half - 3.4], 0.4)
    })
  })
}

export function concordeQuay(tone: number) {
  promenade()
  quay(tone)
  stage()
  boat()
}

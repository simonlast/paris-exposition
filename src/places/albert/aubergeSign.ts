import { raised, type Form, type XYZ } from '../cours/form.ts'
import { block } from '../../kit/signs/block.ts'
import { arc, line, shift, smooth, type Form as Drawing, type Pt } from '../../kit/signs/pen.ts'
import { flue, lozenge, wall, wheel } from './aubergePlan.ts'

// The three signs of the inn. The wheel over the street was read in A45619S, the lantern shape
// over the river walk in A47989S, and the tiler's board under the river gutter in A45613S.
const iron = 0x24262a
const cream = 0xe4ddc6

// Cut from sheet metal, with a face on both sides.
function cut(f: Form, forms: Drawing[], thick: number, z = 0) {
  raised(f, forms, -thick / 2 + z, thick / 2 + z)
  f.at(0, 0, 0, 180, () => raised(f, shift(forms, 0, 0, -1, 1), -thick / 2 - z, thick / 2 - z))
}
const ring = (r: number, w: number, n = 48): Drawing => [
  arc(0, 0, r + w / 2, r + w / 2, 0, 360, n).slice(0, n),
  arc(0, 0, r - w / 2, r - w / 2, 0, 360, n).slice(0, n),
]
const spiral = (x: number, y: number, r: number, from: number, turns: number, inner = 0.18): Pt[] =>
  Array.from({ length: 64 }, (_, i) => {
    const t = i / 63
    const a = ((from + turns * 360 * t) * Math.PI) / 180
    const k = r * (1 - (1 - inner) * t)
    return [x + k * Math.cos(a), y + k * Math.sin(a)]
  })

export function signs(f: Form) {
  street(f)
  river(f)
  tiler(f)
}

// Pale letters stand between two iron rings, their feet to the middle, round a pot.
const round: readonly (readonly [string, number])[] = [
  ['L', -106],
  ['A', -85],
  ['P', -42],
  ['O', -21],
  ['T', 0],
  ['É', 21],
  ['E', 42],
  ['L', 85],
  ['O', 106],
  ['R', 127],
  ['R', 148],
  ['A', 169],
  ['I', 190],
  ['N', 212],
  ['E', 233],
]
function street(f: Form) {
  const { x, y, z, r } = wheel
  // Drawn as seen from the place, to the west.
  f.at(x, y, z, -90, () => {
    f.use('metal', iron)
    cut(f, [ring(r - 0.017, 0.034), ring(r - 0.08, 0.018), ring(0.195, 0.022, 32)], 0.03)
    // A thin band that waves between the two rings.
    const wave: Pt[] = Array.from({ length: 145 }, (_, i) => {
      const a = (i * Math.PI) / 72
      const k = r - 0.045 + 0.014 * Math.cos(20 * a)
      return [k * Math.cos(a), k * Math.sin(a)]
    })
    cut(f, [line(wave, 0.008)], 0.012)
    for (let i = 0; i < 4; i++) {
      const a = ((45 + 90 * i) * Math.PI) / 180
      const [c, s] = [Math.cos(a), Math.sin(a)]
      f.bar([0.2 * c, 0.2 * s, -0.012], [(r - 0.08) * c, (r - 0.08) * s, -0.012], 0.01, 0.01)
    }
    f.use('stucco', cream)
    const foot = 0.222
    const tall = 0.205
    for (const [c, turn] of round) {
      const w = c === 'I' ? 0.032 : 0.112
      const a = (-turn * Math.PI) / 180
      const place = block(c, -w / 2, w / 2, foot, tall, { s: 0.032, t: 0.029 })
      cut(
        f,
        place.map((d) =>
          d.map((k) =>
            k.map(([p, q]): Pt => [
              p * Math.cos(a) - q * Math.sin(a),
              p * Math.sin(a) + q * Math.cos(a),
            ]),
          ),
        ),
        0.012,
      )
    }
    // The pot in the middle, a pale shape with a round lid.
    f.use('stucco', 0xdcd6c2)
    cut(
      f,
      [
        [
          [
            [-0.11, -0.12],
            [0.11, -0.12],
            [0.122, 0.045],
            ...arc(0, 0.045, 0.122, 0.078, 0, 180, 12).slice(1, -1),
            [-0.122, 0.045],
          ],
        ],
      ],
      0.014,
    )
  })
  // The arm comes from the foot of the chimney, over the dormer, and ends above the wheel.
  f.use('metal', iron)
  const arm = smooth(
    [
      [flue.z - 0.2, 4.62],
      [2.45, 4.87],
      [1.85, 4.86],
      [1.35, 4.8],
      [0.95, 4.79],
      [0.78, 4.74],
    ],
    6,
  ).map(([a, b]): XYZ => [x, b, a])
  f.tube(arm, 0.013, 8)
  f.tube(
    [
      [x, 4.42, flue.z - 0.2],
      [x, 4.6, 2.5],
      [x, 4.84, 2.05],
    ],
    0.009,
    6,
  )
  for (const s of [-1, 1])
    f.bar([x, 4.8, z + 0.13 * s], [x, y + Math.sqrt(r * r - 0.0169) - 0.015, z + 0.13 * s], 0.012, 0.012)
}

// The frame, the bars and the letters, traced from the plate, where they are seen from behind.
// Pixels of a crop of the plate, turned into metres round the middle of the sign.
const at = (px: number, py: number): Pt => [(px - 1372) * 0.00096, (632 - py) * 0.00096]
const px = (...n: number[]): Pt[] => {
  const out: Pt[] = []
  for (let i = 0; i < n.length; i += 2) out.push(at(n[i], n[i + 1]))
  return out
}
function river(f: Form) {
  const { x, y, z } = lozenge
  // Seen from the west, z runs to the right.
  f.at(x, y, z, 90, () => {
    f.use('metal', iron)
    const outer = px(
      1325,
      305,
      1458,
      305,
      1697,
      560,
      1697,
      692,
      1462,
      958,
      1318,
      958,
      1048,
      692,
      1048,
      568,
    )
    const inner = px(
      1342,
      342,
      1442,
      342,
      1662,
      574,
      1662,
      678,
      1446,
      926,
      1334,
      926,
      1084,
      678,
      1084,
      582,
    )
    cut(f, [[outer, inner]], 0.034)
    cut(f, [[px(1084, 612, 1662, 604, 1662, 652, 1084, 662)]], 0.03)
    const bars: Pt[][] = [px(1084, 692, 1662, 684), px(1184, 822, 1536, 816), px(1234, 862, 1500, 856)]
    cut(
      f,
      bars.map((b) => line(b, 0.011)),
      0.018,
    )
    const zigzag = Array.from({ length: 13 }, (_, i) => at(1090 + i * 47, (i % 2 ? 664 : 686) - i * 0.6))
    cut(f, [line(zigzag, 0.007)], 0.01)
    // A small curl in the corner, on the side of the wall.
    cut(f, [line([at(1120, 612), ...spiral(...at(1142, 572), 0.029, 215, -1.45)], 0.0075)], 0.012)
    f.use('stucco', cream)
    const s = 0.0165
    const letters: Drawing[] = [
      // P
      line(px(1512, 606, 1512, 428), s),
      line(smooth(px(1512, 437, 1487, 436, 1471, 456, 1471, 492, 1487, 513, 1512, 513), 5), s),
      // O
      [
        arc(...at(1419, 538), 0.0255, 0.065, 0, 360, 28).slice(0, 28),
        arc(...at(1419, 538), 0.0105, 0.05, 0, 360, 28).slice(0, 28),
      ],
      // T, taller than the others
      line(px(1370, 606, 1370, 384), 0.018),
      line(px(1306, 387, 1424, 387), 0.0155),
    ]
    // Two narrow capitals of the same height under the arm of the T.
    for (const e of [1338, 1282]) {
      letters.push(line(px(e, 606, e, 430), s))
      for (const v of [437, 514, 598]) letters.push(line(px(e + 8, v, e - 32, v), 0.0145))
    }
    letters.push(line(px(1332, 421, 1312, 402), 0.011))
    // "la" and "Lorraine" in a running hand.
    const pen = (w: number, ...n: number[]) => line(smooth(px(...n), 5), w)
    letters.push(
      pen(
        0.0095,
        1662,
        594,
        1632,
        602,
        1604,
        590,
        1586,
        552,
        1574,
        510,
        1580,
        492,
        1594,
        500,
        1598,
        540,
        1588,
        584,
        1574,
        598,
      ),
      pen(0.009, 1548, 566, 1566, 560, 1578, 578, 1568, 598, 1552, 594, 1547, 570, 1546, 590, 1534, 600),
      pen(
        0.009,
        1532,
        800,
        1552,
        806,
        1566,
        796,
        1550,
        786,
        1534,
        766,
        1528,
        742,
        1540,
        738,
        1544,
        760,
        1530,
        792,
        1508,
        802,
      ),
      pen(0.0085, 1496, 772, 1510, 780, 1506, 798, 1490, 802, 1482, 786, 1494, 773, 1476, 774),
      pen(0.0085, 1476, 774, 1466, 770, 1462, 778, 1460, 800, 1446, 800, 1438, 774),
      pen(0.0085, 1438, 774, 1428, 770, 1424, 778, 1422, 800, 1408, 800),
      pen(
        0.0085,
        1380,
        774,
        1396,
        772,
        1404,
        786,
        1394,
        802,
        1382,
        796,
        1378,
        776,
        1376,
        798,
        1362,
        800,
      ),
      pen(0.0085, 1356, 773, 1354, 796, 1342, 800),
      pen(0.0085, 1332, 773, 1330, 802, 1326, 780, 1312, 772, 1304, 784, 1302, 800, 1290, 798),
      pen(
        0.0085,
        1290,
        798,
        1268,
        786,
        1264,
        774,
        1276,
        772,
        1284,
        788,
        1274,
        802,
        1250,
        798,
        1232,
        788,
      ),
    )
    letters.push([arc(...at(1354, 760), 0.005, 0.005, 0, 360, 10).slice(0, 10)])
    cut(f, letters, 0.01)
    // The arm: a flat bar that begins with a wide curl against the wall and ends in a small one
    // above the gutter.
    f.use('metal', iron)
    const back = -(z - wall.south)
    const bar = smooth(
      [[back + 0.15, 0.53], [-0.42, 0.45], [-0.12, 0.385], at(1480, 236), at(1552, 200), at(1598, 140)],
      6,
    )
    const curl = spiral(back + 0.15, 0.4, 0.13, 90, 1.7).reverse()
    cut(
      f,
      [
        line(
          [...curl.slice(0, -1), ...bar.slice(0, -1), ...spiral(...at(1536, 128), 0.062, -10, 1.6)],
          0.024,
        ),
      ],
      0.012,
    )
    for (const u of [1256, 1478]) cut(f, [line(px(u, 232, u, 340), 0.014)], 0.012)
  })
}

const and = (w: number, h: number, s: number): Drawing[] => [
  line(
    smooth(
      [
        [w, 0],
        [w * 0.3, h * 0.68],
        [w * 0.42, h * 0.96],
        [w * 0.62, h * 0.75],
        [w * 0.12, h * 0.3],
        [w * 0.38, h * 0.05],
        [w * 0.95, h * 0.45],
      ],
      5,
    ),
    s,
  ),
]
// The board of the tilers, a red brown plank with three pale lines.
function tiler(f: Form) {
  const [l, r] = [-23.05, -22.0]
  const [low, high] = [2.36, 2.7]
  f.use('oak', 0x6d3d2c)
  f.board([1, 0, 0], () => f.box((l + r) / 2, low, wall.south + 0.03, r - l, high - low, 0.03, 0.005))
  f.use('stucco', cream, 0.92)
  const m = (l + r) / 2
  const row = (text: string, wide: number, y: number, h: number) => {
    const letter = (c: string) => (c === ' ' ? 0.5 : c === 'I' ? 0.35 : c === '&' ? 1 : 1)
    const all = [...text].reduce((n, c) => n + letter(c) + 0.3, -0.3)
    let x = m - wide / 2
    const k = wide / all
    for (const c of text) {
      const w = letter(c) * k
      if (c !== ' ')
        raised(
          f,
          block(c, x, x + w, y, h, { s: 0.011, own: { '&': and } }),
          wall.south + 0.045,
          wall.south + 0.047,
        )
      x += w + 0.3 * k
    }
  }
  row('COUVERTURE EN', 0.86, 2.595, 0.07)
  row('TUILE RUSTIQUE', 0.86, 2.492, 0.07)
  row('LAMBERT FRÈRES & CIE', 0.86, 2.389, 0.07)
}

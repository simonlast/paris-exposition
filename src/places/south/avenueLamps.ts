// Concrete posts with two hanging lanterns along the southern avenue. A45578S
// shows one whole at close range; A47058S, A46722S, A45494 and A45492 agree
// with it on height, reach and place when all are solved together. The lanterns
// hang north and south of the post, in line with the road.
import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { relief } from '../../kit/kit.ts'
import { groundHeight } from '../../world/model.ts'
import { fuse, painted, turned, vase, type V3 } from '../../kit/southKit.ts'
import { prism } from './courtArt.ts'

// The second lamp is a middle way: A45514 and A46722S put it at 348, A47222 and
// A45578S nearer 347.
// The eastern row is nearer the axis of the avenue. The shadow of its first lamp on
// the air photograph ends at its foot; A45492, A45582 and A46722S agree on that
// one and the next two, A45504S gives the rest. Of the last pair one lantern each hangs
// into A45486 at the left and right edge, and the postcard of the fountain has both posts.
export const lampLine = {
  west: [
    [-12.6, 316.7],
    [-12.6, 347.4],
    [-12.4, 378.8],
    [-12.3, 409.8],
    [-12.3, 440.8],
    [-13.3, 469.8],
  ],
  east: [
    [10.2, 316.1],
    [10.3, 347.2],
    [10.5, 377.7],
    [11, 407.2],
    [11, 438.4],
    [10.4, 469.5],
  ],
}
// Two more in line with the Sèvres garden. The air photograph shows them with
// their shadows, and A46215S the eastern one, whose arms are turned a little.
const crossing = [
  [27.3, 287.5, -19],
  [-30.2, 288.2, 0],
] as const
const concrete = 0xb7b2a3
const iron = 0x6d756c,
  rust = 0x57493f,
  dark = 0x39342f
const arms = [-1, 1]
const collar = 8.25,
  reach = 1.3

// Tapering rod through points, thick at the shaft and thin at the scroll.
function rod(points: V3[], from: number, to: number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
  const rings = 30,
    round = 7
  const g = new TubeGeometry(curve, rings, 1, round)
  const p = g.attributes.position
  for (let i = 0; i <= rings; i++) {
    const c = curve.getPointAt(i / rings),
      r = from + (to - from) * (i / rings)
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r)
    }
  }
  return painted(g, iron)
}
export function post() {
  const up = (y: number) => collar + y
  const parts = [
    // Eight sides, a stout foot, and two cast joints above its shoulder.
    prism(
      [
        [0.315, 0],
        [0.285, 1.25],
        [0.197, 1.38],
        [0.192, 1.5],
        [0.186, 1.505],
        [0.192, 1.51],
        [0.188, 1.76],
        [0.182, 1.765],
        [0.188, 1.77],
        [0.148, collar],
      ],
      8,
      concrete,
      Math.PI / 8,
    ),
    turned(
      [
        [0.15, up(-0.02)],
        [0.17, up(0)],
        [0.17, up(0.1)],
        [0.155, up(0.13)],
        [0.125, up(0.15)],
        [0.11, up(0.32)],
        [0.125, up(0.42)],
        [0.085, up(0.46)],
        [0.05, up(0.5)],
        [0.035, up(0.56)],
        [0.05, up(0.58)],
      ],
      16,
      iron,
    ),
    painted(new SphereGeometry(0.08, 16, 10).translate(0, up(0.65), 0), iron),
  ]
  for (const s of arms) {
    parts.push(
      rod(
        [
          [s * 0.09, up(0.12), 0],
          [s * 0.17, up(0.3), 0],
          [s * 0.36, up(0.5), 0],
          [s * 0.66, up(0.64), 0],
          [s * 0.97, up(0.67), 0],
          [s * 1.25, up(0.58), 0],
          [s * 1.4, up(0.4), 0],
          [s * 1.38, up(0.22), 0],
          [s * 1.29, up(0.16), 0],
          [s * 1.23, up(0.24), 0],
          [s * 1.29, up(0.29), 0],
        ],
        0.046,
        0.026,
      ),
      painted(
        new SphereGeometry(0.055, 12, 8).scale(1, 1.25, 0.9).translate(s * 1.3, up(0.22), 0),
        iron,
      ),
      // Small volute in the angle between arm and shaft.
      rod(
        [
          [s * 0.31, up(0.44), 0],
          [s * 0.27, up(0.32), 0],
          [s * 0.18, up(0.33), 0],
          [s * 0.18, up(0.41), 0],
          [s * 0.23, up(0.4), 0],
        ],
        0.024,
        0.02,
      ),
      turned(
        [
          [0.012, up(-0.12)],
          [0.012, up(0.18)],
        ],
        6,
        iron,
      ).translate(s * reach, 0, 0),
      // Lantern: a small roof, a chimney and a bell with a rolled rim.
      turned(
        [
          [0.2, up(-0.615)],
          [0.238, up(-0.625)],
          [0.243, up(-0.6)],
          [0.225, up(-0.58)],
          [0.19, up(-0.525)],
          [0.15, up(-0.45)],
          [0.13, up(-0.39)],
          [0.124, up(-0.24)],
          [0.158, up(-0.215)],
          [0.162, up(-0.195)],
          [0.1, up(-0.16)],
          [0.06, up(-0.12)],
          [0.03, up(-0.09)],
          [0, up(-0.085)],
        ],
        20,
        (_x, y) => (y < up(-0.585) || (y < up(-0.19) && y > up(-0.25)) ? dark : rust),
      ).translate(s * reach, 0, 0),
    )
  }
  return fuse(...parts)
}
function bowls() {
  const g = fuse(
    ...arms.map((s) =>
      vase(
        [
          [0, collar - 0.95],
          [0.035, collar - 0.945],
          [0.045, collar - 0.92],
          [0.1, collar - 0.89],
          [0.155, collar - 0.81],
          [0.182, collar - 0.71],
          [0.185, collar - 0.61],
        ],
        20,
        (_x, y) => (y < collar - 0.915 ? 0x9a9a8c : y > collar - 0.65 ? 0xc6c7ba : 0xe8e8e1),
      ).translate(s * reach, 0, 0),
    ),
  )
  g.name = 'glazed-lantern'
  return g
}
// The cast-iron lamp before the door of Studium Louvre, one lantern on a slim
// shaft. A45560S gives its place and heights, and the air photograph of May 1925
// has it within a metre and a half.
export const doorLamp = { x: -16.25, z: 221.29 }
function doorPost() {
  const black = 0x2f3634
  return fuse(
    prism(
      [
        [0.285, 0],
        [0.285, 0.29],
        [0.262, 0.325],
        [0.262, 0.34],
      ],
      8,
      0x3d4744,
      Math.PI / 8,
    ),
    turned(
      [
        [0.24, 0.335],
        [0.245, 0.365],
        [0.215, 0.39],
        [0.17, 0.41],
        [0.165, 0.46],
        [0.19, 0.48],
        [0.19, 0.51],
        [0.145, 0.54],
        [0.128, 0.58],
        [0.155, 0.68],
        [0.172, 0.79],
        [0.168, 0.88],
        [0.135, 0.98],
        [0.125, 1.02],
        [0.14, 1.04],
        [0.14, 1.07],
        [0.112, 1.1],
        [0.104, 1.2],
        [0.068, 4.5],
        [0.085, 4.52],
        [0.085, 4.56],
        [0.066, 4.58],
        [0.062, 4.72],
        [0.09, 4.79],
        [0.125, 4.83],
        [0.128, 4.86],
        [0, 4.86],
      ],
      20,
      (x, y, z) => (y > 0.56 && y < 0.98 && Math.cos(Math.atan2(z, x) * 10) < -0.2 ? 0x202624 : black),
    ),
    // Hoop at the widest part, small ribs up the hood, and a finial.
    turned(
      [
        [0.205, 5.185],
        [0.222, 5.19],
        [0.226, 5.205],
        [0.222, 5.22],
        [0.2, 5.225],
      ],
      20,
      0x6d6a60,
    ),
    turned(
      [
        [0.05, 5.405],
        [0.055, 5.42],
        [0.03, 5.435],
        [0.036, 5.455],
        [0.02, 5.475],
        [0, 5.5],
      ],
      12,
      0x8c887b,
    ),
  )
}
function doorLantern() {
  const g = fuse(
    turned(
      [
        [0.118, 4.855],
        [0.135, 4.9],
        [0.168, 5.0],
        [0.196, 5.1],
        [0.212, 5.19],
      ],
      20,
      (_x, y) => (y < 4.9 ? 0xb4b2a4 : 0xe4e3dd),
    ),
    turned(
      [
        [0.212, 5.215],
        [0.192, 5.265],
        [0.15, 5.32],
        [0.1, 5.36],
        [0.06, 5.385],
        [0.045, 5.41],
      ],
      20,
      (x, _y, z) => (Math.cos(Math.atan2(z, x) * 8) > 0.86 ? 0x9b978a : 0xc9c5b6),
    ),
  )
  g.name = 'glazed-lantern'
  return g
}
// A twin of the avenue's concrete posts at the kerb before La Maîtrise. A47976 gives
// its line and its height. In May and June 1925 one stood at -41, 255.6 instead, in the
// air photograph and in A45560S. A47976, of September, looks right across that spot and
// has none, so ours follows September.
export const lawnPost = { x: 24.5, z: 245 }
// Another of the lamps with a single lantern stands on the walk south of
// Lambert's western garden. A45591S shows it whole, and no lamp of three
// lights near it.
export const gardenLamp = { x: -11.6, z: 197, size: 0.945 }
// Two more on the eastern kerb towards the river. A47087S shows one whole beside La Maîtrise's
// walk, A45593S the other before the Gant and Lambert gardens; both give 5.5 m. There is no lamp
// on the roadway of the quay: the air photograph and A45593S have nothing there.
export const quayLamps = [
  { x: 10.3, z: 186.8, size: 1 },
  { x: 9.35, z: 146.5, size: 1 },
]
// One more stood at the kerb before the east doorway of the Cour des Métiers. A45561S
// shows it from its foot to about 6 m, and the air photograph has it with its shadow. Which way its arms point is inferred.
export const courtPost = { x: 29.55, z: 494.82 }
const foot = ({ x, z, size }: typeof gardenLamp) => [x, groundHeight(x, z), z, size, size, size] as const
export function avenueLamps() {
  relief('avenue-post', post, lawnPost.x, 0, lawnPost.z, 1, 1, 1, 0xffffff, 110)
  relief('avenue-bowls', bowls, lawnPost.x, 0, lawnPost.z, 1, 1, 1, 0xffffff, 110)
  relief('avenue-post', post, courtPost.x, 0, courtPost.z, 1, 1, 1, 0xffffff, 90)
  relief('avenue-bowls', bowls, courtPost.x, 0, courtPost.z, 1, 1, 1, 0xffffff, 90)
  relief('door-post', doorPost, doorLamp.x, 0, doorLamp.z, 1, 1, 1, 0xffffff)
  relief('door-lantern', doorLantern, doorLamp.x, 0, doorLamp.z, 1, 1, 1, 0xffffff)
  for (const at of [gardenLamp, ...quayLamps]) {
    relief('door-post', doorPost, ...foot(at), 0xffffff)
    relief('door-lantern', doorLantern, ...foot(at), 0xffffff)
  }
  for (const [x, z, turn] of crossing) {
    relief('avenue-post', post, x, 0, z, 1, 1, 1, 0xffffff, turn)
    relief('avenue-bowls', bowls, x, 0, z, 1, 1, 1, 0xffffff, turn)
  }
  for (const row of [lampLine.west, lampLine.east])
    for (const [x, z] of row) {
      relief('avenue-post', post, x, 0, z, 1, 1, 1, 0xffffff, 90)
      relief('avenue-bowls', bowls, x, 0, z, 1, 1, 1, 0xffffff, 90)
    }
}

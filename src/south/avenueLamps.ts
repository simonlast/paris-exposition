// Concrete posts with two hanging lanterns along the southern avenue. A45578S
// shows one whole at close range; A47058S, A46722S, A45494 and A45492 agree
// with it on height, reach and place when all are solved together. The lanterns
// hang north and south of the post, in line with the road.
import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { relief } from '../kit.ts'
import { fuse, painted, turned, vase, type V3 } from '../southKit.ts'
import { prism } from './courtArt.ts'

export const lampLine = { x: 12.6, z: [316.7, 348, 379.3, 410.6, 441.9] }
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
function post() {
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
        (_x, y) => (y < collar - 0.915 ? 0x9a9a8c : y > collar - 0.65 ? 0xc6c7ba : 0xe9e8da),
      ).translate(s * reach, 0, 0),
    ),
  )
  g.name = 'glazed-lantern'
  return g
}
export function avenueLamps() {
  for (const s of arms)
    for (const z of lampLine.z) {
      relief('avenue-post', post, s * lampLine.x, 0, z, 1, 1, 1, 0xffffff, 90)
      relief('avenue-bowls', bowls, s * lampLine.x, 0, z, 1, 1, 1, 0xffffff, 90)
    }
}

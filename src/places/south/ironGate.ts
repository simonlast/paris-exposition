// Iron gateways with pennants beside the Diamantaires. A47963 shows both from the
// south: jambs of paired channels round a pale strip, collars, and a boxed lintel of
// pierced plates. The pattern of the plates and the backs are inferred.
import * as T from 'three'
import { both, box, group, relief } from '../../kit/kit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { fuse, painted, sheet, slab, type Paint, type V3 } from '../../kit/southKit.ts'
import { bar } from './diamantaires.ts'
import { blocks, decks, gates } from './ironGateSites.ts'

const iron = 0x71544a,
  dark = 0x4b3b39,
  pale = 0xd5d2cc
const high = 4,
  lintel = 2.95
// Open channel with its web at `x`, flanges reaching towards `s`.
function channel(x: number, z: number, s: number, paint: Paint, h: number) {
  return [
    // The web toward the avenue is painted pale. A45560S has it almost white.
    slab(x, 0, z, 0.014, h, 0.2, s > 0 ? pale : paint),
    ...both.map((q) => slab(x + s * 0.04, 0, z + q * 0.093, 0.08, h, 0.014, paint)),
  ]
}
// Weathered paint, streaked from the rivets down.
const rust = (c: number) => (x: number, y: number, z: number) =>
  shade(
    mix(c, 0x8b6248, 0.55 * cloud(x * 23 + z * 19, y * 1.7) ** 2),
    0.82 + 0.3 * cloud(z * 31 + x * 17, y * 7),
  )
function gateway(wide: number) {
  const parts: T.BufferGeometry[] = []
  for (const z of [-0.17, 0.17 - wide]) {
    parts.push(...channel(-0.042, z, -1, rust(dark), high), ...channel(0.034, z, 1, rust(iron), high))
    parts.push(slab(-0.004, 0, z, 0.062, high, 0.12, 0xb9b2a4))
    // Rivets up the flanges.
    for (let i = 0; i < 11; i++)
      for (const x of [-0.084, 0.076])
        for (const q of both)
          parts.push(
            painted(
              new T.SphereGeometry(0.011, 6, 4).translate(x, 0.2 + i * 0.3, z + q * 0.1),
              x < 0 ? dark : iron,
            ),
          )
    for (const y of [lintel - 0.04, high - 0.1])
      parts.push(
        slab(0, y, z, 0.33, 0.06, 0.32, 0xbdb5a6),
        slab(0, y + 0.06, z, 0.3, 0.015, 0.29, 0xcac3b4),
      )
    parts.push(slab(0, high, z, 0.26, 0.03, 0.25, dark), slab(0, -0.01, z, 0.3, 0.04, 0.29, 0x5b5049))
    // Bolt box half way up, on the avenue side.
    parts.push(slab(0.145, 1.02, z, 0.06, 0.42, 0.13, iron))
  }
  // Lintel: soffit, then an open crate of pale boards with a pierced plate
  // set in the middle of every opening, so that each has a deep shadow.
  const from = -0.28,
    to = 0.28 - wide,
    long = from - to,
    middle = (from + to) / 2
  parts.push(
    slab(0, lintel - 0.06, middle, 0.2, 0.09, long, iron),
    slab(0, lintel + 0.03, middle, 0.24, 0.03, long, pale),
  )
  const columns = 6,
    w = long / columns,
    h = (high - lintel - 0.1) / 2
  const board = (x: number, y: number, z: number) =>
    shade(pale, 0.8 + 0.28 * cloud(z * 9 + x * 4, y * 9))
  for (let i = 0; i <= columns; i++)
    parts.push(slab(0, lintel + 0.05, to + i * w, 0.12, 2 * h + 0.03, 0.045, board))
  for (let j = 0; j <= 2; j++)
    parts.push(slab(0, lintel + 0.05 + j * h, middle, 0.13, 0.045, long, board))
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < 2; j++) {
      // A quarter disc with a small round hole in each opening, turned about.
      const turn = ((i + 2 * j) % 4) * (Math.PI / 2)
      const plate = new T.Shape()
      plate.moveTo(0, 0)
      plate.absarc(0, 0, 0.25, 0, Math.PI / 2, false)
      plate.lineTo(0, 0)
      const hole = new T.Path()
      hole.absarc(0.1, 0.1, 0.045, 0, 2 * Math.PI, true)
      plate.holes.push(hole)
      const g = new T.ExtrudeGeometry(plate, { depth: 0.03, bevelEnabled: false, curveSegments: 14 })
        .translate(-0.17, -0.17, -0.015)
        .rotateZ(turn)
        .rotateY(Math.PI / 2)
        .translate(0.03, lintel + 0.07 + (j + 0.5) * h, to + (i + 0.5) * w)
      g.deleteAttribute('uv')
      parts.push(painted(g, board))
    }
  return fuse(...parts)
}
// Slanting staff with the French colours, rolled close to it.
function pennant() {
  const root: V3 = [-0.4, 3.02, 0.18],
    end: V3 = [1.36, 5.2, 0.36]
  const at = (t: number): V3 => root.map((v, k) => v + (end[k] - v) * t) as V3
  // The cloth is laced to the upper part of the staff. It is gathered close there
  // and hangs loose only at its lower end, where two points of it droop.
  const loose = (u: number) => 0.075 * Math.min(1, 6 * (1 - u)) + 0.17 * Math.max(0, 1 - 2.2 * u)
  return fuse(
    bar(root, end, 0.024, 0x3f3a36),
    sheet(
      64,
      14,
      (u, v): V3 => {
        const p = at(0.4 + 0.59 * u),
          lace = 0.012 * Math.abs(Math.sin(u * 14 * Math.PI)) * (1 - v),
          points = 1 + 0.25 * Math.sin(u * 23 + 1) * v,
          fall = v * loose(u) * points + lace,
          fold = (0.018 + 0.1 * fall) * Math.sin(19 * u + 4 * v) * v
        return [
          p[0] + 0.35 * fall + 0.4 * fold,
          p[1] - 0.93 * fall,
          p[2] + fold + 0.05 * Math.sin(3.1 * v) * loose(u),
        ]
      },
      // Blue at the point of the staff, then white and red, A47963.
      (x, y, z) => {
        const along = (x + y - 4.2) / 2.3
        const dye = along > 0.67 ? 0x34436c : along > 0.34 ? 0xe3e1dc : 0xa8382f
        return shade(dye, 0.86 + 0.2 * cloud(x * 16 + z * 30, y * 14))
      },
      true,
    ),
  )
}
function head() {
  const q = new T.Shape()
  q.moveTo(-0.1, 0)
  q.lineTo(0.1, 0)
  q.lineTo(0.1, 0.1)
  q.absarc(0, 0.1, 0.1, 0, Math.PI, false)
  const g = new T.ExtrudeGeometry(q, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
    curveSegments: 12,
  }).translate(0, 0, -0.06)
  g.deleteAttribute('uv')
  return painted(g, 0xd6d3cd)
}
export function ironGates() {
  for (const [w, e, n, s, h] of decks) box((w + e) / 2, 0, (n + s) / 2, e - w, h, s - n, 0xcfc7b7)
  for (const [w, e, n, s, h] of blocks) box((w + e) / 2, 0, (n + s) / 2, e - w, h, s - n, 0xc4bcab)
  gates.forEach(({ x, y, z, wide, tall }, n) =>
    group(x, y, z, 0, () => {
      // A round-headed pale board stands on the near jamb of the farther gate.
      if (n) relief('iron-gate-head', head, 0, tall * high + 0.02, -0.17, 1, 1, 1, 0xffffff)
      relief('iron-gate' + wide, () => gateway(wide), 0, 0, 0, 1, tall, 1, 0xffffff)
      relief('iron-gate-pennant', pennant, 0, (tall - 1) * high, 0, 1, 1, 1, 0xffffff)
    }),
  )
}

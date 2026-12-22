// Iron gateways with pennants beside the Diamantaires. A47963 shows both from the
// south: jambs of paired channels round a pale strip, collars, and a boxed lintel of
// pierced plates. The pattern of the plates and the backs are inferred.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import { fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { bar } from './diamantaires.ts'
import { blocks, decks, gates } from './ironGateSites.ts'

const iron = 0x71544a,
  dark = 0x4b3b39,
  pale = 0xd8d2c4
const high = 3.4,
  lintel = 2.52
// Open channel with its web at `x`, flanges reaching towards `s`.
function channel(x: number, z: number, s: number, paint: number, h: number) {
  return [
    // The web toward the avenue is painted pale. A45560S has it almost white.
    slab(x, 0, z, 0.016, h, 0.3, s > 0 ? pale : paint),
    ...both.map((q) => slab(x + s * 0.055, 0, z + q * 0.142, 0.11, h, 0.016, paint)),
  ]
}
function gateway(wide: number) {
  const parts: T.BufferGeometry[] = []
  for (const z of [-0.17, 0.17 - wide]) {
    parts.push(...channel(-0.06, z, -1, dark, high), ...channel(0.05, z, 1, iron, high))
    parts.push(slab(-0.005, 0, z, 0.1, high, 0.17, pale))
    // Rivets up the flanges.
    for (let i = 0; i < 11; i++)
      for (const x of [-0.115, 0.105])
        for (const q of both)
          parts.push(
            painted(
              new T.SphereGeometry(0.011, 6, 4).translate(x, 0.2 + i * 0.3, z + q * 0.151),
              x < 0 ? dark : iron,
            ),
          )
    for (const y of [lintel - 0.04, high - 0.1])
      parts.push(
        slab(0, y, z, 0.44, 0.075, 0.42, 0xbdb5a6),
        slab(0, y + 0.075, z, 0.4, 0.015, 0.38, 0xcac3b4),
      )
    parts.push(slab(0, high, z, 0.36, 0.03, 0.34, dark), slab(0, -0.01, z, 0.42, 0.05, 0.4, 0x5b5049))
    // Bolt box half way up, on the avenue side.
    parts.push(slab(0.2, 1.35, z, 0.07, 0.5, 0.16, iron))
  }
  // Lintel: soffit, then two faces of pierced plates in a pale frame.
  const from = -0.34,
    to = 0.34 - wide,
    long = from - to,
    middle = (from + to) / 2
  parts.push(
    slab(0, lintel - 0.06, middle, 0.3, 0.09, long, iron),
    slab(0, lintel + 0.03, middle, 0.34, 0.03, long, pale),
  )
  const columns = 7,
    w = long / columns,
    h = (high - lintel - 0.1) / 2
  for (const s of both) {
    const x = s * 0.15
    for (let i = 0; i <= columns; i++)
      parts.push(slab(x, lintel + 0.05, to + i * w, 0.05, 2 * h + 0.03, 0.035, pale))
    for (let j = 0; j <= 2; j++)
      parts.push(slab(x, lintel + 0.05 + j * h, middle, 0.055, 0.035, long, pale))
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < 2; j++) {
        // A quarter disc and a small round in each opening, turned about.
        const turn = ((i + 2 * j) % 4) * (Math.PI / 2)
        const plate = new T.Shape()
        plate.moveTo(0, 0)
        plate.absarc(0, 0, 0.27, 0, Math.PI / 2, false)
        plate.lineTo(0, 0)
        const hole = new T.Path()
        hole.absarc(0.11, 0.11, 0.05, 0, 2 * Math.PI, true)
        plate.holes.push(hole)
        const g = new T.ExtrudeGeometry(plate, { depth: 0.014, bevelEnabled: false, curveSegments: 14 })
          .translate(-w / 2 + 0.02, -h / 2 + 0.02, -0.007)
          .rotateZ(turn)
          .rotateY(Math.PI / 2)
          .translate(x, lintel + 0.07 + (j + 0.5) * h, to + (i + 0.5) * w)
        g.deleteAttribute('uv')
        parts.push(painted(g, (i + j) % 2 ? pale : 0xc9c2b3))
      }
  }
  return fuse(...parts)
}
// Slanting staff with a long two-coloured pennant.
function pennant() {
  const root: V3 = [-0.42, 2.45, 0.24],
    end: V3 = [1.22, 4.5, 0.42]
  const at = (t: number): V3 => root.map((v, k) => v + (end[k] - v) * t) as V3
  // The cloth is laced to the upper half of the staff and narrows to its tip.
  return fuse(
    bar(root, end, 0.034, 0x3f3a36),
    sheet(
      40,
      8,
      (u, v): V3 => {
        const p = at(0.42 + 0.58 * u),
          fall = 0.3 * v * Math.pow(1 - u, 0.8) * (0.75 + 0.25 * Math.sin(5 * u + 1)),
          wave = 0.12 * fall * Math.sin(9 * u + 3 * v)
        return [p[0] + 0.75 * fall, p[1] - 0.62 * fall + 0.4 * wave, p[2] + wave]
      },
      (x, y) => (x + y > 4.1 ? 0x66778f : 0xe6e1d5),
      true,
    ),
  )
}
export function ironGates() {
  for (const [w, e, n, s, h] of decks) box((w + e) / 2, 0, (n + s) / 2, e - w, h, s - n, 0xcfc7b7)
  for (const [w, e, n, s, h] of blocks) box((w + e) / 2, 0, (n + s) / 2, e - w, h, s - n, 0xc4bcab)
  for (const { x, y, z, wide } of gates)
    group(x, y, z, 0, () => {
      relief('iron-gate' + wide, () => gateway(wide), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('iron-gate-pennant', pennant, 0, 0, 0, 1, 1, 1, 0xffffff)
    })
}

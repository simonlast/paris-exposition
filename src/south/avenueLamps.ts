// Concrete posts with two hanging lanterns along the southern avenue. Form
// from A45494 and A45578S. Their places come from every plate that shows one or
// a clear stretch of kerb: A45492, A45494, A47957S, A46200 and A46213S agree on
// posts about 32 m apart.
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { relief } from '../kit.ts'
import { fuse, painted, turned, vase } from '../southKit.ts'
import { prism } from './courtArt.ts'

export const lampLine = { x: 11, z: [312, 344.5, 377.4, 408.5, 440.5] }
const concrete = 0xb9b3a4,
  iron = 0x3d423f
const arms = [-1, 1]

function post() {
  const parts = [
    prism(
      [
        [0.27, 0],
        [0.255, 1.42],
        [0.2, 1.56],
        [0.125, 7.1],
        [0.125, 7.12],
      ],
      8,
      concrete,
      Math.PI / 8,
    ),
    turned(
      [
        [0.14, 7.1],
        [0.14, 7.2],
        [0.09, 7.24],
        [0.07, 7.62],
        [0.1, 7.66],
        [0.06, 7.72],
      ],
      10,
      iron,
    ),
    vase(
      [
        [0, 7.7],
        [0.07, 7.74],
        [0.09, 7.82],
        [0.06, 7.9],
        [0, 7.93],
      ],
      10,
      iron,
    ),
  ]
  for (const s of arms) {
    // One bent bar rises from the collar, turns over and drops to the lantern.
    const curve = Array.from({ length: 8 }, (_, i) => {
      const t = (i / 7) * Math.PI
      return new Vector3(s * (0.25 - 0.19 * Math.cos(t)), 7.42 + 0.42 * Math.sin(t), 0)
    })
    const bar = new CatmullRomCurve3([
      new Vector3(s * 0.06, 7.2, 0),
      ...curve,
      new Vector3(s * 0.44, 7.12, 0),
    ])
    parts.push(painted(new TubeGeometry(bar, 18, 0.022, 5), iron))
    parts.push(
      turned(
        [
          [0, 6.68],
          [0.19, 6.68],
          [0.21, 6.7],
          [0.17, 6.78],
          [0.1, 6.94],
          [0.09, 7.08],
          [0.03, 7.14],
        ],
        12,
        iron,
      ).translate(s * 0.44, 0, 0),
    )
  }
  return fuse(...parts)
}
function bowls() {
  const g = fuse(
    ...arms.map((s) =>
      vase(
        [
          [0, 6.46],
          [0.09, 6.48],
          [0.15, 6.56],
          [0.17, 6.69],
        ],
        12,
        0xf2ecd8,
      ).translate(s * 0.44, 0, 0),
    ),
  )
  g.name = 'glazed-lantern'
  return g
}
export function avenueLamps() {
  for (const s of arms)
    lampLine.z.forEach((z, i) => {
      const bearing = (i % 2 ? 35 : -35) * s
      relief('avenue-post', post, s * lampLine.x, 0, z, 1.04, 1.04, 1.04, 0xffffff, bearing)
      relief('avenue-bowls', bowls, s * lampLine.x, 0, z, 1.04, 1.04, 1.04, 0xffffff, bearing)
    })
}

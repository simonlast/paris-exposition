import { thicket } from '../../plants/bedding.ts'
import { cone, grassPlot, hedge } from '../../plants/gardens.ts'
import * as T from 'three'
import { both, box, drum, group, oval, prism, relief, sized } from '../../kit/kit.ts'
import { streetLamp } from '../honour/street.ts'
import { belgianSteps } from '../../world/model.ts'

// What stands on the ground south of the Belgian hall, in the hall's own frame.
// Places are read from A47136S by dropping each foot onto the ground, and
// A45555 confirms the hedge, the cypresses and the lamp.
const { sideWing } = belgianSteps
const soil = 0x40372a

export function belgianGround() {
  const { x, half, from, to } = belgianSteps.hedge
  // A bank of grass rises from the road to the foot of the clipped hedge.
  const low = 0.04,
    high = 0.32
  const edge: [number, number][] = [
    [x, from + 0.3],
    [9.1, 3.05],
    [9.85, 2.47],
    [10.5, 1.1],
    [11.15, -2.8],
    [12.2, -7],
    [12.9, -11.8],
    [13.4, -19.9],
    [13.3, to],
    [x, to],
  ]
  grassPlot('belgian-bank', edge, (u, v) => {
    const out = u - x - half,
      end = v > from ? Math.max(0, 1 - (v - from) / 0.7) : 1
    return low + (high - low) * end * Math.max(0, 1 - Math.max(0, out) / 2)
  })
  hedge(x, (from + to) / 2, 2 * half, from - to, 0.68, 0.18)
  // The bed between the hall and its low wall, a tangle before each window. Its edge is as
  // pale as the wall (A47136S), with earth only on top.
  const inner = sideWing.half
  box(inner + 0.1, 0.56, (sideWing.front + sideWing.back) / 2, 0.24, 0.49, 8, 0xd8d3cb)
  box(inner + 0.09, 1.04, (sideWing.front + sideWing.back) / 2, 0.2, 0.02, 7.9, soil)
  const pitch = (sideWing.front - sideWing.back - 0.45) / 3
  for (let i = 0; i < 3; i++) {
    const z = sideWing.front - 0.27 - (i + 0.5) * pitch
    thicket('foliage', [inner + 0.18, z + 0.75], [inner + 0.18, z - 0.75], 14, {
      y: 1.05,
      size: 1.1,
      depth: 0.58,
      uneven: 0.4,
      shade: 0.1,
    })
    thicket('pelargonium', [inner + 0.3, z + 0.7], [inner + 0.3, z - 0.7], 9, {
      y: 1.05,
      size: 0.8,
      depth: 0.4,
      uneven: 0.4,
      colours: [0xc98a86, 0xb86a62, 0xd8b2a6],
    })
  }
  for (const [u, v, r, h] of [
    [8.15, -10.6, 0.27, 2.4],
    [8.15, -11.7, 0.22, 1.7],
    [8.2, -24.4, 0.28, 2.3],
  ])
    cone(u, v, r, h)
  // Its height follows from its foot in A47136S: 8 m to the top of the arms.
  const post = belgianSteps.lamp
  group(post.x, 0, post.z, 0, () => sized(0.812, lamp))
  // An ordinary street lantern at the edge of the grass, A47136S.
  streetLamp(belgianSteps.lantern.x, belgianSteps.lantern.z)
}

// Out and up from the collar, over, then down to the lantern.
const lampArm = () =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      [
        [0.08, 9.3],
        [0.3, 9.42],
        [0.5, 9.68],
        [0.68, 9.9],
        [0.88, 9.98],
        [1.06, 9.9],
        [1.17, 9.72],
        [1.2, 9.5],
        [1.2, 9.12],
      ].map(([out, y]) => new T.Vector3(0, y, out)),
    ),
    48,
    0.032,
    10,
  )

// The city's double lamp: a tapering eight-sided shaft on a taller foot, with
// two bell lanterns hung from scrolled arms.
function lamp() {
  const x = 0,
    z = 0
  const shaft = 0xb9b7ad,
    iron = 0x6d6d68
  prism(x, 0, z, 1.22, 0.15, 0x6f6a61)
  prism(x, 0.12, z, 0.39, 0.34, shaft, 8, 0.97)
  prism(x, 0.44, z, 0.375, 1.4, shaft, 8, 0.96)
  prism(x, 1.84, z, 0.36, 0.12, shaft, 8, 0.76)
  prism(x, 1.95, z, 0.268, 7.17, shaft, 8, 0.58)
  drum(x, 9.1, z, 0.2, 0.1, iron, 16)
  drum(x, 9.2, z, 0.13, 0.5, iron, 12, 0.7)
  drum(x, 9.52, z, 0.15, 0.06, iron, 16)
  oval(x, 9.7, z, 0.26, 0.26, 0.26, iron)
  for (const s of both) {
    relief('belgian-lamp-arm', lampArm, x, 0, z, 1, 1, 1, iron, s < 0 ? 180 : 0)
    const v = z + s * 1.2
    drum(x, 9.12, v, 0.24, 0.07, iron, 16, 0.6)
    drum(x, 8.84, v, 0.16, 0.3, iron, 16, 0.85)
    drum(x, 8.62, v, 0.36, 0.24, iron, 20, 0.45)
    drum(x, 8.57, v, 0.38, 0.05, iron, 20)
    oval(x, 8.24, v, 0.44, 0.62, 0.44, 0xe6e2d2)
  }
}

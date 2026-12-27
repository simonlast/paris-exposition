import type { P } from '../outer/alsace.ts'
import type { Site } from '../../kit/sculptureSites.ts'
import { frames, toSite } from './plan.ts'
import { bay, column, entry, letters, porch, saw, teeth, wall } from './tousPlan.ts'

// The glazed panels of the Maison de Tous, copied from A47995 and A47987S by tools/tous.py.
type Place = { cast: string; name: string; y: number; out?: number; wide?: number; reach?: number }
// On the wall from a to b, left to right for someone outside, u metres along it.
function on(a: P, b: P, u: number, { cast, name, y, out = 0, wide, reach = 45 }: Place): Site {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [c, s] = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]
  const [x, z] = toSite('IX', a[0] + c * u - s * out, a[1] + s * u + c * out)
  return {
    name: `Maison de Tous · ${name}`,
    cast: `tous-${cast}`,
    stuff: 'tousTile',
    x,
    y,
    z,
    facing: -((Math.atan2(s, c) * 180) / Math.PI + frames.IX.bearing),
    ...(wide ? { wide } : {}),
    reach,
  }
}
const length = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1])
const corner: P = [wall.east, wall.north]
const words = { cast: 'letters', y: letters.low, out: -0.036, reach: 60 }
const [cx, cz] = toSite('IX', column.x, column.z)
export const tousCasts: Site[] = [
  on([porch.east, porch.north], [wall.east - 0.13, porch.in], 1.1575, {
    cast: 'pair',
    name: 'Two porters',
    y: 2.69,
  }),
  on([porch.east, 16.31], [porch.east, 14], 1.095, { cast: 'three', name: 'Three women', y: 3.5 }),
  on([wall.east, wall.south], corner, (letters.from + letters.to) / 2, {
    ...words,
    name: 'Name on the east side',
  }),
  on(corner, [wall.west, wall.north], 0.02 + (letters.wide * letters.shrink) / 2, {
    ...words,
    name: 'Name on the street side',
    wide: letters.shrink,
  }),
  ...teeth.map(({ point, valley, right }, i) => {
    const w = length(point, valley),
      long = w > 2
    return on(right ? valley : point, right ? point : valley, w / 2, {
      cast: long ? 'frieze-long' : 'frieze',
      name: `Flowers over window ${i + 1}`,
      y: 2.373,
      wide: w / (long ? 2.87 : 1.33),
      reach: 25,
    })
  }),
  on(
    [saw[saw.length - 1][0], entry.back],
    [bay.from, entry.back],
    (saw[saw.length - 1][0] - bay.from) / 2,
    {
      cast: 'frieze-long',
      name: 'Flowers over the entrance',
      y: 2.373,
      wide: (saw[saw.length - 1][0] - bay.from) / 2.87,
      reach: 25,
    },
  ),
  on([bay.from + 0.02, entry.back], [bay.from + 0.02, 4], 0.79, {
    cast: 'frieze',
    name: 'Flowers beside the entrance',
    y: 2.2,
    wide: 1.55 / 1.33,
    reach: 25,
  }),
  ...(['ring', 'ring-low'] as const).map((cast): Site => ({
    name: `Maison de Tous · Column, ${cast === 'ring' ? 'upper' : 'lower'} ring`,
    cast: `tous-${cast}`,
    stuff: 'tousTile',
    x: cx,
    y: cast === 'ring' ? 2.3 : 0.385,
    z: cz,
    facing: 135,
    scale: column.r / 0.2883,
    reach: 30,
  })),
]

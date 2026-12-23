import { drum, relief, within } from '../kit.ts'
import { outerFrames } from '../outer/frames.ts'
import { posts } from '../outer/ussrPlan.ts'
import { turned } from '../southKit.ts'
import { raise } from './mast.ts'

// Flags whose building does not put them up itself. Each was placed along its
// line of sight in a photograph.
export function strayFlags() {
  soviet()
  turkish()
}

// A45530 shows it over the bridge shops, red with gold by the head of the staff.
// The line of sight meets the staff of the Soviet pavilion to half a metre.
// A73765X shows it again from across the river, beside the same iron tower.
function soviet() {
  const [x, z] = posts[0]
  within(outerFrames.URSS(), () => raise('square', 'soviet', x, 28.1, z + 0.14, 0.05, { size: 1.65, begin: 12.4 }))
}

// A45418: a white pole with a red band wound round it and a red flag with
// something white, behind the tent roof. Its line crosses the east end of the
// Turkish pavilion, where its top would be 16 m up.
function turkish() {
  const x = -102.5,
    z = -84,
    from = 7,
    tall = 9
  relief(
    'turkish-pole',
    () => {
      const rows = 90
      return turned(
        Array.from({ length: rows + 1 }, (_, i): [number, number] => [0.11 - (0.03 * i) / rows, (tall * i) / rows]),
        24,
        (px, y, pz) => ((((Math.atan2(px, pz) / Math.PI / 2 + y / 0.62) % 1) + 1) % 1 < 0.5 ? 0xa63a33 : 0xeee8dc),
      )
    },
    x,
    from,
    z,
    1,
    1,
    1,
    0xffffff,
  )
  drum(x, from + tall, z, 0.19, 0.14, 0x4b3a2c, 12)
  raise('square', 'turkey', x, from + tall - 0.35, z, 0.1, { size: 1.5, begin: 11 })
}

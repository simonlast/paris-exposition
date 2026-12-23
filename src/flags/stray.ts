import { drum, relief, within } from '../kit.ts'
import { outerFrames } from '../outer/frames.ts'
import { posts } from '../outer/ussrPlan.ts'
import { turned } from '../southKit.ts'
import { mast, raise } from './mast.ts'

// Flags whose building does not put them up itself. Each was placed along its
// line of sight in a photograph.
export function strayFlags() {
  soviet()
  japan()
}

// A45530 shows it over the bridge shops, red with gold by the head of the staff.
// The line of sight meets the staff of the Soviet pavilion to half a metre.
// A73765X shows it again from across the river, beside the same iron tower.
function soviet() {
  const [x, z] = posts[0]
  within(outerFrames.URSS(), () =>
    raise('square', 'soviet', x, 28.1, z + 0.14, 0.05, { size: 1.65, begin: 6.2 }),
  )
}

// The sun of Japan, on a mast painted black and white before the west fence of its house.
// The air photograph D-117_0024 of 9 October shows the whole of it, 18.7 m high with 4.8 m
// of hoist. A45712S shows its bands of 57 cm and the white cloth over the roof, and its
// line of sight passes 1.2 m from the foot seen from the air. The plan from the air of
// 24 May doesn't have it yet. In both the cloth is blown towards the river.
function japan() {
  mast(
    {
      height: 18.7,
      foot: 0.11,
      tip: 0.055,
      colour: 0xe2ded2,
      bands: { high: 0.57, colour: 0x24221f },
      cleat: 1.2,
    },
    17.2,
    0,
    -101.7,
    { kind: 'limp', design: 'japan', drop: 0.1, size: 1.85, bearing: 120, begin: 8.6 },
  )
}

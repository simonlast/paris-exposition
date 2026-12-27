import { japanMast } from '../../places/cours/plan.ts'
import { relief, within } from '../kit.ts'
import { outerFrames } from '../../places/outer/frames.ts'
import { post as leaning } from '../../places/outer/grecePlan.ts'
import { posts } from '../../places/outer/ussrPlan.ts'
import { turned } from '../southKit.ts'
import { mast, raise } from './mast.ts'

// Flags whose building does not put them up itself. Each was placed along its
// line of sight in a photograph.
export function strayFlags() {
  soviet()
  japan()
  greece()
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

// The sun of Japan, on a mast painted black and white before the gate of its house. It stands
// between two rough posts, close up in CNAM-II-82. The air photograph D-117_0024 of 9 October
// shows the whole of it, with 4.8 m of hoist, and A45712S the white cloth over the roof. The
// three lines of sight meet within half a metre. Bands measure 52 cm in the first plate and
// 57 in the last. The plan from the air of 24 May doesn't have the mast yet. In both plates
// with the cloth it is blown towards the river.
function japan() {
  const { x, z } = japanMast
  mast(
    {
      height: 18.7,
      foot: 0.09,
      tip: 0.05,
      colour: 0xe2ded2,
      bands: { first: 0.41, high: 0.545, colour: 0x24221f },
      cleat: 2.25,
    },
    x,
    0,
    z,
    { kind: 'limp', design: 'japan', drop: 0.1, size: 1.85, bearing: 120, begin: 21 },
  )
  for (const s of [-1, 1])
    relief(
      'japan-mast-post',
      post,
      x + s * 0.735 * 0.2,
      0,
      z - s * 0.678 * 0.2,
      1,
      1,
      1,
      0xffffff,
      s * 40,
    )
}
// On the staff of the leaning pier. The air photograph D-117_0024 of 9 October shows a pale cloth
// a metre below its head, about 1.4 by 2 m. That film renders blue as pale and shows no pattern,
// so the flag of the republic on land, a white cross on blue, is inferred.
function greece() {
  within(outerFrames.Grèce(), () =>
    raise('limp', 'greece', leaning.x, 12.65, leaning.z, 0.036, { size: 0.54, bearing: 120, begin: 33 }),
  )
}
// A length of trunk, hewn by eye and grey from the weather.
const post = () =>
  turned(
    [
      [0.112, 0],
      [0.106, 0.5],
      [0.11, 1.1],
      [0.102, 1.7],
      [0.104, 2.07],
      [0.09, 2.1],
      [0, 2.11],
    ],
    9,
    0xa3988a,
  )

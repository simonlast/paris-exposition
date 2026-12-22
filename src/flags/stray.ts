import { drum, relief, within } from '../kit.ts'
import { outerFrames } from '../outer/frames.ts'
import { posts } from '../outer/ussrPlan.ts'
import { turned } from '../southKit.ts'
import { raise } from './mast.ts'

// Flags whose building does not put them up itself. Each was placed along its
// line of sight in a photograph.
export function strayFlags() {
  soviet()
}

// A45530 shows it over the bridge shops, red with gold by the head of the staff.
// The line of sight meets the staff of the Soviet pavilion to half a metre.
// A73765X shows it again from across the river, beside the same iron tower.
function soviet() {
  const [x, z] = posts[0]
  within(outerFrames.URSS(), () =>
    raise('square', 'soviet', x, 28.1, z + 0.14, 0.05, { size: 1.65, begin: 28.7 }),
  )
}

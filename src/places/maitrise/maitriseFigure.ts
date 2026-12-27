// The block under the stone nude on the lawn (A45499S, A45572S, A45532S).
import { box, group } from '../../kit/kit.ts'
import { lawnNude } from '../../kit/sculptureSites.ts'

// Only the plain block. The stone itself is a cast, see sculptureSites.ts.
export function maitriseFigure() {
  group(lawnNude.x, 0, lawnNude.z, 0, () => box(0, 0, 0, 0.84, lawnNude.block, 0.92, 0xd0cabd))
}

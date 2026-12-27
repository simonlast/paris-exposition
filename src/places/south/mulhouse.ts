// The Mulhouse, Lyon, Roubaix and Nancy group. Dimensions of the first two and of
// Vacherot's garden come from cameras fitted jointly to plates A45578S, A45549S,
// A47957S, A45514 and A47055S. World coordinates are used throughout.
import type { Place } from '../../world/model.ts'
import { group, sized } from '../../kit/kit.ts'
import { house } from './mulhouseHouse.ts'
import { seat } from './mulhouseSites.ts'
import { lyon } from './lyon.ts'
import { vacherot } from './vacherot.ts'
import { nancy } from './nancy.ts'
import { roubaix } from './roubaix.ts'

const parts: Record<string, () => void> = {
  '14': nancy,
  '15': lyon,
  '16': roubaix,
  '17': () => {
    group(seat.x, 0, seat.z, 0, () =>
      sized(seat.scale, () => group(-seat.drawn.x, 0, -seat.drawn.z, 0, house)),
    )
    vacherot()
  },
}
export function mulhouse(p: Place): boolean {
  const draw = parts[p.ref]
  if (!draw) return false
  group(-p.x, 0, -p.z, 0, draw)
  return true
}

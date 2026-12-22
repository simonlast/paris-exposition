// The Mulhouse, Lyon, Roubaix and Nancy group. Dimensions of the first two and of
// Vacherot's garden come from cameras fitted jointly to plates A45578S, A45549S,
// A47957S, A45514 and A47055S. World coordinates are used throughout.
import type { Place } from '../model.ts'
import { group, sized } from '../kit.ts'
import { house } from './mulhouseHouse.ts'
import { lyon } from './lyon.ts'
import { vacherot as frame } from './mulhouseSites.ts'
import { vacherot } from './vacherot.ts'
import { nancy } from './nancy.ts'
import { roubaix } from './roubaix.ts'

const parts: Record<string, () => void> = {
  '14': nancy,
  '15': lyon,
  '16': roubaix,
  '17': () => {
    house()
    const { cx, cz, x, z, scale } = frame
    group(x, 0, z, 0, () => sized(scale, () => group(-cx, 0, -cz, 0, vacherot)))
  },
}
export function mulhouse(p: Place): boolean {
  const draw = parts[p.ref]
  if (!draw) return false
  group(-p.x, 0, -p.z, 0, draw)
  return true
}

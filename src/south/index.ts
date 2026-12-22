// Dispatch the south esplanade. The caller has already moved to the plot centre,
// with x east and z south.
import { brickShops, danishLedge } from './brickShops.ts'
import { copenhague } from './copenhagen.ts'
import type { Place } from '../model.ts'
import { towers } from './towers.ts'
import { court } from './court.ts'
import { mulhouse } from './mulhouse.ts'
import { sevres } from './sevres.ts'
import { hotels } from './hotels.ts'
import { gardenPavilions } from './gardenPavilions.ts'
import { louvre } from './louvre.ts'
import { diamantaires } from './diamantaires.ts'
import { christofle } from './christofle.ts'
import { number42 } from './number42.ts'
import { domePavilion } from './domePavilion.ts'
import { goldscheider } from './goldscheider.ts'

const builders: Record<string, (p: Place) => boolean> = {
  '6': towers,
  '7': towers,
  '8': towers,
  '20': towers,
  '21': towers,
  '22': towers,
  '23': towers,
  '1': court,
  '2': court,
  '3': court,
  '4': court,
  '9': court,
  '14': mulhouse,
  '15': mulhouse,
  '16': mulhouse,
  '17': mulhouse,
  '18': sevres,
  '37': sevres,
  '37a': sevres,
  '37b': sevres,
  '10': gardenPavilions,
  '11': gardenPavilions,
  '12': gardenPavilions,
  '13': gardenPavilions,
  '19': hotels,
  '36': diamantaires,
  '41': goldscheider,
  '42': number42,
  '45': christofle,
  '38': domePavilion,
  '39': louvre,
  '43': (p) => {
    if (p.z > 170) danishLedge()
    return copenhague(p)
  },
  '49': brickShops,
}
export const onEsplanade = (p: Place) =>
  Math.abs(p.x) < 130 &&
  (p.z > 200 || p.ref === '43' || p.ref === '45' || (p.ref === '49' && p.d > p.w)) &&
  p.ref in builders
export const south = (p: Place) => onEsplanade(p) && builders[p.ref](p)

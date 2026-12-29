import { entrance } from '../src/app/flight.ts'
import { sites } from '../src/kit/sculptureSites.ts'

// Statues that stand further from the entrance than their reach open in their light version, and their
// pictures come behind the door (`loadSculpture` in src/kit/sculpture.ts). While developing there is no
// light version, so all pictures are asked for at once. The list of the first view has to be that of a visitor.
const close = ({ x, z, reach = 55 }) => Math.hypot(x - entrance.x, z - entrance.z) < 1.25 * reach
const near = new Set(sites.filter(close).map(({ cast }) => cast))
const far = new Set(sites.map(({ cast }) => cast).filter((cast) => !near.has(cast)))
/** Whether a picture, by its name, belongs to a statue that comes behind the door. */
export const ofFarStatue = (name) =>
  far.has(/^sculpture\/(.*)-(?:normal|shade|tone|colour)\.webp$/.exec(name)?.[1])

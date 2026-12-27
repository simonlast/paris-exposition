import { druggetField, floated, grain } from '../../places/cours/fields.ts'
import { beaten } from '../../places/bridge/shops/dumasMetal.ts'
import { carvedArch } from '../../places/bridge/galleryOrnament.ts'
import { hazeMap } from '../../renderer/hazeMap.ts'
import type { ArchName } from '../../places/bridge/bridgeArches.ts'

// What `beforehand` can ask for. A maker takes tens of milliseconds, needs nothing of the page
// and gives the same at every visit: lists of numbers, or an object of such lists.
export const makers = {
  haze: hazeMap,
  floated,
  drugget: druggetField,
  grain,
  dumas: beaten,
}
/** One face of the carving over an arch of the bridge, by arch and place. */
export type Arch = `${ArchName} ${number}`
export const make = (name: Name) => {
  if (name in makers) return makers[name as keyof typeof makers]()
  const [arch, place] = name.split(' ')
  return carvedArch(arch as ArchName, +place)
}
export type Name = keyof typeof makers | Arch
export type Thing<N extends Name> = N extends keyof typeof makers
  ? ReturnType<(typeof makers)[N]>
  : ReturnType<typeof carvedArch>

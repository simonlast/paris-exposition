import * as T from 'three'
import type { LightField } from '../../../renderer/daylight'
import { deck, galleryAt } from '../../../world/model'

const wall = -galleryAt(-1, 1).edges[0]
const base = deck(0, wall)
export const shopField: LightField = {
  name: 'DELZA',
  centre: new T.Vector3(11.25, base + 2.52, wall - 0.4),
  extent: 4,
  layer: 1,
  ground: base + 0.174,
}

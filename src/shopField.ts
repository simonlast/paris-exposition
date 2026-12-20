import * as T from 'three'
import type { LightField } from './renderer/daylight'
import { deck } from './model'

const base = deck(0, -6.75)
export const shopField: LightField = {
  name: 'DELZA',
  centre: new T.Vector3(11.25, base + 2.52, -7.15),
  extent: 4,
  layer: 1,
  ground: base + 0.174,
}

import type { View } from '../../world/model.ts'
import list from './stops.json' with { type: 'json' }

/** A place on the tour. Every sentence of `text` rests on one of `sources`. */
export type Stop = {
  id: string
  title: string
  /** Where one stands to see it. Without it that is the spot of the first photograph. */
  view?: View
  photos: string[]
  /** As it is read and as it is spoken (tools/tour/voice.mjs). */
  text: string[]
  sources: [name: string, link: string][]
}
export const stops = list as Stop[]

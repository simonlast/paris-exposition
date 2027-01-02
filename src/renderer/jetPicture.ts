import * as T from 'three'
import { long, tall } from './jetDots.ts'
import { painted } from './painted.ts'

/** The water of a jet (jetDots.ts) for the card. */
export function jetPicture() {
  const picture = painted(new T.DataTexture(null, long, tall), 'jets')
  picture.name = 'water of jets'
  picture.wrapS = T.RepeatWrapping
  picture.magFilter = T.LinearFilter
  picture.minFilter = T.LinearMipmapLinearFilter
  picture.anisotropy = 4
  picture.generateMipmaps = true
  return picture
}

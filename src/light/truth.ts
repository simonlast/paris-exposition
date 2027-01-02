import * as T from 'three'
import { file } from '../loading/files.ts'
import { walkWeather, type Weather } from './look.ts'
import { truth } from './name.ts'
import { parisLight } from './parisLight.ts'

// Light that was traced for every dot of one view of the walk, to measure the walk against
// (?truth=NAME, tools/light/air/truth.py). The page draws the bare paint of the scene from that
// place and lays this light on it. No visitor ever sees it.
export type LightPlate = {
  // What each dot takes from the sky and from the sun, reflections included, as shares of the
  // open sky and of the full sun. Stored as 2 ^ (9 x - 8).
  sky: T.Texture
  sun: T.Texture
  // Metres from the lens, stored as .25 x 2 ^ (16 x) in green. Red marks what is drawn ready lit.
  depth: T.Texture
  // The sine of the sun's height.
  up: number
  weather: Weather
}
let light: LightPlate | undefined,
  asked = false
async function picture(url: string) {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(url + ' ' + answer.status)
  const map = new T.Texture(
    await createImageBitmap(await answer.blob(), {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    }),
  )
  map.minFilter = map.magFilter = T.NearestFilter
  map.generateMipmaps = false
  map.flipY = false
  map.needsUpdate = true
  return map
}

/** Undefined without ?truth=, and until its files are there. The view is asked for again then. */
export function tracedLight(): LightPlate | undefined {
  if (!truth || asked) return light
  asked = true
  const at = (part: string) => picture(file(`./light/truth/${truth}-${part}.webp`))
  Promise.all([at('sky'), at('sun'), at('depth')])
    .then(([sky, sun, depth]) => {
      light = { sky, sun, depth, up: parisLight().sun.y, weather: walkWeather }
      window.dispatchEvent(new Event('picture'))
    })
    .catch((e) => console.warn(e))
}

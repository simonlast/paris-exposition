import * as T from 'three'
import { file } from './files.ts'
import { walkWeather, type Weather } from './look.ts'
import { parisLight } from './parisLight.ts'
import traced from './lightPlates.json'

// The light of a photograph, traced ahead for its own day and hour, one dot for each dot of its
// picture. The page draws the bare paint of the scene from the photograph's place and lays
// this light on it. tools/light/plate makes the files, docs/light.md says how.
export type LightPlate = {
  // What each dot takes from the sky and from the sun, reflections included, as shares of the
  // open sky and of the full sun. Stored as 2 ^ (9 x - 8).
  sky: T.Texture
  sun: T.Texture
  // Metres from the lens, stored as .25 x 2 ^ (16 x).
  depth: T.Texture
  // The sine of the sun's height.
  up: number
  weather: Weather
}
// Clouds and haze read from the photographs. The rest follow the haze that parisLight.ts gives.
const read: Record<string, Weather> = {
  A45409S: { cloud: 0.88, haze: 0.0002 },
  A45553: { cloud: 0.5, haze: 0.0002 },
  A46192S: { cloud: 0.05, haze: 0.0002 },
  A45530: { cloud: 0.45, haze: 0.0004 },
  A45420S: { cloud: 0.3, haze: 0.0005 },
}
export function weatherOf(id: string): Weather {
  if (id === 'walk') return walkWeather
  const { haze } = parisLight(id)
  return read[id] ?? { cloud: haze ** 5, haze: 0.0002 + 0.0003 * haze }
}

const kept = new Map<string, LightPlate | 'coming' | 'missing'>()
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

// Undefined until the plate is there. The view is asked for again once it is.
export function lightPlate(id: string): LightPlate | undefined {
  if (!(traced as string[]).includes(id)) return
  const held = kept.get(id)
  if (held) return typeof held === 'string' ? undefined : held
  kept.set(id, 'coming')
  const at = (part: string) => picture(file(`./light/plates/${id}-${part}.webp`))
  Promise.all([at('sky'), at('sun'), at('depth')])
    .then(([sky, sun, depth]) => {
      // One photograph is looked at at a time.
      for (const [other, old] of kept)
        if (typeof old !== 'string') {
          for (const map of [old.sky, old.sun, old.depth]) map.dispose()
          kept.delete(other)
        }
      kept.set(id, { sky, sun, depth, up: parisLight(id).sun.y, weather: weatherOf(id) })
      window.dispatchEvent(new Event('picture'))
    })
    .catch((e) => {
      kept.set(id, 'missing')
      console.warn(e)
    })
}

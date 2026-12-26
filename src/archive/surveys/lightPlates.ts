import * as T from 'three'
import { file } from '../../loading/files.ts'
import type { Weather } from '../../light/look.ts'
import { truth } from '../../light/name.ts'
import { parisLight } from '../../light/parisLight.ts'
import { weatherOf } from '../../light/weather.ts'
import traced from './lightPlates.json'

// The light of a photograph, traced ahead for its own day and hour, one dot for each dot of its
// picture. The page draws the bare paint of the scene from the photograph's place and lays
// this light on it. tools/light/plate makes the files, docs/light.md says how.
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
const kept = new Map<string, LightPlate | 'coming' | 'missing'>()
// The photograph that is open, or was last, and those that may be opened next.
let open = ''
let next: string[] = []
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

const markOf = (id: string) => (id === 'walk' ? '' : (traced.photos as Record<string, string>)[id])

/** Fetch the light of photographs that may be opened next. */
export function expectLight(ids: string[]) {
  next = ids
  for (const id of ids) fetched(id)
}

/** Whether a photograph has light of its own, there already or on its way. */
export const lightStored = (id: string) => markOf(id) !== undefined && kept.get(id) !== 'missing'

// Undefined until the plate is there. The view is asked for again once it is.
export function lightPlate(id: string): LightPlate | undefined {
  open = id
  return fetched(id)
}
function fetched(id: string): LightPlate | undefined {
  const mark = markOf(id)
  if (mark === undefined) return
  const held = kept.get(id)
  if (held) return typeof held === 'string' ? undefined : held
  kept.set(id, 'coming')
  // Named by what is in them where they lie beside the shapes, or else a file of the site.
  const at = (part: string) =>
    picture(
      mark
        ? `${traced.home}${id}-${mark}-${part}.webp`
        : file(
            id === 'walk' ? `./light/truth/${truth}-${part}.webp` : `./light/plates/${id}-${part}.webp`,
          ),
    )
  Promise.all([at('sky'), at('sun'), at('depth')])
    .then(([sky, sun, depth]) => {
      // One photograph is looked at at a time, and only its neighbours wait.
      for (const [other, old] of kept)
        if (typeof old !== 'string' && other !== open && !next.includes(other)) {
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

/** Whether the light of a photograph is still on its way. */
export const lightComes = (id: string) => kept.get(id) === 'coming'

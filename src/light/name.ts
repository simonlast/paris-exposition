import { fineName } from '../renderer/fine.ts'
import fair from '../baked/surfaces.json' with { type: 'json' }

// ?surfaces=NAME takes the light in public/light/surfaces/NAME, and ?surfaces=fair that of the whole fair, which
// lies where src/baked/surfaces.json says. Nobody gets it without asking until the
// whole fair is traced.
export const surfacesName =
  typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('surfaces') ?? '')
/** The first file, which names all others. They lie beside it. */
export const surfacesStart =
  surfacesName === 'fair' && fair.start
    ? fair.home + fair.start
    : `./light/surfaces/${surfacesName}/start.gz`
/** The light on the leaves. */
export const crownsFile =
  surfacesName === 'fair' && fair.crowns
    ? fair.home + fair.crowns
    : `./light/surfaces/${surfacesName}/crowns.gz`
/** Whether the walk's light was traced ahead, whichever way it is kept. */
export const lightKept = !!(fineName || surfacesName)

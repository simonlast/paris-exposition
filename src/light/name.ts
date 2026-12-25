import { cutting } from '../renderer/cutting.ts'
import { fineName } from '../renderer/fine.ts'
import fair from '../baked/surfaces.json' with { type: 'json' }

// ?surfaces=NAME takes the light in public/light/surfaces/NAME, and ?surfaces=fair that of the whole fair, which
// lies where src/baked/surfaces.json says. Once that names a first file, everybody gets it who draws with
// Marquetry, and `?surfaces=` goes without.
export const surfacesName =
  typeof location === 'undefined'
    ? ''
    : (new URLSearchParams(location.search).get('surfaces') ?? (cutting && fair.start ? 'fair' : ''))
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

import { cutting } from '../renderer/cutting.ts'
import { fineName } from '../renderer/fine.ts'
import fair from '../baked/surfaces.json' with { type: 'json' }

const asked = typeof location === 'undefined' ? undefined : new URLSearchParams(location.search)
// ?air=NAME takes the soft light in public/light/air/NAME (air.ts), or what was sent home when NAME is a file there.
export const airName = asked?.get('air') ?? ''

// ?surfaces=NAME takes the light in public/light/surfaces/NAME, and ?surfaces=fair that of the whole fair, which
// lies where src/baked/surfaces.json says. Once that names a first file, everybody gets it who draws with
// Marquetry, and `?surfaces=` goes without.
export const surfacesName =
  !asked || airName ? '' : (asked.get('surfaces') ?? (cutting && fair.start ? 'fair' : ''))
/** Whether the leaves of the trees have light of their own (crowns.ts). */
export const leavesLit = !!(airName || surfacesName)
// The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands its files on.
const away =
  typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
const home = away ? new URL('./surfaces/home/', location.href).href : fair.home
/** The first file of the soft light in the air. The other one lies beside it. */
export const airStart = airName.endsWith('.light') ? home + airName : `./light/air/${airName}/air.gz`
/** The first file, which names all others. They lie beside it. */
export const surfacesStart =
  surfacesName === 'fair' && fair.start ? home + fair.start : `./light/surfaces/${surfacesName}/start.gz`
/** The light on the leaves. */
export const crownsFile =
  (airName || surfacesName === 'fair') && fair.crowns
    ? home + fair.crowns
    : `./light/surfaces/${surfacesName}/crowns.gz`
/** Whether the walk's light was traced ahead, whichever way it is kept. */
export const lightKept = !!(fineName || surfacesName || airName)
/** For trials: ?truth=NAME lays light on the walk that was traced for every dot of the view from one place
 * (tools/light/surfaces/truth.py), as photographs have it. */
export const truth =
  typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('truth')
/** For trials: ?pages=16384 gives its pictures more room on the card than visitors get (src/marquetry/coats.ts). */
export const lightPages =
  typeof location === 'undefined'
    ? undefined
    : Number(new URLSearchParams(location.search).get('pages')) || undefined

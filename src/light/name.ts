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
// The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands its files on.
const away =
  typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
const home = away ? new URL('./surfaces/home/', location.href).href : fair.home
/** The first file, which names all others. They lie beside it. */
export const surfacesStart =
  surfacesName === 'fair' && fair.start ? home + fair.start : `./light/surfaces/${surfacesName}/start.gz`
/** The light on the leaves. */
export const crownsFile =
  surfacesName === 'fair' && fair.crowns
    ? home + fair.crowns
    : `./light/surfaces/${surfacesName}/crowns.gz`
/** Whether the walk's light was traced ahead, whichever way it is kept. */
export const lightKept = !!(fineName || surfacesName)
/** For trials: ?truth=NAME lays light on the walk that was traced for every dot of the view from one place
 * (tools/light/surfaces/truth.py), as photographs have it. */
export const truth =
  typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('truth')
/** For trials: ?pages=16384 gives its pictures more room on the card than visitors get (src/marquetry/coats.ts). */
export const lightPages =
  typeof location === 'undefined'
    ? undefined
    : Number(new URLSearchParams(location.search).get('pages')) || undefined
/** Where something came or went since the light was traced: from and to along the way of the sun, and from and to
 * across it, in metres (tools/light/surfaces/changes.py). There the shadows are drawn live. */
export const stale: number[][] =
  surfacesName === 'fair' && 'stale' in fair ? (fair.stale as number[][]) : []

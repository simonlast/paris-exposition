import fair from '../baked/softLight.json' with { type: 'json' }

const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search)
/** The soft light of the walk (air.ts). ?air=NAME takes that in public/light/air/NAME, or what was sent home when
 * NAME is a file there. Once src/baked/softLight.json names a file, everybody gets it, and `?air=` goes without. */
export const airName = asked?.get('air') ?? (asked && fair.air)
// The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands its files on.
const away =
  typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
const home = away ? new URL('./surfaces/home/', location.href).href : fair.home
/** The first file of the soft light. The other one lies beside it. */
export const airStart = airName?.endsWith('.light') ? home + airName : `./light/air/${airName}/air.gz`
/** The light on the leaves (crowns.ts). */
export const crownsFile = home + fair.crowns
/** Whether the walk's light was traced ahead. */
export const lightKept = !!airName
/** For trials: ?truth=NAME lays light on the walk that was traced for every dot of the view from one place
 * (tools/light/surfaces/truth.py), as photographs have it. */
export const truth = asked?.get('truth') ?? null

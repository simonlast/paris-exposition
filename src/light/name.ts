import { fineName } from '../renderer/fine.ts'

// ?surfaces=NAME takes the light in public/light/surfaces/NAME. Nobody gets it without asking until the
// whole fair is traced.
export const surfacesName =
  typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('surfaces') ?? '')
/** Whether the walk's light was traced ahead, whichever way it is kept. */
export const lightKept = !!(fineName || surfacesName)

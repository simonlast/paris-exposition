import type { Match } from './matches.ts'
import { groundHeight } from './model.ts'

// A47104S. See research/bridge-survey/amours-close.py. The rail and
// gangway remain estimates. Only the opening crowns and lamps enter the fit.
const x = -104.2262639,
  z = 66.4592406
export const survey: (Match & { scope: string })[] = [
  {
    id: 'A47104S',
    name: 'Amours',
    scope: 'Bridge lamps and hull arches · quay transitions estimated',
    stop: 0,
    flight: true,
    x,
    z,
    y: 1.72,
    eye: -3.9940747 - groundHeight(x, z),
    yaw: 58.5261723,
    pitch: -3.6065858,
    roll: -0.6722005,
    fov: 35.0924186,
    shift: -0.0312526,
    aspect: 2560 / 1900,
  },
]

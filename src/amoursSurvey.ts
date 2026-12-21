import type { Match } from './matches.ts'
import { groundHeight } from './model.ts'

// A47104S. See research/bridge-survey/amours-close.py. The rail and
// gangway remain estimates. Only the opening crowns and lamps enter the fit.
const x = -100.9093644,
  z = 66.4388642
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
    eye: -3.8990196 - groundHeight(x, z),
    yaw: 57.6336447,
    pitch: -0.7300732,
    roll: -0.5356986,
    fov: 35.4397389,
    shift: -0.1110528,
    aspect: 2560 / 1900,
  },
]

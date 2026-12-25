import type { Match } from '../matches.ts'
import { groundHeight } from '../../world/model.ts'

// A47104S. See research/bridge-survey/amours-close.py. The rail and
// gangway remain estimates. The opening crowns, the bridge
// lamps and the stone edge of the quay enter the fit.
const x = -104.6944145,
  z = 66.7872878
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
    eye: -3.9228482 - groundHeight(x, z),
    yaw: 58.5300724,
    pitch: 1.0845802,
    roll: -0.7799186,
    fov: 34.6021427,
    shift: -0.1628531,
    aspect: 2560 / 1900,
  },
]

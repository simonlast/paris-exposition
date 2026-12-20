// Partial cameras for the private study renderer only. The bounds of
// the supported area matter more than the fit on neighbouring landmarks.
// Keep each lens out of matches.ts until the full field can be tested.
import { groundHeight } from '../src/model.ts'

// research/bridge-survey/may-depth.py combines the quay, roof and two parasols.
// Absolute eye coordinates refer to the bridge survey datum.
const x = -134.421926,
  z = 80.779505
export const mayQuay = {
  id: 'A73765X',
  x,
  z,
  y: 1.72,
  eye: -2.361486 - groundHeight(x, z),
  yaw: 24.8221758,
  pitch: 0.5198351,
  roll: 0.4749385,
  fov: 33.010564,
  shift: -0.0492752,
  aspect: 2560 / 1899,
}
export const studies = [mayQuay]
export const studyCrops = [
  ['A73765X', 'Full plate', 2560, 1899, 0, 0, 2560, 1899],
  ['A73765X', 'North landing', 2560, 1899, 1740, 710, 470, 300],
  ['A73765X', 'Palais', 2560, 1899, 85, 220, 740, 420],
  ['A73765X', 'Gangway', 2560, 1899, 1300, 900, 1210, 780],
  ['A73765X', 'Délices', 2560, 1899, 120, 960, 1260, 760],
]

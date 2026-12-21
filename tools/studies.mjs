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
export const studyCrops = [
  ['A73765X', 'Full plate', 2560, 1899, 0, 0, 2560, 1899],
  ['A73765X', 'North landing', 2560, 1899, 1740, 710, 470, 300],
  ['A73765X', 'Palais', 2560, 1899, 85, 220, 740, 420],
  ['A73765X', 'Gangway', 2560, 1899, 1300, 900, 1210, 780],
  ['A73765X', 'Délices', 2560, 1899, 120, 960, 1260, 760],
]

// Maciet 309-20-39. Private lens fit to the nine frame intersections.
// The awning is lowered in the walking scene. Only the window below it
// can be compared here. The source remains with the museum.
export const pleyel = {
  id: 'MAD-Pleyel',
  x: -1.223014,
  z: 22.750369,
  y: 1.62,
  eye: 1.451091,
  yaw: -112.964196,
  pitch: 3.219576,
  roll: 1.091928,
  fov: 37.947834,
  shift: 0.092876,
  aspect: 2000 / 3050,
}
export const studyMeasurements = [[pleyel.id, 'window', 2000, 3050, 110, 1420, 1780, 1440, 1]]
export const studies = [mayQuay]
export const measurementLenses = [pleyel]

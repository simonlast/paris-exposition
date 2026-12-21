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
// Rol 100133. Lamp centres, rail and southern cornices only.
// See research/bridge-survey/rol750.py. The east row is held out.
const eastX = 219.559441,
  eastZ = -101.599046
export const eastQuay = {
  id: '750',
  // The upstream camera is below the approximate bank. This private
  // survey isolates the bridge 200 m away, excluding foreground terrain.
  near: 85,
  shadowTarget: [11, 28],
  x: eastX,
  z: eastZ,
  y: 1.62,
  eye: -2.126958 - groundHeight(eastX, eastZ),
  yaw: -116.097428,
  pitch: -0.125041,
  roll: -2.512801,
  fov: 38.1950646,
  shift: -0.055547884,
  aspect: 8488 / 6138,
}
const eastCrops = [
  ['750', 'South gallery', 8488, 6138, 2280, 2110, 2070, 710],
  ['750', 'South passage', 8488, 6138, 2300, 2370, 690, 390],
  ['750', 'Middle opening', 8488, 6138, 3770, 2050, 1030, 680],
]
export const studyCrops = [
  ...eastCrops,
  ['A47136S', 'Belgian pavilion', 2560, 1900, 0, 0, 2560, 1900],
  ['A73765X', 'La Corne', 2560, 1899, 180, 218, 690, 800],
  ['A73765X', 'La Tamise', 2560, 1899, 1035, 635, 730, 392],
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
// Plate 37. Uprights, threshold and railing, with lettering held out.
export const herbst = {
  id: 'Herbst-37',
  x: 2.79472,
  z: 21.130869,
  y: 1.62,
  eye: 1.616968,
  yaw: 89.511513,
  pitch: -0.000377,
  roll: 0.085367,
  fov: 44.861431,
  shift: 0.11581773,
  aspect: 665 / 814,
}
export const studyMeasurements = [[pleyel.id, 'window', 2000, 3050, 110, 1420, 1780, 1440, 1]]
// A47136S. Rear tower and main entrance constrained by the same lens.
// Conservatively keep this as a study until the surrounding avenue is fitted.
export const belgianAvenue = {
  id: 'A47136S',
  x: -5.554795,
  z: -97.068084,
  y: 1.62,
  eye: 2.179401 - groundHeight(-5.554795, -97.068084),
  yaw: 48.058572,
  pitch: 0,
  fov: 34.083517,
  shift: 0.215385,
  aspect: 2560 / 1900,
}
export const studies = [mayQuay, eastQuay, belgianAvenue]
for (const crop of eastCrops) studyMeasurements.push([...crop, 1])
studyMeasurements.push([herbst.id, 'shop', 665, 814, 0, 0, 665, 814, 2])
studyMeasurements.push([mayQuay.id, 'italy', 2560, 1899, 1100, 454, 600, 380, 2])
export const measurementLenses = [mayQuay, pleyel, eastQuay, herbst]

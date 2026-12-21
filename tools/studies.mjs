import { validation as maitrise } from '../src/maitriseSurvey.ts'
import { mayQuay, belgianAvenue } from '../src/survey.ts'
export { mayQuay, belgianAvenue }
// Detail studies can share a provisional survey camera without adding a graded view.
import { deck, groundHeight } from '../src/model.ts'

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
// EALP 0 221. Face-on fit from the casing, reveal and reflected DELZA.
// The plate crops the lower shelves. See research/atlas/tetard.md.
export const tetard = {
  id: 'MAD-Tetard',
  x: 11.257,
  z: 1.84713,
  y: 1.62,
  eye: 2.2684 + deck(0, 6.75) - groundHeight(11.257, 1.84713),
  yaw: 180,
  pitch: 0,
  fov: 29.246068,
  shift: 0.31724345,
  aspect: 2000 / 1491,
}
// Maciet 309-20-34. Private validation, without redistributing the source.
// The verticals fit the door. Use a horizontal crop offset of 0.035079
// frame widths in the original scan when comparing the outer stone edges.
export const dumas = {
  id: 'MAD-Dumas',
  shiftX: 0.035079,
  x: 1.57,
  z: 26.94859,
  y: 1.62,
  eye: 1.66654,
  yaw: 79.775919,
  pitch: 0,
  roll: 0,
  fov: 29.82597,
  shift: 0.0478968,
  aspect: 2000 / 1734,
}

// Independent southern view along both bows. The terrace camera alone
// cannot resolve the relative spacing of the windows.
export const clichySouth = {
  id: 'A45499S',
  x: 34.098,
  z: 191.451,
  y: 1.62,
  eye: 1.514,
  yaw: 9.583,
  pitch: -0.024,
  roll: 0,
  fov: 40.807,
  shift: 0.1486,
  aspect: 2560 / 1900,
}
export const studyMeasurements = [[pleyel.id, 'window', 2000, 3050, 110, 1420, 1780, 1440, 1]]
// A47136S. Rear tower and main entrance constrained by the same lens.
// Conservatively keep this as a study until the surrounding avenue is fitted.
export const studies = [mayQuay, eastQuay, belgianAvenue]
for (const crop of eastCrops) studyMeasurements.push([...crop, 1])
studyMeasurements.push([tetard.id, 'shop', 2000, 1491, 0, 0, 2000, 1491, 1])
studyMeasurements.push([herbst.id, 'shop', 665, 814, 0, 0, 665, 814, 2])
studyMeasurements.push([mayQuay.id, 'italy', 2560, 1899, 1100, 454, 600, 380, 2])
studyMeasurements.push([dumas.id, 'shop', 2000, 1734, 0, 0, 2000, 1734, 1])
studyMeasurements.push([clichySouth.id, 'gallery', 2560, 1900, 0, 0, 2560, 1900, 1])
for (const lens of maitrise)
  studyMeasurements.push([lens.id, 'pavilion', 2560, 1900, 0, 0, 2560, 1900, 1])
export const measurementLenses = [
  ...maitrise,
  mayQuay,
  pleyel,
  eastQuay,
  herbst,
  tetard,
  dumas,
  clichySouth,
]

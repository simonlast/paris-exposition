// Where the two versions are compared. Poses are x, z, eye height, yaw, pitch.
import { views } from '../perfModel.mjs'

const view = ([x, z, y, yaw, pitch]) => ({ x, z, y, yaw, pitch })
export const stills = views.map(({ name, pose }) => ({ name, view: view(pose) }))
// Surfaces that fill the screen, to time a change of material. Only drawn when
// they are named: --only=sevres-marble,sevres-pool
export const close = [
  ['sevres-marble', [-7.7, 300.2, 1.6, 45, 0]],
  ['sevres-pool', [-3.6, 296.8, 1.7, 45, -30]],
  ['polish-floor', [199.06, -124.3, 1.6, 175, -35]],
  ['polish-bench', [199.06, -122.4, 1.5, 160, -8]],
  // A window and the porch of the Mulhouse house.
  ['house-window', [-24.9, 364.4, 1.6, 0, 0]],
  ['house-porch', [-26, 366, 1.6, 0, 0]],
  // Under the old elms (A45415) and close to the shrubs of the Gant garden.
  ['elms', [-68.13, 355.05, 1.61, 11.4, 8]],
  ['shrubs', [21.2, 150.2, 1.7, 40, 0]],
  // Plaster and stone of the Form pavilions: Spain, the Alsace house, Algeria.
  ['spain-wall', [-187.47, -114.49, 1.62, 133, 0]],
  ['alsace-steps', [-301.63, -72.87, 1.62, 118, 1]],
  ['algeria-porch', [-572.69, -19.54, 1.62, 58, -1]],
].map(([name, pose]) => ({ name, view: view(pose) }))

const between = (from, to, count) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return view(from.map((v, k) => v + (to[k] - v) * t))
  })

// Fast travel, as after a click on something far away. Every version draws the
// same frames, so a slow one can be named.
const steps = 48
export const flights = [
  ['bridge', [0, 60, 1.72, 0, 3], [0, -60, 1.72, 0, 3]],
  ['turn', [0, 94, 1.72, 0, 3], [0, 94, 1.72, 352.5, 3]],
  ['gardens', [0, 94, 1.72, 176, 4], [0, 220, 1.72, 180, 4]],
  ['cours', [-150, -184, 1.72, 90, 5], [100, -184, 1.72, 90, 5]],
  ['rise', [0, 150, 1.62, 0, 3], [0, 590, 620, 0, -62]],
  ['over', [0, -150, 35, 180, -22], [0, 380, 35, 180, -22]],
].map(([name, from, to]) => ({ name, frames: between(from, to, steps) }))

// Short pieces of movement at 30 frames a second: 1.4 metres a second on foot, 20
// degrees a second turning, 12 metres a second aloft. Each comes a second time at a
// twentieth of the speed. There the picture moves by less than a pixel, so all that
// jumps is flicker. At full speed a leaf of the wrong shape also counts as change.
const lead = 10
const count = 12
const moving = (from, by) =>
  between(
    from,
    from.map((v, k) => v + by[k] * (lead + count - 1)),
    lead + count,
  )
const pace = 1.4 / 30
export const clips = [
  ['walk-avenue', [0, 14, 1.72, 0, 4], [0, -pace, 0, 0, 0]],
  ['walk-garden', [0, 94, 1.72, 176, 6], [0, pace, 0, 0, 0]],
  ['walk-esplanade', [0, 150, 1.62, 180, 3], [0, pace, 0, 0, 0]],
  ['sideways-redfern', [-11.9, 70.94, 1.62, 0, 10], [pace, 0, 0, 0, 0]],
  ['turn-cours', [-22.15, -184, 1.62, 180, 8], [0, 0, 0, 20 / 30, 0]],
  ['fly-esplanade', [0, 60, 35, 180, -22], [0, 0.4, 0, 0, 0]],
].flatMap(([name, from, by]) => [
  { name, lead, frames: moving(from, by) },
  {
    name: name + '-slowly',
    slow: true,
    lead,
    frames: moving(
      from,
      by.map((v) => v / 20),
    ),
  },
])

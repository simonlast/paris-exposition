import type { Match } from '../../archive/matches.ts'

// The terrace was solved on plan VI and the article's plan together, 0.3 % of the plate off at
// most of its points. The porch was solved together with its own measures, see docs/places/club.md.
const views: [string, string, Omit<Match, 'id' | 'name' | 'stop' | 'ref'>, string][] = [
  [
    'A45607S',
    'Terrace',
    {
      x: 170.398,
      z: -215.287,
      y: 0,
      eye: 1.3194,
      yaw: 261.693,
      pitch: -1.2464,
      roll: -0.6121,
      fov: 32.0314,
      shift: 0.2357,
      aspect: 2000 / 1484,
    },
    'The front, steps, tubs and forked tree · the gilded Minerva is not on its plinth yet',
  ],
  [
    'A45586',
    'Mosaic fountain',
    {
      x: 143.615,
      z: -201.075,
      y: 0.75,
      eye: 1.6898,
      yaw: 260.811,
      pitch: 3.2917,
      roll: 0.273,
      fov: 42.9499,
      shift: -0.0068,
      aspect: 1520 / 2048,
    },
    'The porch, its niches and fountain · the statue and the buildings across the court are not drawn yet',
  ],
  // The lens is that of the plates in the Pavillon du Vitrail, taken by the same hand. At the
  // distance it gives, the radiator before the glass comes out at its measured height.
  [
    'A47655S',
    'Window by Jacques Gruber',
    {
      x: 135.537,
      z: -215.787,
      y: 1.2,
      eye: 1.6,
      yaw: 353.76,
      pitch: 0,
      roll: 0,
      fov: 44.6,
      shift: 0.1034,
      aspect: 1520 / 2048,
    },
    'The whole window and the radiator before it',
  ],
]
export const survey: (Match & { scope: string })[] = views.map(([id, name, view, scope]) => ({
  id,
  name: 'Club des architectes · ' + name,
  stop: 1,
  ref: '97',
  ...view,
  scope,
}))

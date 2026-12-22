import type { Match } from '../matches.ts'

// The Cours Albert Ier. Cameras were solved on plates IX and XI of the
// official plans, see docs/places/cours-albert.md.
export const survey: (Match & { scope: string })[] = [
  {
    id: 'A46205',
    name: 'Horticulture',
    scope: 'West front, roof and clipped trees · the pavement is approximate',
    stop: 0,
    ref: '123',
    x: -529.766,
    y: 1.62,
    z: -28.596,
    eye: 1.545,
    yaw: 40.212,
    pitch: -3.625,
    roll: 1.876,
    fov: 39.837,
    shift: 0.3224,
    aspect: 2000 / 1483,
  },
  {
    id: 'A45405',
    name: 'French West Africa',
    scope: 'West front, dome, carvings and terrace · the lamps and timbers are approximate',
    stop: 0,
    ref: '125',
    x: -653.412,
    y: 1.62,
    z: -45.944,
    eye: 1.54,
    yaw: 108.36,
    pitch: 0.07,
    roll: -0.3,
    fov: 40.170,
    shift: 0.2776,
    aspect: 2000 / 1484,
  },
]

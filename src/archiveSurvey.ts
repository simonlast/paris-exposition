import type { Match } from './matches.ts'

// Colour plates solved from corners matched between the photograph and the
// model. Residuals are in research/archive-cameras.md. Each scope names the
// largest difference still to correct.
export const survey: (Match & { scope: string })[] = [
  {
    id: 'A45560S',
    name: 'Louvre · From the avenue',
    stop: 0,
    ref: '39',
    x: 4.8531,
    y: 1.72,
    z: 210.7034,
    eye: 2.2815,
    yaw: -127.4037,
    pitch: 1.5977,
    roll: 1.4411,
    fov: 37.7392,
    shift: 0.123,
    aspect: 960 / 712,
    preview: true,
    scope: 'Tower, Louvre and lamp · Diamantaires 2 to 3 m out of place',
  },
  {
    id: 'A46163S',
    name: 'Foreign gallery · Painted gable',
    stop: 0,
    ref: '8',
    x: -41.2674,
    y: 1.72,
    z: 342.8328,
    eye: 1.7773,
    yaw: -22.2165,
    pitch: -0.1873,
    roll: 0.4646,
    fov: 43.9016,
    shift: 0.1948,
    aspect: 800 / 593,
    preview: true,
    scope: 'Gable, doors and piers · painting provisional, hedge and fence stand too far back',
  },
]

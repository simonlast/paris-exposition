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
    x: -5.8809,
    y: 1.72,
    z: 213.7452,
    eye: 1.4924,
    yaw: -132.6853,
    pitch: 0.11,
    roll: -0.7072,
    fov: 38.869,
    shift: 0.185,
    aspect: 960 / 712,
    preview: true,
    scope: 'Tower and gallery · Diamantaires missing, entrance one face too far north',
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

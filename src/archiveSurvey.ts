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
    x: -42.5014,
    y: 1.72,
    z: 346.8689,
    eye: 1.6114,
    yaw: -21.7824,
    pitch: -0.0396,
    roll: 2.2209,
    fov: 40.0262,
    shift: 0.1871,
    aspect: 800 / 593,
    preview: true,
    scope: 'Gable, doors, piers and seat · panels stand a little too close together',
  },
]

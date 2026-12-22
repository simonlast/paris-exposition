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
    x: 10.1,
    y: 1.72,
    z: 206.8689,
    eye: 2.0234,
    yaw: -127.4614,
    pitch: 1.786,
    roll: -0.7123,
    fov: 33.3749,
    shift: 0.142,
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

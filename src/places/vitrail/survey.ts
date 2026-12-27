import type { Match } from '../../archive/matches.ts'

// Solved from the four corners of each window, with the museum's usual lens.
// All four cameras come out at chest height, 5.2 to 5.5 m from the glass.
const views: [string, string, number, number, number, number, number, number, number, number][] = [
  ['A47240S', 'La Pêche', 104.1671, 47.6199, 1.6543, 325.5276, 1.467, -0.4124, 44.776, 0.1579],
  ['A47239S', "L'Assomption", 104.4403, 45.3602, 1.3824, 209.7713, 2.4031, 0.1874, 44.6547, 0.2329],
  ['A47229S', 'La Mer', 114.9855, 44.2917, 1.4392, 205.8031, 2.2738, 0.9792, 45.1024, 0.2242],
  ['A47232S', 'Titania', 115.0158, 46.3404, 1.5628, 325.4418, 2.2771, -0.2464, 34.1042, 0.2979],
]

export const survey: (Match & { scope: string })[] = views.map(
  ([id, name, x, z, eye, yaw, pitch, roll, fov, shift]) => ({
    id,
    name: 'Pavillon du Vitrail · ' + name,
    stop: 1,
    ref: '53',
    x,
    z,
    y: 1.62,
    eye,
    yaw,
    pitch,
    roll,
    fov,
    shift,
    aspect: id === 'A47232S' ? 2000 / 1484 : 1520 / 2048,
    scope: 'The glass and its bars · which wall it hung on is not recorded',
  }),
)

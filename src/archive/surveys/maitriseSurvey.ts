import type { Match } from '../matches'
import { groundHeight } from '../../world/model.ts'

// 2560 × 1900 untrimmed. Keep absolute camera heights when a new
// terrace changes the ground under either validation station.
function at(x: number, y: number, z: number, yaw: number, pitch: number, fov: number, shift: number) {
  return { x, y: 1.62, z, eye: y - groundHeight(x, z), yaw, pitch, fov, shift, aspect: 2560 / 1900 }
}

export const survey: (Match & { scope: string })[] = [
  {
    id: 'A45572S',
    name: 'La Maîtrise · North terrace',
    stop: 0,
    ref: '40',
    // Solved together with A47095 on seven corners of the upper storeys, the
    // windows, the stone nude and the piers of the arcade.
    ...at(34.348, 1.693, 189.551, 157.392, 0.001, 34.491, 0.207),
    roll: -1.19,
    scope: 'North windows, pergola and arcade · terrace planting approximate',
  },
]

// Optional oblique checks. Not additional catalogue records.
export const validation = [
  { id: 'A45532S', ...at(55.704, 2.506, 194.73, 224.199, -3.144, 33.308, 0.209) },
  { id: 'A47095', ...at(31.174, 1.609, 259.559, 20.099, 0.909, 35.746, 0.149) },
]

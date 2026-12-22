import type { Match } from './matches'
import { groundHeight } from './model.ts'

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
    ...at(34.417, 1.367, 188.6, 158.124, -0.006, 34.038, 0.222),
    scope: 'North windows, pergola and arcade · terrace planting approximate',
  },
]

// Optional oblique checks. Not additional catalogue records.
export const validation = [
  { id: 'A45532S', ...at(56.113, 2.51, 194.197, 224.032, -0.544, 32.383, 0.134) },
  { id: 'A47095', ...at(32.929, 1.117, 257.073, 17.983, 2.441, 39.771, 0.1389) },
]

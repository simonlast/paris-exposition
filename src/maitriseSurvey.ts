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
    ...at(34.267232, 1.800967, 192.196745, 157.437192, 0.032284, 34.928969, 0.193031),
    scope: 'North windows, pergola and arcade · terrace planting approximate',
  },
]

// Optional oblique checks. Not additional catalogue records.
export const validation = [
  { id: 'A45532S', ...at(55.40277, 2.425049, 197.276573, 223.456252, -0.017025, 33.430885, 0.124668) },
  { id: 'A47095', ...at(30.3647, 1.5519, 265.0612, 19.9131, 0.0283, 32.6, 0.1799) },
]

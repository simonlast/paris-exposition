import type { View } from './model'

// Principal point offset is a fraction of the complete plate height, positive down.
// A tripod may be lower than walking height. Keep both on the same ground point.
export type Match = View & {
  id: string
  name: string
  aspect: number
  fov: number
  shift: number
  eye: number
}
export const matches: Match[] = [
  {
    id: 'A47195',
    name: 'L’Acropole',
    x: 1.25,
    z: -24.125,
    y: 1.72,
    yaw: 90,
    pitch: 0,
    aspect: 1520 / 2048,
    fov: 53.6,
    shift: 0.117,
    eye: 1.65,
  },
  {
    id: 'A45530',
    name: 'Piza',
    x: 18.51,
    z: 6.44,
    y: 1.72,
    yaw: -24.39,
    pitch: 1.85,
    aspect: 2560 / 1900,
    fov: 40.95,
    shift: 0.2575,
    eye: 1.23,
  },
  {
    id: 'A47154',
    name: 'Lina Mouton',
    x: 1.98,
    z: -4.41,
    y: 1.72,
    yaw: 209.23,
    pitch: 0.44,
    aspect: 2560 / 1900,
    fov: 40.46,
    shift: 0.212,
    eye: 1.11,
  },
]
export const findMatch = (id: string | null) => matches.find((m) => m.id === id)

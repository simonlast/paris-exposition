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
    x: 1.339,
    z: -24.007,
    y: 1.72,
    yaw: 89.026,
    pitch: 0.116,
    aspect: 1520 / 2048,
    fov: 53.801,
    shift: 0.1,
    eye: 1.657,
  },
  {
    id: 'A45530',
    name: 'Delza',
    x: 18.148,
    z: 6.642,
    y: 1.72,
    yaw: -22.581,
    pitch: 1.108,
    aspect: 2560 / 1900,
    fov: 41.482,
    shift: 0.2496,
    eye: 1.479,
  },
  {
    id: 'A47154',
    name: 'Lina Mouton',
    x: 1.665,
    z: -4.685,
    y: 1.72,
    yaw: 207.398,
    pitch: -1.562,
    aspect: 2560 / 1900,
    fov: 41.145,
    shift: 0.2322,
    eye: 1.35,
  },
]
export const findMatch = (id: string | null) => matches.find((m) => m.id === id)

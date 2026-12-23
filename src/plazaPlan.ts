// The avenue between the two palaces, behind the Porte d'honneur. Everything
// here is read from the air photograph A-144_0025 of 24 May 1925, laid flat on
// the ground with tools/airCamera.py and moved 1.2 m east, which sets the steps
// of the Petit Palais on Girault's plan. Good to about half a metre.
export type Spot = [x: number, z: number]
export const axis = 0.35
export const across = (line: Spot[]): Spot[] => line.map(([x, z]): Spot => [2 * axis - x, z]).reverse()

// Lawn beside the avenue with a ribbon of white bedding in it.
export const ribbonLawn: Spot[] = [
  [14.5, -231.7],
  [31.2, -231.7],
  [31.2, -212.7],
  [24.7, -212.7],
  [14.5, -222.2],
]
export const ribbons: Spot[][] = [
  [
    [17.6, -228.9],
    [28.2, -228.9],
    [28.2, -215.7],
    [26.6, -216.2],
    [21.2, -222],
    [17.6, -224.3],
    [17.6, -228.9],
  ],
  [
    [21.2, -228.9],
    [21.2, -222],
  ],
  [
    [21.2, -222],
    [28.2, -222],
  ],
]
export const northLawn: Spot[] = [
  [14.2, -335.7],
  [30.2, -335.7],
  [31, -313.7],
  [28.2, -311.7],
  [25.7, -308.7],
  [24.7, -304.7],
  [16.2, -304.7],
  [16.2, -306.7],
  [14.2, -306.7],
]
export const wingBed: Spot[] = [
  [35.8, -333.7],
  [40.2, -333.7],
  [43.2, -318],
  [43.2, -284],
  [38.4, -284],
  [38.2, -291],
  [36.2, -296.7],
]
// Shrubbery under the southern wing. It steps out towards the avenue.
export const shrubbery: Spot[] = [
  [37.7, -254.7],
  [45.2, -254.7],
  [45.2, -206],
  [34.8, -206],
  [34.8, -232.7],
  [37.7, -232.7],
]
// Mouths of the paved forecourts, where taxis wait, and the lamps at their ends.
export const lamps: Spot[] = [
  [11.6, -243.8],
  [11.6, -291.7],
  [10.9, -329.7],
]
export const smallLamps: Spot[] = [
  [36.6, -240.7],
  [35.2, -297.5],
  [35.2, -320],
]

// The visitor cannot push through the shrubbery or a lamp.
export function plazaHit(x: number, z: number, r: number) {
  if (x > (z > -232.7 ? 34.8 : 37.7) - r + 0.3 && x < 45.2 && z > -254.7 - r && z < -206) return true
  return (
    lamps.some(([a, b]) => Math.hypot(x - a, z - b) < 0.3 + r) ||
    smallLamps.some(([a, b]) => Math.hypot(x - a, z - b) < 0.12 + r)
  )
}

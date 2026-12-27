import type { Move, Solid } from '../south/solid.ts'

import { albert } from './albertPlan.ts'
import { victor, victorHit } from './victorPlan.ts'
// The street gates of the esplanade and the side halls behind them. Footprints
// come from the plans of the official report, laid over the air photograph.
// See docs/places/outline.md. x, z place each gate's origin on the site, and
// bearing turns its +z, the way out to the street, clockwise.
export const gatePlan = {
  // Lucien Woog, rue de Constantine. Heights solved from A47114.
  'Porte Université-Constantine': { x: 113.51, z: 292.05, bearing: -93.2 },
  // Rue Fabert. Three plates solved together: A73233X, A48046S and A48047S.
  'Porte Université-Fabert': { x: -123.16, z: 296.84, bearing: 90 },
  // Rue Fabert, facing the rue Saint-Dominique. A47249S on the plan of the hall.
  'Porte Saint-Dominique-Fabert': { x: -125.3, z: 431.6, bearing: 90 },
  // Rue de Constantine. A45673S on the plan of the patio.
  'Porte Saint-Dominique-Constantine': { x: 117, z: 413.3, bearing: -91.2 },
  // Alfred Levard, rue de Grenelle. Plan II and his drawing.
  'Porte Grenelle-Fabert': { x: -62.28, z: 576.9, bearing: 0 },
  'Porte Grenelle-Constantine': { x: 58.4, z: 578.1, bearing: 0 },
  // Plans V and VIII, A47245S and the slanted air photographs.
  'Porte de Latour-Maubourg': { x: -183.4, z: 109.7, bearing: -6.6 },
  // Plans VII and IX and four slanted air photographs. Its solids are its own.
  'Porte Albert Ier': { x: albert.x, z: albert.z, bearing: albert.bearing },
  'Porte Victor-Emmanuel III': { x: victor.x, z: victor.z, bearing: victor.bearing },
}
// The footbridge gate west of the toy village. x runs along the bridge.
export const maubourg = {
  deck: 6,
  half: 3.95,
  piers: -30.4,
  pylons: -64.2,
  west: -66.4,
  booths: [
    [-3.7, -2.4, -90],
    [-5.9, -1.6, -62],
    [-6.5, 0.3, -90],
    [-5.6, 2.3, -118],
    [-3.6, 3.1, -90],
  ],
}
// Trees estimated for the avenue give way to the bridge and its stairs.
export function maubourgClearing(x: number, z: number) {
  const { x: X, z: Z, bearing } = gatePlan['Porte de Latour-Maubourg'],
    a = (bearing * Math.PI) / 180
  const u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  return u > -96 && u < 32 && Math.abs(v) < (u < -66 ? 10 : 7.6)
}
export type Gate = keyof typeof gatePlan

// Solid boxes in a gate's frame: left, right, far, near.
type Box = readonly [l: number, r: number, far: number, near: number]
const grenelle: readonly Box[] = [
  [-3.95, 3.95, -0.25, 0.25],
  ...[-1, 1].flatMap((s): Box[] => [
    [s * 7.2 - 0.75, s * 7.2 + 0.75, -0.25, 0.25],
    [s * 5.17 - 1.05, s * 5.17 + 1.05, -3.2, -1.1],
    [s * 3.95 - 0.3, s * 3.95 + 0.3, -1.35, -0.75],
    [s * 6.45 - 0.3, s * 6.45 + 0.3, -2.5, 0],
  ]),
]
const blocks: Record<Gate, readonly Box[]> = {
  'Porte Université-Constantine': [
    // Hall and lobby. The middle door is the way through.
    [-9.4, -3.4, -46.8, -11.7],
    [3.5, 7, -46.8, -11.7],
    [7, 9.1, -14.2, -13.9],
    [-1.25, -0.75, -13.8, -13.4],
    [0.88, 1.48, -13.8, -13.4],
    [-6.2, -3.72, -6.6, 0],
    [3.72, 6.2, -6.6, 0],
    [-0.75, 1.4, -5.5, -3.7],
    [-1.75, -0.95, -4.7, -3.9],
    [1.72, 2.35, -4.7, -3.9],
    [-7.6, -6, -6.2, -5.9],
  ],
  'Porte Université-Fabert': [
    [-6.63, -4.16, -1.23, 1.23],
    [4.16, 6.63, -1.23, 1.23],
    [-1.17, 1.48, -1, 1.2],
    [-3.95, -3.45, -0.65, -0.15],
    [3.4, 3.9, -0.65, -0.15],
    // Hall, shut at both ends, with the porch before its doors.
    [-10, -1.9, -53.4, -4.7],
    [1.9, 10, -53.4, -4.7],
    [-1.9, 1.9, -53.1, -6.6],
  ],
  'Porte Saint-Dominique-Fabert': [
    // The porch is open to the street, its three gates are shut.
    [-8.95, -6.15, -2.8, 0.1],
    [6.15, 8.95, -2.8, 0.1],
    [-9, 9, -55.5, -2.6],
    [-10.1, 10.1, -26.2, -18.4],
    [-10.1, 10.1, -46.7, -38.9],
    [-7.1, 0.2, -60.8, -55.3],
  ],
  'Porte Saint-Dominique-Constantine': [
    // Hall and its flower stands.
    [-9, 9, -48.9, -8.5],
    [-4.9, -3.4, -8.5, -7.4],
    [3.4, 4.9, -8.5, -7.4],
    // Screen on the street, open at the arch, and the walls beside it.
    [-13.8, -3.1, -1.5, -0.2],
    [3.1, 13.8, -1.5, -0.2],
    [-4.3, -3.2, -0.2, 0.7],
    [3.2, 4.3, -0.2, 0.7],
    // Beam piers, pools and bowls.
    [-8.4, -7.7, -8.6, -8.1],
    [7.7, 8.4, -8.6, -8.1],
    [-12.3, -7.8, -6.7, -2.3],
    [7.8, 12.3, -6.7, -2.3],
    [-15.1, -12.3, -5.6, -3.4],
    [12.3, 15.1, -5.6, -3.4],
    // Piers and ticket boxes on the kerb.
    [3.05, 4.55, 3.15, 3.65],
    [-4.35, -2.85, 3.15, 3.65],
    [0.4, 1.8, 2, 3.4],
    [-2.6, -1.2, 2, 3.4],
  ],
  'Porte Grenelle-Fabert': grenelle,
  'Porte Grenelle-Constantine': grenelle,
  'Porte de Latour-Maubourg': [
    ...[-1, 1].flatMap((s): Box[] => {
      const z = s * 3.53
      return [
        [-3.3, 3.3, z - 0.5, z + 0.5],
        [-32.6, -28.2, z - 0.6, z + 0.6],
        [-67.7, -60.7, z - 0.6, z + 0.6],
        [-64.7, -63.7, Math.min(s * 3, s * 6.7), Math.max(s * 3, s * 6.7)],
      ]
    }),
    // The stairs, from the point where a visitor can no longer pass below.
    // Below them the walls of the passage stop the way too.
    [8.7, 22.9, -4, 4],
    [2.4, 8.9, -4, -3.4],
    [-86.9, -72.7, -4, 4],
    [-72.9, -66.4, 3.4, 4],
    ...maubourg.booths.map(([x, z]): Box => [x - 0.8, x + 0.8, z - 0.8, z + 0.8]),
  ],
  'Porte Victor-Emmanuel III': [],
  'Porte Albert Ier': [
    ...albert.kiosks.map((k): Box => [k - 1.1, k + 1.1, -1.05, 1.2]),
    [-5, 5, -0.12, 0.12],
  ],
}
const reach = 92
export function gatesHit(x: number, z: number, pad: number) {
  if (victorHit(x, z, pad)) return true
  for (const k in gatePlan) {
    const g = gatePlan[k as Gate],
      dx = x - g.x,
      dz = z - g.z
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
    const a = (g.bearing * Math.PI) / 180,
      u = dx * Math.cos(a) + dz * Math.sin(a),
      v = dz * Math.cos(a) - dx * Math.sin(a)
    for (const [l, r, far, near] of blocks[k as Gate])
      if (u > l - pad && u < r + pad && v > far - pad && v < near + pad) return true
  }
  return false
}

// The halls belong to their gates, which draw them and stop the visitor.
// Middles and sizes for the map and the ground.
const middle = (k: Gate, x: number, z: number, w: number, d: number, h: number): Move => {
  const g = gatePlan[k],
    a = (g.bearing * Math.PI) / 180
  return {
    x: g.x + x * Math.cos(a) - z * Math.sin(a),
    z: g.z + x * Math.sin(a) + z * Math.cos(a),
    w,
    d,
    h,
    rot: g.bearing < 0 ? g.bearing + 90 : g.bearing - 90,
  }
}
export const moves: Record<string, Move> = {
  '22': middle('Porte Université-Constantine', -1.2, -30.35, 32.9, 16.4, 8.2),
  '23': middle('Porte Université-Fabert', 0, -28.9, 48.3, 16.8, 8.2),
  '21': middle('Porte Saint-Dominique-Fabert', 0, -27.6, 55.3, 17.7, 9.2),
  '20': middle('Porte Saint-Dominique-Constantine', 0, -28.6, 40.1, 17.6, 7.4),
}
export const solids: Record<string, Solid[]> = { '22': [], '23': [], '21': [], '20': [] }

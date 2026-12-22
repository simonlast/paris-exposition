import type { Move, Solid } from '../south/solid.ts'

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
    // Hall, with its door bay left open.
    [-10, -1.9, -53, -4.7],
    [1.9, 10, -53, -4.7],
    [-1.9, 0.43, -6.9, -6.7],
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
  ],
  'Porte Grenelle-Fabert': grenelle,
  'Porte Grenelle-Constantine': grenelle,
}
const reach = 62
export function gatesHit(x: number, z: number, pad: number) {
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

// The railway from the Invalides beside the amusement park, in its open cutting, with the low roofs
// of its platforms. Plain data, no three.js.
//
// Only A-144_0048, from the air, shows it. The 1925 plan draws the four roofs, and the photograph
// their pitch, the wall along the river side, the end walls and the footbridges between them. The
// frame has its origin on the ridge, x runs along the line to the east and z inland to the south.
export const origin = { x: -469, z: 143.8, bearing: -5.95 } as const
// Roofs, from the western end to the eastern. Between them lie forecourts with a bridge to the river.
export const roofs = [
  [-375, -246],
  [-218, -85],
  [-60, 79.6],
  [92, 146.6],
] as const
// Footbridges, by the end walls of the roofs. The westernmost follows the other two.
export const bridges = [-231, -72, 82.5] as const
export const cut = { l: -382, r: 153, river: -9.5, street: 3.75, floor: -6.2 } as const
export const roof = { half: 3.95, eaves: 2.1, ridge: 3, bay: 3.9 } as const

const [c, s] = [Math.cos((origin.bearing * Math.PI) / 180), Math.sin((origin.bearing * Math.PI) / 180)]
const toSite = (u: number, v: number) => [origin.x + u * c - v * s, origin.z + u * s + v * c] as const
// The hole in the ground, in convex pieces on the site.
export const lineCutting = (): (readonly [x: number, z: number])[][] => [
  [
    toSite(cut.l, cut.river),
    toSite(cut.r, cut.river),
    toSite(cut.r, cut.street),
    toSite(cut.l, cut.street),
  ],
]
export function overLine(x: number, z: number, pad = 1) {
  const [dx, dz] = [x - origin.x, z - origin.z]
  const [u, v] = [dx * c + dz * s, dz * c - dx * s]
  return u > cut.l - pad && u < cut.r + pad && v > cut.river - pad && v < cut.street + pad
}

// The fishmonger's kiosk of the French village (N120), in the frame of plate IX: metres, x to the
// east and z to the river. A47987S and A47996S, whose cameras are solved, meet on its south-east
// corner to 1 cm. The other end and the back repeat what is seen (inferred).
export const kiosk = { west: 10.15, east: 15.15, south: -2.23, north: -4.72, floor: 0.07 }
export const wall = {
  // Fluted pier beside each corner, on the long fronts and on the short ones.
  front: 0.69,
  side: 0.51,
  foot: 0.07,
  sill: 0.2,
  flutes: 2.1,
  head: 2.16,
  top: 2.56,
  // How far the glass stands back.
  back: 0.2,
}
// Slab of the canopy: how far it hangs over, and its lower and upper face.
export const canopy = { out: 0.58, low: 2.75, high: 2.91 }
// Glass roof: foot, knee and ridge.
export const lantern = {
  west: 11.44,
  east: 13.86,
  south: -2.8,
  north: -4.15,
  foot: 3.0,
  knee: 3.29,
  inset: 0.17,
  ridge: [12.27, 13.03, 3.57],
} as const
// The door takes the middle third of the front. Both leaves stand open (inferred).
export const door = { from: 12.19, to: 13.11, leaf: 0.46 }
// A marble counter runs along the back (inferred).
export const slab = { from: 10.95, to: 14.35, z: -4.02, w: 0.6, y: 0.86 }

type Line = readonly [ax: number, az: number, bx: number, bz: number]
const { west, east, south, north } = kiosk
const glass = south - wall.back
const solid: readonly Line[] = [
  [west, south, door.from - 0.1, south],
  [door.to + 0.1, south, east, south],
  [door.from, glass, door.from, glass - door.leaf],
  [door.to, glass, door.to, glass - door.leaf],
  [east, south, east, north],
  [west, south, west, north],
  [west, north, east, north],
  [slab.from, slab.z + slab.w / 2, slab.to, slab.z + slab.w / 2],
]
export function poissonnerieHit(x: number, z: number, wide: number, pad = Math.min(wide, 0.25)) {
  if (x < west - 0.6 || x > east + 0.6 || z < north - 0.6 || z > south + 0.6) return false
  return solid.some(([a, b, c, d]) => {
    const [u, v] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    return Math.hypot(x - a - u * t, z - b - v * t) < 0.02 + pad
  })
}
export const poissonnerieLevel = (x: number, z: number) =>
  x > west - 0.12 && x < east + 0.12 && z > north - 0.12 && z < south + 0.12 ? kiosk.floor : 0

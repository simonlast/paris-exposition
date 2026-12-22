// The gate of the avenue Victor-Emmanuel III: two equal pavilions joined by a
// footbridge. Plan VII of the official report draws the east one to a few
// centimetres, plan IX the west one. u runs from the avenue into the fair, v
// across, and each pavilion repeats on both sides of its axis.
type Point = readonly [u: number, v: number]
export const victor = { x: -228.27, z: -75.96, bearing: -5.79, gap: 27.6 }
export const deck = 5.45
// Stairs down into the fair, along the outer walls.
export const flight = { from: 18.7, to: 33, near: 10.9, far: 14.35 }

// Head of the bridge, with its niche.
export const head: readonly Point[] = [
  [-0.25, 2.72],
  [0.7, 2.72],
  [0.7, 3.2],
  [2.5, 3.2],
  [2.5, 2.9],
  [3.28, 2.9],
  [3.28, 3.95],
  [4.92, 6.2],
  [4.75, 6.65],
  [4.2, 6.75],
  [3.35, 5.62],
  [2.65, 5.35],
  [2.78, 4.75],
  [2.5, 4.35],
  [2, 4.08],
  [1.4, 3.98],
  [0.3, 3.95],
  [-0.25, 3.55],
]
// Pier between the bridge head and the ticket counter.
export const pier: readonly Point[] = [
  [5.5, 2.8],
  [6.4, 2.72],
  [6.55, 3.45],
  [7.4, 4.45],
  [6.95, 4.75],
  [5.5, 3.4],
]
// Outer wall, from the way in to the foot of the stairs.
export const outer: readonly Point[] = [
  [7.1, 10.55],
  [8.4, 12.35],
  [8.95, 13.05],
  [9.6, 13.65],
  [10.3, 14.05],
  [11.3, 14.3],
  [12.7, 14.4],
  [18.7, 14.35],
]
// Walls of the rooms under the deck, on the side of the passage.
export const rooms: readonly Point[] = [
  [8.62, 11.62],
  [9.75, 9.35],
  [9.45, 8.6],
  [9.75, 8.2],
  [10.4, 8.25],
  [11.9, 7.2],
  [11.9, 4.6],
  [18.7, 4.6],
  [18.7, 10.9],
]
// Posts as u, v and half width. Those on the axis stand once.
export const posts = {
  axis: [
    [0.05, 0.29],
    [2.8, 0.29],
    [6.1, 0.29],
    [12, 0.2],
    [15.25, 0.2],
  ],
  side: [
    [5.75, 8.35, 0.33],
    [8.35, 6.32, 0.25],
  ],
} as const
export const counters: readonly Point[] = [
  [6.62, 5.45],
  [8.78, 8.62],
]
export const stiles: readonly Point[] = [
  [7.35, 6.35],
  [8.12, 7.5],
]
// Iron posts under the bridge, as distance from the east pavilion.
export const props = [9.2, 18.4] as const

const solid: readonly (readonly Point[])[] = [
  head,
  pier,
  [
    [6.55, 10.4],
    [7.45, 9.95],
    ...rooms.slice(0, -1),
    [flight.from, flight.near],
    [flight.to, flight.near],
    [flight.to, flight.far],
    ...outer.slice(1).reverse(),
  ],
]
const away = (loop: readonly Point[], u: number, v: number) => {
  let within = false,
    least = Infinity
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = loop[i],
      [c, d] = loop[j]
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) within = !within
    const [p, q] = [c - a, d - b],
      t = Math.max(0, Math.min(1, ((u - a) * p + (v - b) * q) / (p * p + q * q)))
    least = Math.min(least, Math.hypot(u - a - t * p, v - b - t * q))
  }
  return within ? 0 : least
}
// Place in the frame of the east pavilion, and the same seen from the west one.
const local = (x: number, z: number) => {
  const a = (victor.bearing * Math.PI) / 180,
    dx = x - victor.x,
    dz = z - victor.z
  return [dx * Math.cos(a) + dz * Math.sin(a), Math.abs(dz * Math.cos(a) - dx * Math.sin(a))]
}
export function victorHit(x: number, z: number, pad: number) {
  const [east, v] = local(x, z)
  if (v > 16 || east > 35 || east < -63) return false
  for (const k of props) if (Math.hypot(east + k, v - 3.2) < 0.2 + pad) return true
  const u = Math.max(east, -victor.gap - east)
  if (u < -1.5) return false
  for (const [p, w] of posts.axis) if (Math.abs(u - p) < w + pad && v < w + pad) return true
  for (const [p, q, w] of posts.side) if (Math.hypot(u - p, v - q) < w + pad) return true
  for (const [p, q] of counters) if (Math.hypot(u - p, v - q) < 0.6 + pad) return true
  return solid.some((loop) => away(loop, u, v) < pad)
}
// Plain pavilion that stood in the walls of the gate, moved to where plan VII
// draws it.
const neighbours: Record<string, object> = {
  '89': { x: -225.3, z: -111.6, w: 21, d: 23.4, h: 8 },
}
export const besideVictor = <P extends { ref: string; x: number }>(p: P): P =>
  p.x < -200 ? { ...p, ...neighbours[p.ref] } : p
// Trees estimated for the avenue give way to the gate.
export function victorClearing(x: number, z: number) {
  const [east, v] = local(x, z),
    u = Math.max(east, -victor.gap - east)
  return u < 0 ? u > -14 && v < 6 : u < 34.5 && v < (u > 19 && v < 10 ? 0 : 16)
}

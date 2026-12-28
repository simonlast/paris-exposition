// The Alsatian oratory, G 80 on plan VII, west of the sunken garden. The camera of A47139 was solved
// on the posts, the steps and the tree of the plan. It gives the heights, and the places of the
// posts to about 5 cm. x runs along the front, z out of the porch, 0 is the ground.
export const oratory = { x: -230.094, z: -147.176, bearing: -44.8 } as const
export const floor = 0.58
export const head = 3.67
// Posts under the gable of the porch and of the pair on either side of the door behind.
export const porch = { z: 2.5, posts: [1.05, 1.58], back: 0.95 } as const
// The two posts at each end of the straight front, and the ring of posts behind it.
export const ends = [2.52, 2.97] as const
export const ring = { r: 2.9, z: -0.05, n: 12 } as const
export const steps = [
  { y: floor, z: 2.82, half: 1.86 },
  { y: 0.44, z: 3.12, half: 1.95 },
  { y: 0.3, z: 3.42, half: 2.04 },
  { y: 0.15, z: 3.72, half: 2.13 },
] as const
export function oratoireLevel(x: number, z: number) {
  if (z < porch.back) return 0
  for (const s of steps) if (Math.abs(x) < s.half && z < s.z) return s.y
  return 0
}
// The porch can be stood in. No source shows the room, so its door is as far as one gets.
export function oratoireHit(x: number, z: number, pad: number) {
  const a = Math.abs(x)
  if (z < porch.back + 0.15 + pad) {
    if (z < ring.z) return Math.hypot(x, z - ring.z) < ring.r + 0.2 + pad
    return a < ends[1] + 0.2 + pad
  }
  return z < porch.z + 0.2 + pad && a > porch.posts[0] - 0.2 - pad && a < porch.posts[1] + 0.2 + pad
}
// The same in site metres: height underfoot, if this is the place, and whether plants keep off.
const own = (x: number, z: number) => {
  const a = (oratory.bearing * Math.PI) / 180,
    [dx, dz] = [x - oratory.x, z - oratory.z]
  return [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)] as const
}
export const oratoryHeight = (x: number, z: number) => oratoireLevel(...own(x, z))
export const byOratory = (x: number, z: number) => Math.hypot(x - oratory.x, z - oratory.z) < 5.4

// Measures of the Soviet pavilion, plot 84. The frame has its origin at the north-west
// corner, x to the east and z to the south. Plan VII of the report gives the plan. The front, the
// stair, the roof boards and the tower were solved from five photographs of the west end
// and the air photograph A-144_0025 together. See research/atlas/ussr.md.
export const centre = { x: 14.98, z: 5.39 }
export const deep = 8.82
// The way through runs askew. `s` goes along it from the south-west corner of the north
// part, `t` across it from that part to the other.
export const lane = { bearing: -18.79, wide: 3.124, west: 6.606, length: 30.57 }
const a = (lane.bearing * Math.PI) / 180
export const toLane = (u: number, v: number) => ({
  s: u * Math.cos(a) + (v - deep) * Math.sin(a),
  t: (v - deep) * Math.cos(a) - u * Math.sin(a),
})
export const fromLane = (s: number, t: number) => ({
  u: s * Math.cos(a) - t * Math.sin(a),
  v: deep + s * Math.sin(a) + t * Math.cos(a),
})
// Edges of the steps cross the way at a slant. `p` counts from the one at the end wall.
export const stair = {
  slant: 0.8473,
  going: 0.34,
  rise: 0.15,
  level: 2.26,
  down: 12,
  landing: 1.54,
  up: 12,
}
export const base = 0.28
export const floor = stair.level + stair.rise * (stair.up + 1)
export const topOf = stair.landing + stair.going * (stair.up + 1)
const along = (s: number, t: number) => s + stair.slant * (lane.wide - t) - lane.west
export const lanePoint = (p: number, t: number) => p - stair.slant * (lane.wide - t) + lane.west
function climb(p: number) {
  const { going, rise, level, down, landing } = stair
  if (p >= topOf) return floor
  if (p >= 0) return level + rise * Math.max(0, (p - landing) / going)
  return p < -(down + 1) * going ? base : Math.max(base, level + (rise * p) / going)
}
// The doors to the upper rooms, along the way.
export const doors = [18.3, 20.0] as const
export const westDoor = [0.25, 1.69] as const
// Floor levels for a visitor, in the pavilion's own frame.
export function ussrLevel(u: number, v: number) {
  const { s, t } = toLane(u, v)
  if (t > -0.14 && t < lane.wide + 0.14) {
    const far = lane.length - s
    // The south-west and north-east corners stay open ground.
    if (along(s, t) > -4.4 && along(far, lane.wide - t) > -4.4)
      return Math.min(climb(along(s, t)), climb(along(far, lane.wide - t)))
  }
  if (inUpper(u, v)) return floor
  if (u > -0.6 && u < 13.2 && v > -0.4 && t < 0) return 0.36
  if (u > -0.62 && u < 7.6 && v >= 8.6 && v < 12.7) return 0.2
  return 0
}
// The upper room of the south part. The one to the north lies over a room that is
// entered from the ground, so its door is a look in only.
const inUpper = (u: number, v: number) => {
  const { s, t } = toLane(u, v)
  return t > lane.wide - 0.14 && v < 10.7 && u < 29.8 && s > lane.west + 0.3
}
export const posts: readonly (readonly [number, number])[] = [
  [17.5, -0.02],
  [18.27, 1.96],
  [19.25, 2.02],
]
export function ussrHit(u: number, v: number, pad: number) {
  if (u < -1 - pad || u > 31 + pad || v < -1.6 - pad || v > 13 + pad) return false
  const { s, t } = toLane(u, v)
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  const by = (l: number, r: number, from: number, to: number) =>
    s > l - pad && s < r + pad && t > from - pad && t < to + pad
  if (posts.some(([x, z]) => Math.hypot(u - x, v - z) < 0.14 + pad)) return true
  // The way through, between its two walls.
  const p = along(s, t),
    q = along(lane.length - s, lane.wide - t)
  const inLane = p > -4.3 && q > -4.3
  if (
    by(0, 13.9, -0.16, 0) ||
    by(13.9, 23.96, -0.16, 0) ||
    by(lane.west, doors[0], lane.wide, lane.wide + 0.16) ||
    by(doors[1], lane.length, lane.wide, lane.wide + 0.16) ||
    // Rails beside the lower steps.
    by(2.3, lane.west, lane.wide - 0.12, lane.wide) ||
    by(lane.length - lane.west, lane.length - 2.3, 0, 0.12)
  )
    return true
  if (inLane && t > 0 && t < lane.wide) return false
  // The white boards that close the foot of the stair to the road, at both ends.
  if (on(-0.45, -0.1, deep, 11.5) || on(30.06, 30.41, -0.72, 10.78 - deep)) return true
  if (t < 0) {
    // North part: outer walls with the door in the west front, racks inside.
    return (
      on(-0.1, 0.1, westDoor[1], deep) ||
      on(-0.1, 0.1, 0, westDoor[0]) ||
      on(0, 12.8, -0.1, 0.12) ||
      (t < 0 && on(12.7, 14, 0, 4.1)) ||
      on(0.5, 1.1, 5.2, 8.4) ||
      on(3.2, 8.6, 0.3, 0.95) ||
      on(5.2, 7.4, 2.7, 3.5)
    )
  }
  // South part: the upper room, reached from the way through.
  if (on(29.8, 30.06, 1.9, 10.9) || on(8.1, 30, 10.6, 10.95)) return true
  return s < lane.west + 0.25 + pad && s > lane.west - 1.6 && v < 11
}

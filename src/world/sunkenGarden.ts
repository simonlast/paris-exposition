// The sunken rock garden west of the Commissariat, the "vallée suisse" of the Cours-la-Reine, with
// the Home du Jour standing in its upper pond. Banks, water, walks and steps are those of plan VII
// of the report (G 78 to G 84). The pond is still there: IGN's ground of today (RGE Alti) has its
// bottom 2.4 m under the street round it and its outline where the plan puts it. Levels of the
// water, the walk and the terrace come from A45450. Site metres, x east and z south, 0 is the street.
export type Spot = readonly [x: number, z: number]
export const valley = { west: -230, east: -201.6, north: -180, south: -132.4 } as const

// The house, from the middle of its front wall. The camera of A45450, which has the columns of the
// Grand Palais behind it, puts it 1 m east of the plan.
export const home = { x: -215.15, z: -166.53, bearing: -6.1 } as const
// The rest of the garden moves with it.
const moved = (line: readonly Spot[]) => line.map(([x, z]): Spot => [x + 1, z])
const [cos, sin] = [Math.cos((home.bearing * Math.PI) / 180), Math.sin((home.bearing * Math.PI) / 180)]
export const toHome = (x: number, z: number): Spot => [
  (x - home.x) * cos + (z - home.z) * sin,
  (z - home.z) * cos - (x - home.x) * sin,
]
export const fromHome = (u: number, v: number): Spot => [
  home.x + u * cos - v * sin,
  home.z + u * sin + v * cos,
]
export const house = {
  half: 3.6,
  deep: 8.43,
  floor: 0.18,
  terrace: -0.5,
  round: 3.45,
  middle: 0.05,
} as const

export const upper = {
  level: -1.45,
  line: moved([
    [-221.7, -169.6],
    [-221.4, -166.4],
    [-220.6, -163.2],
    [-219.6, -161],
    [-217.4, -160.6],
    [-215.2, -161.1],
    [-212.9, -161.3],
    [-211.4, -163.3],
    [-210.3, -165.6],
    [-209.5, -168.1],
    [-206.7, -171.9],
    [-206.4, -173.4],
    [-210, -174],
    [-214, -174.6],
    [-219.8, -174],
    [-220.4, -170.2],
  ]),
}
export const lower = {
  level: -2.2,
  line: moved([
    [-218.6, -159.9],
    [-217.9, -157.4],
    [-217.7, -154],
    [-218.3, -150.6],
    [-217.8, -149.7],
    [-215.4, -149.5],
    [-214.9, -151.4],
    [-214.6, -154.4],
    [-214.1, -156.6],
    [-213.6, -159.7],
    [-215.6, -159.4],
  ]),
}
export const stream = {
  level: -2.3,
  line: moved([
    [-218.3, -147.4],
    [-218.6, -144.2],
    [-219.1, -140.6],
    [-219.8, -136.1],
    [-217.6, -136],
    [-216.9, -138.6],
    [-216, -142.6],
    [-215.7, -147.9],
  ]),
}
export const waters = [upper, lower, stream]
// Where the upper pond runs over low ledges of rock into the next one, in five steps (A45450).
export const cascade = { west: -217.95, east: -215.25, top: -160.95, foot: -159.35, steps: 5 } as const
// The walk through the valley, about 4 m wide.
export const walk = moved([
  [-206.4, -172.4],
  [-203.7, -167.2],
  [-205.4, -164.6],
  [-207.2, -160],
  [-208.7, -156],
  [-210.2, -152],
  [-210.6, -148.8],
  [-210.2, -145.9],
  [-211.6, -144.2],
  [-211.9, -139.4],
  [-211.3, -136.6],
  [-210.2, -132.4],
  [-218, -132.4],
  [-216.3, -135.6],
  [-215.2, -140],
  [-214.9, -146.8],
  [-219.4, -147.4],
  [-219.4, -149],
  [-214.6, -149.1],
  [-213.7, -154],
  [-212.3, -159.4],
  [-210.6, -163.5],
  [-209.4, -166.3],
])
// Steps down from the street on the east side and from the chapel on the west: middle of the head
// and of the foot, and the width.
export const stairs = [
  { head: [-202.4, -148], foot: [-209.4, -147.3], wide: 2.7, steps: 13 },
  { head: [-223.4, -145.4], foot: [-218.2, -148], wide: 1.8, steps: 13 },
] as const satisfies readonly { head: Spot; foot: Spot; wide: number; steps: number }[]
// The wall that carries the way in from the gate above the end of the walk.
export const wall: readonly [Spot, Spot] = [
  [-206.5, -175.2],
  [-202.7, -167],
]

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp = (t: number) => Math.max(0, Math.min(1, t))
// The walk falls gently to the south.
export const walkLevel = (z: number) => -1.48 - 0.55 * clamp((z + 166) / 20)

export function inside(line: readonly Spot[], x: number, z: number) {
  let odd = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = line[i],
      [c, d] = line[j]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
  }
  return odd
}
// How far a point lies from the edge of an outline.
export function off(line: readonly Spot[], x: number, z: number, closed = true) {
  let least = Infinity
  for (let i = closed ? 0 : 1, j = closed ? line.length - 1 : 0; i < line.length; j = i++) {
    const [a, b] = line[j],
      [c, d] = line[i]
    const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
    least = Math.min(least, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  }
  return least
}
export const inValley = (x: number, z: number) =>
  x > valley.west && x < valley.east && z > valley.north && z < valley.south
// The same for the shaders of the ground round it, which leave the valley open.
export const valleyFloor = `
bool valleyFloor(vec2 p){
  return p.x>${valley.west.toFixed(2)}&&p.x<${valley.east.toFixed(2)}&&p.y>${valley.north.toFixed(2)}&&p.y<${valley.south.toFixed(2)};
}
`
const above = (x: number, z: number) => {
  const [[a, b], [c, d]] = wall
  return (c - a) * (z - b) - (d - b) * (x - a) < 0 && z < d + 1.2
}
export function flight(x: number, z: number) {
  for (const { head, foot, wide, steps } of stairs) {
    const [dx, dz] = [foot[0] - head[0], foot[1] - head[1]]
    const long = Math.hypot(dx, dz)
    const t = ((x - head[0]) * dx + (z - head[1]) * dz) / long
    const aside = Math.abs((x - head[0]) * dz - (z - head[1]) * dx) / long
    if (t < -0.4 || t > long || aside > wide / 2) continue
    const low = walkLevel(foot[1])
    return t < 0 ? 0 : (low * Math.floor((t / long) * steps + 1)) / (steps + 1)
  }
}
// The earth of the valley, without house, steps and stones.
export function earth(x: number, z: number) {
  if (above(x, z)) return 0
  const base = walkLevel(z)
  const { west, east, top, foot, steps } = cascade
  if (x > west && x < east && z > top && z < foot) {
    const step = Math.floor(((z - top) / (foot - top)) * steps + 1) / (steps + 1)
    return upper.level - 0.1 + (lower.level - upper.level) * step
  }
  for (const { line, level } of waters)
    if (inside(line, x, z)) return level - 0.2 - 0.6 * smooth(clamp(off(line, x, z) / 0.9))
  if (inside(walk, x, z)) return base
  const path = off(walk, x, z)
  let far = path,
    low = base,
    pond = Infinity
  for (const { line, level } of waters) {
    const d = off(line, x, z)
    pond = Math.min(pond, d)
    if (d < far) [far, low] = [d, level + 0.03]
  }
  // A bank of stones, then a slope that eases off towards the street. The strip between the walk
  // and a pond stays as low as the walk: in A45450 it hides neither boat nor gangway.
  const rise = Math.min(1, far / 4.6) * clamp((path + pond - 2.6) / 1.6)
  const bank = low * (1 - smooth(rise) * 0.55 - 0.45 * rise)
  // Along the edges of the hole it meets the street.
  const rim = Math.min(x - valley.west, valley.east - x, z - valley.north)
  return Math.min(0, bank * smooth(clamp(rim / 1.6)))
}
// The way over the water: a landing against the terrace and a ramp down to the walk, in the frame
// of the house (A45450).
export const gangway = {
  landing: [0.95, 1.95, 2.9, 4.25],
  top: -0.78,
  start: [2.42, 3.75],
  foot: [3, 5.55],
  wide: 1.02,
} as const
// Underfoot. The house stays shut, its terrace can be stood on.
export function valleyHeight(x: number, z: number) {
  const step = flight(x, z)
  if (step !== undefined) return step
  const [u, v] = toHome(x, z)
  if (v > -9 && v < 7 && Math.abs(u) < 5) {
    if (v > 0 && Math.hypot(u - house.middle, v) < house.round) return house.terrace
    const over = onGangway(u, v)
    if (over !== undefined) return over
  }
  return earth(x, z)
}
export function onGangway(u: number, v: number) {
  const [l, r, near, far] = gangway.landing
  if (u > l && u < r + 0.6 && v > near && v < far) return gangway.top
  const [a, b] = gangway.start
  const [dx, dz] = [gangway.foot[0] - a, gangway.foot[1] - b]
  const long = Math.hypot(dx, dz)
  const t = ((u - a) * dx + (v - b) * dz) / long
  const aside = Math.abs((u - a) * dz - (v - b) * dx) / long
  if (t < 0 || t > long || aside > gangway.wide / 2) return
  const [x, z] = fromHome(...gangway.foot)
  return gangway.top + ((walkLevel(z) + 0.05 - gangway.top) * t) / long
}
// What stops a visitor: water, banks steeper than a stair, the house and its walls.
export function valleyHit(x: number, z: number, pad: number) {
  if (!inValley(x, z)) return false
  if (flight(x, z) !== undefined) return false
  const [u, v] = toHome(x, z)
  if (Math.abs(u) < house.half + 1.7 + pad && v < pad && v > -house.deep - pad) return true
  if (v >= pad && Math.hypot(u - house.middle, v) < house.round - pad)
    return Math.hypot(u - house.middle, v) < 2.35 + pad || (u > 2.35 - pad && v < 2.6 + pad)
  if (onGangway(u, v) !== undefined) return false
  if (Math.hypot(u - house.middle, v) < house.round && v > 0) return u < 0.9 || u > 2.6
  if (inside(walk, x, z) || off(walk, x, z) < 0.1) return false
  return earth(x, z) < -0.12
}
// The single trees that the plan draws as small circles, with the ground they stand on.
export const valleyTrees = moved([
  [-211.2, -177.8],
  [-224.2, -160.6],
  [-226.6, -147.5],
  [-210.2, -142.3],
  [-205.1, -137.9],
  [-205.1, -157.1],
  [-204, -152],
  [-219.2, -134.9],
])
// The hole in the ground of the fair, as half its length and half its width.
export const valleyWell = {
  x: (valley.west + valley.east) / 2,
  z: (valley.north + valley.south) / 2,
  long: (valley.east - valley.west) / 2,
  wide: (valley.south - valley.north) / 2,
}

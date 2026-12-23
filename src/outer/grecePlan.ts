// Measures of the Greek pavilion, plot 80, solved from the plates A45553 and A47119S together
// with plan VII of the report. The origin is the south-west corner at ground level, x to the
// east and z to the river. See docs/places/italy-and-outer.md.
export const east = 11.36
export const north = -8.91
export const notch = { x: 6.37, z: -7.24 }
// The block at the south-west corner, in front of which the gallery starts.
export const corner = 3.51
export const storey = 4.34
export const eave = 8.16
// Set back above the gallery, which leaves a terrace.
export const back = -1.79
// `spring` is the underside of its wall between the arches, `end` where it stops on the stair side.
export const gallery = { out: 0.28, glass: -0.66, base: 1.1, spring: 2.885, end: -4.225, top: 5.17 }
export const partition = { l: 8.32, r: 8.79, z: -0.3 }
export const pier = { l: 10.6, z: -0.174 }
// The round pier of the flagstaff. It leans in from its foot, and the end of the gallery runs
// into it. Where its middle stands and how thick it is, by height.
export const post = { x: 11.97, z: 0.02 }
export const lean = [
  [0, 12.28, 0.13, 0.31], [0.45, 12.22, 0.16, 0.27], [1, 12.18, 0.19, 0.24], [2, 12.17, 0.18, 0.22], [3, 12.19, 0.12, 0.23],
  [3.7, 12.15, 0.08, 0.25], [4.4, 12.06, 0.04, 0.28], [5.05, post.x, post.z, 0.303], [5.7, post.x, post.z, 0.3],
] as const
export const porch = { floor: 0.16, z: -3.86, mid: [-2.225, -1.81] as const }
// The balcony on the north side, and the porch steps under it from top to bottom.
export const entry = { l: 3.3, z: -9.7, floor: 0.45, steps: [-8.87, -9.2, -9.7] as const, from: 2.8, to: 6.0 }
export const stair = {
  l: 9.75,
  r: 10.92,
  outer: 11.42,
  foot: -9.95,
  turn: -8.5,
  top: 2.1,
  // The three rounded steps, none quite on the middle of the next: middle, radius, and the
  // shorter reach towards the cheek.
  round: { rise: 0.17, at: [[10.24, -9.751, 1.51, 1.08], [10.31, -9.924, 1.035, 0.66], [10.15, -9.815, 0.783, 0.56]] as const },
}
// Risers of the two flights.
export const first = 9
export const second = 13
export const pool = { l: -1.55, r: -0.05, n: -3.25, s: -1.07, rim: 0.37 }
export function greceLevel(x: number, z: number) {
  const { l, r, foot, turn, top, round } = stair
  if (z <= foot && z > foot - 1.5) {
    const n = round.at.filter(([a, b, q, near]) => Math.hypot(((x - a) * q) / (x > a ? near : q), z - b) < q).length
    if (n) return n * round.rise
  }
  if (x > l - 0.1 && x < r && z > foot && z < notch.z) {
    const from = 3 * round.rise
    if (z > turn) return top
    const n = Math.ceil(((z - foot) / (turn - foot)) * (first - 1))
    return from + ((top - from) * n) / first
  }
  if (z > -8.4 && z < notch.z) {
    if (x >= notch.x && x <= l) return top + ((storey - top) * Math.min(second, Math.ceil(((l - x) / (l - notch.x)) * (second - 1)) + 1)) / second
    if (x < notch.x && x > corner) return storey
  }
  // Porch under the balcony.
  if (x > entry.from && x < entry.to && z < north + 0.3 && z > entry.steps[2]) return entry.floor - 0.15 * entry.steps.filter((edge) => z < edge).length
  if (x > partition.r && x < east && z > porch.z && z < 0) return porch.floor
  return 0
}
export function greceHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) => x > l - pad && x < r + pad && z > n - pad && z < s + pad
  return (
    Math.hypot(x - lean[0][1], z - lean[0][2]) < lean[0][3] + pad ||
    on(east, lean[0][1], -0.17, 0.4) ||
    // The house without the loggia, the stair and the open porch.
    on(0, corner, north, 0) ||
    on(corner, notch.x, -7.3, 0) ||
    on(corner, notch.x, north, north + 0.25) ||
    on(notch.x, partition.r, notch.z, 0) ||
    on(partition.r, east, notch.z, porch.z) ||
    on(pier.l, east, pier.z, 0) ||
    on(11, east, porch.z, porch.mid[1]) ||
    // Consoles of the balcony.
    on(entry.l, entry.l + 0.4, north - 0.45, north) ||
    on(notch.x - 0.4, notch.x, north - 0.45, north) ||
    // Walls of the stair, and the bed beside it.
    on(stair.r, 11.95, stair.foot - 0.05, notch.z) ||
    on(stair.l - 1.3, stair.l - 0.1, stair.foot - 0.1, -8.4) ||
    on(notch.x, stair.l - 0.1, -8.65, -8.4) ||
    on(pool.l, pool.r, pool.n, pool.s)
  )
}

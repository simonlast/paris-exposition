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
export const back = -1.97
export const gallery = { out: 0.23, glass: -0.66, base: 1.2, spring: 3.0 }
export const partition = { l: 8.42, r: 8.77, z: -0.3 }
export const pier = { l: 10.74, z: -0.47 }
// The round pier of the flagstaff, 0.66 at its foot.
export const post = { x: 11.83, z: 0.3 }
// The oriental thuja beside the porch, A45553.
export const thuya = { x: 8.65, z: -9.25 }
export const porch = { floor: 0.16, z: -3.92, mid: [-2.33, -1.97] as const }
export const entry = { l: 3.61, z: -9.7, floor: 0.45 }
export const stair = {
  l: 9.75,
  r: 10.92,
  outer: 11.42,
  foot: -9.95,
  turn: -8.5,
  top: 2.1,
  round: { x: 10.5, z: -9.95, r: [1.42, 1.1, 0.8] as const, rise: 0.17 },
}
// Risers of the two flights.
export const first = 9
export const second = 13
export const pool = { l: -1.55, r: -0.05, n: -3.25, s: -1.07, rim: 0.37 }
export function greceLevel(x: number, z: number) {
  const { l, r, foot, turn, top, round } = stair
  if (z <= foot && z > foot - 1.5) {
    const d = Math.hypot(x - round.x, z - round.z)
    const n = round.r.filter((q) => d < q).length
    if (n) return n * round.rise
  }
  if (x > l - 0.1 && x < r && z > foot && z < notch.z) {
    const from = 3 * round.rise
    if (z > turn) return top
    const n = Math.ceil(((z - foot) / (turn - foot)) * (first - 1))
    return from + ((top - from) * n) / first
  }
  if (z > -8.4 && z < notch.z) {
    if (x >= notch.x && x <= l)
      return (
        top +
        ((storey - top) * Math.min(second, Math.ceil(((l - x) / (l - notch.x)) * (second - 1)) + 1)) /
          second
      )
    if (x < notch.x && x > corner) return storey
  }
  // Porch under the balcony.
  if (x > entry.l && x < notch.x && z < north + 0.3 && z > entry.z - 0.75)
    return entry.floor - 0.15 * Math.max(0, Math.ceil((entry.z - 0.05 - z) / 0.35))
  if (x > partition.r && x < east && z > porch.z && z < 0) return porch.floor
  return 0
}
export function greceHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  return (
    Math.hypot(x - post.x, z - post.z) < 0.64 + pad ||
    // The thuja by the porch.
    Math.hypot(x - thuya.x, z - thuya.z) < 0.36 + pad ||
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
    on(stair.l - 0.62, stair.l - 0.1, stair.foot - 0.2, -8.4) ||
    on(notch.x, stair.l - 0.1, -8.65, -8.4) ||
    on(pool.l, pool.r, pool.n, pool.s)
  )
}

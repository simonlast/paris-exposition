// The offices along the station, plot 34, read from plan IV of the report. Site metres. Plain data.
export const long = { l: -109.4, r: -73.75, n: 224.95, s: 232.1 } as const
export const windows = [
  [-108.4, -107.05],
  [-105.35, -103.05],
  [-101.95, -100.75],
  [-97.75, -95.2],
  [-87.05, -84.75],
] as const
export const doors = [
  [-106.95, -106.1],
  [-100.5, -99.65],
  [-99.25, -98],
  [-94.9, -93.95],
  [-88.85, -87.95],
  [-83.1, -81.7],
] as const
export const room = { l: -80.95, r: -77.75, s: 233.4, window: [-80.05, -78.7] } as const
export const passage = { l: -77.15, r: -74.45 } as const
export const porch = { l: -84.25, r: -80.95, s: 233.75 } as const
export const garage = { l: -115.7, r: -111.85, s: 230.65, back: 229.1, gate: [-114.95, -112.7] } as const
export const height = 3.55
export const high = 2.75

export function officesHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  return (
    on(long.l, long.r, long.n, long.s) ||
    on(room.l, room.r, long.s, room.s) ||
    on(garage.l, garage.r, long.n, garage.s) ||
    on(garage.r, long.l, long.n, garage.back) ||
    Math.hypot(x - porch.l - 0.28, z - porch.s + 0.28) < 0.1 + pad
  )
}

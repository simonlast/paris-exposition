// Movable things on the grounds: where the photographs show them, in world
// metres. Positions come from floor rays through the fitted cameras in
// survey.ts, so depth is good to about half a metre within 25 m of the lens.
// A facing is the walking yaw of somebody sitting down: 0 looks north to the
// bridge, 90 looks east.
export type SeatKind = 'slat' | 'folded' | 'iron' | 'arm'
export type Seat = [x: number, z: number, facing: number, kind?: SeatKind]

// Several chairs drawn up side by side, from the first to the last.
function row(a: [number, number], b: [number, number], n: number, facing: number, iron: number[] = []) {
  return Array.from({ length: n }, (_, i): Seat => {
    const t = n > 1 ? i / (n - 1) : 0
    const sway = Math.sin(i * 2.4 + a[0]) * 0.06
    const kind = iron.includes(i) ? 'iron' : 'slat'
    const x = a[0] + (b[0] - a[0]) * t + sway * 0.7
    return [x, a[1] + (b[1] - a[1]) * t + sway, facing + 9 * Math.sin(i * 4.1 + a[1]), kind]
  })
}

export const seats: Seat[] = [
  // A45626S. Along the shrubs before the Halte-relais.
  [-151.2, -150.16, 252],
  [-150.6, -149.75, 262],
  [-150.1, -149.0, 240],
  [-149.6, -148.5, 256],
  [-149.1, -147.8, 248],
  // A47096S. Between the glove pavilion and Lambert's lawn.
  [10.67, 144.58, 205],
  [11.74, 142.14, 196],
  [12.65, 140.22, 212],
  [13.44, 140.71, 108],
  [12.27, 147.01, 214],
  [12.86, 147.5, 128],
  ...row([20.05, 142.12], [22.55, 143.2], 6, 205, [3]),
  [17.93, 147.36, 122],
  [21.19, 147.25, 296],
  [22.17, 147.04, 288],
  [23.49, 146.96, 302],
  [30.9, 140.25, 210],
  [31.45, 139.9, 150],
  // A47967S. Three on the edge of the footway beyond the porch.
  ...row([11.11, 138.6], [11.27, 139.9], 3, 262),
  // A45570 and A45568S. The group off the corner of the archer's lawn. That
  // camera is not fitted, so the group is placed from the lawn's corner.
  [32.2, 148.75, 100],
  [32.95, 149.1, 82],
  [33.75, 148.95, 285],
  [34.35, 148.45, 262],
  [33.5, 147.95, 188],
  // A45499S. Two against the plinth of the northern bow.
  [35.98, 150.35, 268],
  [35.72, 151.0, 236],
  // A45571X. Seven along the flower bed on the far side of the gallery.
  ...row([49.55, 150.6], [49.55, 156.4], 7, 90),
  ...row([49.6, 164.6], [49.6, 167.1], 4, 90),
  // A45572S. On the turf beside the figure.
  [36.12, 202.72, 148],
  [35.6, 202.95, 156],
  // A47095 and A47094X. The row before the entrance hedge, and the knot of
  // chairs at its end. Set out from the steps, since the camera is not fitted.
  ...row([26.9, 221.2], [26.5, 225.2], 7, 268),
  [27.2, 226.2, 238],
  [27.0, 227.1, 214],
  [27.7, 227.6, 306, 'iron'],
  [28.4, 227.9, 172, 'arm'],
  [28.1, 226.7, 40],
  [28.9, 227.2, 318],
  // A45525. Along the foot of the Italian front.
  [-20.46, -133.92, 86],
  [-21.07, -133.12, 98],
  [-21.92, -134.67, 78],
  [-21.95, -135.37, 104],
  [-21.77, -136.02, 60],
  [-24.42, -135.86, 88],
  [-24.72, -136.52, 92],
  [-24.83, -137.27, 40, 'folded'],
  // A47136S. On the grass strip and round the lamp by the Belgian portal.
  [24.4, -124.6, 236],
  [24.95, -124.0, 230],
  [23.22, -121.2, 228],
  [24.27, -121.2, 246],
  [26.54, -117.56, 262],
  [27.58, -116.41, 80],
  // A45594S and A45557S. Facing the French gallery, with bent iron chairs at
  // the near end, then a second knot past the gap in the planting.
  [34.82, 361.6, 62, 'iron'],
  [34.45, 362.5, 84],
  [34.2, 363.45, 100, 'iron'],
  [34.72, 364.25, 72],
  ...row([34.3, 365.3], [34.26, 377.3], 15, 86, [4]),
  [34.22, 396.3, 70],
  [34.1, 397.2, 96],
  [34.55, 398.1, 60],
  [34.18, 400.6, 88],
  ...row([34.05, 409.5], [34.05, 412.6], 4, 92),
  // A45489. Loose chairs under and before the foreign gallery.
  [-40.55, 343.76, 238],
  [-39.67, 343.29, 262, 'arm'],
  [-44.5, 343.35, 118],
  [-45.55, 342.2, 160],
  [-45.87, 332.23, 78],
  [-35.0, 335.5, 262],
  [-35.2, 336.55, 288],
  [-35.3, 338.6, 250, 'folded'],
  // A45526. Armchairs along the quay behind the urn, and more against a tree.
  [157.5, -103.8, 84, 'arm'],
  [154.2, -104.05, 98, 'arm'],
  [156.1, -103.2, 72, 'arm'],
  [153.0, -103.6, 112, 'arm'],
  [150.4, -103.3, 30, 'folded'],
  [150.55, -103.75, 28, 'folded'],
  [150.7, -104.2, 33, 'folded'],
  [151.4, -105.6, 86, 'arm'],
  [150.9, -106.5, 104, 'arm'],
  // A45691. Loose chairs between the avenue and the café.
  [142.31, -138.6, 160, 'arm'],
  [143.2, -138.9, 188, 'arm'],
  [145.5, -138.4, 175, 'arm'],
]

// A45691. The café terrace beyond the avenue. The plate shows two files of
// tables with slatted chairs. Their number is read along the kerb, and the
// depth of the second file is a guess. They keep clear of the avenue's trees.
export const tables = Array.from({ length: 10 }, (_, i) => ({
  x: [136.1, 138.5, 140.9, 145.2, 147.5][i % 5] + 0.12 * Math.sin(i * 5.1),
  z: -140.3 - Math.floor(i / 5) * 1.95 - (i % 5) * 0.12 + 0.2 * Math.sin(i * 3.3),
}))
// Cnum plate II-51. Two files of tables under the balcony of the
// Halte-relais, from the stair to the far end, set out by floor rays.
for (let i = 0; i < 13; i++) {
  const u = 7 + (i % 7) * 1.75 + (i > 6 ? 0.8 : 0) + 0.2 * Math.sin(i * 4.3),
    v = (i > 6 ? 4.2 : 1.6) + 0.25 * Math.sin(i * 2.9)
  tables.push({ x: -162.78 + 0.6997 * u + 0.7145 * v, z: -169.2 - 0.7145 * u + 0.6997 * v })
}
for (const [i, { x, z }] of tables.entries())
  for (let k = 0; k < (i % 3 ? 3 : 2); k++) {
    const a = i * 1.1 + k * 2.15,
      r = 0.64 + 0.12 * Math.sin(i + k * 2)
    const c = Math.sin(a),
      d = Math.cos(a)
    seats.push([x + c * r, z + d * r, (Math.atan2(-c, d) * 180) / Math.PI + 14 * Math.sin(i * 2 + k)])
  }

// A45691. Green city benches on the far footway, facing the basin.
export const benches = [
  { x: 151.9, z: -128.1, facing: 174 },
  { x: 143.4, z: -129.0, facing: 174 },
]

// Painted cases on short feet. A47967S and A47096S show dark conifers in
// pale blue cases about 45 cm square and clipped yews in smaller ones.
export type Crate = { x: number; z: number; size: number; plant: 'conifer' | 'clipped'; top: number }
export const crates: Crate[] = [
  { x: 9.95, z: 119.3, size: 0.56, plant: 'conifer', top: 3.5 },
  { x: 9.95, z: 122.24, size: 0.58, plant: 'conifer', top: 3.85 },
  { x: 9.8, z: 126.8, size: 0.46, plant: 'clipped', top: 1.42 },
  { x: 10.05, z: 127.38, size: 0.58, plant: 'conifer', top: 3.75 },
  { x: 9.8, z: 127.95, size: 0.46, plant: 'clipped', top: 1.44 },
  { x: 9.7, z: 132.3, size: 0.46, plant: 'clipped', top: 1.38 },
  { x: 9.95, z: 133.05, size: 0.58, plant: 'conifer', top: 3.4 },
  // Either side of the porch in A47096S and A45593S.
  { x: 12.0, z: 135.4, size: 0.54, plant: 'conifer', top: 2.95 },
  { x: 18.25, z: 135.4, size: 0.54, plant: 'conifer', top: 2.85 },
]

// A47099. One octagonal box before each pier of the shopping gallery. The
// near rim gives .8 m across and .36 m high against the pier width.
export const troughs = { x: 56.02, step: 0.62, width: 0.8, height: 0.36 }

// A45525. Clipped heads on bare stems, in small round tubs. Two stand on the
// ledge along the Italian front, four on the ends of the steps. The seat is
// the height of the step under each tub.
export const standards = [
  { x: -25.81, z: -120.09, top: 2.3, width: 0.72, seat: 0.75 },
  { x: -24.53, z: -123.83, top: 2.2, width: 0.62, seat: 0.15 },
  { x: -25.36, z: -124.6, top: 2.2, width: 0.66, seat: 0.45 },
  { x: -26.08, z: -125.03, top: 2.2, width: 0.64, seat: 0.75 },
  { x: -25.78, z: -128.75, top: 2.2, width: 0.66, seat: 0.45 },
  { x: -25.14, z: -129.92, top: 2.2, width: 0.62, seat: 0.15 },
  { x: -27.16, z: -133.52, top: 2.3, width: 0.68, seat: 0.75 },
]

// A47096S, A45570 and A47977S see one signpost beside the last trellis panel.
export const signposts = [{ x: 30.35, z: 139.45, facing: 212 }]

// A45525. White timber stand beyond the Italian pavilion, seen across the
// avenue. A45534 looks past Britain at a darker one under the chestnuts.
export const kiosks = [
  { x: -34.13, z: -139.85, facing: 62, w: 2.3, d: 1.5, h: 2.5, dark: false },
  { x: -44.6, z: -108.9, facing: 92, w: 2.5, d: 2.1, h: 3.2, dark: true },
]

// A45578S. On the turf before the Mulhouse hedge.
export const boards = [{ x: -14.1, z: 340.5, facing: 25 }]

// A45415. The first-aid chest at the end of the patio fence.
export const chests = [{ x: -62.05, z: 346.3, facing: 196 }]

// A47096S. The gardeners' hose, left lying across the pavement.
export const hose: [number, number][] = [
  [11.3, 138.0],
  [12.15, 138.3],
  [11.9, 141.4],
  [11.65, 143.9],
  [12.0, 145.1],
  [12.95, 145.5],
  [15.2, 144.4],
  [17.7, 143.72],
  [20.3, 143.6],
  [23.2, 143.35],
  [26.6, 142.2],
  [29.3, 141.55],
  [30.3, 140.4],
]

// Shared with the walk, so nobody passes through a chair or a crate.
const cell = 4
const grid = new Map<string, [number, number, number][]>()
function solid(x: number, z: number, r: number) {
  const reach = r + 0.01
  for (let i = Math.floor((x - reach) / cell); i <= Math.floor((x + reach) / cell); i++)
    for (let j = Math.floor((z - reach) / cell); j <= Math.floor((z + reach) / cell); j++) {
      const key = i + ',' + j
      const list = grid.get(key)
      if (list) list.push([x, z, r])
      else grid.set(key, [[x, z, r]])
    }
}
for (const [x, z] of seats) solid(x, z, 0.36)
for (const { x, z, size } of crates) solid(x, z, size / 2 + 0.12)
for (const { x, z } of standards) solid(x, z, 0.36)
for (const { x, z } of signposts) solid(x, z, 0.5)
for (const { x, z } of [...boards, ...chests]) solid(x, z, 0.45)
for (const { x, z } of tables) solid(x, z, 0.4)
for (const { x, z, facing } of benches)
  for (const s of [-0.85, 0, 0.85])
    solid(x + s * Math.cos((facing * Math.PI) / 180), z + s * Math.sin((facing * Math.PI) / 180), 0.42)
for (const { x, z, w, d } of kiosks) solid(x, z, Math.hypot(w, d) / 2 + 0.2)

export function hitsLife(x: number, z: number) {
  const near = grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell))
  return !!near && near.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < r * r)
}

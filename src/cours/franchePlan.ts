// The house of Franche-Comté, plot 70, by Boutterin and Landes, in metres.
// x runs east along the avenue, z south towards it, and 0, 0 lies under the peak.
// Walls, posts, hedges and trees follow plan VI of the official report. The
// roof comes from A46145S and the air photograph A-144_0025, which agree on it.
export const franche = {
  site: { x: 224.75, z: -160.25 },
  turn: 5.71,
  floor: 0.12,
  half: { x: 14.78, z: 4.57 },
  roof: {
    peak: 12.33,
    // Fall of the long faces to the east and west, and of the short ones
    // to the avenue and the garden.
    side: 0.511,
    front: 0.614,
    // Outer edges: boards of the long faces, their eaves, the short eaves.
    verge: 5.62,
    eave: 15.85,
    lip: 6.1,
  },
  // Posts of the open hall, with a fin of wall and a shrub in a tub at each.
  posts: [-5.88, -1.95, 1.95, 5.88],
  fin: 1.75,
  bay: { inner: 6.3, outer: 11.4, out: 5.42 },
  // Behind the house: two terraces inside hedges, divided into bowers.
  terrace: { near: -6.9, far: -14.6, inner: 1.35, outer: 14.6 },
  screens: [
    [-12.15, -10.1, -8.2, -6.25, -4.45, -2.75],
    [2.3, 4.3, 6.3, 8.25, 10.2, 12.2],
  ],
  rows: [
    [-8.35, -10.75],
    [-11.85, -14.35],
  ],
  // Trunks on the plan. Those next to the walls are kept narrow, so that no
  // branch grows into the house.
  trees: [
    [-11.7, 7.8],
    [-7.6, 7.8],
    [-1.9, 7.85],
    [1.85, 7.8],
    [6.8, 7.8],
    [-14.1, -8.0],
    [-8.55, -8.05],
    [-3.1, -8.0],
    [2.0, -8.05],
    [6.9, -8.1],
    [11.45, -8.1],
    [-14.0, -15.55],
    [-8.75, -15.55],
    [-3.05, -15.55],
    [2.05, -15.5],
    [6.7, -15.55],
    [11.3, -15.6],
  ],
}
const { half, posts, fin, bay, terrace, screens, rows, roof } = franche
export const roofAt = (x: number, z: number) =>
  roof.peak - Math.max(roof.side * Math.abs(x), roof.front * Math.abs(z))

const turn = (franche.turn * Math.PI) / 180
export const francheFrame = (x: number, z: number) => {
  const dx = x - franche.site.x,
    dz = z - franche.site.z
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)]
}
export function francheHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  const u = Math.abs(x),
    v = Math.abs(z)
  // The rooms on both sides of the hall, with their bay windows.
  if (u > posts[3] - 0.15 - pad && u < half.x + 0.1 + pad && v < half.z + 0.1 + pad) return true
  if (u > bay.inner - pad && u < bay.outer + pad && v < bay.out + pad) return true
  // Fins at the posts of the hall, the cases on them and the tubs outside.
  if (v > half.z - fin - pad && v < half.z + 0.1 + pad)
    if (posts.some((p) => Math.abs(x - p) < 0.5 + pad)) return true
  if (posts.some((p) => Math.hypot(x - p, z - 5.05) < 0.33 + pad)) return true
  if (on(-0.75, 0.75, -0.75, 0.75)) return true
  // Hedges round the terraces, screens and tables.
  const { near, far, inner, outer } = terrace
  if (z < near + pad && z > far - 0.4 - pad && u < outer + 0.45 + pad) {
    if (u > outer - 0.35 - pad || (z < far + 0.35 + pad && u > inner - 0.35 - pad)) return true
    if (z < far + 1.3 + pad && Math.abs(u - inner) < 0.35 + pad) return true
    for (const row of rows)
      if (z < row[0] + pad && z > row[1] - pad)
        for (const s of screens) {
          if (s.some((q) => Math.abs(x - q) < 0.08 + pad)) return true
          if (s.some((q, i) => i && Math.abs(x - (q + s[i - 1]) / 2) < 0.4 + pad)) return true
        }
  }
  return false
}
export function francheHeight(x: number, z: number) {
  if (Math.abs(x) < posts[3] && Math.abs(z) < half.z + 0.45)
    return franche.floor * Math.min(1, (half.z + 0.45 - Math.abs(z)) / 0.3)
  return 0
}

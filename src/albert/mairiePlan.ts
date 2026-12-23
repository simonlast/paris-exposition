import type { P } from '../outer/alsace.ts'

// The town hall of the French village by Hector Guimard, in its own frame: metres from the
// middle of its front, x to the right of someone facing it from the street, z out to the
// street. The plan has its dimensions written on it (11.30 by 12.00 m). A47996S and
// A47106S, solved with the Maison de Tous beside it, need 0.75 m more depth outside. Heights were solved
// from two views of the front together and one of the back, good to about 0.15 m.
export const half = 5.65
export const back = -12.75
// Floor of the entry two steps above the road, and the hall twelve steps higher.
export const entry = 0.36
export const riser = 0.196
export const hall = entry + 12 * riser
export const eave = { y: 6.9, out: 0.45 }
export const ridge = { y: 12.5, z: back / 2 }
// The middle of the front swells out on a circle.
const swell = { r: 3.4, z: -2.45, half: 2.357 }
export const bow = (x: number) =>
  Math.abs(x) < swell.half ? swell.z + Math.sqrt(swell.r * swell.r - x * x) : 0
export const wall = 0.28
export const door = { half: 1, spring: 3.3, top: 3.66 }
export const windows = {
  wing: { from: 3.46, to: 4.8, post: [4.05, 4.2], sill: 3.2, head: 6.12 },
  row: { sill: 4.25, head: 5.1, at: [0.11, 0.47, 0.79, 1.17] },
  side: { from: 1.6, to: 2.02, sill: 2.1, head: 3.06 },
  niche: { from: 1.52, to: 2.2, foot: 0.14, spring: 1.52, top: 1.7 },
  loft: { sill: 9.16, head: 9.78, at: [0.21, 0.56, 0.81, 1.2] },
  cellar: { from: 3.75, to: 4.53, foot: 0.06, head: 0.52 },
}
// Half the width of the hood over the clock, and how far its lip stands out, at a height.
const table = (rows: readonly P[]) => (y: number) => {
  if (y <= rows[0][0]) return rows[0][1]
  for (let i = 1; i < rows.length; i++)
    if (y <= rows[i][0]) {
      const [[a, p], [b, q]] = [rows[i - 1], rows[i]]
      return p + ((q - p) * (y - a)) / (b - a)
    }
  return rows[rows.length - 1][1]
}
export const hood = {
  // Its outer face, from the foot on the left up to the middle.
  line: [
    [3.12, 7.12],
    [2.9, 7.17],
    [2.74, 7.34],
    [2.62, 7.62],
    [2.32, 8.42],
    [1.98, 9.32],
    [1.65, 10.24],
    [1.36, 11.0],
    [1.1, 11.62],
    [0.97, 11.95],
    [0.85, 12.18],
    [0.7, 12.32],
    [0.48, 12.39],
    [0, 12.42],
  ] as P[],
  lip: table([
    [7.1, -0.1],
    [7.62, 0.12],
    [8.42, 0.62],
    [9.6, 1.08],
    [10.6, 1.38],
    [11.6, 1.6],
    [12.42, 1.62],
  ]),
  back: table([
    [7.1, -1.0],
    [8, -1.0],
    [9, -0.75],
    [10, -0.42],
    [11, -0.2],
    [12, 0],
    [12.42, 0.06],
  ]),
  thick: 0.15,
}
// The bell tower: half its width, its front and its back at each height. Front and back were read
// off its outline in A47999 and agree with A47996S to 0.1 m.
// Its top comes out at 19.6 m there and from the river, at 18.6 m in A47996S.
export const tower = [
  [7.2, 2.98, -0.36, -1.6],
  [8, 2.76, -0.3, -1.5],
  [9, 2.48, -0.2, -1.3],
  [10, 2.17, -0.08, -1.1],
  [11, 1.84, 0.1, -0.98],
  [12, 1.53, 0.26, -0.81],
  [13, 1.29, 0.38, -0.65],
  [14, 1.06, 0.38, -0.54],
  [15, 0.9, 0.35, -0.48],
  [16, 0.77, 0.32, -0.44],
  [17, 0.65, 0.31, -0.4],
  [18, 0.54, 0.3, -0.31],
  [18.65, 0.46, 0.28, -0.24],
] as const
// A smooth curve through the rows.
export const towerAt = (y: number) => {
  const last = tower.length - 1
  const at = Math.min(tower[last][0], Math.max(tower[0][0], y))
  let i = 1
  while (i < last && at > tower[i][0]) i++
  const row = (k: number) => tower[Math.min(last, Math.max(0, k))]
  const [a, b, c, d] = [row(i - 2), row(i - 1), row(i), row(i + 1)]
  const step = c[0] - b[0],
    t = (at - b[0]) / step
  return [1, 2, 3].map((k) => {
    const [m, n] = [
      ((c[k] - a[k]) / (c[0] - a[0])) * step,
      d === c ? c[k] - b[k] : ((d[k] - b[k]) / (d[0] - b[0])) * step,
    ]
    const [t2, t3] = [t * t, t * t * t]
    return (
      (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * n
    )
  }) as [number, number, number]
}
// Slot in the front of the tower for the carillon.
export const slot = { half: 0.27, foot: 12.42, top: 14.95, deep: 0.42 }

// The roof that runs from the tower back into the main slope, with a window on both sides. Its
// ridge and eaves come out at the same height in A47996S and in A47999, to 0.15 m.
export const loft = { ridge: 11.45, eave: 9.8, out: 1.85, wall: 1.55, from: -0.75, head: 9.26 }

// The back, seen from the river, x to the right there.
export const rear = {
  bays: 5,
  pitch: 0.944,
  small: { wide: 0.575, sill: 1.0, head: 2.04 },
  large: { wide: 0.7, sill: 3.6, transom: [5.66, 5.77], head: 6.48 },
  frieze: { foot: 7.05, head: 7.27 },
  middle: 3.08,
  door: { x: 4.11, half: 0.47, head: 2.42 },
  balcony: { floor: 2.86, rail: 3.82, half: 0.82, out: 0.62 },
  upper: { half: 0.36, sill: 2.9, transom: [5.52, 5.66], head: 6.06 },
}
// Rooms on the plan. The hall runs across the building between two walls.
export const rooms = {
  front: -4.48,
  passage: [-4.7, -6.3],
  rear: -6.52,
  vestibule: 2.04,
  stair: 1.0,
  mariages: 2.55,
  side: 5.37,
}

// Where a visitor can walk: in at the open door, up the two flights and into the wedding
// hall. Walls and furniture as [left, right, far, near].
const shell: [number, number, number, number][] = [
  [-half, -1, -0.28, 0.75],
  [1, half, -0.28, 0.75],
  // The left leaf of the door stands shut.
  [-1, -0.03, 0.42, 0.62],
  // Rooms with closed doors on both sides of the vestibule, and the ends of the passage.
  [-half, -2.04, -4.7, 0],
  [2.04, half, -4.7, 0],
  [-half, -3.86, -6.52, -4.48],
  [3.86, half, -6.52, -4.48],
  [-half, -1, -6.52, -6.3],
  [1, half, -6.52, -6.3],
  [-half, half, back - 0.13, back + 0.3],
  [-half, -5.37, back, 0],
  [5.37, half, back, 0],
]
// The strips beside the stair end under the hall floor.
for (const s of [-1, 1]) {
  const [l, r] = s > 0 ? [1.0, 2.04] : [-2.04, -1.0]
  shell.push([l, r, -4.52, -4.36], [s > 0 ? 1.0 : -1.06, s > 0 ? 1.06 : -1.0, -4.4, -2.55])
  // Walls beside the wide openings of the wedding hall.
  const [a, b] = s > 0 ? [2.55, 2.71] : [-2.71, -2.55]
  shell.push([a, b, -7.57, -6.52], [a, b, back, -10.67])
}
const middle = (rooms.rear + back + 0.28) / 2
shell.push([3.12, 3.98, middle - 1.03, middle + 1.03])
export const chairs = [-1, 1].flatMap((s) =>
  [
    [0.7, 1.05],
    [0.62, 1.65],
    [-0.1, 1.05],
    [-0.18, 1.65],
  ].map(([x, z]): P => [x, middle + s * z]),
)
export const mairieHit = (x: number, z: number, wide: number, pad = Math.min(wide, 0.3)) =>
  shell.some(([l, r, far, near]) => x > l - pad && x < r + pad && z > far - pad && z < near + pad) ||
  chairs.some(
    ([a, b]) =>
      Math.abs(x - a) < 0.21 + Math.min(pad, 0.08) && Math.abs(z - b) < 0.21 + Math.min(pad, 0.08),
  )
// Height of the floor above the road.
export function mairieLevel(x: number, z: number) {
  if (z > 2.3 || z < back || Math.abs(x) > half) return 0
  if (z > 0) {
    const t = Math.abs(x) / 1.72,
      u = Math.abs(x) / 3.05
    if (Math.abs(x) < 1 && z < bow(x)) return entry
    if (t < 1 && z < 1.36 * Math.pow(1 - Math.pow(t, 2.6), 0.62)) return entry
    if (u < 1 && z < 1.78 * Math.pow(1 - Math.pow(u, 2.6), 0.62)) return 0.2
    return z < 0.42 + 1.85 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 5.75, 1.9)), 0.8)
      ? 0.085
      : 0
  }
  const climb = (from: number, to: number, y: number, n: number) => {
    const deep = (from - to) / (n - 1)
    return y + riser * Math.min(n, Math.max(0, Math.floor((from - z) / deep) + 1))
  }
  if (z > -0.7) return entry
  const landing = entry + 4 * riser
  if (z > -2.65) return Math.min(landing, climb(-0.7, -1.55, entry, 4))
  if (z > -4.4) return Math.abs(x) < 1.03 ? climb(-2.65, -4.4, landing, 8) : landing
  return hall
}

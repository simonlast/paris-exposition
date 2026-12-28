import plan from '../../world/places.json' with { type: 'json' }

// Placement in the entrance frame. The two plates constrain crown tops and
// spread. A46152S separates the blue vessels beside the fountain.
export type Vessel = 'crate' | 'sill' | 'blue' | 'side'
export const sites: [x: number, z: number, top: number, width: number, vessel: Vessel][] = [
  [-7.1, -1.04, 2.79, 1.16, 'crate'],
  [-4.13, 0.432, 2.47, 1.17, 'crate'],
  [-1.47, -0.59, 2.78, 0.73, 'sill'],
  [1.5, -0.59, 2.83, 0.75, 'sill'],
  [4.37, 0.45, 2.43, 1.14, 'crate'],
  [7.61, -0.87, 2.45, 1.17, 'crate'],
  [-8.81, -3.24, 2.9, 0.82, 'blue'],
  [-8.85, -10.13, 2.69, 0.85, 'blue'],
  [-7.34, -13.94, 2.33, 0.74, 'side'],
  [-7.34, -15.82, 2.24, 0.71, 'side'],
  [-7.34, -24.3, 2.32, 0.7, 'side'],
  [-7.9, -11.1, 2.45, 0.8, 'side'],
]

// Laurels grown as loose pillars, in crates like the rest along the gallery. A45536 and A46152S
// together place them.
export const pillars: typeof sites = [
  [-7.34, -18.87, 2.7, 0.75, 'side'],
  [-7.34, -20.1, 2.85, 0.6, 'side'],
]

// The trunks behind the right shoulder on A45534, at their places on plan VII. A45525 and
// A45534 look at them from two sides and agree: the one at the shoulder reached 12.5 m, with
// a clear stem of four metres, and the row farther from the hall was lower than it. Six of them were
// sized and turned together, with the leaves neighbours leave out, until they cover the crowns of
// A45534. Many answers fit alike, so the single heights are inferred.
export const britishTrees = [
  { x: -40, z: -98.3, height: 13.1, width: 0.43, angle: 0.33, high: true },
  { x: -47.3, z: -97.3, height: 14.9, width: 0.57, angle: 1.86, high: true },
  { x: -61, z: -95.4, height: 12.4, width: 0.66, angle: 0.78, high: true },
  { x: -40.4, z: -106.3, height: 9, width: 1.11, angle: 4.77, round: true },
  { x: -47.8, z: -105.4, height: 11.1, width: 0.43, angle: 3.95 },
  { x: -55.3, z: -104.4, height: 11.5, width: 0.85, angle: 5.69 },
  { x: -62.4, z: -103.6, height: 15.1, width: 0.64, angle: 4.57 },
]

export const chairs = [
  [-6.35, -1.25, 6, 1],
  [-5.79, -1.23, 14, 0],
  [-5, -1.24, -14, 0],
  [-3.573, 0.631, -7, 1],
  [-3.082, 0.412, -16, 0],
  [3.11, 0.55, 9, 0],
  [3.664, 0.512, 17, 0],
  [5.07, -1.115, -12, 1],
  [5.85, -1.12, -11, 0],
  [6.38, -1.13, 8, 0],
  [6.996, -0.72, 12, 0],
  [-8.83, -8.82, 78, 1],
  [-8.91, -8.08, 91, 0],
  [-8.9, -7.38, 75, 1],
  [-8.94, -6.14, 76, 1],
  [-8.81, -5.03, 87, 0],
  [-8.75, -4.26, 84, 1],
  [-8.83, -2.37, 102, 1],
  [-8.845, -1.19, 104, 0],
  [-8.84, -0.534, 88, 0],
  // The close row that runs on along the gallery in A46152S.
  ...Array.from({ length: 13 }, (_, i) => [
    -8.62 + 0.05 * Math.sin(5 * i),
    -12.2 - 0.52 * i - 0.05 * Math.sin(3 * i),
    90 + 9 * Math.sin(4.3 * i),
    1,
  ]),
]
export const lampSite = { x: -5.181, z: 12.9, shaft: 0.022 }
export const mastSite = { x: 7.57, z: 10.4 }

const hall = plan.find((p) => p.ref === '76' && p.w > 40)!
const a = (hall.rot * Math.PI) / 180
const cos = Math.cos(a),
  sin = Math.sin(a)
function obstacle(side: number, depth: number, radius: number) {
  const u = hall.w / 2 - 1.75 + depth
  return {
    x: hall.x + u * cos + side * sin,
    z: hall.z + u * sin - side * cos,
    radius,
  }
}
export const britishPots = [...sites, ...pillars].map(([x, z, , , vessel]) =>
  obstacle(x, z, vessel === 'blue' ? 0.41 : 0.39),
)

const obstacles = [
  obstacle(lampSite.x + lampSite.shaft, lampSite.z, 0.31),
  obstacle(mastSite.x, mastSite.z, 0.23),
  ...chairs.map(([x, z]) => obstacle(x, z, 0.31)),
  ...britishPots,
  ...britishTrees.map(({ x, z, height }) => ({ x, z, radius: 0.035 * height })),
]
export function hitsBritishForecourt(x: number, z: number) {
  if (x < -69.5 || x > -14.5 || z < -108.9 || z > -74.9) return false
  return obstacles.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.radius + 0.28) ** 2)
}

// The amusement park on the left bank, west of the Pont des Invalides. Plain data, no three.js.
//
// A48036S and A48037S show its front from the bridge, A73796X from beside it in the spring. The
// cameras of the last two were solved on the bays themselves, which stand 7.31 m apart, and on the
// Eiffel Tower. The carving was read from six bays laid over each other. A-144_0048, from the air,
// gives the length, the stairs and the roller coaster. The frame has its origin on the deck before
// the bay that stands where the deck steps out: x runs west along the front, z out to the river,
// and y up from the deck.
export const origin = { x: -288.08, z: 86.61, bearing: 174.29 } as const
export const pitch = 7.31
export const deckLevel = 0.35
export const first = -6
export const last = 53
// Four wide towers take the place of a bay, 15 bays apart.
export const towers = [5, 20, 35, 50] as const
// Slender ones stand over the low bay that follows these.
export const posts = [1, 8, 12, 16, 24, 27, 31, 38, 42, 46] as const
export const isTower = (k: number) => (towers as readonly number[]).includes(k)
export const bays = Array.from({ length: last - first + 1 }, (_, i) => first + i)
// Up to here the low bays are walled as high as the tall ones. Further west their hoods stand free.
export const highUntil = 1

// The tall bay: pilasters, crown and the pierced panel.
export const bay = {
  pilaster: 2.06,
  wide: 0.75,
  cap: 6.43,
  spring: 7.0,
  crown: 7.57,
  half: 2.77,
  shop: 3.72,
  door: 2.42,
} as const
export const tower = {
  half: 2.55,
  foot: 3.9,
  waist: 9.1,
  spring: 10.62,
  crown: 11.2,
  panel: 10.42,
  ledge: 7.67,
} as const
export const post = { half: 1.24, spring: 10.6, crown: 11.0, eye: 9.45 } as const

// The gateway over the road from the bridge: a white wall with two hooded towers, from A-144_0048.
// The towers keep to the pitch of the bays. `top` and `foot` run from the station to the first bay.
export const gate = {
  towers: [-10 * pitch, -7 * pitch],
  half: 2.02,
  spring: 14.05,
  crown: 15.05,
  eye: 12.35,
  deep: 2.8,
  sides: 10.3,
  opening: { l: -67.9, r: -57.1, y: 5.55 },
  top: [[-113.9, 6.55], [-93.45, 6.4], [-93.35, 7.9], [-82, 7.8], [-75.5, 7.75], [-71, 8.45], [-67.5, 9.6], [-64.5, 10.1], [-61.5, 10.15], [-58.5, 9.95], [-55, 9.3], [-52, 8.6]],
  foot: 3.7,
} as const // prettier-ignore

// Two landing stages for the river boats, roofed, on pontoons below the street. D-117_0035 gives
// their outlines, A45420S the pale roof of the eastern one. From station to station along the front.
export const stages = [
  { l: -111.3, r: -95, near: 2.4, far: 9.6, tone: 0x8f8d86 },
  { l: -90, r: -73.9, near: 2.3, far: 6, tone: 0xc9c3b4 },
] as const
export const stage = { water: -8.35, deck: -7.8, roof: -4.3 } as const

// The deck: how far it reaches from the front, and where it steps out.
export const deck = {
  near: 3.2,
  far: 5.8,
  step: 0.6,
  rail: 1,
  foot: -1.4,
  panel: 3.43,
  start: -51.6,
  end: 384,
} as const
// Pairs of stairs go down to the quay on both sides of a platform before each wide tower.
export const landings = towers.map((k) => ({ l: k * pitch - 5.8, r: k * pitch + 6.5 }))
export const stair = { run: 11.6, wide: 1.9 } as const
// The low quay, below the deck. A white balustrade runs along its edge from the rounded corner on.
export const quay = { level: -4.95, rough: 4, edge: 8.2, from: -3.6, water: -8.6 } as const
export const awnings = { from: -48.6, to: 2.2, count: 8 } as const

// The roller coaster behind: heights of its two tracks above the street, from A-144_0048.
// Between the hills only the far track can be seen, the near one lies hidden behind the front.
// The second hill is over a metre lower than it seems from the air: it hardly rises over the
// crowns of the front in A48037S and A73796X.
type Rail = readonly [x: number, y: number]
export const farTrack: readonly Rail[] = [
  [-88, 5.6], [-81, 6], [-74.2, 6.5], [-64.2, 7.6], [-52.3, 11.4], [-41.7, 15], [-33.2, 16.1], [-27, 16.4], [-22, 15.9], [-17.6, 15],
  [-11.8, 12.1], [-7.1, 9.4], [-3.7, 7.9], [2, 7.5], [13, 7.9], [31.5, 8.1], [37.2, 7.7], [49.7, 7.4], [57.6, 7.7], [62.7, 8.6],
  [67.7, 9], [72.7, 8.5], [77.2, 7.8], [82.1, 7.8], [86.5, 8.9], [97.5, 12.6], [105.1, 13.6], [112.1, 12.7], [119.5, 9.4],
  [123.3, 8], [130, 8], [142, 8.3], [152, 8], [156, 8.6], [160, 10.2], [164, 11.2], [168.1, 11.4], [172.7, 10.5], [177.7, 9.2],
  [181.3, 8], [187, 8.4], [200, 8.8], [205, 8.2], [208, 8.6], [212, 9.4], [216.4, 9.8], [221, 9.5], [226, 8.4], [231, 7.9], [240, 8.4], [260, 8.5], [384, 8.5],
] // prettier-ignore
export const nearTrack: readonly Rail[] = [
  [-46, 14.4], [-40.7, 15.3], [-35.8, 16.4], [-29.7, 16.9], [-24.4, 16.5], [-17.8, 15.2], [-14, 13.1], [-10.9, 10.9], [-7, 7.9],
  [-3.6, 5.6], [1, 4.8], [30, 4.8], [45, 5.4], [51, 6.6], [55.7, 8.1], [61.9, 9.1], [65.8, 9.3], [70.3, 9], [75.2, 8.1], [79.1, 7.4], [82.9, 7.6], [88, 9.4],
  [97, 12.8], [103, 13.9], [108, 13.9], [111.2, 13.5], [114.5, 12.4], [118.7, 10.2], [123, 8.4], [127.2, 6.5], [131, 5.1], [136, 4.6], [146, 4.8],
  [151, 6], [155, 7.9], [158.6, 10.3], [162.7, 11.7], [166.8, 12.2], [170.9, 12], [175.5, 10.6], [181, 7.6], [186, 5.4], [196, 4.8], [202, 5.2],
  [207, 7.1], [210.9, 9.6], [213.8, 10.6], [217.7, 11.3], [221.7, 11.1], [225.6, 10.2], [228.6, 8.7], [233, 6], [238, 4.8], [384, 4.8],
] // prettier-ignore
// Middles of the two tracks, inland from the front.
export const tracks = { near: 2.3, far: 4.4, half: 0.95 } as const
// Hills with plastered sides, and the first of the tall openings in each, 7.2 m apart.
export const hills = [
  { l: -46, r: -6, first: -43.5 },
  { l: 53, r: 81, first: 60 },
  { l: 85, r: 126, first: 91 },
  { l: 153, r: 182, first: 160 },
  { l: 205.5, r: 231, first: 212 },
] as const
export function heightAt(rail: readonly Rail[], x: number) {
  const i = Math.max(
    1,
    rail.findIndex(([a]) => a >= x),
  )
  const [[a, y], [b, z]] = [rail[i - 1], rail[i]]
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  // Eased through the points, so that no hill has corners.
  const slope = (j: number) => {
    const [p, q] = [rail[Math.max(0, j - 1)], rail[Math.min(rail.length - 1, j + 1)]]
    return (q[1] - p[1]) / (q[0] - p[0])
  }
  const w = b - a
  return (
    y * (1 + 2 * t) * (1 - t) ** 2 +
    slope(i - 1) * w * t * (1 - t) ** 2 +
    z * t * t * (3 - 2 * t) +
    slope(i) * w * t * t * (t - 1)
  )
}

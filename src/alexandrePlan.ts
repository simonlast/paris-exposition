// Gants Alexandre, plot 25. Metres from the middle of the opening: x to the
// right as seen from the avenue, y up from the deck, z out to the road.
// Camera of EALP 0 222 at 2000 x 2666, level and square to the door.
// Maciet 309-20-39 gives the outer thirds, the surround and the blind.
export const alexandreLens = { x: -0.069, y: 1.419, z: 3.31, f: 2887.5, cx: 965.8, cy: 1420.9 }
// Plane of the door, and the line of the cases on plan from its post to the
// surround. The upper case swells out in three lights along the bow.
export const alexandreDoor = { z: -0.42, half: 0.45, post: 0.05, lintel: 2.349, foot: 0.06 }
export const alexandreCase: [number, number][] = [
  [0.5, -0.42],
  [1.48, -0.157],
]
export const alexandreBow: [number, number][] = [
  [0.5, -0.42],
  [0.778, -0.259],
  [1.135, -0.186],
  [1.48, -0.157],
]
export const alexandreHeights = {
  step: 0.062,
  head: 2.99,
  sign: 2.701,
  bow: 2.35,
  sill: 1.405,
  band: 1.357,
  foot: 0.361,
}

import type { P } from '../outer/alsace.ts'

// The pharmacy of the French village, in the frame of plate IX of the official plans: metres,
// x to the east and z to the river. Its corner shop is measured from A45698S, whose camera is
// solved to about one of 2000 pixels, and the house behind it from that plate and the air
// photograph A-144_0024. What no photograph shows is marked as inferred.
export const shop = { east: 66.4, south: 21.9, west: 61.95, north: 15.8, floor: 0.43 }
export const house = { east: 61.9, west: 54.5, south: 21.4, north: 15.8 }
// Along both street fronts, metres from their common corner: posts, and the windows between.
export type Bay = { from: number; to: number; panels: number }
export const eastSide = {
  posts: [
    [0, 0.26],
    [1.97, 2.38],
    [3.51, 3.99],
    [5.48, 6.1],
  ] as readonly P[],
  bays: [
    { from: 0.26, to: 1.97, panels: 6 },
    { from: 3.99, to: 5.48, panels: 5 },
  ] as readonly Bay[],
  tips: [0.16, 2.28, 3.93, 5.97],
  long: 6.1,
}
export const southSide = {
  posts: [
    [0, 0.27],
    [1.85, 2.35],
    [3.82, 4.45],
  ] as readonly P[],
  bays: [
    { from: 0.27, to: 1.85, panels: 6 },
    { from: 2.35, to: 3.82, panels: 5 },
  ] as readonly Bay[],
  tips: [0.14, 2.27, 4.33],
  long: 4.45,
}
// The way in stands back between two posts. Its left leaf stands open (inferred).
export const door = { from: 2.38, to: 3.51, back: 0.45, leaf: 0.55, head: 2.53 }
// Steps in front of the door: from, to, how far out, height.
export const steps: readonly (readonly [number, number, number, number])[] = [
  [1.78, 3.47, 0.2, 0.15],
  [2.02, 3.28, -0.03, 0.34],
]
export const heights = {
  plinth: 0.39,
  beam: [0.65, 0.86],
  sill: 0.97,
  rail: 1.66,
  head: 2.53,
  eave: 3.1,
}
// Roof of the shop. The end towards the street is steeper than its long sides.
export const roof = { out: 0.28, eave: 3.03, ridge: 5.95, inEast: 1.51, inSouth: 3.33 }
// Edge of the gable, as [metres from the corner, height], outside and within its pale band.
export const gable: { outer: readonly P[]; inner: readonly P[]; loft: readonly P[] } = {
  outer: [
    [1.768, 3.03],
    [2.094, 3.442],
    [2.379, 4.093],
    [2.602, 4.652],
    [2.765, 5.059],
    [2.948, 5.354],
    [3.182, 5.446],
    [3.386, 5.303],
    [3.559, 5.028],
    [3.813, 4.489],
    [4.037, 3.91],
    [4.271, 3.381],
    [4.454, 3.03],
  ],
  inner: [
    [1.992, 2.88],
    [2.165, 3.35],
    [2.379, 3.94],
    [2.674, 4.693],
    [2.826, 5.008],
    [3.02, 5.151],
    [3.213, 5.09],
    [3.376, 4.795],
    [3.599, 4.164],
    [3.925, 3.391],
    [4.199, 2.88],
  ],
  loft: [
    [2.52, 3.03],
    [2.72, 3.6],
    [2.91, 4.25],
    [3.02, 4.47],
    [3.11, 4.53],
    [3.21, 4.45],
    [3.45, 3.79],
    [3.68, 3.03],
  ],
}
export const flowers = { from: 1.92, to: 3.2, top: 3.24, face: 3.0, tip: 2.69, out: 0.62 }
// The counter and the shelves within (inferred, but for the shelves seen through the window).
export const counter = { from: 62.75, to: 65.0, z: 17.35, w: 0.55 }
export const shelves = { x: 62.12, from: 16.1, to: 20.9 }

type Line = readonly [ax: number, az: number, bx: number, bz: number]
const { east, south, west, north } = shop
const at = (d: number) => south - d
const inner = east - door.back
const solid: readonly Line[] = [
  [east, south, west, south],
  [east, south, east, at(2.34)],
  [east, at(3.62), east, north],
  // The closed leaf, and the open one against the wall beside it.
  [inner, at(3.12), inner, at(3.62)],
  [inner - 0.1, at(2.32), inner - 0.5, at(2.32)],
  [west, north, east, north],
  [west, north, west, south],
  [counter.from, counter.z, counter.to, counter.z],
  [house.west, house.south, house.east, house.south],
]
export function pharmacieHit(x: number, z: number, wide: number, pad = Math.min(wide, 0.25)) {
  if (x < house.west - 0.5 || x > east + 0.6 || z < north - 0.5 || z > south + 0.6) return false
  if (x > house.west - pad && x < house.east + 0.1 + pad && z > north - pad && z < house.south + pad)
    return true
  return solid.some(([a, b, c, d]) => {
    const [u, v] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    return Math.hypot(x - a - u * t, z - b - v * t) < 0.05 + pad
  })
}
// Height of the floor and the steps above the road.
export function pharmacieLevel(x: number, z: number) {
  const d = south - z
  if (x > west && x <= east - 0.2 && d > 0 && d < 6.1) return shop.floor
  let y = 0
  for (const [from, to, out, high] of steps)
    if (x > east - 0.25 && x < east + out && d > from && d < to) y = Math.max(y, high)
  return y
}

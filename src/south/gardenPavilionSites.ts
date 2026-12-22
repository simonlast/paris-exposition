import type { Move, Solid } from './solid.ts'

// Four pavilions round the fork of the avenue. Plates XXXIII, XL and XLVIII of
// the 1925 official report were each fitted with tools/plate_fit.py. One
// picture cannot fix its own scale, so eye height sets it: 2.05 m from the
// raised porch of the Cour des Métiers for Lalique, 1.7 and 1.66 m for the
// others. The general plan sets the position to about a metre. No picture of
// the Maison Fontaine was found, so number 12 is only its plan outline.
export const lalique = {
  // Middle of the entrance wall, facing the diagonal road.
  x: 19.9,
  z: 470.8,
  bearing: 43,
  half: 4.865,
  depth: 9.55,
  soffit: 7.366,
  top: 8.038,
  lip: 0.472,
  floor: 0.449,
  plinth: 0.265,
  wing: { out: 2.998, back: 2.165, depth: 5.221, soffit: 5.059, top: 5.465, lip: 0.26 },
  door: { half: 2.715, top: 5.193 },
  steps: { half: 2.741, front: 5.102, side: 4.957 },
} as const
export const revue = {
  x: -19.6,
  z: 472.6,
  bearing: -44,
  half: 4.976,
  shop: 3.65,
  wing: 5.632,
  shoulder: 6.902,
  hall: 4.364,
  soffit: 7.455,
  roof: 7.791,
  over: 0.97,
  base: 0.54,
  door: { half: 2.42, top: 5.335 },
} as const
export const musee = {
  x: -23.694,
  z: 431.116,
  half: 8.068,
  cut: 3.224,
  string: 3.518,
  soffit: 4.102,
  top: 4.513,
  dome: 5.55,
  crown: 8.95,
} as const
// Hedge along the museum's avenue front, from its middle and east wall.
export const border = { from: -7.3, to: 7.9, out: 1.55 }
export const fontaine = { x: 23.7, z: 429.65, half: 8.2, cut: 2.3, top: 6.2 } as const

// Outline of the review's pavilion in world metres, clockwise from the left
// end of its entrance wall.
const r = (revue.bearing * Math.PI) / 180,
  c = Math.cos(r),
  s = Math.sin(r)
const end = (u: number): [number, number] => [revue.x + u * c, revue.z + u * s]
export const outline: [number, number][] = [
  end(-revue.half),
  [-29.2, end(-revue.half)[1]],
  [-32.6, 471.9],
  [-32.6, 460.4],
  [-19.8, 460.4],
  [end(revue.half)[0], 463.2],
  end(revue.half),
]

const turned = (
  o: { x: number; z: number; bearing: number },
  p: { x: number; z: number },
  u: number,
  v: number,
  w: number,
  d: number,
): Solid => {
  const a = (o.bearing * Math.PI) / 180
  return {
    x: o.x - p.x + u * Math.cos(a) - v * Math.sin(a),
    z: o.z - p.z + u * Math.sin(a) + v * Math.cos(a),
    w,
    d,
    turn: a,
  }
}
export const plots = {
  '10': { x: 23.5, z: 467.3 },
  '11': { x: -24.6, z: 467.2 },
  '12': { x: fontaine.x, z: fontaine.z },
  '13': { x: musee.x, z: musee.z },
}
const octagon = (half: number, cut: number): Solid[] => [
  { x: 0, z: 0, w: 2 * half, d: 2 * (half - cut) },
  { x: 0, z: 0, w: 2 * (half - cut), d: 2 * half },
  // Two crossed slabs reach the four cut corners.
  ...[45, -45].map((a) => ({
    x: 0,
    z: 0,
    w: Math.SQRT2 * (2 * half - cut),
    d: Math.SQRT2 * cut,
    turn: (a * Math.PI) / 180,
  })),
]
const L = lalique,
  W = lalique.wing
// Inside, from the plan of the report (sheet 13, number 157) and from A46182S
// and plate EAL 22 of the Musée des Arts décoratifs, each solved on its own.
// The dining room stands behind the hall. Heights are above the floor.
export const laliqueInside = {
  // Half the width of the square hall between its plaster faces.
  hall: 4.475,
  wall: 0.36,
  // Between hall and wings, and between hall and dining room.
  opening: { side: 2.28, back: 2.5, head: 2.82, tall: 3.42 },
  dining: {
    half: 4.295,
    depth: 5.8,
    wall: 0.27,
    soffit: 5.059,
    top: 5.465,
    // Three etched windows in the back wall.
    window: { half: 0.69, pitch: 2.42, sill: 0.42, head: 2.96 },
  },
  ceiling: 5.9,
  // Middle leaf of the wing toward the avenue, which stands open.
  leaf: { half: 0.53, pitch: 1.22, head: 2.95 },
  block: 0.84,
} as const
const I = laliqueInside,
  D = I.dining
const at = plots['11']
const mid = (a: number, b: number) => (a + b) / 2
function laliqueWalls(): Solid[] {
  const list: Solid[] = []
  const wall = (u: number, v: number, w: number, d: number) =>
    list.push(turned(L, plots['10'], u, v, w, d))
  const from = (a: number, b: number, v: number, d: number) => wall(mid(a, b), v, Math.abs(b - a), d)
  const side = (u: number, a: number, b: number, w: number) => wall(u, mid(a, b), w, Math.abs(b - a))
  const t = I.wall,
    middle = -W.back - W.depth / 2,
    end = L.half + W.out
  // The front with its closed doors, and the terrace before it, which has no
  // walking height.
  wall(0, -0.25, 2 * L.half, 0.5)
  wall(0, L.steps.front / 2, 2 * L.steps.side, L.steps.front)
  for (const s of [-1, 1]) {
    const u = s * (L.half - t / 2)
    side(u, 0, middle + I.opening.side, t)
    side(u, middle - I.opening.side, -L.depth, t)
    for (const v of [-W.back - 0.15, -W.back - W.depth + 0.15]) from(s * L.half, s * end, v, 0.3)
    from(s * I.opening.back, s * L.half, -L.depth + t / 2, t)
    side(s * (D.half + D.wall / 2), -L.depth, -L.depth - D.depth, D.wall)
    // Marble tables along both side walls of the dining room.
    wall(s * (D.half - 0.25), -L.depth - D.depth / 2, 0.5, 2.05)
    // Glass cases along the walls of the wings.
    wall(s * (L.half + 1.5), -W.back - 0.55, 1.9, 0.5)
  }
  wall(end - 0.15, middle, 0.3, W.depth)
  side(-end + 0.15, middle + I.leaf.half + 0.2, -W.back, 0.3)
  side(-end + 0.15, middle - I.leaf.half - 0.2, -W.back - W.depth, 0.3)
  wall(-end + 0.8, middle + I.leaf.half + 0.23, 1, 0.06)
  wall(0, -L.depth - D.depth - D.wall / 2, 2 * (D.half + D.wall), D.wall)
  wall(0, middle, I.block, I.block)
  // Steps toward the gallery stay closed with their doors.
  wall(end + 0.9, middle, 1.9, 4.6)
  // The table with the chairs pushed under it, none on the near side, and the
  // one chair by the wall.
  wall(0, -L.depth - D.depth / 2 - 0.2, 2.9, 1.6)
  wall(-D.half + 0.62, -L.depth - D.depth + 0.5, 0.5, 0.5)
  return list
}
// Floor of the pavilion and of the steps toward the avenue, 0 outside.
export function laliqueFloor(x: number, z: number) {
  const a = (L.bearing * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a)
  const u = (x - L.x) * c + (z - L.z) * s,
    v = (z - L.z) * c - (x - L.x) * s
  if (v > 0 || v < -L.depth - D.depth - 0.3) return 0
  const across = Math.abs(v + W.back + W.depth / 2),
    end = L.half + W.out
  if (Math.abs(u) < L.half || (across < W.depth / 2 && Math.abs(u) < end)) return L.floor
  if (u > 0 || across > 2.3) return 0
  // Landing, then two risers, each crossed as a slope.
  return L.floor * Math.max(0, Math.min(1, (end + 1.95 + u) / 0.6))
}
export const solids: Record<string, Solid[]> = {
  '10': laliqueWalls(),
  '11': [
    { x: mid(-32.6, -19.8) - at.x, z: mid(460.4, 471.9) - at.z, w: 12.8, d: 11.5 },
    { x: mid(-29.2, -23.2) - at.x, z: 469 - at.z, w: 6, d: 14 },
    { x: mid(-19.8, -16.1) - at.x, z: 466 - at.z, w: 3.7, d: 5.9 },
    turned(revue, at, 0, -2.5, 2 * revue.half, 5),
    turned(revue, at, 0, 0.75, 6.2, 1.5),
  ],
  '12': octagon(fontaine.half, fontaine.cut),
  '13': [
    ...octagon(musee.half, musee.cut),
    { x: musee.half + border.out, z: (border.from + border.to) / 2, w: 0.8, d: border.to - border.from },
  ],
}
export const moves: Record<string, Move> = {
  '10': { ...plots['10'], w: 16.6, d: 16.6, h: L.top },
  '11': { ...plots['11'], w: 16.4, d: 17.6, h: 8.9 },
  '12': { ...plots['12'], w: 2 * fontaine.half, d: 2 * fontaine.half, h: 7 },
  '13': { ...plots['13'], w: 2 * musee.half, d: 2 * musee.half, h: 9.2 },
}

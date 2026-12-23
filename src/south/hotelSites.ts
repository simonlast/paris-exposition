import type { Move, Solid } from './solid.ts'

// Hôtel du Collectionneur. A45579S, A45494 and A46723S were solved together
// with the Nymphéas arches held as built. The front faces north. x is measured
// from the centre line and z is that of the fit. Tiers run from the roof down.
export const salon = {
  x: -24.756,
  z: 317.5,
  half: [4.594, 6.145, 7.547, 8.916],
  front: [311.045, 309.627, 308.218, 306.791],
  top: [10.111, 8.389, 6.706, 5.006],
  back: 319.2,
  // Garden bays, half width and south face, then the entrance block. From the
  // architect's plan in La Construction moderne, 3 January 1926, checked against
  // A47058S to a few centimetres.
  garden: [
    [7.54, 320.53],
    [6.14, 321.95],
    [2.07, 322.35],
  ],
  // The round salon, its three windows and the frieze above them.
  round: { z: 310.899, r: 4.018, turn: 44, open: 11.4, jamb: 14.6, sill: 0.83, head: 5.5 },
  // Inner edges of the third tier's wings and of the corner porches.
  wing: 4.42,
  porch: 5.66,
  // Janniot's group: front face, size and top of its plinth.
  group: { x: -0.046, z: 301.538, w: 2.3, d: 1.34, h: 1.015 },
} as const

// Inside of the round salon and of the gallery behind it, solved from six
// photographs of 1925 (see grandSalon.ts). Local to the middle of the salon,
// heights from its floor. The gallery lies one step higher, level with the
// avenue door and the boudoir.
export const grand = {
  x: 0,
  y: 0.21,
  z: 311.05,
  a: 3.74,
  b: 3.93,
  step: 0.17,
  plinth: 0.32,
  frieze: 4.01,
  cornice: 4.57,
  // Head of the window frames, and the height of the dome over the cornice.
  frame: 4.93,
  dome: 2.8,
  // Angles from north: the windows, the flat stretch with the hearth and the
  // lacquer cabinet, the end of the silk and of the pilaster beside it.
  windows: { half: 11.2, side: 37.2, wide: 11.8 },
  panel: { from: 72.5, to: 107 },
  opening: { silk: 132.6, edge: 138.4, column: { x: 1.48, z: 3.66, r: 0.25 } },
  gallery: {
    side: 3.05,
    back: 7.05,
    low: 6.05,
    end: 6.02,
    ceiling: 4.95,
    soffit: 2.55,
    door: { z: 3.78 },
    light: { half: 2.55, inner: 1.75, sill: 4.0, low: 2.62, head: 4.77 },
  },
  passage: {
    x: 8.77,
    north: 2.5,
    south: 4.33,
    high: 3.2,
    door: { near: 3.28, far: 4.3, head: 3.12 },
    boudoir: { from: 6.84, to: 7.92, head: 2.64 },
  },
} as const

const at = (x: number, near: number, far: number, w: number): Solid => ({
  x,
  z: (near + far) / 2 - salon.z,
  w,
  d: far - near,
})
const { front, back, half, porch, group, garden } = salon
// The fits above keep their own coordinates, in which the arches of the basin set
// the size. Those arches have since been made larger, so the house grows by `scale`
// about z 317.5 and moves by `moved`. A45522S, A45494 and A45579S were solved
// together with the lamps, Mulhouse, the wine tower and the air photograph, whose
// stepped south faces lie at z 323.4, 324.9 and 326.2. All agree to 5 of 2000 pixels.
export const moved = { x: -1.5, z: 3.96 }
export const scale = 1.04
// Heights grow less. The kerb in A45522S fixes how high its lens stood.
export const rise = 1.025
// From the fit to the ground, and back.
export const ground = (x: number, z: number) => ({
  x: salon.x + moved.x + x * scale,
  z: salon.z + moved.z + (z - salon.z) * scale,
})
const fitted = (x: number, z: number) => ({
  x: (x - salon.x - moved.x) / scale,
  z: salon.z + (z - salon.z - moved.z) / scale,
})
// Janniot's group keeps the size of the scan. The air photograph shows its block
// between z 305 and 306.3, off the end of the lawns.
// Joseph Bernard's frieze round the salon: angles from the middle of each panel
// between its strips, foot and top in the numbers of the fit. A46723S gives the foot,
// A45579S the height, 1.9 m.
export const frieze = {
  foot: 5.855,
  top: 7.71,
  panels: { left: -48.1, middle: 0, right: 48.1 },
} as const
export const janniot = { x: salon.x + moved.x + salon.group.x, z: 305.09 }
// The way in from the avenue as points, for whoever is sent there by a click.
export const salonWay = [
  [12, 3.8],
  [8.8, 3.8],
  [5.5, 3.78],
  [4.2, 4.9],
  [2.25, 4.7],
  [2.25, 3.2],
  [1.5, 2.2],
].map(([x, z]) => ground(grand.x + x, grand.z + z))
// Everything a visitor cannot walk through, room by room.
function rooms(): Solid[] {
  const list: Solid[] = []
  const block = (x: number, X: number, z: number, Z: number) =>
    list.push({ x: (x + X) / 2, z: grand.z + (z + Z) / 2 - salon.z, w: X - x, d: Z - z })
  const { a, b, gallery: g, passage: p, opening } = grand
  const wide = half[3],
    top = front[2] - grand.z,
    foot = back - grand.z
  // The body of the house round the rooms.
  block(a + 0.3, wide, top, p.north)
  // The jambs stand back a little, or a visitor would have to thread the door.
  block(p.x, wide, p.north, p.door.near - 0.14)
  block(p.x, wide, p.door.far + 0.14, foot)
  block(g.end, wide, p.south, foot)
  block(g.side, wide, g.low, foot)
  block(-g.side, g.side, g.back, foot)
  block(-wide, -g.side, g.low, foot)
  block(-wide, -g.end, top, foot)
  block(-wide, -a - 0.3, top, 2.45)
  // The oval wall, in short straight pieces.
  const n = 20
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * 2 * 128 * (Math.PI / 180)
    const x = (a + 0.16) * Math.sin(t),
      z = -(b + 0.16) * Math.cos(t)
    list.push({
      x,
      z: grand.z + z - salon.z,
      w: 1.02,
      d: 0.34,
      turn: Math.atan2(b * Math.sin(t), a * Math.cos(t)),
    })
  }
  // Columns and furniture stand a little slimmer than they are, so that the way
  // between them stays open for a visitor's full breadth.
  const { x, z } = opening.column
  for (const s of [-1, 1]) {
    list.push({ x: s * x, z: grand.z + z - salon.z, r: 0.1 })
    block(s > 0 ? 2.98 : -3.35, s > 0 ? 3.35 : -2.98, 2.4, 3.2)
  }
  // Brandt's closed doors, the open leaf of the avenue door and the boudoir,
  // which visitors looked into from its doorway.
  block(-x, x, g.door.z - 0.06, g.door.z + 0.06)
  block(p.x - 0.95, p.x + 0.1, p.door.near - 0.2, p.door.near - 0.14)
  block(p.boudoir.from, p.boudoir.to, p.south, p.south + 0.3)
  // The two cases of pots in the gallery.
  block(-g.end, -g.end + 0.3, 3.6, 5.1)
  block(-5.2, -3.7, g.low - 0.3, g.low)
  for (const [px, pz, w, d, turn] of furnished) {
    const c = (turn * Math.PI) / 180
    list.push({
      x: px,
      z: grand.z + pz - salon.z,
      w: Math.max(0.1, w - 0.4),
      d: Math.max(0.1, d - 0.4),
      turn: c,
    })
  }
  return list
}
// Middle, size and bearing of what stands in the salon.
const furnished: [x: number, z: number, w: number, d: number, turn: number][] = [
  [1.7, -2.05, 1.4, 1.55, 128],
  [-2.35, -1.62, 1.7, 0.75, -58],
  [0.05, 2.82, 2, 0.9, 0],
  [2.85, -0.03, 0.6, 1.45, 0],
  [1.98, 1.52, 0.7, 0.7, 62],
  [1.72, 0.42, 0.55, 0.55, 58],
  [0.86, 1.55, 0.7, 0.7, 45],
  [-2.35, 1.75, 0.65, 0.65, 55],
  [-0.72, -2.82, 0.65, 0.65, 0],
  [-1.45, 0.85, 0.35, 0.35, 45],
  [-1.55, -2.62, 0.75, 0.45, -30],
  [0.42, -0.98, 0.45, 0.5, 38],
  [-3.35, -0.03, 0.6, 2.4, 0],
]
export const solids: Record<string, Solid[]> = {
  '19': [
    ...rooms(),
    ...garden.map(([w, z]) => at(0, back, z, 2 * w)),
    at(0, 305.75, grand.z - grand.b, 2 * porch),
    ...[-1, 1].map((s) => at(s * 4.7, 306.8, front[2], 2 * (porch - 4.7))),
    ...[-1, 1].map((s) => at((s * (porch + half[3])) / 2, 304.3, front[2], half[3] - porch + 0.5)),
  ]
    .map((q) => ({
      ...q,
      x: q.x * scale,
      z: q.z * scale,
      ...('r' in q ? { r: q.r! * scale } : { w: q.w! * scale, d: q.d! * scale }),
    }))
    .concat({
      x: janniot.x - salon.x - moved.x,
      z: janniot.z + group.d / 2 - salon.z - moved.z,
      w: group.w,
      d: group.d,
    }),
}
export const moves: Record<string, Move> = {
  '19': {
    x: salon.x + moved.x,
    z: salon.z + moved.z,
    w: 17.9 * scale,
    d: 15.6 * scale,
    h: 10.2 * rise,
  },
}

// Floor of the hotel's rooms and of the steps toward the avenue, 0 outside.
export function hotelFloor(x: number, z: number) {
  const at = fitted(x, z),
    u = at.x,
    v = at.z - grand.z
  const { a, b, passage: p, gallery: g } = grand
  const y = grand.y * rise,
    high = y + grand.step * rise
  if (u > half[3]) {
    // Three broad steps, crossed as a slope from every side.
    const out = Math.max(u - half[3] - 1.1, Math.abs(v - (p.door.near + p.door.far) / 2) - 1)
    return high * Math.max(0, Math.min(1, 1 - out / 0.72))
  }
  if (u < -g.end - 0.3 || v > g.back + 0.3 || v < -b - 0.3) return 0
  const inset = 0.52
  if (Math.hypot(u / (a - inset), v / (b - inset)) < 1) return y
  // Under the windows the salon's floor runs to the wall.
  if (v < 2.6 && Math.abs(u) < a + 0.2 && Math.hypot(u / a, v / b) < 1.06) return y
  return v > p.north - 0.3 ? high : 0
}

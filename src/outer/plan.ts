// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
import { hallWay } from '../italy/plan.ts'
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -172.6, z: -199.6, bearing: 0 },
  Tourisme: { x: -33.9, z: -162, bearing: 0 },
  'Halte-relais': { x: -162.78, z: -169.2, bearing: -45.6 },
  // Across the Quai d'Orsay. Its front looks east, up the quay.
  "Porte d'Orsay": { x: 107, z: 79.5, bearing: -96.5 },
}
// L'Esprit Nouveau was open to the public. A visitor goes up the steps beside
// the diorama hall, through the hanging garden and into the living room. Each
// box is open floor for the middle of the body, in the pavilion's own frame.
const rooms = [
  // Steps and landing, the west door, the hanging garden.
  [-0.8, -0.2, -1.35, 1],
  [-0.3, 0.7, -1.32, -0.94],
  [0.52, 6.75, -6.4, -0.6],
  // Its door to the living room, then the room.
  [6.5, 8.4, -1.52, -1.18],
  [8.24, 12.5, -11.8, -0.75],
]
const furniture = [
  // Tree, column, bench, table, planter, corner leaf and trough.
  [2.44, 2.84, -4.3, -3.9],
  [5, 5.32, -6.36, -6.04],
  [1, 5, -6.8, -6.6],
  [4.43, 5.29, -1.54, -0.2],
  [3.82, 4.28, -2.68, -2.22],
  [5.07, 5.53, -1.98, -1.52],
  [3.97, 4.43, -1.05, -0.59],
  [0.2, 0.85, -2.65, -1.66],
  [0.2, 0.7, -5.9, -4.6],
  [6.9, 7.6, -9, -1.83],
  [6.9, 7.6, -0.93, 0],
  // Living room: stair, writing cases, tall case, tables and chairs.
  [8, 8.38, -12, -4.4],
  [10.2, 12.9, -6.1, -4.9],
  [9.6, 10.4, -10.1, -9.4],
  [10.9, 12.6, -8.8, -7.9],
  [11.2, 12.75, -2.25, -1.45],
  [9.4, 10.1, -3.9, -3.1],
  [11.2, 11.9, -4.1, -3.4],
  [8.6, 9.3, -8.45, -7.75],
]
export function openInside(u: number, v: number) {
  const clear = 0.24
  return (
    rooms.some(([l, r, far, near]) => u > l && u < r && v > far && v < near) &&
    !furniture.some(
      ([l, r, far, near]) => u > l - clear && u < r + clear && v > far - clear && v < near + clear,
    )
  )
}
// The same way in as points, for whoever is sent there by a click.
export const passages = [
  [
    [-0.5, 2.6],
    [-0.5, -1.13],
    [1.3, -1.13],
    [3.6, -3.1],
    [6, -2.8],
    [6.6, -1.35],
    [8.9, -1.35],
    [8.85, -4.4],
    [9.5, -6.9],
  ].map(([u, v]) => ({ x: outer["L'Esprit Nouveau"].x + u, z: outer["L'Esprit Nouveau"].z + v })),
  hallWay,
]

// Walking limits, in metres of each building's own frame.
export function outerHit(ref: string, x: number, z: number, pad: number) {
  const {
    x: X,
    z: Z,
    bearing,
  } = outer[ref === '110' ? 'Halte-relais' : ref === '106' ? 'Tourisme' : "L'Esprit Nouveau"]
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  if (ref === '106') {
    const foot = (x: number, z: number, w: number, d: number) =>
      on(x - w / 2, x + w / 2, z - d / 2, z + d / 2)
    return (
      // Counters, and everything behind them. The hall between is open.
      on(-5.8, -2.8, -28.1, -5.4) ||
      on(1.85, 4.2, -28.1, -5.4) ||
      on(-5.8, 4.2, -28.1, -27.9) ||
      on(-7, -5.8, -14.6, -9.1) ||
      on(-2.2, -1.12, -5.4, -2.65) ||
      on(1.12, 2.7, -5.4, -2.65) ||
      on(-6.3, -2.2, -5.4, -2.9) ||
      on(-6.3, -6.1, -2.9, 3) ||
      on(-2.4, -2.2, -2.9, 2.95) ||
      on(2.6, 4.25, -5.1, -3.2) ||
      foot(0, 2.1, 0.2, 0.8) ||
      foot(0, -2.1, 0.2, 0.8) ||
      foot(1.77, 0, 0.8, 0.2) ||
      foot(-1.77, 0, 0.8, 0.2)
    )
  }
  if (ref === '110')
    return (
      on(-0.86, 18.7, -8.5, 0.35) ||
      on(-1.1, 5.2, 2.15, 3.45) ||
      on(-3.4, -3.1, -7.3, -3.3) ||
      Math.hypot(u - 5.6, v - 11.4) < 1 + pad
    )
  if (openInside(u, v)) return false
  return on(-0.1, 12.95, -15.5, 0.5) || Math.hypot((u + 6.5) / (8.2 + pad), (v + 7.4) / (7.7 + pad)) < 1
}

// Piers, iron grille, plank gates and fences of the Porte d'Orsay. The way
// through is the open leaf on the north side.
export function orsayHit(x: number, z: number, pad: number) {
  const { x: X, z: Z, bearing } = outer["Porte d'Orsay"]
  if (Math.abs(x - X) > 16 || Math.abs(z - Z) > 16) return false
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  const side = Math.abs(u)
  if (side < 3.6) return v > -0.05 - pad && v < 1.3 + pad
  if (side < 4.9 + pad) return Math.abs(v) < 1.92 + pad
  if (side > 12.6 + pad) return false
  return (u < 0 || u > 6.95 - pad) && Math.abs(v) < 0.09 + pad
}

// The estimated rows of the Cours-la-Reine give way to the open view of plate
// II-51: the café, its lawn and the ground from which it was taken.
export function outerClearing(x: number, z: number) {
  // Open ground round the tourist pavilion, from the road to the main gate (A-144_0025).
  if (x > -52 && x < -28.4 && z > -193 && z < -146) return true
  const { x: X, z: Z, bearing } = outer['Halte-relais']
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  return u > -17 && u < 22 && v > -13 && v < 27 && (v > 0 || u > -8)
}

// Old trees of the Grand Palais garden that L'Esprit Nouveau was built among.
// The first rises through the round eye of its roof. Its bare trunk is part
// of the pavilion's own model, and `lift` sets the crown on top of it. The others follow the
// crowns in the photographs and the rows of today, with heights inferred.
export const outerTrees: {
  x: number
  z: number
  height: number
  angle: number
  width: number
  lean?: number
  lift?: number
}[] = [
  ...[
    { x: 2.64, z: -4.1, height: 13, angle: 0.7, width: 1.05, lift: 5.6 },
    // Three trunks fixed by two photographs each, in rows that still stand. The
    // second leans away, so that no branch enters the building.
    { x: 14.2, z: 5.5, height: 25, angle: 5.2, width: 0.5, lean: -0.09 },
    { x: 15.2, z: -6.5, height: 22, angle: 4.9, width: 0.42, lean: -0.15 },
    { x: 20.6, z: 4.8, height: 18.4, angle: 5.4, width: 0.9 },
    // Across the walk from the first. The garden view shows it left of the
    // first and as thick, so as near, and no view of the front has it.
    { x: 13.4, z: 7.8, height: 25, angle: 5.9, width: 0.5, lean: -0.09 },
    // Beside the oval hall and along the palace. No trunk stood before the
    // front between here and the south-east corner: two photographs show it bare.
    { x: -11.6, z: 5.2, height: 16.4, angle: 3.3, width: 0.95 },
    { x: 20.8, z: -14.2, height: 17, angle: 0.9, width: 0.85 },
    { x: 28.4, z: -9.8, height: 18.2, angle: 0.2, width: 0.9 },
    { x: 31.6, z: 2.4, height: 17.6, angle: 2.9, width: 0.8 },
  ].map((tree) => {
    const { x, z } = outer["L'Esprit Nouveau"]
    return { ...tree, x: tree.x + x, z: tree.z + z }
  }),
  { x: -150.9, z: -186.6, height: 15.8, angle: 0.5, width: 0.9 },
  { x: -145.2, z: -185.9, height: 15, angle: 2.4, width: 0.9 },
  { x: -145.6, z: -177.7, height: 14.6, angle: 4.9, width: 0.9 },
  // Behind the Halte-relais and beside its path. A45626S shows only their
  // crowns, so the trunks keep clear of the view of L'Esprit Nouveau.
  { x: -177.8, z: -181.1, height: 17.8, angle: 2.6, width: 0.95 },
  { x: -183.4, z: -176, height: 18.6, angle: 5.7, width: 0.95 },
  { x: -170, z: -160.6, height: 18.2, angle: 1.9, width: 1 },
  // The planes of the Quai d'Orsay outside the gate, from A45693S and plate
  // II-49. Their feet follow the kerbs, spacing and heights are estimates.
  ...[-1, 1].flatMap((side) =>
    [3.5, 10.5, 17.5, 24.5, 31.5, 38.5].map((out, i) => {
      const { x, z, bearing } = outer["Porte d'Orsay"]
      const a = (bearing * Math.PI) / 180,
        u = side < 0 ? -9.2 - 0.6 * (i % 2) : 9.8 + 0.7 * (i % 2)
      return {
        x: x + u * Math.cos(a) - out * Math.sin(a),
        z: z + u * Math.sin(a) + out * Math.cos(a),
        height: 16.4 + ((i * 2.3 + side + 1) % 3.6),
        angle: (i * 2.1 + side * 0.8 + 6) % 6.28,
        width: 0.86,
      }
    }),
  ),
]

// The garden between the wings of the Grand Palais, planted above tree by
// tree. The rougher trees of the surveyed city stay out of it.
export const palaceGarden = (x: number, z: number) => x > -192 && x < -135 && z > -219 && z < -164

// Ground of that garden in L'Esprit Nouveau's own frame: gravel walks, and the
// lawn that rises to the building. See src/outer/espritGarden.ts.
export const oval = { x: -6.5, z: -7.4, rx: 8.2, rz: 7.7 }
const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
export const walk = (x: number) => 6 + 0.3 * Math.sin(x * 0.21 + 0.4) - 1.4 * ease((x - 14) / 3)
export const side = 17
export const rise = (x: number, z: number) =>
  0.12 +
  0.27 *
    ease((walk(x) - z) / 4.4) *
    ease((x + 18) / 4) *
    ease((side + 0.5 - x) / 3.4) *
    ease((z + 19) / 3) +
  0.012 * Math.sin(1.3 * x + 0.6 * z) * Math.sin(0.9 * z - 0.4 * x)
export function gardenHeight(x: number, z: number) {
  if (!palaceGarden(x, z) || z > -172) return 0
  const { x: X, z: Z } = outer["L'Esprit Nouveau"]
  const u = x - X,
    v = z - Z
  const lawn = u > -16.5 && u < side && v < walk(u) ? rise(u, v) : 0.08
  // The steps, then the raised floor. It fades within the walls, where nobody
  // stands, so that a camera passing over does not jump.
  const floor = 1.1,
    ramp = (t: number) => Math.min(1, Math.max(0, t))
  const lane = ramp((u + 1.2) / 0.3) * ramp((v + 1.9) / 0.3)
  if (u > -1.2 && u < 0.3 && v > -1.9 && v < 0.5)
    return Math.max(lawn, lawn + (floor - lawn) * lane * ramp((0.3 - v) / 0.9))
  const within =
    ramp((v < -0.6 && v > -1.6 ? 1 : u) / 0.4) *
    ramp((12.95 - u) / 0.4) *
    ramp((-0.05 - v) / 0.4) *
    ramp((v + 15.5) / 0.4)
  return u > 0 ? lawn + (floor - lawn) * within : lawn
}

import { gallery as clichy } from '../clichy/clichySites.ts'
// The Galerie des boutiques by Henri Sauvage, plan no. 50. World metres.
// La Construction moderne, 6 September 1925, gives 125 m and 21 shops. One
// straight row at 5.94 m meets the roof ends on the aerial plan, the piers in
// A47099 to 2 px and the frontal plate to 2.5 px.
const bays = 21,
  pitch = 5.94,
  first = 109.63
export const galerie = {
  bays,
  pitch,
  first,
  last: first + bays * pitch,
  // Face of the piers and fascia, back of the piers, shop fronts, rear wall.
  x: 57.55,
  heel: 58.55,
  wall: 60.75,
  back: 67.01,
  half: 0.9,
  // Above the gallery floor.
  ceiling: 4.65,
  lip: 5,
  top: 7.18,
  // Overhang of the fascia past the axis of either end pier.
  end: 0.9,
  // Glass cases on the black walls behind the piers.
  case: { half: 0.7, depth: 0.3 },
  planter: { half: 0.73, depth: 0.64, height: 0.44 },
}
// The raised walk in front, from Pomone's terrace to La Maîtrise's. It lies
// level with the paving behind the Clichy pavilions (A45571X, A47098).
export const walk = { west: 52, north: 141.62, south: 196.5 }
// One floor climbs 17 cm between the two gardens, too little to notice.
export const floorAt = (z: number) =>
  0.634 + 0.166 * Math.max(0, Math.min(1, (z - 134) / (walk.south - 134)))
const { x: face, wall, half, planter } = galerie
const ends = [first - galerie.end, galerie.last + galerie.end]
export function galerieHeight(x: number, z: number) {
  if (x > wall || z < ends[0] || z > ends[1]) return 0
  if (x >= face || (x >= walk.west && z >= walk.north && z <= walk.south)) return floorAt(z)
  return 0
}
// Bays closed to the garden at the level of the ground, north of the terrace.
export function inGalerie(x: number, z: number, pad = 0.32) {
  if (x < walk.west - pad || x > galerie.back + 0.7 + pad) return false
  if (z < ends[0] - pad || z > ends[1] + pad) return false
  // The edge of the raised walk behind the pavilions. It is level with the
  // platform of the Clichy gallery, so one can cross there.
  const level = z > clichy.north + pad && z < clichy.south - pad
  if (!level && z > walk.north + pad && z < walk.south - pad && Math.abs(x - walk.west) < 0.2 + pad)
    return true
  if (x > wall - pad) return true
  // Below Pomone's terrace the floor ends in a step too high to climb.
  if (z < 128.05 && Math.abs(x - face) < pad) return true
  const j = Math.max(0, Math.min(bays, Math.round((z - first) / pitch))),
    dz = Math.abs(z - first - j * pitch)
  const near = (lo: number, hi: number, h: number) => {
    const u = Math.max(0, lo - x, x - hi),
      v = Math.max(0, dz - h)
    return u * u + v * v < pad * pad
  }
  if (near(face, galerie.heel, half)) return true
  if (z > 128.05 && near(face - planter.depth, face, planter.half)) return true
  return near(wall - galerie.case.depth, wall, galerie.case.half)
}

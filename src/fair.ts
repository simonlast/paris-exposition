// The ground of the exposition, as one outline in site metres. Visitors walk
// inside it, and everything beyond is scenery. Move a point here and the paths,
// the landings and the haze all follow.
//
// Traced from Plumet's plan of 1925, which draws the fence and names the gates,
// with the esplanade set by the air photograph of 24 May 1925. Three places go
// beyond the fence on purpose: the arrival in front of the Porte d'Honneur, the
// arrival at the Porte de la Concorde, and the two station trenches, which the
// fair surrounds.
type Point = readonly [x: number, z: number]
export const outline: readonly Point[] = [
  // Right bank, from the Place de l'Alma to the Pont des Invalides
  [-724, -6],
  [-678, -48],
  [-590, -57],
  [-450, -72],
  [-320, -85],
  [-285, -92],
  [-244, -88],
  // Around the Grand Palais
  [-242, -192],
  [-256, -196],
  [-256, -342],
  [-215, -353],
  [-135, -393],
  [-47, -380],
  [-45, -292],
  // Arrival between the two palaces
  [43, -292],
  [43, -211],
  [58, -208],
  [118, -231],
  [128, -240],
  [142, -268],
  // The gardens to the Place de la Concorde
  [336, -191],
  [396, -191],
  [396, -128],
  [355, -118],
  // Across the river, and the quay below the Pavillon du Vitrail
  [186, 36],
  [186, 62],
  [122, 70],
  [120, 94],
  // East side of the esplanade
  [116, 122],
  [116, 222],
  [126, 238],
  [126, 586],
  // West side
  [-124, 586],
  [-124, 146],
  [-195, 149],
  [-207, 134],
  // Left bank to the Pont de l'Alma, and back across the river
  [-245, 143],
  [-400, 158],
  [-550, 168],
  [-700, 182],
  [-848, 197],
  [-864, 180],
  [-866, 143],
  [-780, 14],
]
// The entrances named on the plan.
export const gates: readonly { name: string; x: number; z: number }[] = [
  { name: 'Porte d’Honneur', x: 0, z: -188 },
  { name: 'Porte Grand Palais', x: -44, z: -273 },
  { name: 'Porte Jean Goujon', x: -190, z: -368 },
  { name: 'Porte Victor-Emmanuel III', x: -262, z: -80 },
  { name: 'Porte Albert Iᵉʳ', x: -590, z: -57 },
  { name: 'Porte de l’Alma', x: -850, z: 188 },
  { name: 'Porte Latour-Maubourg', x: -238, z: 126 },
  { name: 'Porte d’Orsay', x: 121, z: 80 },
  { name: 'Porte de la Concorde', x: 342, z: -152 },
  { name: 'Porte Université Fabert', x: -124, z: 297 },
  { name: 'Porte Saint-Dominique Fabert', x: -124, z: 431 },
  { name: 'Porte Université Constantine', x: 128, z: 296 },
  { name: 'Porte Saint-Dominique Constantine', x: 128, z: 415 },
  { name: 'Porte Grenelle Fabert', x: -40, z: 586 },
  { name: 'Porte Grenelle Constantine', x: 45, z: 586 },
]

export function inFair(x: number, z: number) {
  // Most questions are about the middle of the site.
  if (Math.abs(x) < 42 && z > -205 && z < 586) return true
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i],
      [bx, bz] = outline[j]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside
  }
  return inside
}
// The nearest point on the outline, and how far away it is.
export function edge(x: number, z: number) {
  let best = { x, z, away: Infinity }
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[j],
      dx = outline[i][0] - ax,
      dz = outline[i][1] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    const px = ax + dx * t,
      pz = az + dz * t
    const away = Math.hypot(x - px, z - pz)
    if (away < best.away) best = { x: px, z: pz, away }
  }
  return best
}
// Metres outside the fair, and 0 within it.
export const beyond = (x: number, z: number) => (inFair(x, z) ? 0 : edge(x, z).away)

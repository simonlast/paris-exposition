// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -165.2, z: -199.9, bearing: 0 },
  'Halte-relais': { x: -161.8, z: -170.2, bearing: -45.6 },
}
// Walking limits, in metres of each building's own frame.
export function outerHit(ref: string, x: number, z: number, pad: number) {
  const { x: X, z: Z, bearing } = outer[ref === '110' ? 'Halte-relais' : "L'Esprit Nouveau"]
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  if (ref === '110')
    return (
      // The café is open under the balcony as far as the bar.
      on(0, 18.6, -9.1, -2.9) || on(0, 4.4, -9.1, 0) || on(0.8, 6.4, 1.3, 2.45) || on(-0.7, 0.05, 0, 0.7)
    )
  return on(-0.1, 12.95, -15.5, 0.5) || Math.hypot((u + 6.5) / (8.2 + pad), (v + 7.4) / (7.7 + pad)) < 1
}

// The estimated rows of the Cours-la-Reine give way to the open view of plate
// II-51: the café, its lawn and the ground from which it was taken.
export function outerClearing(x: number, z: number) {
  const { x: X, z: Z, bearing } = outer['Halte-relais']
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  return u > -17 && u < 22 && v > -13 && v < 27 && (v > 0 || u > -8)
}

// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -165.2, z: -199.9, bearing: 0 },
  Tourisme: { x: -33.9, z: -162, bearing: 0 },
  'Halte-relais': { x: -162.78, z: -169.2, bearing: -45.6 },
}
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
  return on(-0.1, 12.95, -15.5, 0.5) || Math.hypot((u + 6.5) / (8.2 + pad), (v + 7.4) / (7.7 + pad)) < 1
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
// crowns in plate II-65, with trunks and heights inferred.
export const outerTrees: {
  x: number
  z: number
  height: number
  angle: number
  width: number
  lift?: number
}[] = [
  { x: -162.56, z: -204, height: 11, angle: 0.7, width: 0.9, lift: 5.6 },
  { x: -148.6, z: -206.4, height: 17.2, angle: 2.1, width: 0.9 },
  { x: -170.5, z: -190.6, height: 15.8, angle: 4.4, width: 0.88 },
  { x: -165.8, z: -219.6, height: 18.4, angle: 1.3, width: 0.95 },
  { x: -156.2, z: -220.4, height: 16.6, angle: 5.2, width: 0.9 },
  { x: -183.6, z: -199.5, height: 17.4, angle: 3.3, width: 0.94 },
  // Behind the Halte-relais and beside its path, after A45626S.
  { x: -170.7, z: -181.1, height: 17.8, angle: 2.6, width: 0.95 },
  { x: -164.4, z: -185.6, height: 16.2, angle: 0.4, width: 0.85 },
  { x: -176.4, z: -176.6, height: 18.6, angle: 5.7, width: 0.95 },
  { x: -170, z: -160.6, height: 18.2, angle: 1.9, width: 1 },
]

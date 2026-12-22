// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -165.2, z: -199.9, bearing: 0 },
  'Halte-relais': { x: -162.78, z: -169.2, bearing: -45.6 },
  // Across the Quai d'Orsay. Its front looks east, up the quay.
  "Porte d'Orsay": { x: 107, z: 79.5, bearing: -96.5 },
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
      on(-0.86, 18.7, -8.5, 0.35) ||
      on(-1.1, 5.2, 2.15, 3.45) ||
      on(-3.4, -3.1, -7.3, -3.3) ||
      Math.hypot(u - 5.6, v - 11.4) < 1 + pad
    )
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
  lift?: number
}[] = [
  { x: -162.56, z: -204, height: 11, angle: 0.7, width: 0.9, lift: 5.6 },
  // Three trunks fixed by two photographs each, in rows that still stand.
  { x: -151, z: -194.4, height: 21, angle: 5.2, width: 0.74 },
  { x: -150.4, z: -206.4, height: 18, angle: 4, width: 0.85 },
  { x: -144.6, z: -195.1, height: 18.4, angle: 5.4, width: 0.9 },
  // Beside and behind the oval hall, and over the walk before the front.
  { x: -180, z: -198.2, height: 16.4, angle: 3.3, width: 0.98 },
  { x: -182, z: -211.8, height: 18.2, angle: 0.2, width: 0.95 },
  { x: -172.4, z: -218.6, height: 18.8, angle: 1.3, width: 1 },
  { x: -164.8, z: -219.8, height: 17.6, angle: 2.9, width: 0.95 },
  { x: -156.6, z: -219.6, height: 18.4, angle: 5.2, width: 1 },
  { x: -148.8, z: -217.6, height: 17, angle: 0.9, width: 0.95 },
  { x: -170.5, z: -190.2, height: 16.4, angle: 4.4, width: 0.95 },
  { x: -182.6, z: -190.8, height: 17.2, angle: 1.7, width: 0.95 },
  { x: -143.6, z: -211.9, height: 16, angle: 3.7, width: 0.9 },
  { x: -150.9, z: -186.6, height: 15.8, angle: 0.5, width: 0.9 },
  { x: -145.2, z: -185.9, height: 15, angle: 2.4, width: 0.9 },
  { x: -145.6, z: -177.7, height: 14.6, angle: 4.9, width: 0.9 },
  // Behind the Halte-relais and beside its path, after A45626S.
  { x: -170.7, z: -181.1, height: 17.8, angle: 2.6, width: 0.95 },
  { x: -164.4, z: -185.6, height: 16.2, angle: 0.4, width: 0.85 },
  { x: -176.4, z: -176.6, height: 18.6, angle: 5.7, width: 0.95 },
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
export const palaceGarden = (x: number, z: number) => x > -188 && x < -140 && z > -224 && z < -164

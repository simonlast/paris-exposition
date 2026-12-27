import plan from '../../world/places.json' with { type: 'json' }

export const site = plan.find((p) => p.kind === 'primavera')!
export const stair = { center: 10.22, width: 5.726, depth: 3.99 }
export const entranceBearing = -135

// The side view resolves two separate masses beyond the dome and the portico.
// These plausible heights and depths are correlated, not survey positions.
export const primaveraTrees = [
  { x: -55.15, z: 105.98, height: 16.48, width: 0.99, angle: 3.66 },
  { x: -47.15, z: 98.65, height: 9.07, width: 1.01, angle: 1.7 },
]
type Seat = { x: number; z: number; angle: number; folded: boolean; crossed?: boolean }
export const primaveraSeats: Seat[] = []
function row(
  i: number,
  start: number,
  spacing: number,
  count: number,
  distance: number,
  folded: boolean,
) {
  const a = ((entranceBearing + i * 45) * Math.PI) / 180
  for (let j = 0; j < count; j++) {
    const dx = start + j * spacing
    const dz = distance + 0.056 * Math.sin(j * 1.463 + i)
    primaveraSeats.push({
      x: site.x - 0.55 / Math.SQRT2 + dx * Math.cos(a) - dz * Math.sin(a),
      z: site.z + 0.55 / Math.SQRT2 + dx * Math.sin(a) + dz * Math.cos(a),
      angle: entranceBearing + i * 45 + (folded ? 0 : 18) * Math.sin(j * 2.33 + i),
      folded,
    })
  }
}
// Fine bent backs occupy the two planter fronts. Seat pans hang vertically
// along the left return. Leave the observed opening beneath the awning.
row(2, -1.07, 0.47, 10, 10.64, true)
row(1, -3.95, 0.5, 3, 10.64, true)
row(1, -2.36, 0.59, 11, 10.92, false)
row(1, -1.5, 0.58, 5, 11.89, false)
row(1, 2.27, 0.606, 4, 11.99, false)

export function hitsPrimavera(x: number, z: number) {
  if (x < -56.1 || x > -14 || z < 96 || z > 128) return false
  return (
    primaveraTrees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < (0.28 + 0.035 * t.height) ** 2) ||
    primaveraSeats.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 0.536 ** 2)
  )
}

// Separate folding chair group at the lower left of A47102S. The feet
// are constrained by the ground plane, the row depths only approximately.
for (let i = 0; i < 8; i++) {
  primaveraSeats.push({
    x: -15.94 - 0.496 * i,
    z: 124.87 - 0.28 * i,
    angle: -42 + 4.8 * Math.sin(3.1 * i),
    folded: false,
    crossed: true,
  })
  if (i < 6)
    primaveraSeats.push({
      x: -16.38 - 0.511 * i,
      z: 125.84 - 0.28 * i,
      angle: -151 - 2.7 * i,
      folded: false,
      crossed: true,
    })
}

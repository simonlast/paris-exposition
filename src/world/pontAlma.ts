// Where the Pont de l'Alma stands. Plain data, no three.js. `pier` is how far the middle of a pier
// is from the middle of the river, `pitch` how far the middles of the arches are apart.
export const pontAlma = { x: -868, z: 86.8, bearing: 88, pierTop: -5, pier: 21.4, pitch: 43.5 }

// Its road goes on over both banks to the streets. Metres from the middle of the river.
export const almaRoad = { north: -72.8, south: 79.4 }
// Whether a spot on the banks lies on that road or its footways.
export function onAlmaRoad(x: number, z: number) {
  const along = z - pontAlma.z
  return (
    Math.abs(x - pontAlma.x - 0.035 * along) < 9.7 && along > almaRoad.north && along < almaRoad.south
  )
}

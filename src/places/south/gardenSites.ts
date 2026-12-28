import { lowCourt } from '../../renderer/lowCourt.ts'

// The sunken garden between the Collectionneur and Mulhouse. Plan III of the
// official report (plate 0016) and the air photograph place its centre, on one axis
// with the house. A47058S and a front view in La
// Construction moderne, solved together on the architect's plan of the house
// (median 1.4 px at 2000 px), give the depth, the kerb line, the steps and the
// centre fountain. The three other sides repeat the north one, as on the plan.
export const court = {
  // The square cut out of the esplanade. Hedges stand on its rim.
  ...lowCourt,
  // Kerb of one quarter, x and z out from the centre.
  kerb: [
    [1.56, 5.1],
    [1.58, 3.73],
    [2.32, 3.2],
    [2.56, 3.47],
    [3.47, 2.56],
    [3.2, 2.32],
    [3.73, 1.58],
    [5.1, 1.56],
  ] as [number, number][],
  // Risers on each arm: distance from the centre, and height of the tread behind.
  steps: [
    // A broad landing, then two short steps under the pergola. A45514.
    [5.33, -0.306],
    [6.6, -0.153],
    [6.93, 0],
  ] as [number, number][],
  aisle: 1.56,
  // The low wall that shuts the arm towards Mulhouse (A45500).
  wall: { at: 7.02, top: 0.13 },
  plinth: { from: 5.72, to: 6.2, inner: 1.56, outer: 1.97, top: 0.01 },
  // Middle of each pergola, half its depth between posts, and half its span.
  pergola: { at: 7.9, deep: 0.5, span: 1.73 },
  // Wall fountains stand on the diagonals, this far out along both axes, and
  // their pools are filled to this height.
  fountain: 6.95,
  pool: -0.14,
} as const
// Threads of water fall from the bowl of each wall fountain round these places.
export const wallBasins = [1, -1].flatMap((sx) =>
  [1, -1].map((sz) => [court.x + sx * (court.fountain - 0.04), court.z + sz * (court.fountain - 0.04)]),
)

// Lawns climb gently from the kerb to the hedge, each as one flat sheet.
export const lawnHeight = (x: number, z: number) => -0.53 + 0.0333 * (Math.abs(x) + Math.abs(z))
// Walking height, for groundHeight in model.ts.
export function courtFloor(x: number, z: number) {
  const u = Math.abs(x - court.x),
    v = Math.abs(z - court.z),
    a = Math.max(u, v),
    b = Math.min(u, v)
  if (a > court.half) return 0
  if (b < 1.75) {
    let y: number = court.floor
    for (const [at, top] of court.steps)
      y += (top - y) * Math.max(0, Math.min(1, (a - at + 0.16) / 0.32))
    return y
  }
  return a + b > 6.05 ? lawnHeight(x - court.x, z - court.z) : court.floor
}

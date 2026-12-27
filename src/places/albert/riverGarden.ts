import { grow } from '../../plants/bedding.ts'
import { globe, ledge } from '../../plants/gardens.ts'
import { behind as bourgeois, wall } from './bourgeoisPlan.ts'
import { behind as weaver } from './tisserandPlan.ts'

// Plants on the river side of the village, from A45613S and A47989S: a flower box under the upper
// room, a clipped ball and a pink trailer on the terrace, and low bushes before the weaver's house.
export function riverGarden() {
  const { trough, parapet } = bourgeois
  const long = trough.to - trough.from
  const mid = (trough.from + trough.to) / 2
  const z = wall.back + trough.deep / 2
  ledge(mid, trough.y[1], z, long - 0.1, {
    depth: 0.24,
    rise: 0.34,
    drop: 0.42,
    flowers: 'white',
    bloom: 0.6,
  })
  globe(-13.95, wall.back - 0.42, 0.78, 0.72, parapet - 0.02)
  ledge(-13.02, parapet, wall.back - 0.06, 0.75, {
    depth: 0.16,
    rise: 0.2,
    drop: 0.55,
    flowers: 'salmon',
    bloom: 0.35,
  })
  const { beds, kerb } = weaver
  beds.forEach(([l, r], i) => {
    const at = (k: number) => Math.abs(Math.sin(k * 12.9898 + i * 78.2) * 43758.5) % 1
    const row = kerb.z - 0.52
    // Low round bushes, grown into one another in twos and threes.
    for (let x = l + 0.75, k = 0; x < r - 0.6; k++) {
      const wide = 0.62 + 0.34 * at(k + 40)
      globe(x, row + 0.12 * (at(k + 60) - 0.5), wide, 0.4 + 0.2 * at(k + 80), 0.05)
      x += wide * (k % 3 === 2 ? 1.25 : 0.72)
    }
    const n = Math.round((r - l) * 60)
    grow(
      'rough',
      Array.from({ length: n }, (_, k) => ({
        x: l + 0.2 + (r - l - 0.4) * at(k),
        y: 0.08,
        z: kerb.z - 0.26 - 0.5 * at(k + 500),
        size: 0.6 + 0.4 * at(k + 900),
        turn: 6.28 * at(k + 1300),
      })),
    )
  })
}

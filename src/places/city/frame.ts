import fair from './frame.json' with { type: 'json' }
import { MathUtils } from 'three'

// The fair on the left bank was placed on a rectified air photograph that is
// about 2 per cent larger than the survey. What the survey places beside it, the
// Invalides and the houses, takes the frame of the fair instead, or it stands up
// to 15 m out. tools/airFrame.py measures the difference, and tools/parisCity.py
// moves the houses and streets in the same way.
export function settle(x: number, z: number) {
  const [a, b, c] = fair.map((r) => r[0] * x + r[1] * z + r[2])
  const w =
    MathUtils.smoothstep(z + 0.1 * x, 0, 50) * (1 - MathUtils.smoothstep(Math.hypot(x, z), 1000, 1200))
  return { x: x + (a / c - x) * w, z: z + (b / c - z) * w }
}

// Joseph Bernard's dancers round the salon of the Collectionneur. Slender figures
// in very low relief, after the pale contours of A46723S and A45579S. The
// arrangement is new, since no plate resolves every figure.
import { clamp, dice, ease } from '../southKit.ts'
import { noise } from './plumet.ts'

type Pt = [number, number]
type Pose = { hip: Pt; chest: Pt; head: Pt; legs: [Pt, Pt][]; arms: [Pt, Pt][]; veil?: Pt[] }
// Joints in units of standing height.
// prettier-ignore
const poses: Pose[] = [
  // Striding, one arm thrown back with a veil.
  {
    hip: [0, 0.52], chest: [0.03, 0.76], head: [0.07, 0.94],
    legs: [[[0.1, 0.29], [0.07, 0.02]], [[-0.06, 0.28], [-0.2, 0.05]]],
    arms: [[[0.2, 0.7], [0.3, 0.82]], [[-0.14, 0.72], [-0.27, 0.62]]],
    veil: [[-0.27, 0.62], [-0.33, 0.4], [-0.25, 0.2], [-0.3, 0.03]],
  },
  // Standing, both arms above the head.
  {
    hip: [0, 0.52], chest: [-0.02, 0.77], head: [0, 0.94],
    legs: [[[0.04, 0.28], [0, 0.02]], [[-0.05, 0.28], [-0.09, 0.02]]],
    arms: [[[0.14, 0.92], [0.04, 1.06]], [[-0.15, 0.9], [-0.06, 1.06]]],
    veil: [[0.05, 1.06], [0.2, 0.86], [0.17, 0.5], [0.22, 0.04]],
  },
  // Kneeling with a basket.
  {
    hip: [-0.03, 0.27], chest: [0.05, 0.5], head: [0.12, 0.67],
    legs: [[[0.17, 0.25], [0.15, 0.02]], [[0.04, 0.05], [-0.2, 0.03]]],
    arms: [[[0.2, 0.42], [0.3, 0.52]], [[0.1, 0.36], [0.24, 0.32]]],
  },
  // Leaning forward to take a hand.
  {
    hip: [-0.05, 0.52], chest: [0.07, 0.72], head: [0.16, 0.86],
    legs: [[[0.04, 0.29], [-0.03, 0.02]], [[-0.13, 0.28], [-0.24, 0.03]]],
    arms: [[[0.24, 0.66], [0.38, 0.7]], [[0.12, 0.56], [0.28, 0.5]]],
    veil: [[-0.05, 0.6], [-0.18, 0.44], [-0.16, 0.22], [-0.33, 0.12]],
  },
]
const near = (x: number, y: number, a: Pt, b: Pt, ra: number, rb: number) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = clamp(((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))
  return Math.hypot(x - a[0] - t * u, y - a[1] - t * v) - ra - (rb - ra) * t
}
const soft = (a: number, b: number) => {
  const h = Math.max(0.035 - Math.abs(a - b), 0) / 0.035
  return Math.min(a, b) - h * h * 0.009
}
function carved({ hip, chest, head, legs, arms, veil }: Pose, x: number, y: number) {
  const waist: Pt = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2]
  let d = soft(near(x, y, hip, waist, 0.07, 0.052), near(x, y, waist, chest, 0.052, 0.075))
  for (const [knee, foot] of legs) {
    const toe: Pt = [foot[0] + 0.05 * Math.sign(knee[0] - hip[0] + 0.05), 0.012]
    d = soft(d, Math.min(near(x, y, hip, knee, 0.066, 0.04), near(x, y, knee, foot, 0.042, 0.02)))
    d = Math.min(d, near(x, y, foot, toe, 0.018, 0.01))
  }
  for (const [elbow, hand] of arms)
    d = soft(d, Math.min(near(x, y, chest, elbow, 0.036, 0.026), near(x, y, elbow, hand, 0.026, 0.016)))
  d = soft(d, near(x, y, chest, head, 0.03, 0.028))
  // Head and a knot of hair.
  d = Math.min(
    d,
    Math.hypot((x - head[0]) / 0.85, y - head[1] - 0.012) - 0.05,
    Math.hypot(x - head[0] + 0.045, y - head[1] - 0.02) - 0.024,
  )
  let z = d < 0 ? 0.55 + 0.45 * Math.sqrt(Math.min(1, -d / 0.05)) : 0.55 * ease(0.009, 0, d)
  if (veil && z < 0.4)
    for (let i = 1; i < veil.length; i++) {
      const e = near(x, y, veil[i - 1], veil[i], 0.045, 0.05)
      if (e < 0) z = Math.max(z, 0.3 + 0.13 * Math.sin(e * 330) * ease(0, -0.02, e))
    }
  return z
}
// Relief from 0 to 1 on a panel w wide, x from its middle and y from its foot.
export function dancers(w: number, k: number) {
  const roll = dice(1925 + 37 * k),
    count = 7
  const cast = Array.from({ length: count }, (_, i) => ({
    pose: poses[(i * 3 + k * 2) % 4],
    x: ((i + 0.5 + 0.3 * (roll() - 0.5)) / count - 0.5) * w * 0.94,
    // A child stands among every four figures.
    s: i % 4 === 2 ? 0.95 : 1.5 + 0.12 * roll(),
    turn: roll() < 0.5 ? 1 : -1,
    y: 0.05 + 0.1 * roll(),
  }))
  return (x: number, y: number) => {
    let z = 0
    cast.forEach(({ pose, x: X, s, turn, y: Y }, i) => {
      const u = ((x - X) / s) * turn,
        v = (y - Y) / s
      if (Math.abs(u) > 0.45 || v < -0.03 || v > 1.12) return
      z = Math.max(z, carved(pose, u, v) * (0.8 + 0.2 * (i % 2)))
    })
    if (z > 0.05) return z
    // Leaves and boughs barely lifted from the ground.
    const g = noise(x * 5 + k * 9, y * 5) - 0.55
    return Math.max(z, 0.16 * ease(0, 0.12, g) * (0.7 + 0.3 * Math.sin(x * 60 + y * 45)))
  }
}

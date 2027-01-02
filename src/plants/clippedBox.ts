import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { cone, dice, shorn } from './gardens.ts'
import { box, finish, group, within } from '../kit/kit.ts'

// A ball of box or bay as rings of radius and height, from its seat to its crown.
const round = (r: number, tall: number) =>
  Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = -1.05 + (i / 8) * (1.05 + Math.PI / 2)
    return [i === 8 ? 0 : r * Math.cos(a), (tall * (Math.sin(a) + 0.867)) / 1.867]
  })

// Ankle-high box along local x, round in section, of leaves at their true size.
function low(long: number, h: number) {
  const r = dice(long, h),
    half = 0.55 * h
  // Low and narrow enough to stay under the round of leaves.
  finish('leaves', () => box(0, 0, 0, long - 0.14, 0.62 * h, 1.05 * half, 0x141a0d))
  const n = Math.round((long * Math.PI * h) / 0.0085)
  const tufts = Array.from({ length: n }, (_, i): Seedling => {
    const a = Math.PI * (0.04 + (0.92 * ((i * 0.618) % 1) + 0.05 * r())),
      out = 0.95 + 0.07 * Math.sin(i * 0.37) * r()
    const x = ((i + 0.5) / n - 0.5) * long
    return {
      x,
      y: (h - 0.03) * Math.sin(a) * out,
      z: (half - 0.03) * Math.cos(a) * out,
      size: 0.42 + 0.14 * r(),
      height: 0.42 + 0.3 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.5 * (r() - 0.5), Math.sin(a) + 0.15, Math.cos(a)).normalize(),
      shade: 0.3 + 0.4 * (1 - Math.sin(a)),
    }
  })
  grow('box', tufts)
}

// Small plants of the Cours-la-Reine that were chips of leaf on a dark ball.
type Spot = { x: number; z: number }
type Pair = readonly number[]
export function clippedBox(
  frames: Record<'czech' | 'gate' | 'monaco' | 'sweden', T.Matrix4>,
  sweden: { landing: number; tubs: readonly Pair[]; edging: readonly Pair[] },
  gate: { bays: readonly Pair[]; tubs: readonly Pair[] },
  czech: { fountain: Spot; kiosk: Spot },
) {
  const { landing, tubs, edging } = sweden
  within(frames.sweden, () => {
    // Close and even, a little wider than its tub. A45526.
    for (const [x, z] of tubs) shorn(x, 0.58 - landing, z, round(0.37, 0.74), 0.4, false, 0.38)
    // The low box edging of the long grass and the path that crosses it. The
    // grass is in swedenGrounds.ts.
    // It stops just past the tub, where the gravel of the path comes in. A45526.
    for (const [from, to] of [
      [-10.5, 4.86],
      [5.62, 6.4],
    ])
      group((from + to) / 2, -landing, 21.05, 0, () => low(to - from, 0.3))
    for (const [i, [x1, z1]] of edging.slice(1).entries()) {
      const [x0, z0] = edging[i]
      const turn = (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI
      group((x0 + x1) / 2, -landing, (z0 + z1) / 2, turn, () =>
        low(Math.hypot(x1 - x0, z1 - z0) + 0.1, 0.19),
      )
    }
  })
  within(frames.gate, () => {
    for (const s of [-1, 1]) {
      for (const [x, z] of gate.bays) shorn(s * x, 1.68, z, round(0.44, 0.84), 0.2, 'baySprig')
      // Ragged growth, higher in the middle.
      for (const [x, z] of gate.tubs)
        grow(
          'privet',
          Array.from({ length: 5 }, (_, i) => ({
            x: s * x + (i ? 0.17 * Math.cos(1.6 * i) : 0),
            y: 1,
            z: z + (i ? 0.17 * Math.sin(1.6 * i) : 0),
            size: 0.6 + 0.05 * i,
            height: i ? 0.55 + 0.06 * i : 0.72,
            turn: 1.9 * i + s,
          })),
        )
    }
  })
  within(frames.czech, () => {
    // Pink flowers in the four bowls round the fountain, and red in the round bed.
    const { fountain, kiosk } = czech
    group(fountain.x, 0, fountain.z, 45, () => {
      for (let k = 0; k < 4; k++)
        group(0, 0, 0, 90 * k, () =>
          grow(
            'pelargonium',
            [0, 1, 2].map((i) => ({
              x: 1.3 + 0.09 * Math.cos(2.1 * i + k),
              y: 0.95,
              z: 1.3 + 0.09 * Math.sin(2.1 * i + k),
              size: 0.62,
              height: 0.6 + 0.08 * i,
              turn: 2 * i + k,
              colour: [0xc06a86, 0xc98aa0][i % 2],
            })),
          ),
        )
    })
    grow(
      'pelargonium',
      Array.from({ length: 12 }, (_, i) => {
        const q = 0.55 * Math.sqrt((i + 0.6) / 12)
        return {
          x: kiosk.x + 0.85 + q * Math.cos(2.4 * i),
          y: 0.1,
          z: kiosk.z + 2.9 + q * Math.sin(2.4 * i),
          size: 0.95,
          height: 1.05 - 0.4 * q,
          turn: 1.7 * i,
          colour: [0xa83a2c, 0xb8503c][i % 2],
        }
      }),
    )
  })
  // A clipped yew, thin and dark.
  within(frames.monaco, () => cone(-12.4, -0.3, 0.34, 1.52, 0.02))
}

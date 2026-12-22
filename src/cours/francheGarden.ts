import { grow, thicket, type Seedling } from '../bedding.ts'
import { ball, climber } from '../gardens.ts'
import { group } from '../kit.ts'
import { franche } from './franchePlan.ts'

const { half, posts, terrace, screens, rows } = franche
const roll = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const pinks = [0xe0a2a4, 0xd98d92, 0xf0e6dc, 0xf3ecd8, 0xe8dcd2, 0xcf6f73]

// Flowers in one plank box, in the frame of its wall: x along it, z out.
function box(x: number, y: number, z: number, w: number, r: () => number) {
  const up: Seedling[] = [],
    over: Seedling[] = []
  for (let q = x - w / 2 + 0.1; q < x + w / 2 - 0.05; q += 0.15)
    for (const d of [0.08, 0.19]) {
      const size = 0.75 + 0.45 * r()
      up.push({
        x: q + 0.05 * (r() - 0.5),
        y: y + 0.18,
        z: z + d,
        size,
        height: size * (0.7 + 0.5 * r()),
        turn: 6.28 * r(),
        colour: pinks[Math.floor(pinks.length * r())],
        shade: 0.08,
      })
    }
  for (let q = x - w / 2 + 0.15; q < x + w / 2; q += 0.3)
    if (r() > 0.25)
      over.push({ x: q, y: y + 0.18, z: z + 0.24, size: 0.7 + 0.6 * r(), turn: 0.8 * (r() - 0.5) })
  grow('pelargonium', up)
  grow('ivy', over)
}

export function francheGarden() {
  const r = roll(70)
  // Boxes under the upper windows. The one to the east is in A46145S.
  for (const turn of [90, -90]) group(0, 0, 0, turn, () => box(0, 4.42, half.x + 0.1, 2.9, r))
  for (const turn of [0, 180])
    group(0, 0, 0, turn, () => {
      for (const s of [-1, 1]) box(s * 8.85, 3.72, half.z + 0.1, 2.2, r)
      // Clipped bays in the tubs at the posts of the hall.
      for (const x of posts) ball(x, 5.05, 0.42, 1.05)
    })
  // Green in the round bench of the hall.
  thicket('foliage', [-0.16, 0], [0.16, 0], 3, { y: 0.66, size: 0.62, depth: 0.2 })

  // Hedges on three sides of both terraces, loose and a little uneven.
  const { near, far, inner, outer } = terrace
  for (const s of [-1, 1]) {
    const hedge = (a: [number, number], b: [number, number]) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.27)
      thicket('laurel', a, b, n, { size: 0.86, depth: 0.32, uneven: 0.16 })
      thicket('foliage', a, b, Math.round(n / 3), { size: 0.75, depth: 0.45, uneven: 0.25 })
    }
    hedge([s * outer, near], [s * outer, far])
    hedge([s * outer, far], [s * inner, far])
    hedge([s * inner, far], [s * inner, far + 1.2])
    // Vines of one summer on every other screen.
    const line = screens[s < 0 ? 0 : 1]
    for (const [a, b] of rows)
      line.forEach((x, i) => {
        if (i % 2 === (a > -9 ? 0 : 1))
          group(x + 0.06, 0, (a + b) / 2, 90, () => climber(0, 0, 0, 0.95, 2.35, 0.16))
        else if (i % 3 === 0)
          group(x - 0.06, 0, (a + b) / 2, -90, () => climber(0, 0, 0, 0.8, 1.7, 0.14))
      })
  }
}

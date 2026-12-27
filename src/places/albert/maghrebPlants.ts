import { grow, type Seedling } from '../../plants/bedding.ts'
import { lawn, soil } from '../../plants/gardens.ts'
import { within } from '../../kit/kit.ts'
import { maghrebFrame } from './maghreb.ts'
import { weeds } from './earth.ts'
import { maghreb, palmBeds, porchEnds } from './maghrebPlan.ts'
import { planterRow, planters } from './tunisCourt.ts'

// The narrow strip of plate XI along the walls: earth under Tunisia's palms,
// grass by the porch (A48006S, A45694S), mixed flowers at Morocco's door.
const dice = (i: number) => {
  const v = Math.sin(i * 127.3 + 4.1) * 43758.5453
  return v - Math.floor(v)
}
export function maghrebPlants() {
  within(maghrebFrame(), () => {
    const z = maghreb.south,
      strip = (a: number, b: number) => lawn((a + b) / 2, z + 0.48, b - a, 0.86, 0.05)
    strip(76.1, porchEnds[0] - 0.4)
    strip(porchEnds[1] + 0.4, 102)
    strip(110.6, maghreb.east - 0.1)
    grow('sward', palmBeds.flatMap(weeds))
    // A loose clump of red pelargoniums at the east end of the porch.
    const red: Seedling[] = []
    for (let i = 0; i < 15; i++)
      red.push({
        x: porchEnds[1] + 0.75 + 1.9 * dice(i),
        y: 0.05,
        z: z + 0.2 + 0.55 * dice(i + 30),
        size: 0.9 + 0.3 * dice(i + 60),
        height: 0.9 + 0.5 * dice(i + 90),
        turn: 6.28 * dice(i + 120),
        colour: [0xb8442f, 0xc4553c, 0xb03a34][i % 3],
      })
    grow('leggy', red)
    soil(red, 0.25)
    // Tall and low plants mixed on both sides of the bronze door.
    const mixed = (
      kind: 'daisy' | 'feather' | 'leggy' | 'salvia',
      n: number,
      a: number,
      b: number,
      salt: number,
    ) =>
      grow(
        kind,
        Array.from({ length: n }, (_, i) => ({
          x: a + (b - a) * dice(i + salt),
          y: 0.04,
          z: z + 0.15 + 0.7 * dice(i + salt + 40),
          size: 0.85 + 0.4 * dice(i + salt + 80),
          height: 0.9 + 0.6 * dice(i + salt + 120),
          turn: 6.28 * dice(i + salt + 160),
        })),
      )
    mixed('daisy', 14, 103.2, 106.2, 200)
    mixed('feather', 10, 102.4, 106.3, 300)
    mixed('leggy', 5, 110.5, 113, 400)
    mixed('daisy', 9, 110.4, 113.5, 500)
    // Ferns in the boxes across the court of Tunisia (A47100).
    grow(
      'feather',
      planters.flatMap((x, k) =>
        [-0.12, 0.02, 0.13].map((u, i) => ({
          x: x + u,
          y: planterRow.y,
          z: planterRow.z + 0.05 * (dice(k * 3 + i + 700) - 0.5),
          size: 0.62 + 0.25 * dice(k * 3 + i + 720),
          height: 0.5 + 0.35 * dice(k * 3 + i + 740),
          turn: 6.28 * dice(k * 3 + i + 760),
        })),
      ),
    )
    soil(
      Array.from({ length: 7 }, (_, i) => ({ x: 102.7 + 0.6 * i, z: z + 0.5 })),
      0.5,
    )
  })
}

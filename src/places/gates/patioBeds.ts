import { Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { within } from '../../kit/kit.ts'
import { patio, patioBeds } from './dominiqueConstantine.ts'
import { gateFrames } from './frames.ts'

// Everything that grows in the patio of the Porte Saint-Dominique-Constantine,
// from A45673S: dark red bedding in and round the mosaic kerbs, leafy shoots
// with lilac flowers on the two beams, and the tiled bowls by the hall door.
// The planting along the hall is drawn on plan 16, its kind is inferred.
const both = [-1, 1]
const dice = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}
const lean = (x: number, z: number) => new Vector3(x, 1, z).normalize()
const lilac = [0xc9b3cf, 0xb79fc4, 0xd8c3d4],
  pale = [0xf4ece4, 0xf0dcdc, 0xffffff]

export function patioPlants() {
  let n = 0
  const chance = () => dice(++n)
  const near = (d: number) => d * (chance() - 0.5)
  const plant = (x: number, y: number, z: number, size: number, more: Partial<Seedling> = {}) => ({
    x,
    y,
    z,
    size: size * (0.85 + 0.3 * chance()),
    height: size * (0.72 + 0.5 * chance()),
    turn: 6.28 * chance(),
    tilt: lean(near(0.3), near(0.3)),
    ...more,
  })
  within(gateFrames['Porte Saint-Dominique-Constantine'](), () => {
    for (const { x, z, w, d } of patioBeds) {
      const red: Seedling[] = []
      const rows = 6,
        long = Math.round(d / 0.16)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < long; i++) {
          const u = ((j + 0.5) / rows - 0.5) * (w - 0.18),
            v = ((i + 0.5 + 0.3 * (j % 2)) / long - 0.5) * (d - 0.2)
          red.push(plant(x + u + near(0.07), 0.07, z + v + near(0.07), 1))
        }
      // A lower, closer row hides the foot of the kerb on its long sides.
      for (const e of both)
        for (let i = 0; i < 22; i++)
          red.push(
            plant(x + e * (w / 2 + 0.17 + near(0.07)), 0.02, z + ((i + 0.5) / 22 - 0.5) * d, 0.62, {
              tilt: lean(0.25 * e + near(0.3), near(0.3)),
            }),
          )
      grow('perilla', red)
    }
    const { hall, screen, beam, top } = patio
    const mid = (hall + screen) / 2,
      span = screen - hall
    for (const s of both) {
      const shoots: Seedling[] = [],
        flowers: Seedling[] = [],
        hanging: Seedling[] = []
      for (let i = 0; i < 58; i++) {
        const z = hall + ((i + 0.5) / 58) * span
        // They stand in clumps with sky between them.
        const clump = 0.92 + 0.16 * Math.sin(i * 0.55 + s) + 0.1 * Math.sin(i * 1.7)
        shoots.push(plant(s * beam + near(0.42), top + 0.02, z + near(0.1), clump))
        if (i % 3 === 0)
          flowers.push(
            plant(s * beam + near(0.45), top + 0.02, z + near(0.2), 1.05, { colour: lilac[i % 3] }),
          )
      }
      for (const e of both)
        for (let i = 0; i < 7; i++) {
          const z = mid + (i / 6 - 0.5) * (span - 0.7) + near(0.3)
          // Each hangs lower than one plant is long, so two or three follow on.
          const drops = 1 + Math.floor(2.2 * chance())
          for (let k = 0; k <= drops; k++)
            hanging.push(
              plant(
                s * beam + e * (0.3 + 0.012 * k),
                top + 0.03 - 0.26 * k,
                z + near(0.12),
                1 - 0.12 * k,
                {
                  turn: (e * Math.PI) / 2 + near(0.3),
                  tilt: lean(0, 0),
                  colour: pale[i % 3],
                },
              ),
            )
        }
      // Tufts along the low walls of the round ends.
      for (let i = 0; i < 30; i++) {
        const x = s * (patio.half + 0.15 + (i / 30) * 5.2)
        shoots.push(plant(x, 2.14, (screen + patio.street) / 2 + near(0.3), 0.62))
        if (i % 3 === 1)
          hanging.push(
            plant(x, 2.16, screen - 0.15, 0.8, {
              turn: Math.PI + near(0.3),
              tilt: lean(0, 0),
              colour: pale[i % 2],
            }),
          )
      }
      grow('sprig', shoots)
      grow('ageratum', flowers)
      grow('trailer', hanging)
      // The two tiers of the tiled stand.
      const X = s * 4.4,
        Z = hall + 0.56 - 0.05
      const spill: Seedling[] = [],
        head: Seedling[] = []
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283 + near(0.2),
          r = 0.36 + 0.1 * chance()
        // Clear of the wall behind.
        if (Math.cos(a) < -0.75) continue
        spill.push(
          plant(X + r * Math.sin(a), 1.35, Z + r * Math.cos(a), 0.95 + 0.25 * Math.sin(3 * a + s), {
            turn: a,
            tilt: lean(0, 0),
            colour: pale[i % 3],
          }),
        )
      }
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996,
          r = 0.26 * Math.sqrt((i + 0.4) / 24)
        head.push(
          plant(X + r * Math.sin(a), 1.42, Z + r * Math.cos(a), 1.05, {
            tilt: lean(1.6 * r * Math.sin(a), 1.6 * r * Math.cos(a)),
          }),
        )
      }
      grow('trailer', spill)
      grow('perilla', head)
      grow(
        'leggy',
        [0, 1, 2].map((i) => plant(X + near(0.25), 1.43, Z + near(0.25), 0.85, { colour: 0xe3a9b4 })),
      )
      // Against the long walls of the hall, between its piers.
      const foot: Seedling[] = [],
        length = hall - 0.5 - patio.end,
        bay = (length - 0.6) / 8
      for (let b = 0; b < 8; b++)
        for (let i = 0; i < 11; i++)
          foot.push(
            plant(
              s * (patio.half + 0.75 + near(0.35)),
              0,
              patio.end + 0.3 + b * bay + 0.75 + ((i + 0.5) / 11) * (bay - 1.5),
              0.95,
            ),
          )
      grow('sprig', foot)
    }
  })
}

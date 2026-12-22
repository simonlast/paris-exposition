import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { coursFrames } from './cours/index.ts'
import { monaco } from './cours/monaco.ts'
import { sweden, swedishPots } from './cours/sweden.ts'
import { within } from './kit.ts'
import { hanging } from './outer/espritNouveau.ts'
import { outerFrames } from './outer/frames.ts'

// Potted flowers of Sweden and Monaco, each in the frame of its pavilion.
// Orange scarlet, as the red grains of the autochromes render it.
const scarlet = [0xd1502c, 0xda5f38, 0xc4442a]
const mixed = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}
const lean = (x: number, z: number) => new T.Vector3(x, 1, z).normalize()

export function coursBeds() {
  const frames = coursFrames()
  // A45691. The nearest pot is the fullest and no two are of a height.
  within(frames.sweden, () =>
    grow(
      'leggy',
      swedishPots.rows.map((z, i) => ({
        x: swedishPots.x,
        y: 0.06 - sweden.landing + swedishPots.soil,
        z,
        size: 0.98 + 0.22 * mixed(i),
        height: [0.9, 0.95, 1.18, 1.1, 1.05, 0.8][i],
        turn: 6.28 * mixed(i + 40),
        tilt: lean(0.12 * (mixed(i + 9) - 0.5), 0.12 * (mixed(i + 19) - 0.5)),
        colour: scarlet[i % 3],
      })),
    ),
  )
  // The hanging garden of L'Esprit Nouveau.
  within(outerFrames["L'Esprit Nouveau"](), () =>
    grow(
      'leggy',
      hanging.across.map((x, i) => ({
        x,
        y: hanging.y + swedishPots.soil,
        z: hanging.z,
        size: 0.8,
        height: 0.75 + 0.15 * mixed(i + 60),
        turn: 6.28 * mixed(i + 70),
        tilt: lean(0.1 * (mixed(i + 80) - 0.5), 0.1),
        colour: scarlet[i % 3],
      })),
    ),
  )
  // A45403. A few tall heads, and long shoots that hang down the jar.
  within(frames.monaco, () => {
    for (const s of [-1, 1]) {
      const x = (s * monaco.bay) / 2,
        y = monaco.floor + 0.03 + 0.58
      const plants: Seedling[] = [0, 1].map((i) => ({
        x: x + 0.05 * (i - 0.5),
        y,
        z: 1.5,
        size: 0.85,
        height: 0.7 + 0.15 * mixed(i + s),
        turn: 2.6 * i + s,
        tilt: lean(0.25 * (i - 0.5) + 0.1 * s, 0.12),
        colour: scarlet[i],
      }))
      grow('leggy', plants)
      grow(
        'foliage',
        Array.from({ length: 6 }, (_, i) => {
          const a = i * 1.1 + s + 0.5 * mixed(i + 5 * s)
          return {
            x: x + 0.12 * Math.cos(a),
            y: y + 0.07,
            z: 1.5 + 0.12 * Math.sin(a),
            size: 0.5,
            height: 0.55 + 0.5 * mixed(i + 11 * s),
            turn: a * 3,
            tilt: lean(1.6 * Math.cos(a), 1.6 * Math.sin(a)).setY(-0.25 - 0.5 * mixed(i + s)).normalize(),
            colour: scarlet[i % 3],
          }
        }),
      )
    }
  })
}

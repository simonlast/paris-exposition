import { bush, conifer, grassPlot, soil } from './gardens.ts'
import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { coursFrames } from './cours/index.ts'
import { monaco } from './cours/monaco.ts'
import { bedding } from './cours/monacoGarden.ts'
import { sweden, swedishPots } from './cours/sweden.ts'
import { patioPlants } from './gates/patioBeds.ts'
import { within } from './kit.ts'
import { maghrebPlants } from './albert/maghrebPlants.ts'
import { africaPlants } from './albert/africaPlants.ts'
import { courtPlants } from './albert/courtPlants.ts'
import { hallPlants } from './albert/hallPlants.ts'

// Potted flowers of Sweden and Monaco, each in the frame of its pavilion.
// Orange scarlet, as the red grains of the autochromes render it.
const scarlet = [0xd1502c, 0xda5f38, 0xc4442a]
const mixed = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}
const lean = (x: number, z: number) => new T.Vector3(x, 1, z).normalize()

export function coursBeds() {
  patioPlants()
  africaPlants()
  courtPlants()
  maghrebPlants()
  hallPlants()
  const frames = coursFrames()
  // A45691. No two pots are of a height. The fifth is the fullest, and the
  // one nearest the camera holds a cutting of three or four leaves.
  within(frames.sweden, () => {
    const potted = swedishPots.rows.map((z, i) => ({
      x: swedishPots.x,
      y: 0.06 - sweden.landing + swedishPots.soil,
      z,
      size: [0.95, 0.9, 1.08, 1.0, 1.22, 1.1][i],
      height: [0.92, 0.88, 1.12, 1.14, 1.12, 1][i],
      turn: 6.28 * mixed(i + 40),
      tilt: lean(0.12 * (mixed(i + 9) - 0.5), 0.12 * (mixed(i + 19) - 0.5)),
      colour: scarlet[i % 3],
    }))
    grow('leggy', potted.slice(0, 5))
    grow('cutting', potted.slice(5))
  })
  // A45403. A few tall heads, and long shoots that hang down the jar.
  within(frames.monaco, () => {
    // A46149. Low flowers and a few straggling stems between the succulents, and
    // a scrap of lawn round the yew behind the fountain.
    const low = bedding.filter((p) => !p.tall),
      tall = bedding.filter((p) => p.tall)
    grow(
      'foliage',
      low.map(({ x, z }, i) => ({
        x,
        y: 0.24,
        z,
        size: 0.55 + 0.55 * mixed(i + 61),
        height: 0.5 + 0.9 * mixed(i + 65),
        turn: 6.28 * mixed(i + 69),
        colour: scarlet[i % 3],
      })),
    )
    grow(
      'leggy',
      tall.map(({ x, z }, i) => ({
        x,
        y: 0.28,
        z,
        size: 0.8,
        height: 1.3 + 0.5 * mixed(i + 81),
        turn: 6.28 * mixed(i + 85),
        colour: [0xe4d9b8, 0xd8a07c][i % 2],
      })),
    )
    grassPlot(
      'monaco-lawn',
      [
        [-14.4, -2.6],
        [-11.9, -2.6],
        [-11.9, 0.45],
        [-14.4, 0.45],
      ],
      () => 0.05,
    )
    for (const s of [-1, 1]) {
      const x = (s * monaco.bay) / 2,
        y = monaco.floor + 0.03 + 0.58
      const plants: Seedling[] = [0, 1].map((i) => ({
        x: x + 0.05 * (i - 0.5),
        y,
        z: 1.68,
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
            z: 1.68 + 0.12 * Math.sin(a),
            size: 0.5,
            height: 0.55 + 0.5 * mixed(i + 11 * s),
            turn: a * 3,
            tilt: lean(1.6 * Math.cos(a), 1.6 * Math.sin(a))
              .setY(-0.25 - 0.5 * mixed(i + s))
              .normalize(),
            colour: scarlet[i % 3],
          }
        }),
      )
    }
  })
  // A46150S and A45712S: a weeping spruce at the corner of the house, another
  // behind the paling, low bamboo and young trees along it, laurel by the garden rooms.
  within(frames.japan, () => {
    const spruces = [
      { x: 0.35, y: 0, z: 1.95, size: 1.06, height: 1.04, turn: 0.6 },
      { x: 10.8, y: 0, z: 1.5, size: 0.72, height: 0.92, turn: 2.9 },
      // North of the gravel, with spreading conifers at its foot. That plate, solved on the
      // veranda and a pylon of the bridge, gives their sight lines and about half a metre in depth.
      { x: 22.4, y: 0, z: -7.9, size: 0.95, height: 0.75, turn: 4.1 },
    ]
    for (const [x, z, r, h] of [
      [24.1, -6.9, 0.95, 1.35],
      [24.2, -8.8, 1, 1.5],
      [23.1, -6.9, 0.8, 1.1],
      [21.2, -7.6, 0.9, 1.6],
    ])
      conifer(x, z, r, h)
    bush(22.2, -4.5, 0.55, 0.55, 0, true)
    bush(22.9, -5.1, 0.6, 0.6, 0, true)
    bush(18.5, -3.3, 0.4, 0.45, 0, true)
    grow('spruce', spruces)
    soil(spruces, 1.7)
    const canes: Seedling[] = []
    // The air photograph shows one dark band inside the paling.
    for (const [from, to, z0, z1] of [
      [2.4, 9.4, 3.35, 2.15],
      [2.7, 5.0, 2.75, 2.5],
    ]) {
      const n = Math.round(Math.hypot(to - from, z1 - z0) / 0.72)
      for (let i = 0; i <= n; i++) {
        const k = from * 7 + i
        canes.push({
          x: from + ((to - from) * i) / n + 0.3 * (mixed(k) - 0.5),
          y: 0,
          z: z0 + ((z1 - z0) * i) / n + 0.3 * (mixed(k + 3) - 0.5),
          size: 0.8 + 0.3 * mixed(k + 5),
          height: 0.38 + 0.26 * mixed(k + 8),
          turn: 6.28 * mixed(k + 11),
        })
      }
    }
    // One clump in the gravel before the east end, over low shrubs (tome XI, plate XCIII).
    for (let i = 0; i < 5; i++)
      canes.push({
        x: 22.4 + 0.3 * Math.sin(2.4 * i),
        y: 0,
        z: -4.8 + 0.3 * Math.cos(2.4 * i),
        size: 0.8,
        height: 0.3 + 0.06 * mixed(i + 90),
        turn: 2.1 * i,
      })
    // A47063S was taken from a gap in the bamboo.
    const gap = canes.filter(({ x, z }) => Math.hypot(x - 5.83, z - 1.93) > 1.55)
    gap.push({ x: -0.8, y: 0, z: -4.5, size: 0.45, height: 0.42 })
    grow('bamboo', gap)
    soil(gap, 0.85)
    // Thin and half bare, so that the house shows between them.
    grow('sapling', [
      { x: 5.9, y: 0, z: 2.75, size: 0.95, height: 1.12, turn: 1.2 },
      { x: 7.05, y: 0, z: 2.5, size: 1.05, height: 1.05, turn: 4.4 },
      { x: 8.95, y: 0, z: 2.2, size: 0.9, height: 1, turn: 2.6 },
      { x: 3.6, y: 0, z: 3.1, size: 0.9, height: 0.9, turn: 5.1 },
      { x: 17.1, y: 0, z: -0.6, size: 1, height: 1.05, turn: 0.4 },
      { x: 19.9, y: 0, z: -1.7, size: 1, height: 1.15, turn: 3.3 },
    ])
    const aucubas = [
      { x: 7.75, y: 0, z: 2.2, size: 0.9, height: 1.55, turn: 0.7 },
      { x: 6.5, y: 0, z: 2.5, size: 0.8, height: 1.15, turn: 2.7 },
      { x: 14.3, y: 0, z: 0.45, size: 0.95, height: 1.5, turn: 2 },
      { x: 15.4, y: 0, z: -0.3, size: 0.9, height: 1.15, turn: 4 },
      { x: 19.4, y: 0, z: -1.2, size: 0.95, height: 1.35, turn: 1 },
      { x: 20.3, y: 0, z: -2.2, size: 0.85, height: 1.0, turn: 3 },
      { x: 18.7, y: 0, z: -6.4, size: 0.9, height: 0.95, turn: 5 },
    ]
    grow('laurel', aucubas)
    soil(aucubas, 1.15)
  })
}

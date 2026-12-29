import { bush, conifer, grassPlot, soil } from './gardens.ts'
import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { concordeBays, concordeTubs, coursFrames, czechSite } from '../places/cours/index.ts'
import { clippedBox } from './clippedBox.ts'
import { monaco } from '../places/cours/monaco.ts'
import { bedding } from '../places/cours/monacoGarden.ts'
import { edging, sweden, swedishPots, swedishTubs } from '../places/cours/sweden.ts'
import { patioPlants } from '../places/gates/patioBeds.ts'
import { within } from '../kit/kit.ts'
import { maghrebPlants } from '../places/albert/maghrebPlants.ts'
import { africaPlants } from '../places/albert/africaPlants.ts'
import { courtPlants } from '../places/albert/courtPlants.ts'
import { hallPlants } from '../places/albert/hallPlants.ts'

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
  clippedBox(
    frames,
    { landing: sweden.landing, tubs: swedishTubs, edging },
    { bays: concordeBays, tubs: concordeTubs },
    czechSite,
  )
  // A45691. No two pots are of a height. The fifth is the fullest, and the
  // one nearest the camera holds a cutting of three or four leaves.
  within(frames.sweden, () => {
    const potted = swedishPots.rows.map((z, i) => ({
      x: swedishPots.x,
      y: 0.08 - sweden.landing + swedishPots.soil,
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
  // A46150S and A45712S: a weeping cedar at the corner of the house, another
  // behind the paling, low bamboo and young trees along it, laurel by the garden rooms.
  within(frames.japan, () => {
    const cedars = [
      { x: 0.35, y: 0, z: 1.95, size: 1.06, height: 1.04, turn: 0.6 },
      { x: 10.8, y: 0, z: 1.5, size: 0.98, height: 0.98, turn: 2.9 },
      { x: 15.8, y: 0, z: 0.15, size: 0.66, height: 0.72, turn: 1 },
      // North of the gravel, with spreading conifers at its foot. That plate, solved on
      // the walls and roofs of the house, gives their sight lines and about half a metre in depth.
      { x: 20.2, y: 0, z: -7.6, size: 0.9, height: 0.8, turn: 4.1 },
    ]
    for (const [x, z, r, h] of [
      [22, -6.7, 0.85, 1.05],
      [22.8, -7.3, 0.9, 1.2],
      [21, -6.5, 0.75, 1],
      [19, -7.5, 0.8, 1.5],
    ])
      conifer(x, z, r, h)
    bush(20.5, -3.9, 0.45, 0.5, 0, true)
    bush(20.8, -4.6, 0.45, 0.45, 0, true)
    bush(19.4, -3.2, 0.35, 0.4, 0, true)
    grow('deodar', cedars)
    soil(cedars, 1.7)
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
          // Behind the boards of the west end they keep clear of the wood.
          z: z0 + ((z1 - z0) * i) / n + 0.3 * (mixed(k + 3) - 0.5) - (z0 > 3 && i < 5 ? 0.45 : 0),
          size: 0.8 + 0.3 * mixed(k + 5),
          height: 0.5 + 0.24 * mixed(k + 8),
          turn: 6.28 * mixed(k + 11),
        })
      }
    }
    // One clump in the gravel before the east end, over low shrubs (tome XI, plate XCIII).
    for (let i = 0; i < 5; i++)
      canes.push({
        x: 20.3 + 0.22 * Math.sin(2.4 * i),
        y: 0,
        z: -4.2 + 0.22 * Math.cos(2.4 * i),
        size: 0.62,
        height: 0.3 + 0.06 * mixed(i + 90),
        turn: 2.1 * i,
      })
    // A47063S was taken from a gap in the bamboo.
    const lens = (x: number, z: number) => {
      const ahead = 0.74 * (x - 5.82) - 0.68 * (z - 2.1),
        right = 0.68 * (x - 5.82) + 0.74 * (z - 2.1)
      return (
        Math.hypot(ahead, right) < 1.55 ||
        (ahead > 0 && ahead < 4 && Math.abs(right) < 1.2 + 0.5 * ahead)
      )
    }
    const gap = canes.filter(({ x, z }) => !lens(x, z))
    for (const [x, z] of [
      [7.55, 2.8],
      [8.05, 2.65],
      [8.6, 2.45],
    ])
      gap.push({ x, y: 0, z, size: 1, height: 0.62, turn: 5 * x })
    gap.push({ x: -0.8, y: 0, z: -4.5, size: 0.45, height: 0.42 })
    grow('bamboo', gap)
    soil(gap, 0.85)
    // Thin, with pale stems, so that the house shows between them.
    grow('sapling', [
      { x: 5.9, y: 0, z: 2.75, size: 0.95, height: 1.12, turn: 1.2 },
      { x: 6.9, y: 0, z: 3, size: 1.05, height: 1.05, turn: 4.4 },
      { x: 8.95, y: 0, z: 2.2, size: 0.9, height: 1, turn: 2.6 },
      { x: 3.6, y: 0, z: 3.1, size: 0.9, height: 0.9, turn: 5.1 },
      { x: 4.8, y: 0, z: 2.6, size: 1.1, height: 1.2, turn: 0.2 },
      { x: 7.9, y: 0, z: 2.5, size: 1, height: 1.02, turn: 3.7 },
      { x: 17.1, y: 0, z: -0.6, size: 1, height: 1.05, turn: 0.4 },
      { x: 19.9, y: 0, z: -1.7, size: 1, height: 1.15, turn: 3.3 },
    ])
    const aucubas = [
      { x: 7.8, y: 0, z: 2.9, size: 0.9, height: 1.55, turn: 0.7 },
      { x: 4.9, y: 0, z: 2.9, size: 0.8, height: 1.15, turn: 2.7 },
      { x: 19.4, y: 0, z: -1.2, size: 0.95, height: 1.35, turn: 1 },
      { x: 20.3, y: 0, z: -2.2, size: 0.85, height: 1.0, turn: 3 },
    ]
    grow('laurel', aucubas)
    soil(aucubas, 1.15)
    // Canes as high as the gutter before the low wing, a dark conifer behind them (A45712S).
    // How deep they stand is inferred.
    const tall: Seedling[] = [
      { x: 14.6, y: 0, z: 0.35, size: 0.95, height: 1.08, turn: 2 },
      { x: 15.2, y: 0, z: 0.6, size: 0.7, height: 0.86, turn: 4 },
    ]
    grow('caned', tall)
    soil(tall, 0.8)
  })
}

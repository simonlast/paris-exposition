import { frames, toSite } from '../../albert/plan.ts'
import { backedPane, beam, both, box, drum, finish, group, oval, prism } from '../../../kit/kit.ts'
import { Strips, type Outline } from './hullForm.ts'
import { gangway, quay, rope, shore, water } from './parts.ts'
import { landings } from './plan.ts'

// Landing stages of the river steamers. The plans give the pontoon with its
// point upstream of the piles, a rounded roof, the bench and two square boxes.
// What stands on the plan is inferred from the city's steamer stages: a tarred
// iron pontoon, a light roof on the two boxes, a slatted bench between them.
const tar = 0x26231f,
  green = 0x3f5f4c,
  cream = 0xe6dcc3,
  oak = 0x8a6b48
const long = 21,
  half = 1.45,
  deck = 0.72
const form: Outline = { long, half, bow: 1.15, stern: 0.02, full: 1 }

function pontoon() {
  const s = new Strips(form)
  for (const k of both) {
    s.course('tar', k, 0, long, -0.6, deck)
    s.strake('wood', k, 0.02, long, deck - 0.22, 0.16, 0.09)
    s.strake('wood', k, 0.02, long, deck, 0.05, 0.02, -0.12)
  }
  s.deck('planks', 0.03, long, deck, 0.05)
  s.hang('landing', { tar: [tar, 'paint'], wood: [0x5d4a35, 'timber'], planks: [0x86725a, 'timber'] })
  finish('paint', () => {
    box(-long + 0.01, -0.6, 0, 0.03, deck + 0.6, 2 * half, tar)
    for (let u = 2.2; u < long; u += 2.1)
      for (const k of both) box(-u, -0.3, k * (half + 0.012), 0.06, 0.8, 0.03, 0x37322c)
    for (const u of [1.35, 5.5, 15.5, 20.4])
      for (const e of [-0.1, 0.1]) {
        drum(-u + e, deck, 0.22 - half, 0.055, 0.3, tar, 12)
        drum(-u + e, deck + 0.3, 0.22 - half, 0.08, 0.04, tar, 12)
      }
    // Fenders of rope along the river side.
    for (let u = 3; u < long; u += 3) drum(-u, -0.05, -half - 0.17, 0.09, 0.62, 0x8b7a58, 10)
  })
  finish('timber', () => {
    for (let u = 1.4; u < long - 0.1; u += 0.2) box(-u, deck, 0, 0.012, 0.004, 2 * half - 0.3, 0x4d3f2e)
  })
}

function shelter(boxes: readonly number[], bench: readonly number[], gate: number) {
  const eave = deck + 2.62
  finish('paint', () => {
    for (const u of boxes) {
      // A ticket box: panels to the waist, small panes above on all four sides.
      box(-u, deck, 0, 1.2, 0.98, 1.0, green)
      box(-u, deck, 0, 1.28, 0.12, 1.08, tar)
      box(-u, deck + 0.98, 0, 1.3, 0.05, 1.1, cream)
      box(-u, deck + 2.2, 0, 1.24, eave - deck - 2.2, 1.04, green)
      for (const a of both)
        for (const b of both) box(-u + a * 0.57, deck + 1, b * 0.47, 0.08, 1.24, 0.08, green)
      for (let q = 0; q < 4; q++)
        group(-u, deck, 0, q * 90, () => {
          const w = q % 2 ? 1.0 : 1.2,
            d = q % 2 ? 0.6 : 0.5
          box(0, 0.2, d + 0.005, w - 0.26, 0.64, 0.02, 0x4d7059)
          backedPane(0, 1.05, d - 0.03, w - 0.14, 1.13, 0.02, 0x333b3a)
          for (const e of both) box((e * w) / 7, 1.05, d - 0.012, 0.022, 1.13, 0.02, cream)
          box(0, 1.72, d - 0.012, w - 0.14, 0.022, 0.02, cream)
        })
    }
    // Iron columns where the roof runs on past the boxes.
    for (const u of [bench[0], bench[1]]) {
      drum(-u, deck, 0, 0.045, eave - deck, green, 12)
      drum(-u, deck, 0, 0.09, 0.16, green, 12, 0.6)
      for (const k of both) beam(-u, eave - 0.45, 0, -u, eave - 0.04, k * 0.62, 0.035, 0.035, green)
    }
    // The roof: a flat boarded canopy with a moulded edge and zinc on top.
    const from = 0.55,
      to = long - 1.2
    box(-(from + to) / 2, eave, 0, to - from, 0.07, 2.25, cream)
    for (const k of both) box(-(from + to) / 2, eave - 0.05, k * 1.13, to - from, 0.17, 0.05, green)
    for (const u of [from, to]) box(-u, eave - 0.05, 0, 0.05, 0.17, 2.3, green)
    for (let u = from + 1; u < to; u += 1.25) box(-u, eave - 0.06, 0, 0.06, 0.08, 2.2, green)
  })
  finish('zinc', () => {
    for (const k of both)
      box(-(long - 0.65) / 2, eave + 0.1, k * 0.56, long - 1.75, 0.03, 1.15, 0x9aa09d, 0, k * 0.09)
    for (let u = 1; u < long - 1.4; u += 1.6)
      for (const k of both) box(-u, eave + 0.12, k * 0.56, 0.04, 0.035, 1.14, 0x8a908d, 0, k * 0.09)
  })
  finish('timber', () => {
    // The bench, back to back, broken by the boxes.
    const stops = [
      bench[0] + 0.15,
      boxes[0] - 0.7,
      boxes[0] + 0.7,
      boxes[1] - 0.7,
      boxes[1] + 0.7,
      bench[1] - 0.15,
    ]
    for (let i = 0; i < 6; i += 2) {
      const [a, b] = [stops[i], stops[i + 1]]
      if (b - a < 0.6) continue
      const x = -(a + b) / 2,
        w = b - a
      for (const k of both) {
        for (let j = 0; j < 4; j++) box(x, deck + 0.43, k * (0.12 + j * 0.105), w, 0.03, 0.085, oak)
        for (let j = 0; j < 3; j++)
          box(x, deck + 0.58 + j * 0.13, k * (0.06 - j * 0.015), w, 0.095, 0.022, oak)
      }
    }
  })
  finish('paint', () => {
    for (let u = bench[0] + 0.4; u < bench[1]; u += 1.6) {
      if (boxes.some((b) => Math.abs(b - u) < 0.8)) continue
      box(-u, deck, 0, 0.05, 0.96, 0.05, tar)
      for (const k of both) {
        beam(-u, deck, k * 0.4, -u, deck + 0.42, k * 0.36, 0.035, 0.035, tar)
        box(-u, deck + 0.4, k * 0.25, 0.045, 0.035, 0.44, tar)
      }
    }
    // Railing on the side of the quay, open at the gangway, and round the ends.
    const rail = (a: number, b: number) => {
      const n = Math.max(1, Math.round((b - a) / 1.5))
      for (let i = 0; i <= n; i++) drum(-(a + ((b - a) * i) / n), deck, -half + 0.12, 0.022, 1, green, 8)
      for (const y of [0.36, 0.68, 1])
        box(-(a + b) / 2, deck + y - 0.02, -half + 0.12, b - a, 0.035, 0.035, green)
    }
    rail(0.15, gate - 0.65)
    if (gate + 0.65 < long - 1.6) rail(gate + 0.65, long - 1.25)
    for (const u of [0.15, long - 1.25])
      for (const y of [0.36, 0.68, 1])
        box(-u, deck + y - 0.02, -0.45, 0.035, 0.035, 2 * half - 1.1, green)
    // A lamp at each end and a lifebuoy on the first box.
    for (const u of [0.45, long - 1.5]) {
      drum(-u, deck, half - 0.5, 0.035, 3.3, green, 10)
      prism(-u, deck + 3.3, half - 0.5, 0.09, 0.05, green, 6)
      prism(-u, deck + 3.35, half - 0.5, 0.1, 0.26, 0xf0e6cc, 6, 1.35)
      prism(-u, deck + 3.61, half - 0.5, 0.17, 0.1, green, 6, 0.2)
      oval(-u, deck + 3.71, half - 0.5, 0.05, 0.07, 0.05, green)
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * Math.PI,
        b = ((i + 1) / 16) * 2 * Math.PI
      const p = (t: number): [number, number] => [
        -boxes[0] + 0.27 * Math.cos(t),
        deck + 0.54 + 0.27 * Math.sin(t),
      ]
      const [x, y] = p(a),
        [X, Y] = p(b)
      beam(x, y, 0.56, X, Y, 0.56, 0.1, 0.07, i % 4 ? 0xf0eadb : 0xa8402f)
    }
  })
}

export function landingStages() {
  for (const stage of landings) {
    const { plate, tip, boxes, bench } = stage
    const [x, z] = toSite(plate, tip[0], tip[1])
    // The point lies to the west. x runs east from it and z to the river.
    group(x, water, z, frames[plate].bearing, () => {
      const edge = shore(plate, tip[0] + stage.gangway) - tip[1]
      group(0, 0, 0, 180, () => {
        pontoon()
      })
      group(long, 0, 0, 0, () => {
        const flip = (u: number) => long - u
        // Railings and roof read from the east end, with the river at +z.
        shelter([flip(boxes[1]), flip(boxes[0])], [flip(bench[1]), flip(bench[0])], flip(stage.gangway))
      })
      gangway({
        x: stage.gangway,
        from: edge,
        to: -half,
        deck: deck + 0.05,
        wide: 1.1,
        paint: green,
        dark: tar,
      })
      finish('timber', () => {
        for (const u of [2.6, long - 2.2]) {
          drum(u, -2.5, -half - 0.28, 0.15, 5.6, 0x54432f, 12, 0.92)
          drum(u, 3.1, -half - 0.28, 0.17, 0.05, 0x3b3025, 12)
        }
      })
      finish('plain', () => {
        rope([1.4, deck + 0.2, -half + 0.3], [-3.6, quay + 0.05, edge - 0.6], 0.4)
        rope([long - 0.6, deck + 0.2, -half + 0.3], [long + 4, quay + 0.05, edge - 0.6], 0.4)
      })
    })
  }
}

import { raised, type Form } from '../cours/form.ts'
import { block, spread } from '../../kit/signs/block.ts'
import { arc, shift } from '../../kit/signs/pen.ts'
import { board, pillars } from './boulangeriePlan.ts'

// The board of the bakery, read plank by plank in A47999. It hangs under a beam square to the
// street: one plank for each letter, with a gap of daylight between them.
const plank = 0x8d8474
const ink = 0x1f2126
const name = 'PAIN=DE=FRANCE'
const letters: readonly (readonly [string, number, number, number, number])[] = [
  // Text, from, to, foot and height, along the board.
  ['BOVLANGERIE', 1.34, 2.8, 3.375, 0.125],
  ['LVNCHEON', 1.91, 3.0, 3.235, 0.135],
]
const tea = [2.74, 2.94, 0.26] as const
// The words, painted on the planks.
function lettering(f: Form, place: (from: number, to: number) => number = (a) => a) {
  const { first, pitch } = board
  f.use('plaster', ink)
  ;[...name].forEach((c, i) => {
    const l = first + 0.03 + i * pitch
    const [w, y, h] = [c === 'I' ? 0.078 : pitch - 0.062, 3.6, 0.35]
    const s = l + (pitch - 0.045 - w) / 2 - 0.012
    if (c === '=') for (const d of [0.09, 0.2]) f.box(s + w / 2, y + d, 0.0135, w, 0.06, 0.003)
    else raised(f, block(c, s, s + w, y, h, { s: 0.077, t: 0.066 }), 0.012, 0.0145)
  })
  for (const [text, a, b, y, h] of letters)
    raised(f, spread(text, place(a, b) + (b - a) / 2, y, (b - a) / 0.86, h, 0.024), 0.012, 0.0145)
  f.use('plaster', ink)
  for (const [c, l, w, foot, h] of [
    ['T', -0.2, 0.12, -0.07, 0.17],
    ['H', -0.065, 0.13, -0.13, 0.3],
    ['E', 0.09, 0.1, -0.07, 0.17],
  ] as const)
    raised(
      f,
      shift(block(c, l, l + w, foot, h, { s: 0.036, t: 0.032 }), place(tea[0], tea[0]), tea[1]),
      0.012,
      0.0145,
    )
}
export function sign(f: Form) {
  const { x, from, to, beam, first, pitch } = board
  // Seen from the west, z runs to the right.
  f.at(x, 0, 0, 90, () => {
    f.use('oak', 0x857b69)
    f.board([1, 0, 0], () => {
      f.box((from + to) / 2, beam[0], 0, to - from, beam[1] - beam[0], 0.13, 0.01)
    })
    const foot = (i: number) => (i < 6 ? 3.52 : i < 8 ? 3.34 : i < 12 ? 3.17 : 3.34)
    for (let i = 0; i < 16; i++) {
      const l = first - 0.015 + i * pitch
      const w = pitch - 0.018
      f.use('oak', plank, f.vary(0.05))
      f.board([0, 1, 0], () => {
        f.box(l + w / 2, foot(i), 0, w, beam[0] - foot(i), 0.024, 0.003)
        // The lower ends are cut into short teeth.
        for (let k = 0; k < 4; k++)
          f.box(l + ((k + 0.5) * w) / 4, foot(i) - 0.022, 0, (w / 4) * 0.52, 0.024, 0.02, 0.002)
      })
    }
    // The round board for tea.
    const [m, y, r] = tea
    f.use('stucco', plank, 0.92)
    f.slab(
      arc(m, y, r, r, 0, 360, 40)
        .slice(0, 40)
        .map((p) => [...p]),
      -0.012,
      0.024,
      [],
      true,
    )
    lettering(f)
    // Short posts under the slab hold it, each between two bent knees (A47999). A timber runs
    // back from the first to the second, and the end of another shows beside it.
    f.use('oak', 0x6a6052)
    for (const s of [0.95, 2.35]) {
      f.board([0, 1, 0], () => f.box(s, beam[1] - 0.01, 0, 0.08, 4.51 - beam[1], 0.08, 0.006))
      for (const d of [-1, 1]) {
        const knee = Array.from({ length: 7 }, (_, i) => {
          const t = (i / 6) * (Math.PI / 2)
          return [s + d * (0.04 + 0.24 * Math.sin(t)), beam[1] + 0.02 + 0.13 * Math.cos(t)] as const
        })
        knee.slice(1).forEach((p, i) => f.bar([...knee[i], 0], [...p, 0], 0.045, 0.05))
      }
    }
    f.board([1, 0, 0], () => f.box(1.65, 4.33, 0, 1.4, 0.07, 0.06, 0.006))
    f.board([0, 0, 1], () => f.box(0.72, 4.33, 0, 0.17, 0.17, 0.5, 0.008))
  })
  // A45619S shows the same words on the side to the inn, where they run the other way along z.
  const both = 2 * first + name.length * pitch - 0.015
  f.at(x, 0, both, -90, () => lettering(f, (_, b) => both - b))
  // Timbers under the slab carry the beam between the two pillars.
  f.use('oak', 0x4d443a)
  f.board([1, 0, 0], () => {
    // Each end goes into a pillar.
    const [w, e] = [pillars[0][0], pillars[1][0]].sort((a, b) => a - b)
    const z = pillars[0][1]
    f.box((w + e) / 2, 4.19, z + 0.14, e - w, 0.15, 0.12, 0.008)
    f.box((w + e) / 2, 4.36, z - 0.2, e - w, 0.13, 0.1, 0.008)
  })
}

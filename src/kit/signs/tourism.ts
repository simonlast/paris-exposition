import { notice } from '../../places/outer/tourism.ts'
import { setLine } from './block.ts'
import type { Form } from './pen.ts'
import type { Sign } from './relief.ts'
import { dot } from './sticks.ts'

// The board of the tourist pavilion, read from plate CNAM-II-6. Eight lines run
// from edge to edge, so each has its own spacing. A dot marks a short line.
// The plate shows the words and their places. Finer shapes are inferred from
// the architect's perspective, which also gives the red.
const wide = notice.right - notice.left
const rows: [text: string, from: number, to: number, dots: number[]][] = [
  ['RENSEIGNE', 0.05, wide - 0.05, []],
  ['MENTS  DE', 0.05, wide - 0.05, []],
  ['TOURISME', 0.05, wide - 0.17, [wide - 0.08]],
  ['CHANGE', 0.24, wide - 0.24, [0.1, wide - 0.1]],
  ['NAVIGATION', 0.05, wide - 0.05, []],
  ['BANQUE', 0.24, wide - 0.24, [0.1, wide - 0.1]],
]
const pitch = 0.368,
  tall = 0.255,
  stroke = 0.042
export const tourismBoard = (): Sign => {
  const forms: Form[] = []
  const line = (row: number) => -0.345 - row * pitch
  const set = (text: string, a: number, b: number, row: number, gap = 0.2) =>
    forms.push(...setLine(text, a, b, line(row), tall, { s: stroke }, gap, { ' ': 0.4 }))
  rows.forEach(([text, a, b, dots], i) => {
    const row = i < 4 ? i : i + 2
    set(text, a, b, row)
    for (const x of dots) forms.push(dot([x, line(row) + tall / 2], 0.034))
  })
  set('BILLETS', 0.05, 1.42, 4)
  set('DE', 1.55, wide - 0.05, 4)
  set('CH', 0.05, 0.46, 5)
  forms.push(dot([0.56, line(5) + tall / 2], 0.034))
  set('DE', 0.67, 1.09, 5)
  set('FER', 1.37, wide - 0.05, 5)
  return { forms, depth: 0.02 }
}
// One letter to a line, no wider than the 20 cm edge of the wall.
export const tourismDown = (): Sign => ({
  forms: [...'TOURISME'].flatMap((c, i) => {
    const half = c === 'I' ? 0.03 : 0.068
    return setLine(c, -half, half, -0.22 - i * 0.306, 0.22, { s: 0.036 })
  }),
  depth: 0.025,
})

import * as T from 'three'
import { mast } from '../../kit/flags/mast.ts'
import { box, drum, finish, group, relief, sized } from '../../kit/kit.ts'
import { visitStand as plan } from '../../world/model.ts'
import { setLine } from '../../kit/signs/block.ts'
import { rect, type Form } from '../../kit/signs/pen.ts'
import { inscribe, type Sign } from '../../kit/signs/relief.ts'

// The stand for visits of Paris, south of Belgium: T.C.R.P., the buses and trams of the
// Paris region, and S.I.P., probably the Syndicat d'initiative de Paris. Heights and
// letters come from the right edge of A47136S, the outline from plan VII, the roof
// from the air photograph A-144_0025. Metres, with z towards the avenue and x to
// the south. The origin is the middle of the pier that carries the mast.
const pale = 0xd6d3cb,
  rim = 0xc6c4bc,
  dark = 0x4a463e,
  ink = 0x3c4146
const { roof } = plan

const paint = (forms: () => Form[]) => (): Sign => ({ forms: forms(), depth: 0, paint: ink })
const letter = (c: string) =>
  paint(() => setLine(c, -(wide[c] ?? 0.13), wide[c] ?? 0.13, -0.135, 0.27, { s: 0.058 }))
const wide: Record<string, number> = { C: 0.145 }
const initials = paint(() => [
  ...setLine('S', -0.72, -0.36, -0.14, 0.28, { s: 0.09, t: 0.055 }),
  ...setLine('I', -0.2, -0.105, -0.14, 0.28, { s: 0.095 }),
  ...setLine('P', 0.08, 0.42, -0.14, 0.28, { s: 0.095, t: 0.05 }),
  ...[-0.31, -0.03, 0.5].map((x) => rect(x, -0.14, x + 0.05, -0.09)),
])
const word = (text: string, half: number) =>
  paint(() => setLine(text, -half, half, -0.044, 0.088, { s: 0.017 }, 0.3))

function slab(name: string, half: number, y: number, h: number) {
  // `half` shrinks the outline towards its middle.
  relief(
    'visit-' + name,
    () => {
      const shape = new T.Shape(roof.map(([x, z]) => new T.Vector2(x * half, -(z + 1.5) * half + 1.5)))
      return new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
    },
    0,
    y,
    0,
    1,
    1,
    1,
    pale,
  )
}

function pier() {
  box(0, 0, 0, 0.72, 0.05, 0.94, rim)
  // Two flutes run up the west face. The lit south side is plain.
  const w = 0.44,
    front = 0.325
  box(0, 0.05, -0.05, w, 2.57, 0.55, pale)
  for (const [a, b] of [
    [-0.22, -0.18],
    [-0.11, 0],
    [0.09, 0.22],
  ])
    box((a + b) / 2, 0.05, front - 0.05, b - a, 2.57, 0.1, pale)
  box(0, 2.62, 0, 0.74, 0.12, 0.95, pale)
  box(0, 2.74, 0, 0.36, 0.99, 0.6, pale)
  box(0, 3.73, 0, 0.22, 0.4, 0.22, pale)
}

function room() {
  const { from, to, half } = plan.room
  const mid = -(from + to) / 2,
    deep = to - from
  box(0, 0.05, mid, 2 * half, 2.86, deep, pale)
  box(0, 0, mid, 2 * half + 0.08, 0.12, deep + 0.08, rim)
  // The west side is dark in the photograph. Closed boards stand there, and nothing
  // is known of what lay behind.
  finish('timber', () => {
    const n = 12,
      span = 2 * half - 0.1
    box(0, 0.12, -from + 0.005, span, 2.7, 0.01, dark)
    for (let i = 0; i < n; i++)
      box(-span / 2 + ((i + 0.5) * span) / n, 0.12, -from + 0.012, span / n - 0.006, 2.7, 0.03, dark)
  })
  box(0, 2.82, -from + 0.03, 2 * half + 0.06, 0.09, 0.08, pale)
  // The plan opens both long sides for most of their length. Plain shut panels.
  for (const s of [-1, 1]) {
    box(s * (half + 0.012), 1.02, mid, 0.03, 1.62, deep - 0.7, rim)
    box(s * (half + 0.05), 0.95, mid, 0.14, 0.05, deep - 0.6, pale)
  }
}

function boxes() {
  const post = 0.13
  box(0, 4.1, 0, post, 4.08, post, pale)
  // From A47136S. The air photograph shows the same boxes as white dots.
  for (const [c, y] of [
    ['T', 7.96],
    ['C', 7.29],
    ['R', 6.56],
    ['P', 5.85],
  ] as const) {
    const s = 0.38
    box(0, y - 0.18, 0, s, 0.36, s, pale)
    box(0, y + 0.18, 0, 0.55, 0.035, 0.55, rim)
    box(0, y - 0.205, 0, 0.46, 0.025, 0.46, rim)
    // Letters show on the west and south sides. The other two repeat them.
    for (const turn of [0, 90, 180, 270])
      group(0, y, 0, turn, () => inscribe('visit-' + c, letter(c), 0, 0, s / 2))
  }
  box(0.13, 4.13, 0.2, 1.57, 0.46, 0.14, pale)
  box(0.13, 4.59, 0.2, 1.61, 0.03, 0.18, rim)
  inscribe('visit-initials', initials, 0.13, 4.36, 0.27)
  mast(
    { height: 4.32, foot: 0.05, tip: 0.036, colour: 0xb9b8b2, end: 'cap' },
    0,
    8.18,
    0,
    // Too small and pale to read, so a plain cloth.
    { kind: 'limp', design: 'pale', size: 0.42, drop: 0.65 },
  )
  drum(0, 12.48, 0, 0.115, 0.04, 0xb9b8b2, 20)
}

export function visitStand() {
  group(plan.x, 0, plan.z, 0, () =>
    sized(plan.scale, () => {
      pier()
      room()
      slab('soffit', 0.93, 2.91, 0.19)
      slab('roof', 1, 3.1, 0.14)
      const [a, b] = roof.slice(2)
      const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
      const y = 3.17
      // The words run round the bend of the roof. What follows PARIS lies beyond
      // the edge of the photograph.
      group((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, turn, () =>
        inscribe('visit-visite', word('VISITE', 0.31), 0, 0, 0),
      )
      inscribe('visit-de', word('DE', 0.1), -0.47, y, b[1])
      inscribe('visit-paris', word('PARIS', 0.23), 0.04, y, b[1])
      boxes()
    }),
  )
}

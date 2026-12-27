import { Form, type XYZ } from '../cours/form.ts'
import { deck, facing } from '../albert/tousShell.ts'
import { gap, skin } from '../albert/mairieSkin.ts'
import type { P } from './alsace.ts'
import { backing, blocks, foot, pale, reveal, shut, wide, type Light } from './postes.ts'
import { doorway, east, floor, hallTop, high, ridge, roomTop, rooms, step } from './centralPlan.ts'
import { offset } from './postesPlan.ts'

// The telephone exchange of the exhibition. Its plan and its roofs from the air are known, so this is
// the plainest house that fits them: smooth walls on a granite foot, the windows and the one door
// where the plan has them. Its windows are milky and its door is shut, because no picture shows the inside.
export function central() {
  const f = new Form(82)
  walls(f, high, hallTop, (a, b, long) => {
    const [w, m] = [Math.abs(b[1] - a[1]), long / 2]
    if (a[0] === b[0] && a[0] < -5) return [[m - 3.15, m + 3.15, 1.1, 3.3]]
    if (w < 0.01 && long > 4) return [[m - 1.22, m + 1.22, 1.1, 3.3]]
    return long < 0.5 ? [[0, long, 1.1, 3.3]] : []
  })
  walls(f, rooms, roomTop, (a, b, long) => {
    if (a[1] === b[1]) return [[long / 2 - 0.85, long / 2 + 0.85, 1.1, 2.55]]
    if (a[0] !== b[0]) return []
    const at = (z: number) => a[1] - z
    return [
      [at(4.95), at(3.15), 1.1, 2.55],
      [at(2.8), at(1.2), 1.1, 2.55],
      [at(-1.05), at(-2.6), 1.1, 2.55],
      [at(-3.4), at(-4.95), 1.1, 2.55],
    ]
  })
  f.use('stone', 0x9c9484)
  f.box(
    (east.x + step.x) / 2,
    0,
    (step.from + step.to) / 2,
    step.x - east.x,
    floor / 2,
    step.to - step.from,
    0.014,
  )
  f.box(east.x, 0, (step.from + step.to) / 2, 0.36, floor - 0.01, step.to - step.from - 0.1, 0.014)
  return f
}
function walls(f: Form, line: readonly P[], top: number, find: (a: P, b: P, long: number) => Light[]) {
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    // The low rooms hide the lower part of the wall behind them.
    const behind = line === high && a[0] === east.wall && b[0] === east.wall
    if (line === rooms && a[0] === east.wall && b[0] === east.wall) return
    facing(f, a, b, (long) => {
      const mine = behind ? [] : find(a, b, long)
      const door: P | undefined =
        line === rooms && a[0] === east.x && b[0] === east.x
          ? [a[1] - doorway.to, a[1] - doorway.from]
          : undefined
      const cuts = mine.map(([l, r, y0, y1]) => gap(l, r, y0, y1))
      if (door) cuts.push(gap(door[0], door[1], floor, doorway.head))
      skin(
        { f, curve: () => 0, tone: blocks },
        'plaster',
        pale,
        gap(0, long, behind ? 2.6 : 0, top),
        cuts,
      )
      backing(f, cuts, 0, top)
      for (const [l, r, y0, y1] of mine) {
        f.use('plaster', pale, 0.95)
        reveal(
          f,
          [
            [l, y0],
            [r, y0],
            [r, y1],
            [l, y1],
          ],
          0.18,
        )
        wide(f, l, r, y0, y1, false)
        f.use('stone', 0xa59d8d)
        f.box((l + r) / 2, y0 - 0.06, 0.01, r - l + (r - l < 0.5 ? 0 : 0.1), 0.06, 0.1, 0.008)
      }
      if (door) shut(f, door[0], door[1], doorway.head)
      if (behind) return
      const [l, r] = door ?? [long, long]
      foot(f, 0, l, 0, 0.03, 0.62)
      if (long - r > 0.02) foot(f, r, long, 0, 0.03, 0.62)
    })
  })
  if (line === high) return hip(f)
  // A thin coping stands out a little, with the flat roof behind it.
  const [out, back] = [offset(line, 0.12), offset(line, -0.2)]
  f.use('plaster', pale, 1.06)
  line.forEach((_, i) => {
    const j = (i + 1) % line.length
    if (!j) return
    deck(f, [out[i], out[j], back[j], back[i]], top, top + 0.1)
  })
  f.use('zinc', 0x77777a)
  deck(f, offset(line, -0.1), top - 0.2, top - 0.16)
}
// Pale zinc in four slopes, with a white board and gutter round the eaves and a boarded soffit.
function hip(f: Form) {
  const eave = offset(high, 0.6, true),
    lip = offset(high, 0.66, true),
    y = hallTop + 0.12
  const end = ([, z]: P): XYZ => [
    ridge.x,
    ridge.y,
    Math.max(-ridge.half, Math.min(ridge.half, z * 0.62)),
  ]
  f.use('plaster', 0xd9d2c2, 0.9)
  deck(f, eave, hallTop - 0.04, hallTop)
  eave.forEach((a, i) => {
    const j = (i + 1) % eave.length,
      b = eave[j]
    f.use('zinc', 0xa9a8a2)
    const [p, q] = [end(a), end(b)]
    f.tri([a[0], y, a[1]], [b[0], y, b[1]], q)
    if (p[2] !== q[2]) f.tri([a[0], y, a[1]], q, p)
    f.use('plaster', 0xe6e0d2)
    deck(f, [a, b, lip[j], lip[i]], hallTop - 0.06, y + 0.03)
  })
  f.use('zinc', 0x96958f)
  f.tube(
    [
      [ridge.x, ridge.y, -ridge.half],
      [ridge.x, ridge.y, ridge.half],
    ],
    0.06,
    8,
  )
}

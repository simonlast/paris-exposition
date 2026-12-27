// The fence on the low quay behind Poiret's barges, with its crests, its posters
// and the shrubs before it. A73764X shows it bare in May, A45420S painted dark green
// and pasted in June. The crests of the first three posts, seen in both, fix its
// line: 9.35 m behind the edge of the quay, a crest every 9.45 m.
//
// Own axes: x runs away from the bridge, y up from the quay, z towards the river,
// from the foot of the second crest.
import * as T from 'three'
import { Form } from '../cours/form.ts'
import { bush, globe } from '../../plants/gardens.ts'
import { box, groundForm } from '../../kit/kit.ts'
import { painting, paper } from '../../kit/paintings.ts'

const line = { a: -79.05, d: 9.35, y: -5.9, pitch: 9.45 }
const crests = [-1, 0, 1, 2]
// The fence dips by the posts, from one white ball to the start of the next panel.
const low = { from: -1.85, to: 1.75 }
const tall = 3.2,
  dip = 2.93
const green = 0x3a4b40,
  joint = 0x141b18,
  pale = 0xa9acab,
  paperTone = 0xb9bac0
const sides = [-1, 1] as const
// Middles of the two broad bills.
const bills = { framed: 4.9, wide: line.pitch + 4.62 }

// The frame of the south bank: x along the wall, z inland from the river's edge.
export const bankFrame = () => new T.Matrix4().makeRotationY(Math.atan(0.1)).setPosition(0, 0, 56)
export const posterFrame = () =>
  bankFrame().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(line.a, line.y, line.d))

// Upright boards from l to r. Above `comb` they stand apart, and the light between
// them makes the row of white dashes of both photographs.
function boards(f: Form, l: number, r: number, top: number, comb = 0) {
  const n = Math.round((r - l) / 0.17),
    w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + (i + 0.5) * w
    f.use('wood', green, f.vary(0.16))
    f.box(x, -0.4, 0.006 * f.random(), w - 0.006, top - comb + 0.4, 0.03)
    if (comb) f.box(x, top - comb, 0.003, w - 0.055, comb - 0.03 * f.random(), 0.028)
  }
  f.use('wood', joint)
  f.box((l + r) / 2, -0.4, -0.022, r - l, top - comb + 0.36, 0.012)
  f.use('wood', green, 0.8)
  for (const y of [0.5, top - 0.5]) f.box((l + r) / 2, y, -0.075, r - l, 0.11, 0.07)
  for (let x = l + 0.06; x < r; x += 1.9) f.box(x, -0.4, -0.15, 0.1, top + 0.1, 0.1, 0.006)
}
// A sheet of paper, or cloth, on the boards.
function sheet(f: Form, x: number, y0: number, y1: number, w: number, colour: number, z = 0.042) {
  f.use('plaster', colour)
  f.box(x, y0, z, w, y1 - y0, 0.006)
}

export function posterFence() {
  const f = new Form(1755)
  for (const k of crests) {
    const x = k * line.pitch
    // Low boards either side of the post, under a pale rail.
    boards(f, x + low.from, x + low.to - 0.1, dip)
    f.use('wood', pale)
    f.box(x + (low.from + low.to) / 2, dip, 0.01, low.to - low.from, 0.07, 0.13, 0.008)
    // The post, broad and flat, with its plaque and crest.
    f.use('wood', green, 1.12)
    for (let i = 0; i < 5; i++) f.box(x - 0.36 + i * 0.18, -0.4, 0.1, 0.174, 3.42, 0.14, 0.004)
    f.use('wood', pale)
    f.box(x, 2.99, 0.1, 0.96, 0.05, 0.2, 0.006)
    f.box(x, 3.04, 0.1, 0.84, 0.25, 0.15, 0.008)
    f.box(x, 3.29, 0.1, 0.94, 0.045, 0.19, 0.006)
    crest(f, x, 3.33)
    // White ball on the corner post where the tall boards start again.
    f.use('wood', green)
    f.box(x + low.to - 0.02, -0.4, 0.03, 0.16, 3.32, 0.16, 0.006)
    f.use('plaster', 0xd9d6cc)
    f.lathe(
      x + low.to - 0.02,
      0.03,
      Array.from({ length: 11 }, (_, i) => {
        const t = (i / 10) * Math.PI
        return [3.1 - 0.185 * Math.cos(t), Math.max(0.002, 0.185 * Math.sin(t))]
      }),
      18,
    )
    if (k < 2) boards(f, x + low.to + 0.06, x + line.pitch + low.from, tall, 0.11)
  }
  // The dark red head of two bills.
  for (const x of [1.1, line.pitch - 1.28]) {
    sheet(f, x, 2.5, 2.76, 0.8, 0x6b4038, 0.052)
  }
  // Moulded frame with a projecting head round the third poster.
  f.use('wood', 0x46574e)
  for (const s of sides) f.box(bills.framed + s * 1.17, 0.9, 0.05, 0.16, 1.86, 0.08, 0.01)
  f.box(bills.framed, 2.7, 0.06, 2.62, 0.09, 0.12, 0.01)
  f.box(bills.framed, 2.79, 0.08, 2.78, 0.07, 0.18, 0.012)
  // Two openings hung with yellow cloth: a broad one under a scalloped edge, and a
  // narrow one whose green curtains part like a tent.
  const first = -line.pitch + 4.88
  sheet(f, first, 1.0, 2.62, 2.8, 0xa08d3a)
  f.use('plaster', 0x8a7830)
  for (let i = 0; i < 17; i++) f.box(first - 1.32 + i * 0.165, 1, 0.045, 0.05, 1.55, 0.022, 0.01)
  f.use('plaster', 0x33443a)
  for (let i = 0; i < 4; i++) {
    const c = first - 1.05 + i * 0.7
    const hem = Array.from({ length: 9 }, (_, j) => [
      c - 0.35 + (j * 0.7) / 8,
      2.42 - 0.17 * Math.sin((j / 8) * Math.PI),
    ])
    f.slab([[c + 0.35, 2.68], [c - 0.35, 2.68], ...hem], 0.05, 0.03)
  }
  const tent = -1.08
  sheet(f, tent, 0.9, 2.74, 0.86, 0xa08d3a)
  f.use('plaster', 0x33443a)
  for (const s of sides)
    f.slab(
      [
        [tent, 2.76],
        [tent + s * 0.45, 2.76],
        [tent + s * 0.45, 0.9],
        [tent + s * 0.4, 0.9],
        [tent + s * 0.22, 1.9],
      ],
      0.045,
      0.03,
    )
  // A tall fence of bare planks farther back, below the street wall. Its foot is
  // hidden in A45420S, so its distance from the first is an estimate.
  for (let x = -10.85; x < 10.2; x += 0.27) {
    f.use('wood', 0x6d5b49, f.vary(0.22))
    f.box(x, -0.3, -3.66 + 0.012 * f.random(), 0.262, 4.75 + 0.05 * f.random(), 0.03)
  }
  f.use('wood', 0x594a3b)
  for (let x = -10.8; x < 10.4; x += 2.1) f.box(x, -0.3, -3.6, 0.13, 4.7, 0.11, 0.008)
  return f
}
// A round-headed crest, its edge a cord and its field a scroll of leaves.
// A45420S shows its outline and a broken, leafy surface, not the leaves themselves.
function crest(f: Form, x: number, y: number) {
  const edge = (r: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI
      return [x + 0.45 * r * Math.cos(a), y + 0.62 * r * Math.sin(a) ** 0.85]
    })
  f.use('wood', pale, 0.8)
  f.slab(edge(1, 24), 0.05, 0.08)
  f.use('wood', pale)
  f.tube(
    edge(0.95, 26).map(([px, py]): [number, number, number] => [px, py, 0.14]),
    0.045,
    8,
  )
  for (const s of sides)
    for (const [from, size] of [
      [0.5, 1],
      [0.27, 0.62],
    ])
      f.tube(
        Array.from({ length: 19 }, (_, i): [number, number, number] => {
          const t = i / 18,
            a = -1.9 + 5.6 * t,
            r = 0.17 * size * (1 - 0.72 * t)
          return [x + s * (0.2 * size + r * Math.cos(a)), y + from * 0.55 + r * Math.sin(a), 0.14]
        }),
        (t) => 0.034 * size * (1 - 0.45 * t),
        7,
      )
  f.slab(
    [
      [x - 0.05, y + 0.02],
      [x + 0.05, y + 0.02],
      [x + 0.085, y + 0.36],
      [x, y + 0.53],
      [x - 0.085, y + 0.36],
    ],
    0.12,
    0.05,
  )
}

// Nicolas's wine carrier, whose figure and lettering A48046S shows close by.
export function posterPaper() {
  const flat = (name: string, x: number, y0: number, y1: number, w: number, z: number) =>
    painting(
      name,
      [
        [-w / 2, y0],
        [w / 2, y0],
        [w / 2, y1],
        [-w / 2, y1],
      ],
      x,
      0,
      z,
      { tone: paperTone },
    )
  for (const x of [line.pitch + 0.98, 2 * line.pitch - 1.25])
    flat('affiche-nicolas', x, 1.45, 2.78, 0.88, 0.052)
  // The lettering of the others cannot be read. They are the bare paper of the first.
  const blank = (x: number, y0: number, y1: number, w: number) => {
    const [l, r] = [x - w / 2, x + w / 2]
    paper(
      'affiche-nicolas',
      [l, y0, 0.046, r, y0, 0.046, r, y1, 0.046, l, y1, 0.046],
      [0.04, 0.6, 0.3, 0.6, 0.3, 0.8, 0.04, 0.8],
      [0, 1, 2, 0, 2, 3],
      { tone: paperTone },
    )
  }
  for (const x of [1.1, line.pitch - 1.28, 2 * line.pitch + 1.05]) blank(x, 1.45, 2.78, 0.84)
  blank(bills.framed, 1.05, 2.62, 2.1)
  blank(bills.wide, 1, 2.82, 2.86)
  // The large sheet has the same name in its upper right half. Only that is read.
  const [l, r, b, t] = [line.pitch + 4.32, line.pitch + 5.95, 2.28, 2.74]
  paper(
    'affiche-nicolas',
    [l, b, 0.052, r, b, 0.052, r, t, 0.052, l, t, 0.052],
    [0.36, 0.835, 0.89, 0.835, 0.89, 0.955, 0.36, 0.955],
    [0, 1, 2, 0, 2, 3],
    { tone: paperTone },
  )
}

// In the frame of the south bank: a mixed belt of shrubs, clipped balls, a stone
// block and the earth thrown up along the planting (A45420S).
export function posterBorder() {
  const toss = (i: number, k: number) => (i * k) % 1
  for (let i = 0; i < 66; i++) {
    const a = -66.6 - 35.4 * ((i + 0.5) / 66)
    // The block stands in a gap.
    if (Math.abs(a + 82.65) < 0.95) continue
    const back = i % 2
    bush(
      a + 0.3 * (toss(i, 0.618) - 0.5),
      (back ? 8.72 : 8.3) + 0.25 * toss(i, 0.755),
      0.42 + 0.2 * toss(i, 0.57),
      (back ? 1.75 : 1.15) + 0.5 * toss(i, 0.43),
      line.y - 0.12,
    )
  }
  for (const [a, d] of [
    [-81.85, 7.75],
    [-89, 7.65],
    [-95.6, 7.7],
    [-100.4, 7.75],
  ])
    globe(a, d, 0.66, 0.68, line.y - 0.24)
  box(-82.65, line.y - 0.3, 8.33, 0.86, 1.86, 0.62, 0xbcb5a6)
  box(-82.65, line.y + 1.56, 8.33, 1.1, 0.1, 0.84, 0xcdc6b7)
  box(-82.55, line.y - 0.3, 7.9, 0.42, 0.55, 0.34, 0xb5ae9f)
  groundForm('poster-border', bank, 0xb7a78c)
}
function bank() {
  const long = 150,
    wide = 10
  const p: number[] = [],
    index: number[] = []
  for (let i = 0; i <= long; i++)
    for (let j = 0; j <= wide; j++) {
      const a = -66 - (37 * i) / long,
        t = j / wide
      const d = 7.0 + 0.35 * Math.sin(a * 0.9) + 0.2 * Math.sin(a * 2.3) + 2.5 * t
      const crest = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5)
      const lumps =
        0.6 +
        0.25 * Math.sin(a * 1.7 + 4 * t) +
        0.2 * Math.sin(a * 4.1 - 7 * t) +
        0.12 * Math.sin(a * 9.7 + 11 * t)
      const ends = Math.min(1, i / 6, (long - i) / 6)
      p.push(a, -6.3 + (0.02 + 0.45 * crest * lumps) * ends, d)
      if (i && j) {
        const k = i * (wide + 1) + j
        index.push(k, k - wide - 2, k - 1, k, k - wide - 1, k - wide - 2)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

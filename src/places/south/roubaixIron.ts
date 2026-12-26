// The windows of Roubaix-Tourcoing: tulips of wrought iron round one white pane, in
// an ochre frame. Traced from the two beside the east door in A46211S, squared up.
// The foot is hidden by shrubs on one side and read from the other.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { fuse, painted, slab } from '../../kit/southKit.ts'

const iron = 0x34363d,
  leaf = 0x3f444b,
  ochre = 0xb8964f,
  corner = 0x9a6a3c,
  ground = 0xc6b87c,
  pane = 0xdcdde4

type P = [number, number]
// Metres from the middle of the opening and up from its sill.
export function tulipWindow(width: number, height: number, z: number) {
  const parts: T.BufferGeometry[] = []
  const board = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    front: number,
    deep: number,
    tone: number,
  ) => parts.push(slab((x0 + x1) / 2, y0, z + front - deep / 2, x1 - x0, y1 - y0, deep, tone))
  // A border, as four bars or boards that meet at the corners.
  const border = (
    x: number,
    y0: number,
    y1: number,
    w: number,
    front: number,
    deep: number,
    tone: number,
  ) => {
    board(-x, x, y0, y0 + w, front, deep, tone)
    board(-x, x, y1 - w, y1, front, deep, tone)
    for (const s of both)
      board(
        Math.min(s * x, s * (x - w)),
        Math.max(s * x, s * (x - w)),
        y0 + w,
        y1 - w,
        front,
        deep,
        tone,
      )
  }
  const half = width / 2
  board(-half, half, 0, height, 0, 0.03, ground)
  border(half, 0, height, 0.098, 0.052, 0.06, ochre)
  for (const s of both)
    for (const y of [0, height - 0.098])
      board(
        Math.min(s * half, s * (half - 0.098)),
        Math.max(s * half, s * (half - 0.098)),
        y,
        y + 0.098,
        0.056,
        0.02,
        corner,
      )
  const X = half - 0.098,
    foot = 0.108,
    head = height - 0.11
  border(X, foot, head, 0.013, 0.05, 0.03, iron)
  // The pane in its own frame.
  border(0.199, 0.36, 0.934, 0.014, 0.05, 0.034, iron)
  border(0.184, 0.375, 0.919, 0.056, 0.034, 0.034, ochre)
  border(0.13, 0.43, 0.864, 0.007, 0.038, 0.03, corner)
  board(-0.124, 0.124, 0.436, 0.858, 0.012, 0.01, pane)

  const rod = (points: P[], r: number, tone = iron, out = 0.03, bow = 0) => {
    const n = points.length - 1
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y], i) => new T.Vector3(x, y, z + out + bow * Math.sin((Math.PI * i) / n))),
    )
    parts.push(painted(new T.TubeGeometry(curve, n * 4, r, 5), tone))
  }
  const cup = (x: number, y: number, r: number, turn: number) =>
    parts.push(
      painted(
        new T.SphereGeometry(r, 10, 8)
          .scale(0.86, 1.12, 0.62)
          .rotateZ(turn)
          .translate(x, y, z + 0.034),
        iron,
      ),
    )
  for (const s of both) {
    // Three sheaves of leaves, one over the other, tied where they meet.
    const middle = (X + 0.199) / 2,
      sheaves: P[] = [
        [0.815, 1.145],
        [0.505, 0.815],
        [0.225, 0.505],
      ]
    for (const [k, [low, high]] of sheaves.entries()) {
      const mid = (low + high) / 2,
        tall = high - low
      for (const [i, w] of [-0.094, -0.058, -0.02, 0.022, 0.06, 0.094].entries()) {
        const lean = (k % 2 ? 1 : -1) * 0.02 * (i % 2 ? 1 : -1)
        rod(
          [
            [s * middle, low],
            [s * (middle + w * 0.8), mid - tall * 0.23],
            [s * (middle + w + lean * 0.4), mid + tall * 0.03],
            [s * (middle + w * 0.7 + lean), mid + tall * 0.29],
            [s * (middle + lean * 0.6), high - 0.004],
          ],
          i % 2 ? 0.0075 : 0.0095,
          i % 2 ? leaf : iron,
          0.022,
          0.014 + 0.009 * (i % 3),
        )
      }
      parts.push(slab(s * middle, low - 0.013, z + 0.03, 0.05, 0.026, 0.034, iron))
    }
    // The curl under the lowest sheaf.
    rod(
      [
        [s * middle, 0.23],
        [s * (middle + 0.07), 0.19],
        [s * (middle + 0.075), 0.135],
        [s * (middle + 0.02), 0.122],
      ],
      0.009,
    )
    // Heads that hang from the upper corners, and the garland between them.
    cup(s * 0.205, 1.063, 0.056, s * 0.5)
    rod(
      [
        [s * 0.215, 1.11],
        [s * 0.255, 1.155],
        [s * 0.33, 1.15],
        [s * 0.39, 1.105],
      ],
      0.009,
    )
    // At the foot two stems rise to a point, each with its head outside.
    rod(
      [
        [s * 0.008, 0.335],
        [s * 0.045, 0.3],
        [s * 0.075, 0.22],
        [s * 0.13, 0.16],
        [s * 0.19, 0.175],
      ],
      0.0115,
    )
    cup(s * 0.215, 0.215, 0.054, -s * 0.35)
    rod(
      [
        [s * 0.02, 0.128],
        [s * 0.07, 0.16],
        [s * 0.13, 0.13],
      ],
      0.0085,
    )
  }
  // From one side to the other: the garland, and a wave above it.
  const across = (side: P[], middle: P, r: number) =>
    rod([...side, middle, ...side.map(([x, y]): P => [-x, y]).reverse()], r)
  across(
    [
      [0.165, 1.1],
      [0.125, 1.135],
      [0.09, 1.1],
      [0.062, 1.015],
    ],
    [0, 0.967],
    0.0115,
  )
  across(
    [
      [0.125, 1.135],
      [0.07, 1.11],
      [0.03, 1.135],
    ],
    [0, 1.12],
    0.0085,
  )
  return fuse(...parts)
}

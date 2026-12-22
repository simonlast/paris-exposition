import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { dark, onLine, render } from './bazar.ts'
import { attic, heights, mirrored, nameLine, nameWide, tooth, toothLines } from './bazarPlan.ts'
import { tiles } from './pharmacieRoof.ts'
import { deck, facing } from './tousShell.ts'

// Eaves, terrace and top floor of the bazaar, from notice 00159188. The tower over the south-west
// corner of the top floor is cut by the edge of that picture; its height comes from plate 80 of
// La Construction moderne, where it stands behind the clog-maker's gable.
const clay = [0xaf9f8a, 0xb9a994, 0xa39380, 0xc0b29c, 0xab9b86]
const { eave, terrace, rail, attic: hang, skirt, top } = heights
const wall = (f: Form, tone = 1) => f.use('stucco', render, tone)

export function roofs(f: Form) {
  const L = tooth.long
  for (const line of toothLines)
    onLine(f, line, () => {
      pent(f, [-0.52, L + 0.09], [-0.52, L], eave, terrace)
      verge(f, -0.52, eave, terrace)
      fence(f, 0.5, L - 0.02)
      post(f, 0.2, 0.36, rail + 0.02)
    })
  onLine(f, mirrored, () => {
    pent(f, [-0.09, L + 0.52], [0, L + 0.52], eave, terrace)
    verge(f, L + 0.52, eave, terrace)
    fence(f, 0.02, L - 0.5)
    post(f, L - 0.2, 0.36, rail + 0.02)
  })
  onLine(f, nameLine, () => {
    pent(f, [-0.07, nameWide + 0.07], [0, nameWide], eave, terrace)
    fence(f, 0.36, nameWide - 0.4)
    post(f, 0.07, 0.56, rail + 0.12)
    post(f, nameWide - 0.17, 0.46, rail + 0.14)
  })
  upstairs(f)
}
// A narrow tiled roof along x, from its hanging edge up to the wall, with pale mortar in the
// mouth of every tile and a smooth soffit.
const out = 0.42
function pent(f: Form, low: P, high: P, y0: number, y1: number) {
  const rise = y1 - y0 - 0.03
  const long = Math.hypot(out, rise)
  const [c, s] = [out / long, rise / long]
  const side = (k: 0 | 1) => (t: number) => low[k] + ((high[k] - low[k]) * t) / long
  const at = (u: number, t: number, lift: number): XYZ => [
    u,
    y0 + t * s + lift * c,
    out - t * c + lift * s,
  ]
  tiles(f, at, side(0), side(1), long, { wide: 0.215, long: 0.3, colours: clay, finish: 'tile' })
  f.use('stucco', 0xe2dccb)
  for (let u = Math.ceil(low[0] / 0.215) * 0.215 + 0.03; u < low[1]; u += 0.215)
    f.box(u, y0 - 0.012, out + 0.012, 0.112, 0.062, 0.026, 0.01)
  // Soffit and the thin edge of the boards.
  wall(f, 0.97)
  f.quad(
    [low[0], y0 - 0.05, out - 0.01],
    [high[0], y0 + 0.03, -0.01],
    [high[1], y0 + 0.03, -0.01],
    [low[1], y0 - 0.05, out - 0.01],
  )
  f.quad(
    [low[0], y0 - 0.05, out - 0.01],
    [low[1], y0 - 0.05, out - 0.01],
    [low[1], y0 + 0.012, out - 0.01],
    [low[0], y0 + 0.012, out - 0.01],
  )
}
// The free end of such a roof, closed by a pale board.
function verge(f: Form, x: number, y0: number, y1: number) {
  wall(f, 1.08)
  f.at(x, 0, 0, -90, () =>
    f.slab(
      [
        [-0.02, y0 - 0.02],
        [out + 0.02, y0 - 0.06],
        [out + 0.03, y0 + 0.06],
        [-0.02, y1 + 0.04],
      ],
      -0.03,
      0.06,
      [],
      true,
    ),
  )
}
// Square posts of the terrace, a little rounded at the top.
function post(f: Form, x: number, w: number, high: number) {
  wall(f)
  f.box(x, terrace - 0.1, -0.18, w, high - terrace + 0.1, 0.36, 0.03)
}
// The painted rail: three level bars, uprights between the upper two, and a frame that stands
// clear of the posts.
function fence(f: Form, l: number, r: number) {
  const z = -0.14
  f.use('oak', 0x565c58)
  f.board([1, 0, 0], () => {
    for (const [y, h] of [
      [rail - 0.05, 0.065],
      [rail - 0.23, 0.05],
      [terrace + 0.14, 0.055],
    ])
      f.box((l + r) / 2, y, z, r - l, h, 0.055, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + 0.1, r - 0.1]) f.box(x, terrace, z, 0.06, rail - terrace, 0.056, 0.006)
    const n = Math.max(1, Math.round((r - l - 0.2) / 0.62))
    for (let i = 1; i < n; i++)
      f.box(l + 0.1 + (i * (r - l - 0.2)) / n, rail - 0.2, z, 0.06, 0.17, 0.05, 0.005)
  })
}
// The top floor: a low glazed wall under its own tiled eaves, and a plain parapet above.
function upstairs(f: Form) {
  const n = attic.length
  attic.forEach((a, i) => {
    const b = attic[(i + 1) % n]
    facing(f, a, b, (w) => {
      const front = i === 1
      const holes: number[][][] = []
      const open = (l: number, r: number, y0: number, y1: number) => {
        holes.push([
          [l, y0],
          [r, y0],
          [r, y1],
          [l, y1],
        ])
        f.use('plaster', dark)
        f.quad([l, y0, -0.5], [r, y0, -0.5], [r, y1, -0.5], [l, y1, -0.5])
        f.use('oak', 0x6a6c63)
        f.board([0, 1, 0], () => {
          const parts = Math.max(1, Math.round((r - l) / 0.75))
          for (let k = 0; k <= parts; k++)
            f.box(l + 0.03 + (k * (r - l - 0.06)) / parts, y0, -0.12, 0.06, y1 - y0, 0.06, 0.005)
        })
        f.board([1, 0, 0], () => {
          for (const y of [y0, y1 - 0.06]) f.box((l + r) / 2, y, -0.12, r - l, 0.06, 0.06, 0.005)
        })
        f.use('pane', 0x7f8a8c)
        f.quad([l, y0, -0.13], [r, y0, -0.13], [r, y1, -0.13], [l, y1, -0.13])
      }
      if (front) {
        open(3.45, 5.4, terrace + 0.75, 9.36)
        open(1.75, 2.75, terrace + 0.75, 9.36)
        open(0.45, 1.15, terrace + 0.05, 9.36)
      }
      wall(f)
      f.slab(
        [
          [0, terrace - 0.1],
          [w, terrace - 0.1],
          [w, hang + 0.1],
          [0, hang + 0.1],
        ],
        -0.2,
        0.2,
        holes,
      )
      f.quad([0, hang, -0.12], [w, hang, -0.12], [w, top, -0.12], [0, top, -0.12])
      f.box(w / 2, top - 0.05, -0.2, w - 0.2, 0.06, 0.22, 0.01)
      // The tiles turn the corners of the two open sides. The rest is in no photograph.
      const [l, r] = [
        i === 0 ? 0 : out * Math.tan(turnAt(i) / 2),
        out * Math.tan(turnAt((i + 1) % n) / 2),
      ]
      if (i < 3) pent(f, [-l, w + (i === 2 ? 0 : r)], [0, w], hang, skirt)
    })
  })
  f.use('stone', 0x8f897b)
  deck(f, attic, top - 0.4, top - 0.3)
  // A low block over the north corner and the tower over the south one.
  const [a, b] = [attic[1], attic[2]]
  facing(f, a, b, (w) => {
    wall(f)
    f.box(0.62, hang, -0.42, 0.54, 10.74 - hang, 0.5, 0.02)
    tower(f, w - 0.75)
  })
}
const turnAt = (i: number) => {
  const n = attic.length
  const [a, b, c] = [attic[(i + n - 1) % n], attic[i], attic[(i + 1) % n]]
  const [p, q] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(c[1] - b[1], c[0] - b[0])]
  let d = p - q
  while (d < -Math.PI) d += 2 * Math.PI
  while (d > Math.PI) d -= 2 * Math.PI
  return d
}
function tower(f: Form, x: number) {
  const [w, z] = [0.56, -0.44]
  wall(f)
  f.box(x, hang, z, w, 11.3 - hang, w, 0.02)
}

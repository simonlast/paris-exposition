import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { solids as inTheRound, type Draw } from './casePieces.ts'
import plan from './casesPlan.json' with { type: 'json' }
import { made } from './workshop/made.ts'

// The display case in a shop that no photograph records. The case is plain and
// makes no claim. What stands in it is real: pieces of 1919 to 1925, copied by
// tools/storefront/cases_prints.py from museum photographs. Museum, link and
// licence of every piece are in research/sources/bridge.json.
//
// Metres in the frame of the room, x to the viewer's right, z out to the street.
type Vec = [number, number, number]
export type Light = (p: Vec, n: Vec) => number
type Vase = keyof typeof plan.vases
type Plate = keyof typeof plan.plates
type Goblet = 'large' | 'small'
type Solid = keyof typeof inTheRound
export type Piece = {
  kind: Vase | Goblet | Solid
  // From the middle of the case. A block lifts the piece.
  x: number
  z: number
  lift?: number
  turn?: number
}
export type Case = {
  // Of the room, where it is not the usual one.
  floor?: number
  // Middle of the case on the floor.
  x: number
  z: number
  // Turned to the window at the other end of a through room.
  away?: boolean
  width: number
  depth: number
  // Height of the shelf, and of the glass above it.
  height: number
  glass: number
  // Dark felt instead of grey cloth, as silver is shown.
  felt?: boolean
} & ({ pieces: Piece[] } | { plates: Plate[]; slope: number })
// A frame between two posts, for sheets under one mat, or for the relief.
// `height` is the middle of what it shows.
export type Frame = {
  floor?: number
  x: number
  z: number
  away?: boolean
  height: number
  mat: number
  // Shows the same sheets on its back, where a room has a window at each end.
  double?: boolean
} & ({ sheets: Plate[] } | { relief: true })
// Lengths of silk over a rail. `height` is the top of the rail.
export type Rail = {
  floor?: number
  x: number
  z: number
  away?: boolean
  width: number
  height: number
  cloths: Plate[]
}
export type Display = Case | Frame | Rail

type Finish =
  'wood' | 'body' | 'vase' | 'print' | 'crystal' | 'clear' | 'cast' | 'silver' | 'lacquer' | 'card'
const up: Vec = [0, 1, 0]
// Just above the stone sill that runs in under the glass.
export const boards = 0.234

// The two glasses of 1925 belong to one service. Radius against height, read
// off the museum's side views, both in metres.
const goblets = {
  large: {
    height: 0.205,
    foot: 0.0365,
    knop: 0.073,
    bowl: [0.103, 0.107, 0.115, 0.13, 0.148, 0.171, 0.193, 0.2, 0.2045],
    round: [0.0058, 0.0118, 0.0142, 0.0162, 0.0214, 0.0302, 0.0452, 0.0492, 0.0499],
  },
  small: {
    height: 0.183,
    foot: 0.0335,
    knop: 0.0695,
    bowl: [0.0965, 0.1005, 0.107, 0.121, 0.137, 0.156, 0.174, 0.1795, 0.1825],
    round: [0.0055, 0.0098, 0.0118, 0.0142, 0.0185, 0.0258, 0.0372, 0.0405, 0.0408],
  },
}

class Sheet {
  position: number[] = []
  normal: number[] = []
  uv: number[] = []
  color: number[] = []
  index: number[] = []
  // A grid of points. `at` gives place, normal, picture and light.
  grid(
    n: number,
    k: number,
    at: (
      a: number,
      b: number,
    ) => { p: Vec; n: Vec; uv?: [number, number]; e: number; warm?: boolean; tint?: readonly number[] },
  ) {
    const start = this.position.length / 3
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        const v = at(i / n, j / k)
        this.position.push(...v.p)
        this.normal.push(...v.n)
        this.uv.push(...(v.uv ?? [v.p[0], v.p[1] + v.p[2]]))
        // Rag board is ivory, not grey like the cloth.
        const [red, green, blue] = v.tint ?? (v.warm ? [1, 0.97, 0.88] : [1, 1, 1])
        this.color.push(v.e * red, v.e * green, v.e * blue)
        if (!i || !j) continue
        const q = start + j * (n + 1) + i
        const tri = [q - n - 2, q - n - 1, q, q - n - 2, q, q - 1]
        this.index.push(...tri)
      }
    // Wind every triangle to the side its normal points to.
    const P = this.position,
      N = this.normal
    for (let t = this.index.length - n * k * 6; t < this.index.length; t += 3) {
      const [a, b, c] = this.index.slice(t, t + 3).map((i) => i * 3)
      const u = [0, 1, 2].map((d) => P[b + d] - P[a + d]),
        v = [0, 1, 2].map((d) => P[c + d] - P[a + d])
      const facing =
        (u[1] * v[2] - u[2] * v[1]) * (N[a] + N[b] + N[c]) +
        (u[2] * v[0] - u[0] * v[2]) * (N[a + 1] + N[b + 1] + N[c + 1]) +
        (u[0] * v[1] - u[1] * v[0]) * (N[a + 2] + N[b + 2] + N[c + 2])
      if (facing < 0) [this.index[t + 1], this.index[t + 2]] = [this.index[t + 2], this.index[t + 1]]
    }
  }
  geometry(name: string) {
    const g = new T.BufferGeometry()
    g.name = 'Display case · ' + name
    for (const [key, size] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(this[key], size))
    g.setIndex(this.index)
    return g
  }
}

export function buildCase(spec: Display, light: Light) {
  const ground = spec.floor ?? boards
  const sheets: Record<Finish, Sheet> = {
    wood: new Sheet(),
    body: new Sheet(),
    vase: new Sheet(),
    print: new Sheet(),
    crystal: new Sheet(),
    clear: new Sheet(),
    cast: new Sheet(),
    silver: new Sheet(),
    lacquer: new Sheet(),
    card: new Sheet(),
  }
  const s = spec.away ? -1 : 1
  // From the frame of the case into the frame of the room.
  // Turned about while the back of a double frame is laid.
  let way = s
  const place = (p: Vec): Vec => [spec.x + way * p[0], p[1], spec.z + way * p[2]]
  const aim = (n: Vec): Vec => [way * n[0], n[1], way * n[2]]
  const bright = (p: Vec, n: Vec) => light(place(p), aim(n))
  const at = (p: Vec, n: Vec, shade: number, uv?: [number, number]) => ({
    p: place(p),
    n: aim(n),
    uv,
    e: bright([p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02], n) * shade,
  })
  // Light at a small piece, from six samples round it.
  function round(c: Vec, r: number) {
    const six = [0, 1, 2].map((d) =>
      [-1, 1].map((k) => {
        const n: Vec = [0, 0, 0]
        n[d] = k
        return bright([c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], n)
      }),
    )
    return (n: Vec) => n.reduce((sum, a, d) => sum + a * a * six[d][a > 0 ? 1 : 0], 0)
  }
  // Pieces standing on a surface keep some of the room's light off it.
  const feet: { x: number; z: number; r: number; h: number; y: number }[] = []
  function shade(p: Vec, n: Vec) {
    let open = 1
    for (const f of feet) {
      if (n[1] < 0.5 || p[1] > f.y + 0.02) continue
      const d = Math.max(0.004, Math.hypot(p[0] - f.x, p[2] - f.z) - f.r)
      open *= 1 - 0.55 * (1 - d / Math.hypot(d, f.h * 0.3))
      // Glass passes the window's light on to the cloth behind it.
      const back = Math.hypot((p[0] - f.x) / 1.1, p[2] - f.z + f.r + f.h * 0.22) / (f.r * 0.9)
      open *= 1 + 0.42 * Math.exp(-back * back)
    }
    return open
  }
  // Stands and frames are stained darker than the tables.
  const stain = 'sheets' in spec || 'relief' in spec || 'cloths' in spec ? 0.5 : 1
  function box(out: Sheet, low: Vec, high: Vec, step = 0.03, bottom = false, tint?: Vec) {
    for (let d = 0; d < 3; d++)
      for (const k of [-1, 1]) {
        if (d === 1 && k < 0 && !bottom) continue
        const n: Vec = [0, 0, 0]
        n[d] = k
        const [a, b] = [(d + 1) % 3, (d + 2) % 3]
        const cells = (i: number) => Math.min(48, Math.max(1, Math.ceil((high[i] - low[i]) / step)))
        out.grid(cells(a), cells(b), (u, v) => {
          const p: Vec = [0, 0, 0]
          p[d] = k > 0 ? high[d] : low[d]
          p[a] = low[a] + (high[a] - low[a]) * u
          p[b] = low[b] + (high[b] - low[b]) * v
          // The grain runs along the piece.
          const long = high[a] - low[a] > high[b] - low[b]
          const uv: [number, number] = long ? [p[a] / 0.7, p[b] / 0.4] : [p[b] / 0.7, p[a] / 0.4]
          return { ...at(p, n, shade(p, n) * stain, uv), tint }
        })
      }
  }
  // A turned wall, from pairs of height and radius. The picture
  // holds a third of the way round.
  function turned(
    out: Sheet,
    c: Vec,
    line: readonly (readonly number[])[],
    turn: number,
    steps: number,
    row?: number,
    inside = false,
    dim = 1,
  ) {
    const lit = round([c[0], c[1] + line[0][0] * 0.5, c[2]], Math.max(...line.map((l) => l[1])))
    const last = line.length - 1
    const side = inside ? -1 : 1
    const part = (a: number, b: number) => {
      const j = Math.round(b * last)
      const [h, r] = line[j]
      const [h0, r0] = line[Math.max(0, j - 1)],
        [h1, r1] = line[Math.min(last, j + 1)]
      const len = Math.hypot(h0 - h1, r0 - r1) || 1
      const flat = (h0 - h1) / len,
        rise = (r1 - r0) / len
      const t = a * Math.PI * 2 + turn
      const n: Vec = [side * Math.sin(t) * flat, side * rise, side * Math.cos(t) * flat]
      const p: Vec = [c[0] + Math.sin(t) * r, c[1] + h, c[2] + Math.cos(t) * r]
      // The wall darkens a little where it meets the shelf.
      const foot = n[1] < 0 ? 1 - 0.3 * Math.exp(-h / 0.008) : 1 - 0.3 * Math.exp(-h / 0.01)
      const uv: [number, number] = [a * 3, row === undefined ? b : (2 - row - (0.002 + b * 0.996)) / 2]
      return { p: place(p), n: aim(n), uv, e: lit(n) * foot * dim }
    }
    out.grid(steps, last, part)
  }
  const edge: { from: Vec; to: Vec }[] = []
  const solids: { at: Vec; size: Vec }[] = []

  const names = Object.keys(sheets) as Finish[]
  const done = () => ({
    parts: names.filter((k) => sheets[k].index.length).map((k) => [k, sheets[k].geometry(k)] as const),
    edges: edge.map(({ from, to }) => ({ from: place(from), to: place(to) })),
    solids: solids.map(({ at, size }) => ({ at: place(at), size })),
  })
  // Where a point of a sheet lies in the shared picture.
  const inCell = (cell: number[], a: number, b: number): [number, number] => [
    cell[0] + (cell[2] - cell[0]) * a,
    cell[1] + (cell[3] - cell[1]) * b,
  ]
  // Two posts on short feet, with a bar between them near the floor.
  function posts(half: number, top: number) {
    for (const k of [-1, 1]) {
      const cx = k * half
      box(sheets.wood, [cx - 0.015, ground + 0.05, -0.015], [cx + 0.015, top, 0.015], 0.1)
      box(sheets.wood, [cx - 0.019, ground + 0.012, -0.19], [cx + 0.019, ground + 0.05, 0.19], 0.06)
      for (const z of [-0.165, 0.165])
        solids.push({ at: [cx, ground + 0.008, z], size: [0.044, 0.016, 0.044] })
      solids.push({ at: [cx, top + 0.004, 0], size: [0.034, 0.008, 0.034] })
    }
    box(
      sheets.wood,
      [-half + 0.015, ground + 0.2, -0.009],
      [half - 0.015, ground + 0.234, 0.009],
      0.08,
      true,
    )
  }
  if ('sheets' in spec || 'relief' in spec) {
    const { height, mat } = spec
    const cast = 'relief' in spec
    const shown = cast
      ? [{ size: [0.476, 0.451], cell: plan.relief.cell }]
      : spec.sheets.map((name) => plan.plates[name])
    const gap = mat * 0.8
    const inner = shown.reduce((sum, q) => sum + q.size[0], gap * (shown.length - 1))
    const tall = Math.max(...shown.map((q) => q.size[1]))
    const hw = inner / 2 + mat,
      hh = tall / 2 + mat
    const rim = cast ? 0.034 : 0.024
    posts(hw + rim + 0.03, height + hh * 0.72)
    // The moulding: four bars, a step lower towards the picture.
    for (const [from, to] of [
      [
        [-hw - rim, -hh - rim],
        [hw + rim, -hh],
      ],
      [
        [-hw - rim, hh],
        [hw + rim, hh + rim],
      ],
      [
        [-hw - rim, -hh],
        [-hw, hh],
      ],
      [
        [hw, -hh],
        [hw + rim, hh],
      ],
    ] as const) {
      const low: Vec = [from[0], height + from[1], -0.016],
        high: Vec = [to[0], height + to[1], 0.018]
      box(sheets.wood, low, high, 0.06, true)
      const step = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v))
      box(
        sheets.wood,
        [step(low[0], hw + 0.001), height + step(from[1], hh + 0.001), 0],
        [step(high[0], hw + 0.001), height + step(to[1], hh + 0.001), 0.011],
        0.06,
        true,
      )
    }
    for (const k of [-1, 1])
      solids.push({ at: [k * (hw + rim + 0.012), height + hh * 0.5, 0], size: [0.03, 0.016, 0.016] })
    const { double } = spec
    if (!double) {
      // The back is closed with a panel in the wood of the frame, set in a step.
      box(sheets.wood, [-hw, height - hh, -0.013], [hw, height + hh, -0.0095], 0.06, true)
      for (const k of [-1, 1]) {
        box(
          sheets.wood,
          [-hw, height + k * hh - 0.007, -0.0145],
          [hw, height + k * hh + 0.007, -0.0125],
          0.1,
          true,
        )
        box(
          sheets.wood,
          [k * hw - 0.007, height - hh, -0.0145],
          [k * hw + 0.007, height + hh, -0.0125],
          0.1,
          true,
        )
      }
    }
    const show = () => {
      let x = -inner / 2
      const laid = shown.map((q) => {
        const [sw, sh] = q.size
        x += sw + gap
        return { cell: q.cell, sw, sh, x: x - gap - sw / 2 }
      })
      // The rim keeps a little light off the edge of the mat.
      const rimmed = (px: number, py: number) =>
        1 - 0.34 * Math.exp(-Math.min(hw - Math.abs(px), hh - Math.abs(py)) / 0.011)
      const face = 0.0045
      // The mat is cut round every sheet: one strip between, two above and below.
      const paper = cast ? 0.4 : 1.12
      const strip = (x0: number, x1: number, y0: number, y1: number) =>
        sheets.body.grid(
          Math.max(2, Math.ceil((x1 - x0) / 0.012)),
          Math.max(2, Math.ceil((y1 - y0) / 0.012)),
          (a, b) => {
            const px = x0 + (x1 - x0) * a,
              py = y0 + (y1 - y0) * b
            return { ...at([px, height + py, face], [0, 0, 1], paper * rimmed(px, py)), warm: !cast }
          },
        )
      let from = -hw
      for (const q of laid) {
        const l = q.x - q.sw / 2,
          r = q.x + q.sw / 2
        strip(from, l, -hh, hh)
        if (!cast) {
          strip(l, r, q.sh / 2, hh)
          strip(l, r, -hh, -q.sh / 2)
        } else strip(l, r, -hh, hh)
        from = r
      }
      strip(from, hw, -hh, hh)
      for (const q of laid) {
        const l = q.x - q.sw / 2,
          r = q.x + q.sw / 2,
          t = q.sh / 2
        if (cast) {
          // Degas' relief, 2 to 3 cm of bronze standing off the cloth.
          const rise = plan.relief.rise
          const n = rise.length - 1
          const high = (a: number, b: number) => {
            const e = Math.min(1, 14 * Math.min(a, 1 - a, b, 1 - b))
            return face + (0.012 + 0.016 * rise[Math.round(b * n)][Math.round(a * n)]) * e ** 0.5
          }
          const d = 1 / n
          const c = (v: number) => Math.max(0, Math.min(1, v))
          sheets.cast.grid(n, n, (a, b) => {
            const nx = -(high(c(a + d), b) - high(c(a - d), b)) / (2 * d * q.sw),
              ny = (high(a, c(b + d)) - high(a, c(b - d))) / (2 * d * q.sh)
            const len = Math.hypot(nx, ny, 1)
            const p: Vec = [l + q.sw * a, height + t - q.sh * b, high(a, b)]
            return at(p, [nx / len, ny / len, 1 / len], 1, inCell(q.cell, a, b))
          })
          continue
        }
        sheets.print.grid(10, 12, (a, b) => {
          const px = l - 0.001 + (q.sw + 0.002) * a,
            py = t + 0.001 - (q.sh + 0.002) * b
          // The cut of the mat, 2 mm thick, shades the edge of the sheet.
          return at([px, height + py, face - 0.002], [0, 0, 1], 0.84, inCell(q.cell, a, b))
        })
        // The white slant of the cut.
        const cut = 0.0022
        for (const [p0, p1, n] of [
          [
            [l, t],
            [r, t],
            [0, -0.7, 0.7],
          ],
          [
            [l, -t],
            [r, -t],
            [0, 0.7, 0.7],
          ],
          [
            [l, -t],
            [l, t],
            [0.7, 0, 0.7],
          ],
          [
            [r, -t],
            [r, t],
            [-0.7, 0, 0.7],
          ],
        ] as [number[], number[], Vec][])
          sheets.body.grid(8, 1, (a, b) =>
            at(
              [
                p0[0] + (p1[0] - p0[0]) * a + Math.sign(n[0]) * cut * b,
                height + p0[1] + (p1[1] - p0[1]) * a + Math.sign(n[1]) * cut * b,
                face - 0.0019 * b + 0.0001,
              ],
              n,
              n[1] < 0 ? 1.1 : 1.6,
            ),
          )
      }
      // A poster stands without glass.
      if (!cast && mat > 0.04)
        sheets.clear.grid(2, 2, (a, b) => ({
          ...at([(a * 2 - 1) * hw, height + (b * 2 - 1) * hh, 0.0085], [0, 0, 1], 1),
          uv: [0, 0],
        }))
    }
    show()
    if (double) {
      way = -s
      show()
      way = s
    }
    return done()
  }
  if ('cloths' in spec) {
    const { width: w, height, cloths } = spec
    posts(w / 2, height + 0.03)
    // A round rail, turned from the same wood.
    const thick = 0.011
    sheets.wood.grid(20, 16, (a, b) => {
      const t = b * Math.PI * 2
      const n: Vec = [0, Math.cos(t), Math.sin(t)]
      const px = (a - 0.5) * (w - 0.03)
      return at([px, height - thick + n[1] * thick, n[2] * thick], n, stain, [px / 0.7, b * 0.17])
    })
    const sizes = cloths.map((c) => plan.plates[c].size)
    const gap = (w - 0.03 - sizes.reduce((sum, q) => sum + q[0], 0)) / (sizes.length + 1)
    let x = -w / 2 + 0.015 + gap
    cloths.forEach((name, i) => {
      const { size, cell } = plan.plates[name]
      const [cw, long] = size
      const left = x
      x += cw + gap
      // Over the rail: a short end behind, a turn round the wood, and the front.
      const wrap = Math.PI * (thick + 0.0015),
        behind = Math.min(0.1, long * 0.16)
      const phase = 1.7 * i + cw * 9
      const drop = (run: number) => (run < 0 ? -run : Math.max(0, run - wrap))
      // Silk of this weight falls in shallow folds that open below the rail.
      const open = (run: number) => Math.min(1, drop(run) / 0.2)
      const hang = (a: number, b: number): Vec => {
        const run = b * long - behind
        const r = thick + 0.0015
        const down = drop(run)
        const fold =
          open(run) *
          (0.019 * Math.sin((a * cw * 2 * Math.PI) / 0.135 + phase + 0.5 * Math.sin(a * 5 + phase)) +
            0.006 * Math.sin((a * cw * 2 * Math.PI) / 0.071 - phase * 2 + down * 3))
        const px =
          left + cw / 2 + (a - 0.5) * cw * (1 - 0.05 * open(run)) + down * 0.006 * Math.sin(phase)
        if (run < 0) return [px, height - thick - down, -r - Math.max(0, -fold * 0.4)]
        if (run < wrap) {
          const t = (run / wrap - 0.5) * Math.PI
          return [px, height - thick + r * Math.cos(t), r * Math.sin(t)]
        }
        return [px, height - thick - down, r + Math.max(fold + 0.005 * open(run), 0) + fold * 0.3]
      }
      for (const side of [1, -1])
        sheets.print.grid(48, 72, (a, b) => {
          const p = hang(a, b),
            u0 = hang(Math.max(0, a - 0.01), b),
            u1 = hang(Math.min(1, a + 0.01), b),
            v0 = hang(a, Math.max(0, b - 0.005)),
            v1 = hang(a, Math.min(1, b + 0.005))
          const u = u1.map((q, k) => q - u0[k]),
            v = v0.map((q, k) => q - v1[k])
          const n: Vec = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0],
          ]
          const len = Math.hypot(...n) || 1
          const out = n.map((q) => (side * q) / len) as Vec
          const q = p.map((c, k) => c + out[k] * 0.0006) as Vec
          // The hollow of a fold is darker than its crest.
          const deep = side * (p[2] - thick - 0.011) * 21
          const back = side < 0 ? 0.72 : 1
          // The crest of a fold catches the window in a narrow streak, as silk does.
          const sheen = 1 + 0.45 * open(b * long - behind) * Math.exp(-((out[0] / 0.16) ** 2))
          return at(
            q,
            out,
            back * sheen * Math.min(1.15, Math.max(0.42, 0.88 + deep)),
            inCell(cell, a, b),
          )
        })
    })
    return done()
  }
  const { width: w, depth: d, height, glass } = spec

  if ('pieces' in spec) {
    for (const q of spec.pieces) {
      const y = height + (q.lift ?? 0)
      if (q.kind in inTheRound) {
        for (const [x, z, r, h] of inTheRound[q.kind as Solid].feet) {
          const [c, s] = [Math.cos(q.turn ?? 0), Math.sin(q.turn ?? 0)]
          feet.push({ x: q.x + x * c + z * s, z: q.z - x * s + z * c, r, h, y })
        }
        continue
      }
      const tall = q.kind in goblets ? 0.06 : plan.vases[q.kind as Vase].profile[0][0]
      const foot = q.kind in goblets ? 0.03 : plan.vases[q.kind as Vase].profile.at(-1)![1]
      feet.push({ x: q.x, z: q.z, r: foot, h: tall, y })
    }
    // A walnut stand on four legs, a top that overhangs a little, and a grey
    // cloth under the pieces.
    const post = w / 2,
      side = d / 2
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const cx = x * (post - 0.03),
          cz = z * (side - 0.03)
        box(sheets.wood, [cx - 0.02, ground, cz - 0.02], [cx + 0.02, height - 0.12, cz + 0.02], 0.12)
        solids.push({ at: [cx, ground + 0.035, cz], size: [0.045, 0.07, 0.045] })
      }
    box(
      sheets.wood,
      [-post + 0.006, height - 0.12, -side + 0.006],
      [post - 0.006, height - 0.03, side - 0.006],
      0.05,
      true,
    )
    box(
      sheets.wood,
      [-post - 0.012, height - 0.03, -side - 0.012],
      [post + 0.012, height - 0.003, side + 0.012],
      0.05,
      true,
    )
    box(
      sheets.body,
      [-post + 0.014, height - 0.003, -side + 0.014],
      [post - 0.014, height, side - 0.014],
      0.014,
      false,
      spec.felt ? [0.075, 0.1, 0.105] : undefined,
    )
    // The back opens on two hinges. The lock sits in the front rail.
    solids.push({ at: [0, height - 0.075, side - 0.004], size: [0.026, 0.034, 0.004] })
    for (const q of spec.pieces) {
      const lift = q.lift ?? 0
      const c: Vec = [q.x, height + lift, q.z]
      if (q.kind in inTheRound) {
        inTheRound[q.kind as Solid].build(solid(c, q.turn ?? 0, height + lift))
        continue
      }
      if (lift) {
        const r = q.kind in goblets ? 0.05 : 0.115
        box(sheets.body, [q.x - r, height, q.z - r], [q.x + r, height + lift, q.z + r], 0.02)
      }
      if (q.kind === 'large' || q.kind === 'small') goblet(goblets[q.kind], c, q.turn ?? 0)
      else {
        const { profile, row } = plan.vases[q.kind as Vase]
        turned(sheets.vase, c, profile, q.turn ?? 0, 96, row)
        // Over the lip and down inside the neck.
        const [h, r] = profile[0]
        const lip = [
          [h, r],
          [h + 0.0015, r - 0.002],
          [h + 0.0015, r - 0.005],
          [h - 0.001, r - 0.007],
          [h - 0.03, r - 0.008],
          [h - 0.06, r - 0.004],
        ]
        const start = sheets.vase.uv.length
        turned(sheets.vase, c, lip.slice().reverse(), 0, 64, row, false, 0.8)
        // The plain glass of the neck runs on inside.
        for (let i = start + 1; i < sheets.vase.uv.length; i += 2)
          sheets.vase.uv[i] = (2 - row - 0.012) / 2
      }
    }
    pane([-w / 2, height, d / 2], [w, 0, 0], [0, glass, 0], [0, 0, 1])
    pane([-w / 2, height, -d / 2], [w, 0, 0], [0, glass, 0], [0, 0, -1])
    pane([-w / 2, height, -d / 2], [0, 0, d], [0, glass, 0], [-1, 0, 0])
    pane([w / 2, height, -d / 2], [0, 0, d], [0, glass, 0], [1, 0, 0])
    pane([-w / 2, height + glass, -d / 2], [w, 0, 0], [0, 0, d], up)
    for (const y of [height, height + glass]) ring(y, y)
    for (const x of [-w / 2, w / 2])
      for (const z of [-d / 2, d / 2]) edge.push({ from: [x, height, z], to: [x, height + glass, z] })
  } else {
    // A desk on four legs. The bed slopes to the viewer under a sheet of glass.
    const { slope } = spec
    const cos = Math.cos(slope),
      sin = Math.sin(slope)
    const rise = d * Math.tan(slope)
    const tilt: Vec = [0, cos, sin]
    const bed = (x: number, v: number, off = 0): Vec => [
      x,
      height + rise / 2 + v * sin + off * cos,
      -v * cos + off * sin,
    ]
    const sizes = spec.plates.map((p) => plan.plates[p].size)
    const free = w - 0.08 - sizes.reduce((sum, q) => sum + q[0], 0)
    const gap = free / (sizes.length + 1)
    let x = -w / 2 + 0.04 + gap
    const laid = spec.plates.map((name, i) => {
      const [pw, ph] = sizes[i]
      const middle = x + pw / 2
      x += pw + gap
      return { name, pw, ph, x: middle, v: 0, turn: [0.016, -0.026, 0.011, -0.014][i % 4] }
    })
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const cx = x * (w / 2 - 0.028),
          cz = z * (d / 2 - 0.028)
        const top = height + rise / 2 - (cz / d) * rise - 0.09
        box(sheets.wood, [cx - 0.018, ground, cz - 0.018], [cx + 0.018, top, cz + 0.018], 0.12)
      }
    // Four ground round the bed, the side ones cut to the slope.
    const deep = 0.1
    for (const k of [-1, 1]) {
      const top = height + rise / 2 - (k * rise) / 2 + 0.03
      const z = (k * d) / 2
      sheets.wood.grid(24, 4, (a, b) => at([-w / 2 + w * a, top - (deep + 0.03) * b, z], [0, 0, k], 1))
      sheets.wood.grid(24, 4, (a, b) =>
        at([-w / 2 + w * a, top - 0.03 * b, z - k * 0.02], [0, 0, -k], 0.8),
      )
      sheets.wood.grid(16, 4, (a, b) => {
        const cz = -d / 2 + d * a
        const y = height + rise / 2 - (cz / d) * rise + 0.03
        return at([(k * w) / 2, y - (deep + 0.03) * b, cz], [k, 0, 0], 1, [cz / 0.7, y / 0.4])
      })
      sheets.wood.grid(16, 1, (a, b) => {
        const cz = -d / 2 + d * a
        const y = height + rise / 2 - (cz / d) * rise + 0.03
        return at([k * (w / 2 - 0.02), y - 0.03 * b, cz], [-k, 0, 0], 0.8)
      })
    }
    // The top edge of the four ground, level with the glass.
    const cap = (x0: number, x1: number, v0: number, v1: number) =>
      sheets.wood.grid(12, 12, (a, b) =>
        at(bed(x0 + (x1 - x0) * a, v0 + (v1 - v0) * b, 0.0285), tilt, 1),
      )
    const half = d / cos / 2
    for (const k of [-1, 1]) {
      cap(k * (w / 2 - 0.02), (k * w) / 2, -half, half)
      cap(-w / 2 + 0.02, w / 2 - 0.02, k * (half - 0.022), k * half)
    }
    // Underside, so that light does not pass through from below.
    sheets.wood.grid(6, 3, (a, b) =>
      at(bed((a - 0.5) * w, ((b - 0.5) * d) / cos, -0.07), [0, -cos, -sin], 1),
    )
    // The bed, shaded by the rim and under the edge of every sheet.
    const long = d / cos
    sheets.body.grid(110, 44, (a, b) => {
      const px = (a - 0.5) * (w - 0.03),
        v = (b - 0.5) * (long - 0.03)
      const side = Math.min(w / 2 - 0.02 - Math.abs(px), long / 2 - 0.02 - Math.abs(v))
      // A grey cloth, so that the paper stands out.
      let open = 0.8 * (1 - 0.42 * Math.exp(-side / 0.022))
      for (const q of laid) {
        const out = Math.hypot(
          Math.max(0, Math.abs(px - q.x) - q.pw / 2),
          Math.max(0, Math.abs(v - q.v) - q.ph / 2),
        )
        open *= 1 - 0.4 * Math.exp(-out / 0.006)
      }
      return at(bed(px, v), tilt, open)
    })
    for (const q of laid) {
      const { cell } = plan.plates[q.name]
      sheets.print.grid(12, 16, (a, b) => {
        const u = (a - 0.5) * q.pw,
          v = (0.5 - b) * q.ph
        // A loose sheet lies flat in the middle and lifts by a hair at its corners.
        const corner = Math.abs(a - 0.5) ** 3 * Math.abs(b - 0.5) ** 3 * 64
        const off = 0.0012 + 0.0045 * corner * (0.6 + 0.4 * Math.sin(q.x * 40 + a * 3 + b * 5))
        const p = bed(
          q.x + u * Math.cos(q.turn) - v * Math.sin(q.turn),
          q.v + u * Math.sin(q.turn) + v * Math.cos(q.turn),
          off,
        )
        return at(p, tilt, 1, inCell(cell, a, b))
      })
    }
    // Bronze shoes on the legs, and a small lock in the front board.
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        solids.push({
          at: [x * (w / 2 - 0.028), ground + 0.03, z * (d / 2 - 0.028)],
          size: [0.041, 0.06, 0.041],
        })
    solids.push({ at: [0, height + 0.03 - 0.052, d / 2 + 0.001], size: [0.026, 0.034, 0.004] })
    const lid = 0.03
    pane(bed(-w / 2, -long / 2, lid), [w, 0, 0], [0, d * Math.tan(slope), -d], tilt)
    const low = bed(0, -long / 2, lid)[1],
      high = bed(0, long / 2, lid)[1]
    ring(low, high)
  }
  // A piece in the round, placed and lit. Silver mirrors the room in its
  // shader, which needs the height of the cloth below.
  function solid(c: Vec, turn: number, cloth: number): Draw {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const aside = (p: Vec): Vec => [p[0] * cos + p[2] * sin, p[1], p[2] * cos - p[0] * sin]
    const lit = round([c[0], c[1] + 0.1, c[2]], 0.12)
    return (out, n, k, at) =>
      sheets[out].grid(n, k, (a, b) => {
        const q = at(a, b)
        const p = aside(q.p).map((v, i) => v + c[i]) as Vec,
          face = aside(q.n)
        const mirrored = out === 'silver'
        const foot = 1 - 0.35 * Math.exp(-(p[1] - cloth) / 0.012) * (face[1] < 0.5 ? 1 : 0)
        return {
          p: place(p),
          n: aim(face),
          uv: mirrored ? [p[1] - cloth, 0] : q.uv,
          e: (mirrored ? 1 : lit(face) * foot) * (q.shade ?? 1),
          tint: q.tint,
        }
      })
  }
  // One sheet of glass, clear from in front and greener at a slant.
  function pane(from: Vec, u: Vec, v: Vec, n: Vec) {
    sheets.clear.grid(2, 2, (a, b) => {
      const p = from.map((q, c) => q + a * u[c] + b * v[c]) as Vec
      return { ...at(p, n, 1), uv: [0, 0] }
    })
  }
  function ring(front: number, back: number) {
    for (const k of [-1, 1]) {
      const y = k > 0 ? front : back
      edge.push({ from: [-w / 2, y, (k * d) / 2], to: [w / 2, y, (k * d) / 2] })
      edge.push({ from: [(k * w) / 2, front, d / 2], to: [(k * w) / 2, back, -d / 2] })
    }
  }
  function goblet(g: (typeof goblets)['large'], c: Vec, turn: number) {
    const solid = (t: Vec): Vec => {
      const x = t[0] * Math.cos(turn) + t[2] * Math.sin(turn),
        z = t[2] * Math.cos(turn) - t[0] * Math.sin(turn)
      return [c[0] + x, c[1] + t[1], c[2] + z]
    }
    // Foot, rising to the stem in a low cone.
    const f = g.foot
    const foot = [
      [0.0125, 0.0042],
      [0.0085, 0.0046],
      [0.0062, 0.0085],
      [0.0044, f * 0.45],
      [0.0024, f * 0.96],
      [0.0014, f],
      [0.0002, f * 0.985],
    ]
    turned(sheets.crystal, c, foot, turn, 48)
    const bowl = g.bowl.map((h, i) => [h, g.round[i]]).reverse()
    // A finer line through the points that were read.
    const curve = new T.CatmullRomCurve3(
      bowl.map(([h, r]) => new T.Vector3(r, h, 0)),
      false,
      'centripetal',
    )
    const wall = curve.getPoints(36).map((p) => [p.y, p.x])
    turned(sheets.crystal, c, wall, turn, 64)
    turned(
      sheets.crystal,
      c,
      wall.slice(0, 33).map(([h, r]) => [h + 0.0006, r - 0.0011]),
      turn,
      64,
      undefined,
      true,
    )
    // The collar under the bowl.
    const neck = g.bowl[0]
    turned(
      sheets.crystal,
      c,
      [
        [neck + 0.001, 0.0056],
        [neck - 0.001, 0.0044],
        [neck - 0.007, 0.0042],
        [neck - 0.008, 0.0049],
        [neck - 0.009, 0.0038],
      ],
      turn,
      24,
    )
    // Square stem, and round the opening in it three steps of flat bars.
    const slab = (x0: number, x1: number, y0: number, y1: number, deep: number) => {
      for (const [n, u, v, o] of [
        [
          [0, 0, 1],
          [x1 - x0, 0, 0],
          [0, y1 - y0, 0],
          [x0, y0, deep],
        ],
        [
          [0, 0, -1],
          [x1 - x0, 0, 0],
          [0, y1 - y0, 0],
          [x0, y0, -deep],
        ],
        [
          [1, 0, 0],
          [0, 0, 2 * deep],
          [0, y1 - y0, 0],
          [x1, y0, -deep],
        ],
        [
          [-1, 0, 0],
          [0, 0, 2 * deep],
          [0, y1 - y0, 0],
          [x0, y0, -deep],
        ],
        [
          [0, 1, 0],
          [x1 - x0, 0, 0],
          [0, 0, 2 * deep],
          [x0, y1, -deep],
        ],
        [
          [0, -1, 0],
          [x1 - x0, 0, 0],
          [0, 0, 2 * deep],
          [x0, y0, -deep],
        ],
      ] as [Vec, Vec, Vec, Vec][]) {
        const turned = solid(n).map((q, i) => q - c[i]) as Vec
        sheets.crystal.grid(1, 1, (a, b) => {
          const p = solid(o.map((q, i) => q + a * u[i] + b * v[i]) as Vec)
          // Ten marks a flat face, whose edges the finish draws.
          return at(p, turned, 1, [10 + a, b])
        })
      }
    }
    const k = g.height / 0.205,
      y = g.knop
    slab(-0.0038 * k, 0.0038 * k, 0.012, y - 0.0055 * k, 0.0038 * k)
    slab(-0.0038 * k, 0.0038 * k, y + 0.0055 * k, neck - 0.008, 0.0038 * k)
    for (const s of [-1, 1]) {
      const bar = (a: number, b: number, tall: number, deep: number) =>
        slab(
          Math.min(s * a, s * b) * k,
          Math.max(s * a, s * b) * k,
          y - tall * k,
          y + tall * k,
          deep * k,
        )
      bar(0.0031, 0.0072, 0.0152, 0.0034)
      bar(0.0072, 0.0112, 0.0103, 0.003)
    }
  }
  return done()
}

// What stands in each shop, by bay, or by the name of the row's end.
export const shopCases: Record<string, Display> = {
  // Lalique's own glass, from the Cleveland Museum of Art.
  lalique: {
    floor: 0.2,
    x: -0.08,
    z: -0.44,
    width: 1.08,
    depth: 0.44,
    height: 1.24,
    glass: 0.44,
    pieces: [
      { kind: 'perruches', x: -0.32, z: -0.02, turn: 0.35 },
      { kind: 'large', x: 0.0, z: -0.05, turn: 0.25 },
      { kind: 'small', x: 0.105, z: 0.07, turn: -0.3 },
      { kind: 'plumes', x: 0.36, z: -0.02, turn: 1.1 },
    ],
  },
  // Plates of the Gazette du bon ton, from the Rijksmuseum.
  WNStreet3: {
    x: -0.72,
    z: -0.36,
    width: 0.98,
    depth: 0.48,
    height: 1.04,
    glass: 0,
    slope: 0.5,
    plates: ['belvedere', 'infante', 'matin'],
  },
  WNRiver3: {
    x: -0.34,
    z: -0.36,
    width: 1.22,
    depth: 0.46,
    height: 1.0,
    glass: 0,
    slope: 0.5,
    plates: ['cruche', 'empire', 'berger', 'eros'],
  },
  // The Apple Pickers by Degas, which Hébrard's own foundry cast in 1920.
  hebrard: { floor: 0.2, x: 0.04, z: -0.36, height: 1.57, mat: 0.07, relief: true },
  // Furs and coats, from the same magazine.
  blondell: {
    floor: 0.2,
    x: -0.12,
    z: -0.36,
    width: 0.48,
    depth: 0.46,
    height: 1.06,
    glass: 0,
    slope: 0.5,
    plates: ['automne'],
  },
  ENStreet4: {
    x: 0.42,
    z: -0.36,
    width: 0.72,
    depth: 0.47,
    height: 1.03,
    glass: 0,
    slope: 0.5,
    plates: ['tigre', 'fourrures'],
  },
  vergne: {
    floor: 0.2,
    x: 0.1,
    z: -0.36,
    width: 0.46,
    depth: 0.46,
    height: 1.08,
    glass: 0,
    slope: 0.5,
    plates: ['hermine'],
  },
  salf: { floor: 0.2, x: 0.06, z: -0.36, height: 1.55, mat: 0.09, sheets: ['sport', 'hindoustan'] },
  redfern: {
    floor: 0.2,
    x: 1.36,
    z: -0.36,
    width: 0.74,
    depth: 0.46,
    height: 1.02,
    glass: 0,
    slope: 0.5,
    plates: ['rosalinde', 'rubinstein'],
  },
  ENRiver5: {
    x: 0.5,
    z: -0.36,
    width: 0.66,
    depth: 0.47,
    height: 1.01,
    glass: 0,
    slope: 0.5,
    plates: ['toilette', 'graces'],
  },
  // Plates from almanacs, for a publisher of books on the decorative arts.
  ENStreet1: {
    x: -0.36,
    z: -0.36,
    width: 0.92,
    depth: 0.47,
    height: 1.05,
    glass: 0,
    slope: 0.5,
    plates: ['este', 'incantation', 'fleurs'],
  },
  WNRiver4: { x: -0.5, z: -0.36, height: 1.55, mat: 0.11, sheets: ['papillons', 'oiseau'] },
  WSStreet6: { x: 0.3, z: -0.36, height: 1.55, double: true, mat: 0.085, sheets: ['chapeau', 'madras'] },
  // Puiforcat's silver service of 1925, in Minneapolis.
  WNEnd3: {
    floor: 0.2,
    x: 0,
    z: -0.36,
    width: 0.94,
    depth: 0.52,
    height: 1.2,
    glass: 0.36,
    felt: true,
    pieces: [{ kind: 'service', x: 0, z: 0 }],
  },
  // The firm's own cards of nibs, from the school museum of Boulogne-sur-Mer.
  ENStreet2: {
    x: 0,
    z: -0.42,
    width: 0.98,
    depth: 0.46,
    height: 1.14,
    glass: 0.48,
    pieces: [{ kind: 'nibs', x: 0, z: -0.02 }],
  },
  ESRiver1: {
    x: 0.12,
    z: -0.4,
    width: 0.86,
    depth: 0.54,
    height: 1.2,
    glass: 0.4,
    pieces: [{ kind: 'dressing', x: -0.02, z: -0.02 }],
  },
  ESRiver5: {
    x: -0.28,
    z: -0.27,
    width: 0.36,
    depth: 0.32,
    height: 1.3,
    glass: 0.4,
    felt: true,
    pieces: [{ kind: 'shaker', x: 0, z: 0, turn: -0.42 }],
  },
  // Prints for two dealers.
  WNStreet1: {
    x: -0.42,
    z: -0.36,
    height: 1.57,
    double: true,
    mat: 0.11,
    sheets: ['balcon', 'terrasse'],
  },
  WNStreet5: {
    x: 0.34,
    z: -0.36,
    width: 0.74,
    depth: 0.5,
    height: 1.02,
    glass: 0,
    slope: 0.5,
    plates: ['bistro', 'patisserie'],
  },
  WNRiver5: { x: 0.5, z: -0.36, height: 1.55, double: true, mat: 0.09, sheets: ['rochelle', 'royale'] },
  ESRiver2: { x: 0.2, z: -0.36, height: 1.55, mat: 0.09, sheets: ['signac'] },
  // Three photographs by Atget, and a poster that Devambez printed.
  WSStreet5: {
    x: 0.52,
    z: -0.36,
    height: 1.55,
    double: true,
    mat: 0.08,
    sheets: ['sceaux', 'nymphea', 'encelade'],
  },
  WSRiver5: { x: 0.2, z: -0.36, height: 1.53, double: true, mat: 0.03, sheets: ['terre'] },
  // Silks woven in Lyon in 1919.
  WSStreet4: { x: 0.1, z: -0.5, width: 1.46, height: 1.78, cloths: ['plumage', 'volutes', 'coquilles'] },
}

type Built = ReturnType<typeof buildCase>
const built = new Map<string, Built>()
function readyCase(key: string, spec: Display, light: Light): Built {
  const { shapes, rest } = made('case ' + key, () => {
    const { parts, edges, solids } = buildCase(spec, light)
    return {
      shapes: parts.map(([, geometry]) => geometry),
      rest: { finishes: parts.map(([finish]) => finish), edges, solids },
    }
  })
  const { finishes, edges, solids } = rest!
  return { parts: finishes.map((finish, i) => [finish, shapes[i]]), edges, solids }
}
export function displayCase(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  spec: Display,
  room: string,
  light: Light,
) {
  const key = room + JSON.stringify(spec)
  if (!built.has(key)) built.set(key, readyCase(key, spec, light))
  const { parts, edges, solids } = built.get(key)!
  for (const [finish, geometry] of parts)
    put(geometry, m.displayCase[finish], finish === 'body' ? 0xb9b6ad : 0xffffff, 0, 0, 0, 1, 1, 1)
  const metal = 0x8a6d42
  for (const { at, size } of solids) put(cube, m.bronze, metal, ...at, ...size)
  const thin = 'pieces' in spec ? 0.013 : 0.009
  for (const { from, to } of edges) {
    const c = from.map((a, i) => (a + to[i]) / 2)
    const d = from.map((a, i) => to[i] - a)
    const size = Math.hypot(...d)
    const along = Math.abs(d[0]) > 0.5 * size ? 0 : Math.abs(d[1]) > 0.9 * size ? 1 : 2
    const s = [thin, thin, thin]
    s[along] = size + thin
    const lean = along === 2 ? -Math.atan(d[1] / d[2]) : 0
    put(cube, m.bronze, metal, c[0], c[1], c[2], s[0], s[1], s[2], lean)
  }
}

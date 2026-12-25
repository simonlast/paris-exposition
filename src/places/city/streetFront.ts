// The front of a town house, built with real depth: windows set back in the
// wall, balconies, cornices, blinds and doors. streetRow.ts says what stood
// where, and frontMaterial.ts paints it. No imports from three, because the
// city's worker builds these shapes.
import type { Shape } from './paris.ts'

export const Skin = {
  wall: 0,
  trim: 1,
  glass: 2,
  wood: 3,
  louvre: 4,
  cloth: 5,
  zinc: 6,
  slate: 7,
  canopy: 8,
  dark: 9,
  iron: 10,
} as const
type Skin = (typeof Skin)[keyof typeof Skin]
type Point = readonly [x: number, z: number]
// Along the front from its left end as seen from the street, up from the
// pavement, and out towards the street, in metres.
type Spot = readonly [u: number, y: number, out: number]

// What stands before each opening: a white summer blind let down flush (B),
// one propped out from the sill (H), a rounded hood (C), a door (D), shutters
// folded back (S) or closed (L), an iron grille (G), or nothing but the window
// (.). A space leaves the wall whole.
export type Row = {
  sill: number
  head: number
  wide: number
  state: string
  // Where its openings stand, if not in the bays of the house.
  bays?: readonly number[]
  top?: 'arch' | 'lintel' | 'pediment' | 'hood'
  // How far an arch rises. Without it, a half circle.
  rise?: number
  // An iron rail on the sill, or how high it is where it is low.
  rail?: boolean | number
  // Short stone balusters below the sill, in line with the wall.
  balusters?: boolean
  frame?: number
  depth?: number
  // A stone wedged into the head and standing out from it. Its carving is left out.
  key?: boolean
}
export type Balcony = {
  y: number
  from: number
  to: number
  out: number
  stone?: boolean
  bare?: boolean
  // Curved outward, on a swelling base of stone.
  bow?: boolean
  // Where great scrolls carry it. Without them it gets the usual small ones.
  scrolls?: readonly number[]
}
export type Front = {
  from: Point
  to: Point
  eaves: number
  bays: readonly number[]
  rows: readonly Row[]
  // Lighter or darker than the usual limestone, and how much of it is plaster.
  tone?: number
  plaster?: boolean
  // Height of the channelled lower wall.
  rustic?: number
  // Channelled stone elsewhere, such as strips up the corners.
  grooves?: readonly (readonly [from: number, to: number, low: number, high: number])[]
  // Fields of brick between the windows, toothed into the stone beside them.
  brick?: readonly (readonly [from: number, to: number, low: number, high: number])[]
  // Flat fields between the windows, edged with a thin moulding.
  panels?: readonly (readonly [from: number, to: number, low: number, high: number])[]
  // A band may carry blocks like the main cornice.
  bands?: readonly (readonly [y: number, high: number, out: number, blocks?: boolean])[]
  balconies?: readonly Balcony[]
  // Parts of the front that stand forward, from the ground or from so high up.
  forward?: readonly (readonly [from: number, to: number, out: number, low?: number])[]
  pilasters?: readonly (readonly [at: number, wide: number, low: number, high: number])[]
  cornice?: { high: number; out: number; blocks?: boolean }
  parapet?: { high: number; from?: number; to?: number; every?: number; open?: boolean }
  dormers?: {
    at: readonly number[]
    low: number
    high: number
    wide: number
    state: string
    stone?: boolean
  }
  // A last storey set back behind the cornice, with a railing along its edge.
  attic?: { high: number; back: number; wide: number; sill: number; head: number; rail?: boolean }
  // A low terrace of stone before the front, with an iron fence of its own height on its edge.
  terrace?: readonly (readonly [from: number, to: number, high: number, out: number, fence?: number])[]
  // A garden wall stands free, this thick.
  thick?: number
  // A railing of so many metres along the top of such a wall.
  fence?: number
  // Rounded gables that finish the bays below them, above the cornice.
  // A gable may hold a great round window.
  crowns?: readonly (readonly [from: number, to: number, rise: number, glass?: boolean])[]
  canopies?: readonly (readonly [at: number, wide: number, y: number, out?: number])[]
  // How the front turns into its neighbours at either end, so that mouldings
  // meet on the mitre: 1 for a square corner. `past` is how far the neighbour
  // stands forward there. An end without one is closed.
  turns?: readonly [Turn | undefined, Turn | undefined]
}
export type Turn = { lean: number; past: number }

const spread = 1000

const clip = (v: number) => {
  const c = Math.round(v * 100)
  return c > 32767 ? 32767 : c < -32767 ? -32767 : c
}
const apart: readonly [number, number, number, number] = [spread, spread, spread, 0]
const open: readonly [number, number] = [spread, 0]

export class FrontPack {
  // Room for so many corners and triangles. It doubles when it is full.
  private room = 4096
  private points = 0
  private marks = 0
  private position = new Int16Array(this.room * 4)
  private normal = new Int8Array(this.room * 4)
  private run = new Int16Array(this.room * 2)
  private cell = new Int16Array(this.room * 4)
  private lid = new Int16Array(this.room * 4)
  private kind = new Uint8Array(this.room * 4)
  private index = new Uint32Array(this.room * 3)
  private middle: Point
  constructor(middle: Point) {
    this.middle = middle
  }
  private grow() {
    this.room *= 2
    const wider = <A extends Int8Array | Uint8Array | Int16Array | Uint32Array>(old: A): A => {
      const next = new (old.constructor as new (n: number) => A)(old.length * 2)
      next.set(old)
      return next
    }
    this.position = wider(this.position)
    this.normal = wider(this.normal)
    this.run = wider(this.run)
    this.cell = wider(this.cell)
    this.lid = wider(this.lid)
    this.kind = wider(this.kind)
    this.index = wider(this.index)
  }

  // Corners run anticlockwise seen from outside.
  place(at: Placed, skin: Skin, spots: readonly Spot[], more: Partial<Extra> = {}) {
    const [a, b, c] = spots
    const d = spots[3] ?? c
    const [eu, ey, eo] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [fu, fy, fo] = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    let nu = ey * fo - eo * fy,
      ny = eo * fu - eu * fo,
      no = eu * fy - ey * fu
    const l = Math.sqrt(nu * nu + ny * ny + no * no)
    if (l < 1e-6) return
    nu /= l
    ny /= l
    no /= l
    const { tx, tz } = at
    const count = spots.length
    if (this.points + count > this.room) this.grow()
    const first = this.points
    const flat = Math.abs(ny) > 0.7,
      facing = flat || Math.abs(no) > 0.5
    for (let i = 0; i < count; i++) {
      const [u, y, out] = spots[i]
      const p = this.points++
      const four = p * 4
      this.position[four] = Math.round((at.x + tx * u - tz * out - this.middle[0]) * 100)
      this.position[four + 1] = Math.round(y * 100)
      this.position[four + 2] = Math.round((at.z + tz * u + tx * out - this.middle[1]) * 100)
      this.normal[four] = Math.round((tx * nu - tz * no) * 127)
      this.normal[four + 1] = Math.round(ny * 127)
      this.normal[four + 2] = Math.round((tz * nu + tx * no) * 127)
      const run = more.run?.[i]
      this.run[p * 2] = clip(run ? run[0] : facing ? u : out)
      this.run[p * 2 + 1] = clip(run ? run[1] : flat ? out : y)
      const cell = more.cell?.[i] ?? apart
      for (let k = 0; k < 4; k++) this.cell[four + k] = clip(cell[k])
      const lid = more.lid?.[i] ?? open
      this.lid[four] = clip(lid[0])
      this.lid[four + 1] = clip(lid[1])
      this.lid[four + 2] = Math.round(at.angle * 5000)
      this.kind[four] = skin
      this.kind[four + 1] = at.tone
      this.kind[four + 2] = more.id ?? at.id
      this.kind[four + 3] = more.flag ?? 0
    }
    // A face of n corners takes n - 2 triangles, so this has room as long as the corners do.
    for (let i = 2; i < count; i++) {
      this.index[this.marks++] = first
      this.index[this.marks++] = first + i - 1
      this.index[this.marks++] = first + i
    }
  }
  shape(): Shape {
    const n = this.points
    const position = this.position.slice(0, n * 4)
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const v = position[i * 4 + k]
        if (v < low[k]) low[k] = v
        if (v > high[k]) high[k] = v
      }
    return {
      attributes: {
        position: [position, 4],
        normal: [this.normal.slice(0, n * 4), 4, true],
        run: [this.run.slice(0, n * 2), 2],
        cell: [this.cell.slice(0, n * 4), 4],
        lid: [this.lid.slice(0, n * 4), 4],
        kind: [this.kind.slice(0, n * 4), 4],
      },
      index: this.index.slice(0, this.marks),
      low,
      high,
    }
  }
}
type Extra = {
  run: readonly (readonly [number, number])[]
  // Distance to the left jamb, the right jamb and the head of the opening
  // that a point stands in, and how deep it stands.
  cell: readonly (readonly [number, number, number, number])[]
  // Distance below the nearest ledge, and how far that stands out.
  lid: readonly (readonly [number, number])[]
  id: number
  flag: number
}
type Placed = { x: number; z: number; tx: number; tz: number; angle: number; tone: number; id: number }
type Lid = { y: number; from: number; to: number; out: number }
type Hole = { u0: number; u1: number; y0: number; y1: number; row: Row; state: string; id: number }

const mix = (n: number) => {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453
  return v - Math.floor(v)
}

export function raiseFront(pack: FrontPack, iron: FrontPack, front: Front) {
  const { from, to, eaves, bays, rows } = front
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const tx = (to[0] - from[0]) / long,
    tz = (to[1] - from[1]) / long
  const seed = mix(from[0] * 0.37 + from[1])
  const at: Placed = {
    x: from[0],
    z: from[1],
    tx,
    tz,
    angle: Math.atan2(tz, tx),
    tone: Math.min(255, Math.round((front.tone ?? 1) * 100) + (front.plaster ? 128 : 0)),
    id: Math.floor(seed * 255),
  }
  const breaks = (y: number) => (front.forward ?? []).filter(([, , , low]) => y >= (low ?? 0))
  const forward = (u: number, y: number) => breaks(y).find(([a, b]) => u > a && u < b)?.[2] ?? 0
  const cornice = front.cornice ?? { high: 0.55, out: 0.45 }
  const bands = front.bands ?? []
  // The channels end on a whole course, 0.46 m high in frontMaterial.ts.
  const rustic = Math.round((front.rustic ?? 0) / 0.46) * 0.46
  const course = (y: number) => Math.round(y / 0.46) * 0.46
  const grooves = (front.grooves ?? []).map(
    ([a, b, low, high]) => [a, b, course(low), course(high)] as const,
  )
  const brick = (front.brick ?? []).map(
    ([a, b, low, high]) => [a, b, course(low), course(high)] as const,
  )
  // A balcony follows the breaks of the front behind it.
  const balconies = (front.balconies ?? []).flatMap((b) =>
    (b.bow ? [[b.from, b.to]] : stretches(long, breaks(b.y)))
      .map(([p, q]) => ({ ...b, from: Math.max(b.from, p), to: Math.min(b.to, q) }))
      .filter((c) => c.to - c.from > 0.2),
  )

  // A block standing out from the wall. `ends` closes its short sides.
  const block = (
    skin: Skin,
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    o0: number,
    o1: number,
    more: Partial<Extra> & { open?: boolean; upright?: boolean } = {},
  ) => {
    const lid = more.lid ?? undefined
    const given = { ...more, lid }
    pack.place(
      at,
      skin,
      [
        [u0, y0, o1],
        [u1, y0, o1],
        [u1, y1, o1],
        [u0, y1, o1],
      ],
      given,
    )
    // A post between two other stones shows neither its head nor its foot.
    if (!more.upright) {
      pack.place(
        at,
        skin,
        [
          [u0, y1, o1],
          [u1, y1, o1],
          [u1, y1, o0],
          [u0, y1, o0],
        ],
        given,
      )
      pack.place(
        at,
        skin,
        [
          [u0, y0, o0],
          [u1, y0, o0],
          [u1, y0, o1],
          [u0, y0, o1],
        ],
        {
          ...given,
          lid: [0, 0, 0, 0].map(() => [0.02, 0.3] as const),
        },
      )
    }
    if (more.open) return
    pack.place(
      at,
      skin,
      [
        [u1, y0, o1],
        [u1, y0, o0],
        [u1, y1, o0],
        [u1, y1, o1],
      ],
      given,
    )
    pack.place(
      at,
      skin,
      [
        [u0, y0, o0],
        [u0, y0, o1],
        [u0, y1, o1],
        [u0, y1, o0],
      ],
      given,
    )
  }
  // Where a length of ledge begins and ends at each distance from the wall.
  const mitre = (u0: number, u1: number) => {
    const first = u0 < 0.03 ? front.turns?.[0] : undefined,
      last = u1 > long - 0.03 ? front.turns?.[1] : undefined
    return {
      first,
      last,
      start: (o: number) => (first ? -first.lean * (o + first.past) : u0),
      end: (o: number) => (last ? long + last.lean * (o + last.past) : u1),
    }
  }
  // A moulding drawn along the front. Its outline runs upward as [out, y], and
  // `lids` holds the outline's own ledges.
  const mould = (
    outline: readonly (readonly [number, number])[],
    u0: number,
    u1: number,
    base: number,
    low: number,
  ) => {
    const { first, last, start, end } = mitre(u0, u1)
    for (let i = 1; i < outline.length; i++) {
      const [oa, ya] = outline[i - 1],
        [ob, yb] = outline[i]
      // The next step out above a face keeps the sun off it.
      let over: readonly [number, number] = [spread, 0]
      for (let k = i + 1; k < outline.length; k++)
        if (outline[k][0] > ob + 0.02) {
          over = [outline[k][1], outline[k][0] - Math.max(oa, ob)]
          break
        }
      const lid = (y: number): readonly [number, number] =>
        over[1] ? [Math.max(0.01, over[0] - y), over[1]] : over
      pack.place(
        at,
        Skin.trim,
        [
          [start(oa), low + ya, base + oa],
          [end(oa), low + ya, base + oa],
          [end(ob), low + yb, base + ob],
          [start(ob), low + yb, base + ob],
        ],
        { lid: [lid(ya), lid(ya), lid(yb), lid(yb)] },
      )
    }
    const side = (u: number, turn: boolean) => {
      for (let i = 1; i < outline.length; i++) {
        const [oa, ya] = outline[i - 1],
          [ob, yb] = outline[i]
        if (yb - ya < 0.005) continue
        const face: Spot[] = [
          [u, low + ya, base],
          [u, low + ya, base + oa],
          [u, low + yb, base + Math.max(0, ob)],
          [u, low + yb, base],
        ]
        pack.place(at, Skin.trim, turn ? face.reverse() : face)
      }
    }
    if (!first) side(u0, false)
    if (!last) side(u1, true)
  }

  const holes: Hole[] = []
  rows.forEach((row, r) =>
    (row.bays ?? bays).forEach((u, b) => {
      const state = row.state[b] ?? '.'
      if (state === ' ') return
      const wide = row.wide * (state === 'D' && row.sill > 0.3 ? 1.5 : 1)
      const door = state === 'D'
      holes.push({
        u0: u - wide / 2,
        u1: u + wide / 2,
        y0: door ? 0.16 : row.sill,
        y1: door ? Math.max(row.head, 3.05) : row.head,
        row,
        state,
        id: Math.floor(mix(seed * 97 + r * 7.3 + b * 1.9) * 255),
      })
    }),
  )

  const lids: Lid[] = [
    { y: eaves - cornice.high, from: -1, to: long + 1, out: cornice.out },
    ...bands.map(([y, , out]) => ({ y, from: -1, to: long + 1, out })),
    ...balconies.map((b) => ({ y: b.y - 0.2, from: b.from, to: b.to, out: b.out })),
  ]
  for (const h of holes)
    if (h.row.top === 'lintel' || h.row.top === 'pediment' || h.row.top === 'hood')
      lids.push({ y: h.y1 + 0.3, from: h.u0 - 0.35, to: h.u1 + 0.35, out: 0.3 })

  // The wall itself, cut on one common grid so that no two faces meet along
  // half an edge.
  const levels = (values: number[], high: number) =>
    [...new Set([0, high, ...values].filter((v) => v >= 0 && v <= high).map((v) => Math.round(v * 100)))]
      .sort((a, b) => a - b)
      .map((v) => v / 100)
  const us = levels(
    [
      ...holes.flatMap((h) => [h.u0, h.u1]),
      ...lids.flatMap((l) => (l.from > 0 ? [l.from, l.to] : [])),
      ...(front.forward ?? []).flatMap(([a, b]) => [a, b]),
      ...[...grooves, ...brick].flatMap(([a, b]) => [a, b]),
    ],
    long,
  )
  const ys = levels(
    [
      ...holes.flatMap((h) => [h.y0, h.y1]),
      ...lids.map((l) => l.y),
      ...(front.forward ?? []).map(([, , , low]) => low ?? 0),
      ...[...grooves, ...brick].flatMap(([, , low, high]) => [low, high]),
      rustic,
    ],
    eaves,
  )
  const under = (u: number, y: number) => {
    let best: Lid | undefined
    for (const l of lids)
      if (l.y >= y - 0.001 && u > l.from && u < l.to && (!best || l.y < best.y)) best = l
    return best
  }
  for (let i = 1; i < us.length; i++)
    for (let k = 1; k < ys.length; k++) {
      const [u0, u1, y0, y1] = [us[i - 1], us[i], ys[k - 1], ys[k]]
      const u = (u0 + u1) / 2,
        y = (y0 + y1) / 2
      if (holes.some((h) => u > h.u0 && u < h.u1 && y > h.y0 && y < h.y1)) continue
      const inside = ([a, b, low, high]: readonly [number, number, number, number]) =>
        u > a && u < b && y > low && y < high
      const out = forward(u, y)
      const l = under(u, y)
      const lid = (v: number): readonly [number, number] => (l ? [l.y - v, l.out] : [spread, 0])
      pack.place(
        at,
        Skin.wall,
        [
          [u0, y0, out],
          [u1, y0, out],
          [u1, y1, out],
          [u0, y1, out],
        ],
        {
          lid: [lid(y0), lid(y0), lid(y1), lid(y1)],
          flag: brick.some(inside) ? 2 : y1 <= rustic + 0.006 || grooves.some(inside) ? 1 : 0,
        },
      )
    }
  for (const [a, b, out, low = 0] of front.forward ?? []) {
    if (low)
      pack.place(at, Skin.trim, [
        [a, low, 0],
        [b, low, 0],
        [b, low, out],
        [a, low, out],
      ])
    for (const [u, turn] of [
      [a, false],
      [b, true],
    ] as const) {
      const face: Spot[] = [
        [u, low, 0],
        [u, low, out],
        [u, eaves, out],
        [u, eaves, 0],
      ]
      pack.place(at, Skin.wall, turn ? face.reverse() : face)
    }
  }

  // A rail of wrought iron, one flat sheet that the material cuts into bars.
  const rail = (spots: readonly [Spot, Spot], high: number, flag: number) => {
    const [a, b] = spots
    const l = Math.hypot(b[0] - a[0], b[2] - a[2])
    iron.place(at, Skin.iron, [a, b, [b[0], b[1] + high, b[2]], [a[0], a[1] + high, a[2]]], {
      run: [
        [0, 0],
        [l, 0],
        [l, high],
        [0, high],
      ],
      flag,
      cell: [0, 0, 0, 0].map(() => [l, high, 0, 0] as const),
    })
  }

  for (const h of holes) {
    const { u0, u1, y0, y1, row, state, id } = h
    const base = forward((u0 + u1) / 2, (y0 + y1) / 2)
    const wide = u1 - u0,
      deep = row.depth ?? 0.3
    const door = state === 'D'
    const cell = (u: number, y: number, d: number) => [u - u0, u1 - u, y1 - y, d] as const
    const inner = (spots: readonly Spot[], skin: Skin, more: Partial<Extra> = {}) =>
      pack.place(at, skin, spots, { cell: spots.map(([u, y, o]) => cell(u, y, base - o)), ...more })
    const back = base - deep
    const rise = Math.min(row.rise ?? wide / 2, wide / 2)
    const spring = row.top === 'arch' ? y1 - rise : y1
    inner(
      [
        [u0, y0, base],
        [u0, y0, back],
        [u0, spring, back],
        [u0, spring, base],
      ],
      Skin.trim,
    )
    inner(
      [
        [u1, y0, back],
        [u1, y0, base],
        [u1, spring, base],
        [u1, spring, back],
      ],
      Skin.trim,
    )
    inner(
      [
        [u0, y0, base],
        [u1, y0, base],
        [u1, y0, back],
        [u0, y0, back],
      ],
      Skin.trim,
    )
    if (row.top !== 'arch')
      inner(
        [
          [u0, y1, back],
          [u1, y1, back],
          [u1, y1, base],
          [u0, y1, base],
        ],
        Skin.trim,
      )
    else {
      // The corners above a round head, and the curved face inside it.
      const r = (wide * wide) / 8 / rise + rise / 2,
        steps = row.rise ? 6 : wide > 2 ? 24 : 10
      const half = rise < r ? Math.asin(wide / 2 / r) : Math.PI / 2
      const spot = (i: number): [number, number] => {
        const a = half * ((2 * i) / steps - 1)
        return [(u0 + u1) / 2 + r * Math.sin(a), y1 - r + r * Math.cos(a)]
      }
      for (let i = 0; i < steps; i++) {
        const [ua, ya] = spot(i),
          [ub, yb] = spot(i + 1)
        pack.place(at, Skin.wall, [
          [ua, ya, base],
          [ub, yb, base],
          [ub, y1, base],
          [ua, y1, base],
        ])
        inner(
          [
            [ua, ya, back],
            [ub, yb, back],
            [ub, yb, base],
            [ua, ya, base],
          ],
          Skin.trim,
        )
        // A raised ring round the arch.
        const ring = 1 + (row.frame ?? 0.17) / r
        const mid = (u0 + u1) / 2
        const wider = (u: number, y: number): [number, number] => [
          mid + (u - mid) * ring,
          y1 - r + (y - y1 + r) * ring,
        ]
        const [va, wa] = wider(ua, ya),
          [vb, wb] = wider(ub, yb)
        const o = base + 0.055
        pack.place(at, Skin.trim, [
          [ua, ya, o],
          [ub, yb, o],
          [vb, wb, o],
          [va, wa, o],
        ])
        pack.place(at, Skin.trim, [
          [va, wa, o],
          [vb, wb, o],
          [vb, wb, base],
          [va, wa, base],
        ])
        pack.place(at, Skin.trim, [
          [ua, ya, base],
          [ub, yb, base],
          [ub, yb, o],
          [ua, ya, o],
        ])
      }
    }
    // What closes the opening. Its own measures run from the lower left corner.
    pack.place(
      at,
      door ? Skin.wood : Skin.glass,
      [
        [u0, y0, back],
        [u1, y0, back],
        [u1, y1, back],
        [u0, y1, back],
      ],
      {
        run: [
          [0, 0],
          [wide, 0],
          [wide, y1 - y0],
          [0, y1 - y0],
        ],
        cell: [cell(u0, y0, deep), cell(u1, y0, deep), cell(u1, y1, deep), cell(u0, y1, deep)],
        id,
        flag: row.top === 'arch' && !row.rise ? 1 : 0,
      },
    )
    // A raised frame round the opening.
    const frame = row.frame ?? 0.17
    if (frame > 0) {
      const out = base + 0.055
      block(Skin.trim, u0 - frame, u0, y0, spring, base, out, { upright: true })
      block(Skin.trim, u1, u1 + frame, y0, spring, base, out, { upright: true })
      if (row.top !== 'arch') block(Skin.trim, u0 - frame, u1 + frame, y1, y1 + frame, base, out)
    }
    if (row.top === 'lintel' || row.top === 'pediment' || row.top === 'hood') {
      const low = y1 + 0.17
      for (const s of [u0 - 0.17, u1 + 0.01])
        block(Skin.trim, s, s + 0.16, low - 0.42, low + 0.1, base, base + 0.17)
      mould(
        [
          [0.06, 0],
          [0.09, 0.1],
          [0.22, 0.14],
          [0.3, 0.17],
          [0.3, 0.25],
          [0, 0.29],
        ],
        u0 - 0.32,
        u1 + 0.32,
        base,
        low,
      )
      if (row.top !== 'lintel') {
        // A triangle or a round hood standing on the lintel.
        const [a, b, y] = [u0 - 0.32, u1 + 0.32, low + 0.27]
        const rise = row.top === 'pediment' ? 0.55 : 0.6
        const steps = row.top === 'pediment' ? 2 : 10
        const top = (i: number): [number, number] => {
          const t = i / steps
          return [
            a + (b - a) * t,
            y +
              rise *
                (row.top === 'pediment'
                  ? 1 - Math.abs(2 * t - 1)
                  : Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))),
          ]
        }
        for (let i = 0; i < steps; i++) {
          const [ua, ya] = top(i),
            [ub, yb] = top(i + 1)
          const o = base + 0.3
          pack.place(
            at,
            Skin.trim,
            [
              [ua, y - 0.02, base + 0.08],
              [ub, y - 0.02, base + 0.08],
              [ub, yb, base + 0.08],
              [ua, ya, base + 0.08],
            ],
            {
              lid: [0, 1, 2, 3].map((k) => [k < 2 ? rise : 0.05, 0.2] as const),
            },
          )
          pack.place(at, Skin.trim, [
            [ua, ya - 0.02, o],
            [ub, yb - 0.02, o],
            [ub, yb + 0.12, o],
            [ua, ya + 0.12, o],
          ])
          pack.place(at, Skin.trim, [
            [ua, ya + 0.12, o],
            [ub, yb + 0.12, o],
            [ub, yb + 0.14, base],
            [ua, ya + 0.14, base],
          ])
          pack.place(
            at,
            Skin.trim,
            [
              [ua, ya - 0.02, base + 0.05],
              [ub, yb - 0.02, base + 0.05],
              [ub, yb - 0.02, o],
              [ua, ya - 0.02, o],
            ],
            {
              lid: [0, 1, 2, 3].map(() => [0.02, 0.3] as const),
            },
          )
        }
      }
    }
    if (row.key) {
      // Wider at its head, and leaning out a little.
      const mid = (u0 + u1) / 2,
        low = y1 - 0.06,
        high = y1 + 0.5
      const spots: Spot[] = [
        [mid - 0.13, low, base + 0.1],
        [mid + 0.13, low, base + 0.1],
        [mid + 0.2, high, base + 0.2],
        [mid - 0.2, high, base + 0.2],
      ]
      const wall = spots.map(([u, y]): Spot => [u, y, base])
      pack.place(at, Skin.trim, spots)
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4
        pack.place(at, Skin.trim, [spots[n], spots[k], wall[k], wall[n]])
      }
    }
    if (state === 'G') {
      const o = base - 0.08
      rail(
        [
          [u0 + 0.02, y0, o],
          [u1 - 0.02, y0, o],
        ],
        y1 - y0 - 0.03,
        3,
      )
    }
    if (!door && y0 > 0.4) {
      block(Skin.trim, u0 - 0.1, u1 + 0.1, y0 - 0.14, y0, base - 0.02, base + (row.rail ? 0.24 : 0.12))
      const own = balconies.some((b) => Math.abs(b.y - y0) < 0.45 && b.from < u0 && b.to > u1)
      if (row.rail && !own) {
        const o = base + 0.18,
          high = row.rail === true ? 0.92 : row.rail
        rail(
          [
            [u0 - 0.04, y0, o],
            [u1 + 0.04, y0, o],
          ],
          high,
          0,
        )
        rail(
          [
            [u1 + 0.04, y0, o],
            [u1 + 0.04, y0, base],
          ],
          high,
          2,
        )
        rail(
          [
            [u0 - 0.04, y0, base],
            [u0 - 0.04, y0, o],
          ],
          high,
          2,
        )
      }
      if (row.balusters) {
        const foot = y0 - 0.72,
          n = Math.max(3, Math.round(wide / 0.24))
        block(Skin.trim, u0, u1, foot - 0.1, foot, base - 0.02, base + 0.1)
        block(Skin.dark, u0, u1, foot, y0 - 0.14, base, base + 0.005)
        for (let i = 0; i < n; i++) {
          const u = u0 + ((i + 0.5) * wide) / n
          // Slim at the neck, round below it.
          for (const [half, low, high] of [
            [0.07, 0, 0.08],
            [0.085, 0.08, 0.3],
            [0.045, 0.3, 0.5],
            [0.07, 0.5, 0.58],
          ])
            block(
              Skin.trim,
              u - half,
              u + half,
              foot + low,
              foot + high,
              base + 0.005,
              base + 0.03 + half,
            )
        }
      }
    }
    // White cloth let down against the afternoon sun, as nearly every house
    // had it on 24 May 1925.
    const sheet = (spots: readonly Spot[], long: number, more: Partial<Extra> = {}) => {
      const run = [
        [0, long],
        [wide, long],
        [wide, 0],
        [0, 0],
      ] as const
      pack.place(at, Skin.cloth, spots, { run, id, ...more })
      pack.place(at, Skin.cloth, [spots[1], spots[0], spots[3], spots[2]], {
        run: [run[1], run[0], run[3], run[2]],
        id,
        flag: 1,
      })
    }
    const [ua, ub] = [u0 + 0.03, u1 - 0.03]
    if (state === 'B') {
      const low = y0 + (y1 - y0) * (0.02 + 0.1 * mix(id * 3.1))
      sheet(
        [
          [ua, low, base - 0.1],
          [ub, low, base - 0.1],
          [ub, y1 - 0.02, base - 0.12],
          [ua, y1 - 0.02, base - 0.12],
        ],
        y1 - low,
        { cell: [cell(ua, low, 0.1), cell(ub, low, 0.1), cell(ub, y1, 0.12), cell(ua, y1, 0.12)] },
      )
      block(Skin.trim, ua, ub, low - 0.03, low, base - 0.115, base - 0.085)
    } else if (state === 'H') {
      const low = y0 + (y1 - y0) * (0.1 + 0.12 * mix(id * 3.1))
      sheet(
        [
          [ua, low, base + 0.62],
          [ub, low, base + 0.62],
          [ub, y1 - 0.04, base - 0.05],
          [ua, y1 - 0.04, base - 0.05],
        ],
        Math.hypot(y1 - low, 0.67),
      )
      for (const u of [ua, ub])
        block(Skin.dark, u - 0.012, u + 0.012, low - 0.02, low + 0.01, base - 0.2, base + 0.62)
    } else if (state === 'C') {
      // Quarter of a barrel on hoops.
      const steps = 7,
        high = Math.min(1.9, (y1 - y0) * 0.72)
      const spot = (i: number): [number, number] => {
        const a = (i / steps) * (Math.PI / 2)
        return [y1 - high * (1 - Math.cos(a)) * 1, base + 0.75 * Math.sin(a)]
      }
      for (let i = 0; i < steps; i++) {
        const [ya, oa] = spot(i),
          [yb, ob] = spot(i + 1)
        sheet(
          [
            [ua, yb, ob],
            [ub, yb, ob],
            [ub, ya, oa],
            [ua, ya, oa],
          ],
          1,
        )
        for (const [u, turn] of [
          [ua, false],
          [ub, true],
        ] as const) {
          const side: Spot[] = [
            [u, y1 - high, base],
            [u, yb, ob],
            [u, ya, oa],
          ]
          pack.place(at, Skin.cloth, turn ? side.reverse() : side, { id })
          pack.place(at, Skin.cloth, turn ? [...side].reverse() : [...side].reverse(), { id, flag: 1 })
        }
      }
    } else if (state === 'L')
      for (const a of [u0 + 0.01, (u0 + u1) / 2 + 0.01]) {
        const leaf = wide / 2 - 0.02,
          high = spring - y0 - 0.04
        const run = [
          [0, 0],
          [leaf, 0],
          [leaf, high],
          [0, high],
        ] as const
        block(Skin.louvre, a, a + leaf, y0 + 0.04, spring, base - 0.09, base - 0.045, { run })
      }
    else if (state === 'S')
      for (const s of [-1, 1]) {
        const leaf = wide / 2
        const a = s < 0 ? u0 - leaf - 0.02 : u1 + 0.02
        const run = [
          [0, 0],
          [leaf, 0],
          [leaf, y1 - y0],
          [0, y1 - y0],
        ] as const
        block(Skin.louvre, a, a + leaf, y0 + 0.02, y1, base + 0.03, base + 0.075, { run })
      }
  }

  // A string course stops at each opening it meets.
  const clear = (a: number, b: number, y0: number, y1: number) => {
    let left: [number, number][] = [[a, b]]
    for (const h of holes)
      if (h.y0 < y1 && h.y1 > y0)
        left = left.flatMap(([p, q]): [number, number][] => [
          [p, Math.min(q, h.u0 - (h.row.frame ?? 0.17))],
          [Math.max(p, h.u1 + (h.row.frame ?? 0.17)), q],
        ])
    return left.filter(([p, q]) => q - p > 0.05)
  }
  const blocks = (a: number, b: number, o: number, top: number, h: number, w: number) => {
    const n = Math.round((b - a) / 0.62)
    for (let i = 0; i < n; i++) {
      const u = a + ((i + 0.5) * (b - a)) / n
      block(Skin.trim, u - 0.12, u + 0.12, top - h * 0.16, top, o + w * 0.3, o + w * 0.78, {
        lid: [0, 1, 2, 3].map((k) => [k < 2 ? 0.2 : 0.02, w * 0.3] as const),
      })
    }
  }
  for (const [y, high, out, carved] of bands)
    for (const [p, q, o] of stretches(long, breaks(y)))
      for (const [a, b] of clear(p, q, y, y + high)) {
        if (carved) blocks(a, b, o, y + high * 0.54, high, out)
        mould(
          [
            [0, 0],
            [out * 0.5, high * 0.2],
            [out * 0.6, high * 0.45],
            [out, high * 0.55],
            [out, high * 0.85],
            [0, high],
          ],
          a,
          b,
          o,
          y,
        )
      }
  for (const [a, b, low, high] of front.panels ?? []) {
    const o = forward((a + b) / 2, (low + high) / 2)
    const w = 0.07
    for (const [u0, u1, y0, y1] of [
      [a, b, low, low + w],
      [a, b, high - w, high],
      [a, a + w, low + w, high - w],
      [b - w, b, low + w, high - w],
    ])
      block(Skin.trim, u0, u1, y0, y1, o, o + 0.035)
  }
  for (const [u, wide, low, high] of front.pilasters ?? []) {
    const o = forward(u, low)
    block(Skin.trim, u - wide / 2, u + wide / 2, low + 0.3, high - 0.35, o, o + 0.12)
    block(Skin.trim, u - wide / 2 - 0.05, u + wide / 2 + 0.05, low, low + 0.3, o, o + 0.17)
    mould(
      [
        [0.12, 0],
        [0.17, 0.05],
        [0.13, 0.1],
        [0.15, 0.2],
        [0.22, 0.27],
        [0.22, 0.35],
      ],
      u - wide / 2 - 0.02,
      u + wide / 2 + 0.02,
      o,
      high - 0.35,
    )
  }

  for (const b of balconies) {
    const o = forward((b.from + b.to) / 2, b.y)
    if (b.bow) {
      bow(b, o)
      continue
    }
    const turn = mitre(b.from, b.to)
    mould(
      [
        [b.out * 0.86, 0],
        [b.out * 0.9, 0.07],
        [b.out, 0.1],
        [b.out, 0.2],
        [0, 0.21],
      ],
      b.from,
      b.to,
      o,
      b.y - 0.2,
    )
    pack.place(
      at,
      Skin.trim,
      [
        [turn.start(0), b.y - 0.2, o],
        [turn.end(0), b.y - 0.2, o],
        [turn.end(b.out * 0.86), b.y - 0.2, o + b.out * 0.86],
        [turn.start(b.out * 0.86), b.y - 0.2, o + b.out * 0.86],
      ],
      {
        lid: [0, 1, 2, 3].map(() => [0.02, 0.6] as const),
      },
    )
    // Scrolled brackets on the wall either side of each window.
    const great = b.scrolls
    const stand = great
      ? [...great]
      : b.bare
        ? []
        : [...bays.flatMap((u) => [u - 1.02, u + 1.02]), b.from + 0.2, b.to - 0.2]
            .filter((u) => u > b.from + 0.1 && u < b.to - 0.1)
            .sort((p, q) => p - q)
            .filter((u, i, all) => !i || u - all[i - 1] > 0.45)
    for (const u of stand) {
      const deep = b.out * (great ? 0.86 : 0.78),
        half = great ? 0.19 : 0.09
      // A great one curls out at its foot, draws in, and swells again under the slab.
      const side = great
        ? [
            [0, 1.42],
            [0.17, 1.44],
            [0.26, 1.33],
            [0.24, 1.18],
            [0.26, 0.92],
            [deep * 0.42, 0.62],
            [deep * 0.72, 0.5],
            [deep * 0.95, 0.44],
            [deep, 0.28],
            [deep, 0],
          ]
        : [
            [0, 0.62],
            [0.1, 0.6],
            [0.2, 0.42],
            [deep * 0.6, 0.27],
            [deep, 0.16],
            [deep, 0],
          ]
      for (let k = 1; k < side.length; k++) {
        const [oa, da] = side[k - 1],
          [ob, db] = side[k]
        const y = b.y - 0.2
        pack.place(
          at,
          Skin.trim,
          [
            [u - half, y - da, o + oa],
            [u + half, y - da, o + oa],
            [u + half, y - db, o + ob],
            [u - half, y - db, o + ob],
          ],
          {
            lid: [da, da, db, db].map((v) => [v + 0.02, deep] as const),
          },
        )
        for (const s of [-half, half]) {
          const face: Spot[] = [
            [u + s, y - da, o + oa],
            [u + s, y - db, o + ob],
            [u + s, y, o + ob],
            [u + s, y, o + oa],
          ]
          pack.place(at, Skin.trim, s < 0 ? face : face.reverse(), {
            lid: [da, db, 0, 0].map((v) => [v + 0.02, deep] as const),
          })
        }
      }
    }
    if (b.stone) parapet(b.from, b.to, b.y, 0.95, o + b.out - 0.2, 1.8, true)
    else {
      const e = b.out - 0.06
      const [l, r] = [turn.first ? turn.start(e) : b.from + 0.05, turn.last ? turn.end(e) : b.to - 0.05]
      rail(
        [
          [l, b.y, o + e],
          [r, b.y, o + e],
        ],
        1,
        1,
      )
      for (const [p, q] of [
        [r, 0],
        [l, 1],
      ])
        if (!(q ? turn.first : turn.last))
          rail(
            [
              [p, b.y, q ? o : o + e],
              [p, b.y, q ? o + e : o],
            ],
            1,
            1,
          )
    }
  }

  // A balcony that swells out to its middle, over a base that rounds back to the wall.
  function bow(b: Balcony, o: number) {
    const steps = 18
    const edge = (i: number, t = 1): readonly [number, number] => {
      const a = (2 * i) / steps - 1
      const swell = 0.24 + 0.76 * Math.sqrt(1 - a * a)
      return [(b.from + b.to) / 2 + ((b.to - b.from) / 2) * a * (0.7 + 0.3 * t), o + b.out * swell * t]
    }
    const base = [
      [1, -0.17],
      [0.94, -0.24],
      [0.7, -0.42],
      [0.34, -0.62],
      [0, -0.86],
    ]
    for (let i = 0; i < steps; i++) {
      const [p, q] = [edge(i), edge(i + 1)]
      pack.place(at, Skin.trim, [
        [p[0], b.y - 0.17, p[1]],
        [q[0], b.y - 0.17, q[1]],
        [q[0], b.y, q[1]],
        [p[0], b.y, p[1]],
      ])
      pack.place(at, Skin.trim, [
        [p[0], b.y, p[1]],
        [q[0], b.y, q[1]],
        [q[0], b.y, o],
        [p[0], b.y, o],
      ])
      for (let k = 1; k < base.length; k++) {
        const [[ta, ya], [tb, yb]] = [base[k - 1], base[k]]
        const [a, c, d, e] = [edge(i, tb), edge(i + 1, tb), edge(i + 1, ta), edge(i, ta)]
        pack.place(
          at,
          Skin.trim,
          [
            [a[0], b.y + yb, a[1]],
            [c[0], b.y + yb, c[1]],
            [d[0], b.y + ya, d[1]],
            [e[0], b.y + ya, e[1]],
          ],
          { lid: [yb, yb, ya, ya].map((y) => [-y, 0.2] as const) },
        )
      }
      const [l, r] = [edge(i, 0.94), edge(i + 1, 0.94)]
      rail(
        [
          [l[0], b.y, l[1]],
          [r[0], b.y, r[1]],
        ],
        0.95,
        1,
      )
    }
    for (const [u, out, turn] of [
      [edge(0)[0], edge(0, 0.94)[1], false],
      [edge(steps)[0], edge(steps, 0.94)[1], true],
    ] as const) {
      const ends: [Spot, Spot] = [
        [u, b.y, o],
        [u, b.y, out],
      ]
      rail(turn ? [ends[1], ends[0]] : ends, 0.95, 1)
    }
  }

  // A stone parapet with its piers, on balusters where it is open.
  function parapet(
    a: number,
    b: number,
    y: number,
    high: number,
    o: number,
    every: number,
    open: boolean,
  ) {
    const n = Math.max(1, Math.round((b - a) / every))
    block(Skin.trim, a, b, y, y + 0.16, o - 0.02, o + 0.24)
    block(Skin.trim, a, b, y + high - 0.16, y + high, o - 0.03, o + 0.25)
    for (let i = 0; i <= n; i++) {
      const u = a + 0.2 + ((b - a - 0.4) * i) / n
      block(Skin.trim, u - 0.2, u + 0.2, y + 0.16, y + high - 0.16, o, o + 0.22)
      if (i === n) break
      const [c, d] = [u + 0.2, a + 0.2 + ((b - a - 0.4) * (i + 1)) / n - 0.2]
      if (!open) {
        block(Skin.trim, c, d, y + 0.16, y + high - 0.16, o + 0.05, o + 0.17, { open: true })
        continue
      }
      const count = Math.max(1, Math.round((d - c) / 0.24))
      const outline = [
        [0.05, 0],
        [0.05, 0.08],
        [0.075, 0.24],
        [0.035, 0.62],
        [0.055, 0.8],
        [0.055, 1],
      ]
      for (let k = 0; k < count; k++) {
        const m = c + ((k + 0.5) * (d - c)) / count
        for (let q = 1; q < outline.length; q++) {
          const [ra, ta] = outline[q - 1],
            [rb, tb] = outline[q]
          const [ya, yb] = [ta, tb].map((t) => y + 0.16 + t * (high - 0.32))
          const mid = o + 0.11
          for (const [cu, co, du, dv] of [
            [0, 1, 1, 0],
            [1, 0, 0, -1],
            [0, -1, -1, 0],
            [-1, 0, 0, 1],
          ]) {
            const p = (r: number, s: number, yy: number): Spot => [
              m + r * (cu + s * du),
              yy,
              mid + r * (co + s * dv),
            ]
            pack.place(at, Skin.trim, [p(ra, -1, ya), p(ra, 1, ya), p(rb, 1, yb), p(rb, -1, yb)], {
              lid: [ta, ta, tb, tb].map((t) => [(1 - t) * high, 0.1] as const),
            })
          }
        }
      }
    }
  }

  for (const [a, b, high, out, fence] of front.terrace ?? []) {
    if (fence) {
      const [o, y] = [out - 0.2, high + 0.12]
      rail(
        [
          [a, y, o],
          [b, y, o],
        ],
        fence,
        4,
      )
    }
    block(Skin.trim, a, b, 0, high, 0, out)
    block(Skin.trim, a, b, high, high + 0.12, out - 0.4, out + 0.05)
  }
  if (front.thick) {
    const o = -front.thick
    pack.place(at, Skin.wall, [
      [long, 0, o],
      [0, 0, o],
      [0, eaves, o],
      [long, eaves, o],
    ])
    block(Skin.trim, 0, long, eaves - 0.02, eaves + 0.1, o - 0.06, 0.06)
  }

  // The main cornice, with blocks below it on the grander fronts.
  for (const [a, b, o] of stretches(long, breaks(eaves))) {
    const { high: h, out: w } = cornice
    mould(
      [
        [0.03, 0],
        [0.06, h * 0.1],
        [0.06, h * 0.3],
        [w * 0.3, h * 0.42],
        [w * 0.34, h * 0.5],
        [w * 0.84, h * 0.56],
        [w * 0.86, h * 0.76],
        [w, h * 0.94],
        [w, h],
        [-0.2, h + 0.05],
      ],
      a,
      b,
      o,
      eaves - h,
    )
    if (cornice.blocks) blocks(a, b, o, eaves - h * 0.44, h, w)
  }
  if (front.parapet) {
    const p = front.parapet
    parapet(p.from ?? 0, p.to ?? long, eaves + 0.04, p.high, 0.02, p.every ?? 2.6, p.open ?? true)
  }

  if (front.fence) {
    const o = -(front.thick ?? 0) / 2
    rail(
      [
        [0, eaves, o],
        [long, eaves, o],
      ],
      front.fence,
      1,
    )
  }

  for (const [a, b, rise, glazed] of front.crowns ?? []) {
    const o = forward((a + b) / 2, eaves),
      steps = 14,
      far = -2.4
    const base = eaves + 0.04
    const top = (k: number, over: number): readonly [number, number] => {
      const t = (Math.PI * k) / steps
      const half = (b - a) / 2 + over
      return [(a + b) / 2 - half * Math.cos(t), base + (rise + over) * Math.sin(t)]
    }
    for (let k = 0; k < steps; k++) {
      const [u0, y0] = top(k, 0),
        [u1, y1] = top(k + 1, 0),
        [v0, z0] = top(k, 0.32),
        [v1, z1] = top(k + 1, 0.32)
      if (glazed) {
        // Panes set back in a ring of stone.
        const [p0, q0] = top(k, -0.4),
          [p1, q1] = top(k + 1, -0.4)
        const pane: Spot[] = [
          [p0, base, o - 0.05],
          [p1, base, o - 0.05],
          [p1, q1, o - 0.05],
          [p0, q0, o - 0.05],
        ]
        const [left, right, high] = [a + 0.4, b - 0.4, base + rise - 0.4]
        pack.place(at, Skin.glass, pane, {
          run: pane.map(([u, y]) => [u - left, y - base] as const),
          cell: pane.map(([u, y]) => [u - left, right - u, high - y, 0.25] as const),
          flag: 1,
          id: 120,
        })
        pack.place(at, Skin.trim, [
          [p0, q0, o],
          [p1, q1, o],
          [u1, y1, o],
          [u0, y0, o],
        ])
        pack.place(at, Skin.trim, [
          [p0, q0, o - 0.05],
          [p1, q1, o - 0.05],
          [p1, q1, o],
          [p0, q0, o],
        ])
      } else
        pack.place(at, Skin.wall, [
          [u0, base, o],
          [u1, base, o],
          [u1, y1, o],
          [u0, y0, o],
        ])
      // The moulding round it, then its little roof running back into the slope.
      pack.place(at, Skin.trim, [
        [u0, y0, o + 0.3],
        [u1, y1, o + 0.3],
        [v1, z1, o + 0.3],
        [v0, z0, o + 0.3],
      ])
      pack.place(at, Skin.trim, [
        [u1, y1, o],
        [u1, y1, o + 0.3],
        [u0, y0, o + 0.3],
        [u0, y0, o],
      ])
      pack.place(at, Skin.zinc, [
        [v0, z0, o + 0.3],
        [v1, z1, o + 0.3],
        [v1, z1, far],
        [v0, z0, far],
      ])
    }
  }

  for (const [u, wide, y, out = 1.7] of front.canopies ?? []) {
    // A glazed iron canopy over the way in, sloping back to the wall.
    const o = forward(u, y)
    const [a, b] = [u - wide / 2, u + wide / 2]
    const n = Math.round(wide / 0.55)
    const glass: Spot[] = [
      [a, y, o + out],
      [b, y, o + out],
      [b, y + 0.55, o],
      [a, y + 0.55, o],
    ]
    const run = [
      [0, 0],
      [wide, 0],
      [wide, out + 0.1],
      [0, out + 0.1],
    ] as const
    pack.place(at, Skin.canopy, glass, { run })
    pack.place(at, Skin.canopy, [glass[1], glass[0], glass[3], glass[2]], {
      run: [run[1], run[0], run[3], run[2]],
      flag: 1,
    })
    block(Skin.dark, a, b, y - 0.16, y + 0.05, o + out - 0.03, o + out + 0.03)
    for (let i = 0; i <= n; i += n) {
      const s = a + (wide * i) / n
      for (const turn of [false, true]) {
        const side: Spot[] = [
          [s, y - 0.12, o + out],
          [s, y + 0.05, o + out],
          [s, y + 0.6, o],
          [s, y - 0.55, o],
        ]
        pack.place(at, Skin.canopy, turn ? side.reverse() : side, { run, flag: 2 })
      }
    }
  }

  if (front.attic) {
    const { high, back, wide, sill, head, rail: railed } = front.attic
    const top = eaves + high
    pack.place(at, Skin.zinc, [
      [0, eaves + 0.05, -0.18],
      [long, eaves + 0.05, -0.18],
      [long, eaves + 0.05, -back],
      [0, eaves + 0.05, -back],
    ])
    const [low, lintel] = [eaves + sill, eaves + head]
    const lid = (y: number) => [top - y, 0.3] as const
    const wall = (a: number, b: number, y0: number, y1: number) =>
      pack.place(
        at,
        Skin.wall,
        [
          [a, y0, -back],
          [b, y0, -back],
          [b, y1, -back],
          [a, y1, -back],
        ],
        { lid: [lid(y0), lid(y0), lid(y1), lid(y1)] },
      )
    const spans = [0, ...bays.flatMap((u) => [u - wide / 2, u + wide / 2]), long]
    for (let i = 1; i < spans.length; i++) {
      const [a, b] = [spans[i - 1], spans[i]]
      if (b - a < 0.01) continue
      if (i % 2) wall(a, b, eaves, top)
      else {
        wall(a, b, eaves, low)
        wall(a, b, lintel, top)
        const cell = (u: number, y: number) => [u - a, b - u, lintel - y, 0.2] as const
        pack.place(
          at,
          Skin.glass,
          [
            [a, low, -back - 0.2],
            [b, low, -back - 0.2],
            [b, lintel, -back - 0.2],
            [a, lintel, -back - 0.2],
          ],
          {
            run: [
              [0, 0],
              [wide, 0],
              [wide, head - sill],
              [0, head - sill],
            ],
            cell: [cell(a, low), cell(b, low), cell(b, lintel), cell(a, lintel)],
            id: Math.floor(mix(seed * 71 + i * 3.3) * 255),
          },
        )
        for (const [u, turn] of [
          [a, false],
          [b, true],
        ] as const) {
          const face: Spot[] = [
            [u, low, -back],
            [u, low, -back - 0.2],
            [u, lintel, -back - 0.2],
            [u, lintel, -back],
          ]
          pack.place(at, Skin.trim, turn ? face.reverse() : face)
        }
        pack.place(at, Skin.trim, [
          [a, lintel, -back - 0.2],
          [b, lintel, -back - 0.2],
          [b, lintel, -back],
          [a, lintel, -back],
        ])
      }
    }
    // Its own small cornice carries the edge of the roof.
    block(Skin.trim, 0, long, top - 0.2, top, -back, 0.3 - back)
    if (railed)
      rail(
        [
          [0.03, eaves + 0.05, 0.02],
          [long - 0.03, eaves + 0.05, 0.02],
        ],
        0.95,
        1,
      )
  }

  if (front.dormers) {
    const crest = eaves + (front.attic?.high ?? 0)
    const { at: where, low, high, wide, state, stone } = front.dormers
    const behind = front.attic?.back ?? 0
    where.forEach((u, i) => {
      const [a, b, o] = [u - wide / 2, u + wide / 2, -0.32 - behind]
      const [y0, y1] = [crest + low, crest + high]
      const skin = stone ? Skin.trim : Skin.zinc
      const side = stone ? 0.26 : 0.13
      const id = Math.floor(mix(seed * 53 + i * 2.7) * 255)
      block(skin, a - side, a, y0 - 0.3, y1, o - 0.12, o)
      block(skin, b, b + side, y0 - 0.3, y1, o - 0.12, o)
      block(skin, a, b, y0 - 0.3, y0, o - 0.12, o + 0.04)
      const cell = (x: number, y: number) => [x - a, b - x, y1 - y, 0.1] as const
      pack.place(
        at,
        Skin.glass,
        [
          [a, y0, o - 0.1],
          [b, y0, o - 0.1],
          [b, y1, o - 0.1],
          [a, y1, o - 0.1],
        ],
        {
          run: [
            [0, 0],
            [wide, 0],
            [wide, y1 - y0],
            [0, y1 - y0],
          ],
          cell: [cell(a, y0), cell(b, y0), cell(b, y1), cell(a, y1)],
          id,
        },
      )
      if (state[i] === 'B') {
        const run = [
          [0, y1 - y0],
          [wide, y1 - y0],
          [wide, 0],
          [0, 0],
        ] as const
        pack.place(
          at,
          Skin.cloth,
          [
            [a, y0 + 0.08, o - 0.03],
            [b, y0 + 0.08, o - 0.03],
            [b, y1, o - 0.04],
            [a, y1, o - 0.04],
          ],
          { run, id },
        )
      }
      // Cheeks run back into the slope, under a little roof of their own.
      const far = -2.6 - behind
      for (const [s, turn] of [
        [a - side, false],
        [b + side, true],
      ] as const) {
        const face: Spot[] = [
          [s, y0 - 0.3, far],
          [s, y0 - 0.3, o - 0.12],
          [s, y1, o - 0.12],
          [s, y1, far],
        ]
        pack.place(at, Skin.zinc, turn ? face.reverse() : face)
      }
      const [c, d, rise] = [a - side - 0.1, b + side + 0.1, stone ? 0.5 : 0.3]
      const steps = stone ? 2 : 6
      const top = (k: number): [number, number] => {
        const t = k / steps
        return [
          c + (d - c) * t,
          y1 +
            0.1 +
            rise * (stone ? 1 - Math.abs(2 * t - 1) : Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))),
        ]
      }
      for (let k = 0; k < steps; k++) {
        const [ua, ya] = top(k),
          [ub, yb] = top(k + 1)
        pack.place(at, skin, [
          [ua, y1 - 0.02, o + 0.05],
          [ub, y1 - 0.02, o + 0.05],
          [ub, yb, o + 0.05],
          [ua, ya, o + 0.05],
        ])
        pack.place(at, Skin.zinc, [
          [ua, ya, o + 0.08],
          [ub, yb, o + 0.08],
          [ub, yb, far],
          [ua, ya, far],
        ])
      }
      block(skin, c, d, y1 - 0.04, y1 + 0.1, o - 0.12, o + 0.1)
    })
  }
}

// The stretches of a front between its breaks, with how far each stands out.
function stretches(long: number, forward: NonNullable<Front['forward']>): [number, number, number][] {
  const out: [number, number, number][] = []
  let u = 0
  for (const [a, b, o] of [...forward].sort((p, q) => p[0] - q[0])) {
    if (a > u + 0.01) out.push([u, a, 0])
    out.push([a, b, o])
    u = b
  }
  if (u < long - 0.01) out.push([u, long, 0])
  return out
}

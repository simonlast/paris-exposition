import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { made } from './workshop/made.ts'

// A shop whose look no photograph records: bare plaster, a plank floor, the
// daylight that comes in, and one large pane. Nothing in it claims to be 1925.
//
// The light is worked out once per shape of room. The window is the only
// source. Coarse patches of wall, floor and ceiling pass it on twice, and
// every vertex gathers from both.
// Metres in the frame of the shop, x to the viewer's right, z out to the street.
export type Opening = { left: number; right: number; bottom: number; top: number }
export type Room = {
  left: number
  right: number
  floor: number
  ceiling: number
  // To the back wall, or to the middle of a room with a window at each end.
  depth: number
  opening: Opening
  // The window at the other end, in this same frame.
  far?: Opening
  // Depth of the two piers beside the opening, and where the pane stands.
  pier?: number
  pane?: number
}
type Vec = [number, number, number]
type Patch = { at: Vec; out: Vec; area: number; glow: number }

const plaster = 0.74,
  oak = 0.3
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Share of the light leaving one patch that a point facing `n` receives.
function gather(p: Vec, n: Vec, patches: readonly Patch[], glow: (q: Patch) => number) {
  let sum = 0
  for (const q of patches) {
    const d: Vec = [q.at[0] - p[0], q.at[1] - p[1], q.at[2] - p[2]]
    const facing = dot(d, n),
      leaving = -dot(d, q.out)
    if (facing <= 0 || leaving <= 0) continue
    const r = dot(d, d)
    // The added area keeps a patch right beside the point below its true size.
    sum += (glow(q) * q.area * facing * leaving) / (r * (Math.PI * r + q.area))
  }
  return sum
}
function tile(from: Vec, u: Vec, v: Vec, out: Vec, size: number, glow = 0) {
  const w = Math.hypot(...u),
    h = Math.hypot(...v)
  const n = Math.max(1, Math.round(w / size)),
    k = Math.max(1, Math.round(h / size))
  const list: Patch[] = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = (i + 0.5) / n,
        b = (j + 0.5) / k
      const at = from.map((x, c) => x + a * u[c] + b * v[c]) as Vec
      list.push({ at, out, area: (w * h) / (n * k), glow })
    }
  return list
}

function daylight(room: Room) {
  const { left, right, floor, ceiling, opening, far, pier = 0, pane = 0 } = room
  const front = -pier
  const back = far ? pier - 2 * room.depth : -room.depth
  const light = (o: Opening, z: number, out: Vec) =>
    tile([o.left, o.bottom, z], [o.right - o.left, 0, 0], [0, o.top - o.bottom, 0], out, 0.3, 1)
  // Behind the piers the gap between them is the light. In front of them it is the pane.
  const inside = light(opening, front, [0, 0, -1])
  const outside = light(opening, pane, [0, 0, -1])
  if (far) {
    const other = light(far, back, [0, 0, 1])
    inside.push(...other)
    outside.push(...other)
  }
  const w = right - left,
    h = ceiling - floor,
    d = front - back
  const walls = [
    ...tile([left, floor, back], [0, 0, d], [0, h, 0], [1, 0, 0], 0.45),
    ...tile([right, floor, back], [0, 0, d], [0, h, 0], [-1, 0, 0], 0.45),
    ...tile([left, ceiling, back], [w, 0, 0], [0, 0, d], [0, -1, 0], 0.45),
    ...(far ? [] : tile([left, floor, back], [w, 0, 0], [0, h, 0], [0, 0, 1], 0.45)),
  ]
  const boards = tile([left, floor, back], [w, 0, 0], [0, 0, d], [0, 1, 0], 0.45)
  const all = [...walls, ...boards]
  const first = all.map((q) => gather(q.at, q.out, inside, (o) => o.glow))
  const second = all.map((q) => {
    const passed = new Map(all.map((o, i) => [o, first[i] * (i < walls.length ? plaster : oak)]))
    return gather(q.at, q.out, all, (o) => passed.get(o)!)
  })
  // Later bounces repeat the second with a steady loss.
  all.forEach((q, i) => (q.glow = (first[i] + second[i] * 1.9) * (i < walls.length ? plaster : oak)))
  // Just behind the gap its coarse patches stand edge on to the floor, and
  // would leave a dark band. Pass over to the pane before that.
  return (p: Vec, n: Vec) => {
    const from = (list: Patch[]) => gather(p, n, list, (q) => q.glow)
    const deep = T.MathUtils.smoothstep(front - p[2], 0, 2.2)
    const direct =
      deep >= 1
        ? from(inside)
        : deep <= 0
          ? from(outside)
          : T.MathUtils.lerp(from(outside), from(inside), deep)
    return direct + from(all)
  }
}

// Only worked out if something asks.
function lightOf(room: Room) {
  let found: ReturnType<typeof daylight> | undefined
  return (p: Vec, n: Vec) => (found ??= daylight(room))(p, n)
}

function build(room: Room) {
  const { left, right, floor, ceiling, opening, far, pier = 0, pane = 0 } = room
  const light = lightOf(room)
  const back = -room.depth
  const front = -pier
  function sheet() {
    const position: number[] = [],
      normal: number[] = [],
      uv: number[] = [],
      color: number[] = [],
      index: number[] = []
    // A flat panel in a grid fine enough for the light to fall off smoothly.
    // `dim` shades it by the share of the way along `v`.
    function panel(from: Vec, u: Vec, v: Vec, out: Vec, size = 0.22, dim = (_: number) => 1) {
      const w = Math.hypot(...u),
        h = Math.hypot(...v)
      const n = Math.max(1, Math.ceil(w / size)),
        k = Math.max(1, Math.ceil(h / size))
      const start = position.length / 3
      const turn: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const facing = dot(turn, out) > 0
      for (let j = 0; j <= k; j++)
        for (let i = 0; i <= n; i++) {
          const p = from.map((x, c) => x + (i / n) * u[c] + (j / k) * v[c]) as Vec
          position.push(...p)
          normal.push(...out)
          // Metres, along the wall or out from the window.
          if (Math.abs(out[1]) > 0.9) uv.push(p[0], p[2])
          else uv.push(Math.abs(out[0]) > 0.9 ? p[2] : p[0], p[1])
          // Lift the sample off the surface, away from the corner it meets.
          const inner: Vec = [
            T.MathUtils.clamp(p[0], left + 0.02, right - 0.02) + out[0] * 0.01,
            T.MathUtils.clamp(p[1], floor + 0.02, ceiling - 0.02) + out[1] * 0.01,
            Math.max(p[2], back + 0.02) + out[2] * 0.01,
          ]
          const e = light(inner, out) * dim(j / k)
          color.push(e, e, e)
          if (!i || !j) continue
          const q = start + j * (n + 1) + i
          const [a, b, c, d] = [q - n - 2, q - n - 1, q, q - 1]
          index.push(...(facing ? [a, b, c, a, c, d] : [a, c, b, a, d, c]))
        }
    }
    function geometry(name: string) {
      const g = new T.BufferGeometry()
      g.name = 'Empty shop · ' + name
      g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
      g.setIndex(index)
      return g
    }
    return { panel, geometry }
  }
  const walls = sheet(),
    boards = sheet()
  const h = ceiling - floor,
    d = front - back,
    w = right - left
  // The planks darken where they run in under the skirting.
  const edge = 0.11,
    dusk = (b: number) => 1 - 0.42 * (1 - b) ** 2
  const behind = far ? 0 : edge
  boards.panel([left + edge, floor, back + behind], [w - 2 * edge, 0, 0], [0, 0, d - behind], [0, 1, 0])
  boards.panel([left, floor, back], [0, 0, d], [edge, 0, 0], [0, 1, 0], 0.055, dusk)
  boards.panel([right, floor, back], [0, 0, d], [-edge, 0, 0], [0, 1, 0], 0.055, dusk)
  if (behind)
    boards.panel([left + edge, floor, back], [w - 2 * edge, 0, 0], [0, 0, edge], [0, 1, 0], 0.055, dusk)
  // A wall with a picture rail, 1 m or so under the ceiling. The plaster is a
  // little darker over the skirting and in the shade of the rail.
  const high = 2.72
  function wall(from: Vec, along: Vec, out: Vec) {
    const lift = (y: number, off = 0): Vec => [from[0] + out[0] * off, floor + y, from[2] + out[2] * off]
    const up = (a: number, b: number, size?: number, dim?: (b: number) => number) =>
      walls.panel(lift(a), along, [0, b - a, 0], out, size, dim)
    up(0, 0.22, 0.05, (b) => (b < 0.62 ? 0.7 : 1 - 0.3 * ((1 - b) / 0.38) ** 2))
    up(0.22, high - 0.09)
    up(high - 0.09, high, 0.03, (b) => 1 - 0.5 * b * b)
    up(high, h)
    const slope = (y: number, off: number, y1: number, off1: number, dim = 1) => {
      const len = Math.hypot(y1 - y, off1 - off)
      const n: Vec = [(out[0] * (y1 - y)) / len, (off - off1) / len, (out[2] * (y1 - y)) / len]
      walls.panel(
        lift(y, off),
        along,
        [out[0] * (off1 - off), y1 - y, out[2] * (off1 - off)],
        n,
        0.22,
        () => dim,
      )
    }
    slope(high - 0.004, 0, high, 0.014, 0.55)
    slope(high, 0.014, high + 0.026, 0.022, 0.92)
    slope(high + 0.026, 0.022, high + 0.036, 0.022)
    slope(high + 0.036, 0.022, high + 0.0361, 0.0001)
  }
  walls.panel([left, ceiling, back], [w, 0, 0], [0, 0, d], [0, -1, 0])
  for (const [s, side] of [
    [-1, left],
    [1, right],
  ]) {
    wall([side, floor, back], [0, 0, d], [-s, 0, 0])
    // A plain skirting, 14 cm high, with a narrow sloped top.
    const x = side - s * 0.018
    walls.panel([x, floor, back], [0, 0, d], [0, 0.13, 0], [-s, 0, 0], 0.13)
    walls.panel([x, floor + 0.13, back], [0, 0, d], [s * 0.018, 0.012, 0], [-s * 0.55, 0.83, 0], 0.22)
    // The plaster turns into the ceiling through a small cove.
    walls.panel([x, ceiling, back], [0, 0, d], [s * 0.018, -0.05, 0], [-s * 0.94, -0.34, 0], 0.22)
  }
  if (!far) {
    wall([left, floor, back], [w, 0, 0], [0, 0, 1])
    walls.panel([left, floor, back + 0.018], [w, 0, 0], [0, 0.13, 0], [0, 0, 1], 0.13)
    walls.panel([left, floor + 0.13, back + 0.018], [w, 0, 0], [0, 0.012, -0.018], [0, 0.83, 0.55])
    walls.panel([left, ceiling, back + 0.018], [w, 0, 0], [0, -0.05, -0.018], [0, -0.34, 0.94])
  }
  if (pier) {
    // The inner side of the front, seen from the window at the other end.
    if (far) {
      const { left: a, right: b, top } = opening
      walls.panel([left, floor, front - 0.028], [a - left, 0, 0], [0, h, 0], [0, 0, -1])
      walls.panel([b, floor, front - 0.028], [right - b, 0, 0], [0, h, 0], [0, 0, -1])
      if (ceiling - top > 0.05)
        walls.panel([a, top, front - 0.028], [b - a, 0, 0], [0, ceiling - top, 0], [0, 0, -1])
    }
    // Between the piers the plaster runs on to the frame of the window.
    const run = pier + pane - 0.06,
      // Behind the metal edge of the window, whose inner face is level with it.
      deep = run - 0.032,
      span = opening.right - opening.left,
      head = opening.top
    boards.panel([opening.left, floor, front], [span, 0, 0], [0, 0, run], [0, 1, 0])
    // In a through room it starts at the face that the other window sees.
    const start = far ? front - 0.028 : front
    const reach = deep + front - start
    walls.panel([opening.left, head, start], [span, 0, 0], [0, 0, reach], [0, -1, 0])
    walls.panel([opening.left, floor, start], [0, 0, reach], [0, head - floor, 0], [1, 0, 0])
    walls.panel([opening.right, floor, start], [0, 0, reach], [0, head - floor, 0], [-1, 0, 0])
  }
  return { shapes: [walls.geometry('plaster'), boards.geometry('floor')] }
}

const built = new Map<string, { shapes: T.BufferGeometry[]; light: ReturnType<typeof lightOf> }>()
export function emptyRoom(put: Put, m: Finishes, room: Room, paint = 0xfffbf2) {
  const key = JSON.stringify(room)
  if (!built.has(key))
    built.set(key, { ...made('empty shop ' + key, () => build(room)), light: lightOf(room) })
  const {
    shapes: [walls, boards],
    light,
  } = built.get(key)!
  put(walls, m.bareRoom.plaster, paint, 0, 0, 0, 1, 1, 1)
  put(boards, m.bareRoom.floor, 0xffffff, 0, 0, 0, 1, 1, 1)
  // The light at any point of the room, for what stands in it.
  return { key, light }
}

// The bays that stand empty: those with no picture of the shop itself. The
// number is the depth, up to the back of the shop on the other face. A plot
// that is empty on both faces is one room with a window at each end.
const both = 'through'
export const emptyBays: Record<string, number | typeof both> = {
  ENStreet1: both,
  ENRiver1: both,
  ENStreet2: 3.6,
  ENStreet3: 3.6,
  ENStreet4: both,
  ENRiver4: both,
  ENRiver5: 3.6,
  ESRiver1: 1.7,
  ESRiver2: 3.6,
  ESRiver5: 3.6,
  ESStreet6: 3.6,
  WNStreet1: both,
  WNRiver1: both,
  WNStreet3: both,
  WNRiver3: both,
  WNRiver4: 3.6,
  // Both plates of the avenue face show no daylight through this shop.
  WNStreet5: 2.7,
  WNRiver5: 2.7,
  // Up to the back wall of Becker on the avenue.
  WSRiver1: 2.1,
  WSRiver2: 3.1,
  // Up to the back wall of Pleyel's shop on the avenue.
  WSRiver3: 2.1,
  WSStreet4: both,
  WSRiver4: both,
  WSStreet5: both,
  WSRiver5: both,
  WSStreet6: both,
  WSRiver6: both,
}

// Rooms that a plate shows to be dark. The colour itself is inferred.
export const emptyTones: Record<string, number> = { WNStreet5: 0x5a5046 }

// The slim iron edge that holds one large pane in a plain opening.
export function plainFrame(put: Put, m: Finishes, cube: T.BufferGeometry, o: Opening) {
  const iron = 0x38322c
  const w = o.right - o.left,
    h = o.top - o.bottom,
    x = (o.left + o.right) / 2,
    y = (o.bottom + o.top) / 2
  put(cube, m.bronze, iron, x, o.bottom + 0.05, -0.045, w, 0.1, 0.1)
  put(cube, m.bronze, iron, x, o.top - 0.03, -0.045, w, 0.06, 0.1)
  for (const s of [-1, 1]) put(cube, m.bronze, iron, x + s * (w / 2 - 0.025), y, -0.045, 0.05, h, 0.1)
}

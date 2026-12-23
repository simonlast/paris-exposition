import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// A bridge shop whose inside no photograph shows is closed by curtains, drawn
// just behind the glass. That is inferred: heavy plain cloth, nothing on it.
// Metres in the frame of the shop, x to the viewer's right, z out to the street.
export type Opening = { left: number; right: number; bottom: number; top: number }

const linen = 0xa89c86,
  sand = 0x9a8a70,
  olive = 0x7b7660,
  slate = 0x74797a,
  tobacco = 0x76614a,
  plum = 0x6f5753,
  moss = 0x666a58,
  ash = 0x8b8378,
  // Where a plate shows the glass almost black.
  umber = 0x453a31

// The colour of the cloth. Neighbours differ a little. All of it is inferred.
export const closedBays: Record<string, number> = {
  ENStreet1: sand,
  ENStreet2: slate,
  ENStreet3: linen,
  ENStreet4: olive,
  ENRiver1: ash,
  ENRiver4: linen,
  ENRiver5: tobacco,
  ESStreet6: moss,
  ESRiver1: sand,
  ESRiver2: slate,
  ESRiver5: plum,
  WNStreet1: olive,
  WNStreet3: tobacco,
  WNStreet5: umber,
  WNRiver1: linen,
  WNRiver3: slate,
  WNRiver4: ash,
  WNRiver5: sand,
  WSStreet4: ash,
  WSStreet5: umber,
  WSStreet6: tobacco,
  WSRiver1: olive,
  WSRiver2: linen,
  WSRiver3: moss,
  WSRiver4: sand,
  WSRiver5: slate,
  WSRiver6: ash,
}
export const closedEnds = { linen, sand, olive, slate, tobacco, plum, moss, ash, umber }

// Even noise between -1 and 1 that repeats for the same seed.
function chance(i: number, j: number) {
  const v = Math.sin(i * 127.1 + j * 311.7 + 11.3) * 43758.5453
  return 2 * (v - Math.floor(v)) - 1
}
function drift(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = T.MathUtils.smootherstep(x - i, 0, 1),
    v = T.MathUtils.smootherstep(y - j, 0, 1)
  return T.MathUtils.lerp(
    T.MathUtils.lerp(chance(i, j), chance(i + 1, j), u),
    T.MathUtils.lerp(chance(i, j + 1), chance(i + 1, j + 1), u),
    v,
  )
}

const pitch = 0.14,
  hem = 0.09
// One curtain, hung from its left upper corner. `lead` is the side it is
// drawn from: -1 or 1 for a free edge on the left or right, 0 for none. The other edge turns forward by `reach`, to the frame of the window.
function leaf(width: number, height: number, seed: number, lead: number, reach: number) {
  const folds = Math.max(3, Math.round(width / pitch)),
    step = width / folds
  const across = folds * 12,
    down = 18
  const position: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    index: number[] = []
  const depth = (t: number, fall: number) => {
    // Gathered evenly on the rod. Lower down some folds open and others close.
    const free = T.MathUtils.smoothstep(fall, 0, 0.9)
    const own = 0.95 + 0.55 * drift(t * 0.8 + seed * 17, fall * 0.8)
    return T.MathUtils.lerp(0.022, 0.05 * own, 0.35 + 0.65 * free)
  }
  for (let j = 0; j <= down; j++) {
    // Closer rows at the heading and at the hem.
    const b = j / down,
      v = b - (0.6 * Math.sin(2 * Math.PI * b)) / (2 * Math.PI)
    const fall = v * height
    const free = T.MathUtils.smoothstep(fall, 0, 1.4)
    let length = 0,
      px = 0,
      pz = 0
    for (let i = 0; i <= across; i++) {
      const t = (i / across) * folds
      const ends = Math.min(1, t / 1.5, (folds - t) / 1.5)
      // No two folds are as wide, even on the rod. They wander on the way down.
      const wide = 0.24 * ends * drift(t * 0.6 + seed * 13, 40)
      const slip = 0.15 * free * ends * drift(t * 0.7 + seed * 31, fall * 0.55 + seed)
      // Each leans to one side, and some are flat or creased at the front.
      const lean = 0.5 * ends * drift(t * 0.55 + seed * 19, fall * 0.45 + 60)
      const turn = 2 * Math.PI * (t + slip + 0.25)
      const p = turn + lean * Math.sin(turn)
      const crease = 0.26 * drift(t * 0.8 + seed * 23, fall * 0.6 + 80)
      const a = depth(t, fall)
      // Cloth stands out in full round folds with steep sides. It never doubles
      // back: a sharp or hidden spine catches a line of light.
      const round = 0.25 + 0.3 * free
      const edge =
        lead && 0.012 * free * drift(fall * 1.3, seed * 7 + 3) * (lead < 0 ? 1 - i / across : i / across)
      const x = (t + wide) * step + (step * round * Math.sin(2 * p)) / (4 * Math.PI) + (edge || 0)
      // A little slack: the whole fall leans and buckles by a few millimetres.
      const slack = 0.01 * free * drift(t * 0.35 + 5, fall * 1.7 + seed * 3)
      const z =
        -a * (Math.cos(p) - crease * Math.cos(2 * p)) +
        slack +
        0.012 * free * drift(t * 1.6 + seed, fall * 2.3) +
        reach * (1 - T.MathUtils.smootherstep(lead > 0 ? t : folds - t, 0, 0.7)) * +!!lead
      if (i) length += Math.hypot(x - px, z - pz)
      px = x
      pz = z
      // The hem hangs by its own weight and is never quite level.
      const low = v * v * 0.007 * drift(t * 0.45 + seed * 5, 9)
      position.push(x, -fall + low, z)
      uv.push(length, height - fall)
      // Little daylight reaches the bottom of a fold.
      const open = T.MathUtils.clamp((z / a + 1) / 2, 0, 1)
      const shade =
        T.MathUtils.lerp(0.3, 1, open ** 0.8) * T.MathUtils.lerp(0.62, 1, Math.min(1, fall / 0.35))
      color.push(shade, shade, shade)
      if (!i || !j) continue
      const q = j * (across + 1) + i,
        o = q - across - 1
      index.push(o - 1, q - 1, q, o - 1, q, o)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Curtain'
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Nothing on the face of the cloth looks back into the room.
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    const [x, y, z] = [n.getX(i), n.getY(i), Math.max(0.12, n.getZ(i))]
    const size = Math.hypot(x, y, z)
    n.setXYZ(i, x / size, y / size, z / size)
  }
  return g
}

const sewn = new Map<string, T.BufferGeometry>()
// `at` is where the cloth hangs. `parts` divides it where a post of the front
// does. Without them two curtains meet near the middle, one just over the other.
export function curtains(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  o: Opening,
  colour: number,
  { at = -0.2, pane = 0, parts = [] as number[] } = {},
) {
  const w = o.right - o.left,
    h = o.top - o.bottom,
    x = (o.left + o.right) / 2,
    y = (o.bottom + o.top) / 2
  // Sides, sill and head between the glass and the cloth, and a board behind it.
  const back = at - 0.15,
    front = pane - 0.096,
    deep = front - back,
    z = (front + back) / 2
  const lining = 0xbdb19c
  for (const s of [-1, 1]) put(cube, m.stucco, lining, x + s * (w / 2 + 0.01), y, z, 0.016, h, deep)
  put(cube, m.stucco, lining, x, o.top + 0.008, z, w + 0.032, 0.016, deep)
  put(cube, m.stone, 0x8f8474, x, o.bottom - 0.008, z, w + 0.032, 0.016, deep)
  put(cube, m.stone, 0x1b1714, x, y, back - 0.01, w + 0.03, h + 0.03, 0.02)
  // Which pattern of folds, from the place alone, so that it never changes.
  const seed = Math.abs(Math.round((colour % 97) + w * 13 + h * 7)) % 5
  const middle = x + 0.035 * (seed - 2)
  const stops = parts.length ? [o.left, ...parts, o.right] : [o.left, middle, o.right]
  for (let i = 1; i < stops.length; i++) {
    const lap = 0.035,
      a = stops[i - 1] - (i > 1 ? lap : 0.006),
      b = stops[i] + (i < stops.length - 1 ? lap : 0.006)
    const lead = i === 1 ? 1 : i === stops.length - 1 ? -1 : 0
    const width = Math.round((b - a) * 20) / 20,
      height = Math.round((h - 0.015) * 20) / 20
    // Up to the back of the metal frame.
    const reach = Math.round((pane - 0.088 - at + (i % 2 ? 0 : 0.03)) * 100) / 100
    const key = [width, height, seed + i, lead, reach].join()
    if (!sewn.has(key)) sewn.set(key, leaf(width, height, seed + i, lead, reach))
    // The second one hangs 3 cm nearer to the back.
    put(
      sewn.get(key)!,
      m.curtain,
      colour,
      a,
      o.top - 0.002,
      at - (i % 2 ? 0 : 0.03),
      (b - a) / width,
      (h - 0.015) / height,
      1,
    )
  }
}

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

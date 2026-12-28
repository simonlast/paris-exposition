import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { shapesOf } from '../../../loading/workshop/arrivals.ts'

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
  WNStreet3: umber,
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

// The cloth hangs for real: tools/storefront/curtains.mjs let eight curtains fall from
// their rods, of different stuffs, some short of closed or caught up at the foot.
// Each was hung for a leaf 1.5 m wide and 3.4 m high.
const [wide, high] = [1.5, 3.4]
export type Fall = { left: T.BufferGeometry; right: T.BufferGeometry }
export function decodeFalls(data: ArrayBuffer): Fall[] {
  const count = new Uint32Array(data, 0, 1)[0]
  const head = new Uint32Array(data, 4, 2 * count)
  let at = 4 + 8 * count
  return Array.from({ length: count }, (_, k) => {
    const [points, corners] = [head[2 * k], head[2 * k + 1]]
    const place = new Int16Array(data, at, 4 * points)
    const turn = new Int8Array(data, (at += 8 * points), 4 * points)
    const flat = new Uint16Array(data, (at += 4 * points), 2 * points)
    const index = new Uint16Array(data, (at += 4 * points), corners)
    at += Math.ceil(corners / 2) * 4
    // One drawn from the left, and its mirror image from the right.
    const side = (s: number) => {
      const g = new T.BufferGeometry()
      g.name = 'Curtain'
      const [position, normal, color] = [0, 0, 0].map(() => new Float32Array(3 * points))
      for (let i = 0; i < points; i++) {
        position.set(
          [(s * place[4 * i]) / 8192, place[4 * i + 1] / 8192, place[4 * i + 2] / 8192],
          3 * i,
        )
        normal.set([(s * turn[4 * i]) / 127, turn[4 * i + 1] / 127, turn[4 * i + 2] / 127], 3 * i)
        color.fill(place[4 * i + 3] / 32767, 3 * i, 3 * i + 3)
      }
      g.setAttribute('position', new T.BufferAttribute(position, 3))
      g.setAttribute('normal', new T.BufferAttribute(normal, 3))
      g.setAttribute(
        'uv',
        new T.BufferAttribute(
          Float32Array.from(flat, (x) => x / 8192),
          2,
        ),
      )
      g.setAttribute('color', new T.BufferAttribute(color, 3))
      const order = index.slice()
      if (s < 0) for (let i = 0; i < corners; i += 3) [order[i], order[i + 1]] = [order[i + 1], order[i]]
      g.setIndex(new T.BufferAttribute(order, 1))
      return g
    }
    return { left: side(1), right: side(-1) }
  })
}
const readFalls = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Cannot load the curtains')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const falls = decodeFalls(await new Response(stream).arrayBuffer())
  return { shapes: falls.flatMap(({ left, right }) => [left, right]) }
}
export async function loadFalls(url: string): Promise<Fall[]> {
  const { shapes } = await shapesOf('curtains of closed shops', () => readFalls(url))
  return Array.from({ length: shapes.length / 2 }, (_, i) => ({
    left: shapes[2 * i],
    right: shapes[2 * i + 1],
  }))
}

const cloths = Object.values(closedEnds)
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
  // Neighbours have cloth of another colour, and each colour hangs in its own way.
  const kind = Math.max(0, cloths.indexOf(colour))
  const middle = x + 0.03 * ((kind % 5) - 2)
  const stops = parts.length ? [o.left, ...parts, o.right] : [o.left, middle, o.right]
  for (let i = 1; i < stops.length; i++) {
    const right = i > 1 && i === stops.length - 1
    const { [right ? 'right' : 'left']: shape } = m.falls[(3 * kind + 5 * (i - 1)) % m.falls.length]
    // The second one hangs a little nearer to the back, and they meet or nearly.
    put(
      shape,
      m.curtain,
      colour,
      right ? stops[i] : stops[i - 1],
      o.top - 0.002,
      at - (i % 2 ? 0 : 0.02),
      (stops[i] - stops[i - 1]) / wide,
      (h - 0.006) / high,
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

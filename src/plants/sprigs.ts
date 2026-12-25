import * as T from 'three'
import { Kind } from './weave.ts'

// The sprigs of a conifer within a few steps. The plant keeps only the frame of
// each one, 4 corners (`sprig` in weave.ts), because the needles follow from
// it. They grow here when a visitor first comes that close: 25 corners a sprig,
// seven times as much to store, for every conifer in the grounds.
export const pairs = 8
export const sprigged = 3 * pairs + 1
const frame = 4

// Every corner of a sprig: how far along the twig, then across, ahead and up in
// half widths, how its light leans, and its colour. The needles of one side
// share their feet. nearLeaves.ts counts on the order: the feet, then the tips.
const plan: {
  t: number
  across: number
  ahead: number
  lift: number
  lean: number
  warm: number
  blue: number
}[] = []
const add = (t: number, across: number, ahead: number, lift: number, lean: number, light: number) =>
  // The tip of the sprig is the freshest, and its foot is shaded. Colours are
  // stored as square roots.
  plan.push({
    t,
    across,
    ahead,
    lift,
    lean,
    warm: Math.sqrt(0.62 + 0.78 * light),
    blue: Math.sqrt(0.62 + 0.58 * light),
  })
for (let j = 0; j <= pairs; j++) add(j / pairs, 0, 0, 0, 0, (0.35 * j) / pairs)
for (let j = 0; j < pairs; j++) {
  const t = (j + 0.5) / pairs
  for (const hand of [-1, 1]) {
    const out = 1.44 * (1.12 - 0.62 * t * t) * (0.86 + 0.28 * ((j * 0.618 + (hand > 0 ? 0.4 : 0)) % 1))
    add(t, hand * out, 0.85 * out, (j % 2 ? 0.3 : -0.12) * out, 0.6 * hand, 0.35 * t + 0.4)
  }
}
const leaning = 127 / Math.hypot(1, 0.6)

const grown = new WeakMap<T.BufferAttribute, T.BufferGeometry>()
// The same plant with all its needles. Its shells share one copy.
export function needles(g: T.BufferGeometry): T.BufferGeometry {
  const from = g.attributes as Record<string, T.BufferAttribute>
  const known = grown.get(from.position)
  if (known) return known
  const count = from.position.count
  const kind = (i: number) => Math.floor(from.data.getZ(i) * 7.97 + 0.5)
  // What never sways only backs the gaps, and stays as it is.
  const isSprig = (i: number) => kind(i) === Kind.leaf && from.data.array[4 * i + 1] > 0
  // Where every corner of the frame goes. Sprigs are marked by their first.
  const place = new Uint32Array(count),
    sprig = new Uint8Array(count)
  let total = 0,
    sprigs = 0
  for (let i = 0; i < count;) {
    place[i] = total
    if (!isSprig(i)) {
      total++
      i++
      continue
    }
    sprig.fill(1, i, i + frame)
    sprig[i] = 2
    total += sprigged
    i += frame
    sprigs++
  }
  const position = new Float32Array(3 * total),
    normal = new Int8Array(4 * total),
    tone = new Uint8Array(4 * total),
    data = new Uint8Array(4 * total),
    seat = new Int16Array(4 * total)
  const [fromPosition, fromNormal, fromTone, fromData, fromSeat] = [
    'position',
    'normal',
    'tone',
    'data',
    'seat',
  ].map((k) => from[k].array)
  const at = new T.Vector3(),
    side = new T.Vector3(),
    along = new T.Vector3(),
    n = new T.Vector3(),
    tip = new T.Vector3()
  for (let i = 0; i < count; i++) {
    if (sprig[i] === 1) continue
    const to = place[i]
    if (!sprig[i]) {
      for (let k = 0; k < 3; k++) position[3 * to + k] = fromPosition[3 * i + k]
      for (let k = 0; k < 4; k++) {
        normal[4 * to + k] = fromNormal[4 * i + k]
        tone[4 * to + k] = fromTone[4 * i + k]
        data[4 * to + k] = fromData[4 * i + k]
        seat[4 * to + k] = fromSeat[4 * i + k]
      }
      continue
    }
    at.fromArray(fromPosition, 3 * i)
    side.fromArray(fromPosition, 3 * (i + 2)).sub(tip.fromArray(fromPosition, 3 * (i + 1)))
    const w = side.length() / 2
    side.normalize()
    // The tip hangs by 0.16 of the length. Undo that to find the direction.
    tip.fromArray(fromPosition, 3 * (i + 3)).sub(at)
    const l = tip.length() / Math.hypot(1, 0.16)
    tip.normalize()
    along.copy(tip).addScaledVector(n.crossVectors(side, tip), 0.16).normalize()
    n.crossVectors(side, along).normalize()
    for (let k = 0; k < sprigged; k++) {
      const { t, across, ahead, lift, lean, warm, blue } = plan[k]
      const own = to + k,
        x = across * w,
        y = t * l + ahead * w,
        z = lift * w - 0.16 * l * t * t
      position[3 * own] = at.x + x * side.x + y * along.x + z * n.x
      position[3 * own + 1] = at.y + x * side.y + y * along.y + z * n.y
      position[3 * own + 2] = at.z + x * side.z + y * along.z + z * n.z
      const size = lean ? leaning : 127
      normal[4 * own] = (n.x + lean * side.x) * size
      normal[4 * own + 1] = (n.y + lean * side.y) * size
      normal[4 * own + 2] = (n.z + lean * side.z) * size
      tone[4 * own] = Math.min(255, (fromTone[4 * i] + 0.5) * warm)
      tone[4 * own + 1] = Math.min(255, (fromTone[4 * i + 1] + 0.5) * warm)
      tone[4 * own + 2] = Math.min(255, (fromTone[4 * i + 2] + 0.5) * blue)
      tone[4 * own + 3] = 191
      data[4 * own] = fromData[4 * i]
      data[4 * own + 1] = fromData[4 * i + 1]
      data[4 * own + 2] = 32 * Kind.stem
      data[4 * own + 3] = 127
      seat[4 * own] = fromSeat[4 * i]
      seat[4 * own + 1] = fromSeat[4 * i + 1]
      seat[4 * own + 2] = fromSeat[4 * i + 2]
      seat[4 * own + 3] = fromSeat[4 * i + 3]
    }
  }
  // The frame has two triangles, one after the other. The first gives way to
  // the needles.
  const old = g.index!.array
  const index = new Uint32Array(old.length + sprigs * (6 * pairs - 6))
  let end = 0
  for (let k = 0; k < old.length; k += 3) {
    const i = old[k]
    if (!sprig[i]) {
      for (let e = 0; e < 3; e++) index[end++] = place[old[k + e]]
      continue
    }
    const foot = place[i]
    for (let j = 0; j < pairs; j++) {
      const left = foot + pairs + 1 + 2 * j,
        right = left + 1
      index[end++] = foot + j + 1
      index[end++] = foot + j
      index[end++] = left
      index[end++] = foot + j
      index[end++] = foot + j + 1
      index[end++] = right
    }
    k += 3
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  out.setAttribute('tone', new T.BufferAttribute(tone, 4, true))
  out.setAttribute('data', new T.BufferAttribute(data, 4, true))
  out.setAttribute('seat', new T.BufferAttribute(seat, 4, true))
  out.setIndex(new T.BufferAttribute(index, 1))
  out.boundingSphere = g.boundingSphere
  out.name = g.name
  grown.set(from.position, out)
  return out
}

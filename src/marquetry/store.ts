import type * as T from 'three'
import { readPiece, readPieces, type Pieces } from './file.ts'
import { roomIn } from './room.ts'
import { across } from './sheet.ts'

// The room on the card for the vertices of pieces. It has a fixed size however much
// detail there is. A piece comes when a view asks for it and stays until its room is
// needed and nothing has used it for a while. The simplest pieces of a shape never
// leave, so there is always something to draw.

/** Gives the bytes of a body from one place to another, now or later. */
export type Source = (from: number, to: number) => Uint8Array | Promise<Uint8Array>
export type Shape = Pieces & {
  source: Source
  /** Whether the pieces that a step replaces may be drawn. */
  here: Uint8Array
  /** Where the vertices of each piece begin, in fours of texels. */
  place: Int32Array
  /** The corners of each piece, by its own vertices. */
  corner: (Uint16Array | undefined)[]
  /** The step that takes each piece in, or -1 for the simplest. */
  taker: Int32Array
  /** How many cuts and finer steps in use need each step. */
  users: Uint32Array
  /** The room that each step takes. */
  bytes: Float64Array
  /** 0 for a step that is away, 1 on its way, 2 on the card. */
  state: Uint8Array
}
type Inner = Shape & {
  number: number
  // The simpler steps that have to be there before each one, and how many of the
  // finer ones that are there stand on it.
  under: number[][]
  above: Uint32Array
}
const most = 1 << 20
// How many steps may be on their way, so that what is missed most is never behind the rest.
const atOnce = 64
// After so many frames, what still waits is asked for anew, by whoever still misses it.
const patience = 30

/** Which steps are there, whatever the order they come in. */
export function readied(pieces: Pieces, source: Source): Shape {
  const { count, begin, step } = pieces
  const steps = begin.length - 1
  const taker = new Int32Array(count.length).fill(-1)
  for (let s = 0; s < steps; s++) taker.fill(s, begin[s], begin[s + 1])
  const under: number[][] = Array.from({ length: steps }, () => [])
  step.forEach(
    (s, i) => s >= 0 && taker[i] >= 0 && !under[s].includes(taker[i]) && under[s].push(taker[i]),
  )
  const shape: Inner = {
    ...pieces,
    source,
    taker,
    under,
    number: 0,
    here: new Uint8Array(steps),
    state: new Uint8Array(steps),
    above: new Uint32Array(steps),
    bytes: new Float64Array(steps),
    users: new Uint32Array(steps),
    place: new Int32Array(count.length).fill(-1),
    corner: new Array(count.length),
  }
  return shape
}
/**
 * A step has come. It is only taken once the simpler steps beside it can be taken
 * too, or pieces would overlap. Then those that waited for it may follow.
 */
export function open(shape: Shape, s: number, came = true, tell?: Reader['turned']) {
  const { here, state, under, above, begin, step } = shape as Inner
  if (came) state[s] = 2
  if (here[s] || state[s] !== 2 || !under[s].every((u) => here[u])) return
  here[s] = 1
  tell?.(shape, s)
  for (const u of under[s]) above[u]++
  for (let i = begin[s]; i < begin[s + 1]; i++) if (step[i] >= 0) open(shape, step[i], false, tell)
}
/** A step goes. Nothing finer may stand on it. */
export function close(shape: Shape, s: number) {
  const { here, state, under, above } = shape as Inner
  state[s] = 0
  if (!here[s]) return
  here[s] = 0
  for (const u of under[s]) above[u]--
}

/** Someone on the card who takes pieces from the store by itself. */
export type Reader = {
  /** Where a piece is, or that it left. */
  moved(shape: Shape, piece: number): void
  /** Whether what a step replaces may be drawn, is on its way or is away. */
  turned(shape: Shape, step: number): void
  /** Whether a step was in use a moment ago. */
  uses(shape: Shape, step: number): boolean
  /** Goes up whenever it knows anew what is in use. */
  heard(): number
}
/**
 * `bytes` is the most room it takes on the card. With `corners`, those of a piece
 * follow its vertices, two in every word, for a card that makes its own lists.
 */
export function storeOf(
  renderer: T.WebGLRenderer,
  unit: number,
  bytes = 512 * 2 ** 20,
  corners = false,
) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const line = 16 * across
  const limit = Math.max(16, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Math.floor(bytes / line)))
  let texture: WebGLTexture | undefined
  const bind = (which = texture!) => {
    // Three only goes to the unit if something else is bound there.
    renderer.state.activeTexture(gl.TEXTURE0 + unit)
    renderer.state.bindTexture(gl.TEXTURE_2D, which, gl.TEXTURE0 + unit)
  }
  let rows = 0
  const room = roomIn(limit)
  const shapes: Inner[] = []
  // Steps that nothing uses, the longest unused first.
  const idle = new Set<number>()
  // Steps that came before what stands beside them.
  const early = new Set<number>()
  const texelsOf = ({ vertices, stride, count }: Shape, i: number) =>
    (vertices[i] * stride) / 16 + (corners ? Math.ceil(count[i] / 8) : 0)
  let asked: { shape: Inner; step: number; by: number; call: number }[] = []
  let came: { shape: Inner; step: number; by: number; bytes: Uint8Array }[] = []
  const store = {
    unit,
    bind: () => bind(),
    texture: () => texture!,
    reader: undefined as Reader | undefined,
    /** Bytes that the reader has in use. */
    read: 0,
    /** Goes up whenever something comes, so that cuts which missed it look again. */
    version: 0,
    /** Bytes in use, and bytes sent so far. */
    used: 0,
    sent: 0,
    add,
    ask,
    use,
    leave,
    load,
    /**
     * How many times coarser everything has to be, as what is in view does not fit.
     * That is better than a view where some of it is far too coarse.
     */
    strain: 1,
    /** Whether something had to wait for room. */
    full: () => starved,
    /** Whether there is little room left, so that only what is in view should come. */
    crowded: () => needed + store.read > 0.6 * line * limit || store.used > 0.85 * line * limit,
    /** Whether anything asked for has not come. */
    waits: () => asked.length + came.length + away > 0,
  }
  let calls = 0,
    strained = 0
  let away = 0,
    starved = false,
    // What the reader had told when there was no room.
    fullAt = -1,
    // Bytes of what cuts use now, and of the simplest pieces.
    needed = 0

  function resize(to: number) {
    const next = gl.createTexture()!
    bind(next)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, across, to)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
    const old = texture
    if (old) {
      const frame = gl.createFramebuffer()
      const last = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0)
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, across, rows)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, last)
      gl.deleteFramebuffer(frame)
    }
    if (old) gl.deleteTexture(old)
    texture = next
    rows = to
  }
  function give(shape: Inner, i: number) {
    const texels = texelsOf(shape, i)
    room.give(4 * shape.place[i], texels)
    store.used -= 16 * room.size(texels)
    shape.place[i] = -1
    shape.corner[i] = undefined
    store.reader?.moved(shape, i)
  }
  const nameOf = (shape: Inner, s: number) => shape.number * most + s
  function drop(name: number) {
    const shape = shapes[Math.floor(name / most)],
      s = name % most
    idle.delete(name)
    early.delete(name)
    close(shape, s)
    store.reader?.turned(shape, s)
    for (let i = shape.begin[s]; i < shape.begin[s + 1]; i++) give(shape, i)
  }
  // The step that has been of no use the longest. What the card has in use is only known
  // every few frames, so what can go is gathered once for each time it tells.
  let going: number[] = [],
    heard = -1
  function oldest() {
    const { reader } = store
    if (!reader) {
      for (const name of idle) if (!shapes[Math.floor(name / most)].above[name % most]) return name
      return
    }
    if (reader.heard() !== heard) {
      heard = reader.heard()
      going = []
      for (const name of [...idle]) {
        const shape = shapes[Math.floor(name / most)],
          s = name % most
        if (reader.uses(shape, s)) {
          // It goes to the end.
          idle.delete(name)
          idle.add(name)
        } else going.push(name)
      }
      going.reverse()
    }
    while (going.length) {
      const name = going.pop()!
      if (idle.has(name) && !shapes[Math.floor(name / most)].above[name % most]) return name
    }
  }
  // Nothing uses a step any more. What stands on it is idle already, so it also goes
  // before it.
  function rest(shape: Inner, s: number) {
    idle.add(nameOf(shape, s))
    // There is room again for what had to wait.
    if (starved) store.version++
    starved = false
  }
  function hold(shape: Inner, s: number) {
    if (shape.users[s]++) return
    idle.delete(nameOf(shape, s))
    needed += shape.bytes[s]
    for (const u of shape.under[s]) hold(shape, u)
  }
  function letGo(shape: Inner, s: number) {
    if (--shape.users[s]) return
    needed -= shape.bytes[s]
    rest(shape, s)
    for (const u of shape.under[s]) letGo(shape, u)
  }
  // Whether there was room for it.
  function put(shape: Inner, i: number, body: Uint8Array, skip: number) {
    const { corner, rows: list } = readPiece(shape, i, body, skip)
    const texels = texelsOf(shape, i)
    let at = room.take(texels)
    while (at === undefined) {
      const name = oldest()
      if (name === undefined) return false
      drop(name)
      at = room.take(texels)
    }
    while (room.rows() > rows) resize(Math.min(limit, 2 * rows))
    const data = new Uint32Array(corners ? 4 * texels : list.length / 4)
    data.set(new Uint32Array(list.buffer))
    if (corners) new Uint16Array(data.buffer).set(corner, list.length / 2)
    const { state } = renderer
    bind()
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    const send = (from: number, width: number, height: number) =>
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        (at + from) % across,
        Math.floor((at + from) / across),
        width,
        height,
        gl.RGBA_INTEGER,
        gl.UNSIGNED_INT,
        data,
        4 * from,
      )
    const full = texels > across ? Math.floor(texels / across) : 0
    if (full) send(0, across, full)
    if (texels > full * across) send(full * across, texels - full * across, 1)
    shape.place[i] = at / 4
    // A reader finds them on the card.
    if (!store.reader) shape.corner[i] = corner
    store.reader?.moved(shape, i)
    store.used += 16 * room.size(texels)
    store.sent += data.byteLength
    return true
  }
  function land(shape: Inner, s: number, body: Uint8Array) {
    const [from, to] = [shape.begin[s], shape.begin[s + 1]]
    for (let i = from; i < to; i++)
      if (!put(shape, i, body, shape.at[from])) {
        // No room. Give back what went before, and let it be asked for again.
        for (let k = from; k < i; k++) give(shape, k)
        shape.state[s] = 0
        store.reader?.turned(shape, s)
        return false
      }
    open(shape, s, true, store.reader?.turned)
    if (!shape.users[s]) idle.add(nameOf(shape, s))
    if (!shape.here[s]) early.add(nameOf(shape, s))
    store.version++
    return true
  }

  /** Take a shape in. Its simplest pieces are sent at once. */
  async function add(head: Uint32Array<ArrayBuffer>, source: Source) {
    const shape = readied(readPieces(head), source) as Inner
    shape.number = shapes.push(shape) - 1
    const { begin, bytes } = shape
    const sizeOf = (from: number, to: number) => {
      let sum = 0
      for (let i = from; i < to; i++) sum += 16 * room.size(texelsOf(shape, i))
      return sum
    }
    for (let s = 0; s < bytes.length; s++) bytes[s] = sizeOf(begin[s], begin[s + 1])
    const many = shape.top.length
    needed += sizeOf(0, many)
    const part = source(0, shape.at[many])
    const body = part instanceof Uint8Array ? part : await part
    for (let i = 0; i < many; i++)
      if (!put(shape, i, body, 0)) throw Error('No room on the card for the simplest shapes')
    return shape as Shape
  }
  /** Ask for what a step replaces. `by` says how much it is missed. */
  function ask(shape: Shape, step: number, by: number) {
    const { state } = shape as Inner
    if (state[step]) return
    // Nothing can go before the card tells anew what it uses. Asking until then is in vain.
    if (starved && store.reader) {
      if (store.reader.heard() === fullAt) return
      starved = false
    }
    state[step] = 1
    store.reader?.turned(shape, step)
    asked.push({ shape: shape as Inner, step, by, call: calls })
    askUnder(shape as Inner, step, by)
  }
  // What stands beside it has to come first. Nobody else may ask for that: it can be
  // behind something, or out of view.
  function askUnder(shape: Inner, step: number, by: number) {
    for (const u of shape.under[step]) if (!shape.state[u]) ask(shape, u, 1.01 * by)
  }
  /** A cut uses a piece, or no longer does. */
  function use(shape: Shape, i: number) {
    const s = shape.taker[i]
    if (s >= 0) hold(shape as Inner, s)
  }
  function leave(shape: Shape, i: number) {
    const s = shape.taker[i]
    if (s >= 0) letGo(shape as Inner, s)
  }
  /**
   * Send up to so many bytes of what was asked for, what is missed most first, and take no
   * longer than so many milliseconds.
   */
  function load(bytes: number, long = Infinity) {
    const until = performance.now() + long
    const before = store.sent
    let full = false
    calls++
    if (store.strain > 1 && ++strained % 30 === 0 && needed + store.read < 0.7 * line * limit)
      store.strain = Math.max(1, store.strain / 1.1)
    const old = asked.filter(({ call }) => calls - call > patience)
    if (old.length) {
      asked = asked.filter(({ call }) => calls - call <= patience)
      for (const { shape, step } of old) {
        shape.state[step] = 0
        store.reader?.turned(shape, step)
      }
      store.version++
    }
    // They would wait for ever if what they need was given up.
    if (early.size && calls % patience === 0)
      for (const name of [...early]) {
        const shape = shapes[Math.floor(name / most)],
          s = name % most
        if (shape.here[s]) early.delete(name)
        else askUnder(shape, s, 1)
      }
    asked.sort((a, b) => a.by - b.by)
    came.sort((a, b) => a.by - b.by)
    while ((came.length || (asked.length && away < atOnce)) && store.sent - before < bytes && !full) {
      if (long < Infinity && performance.now() > until) break
      const next = came.pop()
      if (next) {
        full = !land(next.shape, next.step, next.bytes)
        continue
      }
      const { shape, step, by } = asked.pop()!
      const { at, begin } = shape
      const part = shape.source(at[begin[step]], at[begin[step + 1]])
      if (part instanceof Uint8Array) full = !land(shape, step, part)
      else {
        away++
        part
          .then(
            (bytes) => void came.push({ shape, step, by, bytes }),
            () =>
              void setTimeout(() => {
                shape.state[step] = 0
                store.reader?.turned(shape, step)
                store.version++
              }, 1000),
          )
          .finally(() => away--)
      }
    }
    // What is still wanted will be asked for again.
    if (full) {
      starved = true
      fullAt = store.reader?.heard() ?? -1
      // Unless what is out of view will do.
      if (needed + store.read > 0.8 * line * limit)
        store.strain = Math.min(32, (store.reader ? 1.2 : 1.1) * store.strain)
      for (const { shape, step } of [...asked, ...came]) {
        shape.state[step] = 0
        store.reader?.turned(shape, step)
      }
      asked = []
      came = []
    }
    return store.sent - before
  }
  resize(Math.min(limit, 1024))
  return store
}
export type Store = ReturnType<typeof storeOf>

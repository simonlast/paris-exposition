import type * as T from 'three'
import { drawnOf, type Cut, type Lot } from './drawn.ts'
import { reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import { roomIn } from './room.ts'
import { isParcel, type Layer, type Parcel } from './packed.ts'
import { notch, notches, wideNotch } from './notches.ts'
import { across, type Layout } from './sheet.ts'
import type { Mixes } from './mixes.ts'
import type { Sampled } from './samples.ts'
import { spent } from './handed.ts'
import { probe } from './switches.ts'

// The room on the card for the vertices of pieces. It has a fixed size however much
// detail there is. A piece comes when a view asks for it and stays until its room is
// needed and nothing has used it for a while. The simplest pieces of a shape never
// leave, so there is always something to draw.

/** Gives the bytes of a body from one place to another, now or later. */
export type Source = ((from: number, to: number) => Uint8Array | Promise<Uint8Array>) & {
  /** Reads whole steps somewhere else, such as in a worker, and hands them over for good. */
  steps?: ((s: number, by?: number) => Promise<Piece[] | Parcel>) & Pick<Source, 'mixesOf' | 'cut'>
  /** Reads pieces from the file of a place (drawn.ts). */
  cut?: (cut: Cut, by?: number) => Promise<Piece[] | Parcel>
  /** Where the shape lies in a library, if it came from one. */
  where?: number[]
  /** What the vertices mix (mixes.ts), for shapes with samples. Then each has room for that on the card. */
  mixes?: Mixes
  /** How to find it where the steps are read, if that is somewhere else. */
  mixesOf?: (sampled: Sampled, layout: Pick<Layout, 'fields'>) => Mixes
}
export type Shape = Pieces & {
  source: Source
  /** The pieces that a step replaces, or with -1 the simplest of all. */
  read: (s: number, by?: number) => Piece[] | Promise<Piece[] | Parcel>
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
  /** The simpler steps that have to be there before each one. */
  under: number[][]
  /** 0 for a step that is away, 1 on its way, 2 on the card. */
  state: Uint8Array
  /**
   * Steps that have to be drawn however far away they are, as some of what they replace never came
   * (`fill`). Nothing for a shape that has all pieces of its steps.
   */
  lean?: Uint8Array
}
type Inner = Shape & {
  number: number
  // How many of the finer steps that are there stand on each one.
  above: Uint32Array
  gone?: boolean
}
const most = 1 << 20
// How many steps may be on their way, so that what is missed most is never behind the rest.
const atOnce = 512
// Something this many times rougher than it should be is easy to see, so it may take more
// of a frame until it is gone.
const urgent = 4
// How much more a step counts that a place is known to need.
const first = 4
const hurry = 2
// A form this far off, as a share of how wide it is, has lost its outline: a house is a triangle on
// its tip. In metres it has to be so much as well, or nobody would see it.
const shapeless = 0.2
const coarsest = 0.1
// So many steps that mend that may be on their way at once while nobody waits for them. A view
// can't get past those that are.
const quietly = 48
// After so many frames, what still waits is asked for anew, by whoever still misses it.
const patience = 30
// Of the room for views, how much both may fill together. A full store has only small parts free.
const lent = 0.85
// But a turn of the eye must not show the simplest shapes there are. So the views leave it what it
// needs to be no coarser than so many wide notches, up to this much of all there is.
const farthest = 5
const least = 0.25
// And by how many notches at most the views get coarser for its sake.
const gives = 2
// After how many answers in a row a small excess counts.
const lasts = 4
// After so many answers without room, though all should fit, it is taken for smaller.
const settle = 8

/** How far off a shape is without a step, as a share of its width, if it has no outline then. */
export function offWithout({ steps }: Shape, step: number) {
  const [radius, error] = steps.subarray(5 * step + 3, 5 * step + 5)
  const off = error / (2 * radius)
  return error >= coarsest && off >= shapeless ? off : 0
}

/** Which steps are there, whatever the order they come in. */
export function readied(pieces: Pieces, source: Source, readerOf = reader()): Shape {
  const { count, begin, step } = pieces
  const steps = begin.length - 1
  const taker = new Int32Array(count.length).fill(-1)
  for (let s = 0; s < steps; s++) taker.fill(s, begin[s], begin[s + 1])
  const under: number[][] = Array.from({ length: steps }, () => [])
  step.forEach(
    (s, i) => s >= 0 && taker[i] >= 0 && !under[s].includes(taker[i]) && under[s].push(taker[i]),
  )
  const near = readerOf(pieces, source),
    { steps: apart } = source
  const shape: Inner = {
    ...pieces,
    source,
    taker,
    under,
    number: 0,
    // The simplest are at hand from the start.
    read: apart ? (s, by) => (s < 0 ? near(s) : apart(s, by)) : near,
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
  /** Whether a view needs a step, or it has only just come. */
  uses(shape: Shape, step: number): boolean
  /** Whether one did a moment ago, or it came then. It may be needed again as the eye goes on. */
  lately?(shape: Shape, step: number): boolean
  /** Goes up whenever it knows anew what is needed. */
  heard(): number
  wants(): Wants
}
/** What all views together need, whatever is there. */
export type Wants = {
  /** The bytes of the steps that nobody needs any more from each notch on. */
  above: Float64Array
  /** What is needed only when everything is finer than this many times coarser is not counted. */
  floor: number
  /** The same of the steps that only stand around the views, from each wide notch on. */
  around: Float64Array
  /** The bytes of what views need that come by turns, such as mirrors, and nobody else. */
  passes?: number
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
  /** Lays packed pieces out on the card. Without it only whole ones may come. */
  layer?: Layer,
  /** The share of the room that views may fill. The rest is for what they needed a moment ago. */
  share = 0.94,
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
  const readerOf = reader()
  // Steps that nothing uses, the longest unused first.
  const idle = new Set<number>()
  // Steps that came before what stands beside them.
  const early = new Set<number>()
  // Steps that will be needed soon, such as at the end of a flight.
  const kept = new Set<number>()
  // The steps without which a shape has lost its outline, the worst first. They stay for good.
  const outlines = new Set<number>()
  let worst: { shape: Inner; step: number; off: number }[] | undefined
  // How often a step could not be read.
  const lost = new Map<number, number>()
  const plainOf = ({ vertices, stride, count }: Shape, i: number) =>
    (vertices[i] * stride) / 16 + (corners ? Math.ceil(count[i] / 8) : 0)
  // What a vertex mixes lies behind the corners.
  const texelsOf = (shape: Shape, i: number) =>
    plainOf(shape, i) + (shape.source.mixes && corners ? shape.vertices[i] : 0)
  type Asked = { shape: Inner; step: number; by: number; call: number; who: string }
  let asked: Asked[] = []
  // Of these the ones from a list, by name, and whether whoever set out for its place is there.
  const listed = new Map<number, Asked>()
  let arrived = true
  type Came = {
    shape: Inner
    step: number
    by: number
    pieces: Piece[] | Parcel
    who: string
    mix?: Uint32Array
  }
  let came: Came[] = []
  // The steps that came since somebody counts (`counts`).
  const once = new Set<number>()
  const store = {
    unit,
    bind: () => bind(),
    texture: () => texture!,
    reader: undefined as Reader | undefined,
    /** Bytes of what the reader needs. */
    read: 0,
    /** Goes up whenever something comes, so that cuts which missed it look again. */
    version: 0,
    /** Bytes in use, and bytes sent so far. */
    used: 0,
    sent: 0,
    add,
    ask,
    remove,
    use,
    leave,
    load,
    bring,
    arrive,
    keepNone,
    fill,
    bringDrawn,
    outline,
    /** Whether all shapes get their outlines, wherever they stand. */
    outlined: false,
    /** Whether steps are there of which some pieces never came. */
    gaps: () => gappy.size > 0,
    present,
    mixAgain,
    /**
     * How many times coarser everything has to be, as what is in view does not fit.
     * That is better than a view where some of it is far too coarse.
     */
    strain: 1,
    /**
     * The same for what stands around the views, which gets the room they leave. It begins with
     * the coarsest, as only the views can say how much that is.
     */
    wide: wideNotch ** notches,
    /** The bytes it needs of that. */
    around: 0,
    /** And of what views need that come by turns. */
    passes: 0,
    /** Whether something had to wait for room. */
    full: () => starved,
    /** Whether there is little room left, so that only what is in view should come. */
    crowded: () => needed + store.read > 0.6 * line * limit,
    /** Bytes of what nobody needs just now that can stay beside what is needed. */
    spare: () => Math.max(0, 0.8 * line * limit - needed - store.read - store.around - store.passes),
    /** Whether anything asked for has not come. */
    waits: () => coming.length + asked.length + came.length + fresh.length + away > 0,
    /**
     * Who asked for what came: the bytes, and those of steps that had been there before. Whoever
     * wants to know puts an empty object here.
     */
    counts: undefined as Record<string, { sent: number; again: number }> | undefined,
    /** How many steps were given up as they waited too long. Who still wants them asks again. */
    forgotten: 0,
    /** Steps that wait to be read, are being read, wait to be sent, or lack what they stand on. */
    queue: () => ({ asked: asked.length, away, came: came.length, early: early.size }),
  }
  let calls = 0,
    strained = 0,
    // How many times coarser, in notches, and what was known when that was looked at last.
    at = 0,
    judged = -1,
    // The notch that did not fit when everything was last made coarser.
    tooFine = -1,
    // The one that was tried again all the same, and the one for which that was in vain.
    tried = -1,
    failed = -1,
    lastNeeds = -1,
    // How often in a row there was no room, and what then counts as all of it.
    short = 0,
    fits = share * line * limit,
    lends = lent,
    wideAt = notches,
    // The notch that the views would need if nothing stood around them, as far as is known.
    lone = 0,
    // What the views leave to what stands around them.
    held = 0,
    // For how many answers in a row the views have needed a little too much.
    over = 0
  // Bytes of all steps of all shapes.
  let whole = 0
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
    if (shape.place[i] < 0) return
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
    // Its room may be another's in a moment, and the card does all of a parcel at once.
    if (laying.has(name)) lay()
    idle.delete(name)
    early.delete(name)
    mending.delete(name)
    close(shape, s)
    store.reader?.turned(shape, s)
    for (let i = shape.begin[s]; i < shape.begin[s + 1]; i++) give(shape, i)
    if (shape.lean && !dropping) leanOn(shape)
    // What it stood on may have been passed over for its sake, and can go now.
    const { reader } = store
    if (!reader) return
    for (const u of shape.under[s])
      if (
        !shape.above[u] &&
        idle.has(nameOf(shape, u)) &&
        !reader.uses(shape, u) &&
        (pressed || !stays(reader, shape, u))
      )
        going.push(nameOf(shape, u))
  }
  // The step that has been of no use the longest. What the card has in use is only known
  // every few frames, so the line is walked once for each time it tells, and only as far as
  // room is needed: with a hundred thousand steps in it, all at once is a frame of its own.
  let going: number[] = [],
    heard = -1,
    queue = idle.values(),
    left = 0,
    // Whether what was in use a moment ago has to go too, as nothing else is left.
    pressed = false
  const stays = (reader: Reader, shape: Inner, s: number) =>
    kept.has(nameOf(shape, s)) || outlines.has(nameOf(shape, s)) || !!reader.lately?.(shape, s)
  function oldest() {
    const { reader } = store
    if (!reader) {
      for (const name of idle) if (!shapes[Math.floor(name / most)].above[name % most]) return name
      return
    }
    if (reader.heard() !== heard) {
      heard = reader.heard()
      going = []
      queue = idle.values()
      left = idle.size
      pressed = !!probe?.forgets
    }
    const stands = (name: number) => {
      const { above, lean } = shapes[Math.floor(name / most)]
      return !!above[name % most] || !!lean?.[name % most]
    }
    while (going.length) {
      const name = going.pop()!
      if (idle.has(name) && !stands(name)) return name
    }
    for (;;) {
      while (left-- > 0) {
        const { value: name, done } = queue.next()
        if (done) break
        const shape = shapes[Math.floor(name / most)],
          s = name % most
        if (reader.uses(shape, s) || (!pressed && stays(reader, shape, s))) {
          // It goes to the end.
          idle.delete(name)
          idle.add(name)
        } else if (!stands(name)) return name
      }
      if (pressed) return
      pressed = true
      queue = idle.values()
      left = idle.size
    }
  }
  /** Finds out which steps of a shape have to be drawn as others have gaps. */
  function leanOn(shape: Inner) {
    const { begin, step, place, here, under } = shape
    const before = shape.lean
    const now = new Uint8Array(here.length)
    let any = false
    for (let s = 0; s < here.length; s++) {
      if (!here[s]) continue
      for (let i = begin[s]; i < begin[s + 1]; i++)
        if (place[i] < 0) {
          now[step[i]] = 1
          any = true
        }
    }
    // What a step stands on has a lower number.
    if (any) for (let s = now.length - 1; s >= 0; s--) if (now[s]) for (const u of under[s]) now[u] = 1
    shape.lean = any ? now : undefined
    if (any) gappy.add(shape)
    else gappy.delete(shape)
    for (let s = 0; s < now.length; s++)
      if (now[s] !== (before?.[s] ?? 0)) store.reader?.turned(shape, s)
  }
  // Shapes with gaps. Steps that have to be drawn for them can't go one by one.
  const gappy = new Set<Inner>()
  let dropping = false
  /** Has one of them that nobody uses go back to its simplest pieces. Tells whether there was one. */
  function dropWhole() {
    const { reader } = store
    if (!reader) return false
    for (const shape of gappy) {
      const steps = [...shape.here.keys()].filter((s) => shape.here[s])
      if (steps.some((s) => shape.users[s] || reader.uses(shape, s))) continue
      dropping = true
      for (const s of steps.reverse()) drop(nameOf(shape, s))
      dropping = false
      leanOn(shape)
      return true
    }
    return false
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
  // Steps whose pieces the card has yet to lay out.
  const laying = new Set<number>()
  function lay() {
    laying.clear()
    if (layer?.waits()) layer.send(texture!)
  }
  // Whether there was room for it.
  function put(shape: Inner, i: number, piece: Piece | Uint32Array) {
    const texels = texelsOf(shape, i)
    let at = room.take(texels)
    while (at === undefined) {
      const name = oldest()
      if (name !== undefined) drop(name)
      else if (!dropWhole()) return false
      at = room.take(texels)
    }
    if (room.rows() > rows) lay()
    while (room.rows() > rows) resize(Math.min(limit, 2 * rows))
    shape.place[i] = at / 4
    store.reader?.moved(shape, i)
    store.used += 16 * room.size(texels)
    if (!('rows' in piece)) {
      layer!.add(piece, at)
      store.sent += 16 * texels
      return true
    }
    const { corner, rows: list, mix } = piece
    // Its corners lie behind its vertices already.
    let data = new Uint32Array(list.buffer, 0, corners ? 4 * plainOf(shape, i) : list.length / 4)
    if (texels > plainOf(shape, i)) {
      const longer = new Uint32Array(4 * texels)
      longer.set(data)
      if (mix) longer.set(mix, data.length)
      data = longer
    }
    write(at, texels, data)
    // A reader finds them on the card.
    if (!store.reader) shape.corner[i] = corner
    store.sent += data.byteLength
    return true
  }
  function write(at: number, texels: number, data: Uint32Array) {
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
    // To the end of its first row, then whole rows, then what is left.
    const begin = Math.min(texels, (across - (at % across)) % across),
      full = Math.floor((texels - begin) / across),
      done = begin + full * across
    if (begin) send(0, begin, 1)
    if (full) send(begin, across, full)
    if (texels > done) send(done, texels - done, 1)
  }
  // What the vertices of a step mix by now, all in a row.
  function mixed(shape: Inner, s: number, words: Uint32Array) {
    if (shape.gone || !words.length) return
    const many = shape.top.length
    const [from, to] = s < 0 ? [0, many] : [shape.begin[s], shape.begin[s + 1]]
    if (s >= 0 && shape.state[s] !== 2) {
      const next = came.find((one) => one.shape === shape && one.step === s)
      // What has not come yet will know it.
      if (next) next.mix = words
      for (const one of coming) if (one.shape === shape) one.mix.set(s, words)
      return
    }
    if (laying.has(nameOf(shape, s))) lay()
    for (let i = from, at = 0; i < to; i++) {
      const texels = shape.vertices[i],
        data = words.subarray(at, (at += 4 * texels))
      // It never came (`fill`).
      if (shape.place[i] < 0) continue
      const behind = 4 * shape.place[i] + plainOf(shape, i)
      // A row at a time, as it may begin anywhere in one.
      for (let k = 0; k < texels;) {
        const some = Math.min(texels - k, across - ((behind + k) % across))
        write(behind + k, some, data.subarray(4 * k, 4 * (k + some)))
        k += some
      }
    }
    store.sent += words.byteLength
  }
  // What was found and is not on the card yet.
  type Fresh = { shape: Inner; step: number; words: Uint32Array; done?: () => void }
  let fresh: Fresh[] = []
  /**
   * Finds anew what all that is there of a shape mixes, once there are other samples. Over when all
   * of it is on the card.
   */
  function mixAgain(shape: Shape) {
    const mine = shape as Inner
    const { mixes } = mine.source
    if (!mixes) return Promise.resolve()
    const steps = [-1]
    mine.state.forEach((state, s) => state && steps.push(s))
    return new Promise<void>((done) => {
      mixes.again(steps, (step, words) => fresh.push({ shape: mine, step, words }))
      // The answers come in the order of the questions.
      mixes.over(() => fresh.push({ shape: mine, step: -1, words: new Uint32Array(0), done }))
    })
  }
  // The card has them. Without a reader their corners are still read here.
  function giveBack({ source }: Inner, pieces: Piece[] | Parcel) {
    if (isParcel(pieces)) return spent(pieces.data.buffer)
    if (source.steps && store.reader) for (const { rows } of pieces) spent(rows.buffer)
  }
  function land(shape: Inner, s: number, given: Piece[] | Parcel) {
    const { mixes } = shape.source
    if (mixes?.now && !isParcel(given))
      for (const one of given) one.mix ??= mixes.now(one.rows, shape.stride, one.corner)
    const pieces = layer?.pack && !isParcel(given) ? layer.pack(given, shape) : given
    const [from, to] = [shape.begin[s], shape.begin[s + 1]]
    const pieceAt = isParcel(pieces)
      ? (k: number) => pieces.data.subarray(pieces.at[k], pieces.at[k + 1])
      : (k: number) => pieces[k]
    if (isParcel(pieces)) laying.add(nameOf(shape, s))
    mending.delete(nameOf(shape, s))
    // It may be there already but for some gaps.
    const had = shape.state[s] === 2,
      mine: number[] = []
    for (let i = from; i < to; i++) {
      if (had && shape.place[i] >= 0) continue
      if (!put(shape, i, pieceAt(i - from))) {
        // No room. Give back what went before, and let it be asked for again.
        if (mine.length) lay()
        for (const k of mine) give(shape, k)
        if (!had) shape.state[s] = 0
        store.reader?.turned(shape, s)
        giveBack(shape, pieces)
        return false
      }
      mine.push(i)
    }
    giveBack(shape, pieces)
    if (had) {
      leanOn(shape)
      store.version++
      return true
    }
    open(shape, s, true, store.reader?.turned)
    if (!shape.users[s]) idle.add(nameOf(shape, s))
    if (!shape.here[s]) early.add(nameOf(shape, s))
    store.version++
    return true
  }

  /**
   * Takes in steps of a shape of which only some pieces came: those that a view draws, and not the
   * coarser ones that others of these steps replace anyway. What replaces a missing one is then
   * drawn from everywhere, until the gaps are filled as well (`mend`). `which` tells the pieces by
   * their numbers in the shape. False if there is no room or something doesn't fit together.
   */
  function fill(
    into: Shape,
    steps: number[],
    some: { which: ArrayLike<number>; pieces: Piece[] | Parcel }[],
  ) {
    const shape = into as Inner
    const { begin, step, taker, under, here, state, place } = shape
    if (shape.gone || !store.reader) return false
    const all = new Set(steps),
      there = (s: number) => !!here[s] || all.has(s)
    const comes = new Set(some.flatMap(({ which }) => Array.from(which)))
    for (const s of all) {
      if (!under[s].every(there)) return false
      for (let i = begin[s]; i < begin[s + 1]; i++)
        if (place[i] < 0 && !comes.has(i) && !(step[i] >= 0 && there(step[i]))) return false
    }
    // None of them may go to make room for the others.
    const holds = [...all].flatMap((s) => (here[s] ? [s] : under[s].filter((u) => here[u])))
    for (const s of holds) hold(shape, s)
    const mine: number[] = []
    let roomy = true
    for (const { which, pieces: given } of some) {
      const pieces = layer?.pack && !isParcel(given) ? layer.pack(given, shape) : given
      for (let k = 0; k < which.length && roomy; k++) {
        const i = which[k]
        // A step that is on its way by itself brings its own.
        if (place[i] >= 0 || !all.has(taker[i])) continue
        roomy = put(
          shape,
          i,
          isParcel(pieces) ? pieces.data.subarray(pieces.at[k], pieces.at[k + 1]) : pieces[k],
        )
        if (roomy) mine.push(i)
      }
      giveBack(shape, pieces)
    }
    if (roomy) {
      for (const s of [...all].sort((a, b) => a - b)) {
        if (here[s]) continue
        laying.add(nameOf(shape, s))
        state[s] = 2
        // Before it may be drawn it has to be known what must not be.
        here[s] = 1
        for (const u of under[s]) shape.above[u]++
        if (!shape.users[s]) idle.add(nameOf(shape, s))
        early.delete(nameOf(shape, s))
      }
      leanOn(shape)
      for (const s of all) store.reader.turned(shape, s)
      // Finer steps that came before may have waited for these.
      for (const s of all)
        for (let i = begin[s]; i < begin[s + 1]; i++)
          if (step[i] >= 0) open(shape, step[i], false, store.reader.turned)
      store.version++
    } else {
      lay()
      for (const i of mine) give(shape, i)
    }
    for (const s of holds) letGo(shape, s)
    return roomy
  }
  // Steps from the file of a place, those of one shape in their order.
  type Lots = {
    shape: Inner
    lots: Lot[]
    /** The first lot that is not on the card yet, and its pieces once they are there. */
    next: number
    pieces: ({ which: number[]; pieces: Piece[] | Parcel }[] | undefined)[]
    /** What was said about their mixes while they were on their way. */
    mix: Map<number, Uint32Array>
    gone?: boolean
  }
  let coming: Lots[] = [],
    // The number of that file.
    comesOf = -1
  /**
   * Brings what the file of a place has (drawn.ts). It takes the place of any such file before it.
   * With `keep` nothing of it goes until `keepNone`.
   */
  function bringDrawn(of: number, drawn: (shape: Shape) => Lot[] | undefined, keep = false) {
    if (keep) keepNone()
    // Of the same file what is on its way goes on coming.
    if (of !== comesOf) for (const one of [...coming]) giveUp(one)
    comesOf = of
    const comes = new Set(coming.map(({ shape }) => shape))
    for (const shape of shapes) {
      const cut = shape.source.cut
      const told = (!shape.gone && cut && drawn(shape)) || []
      // One that went back to before its finest steps has other numbers.
      if (!cut || !told.length || told.some(({ steps }) => steps.some((s) => s >= shape.here.length)))
        continue
      const steps = told.flatMap((lot) => lot.steps)
      if (keep) for (const s of steps) kept.add(nameOf(shape, s))
      // Whoever was here before still has it.
      if (comes.has(shape) || steps.every((s) => shape.here[s])) continue
      const one: Lots = { shape, lots: told, next: 0, pieces: [], mix: new Map() }
      coming.push(one)
      const before: number[] = []
      for (const [n, lot] of told.entries()) {
        const all = drawnOf(shape, lot.steps, before)
        before.push(...lot.steps)
        for (const s of lot.steps)
          if (!shape.state[s]) {
            shape.state[s] = 1
            store.reader?.turned(shape, s)
          }
        if (lot.steps.every((s) => shape.here[s])) {
          one.pieces[n] = []
          continue
        }
        let at = 0
        const parts = lot.chunks.map(async ([part, from, many]) => {
          const which = all.slice(at, (at += many))
          // As the file has them. What the views miss far too much goes before.
          return { which, pieces: await cut({ of, part, from, which }, 1 + 1 / (1 + part)) }
        })
        Promise.all(parts).then(
          (pieces) => void (one.pieces[n] = pieces),
          () => giveUp(one),
        )
      }
    }
  }
  /** What has not come of it can be asked for by whoever misses it. */
  function giveUp(one: Lots) {
    if (one.gone) return
    one.gone = true
    coming = coming.filter((other) => other !== one)
    // Another may have asked for some before.
    const others = new Set(
      [...asked, ...came].flatMap(({ shape, step }) => (shape === one.shape ? [step] : [])),
    )
    for (const { steps } of one.lots.slice(one.next))
      for (const step of steps)
        if (one.shape.state[step] === 1 && !others.has(step)) forget({ shape: one.shape, step })
    store.version++
  }
  /** Takes in the lots that are there, those first that the file has first. */
  function takeIn(enough: () => boolean) {
    for (const one of [...coming]) {
      const { shape, lots, pieces, mix } = one
      while (!one.gone && pieces[one.next]) {
        if (enough()) return
        const { steps } = lots[one.next]
        const some = pieces[one.next]!
        pieces[one.next] = undefined
        if (some.length && !fill(shape, steps, some)) {
          giveUp(one)
          break
        }
        for (const s of steps) {
          const words = mix.get(s)
          if (words) mixed(shape, s, words)
        }
        if (++one.next < lots.length) continue
        one.gone = true
        coming = coming.filter((other) => other !== one)
      }
    }
  }
  /** Asks for what is missing in steps that came with gaps, for when nobody waits for anything else. */
  function mend(bytes: number) {
    for (const shape of gappy) {
      const { begin, here, place } = shape
      for (let s = 0; s < here.length && bytes > 0; s++) {
        if (!here[s] || mending.has(nameOf(shape, s))) continue
        let gap = false
        for (let i = begin[s]; i < begin[s + 1] && !gap; i++) gap = place[i] < 0
        if (!gap) continue
        mending.add(nameOf(shape, s))
        bytes -= shape.bytes[s]
        asked.push({ shape, step: s, by: 1e-3, call: Infinity, who: 'gaps' })
      }
    }
  }
  const mending = new Set<number>()

  function counted({ shape, step, who }: { shape: Inner; step: number; who: string }) {
    if (!store.counts) return
    const name = nameOf(shape, step)
    const one = (store.counts[who] ??= { sent: 0, again: 0 })
    one.sent += shape.bytes[step]
    if (once.has(name)) one.again += shape.bytes[step]
    once.add(name)
  }

  /** Take a shape in. Its simplest pieces are sent at once. */
  async function add(head: Uint32Array<ArrayBuffer>, source: Source) {
    const shape = readied(readPieces(head), source, readerOf) as Inner
    shape.number = shapes.push(shape) - 1
    worst = undefined
    const { begin, bytes } = shape
    const sizeOf = (from: number, to: number) => {
      let sum = 0
      for (let i = from; i < to; i++) sum += 16 * room.size(texelsOf(shape, i))
      return sum
    }
    for (let s = 0; s < bytes.length; s++) bytes[s] = sizeOf(begin[s], begin[s + 1])
    const many = shape.top.length,
      before = needed
    needed += sizeOf(0, many)
    // As large at once as all of it may need. To grow later would mean to copy it in the
    // middle of a walk.
    whole += needed - before + bytes.reduce((a, b) => a + b, 0)
    let high = rows
    while (high < limit && high * line < whole) high *= 2
    lay()
    if (high > rows) resize(Math.min(limit, high))
    await ready
    const simplest = (await shape.read(-1)) as Piece[]
    if (source.mixes?.now)
      for (const one of simplest) one.mix = source.mixes.now(one.rows, shape.stride, one.corner)
    for (let i = 0; i < many; i++)
      if (!put(shape, i, simplest[i])) throw Error('No room on the card for the simplest shapes')
    return shape as Shape
  }
  /** Give back all that a shape has. It must not be drawn any more. */
  function remove(shape: Shape) {
    const mine = shape as Inner
    if (mine.gone) return
    mine.gone = true
    worst = undefined
    gappy.delete(mine)
    mine.lean = undefined
    whole -= mine.bytes.reduce((a, b) => a + b, 0)
    asked = asked.filter((one) => one.shape !== mine)
    came = came.filter((one) => one.shape !== mine)
    for (const one of coming) if (one.shape === mine) one.gone = true
    coming = coming.filter((one) => one.shape !== mine)
    for (let s = 0; s < mine.state.length; s++) {
      idle.delete(nameOf(mine, s))
      early.delete(nameOf(mine, s))
      kept.delete(nameOf(mine, s))
      if (mine.users[s]) needed -= mine.bytes[s]
      mine.users[s] = 0
      mine.state[s] = mine.here[s] = 0
      store.reader?.turned(mine, s)
    }
    for (let i = 0; i < mine.place.length; i++) {
      if (mine.place[i] < 0) continue
      if (mine.taker[i] < 0) {
        const size = 16 * room.size(texelsOf(mine, i))
        needed -= size
        whole -= size
      }
      give(mine, i)
    }
    // There is room again for what had to wait.
    starved = false
    store.version++
  }
  /** Ask for what a step replaces. `by` says how much it is missed. */
  function ask(shape: Shape, step: number, by: number, who = 'view') {
    const { state, gone } = shape as Inner
    if (gone) return
    if (state[step]) {
      // What a place is known to need waits in the measure of its list. The view knows better.
      const known = state[step] === 1 && arrived ? listed.get(nameOf(shape as Inner, step)) : undefined
      if (known && known.by < by) {
        known.by = by
        askUnder(shape as Inner, step, by, who)
      }
      return
    }
    // Nothing can go before the card tells anew what it uses. Asking until then is in vain.
    if (starved && store.reader) {
      if (store.reader.heard() === fullAt) return
      starved = false
    }
    state[step] = 1
    store.reader?.turned(shape, step)
    asked.push({ shape: shape as Inner, step, by, call: calls, who })
    askUnder(shape as Inner, step, by, who)
  }
  /**
   * Ask for steps before any view misses them, such as those that a first view is known to need.
   * They wait for as long as it takes. With `keep` they also stay while anything else can go,
   * those that are there already as well, until they are brought anew with others or `keepNone`.
   * They go before what the views ask for: a view that has only just come there also misses what is
   * hidden, several times as much.
   */
  function bring(steps: (shape: Shape) => number[] | undefined, keep = false) {
    arrived = !keep
    listed.clear()
    if (keep) {
      keepNone()
      for (const one of [...coming]) giveUp(one)
    }
    for (const shape of shapes) {
      const some = (!shape.gone && steps(shape)) || []
      const roughness = roughnessIn(some)
      for (const step of some) {
        if (keep) kept.add(nameOf(shape, step))
        if (shape.state[step] || !(step < shape.state.length)) continue
        shape.state[step] = 1
        store.reader?.turned(shape, step)
        const one = { shape, step, by: roughness(shape, step), call: Infinity, who: 'first' }
        listed.set(nameOf(shape, step), one)
        asked.push(one)
      }
    }
  }
  function withoutOutline() {
    if (worst) return worst
    outlines.clear()
    worst = []
    for (const shape of shapes) {
      if (shape.gone) continue
      for (let step = 0; step < shape.state.length; step++) {
        const off = offWithout(shape, step)
        if (!off) continue
        worst.push({ shape, step, off })
        outlines.add(nameOf(shape, step))
      }
    }
    return worst.sort((a, b) => b.off - a.off)
  }
  /**
   * The simplest pieces of a shape may be off by as much as it is large, and whoever comes there of
   * a sudden would see them. So this asks for the steps that give it its outline. `missed` tells how
   * much an error of so many metres is missed in a shape, if it is.
   */
  function outline(missed: (shape: Shape, error: number) => number | undefined) {
    for (const { shape, step } of withoutOutline()) {
      if (shape.state[step]) continue
      const by = missed(shape, shape.steps[5 * step + 4])
      if (by) ask(shape, step, by, 'outline')
    }
  }
  /** The same for all shapes there are, a few at a time while there is room. */
  function outlineAll() {
    let free = quietly - asked.length - away
    if (free <= 0 || store.crowded()) return
    for (const { shape, step, off } of withoutOutline()) {
      if (shape.state[step]) continue
      // Less than anything that a view misses.
      ask(shape, step, 0.5 * off, 'outline')
      if (--free <= 0) return
    }
  }
  /**
   * Whoever set out is there. From now on the views tell what is missed, and what was only known to
   * be needed counts no more than they say of anything as rough. Much of it may be hidden.
   */
  function arrive() {
    if (arrived) return
    arrived = true
    for (const one of asked) if (one.who === 'first') one.by /= first
  }
  /** Nobody is on the way anywhere any more. What still waits for that is asked for by whoever sees it. */
  function keepNone() {
    if (!kept.size) return
    asked = asked.filter((one) => {
      const waits = one.who !== 'first' || !kept.has(nameOf(one.shape, one.step))
      if (!waits) forget(one)
      return waits
    })
    kept.clear()
  }
  /**
   * How much a step of a place is missed there, in the measure of the views. The finest that a
   * shape needs there is about as fine as one can see, and the others are that much rougher.
   */
  function roughnessIn(some: number[]) {
    const errorOf = ({ steps }: Shape, s: number) => steps[5 * s + 4]
    let finest: number | undefined
    return (shape: Shape, step: number) => {
      finest ??= some.reduce(
        (least, s) => (s < shape.state.length ? Math.min(least, errorOf(shape, s)) : least),
        Infinity,
      )
      const by = Math.min(1e3, errorOf(shape, step) / Math.max(finest, 1e-9))
      // What others stand on comes before them. Simpler steps have lower numbers.
      return first * by * (1 - (1e-3 * step) / shape.state.length)
    }
  }
  /** What is there of each shape beyond its simplest pieces. */
  function present(): { shape: Shape; steps: number[] }[] {
    return shapes
      .filter(({ gone }) => !gone)
      .map((shape) => ({
        shape,
        steps: [...shape.here.keys()].filter((s) => shape.here[s]),
      }))
  }
  // What stands beside it has to come first. Nobody else may ask for that: it can be
  // behind something, or out of view.
  function askUnder(shape: Inner, step: number, by: number, who?: string) {
    for (const u of shape.under[step]) if (shape.state[u] < 2) ask(shape, u, 1.01 * by, who)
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
   * How much coarser everything has to be follows from what the views need, and not from
   * what is there or came first. So a view ends the same whichever way it was come to.
   */
  function judge(reader: Reader) {
    if (reader.heard() === judged) return
    judged = reader.heard()
    if (fullAt < judged - 1) short = 0
    const { above, floor, around, passes = 0 } = reader.wants()
    const needs = (from: number) => {
      let sum = needed
      for (let k = from + 1; k <= notches; k++) sum += above[k]
      return sum
    }
    // Whether all has come and the eye rests, so that no answer is about something passing.
    const calm = needs(at) === lastNeeds
    // Another view may fit better into the parts that are free.
    if (Math.abs(needs(at) - lastNeeds) > 0.03 * lastNeeds) {
      fits = share * line * limit
      lends = lent
    }
    held = 0
    for (let k = notches; k > farthest && held + around[k] <= least * line * limit; k--)
      held += around[k]
    // But with little room in all the views don't get coarser by more than `gives` for it. How
    // fine they could be without is told down to `floor`. If all of that would fit they might be
    // finer still, so then it only counts as an upper end, and they get as fine as is told. Or each
    // answer would add to the one before, and they would end three times coarser than they have to.
    const told = Math.max(0, Math.ceil(Math.log(floor) / Math.log(notch) - 1e-6))
    let alone = told
    while (alone < notches && needs(alone) > fits) alone++
    lone = alone > told ? alone : Math.min(lone, alone)
    held = Math.max(0, Math.min(held, fits - needs(Math.min(notches, Math.max(told, lone + gives)))))
    let to = at
    while (to < notches && needs(to) > fits - held) to++
    // Right after a change other pieces hide less, and the sun's squares still want what they
    // had. So a view that is coarser already only gets more so for a small excess that lasts, and
    // then by one notch. How much each notch saves is known only roughly: all at once it once went
    // from 1.6 to 4.6 times coarser, where 1.9 was enough, and would not come back.
    if (to > at && at && needs(at) <= 1.1 * fits) {
      const waits = ++over < lasts
      to = waits ? at : at + 1
      if (!waits) over = 0
    } else over = 0
    if (to > at) {
      tooFine = to - 1
      if (at === tried) failed = tooFine
    } else if (!over) {
      // Finer again as far as is known, which is a notch or two at a time. What was too much a
      // moment ago has to fit with some to spare, since other pieces do not hide quite the
      // same. Once all is calm it is tried without, but only once.
      const again = calm && tooFine !== failed
      const may = (k: number) => needs(k) <= (tooFine === k && !again ? 0.97 : 1) * fits - held
      while (to && notch ** (to - 1) >= floor && may(to - 1)) to--
      if (to < at) {
        tried = tried === at || (again && tooFine === at - 1) ? to : -1
        tooFine = -1
      }
    }
    lastNeeds = needs(to)
    store.read = lastNeeds - needed
    // What is around takes what is left, and gets finer only if that fits with some to spare.
    // What views need that come by turns goes before that, but for the least that is held for it.
    const all = lends * fits - lastNeeds
    const left = all - Math.max(0, Math.min(passes, all - held))
    store.passes = passes
    let sum = 0,
      wide = notches
    // By and by, as the views may not have told all yet.
    while (
      wide > wideAt - 6 &&
      wide &&
      sum + around[wide] <= Math.max(held, (wide <= wideAt ? 0.9 : 1) * left)
    )
      sum += around[wide--]
    wideAt = wide
    store.wide = wideNotch ** wide
    store.around = sum
    if (to === at) return
    const by = notch ** (to - at)
    at = to
    store.strain = notch ** at
    // What was asked for may not be needed any more.
    for (const list of [asked, came])
      for (const one of list.splice(0)) {
        one.by /= by
        if (one.by > 1) (list as (typeof one)[]).push(one)
        else forget(one)
      }
  }
  function forget({ shape, step }: { shape: Inner; step: number }) {
    // One that is there but for some gaps stays as it is, also if it was on its way when it came.
    mending.delete(nameOf(shape, step))
    if (shape.state[step] === 2) return
    shape.state[step] = 0
    store.reader?.turned(shape, step)
  }
  /**
   * Send up to so many bytes of what was asked for, what is missed most first, and take no
   * longer than so many milliseconds. Both may be more while something is far too rough.
   */
  function load(bytes: number, long = Infinity) {
    if ([...asked, ...came].some(({ by }) => by > urgent)) {
      bytes *= hurry
      long *= hurry
    }
    const until = performance.now() + long
    const before = store.sent
    let full = false
    calls++
    if (gappy.size && !probe?.gaps && !store.waits() && !store.crowded()) mend(16e6)
    if (store.reader) judge(store.reader)
    // Finer again, but only if that will fit, or it would go back and forth for ever. A
    // tenth finer takes a fifth more room at the most.
    else if (store.strain > 1 && ++strained % 10 === 0 && 1.25 * needed < 0.8 * line * limit)
      store.strain = Math.max(1, store.strain / 1.1)
    const old = asked.filter(({ call }) => calls - call > patience)
    if (old.length) {
      asked = asked.filter(({ call }) => calls - call <= patience)
      for (const one of old) forget(one)
      store.forgotten += old.length
      store.version++
    }
    if (store.outlined) outlineAll()
    // They would wait for ever if what they need was given up.
    if (early.size && calls % patience === 0)
      for (const name of [...early]) {
        const shape = shapes[Math.floor(name / most)],
          s = name % most
        if (shape.here[s]) early.delete(name)
        else askUnder(shape, s, 1)
      }
    // They only take the place of others, so they need no room.
    let some = 0
    while (some < fresh.length && store.sent - before < bytes / 2 && performance.now() < until) {
      const { shape, step, words, done } = fresh[some++]
      mixed(shape, step, words)
      done?.()
    }
    fresh.splice(0, some)
    takeIn(() => store.sent - before >= bytes || (long < Infinity && performance.now() > until))
    asked.sort((a, b) => a.by - b.by)
    came.sort((a, b) => a.by - b.by)
    while ((came.length || (asked.length && away < atOnce)) && store.sent - before < bytes && !full) {
      if (long < Infinity && performance.now() > until) break
      const next = came.pop()
      if (next) {
        full = !land(next.shape, next.step, next.pieces)
        if (next.mix && !full) mixed(next.shape, next.step, next.mix)
        if (!full) counted(next)
        continue
      }
      const { shape, step, by, who } = asked.pop()!
      const part = shape.read(step, by)
      if (!(part instanceof Promise)) {
        full = !land(shape, step, part)
        if (!full) counted({ shape, step, who })
      } else {
        away++
        const name = nameOf(shape, step)
        part
          .then(
            (pieces) => {
              lost.delete(name)
              came.push({ shape, step, by, pieces, who })
            },
            (error) => {
              // A line that drops is back soon. A file that is not there is asked for less and less.
              const times = lost.get(name) ?? 0
              if (!lost.size) console.warn('A piece cannot be read, it is asked for again', error)
              lost.set(name, times + 1)
              setTimeout(
                () => {
                  forget({ shape, step })
                  store.version++
                },
                Math.min(15, 2 ** times) * 1000,
              )
            },
          )
          .finally(() => away--)
      }
    }
    lay()
    // What is still wanted will be asked for again.
    if (full) {
      starved = true
      if (store.reader) {
        // What is only around makes room first, and at once, but for what is held for it.
        if (store.around > held) lends = Math.max(0, lends - 0.25)
        // Room may be in parts too small to use.
        else if (fullAt < judged && ++short > settle) {
          fits = Math.max(0.5 * line * limit, 0.95 * fits)
          short = 0
        }
        fullAt = judged
        // Unless what is out of view will do.
      } else if (needed > 0.8 * line * limit) store.strain = Math.min(32, 1.1 * store.strain)
      for (const one of [...asked, ...came]) forget(one)
      asked = []
      came = []
    }
    return store.sent - before
  }
  resize(Math.min(limit, 1024))
  return store
}
export type Store = ReturnType<typeof storeOf>

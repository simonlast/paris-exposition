import type * as T from 'three'
import { drawnOf, needs, type Cut, type Lot } from './drawn.ts'
import { reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import type { Clusters } from './cut.ts'
import { chosen } from './measure.ts'
import { roomIn } from './room.ts'
import { isParcel, type Layer, type Parcel } from './packed.ts'
import { notch, notches, wideNotch } from './notches.ts'
import { across } from './sheet.ts'
import { spent } from './handed.ts'
import { atHandOf } from './atHand.ts'
import { lineOf } from './line.ts'
import { stays as aMoment } from './needs.ts'
import { probe } from './switches.ts'
import { fewAtOnce, firstly, last, then, turnFor } from './ranks.ts'
import { foremost } from './wishes.ts'

// The room on the card for the vertices of pieces. It has a fixed size however much
// detail there is. A piece comes when a view asks for it and stays until its room is
// needed and nothing has used it for a while. The simplest pieces of a shape never
// leave, so there is always something to draw.

/** Gives the bytes of a body from one place to another, now or later. */
export type Source = ((from: number, to: number) => Uint8Array | Promise<Uint8Array>) & {
  /** Reads whole steps somewhere else, such as in a worker, and hands them over for good. */
  steps?: ((s: number, by?: number) => Piece[] | Promise<Piece[] | Parcel>) & Pick<Source, 'cut'>
  /** Whether the page writes those itself when it is asked, so that nobody waits for a line or a worker. */
  written?: boolean
  /** Gives the simplest pieces of a shape whose bodies are in no file (grown.ts). */
  top?: () => Piece[]
  /** Reads pieces from the file of a place (drawn.ts). */
  cut?: (cut: Cut, by?: number) => Promise<Piece[] | Parcel>
  /** Where the shape lies in a library, if it came from one. */
  where?: number[]
  /** Where a byte of it lies among all files there. What is close by comes in one go, and the roughest lies first. */
  lies?: (from: number) => number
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
  /** How many copies of it stand in the scene, if that was told. */
  copies?: number
  /** How many times as far off as others it may be. The errors of its steps are told too small by that. */
  /** How far off each step is, where `steps` has another number for it as views are to be stricter or laxer with it. */
  real?: Float32Array
}
type Inner = Shape & {
  number: number
  // How many of the finer steps that are there stand on each one.
  above: Uint32Array
  gone?: boolean
  everywhere?: Everywhere
}
/**
 * For a shape whose copies stand all over the place: which of its steps come before anybody needs them and
 * stay, by the error in metres that they mend. Those down to `outline` come first of all, as without
 * them it shows something else: a crown of leaves throws the shadow of a block. Those down to `later` come
 * once all shapes have their outline. With `share` it is that much of the largest error of the shape, if
 * that is less: of a plant that is off by 7 cm at most, those few steps make leaves of large triangles.
 * `shade` says that it also throws another shadow until those have come.
 */
export type Everywhere = { outline?: number; later: number; share?: number; shade?: boolean }
/**
 * The steps of a shape as views are to see them: one may be `rough` times as far off as others, but where lines are
 * what is off, it counts `strict` times. No step is better than one that it was made from, or both would be drawn.
 */
export function asSeen(
  { steps, lines, step, begin, from }: Pick<Pieces, 'steps' | 'lines' | 'step' | 'begin' | 'from'>,
  rough: number,
  strict: number,
) {
  const out = steps.slice()
  for (let s = 0; s < begin.length - 1; s++) out[5 * s + 4] *= lines?.[s] ? strict : 1 / rough
  // In a file what a step was made from comes behind it, so once through is enough.
  for (let again = true; again;) {
    again = false
    for (let s = begin.length - 2; s >= 0; s--)
      for (let k = begin[s]; k < begin[s + 1]; k++) {
        const under = step[from[k]]
        if (under < 0 || out[5 * under + 4] <= out[5 * s + 4]) continue
        out[5 * s + 4] = out[5 * under + 4]
        again = true
      }
  }
  return out
}
const realError = ({ steps, real }: Pick<Shape, 'steps' | 'real'>, s: number) =>
  real?.[s] ?? steps[5 * s + 4]
/** From which error in metres on the steps of a shape come early. */
export function laterOf({ later, share }: Everywhere, shape: Pick<Shape, 'steps' | 'real'>) {
  if (!share) return later
  let largest = 0
  for (let s = 0; s < shape.steps.length / 5; s++) largest = Math.max(largest, realError(shape, s))
  return Math.min(later, share * largest)
}
/** What serves both, if two that share a shape say otherwise. */
export const everywhereOf = (a?: Everywhere, b?: Everywhere): Everywhere | undefined =>
  a && b
    ? {
        outline: Math.min(a.outline ?? Infinity, b.outline ?? Infinity),
        later: Math.min(a.later, b.later),
        share: a.share && b.share ? Math.min(a.share, b.share) : (a.share ?? b.share),
        shade: a.shade || b.shade,
      }
    : (a ?? b)
// A mass this many times as wide as the error of a step was too small to have that step judged by its
// picture (`small` in measure.ts). Of 186 such steps of 41 kinds of plants those with more triangles than this
// are as good as any other. With fewer they cover up to twice as much as the leaves, so what was only
// reckoned is told too small by this much.
const unseen = 48
const tooFew = 100
const toldTooSmall = 1.5
/** The errors of the steps of a mass that is `wide` metres across, with those put right. */
export function putRight(
  shape: Pick<Pieces, 'step' | 'steps' | 'begin' | 'from' | 'count'>,
  wide: number,
) {
  const { steps, count } = shape
  const doubted = [...new Set(steps.filter((v, i) => i % 5 === 4 && v * unseen > wide))].sort(
    (a, b) => b - a,
  )
  const triangles = (v: number) => chosen(shape as Clusters, v).reduce((sum, i) => sum + count[i] / 3, 0)
  // The larger the error the fewer they are.
  const fine = doubted.findIndex((v) => triangles(v) >= tooFew)
  const wrong = new Set(fine < 0 ? doubted : doubted.slice(0, fine))
  return steps.map((v, i) => (i % 5 === 4 && wrong.has(v) ? v * toldTooSmall : v))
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
// its tip. It has to be so many metres as well, or nobody would see it.
const shapeless = 0.2
const coarsest = 0.1
// So many steps that mend that may be on their way at once while nobody needs them yet.
const quietly = 128
// What is missed this many times over anybody sees at once.
const plainly = 3
// How much they are missed then: more than what only gets finer, less than what is plainly wrong in
// view. Whoever jumps in the first seconds comes among those that have not come.
const beforehand = 20
// What stands everywhere comes after all that a view misses.
const someday = 2
// What is to stay wherever the eye goes (`stay`) fills so much of the room at most. The rest is for what is close.
const settledIn = 0.8
// Where somebody goes, an outline that is off by so many dots comes before all else, which waits
// until it is there. On a line that many share, what comes first would otherwise be there last.
const glaring = 32
// What nobody has missed for so many frames, and so many milliseconds, is given up while it waits. By frames
// alone a slow page gave up what it still missed before its turn came.
const patience = 30,
  patient = 2000
// Who asks for what may be needed where somebody goes next. In flight that is out of date long before
// two seconds are over, and would push out what comes after it. So frames alone count for them.
const guesses = new Set(['ahead', 'course'])
// Gaps are filled a little at a time, and only after so many frames in which nobody asked for
// anything. Nobody sees them, and at once they took the line and the card from whoever came there.
const settled = 60
// But what they have drawn in full from however far away may take the card longer than all the rest, 20 ms
// a picture in flight. Whoever flies on misses something in every picture, so nothing ever waits its turn
// there. As long as the card is `burdened` gaps get this share of what each picture takes in, whatever else
// is missing, with at least so many bytes, and so many steps on their way at once.
const shareOfGaps = 1 / 4
const aLittle = 2.5e5
const inPassing = 192
// What a shape has drawn for nothing, in bytes and by all its copies, from which on its gaps don't wait for
// the card to be `burdened` either: about 250,000 triangles. The card tells only of triangles that make a
// dot, so it never told of 17 million in a sprig with 20,000 copies, seen from the air. When a large scene opens, a
// hundred of 860 shapes with gaps are above it. They have 98 % of the waste and 5 of the 72 MB in gaps.
const dear = 5e6
// They go before all but an outline that somebody plainly misses.
const gapsGo = 0.9 * foremost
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
// So much room is made ahead, in bytes and as a share of all there is. In motion a picture takes in
// 2 MB at the most. With more of it, more would lie idle in small gaps.
const ahead = 3e6
const aheadOf = 1 / 32

/**
 * How far off a shape is without a step, as a share of its width, if it has no outline then. `metre` is how
 * long one is in the scene.
 */
export function offWithout(shape: Shape, step: number, metre = 1) {
  const radius = shape.steps[5 * step + 3],
    error = realError(shape, step)
  const off = error / (2 * radius)
  return error >= coarsest * metre && off >= shapeless ? off : 0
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
    read: apart ? (s, by) => (s < 0 ? (source.top?.() ?? near(s)) : apart(s, by)) : near,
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
  /** That a step is asked for by now, and as how much missed. Who misses it more has to say so. */
  waits?(shape: Shape, step: number, by: number): void
  /** Whether a view needs a step, or it has only just come. */
  uses(shape: Shape, step: number): boolean
  /** When one did last, or when it came, by its `clock`. It may be needed again as the eye goes on or comes back. */
  usedAt?(shape: Shape, step: number): number
  /** The time in milliseconds of what it knows. */
  clock?(): number
  /** Whether the eye has leapt since, so that it can't tell yet what is in view. */
  unsure?(): boolean
  /**
   * How many times too rough it would be without this step for whoever stands where the eye is and
   * turns to it. At most 1 if they would not miss it.
   */
  round?(shape: Shape, step: number): number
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
  /** How long a metre is in the scene. */
  metre = 1,
  /** How many times as strict all views are with thin lines as with all else. */
  strict = 1,
  /**
   * The card has room for one place, and to read another one again takes a second. So many bytes of what
   * went to the card stay in memory as well, packed, which is two or three times as much there.
   */
  recalls = 384e6,
) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const line = 16 * across
  const limit = Math.max(8, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Math.floor(bytes / line)))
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
  const idle = lineOf()
  // Steps that came before what stands beside them.
  const early = new Set<number>()
  // Steps that will be needed soon, such as at the end of a flight.
  const kept = new Set<number>()
  // The steps without which a shape has lost its outline, the worst first. They stay for good.
  const outlines = new Set<number>()
  let worst: { shape: Inner; step: number; off: number }[] | undefined
  // Steps of what stands everywhere, but for those that are among the outlines.
  let often: { shape: Inner; step: number; error: number }[] = []
  // The first of them that may still be away, and the first of `worst`.
  // And those of them that any shadow near by needs.
  let shading: typeof often = []
  let oftenFrom = 0,
    worstFrom = 0
  // Which steps of a shape stay wherever the eye goes, if that was told.
  let stayed: ((shape: Shape) => (step: number) => boolean) | undefined
  // How often a step could not be read.
  const lost = new Map<number, number>()
  const texelsOf = ({ vertices, stride, count }: Shape, i: number) =>
    (vertices[i] * stride) / 16 + (corners ? Math.ceil(count[i] / 8) : 0)
  type Asked = {
    shape: Inner
    step: number
    by: number
    /** The frame in which it was last missed, and when that was. */
    call: number
    at: number
    who: string
    /** Whether nobody misses it yet, and it was asked for as somebody might. */
    guess: boolean
    /** Whether it is being read. */
    reads?: boolean
    /** In what turn it goes while a new place comes (`turnFor`). */
    turn: number
    /** Whether it was being read when that began. */
    aside?: boolean
  }
  let asked: Asked[] = []
  // A view doesn't ask for what somebody else misses more. But while a new place comes, what others want hangs, so
  // whoever has a turn must be heard all the same: the eye missed what the store of the whole scene had begun to
  // ask for, and saw it only once all may come again.
  const waitsFor = ({ shape, step, by, turn }: Asked | Came) =>
    store.reader?.waits?.(shape, step, alone && turn !== firstly ? 0 : by)
  // These and the ones that are being read, by name.
  const pending = new Map<number, Asked>()
  const want = (wish: Omit<Asked, 'at' | 'guess' | 'turn'>) => {
    const { who, by } = wish
    const one = { ...wish, at: performance.now(), guess: guesses.has(who), turn: turnFor(who, by) }
    if (one.turn === firstly) told = true
    asked.push(one)
    pending.set(nameOf(one.shape, one.step), one)
    waitsFor(one)
  }
  // Whether whoever set out for the place of a list is there.
  let arrived = true
  type Came = {
    shape: Inner
    step: number
    by: number
    pieces: Piece[] | Parcel
    who: string
    turn: number
  }
  // Whether a new place comes that has the line for itself, whether the eye has asked for any of it, and
  // how many steps are still being read that were before.
  let alone = false,
    told = false,
    aside = 0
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
    /**
     * Whether the gaps in steps that came for one place are filled while nobody waits for anything.
     * Nobody meets them before they walk.
     */
    mends: true,
    /** Whether far more is drawn than shows, as it is where many shapes have gaps. */
    burdened: false,
    /** Whether a new place still comes. What it lacks goes before the gaps that have too much drawn. */
    arriving: false,
    /** Who asks in vain, while others are waited for. */
    deaf: new Set<string | undefined>(),
    /** Goes up whenever something comes, so that cuts which missed it look again. */
    version: 0,
    /** Bytes in use, and bytes sent so far. */
    used: 0,
    sent: 0,
    add,
    expect,
    ask,
    remove,
    use,
    leave,
    load,
    feed,
    bring,
    arrive,
    keepNone,
    fill,
    bringDrawn,
    outline,
    shapeless,
    outlinesNow,
    stay,
    makeRoom,
    only,
    /** Whether an outline is on its way that all else waits for. */
    urges: () => urges,
    /** Whether all shapes get their outlines, wherever they stand, and those that are added later. */
    outlined: false,
    /** Whether steps are there of which some pieces never came. */
    gaps: () => gappy.size > 0,
    present,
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
    /**
     * Whether nothing is left to go but outlines and what is plainly missed, until the card tells anew
     * what it uses. Whoever takes in more than usual then has things vanish that are in view.
     */
    pressed: () => pressed > 1,
    /** Bytes of what nobody needs just now that can stay beside what is needed. */
    spare: () => Math.max(0, 0.8 * line * limit - needed - store.read - store.around - store.passes),
    /** Whether anything asked for has not come. */
    waits: () => coming.length + asked.length + came.length + away > 0,
    /** Whether anything that the page writes itself still waits for that. */
    writes: () => asked.some(({ shape, turn }) => shape.source.written && turn !== last),
    /** The same, but for the last touch of a place's file (drawn.ts). */
    lacks: () =>
      asked.length + came.length + away > 0 ||
      coming.some(({ lots, next }) => lots.some((_, n) => n >= next && needs(lots, n, 1))),
    /** Whether some of a place's file has not come yet. */
    arrives: () => coming.some(({ of }) => !!of),
    /** Whether a shape of a place's file still lacks what the first complete picture of it has. */
    begins: () =>
      coming.some(({ of, lots, next }) => !!of && lots.some((_, n) => n >= next && needs(lots, n))),
    /** Whether anything is on its way that this one asked for. */
    brings: (who: string) =>
      came.some((one) => one.who === who) || [...pending.values()].some((one) => one.who === who),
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
  // Whether an outline is on its way that all else waits for.
  let urges = false
  let calls = 0,
    // When something was last asked for that is no gap.
    wished = 0,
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
  // The same of shapes that are still to come (`expect`).
  let expected = 0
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
    if (outlines.has(name)) oftenFrom = worstFrom = 0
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
        !stays(reader, shape, u) &&
        usedAt(shape, u) <= usedAt(shape, s)
      )
        going.push(nameOf(shape, u))
  }
  // The step that has been of no use the longest. What the card has in use is only known
  // every few frames, so the line is walked once for each time it tells, and only as far as
  // room is needed: with a hundred thousand steps in it, all at once is a frame of its own.
  let going: number[] = [],
    heard = -1,
    queue = idle.walk(),
    // How much may go, as nothing else is left: what was in use a moment ago and what is hardly missed
    // when one turns round, then also outlines and what is plainly missed, and in the end all.
    pressed = 0,
    // The same while it knew what it did before, but for the last resort.
    hard = 0
  const stays = (reader: Reader, shape: Inner, s: number) => {
    if (pressed > 1) return false
    const name = nameOf(shape, s)
    if (outlines.has(name) || (reader.round?.(shape, s) ?? 0) > (pressed ? plainly : 1)) return true
    return !pressed && (kept.has(name) || usedAt(shape, s) > (reader.clock?.() ?? 0) - aMoment)
  }
  const usedAt = (shape: Inner, s: number) => store.reader?.usedAt?.(shape, s) ?? -Infinity
  /** Puts it in line by when it was used last. Whether that is later than where it stood. */
  const wait = (shape: Inner, s: number) => idle.put(nameOf(shape, s), Math.max(0, usedAt(shape, s)))
  /** Just after a leap nothing may go: what is in view now counts as unused until the card has told. */
  const unsure = () => !!store.reader?.unsure?.()
  /** Whether steps of so many bytes can come without anything going, if nothing may. */
  const fitsNow = (bytes: number) => !unsure() || 16 * room.open() > 1.5 * bytes + 1e5
  function oldest(may = 2) {
    const { reader } = store
    if (!reader) {
      for (const name of idle.walk())
        if (!shapes[Math.floor(name / most)].above[name % most]) return name
      return
    }
    if (unsure()) return
    if (reader.heard() !== heard) {
      heard = reader.heard()
      going = []
      queue = idle.walk()
      hard = Math.min(1, pressed)
      pressed = probe?.forgets ? 2 : 0
    }
    if (pressed > may) return
    const stands = (name: number) => {
      const { above, lean } = shapes[Math.floor(name / most)]
      return !!above[name % most] || !!lean?.[name % most]
    }
    while (going.length) {
      const name = going.pop()!
      if (idle.has(name) && !stands(name)) return name
    }
    for (;;) {
      for (;;) {
        const { value: name, done } = queue.next()
        if (done) break
        const shape = shapes[Math.floor(name / most)],
          s = name % most
        if (reader.uses(shape, s) || stays(reader, shape, s)) {
          // It goes to the end.
          idle.put(name, reader.clock?.() ?? 0)
          // Somebody may have used it after it got in line.
        } else if (!wait(shape, s) && !stands(name)) return name
      }
      if (pressed >= may) return
      pressed++
      queue = idle.walk()
    }
  }
  /**
   * Has the steps go that would be next, until there is some room for what comes. A step that goes
   * makes every view choose anew, so whoever does that anyway calls this. Then the picture after it
   * takes in what has come without anything having to go. No more goes than would for that.
   */
  function makeRoom() {
    if (!store.reader) return
    const enough = Math.min(ahead, aheadOf * line * limit)
    const until = performance.now() + 1
    while (16 * room.open() < enough && performance.now() < until) {
      const name = oldest(hard)
      if (name === undefined) return
      drop(name)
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
    wait(shape, s)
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
      else if (unsure() || !dropWhole()) return false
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
    const { corner, rows: list } = piece
    // Its corners lie behind its vertices already.
    const data = new Uint32Array(list.buffer, 0, corners ? 4 * texels : list.length / 4)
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
  // The card has them. Without a reader their corners are still read here.
  function giveBack({ source }: Inner, pieces: Piece[] | Parcel) {
    if (isParcel(pieces)) return spent(pieces.data.buffer)
    if (source.steps && store.reader) for (const { rows } of pieces) spent(rows.buffer)
  }
  const atHand = atHandOf(recalls)
  /** Keeps the pieces of a step, if they are packed, so that nobody has to read them again. */
  function keep(shape: Inner, s: number, pieces: Piece[] | Parcel) {
    if (isParcel(pieces) && !probe?.forgetful) atHand.keep(nameOf(shape, s), pieces)
    else giveBack(shape, pieces)
  }
  function land(shape: Inner, s: number, given: Piece[] | Parcel) {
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
        keep(shape, s, pieces)
        return false
      }
      mine.push(i)
    }
    keep(shape, s, pieces)
    if (had) {
      leanOn(shape)
      store.version++
      return true
    }
    open(shape, s, true, store.reader?.turned)
    if (!shape.users[s]) wait(shape, s)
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
        if (!shape.users[s]) wait(shape, s)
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
    /** The number of that file. */
    of: number
    shape: Inner
    lots: Lot[]
    /** The first lot that is not on the card yet, and its pieces once they are there. */
    next: number
    pieces: ({ which: number[]; pieces: Piece[] | Parcel }[] | undefined)[]
    gone?: boolean
  }
  let coming: Lots[] = [],
    // The number of the last file of a place.
    comesOf = -1
  /**
   * Brings what the file of a place has (drawn.ts). It takes the place of any such file before it.
   * With `keep` nothing of it goes until `keepNone`. Number 0 is no place, but what gives the
   * shapes of the whole scene their outline. It comes beside all others, and who misses some of it
   * meanwhile still asks for that.
   */
  function bringDrawn(of: number, drawn: (shape: Shape) => Lot[] | undefined, keep = false) {
    if (keep) keepNone()
    // Of the same file what is on its way goes on coming.
    if (of && of !== comesOf) for (const one of [...coming]) if (one.of) giveUp(one)
    if (of) comesOf = of
    const comes = new Set(coming.flatMap((one) => (one.of === of ? [one.shape] : [])))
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
      const one: Lots = { of, shape, lots: told, next: 0, pieces: [] }
      coming.push(one)
      const before: number[] = []
      for (const [n, lot] of told.entries()) {
        const all = drawnOf(shape, lot.steps, before)
        before.push(...lot.steps)
        for (const s of lot.steps)
          if (of && !shape.state[s]) {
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
          return {
            which,
            pieces: await cut({ of, part, from, which }, (of ? 1 : beforehand) + 1 / (1 + part)),
          }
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
    if (!one.of) return void store.version++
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
      // That is for the whole scene and no place.
      if (alone && !one.of) continue
      const { shape, lots, pieces } = one
      while (!one.gone && pieces[one.next]) {
        if (enough()) return
        const { steps } = lots[one.next]
        if (!fitsNow(steps.reduce((sum, s) => sum + shape.bytes[s], 0))) break
        const some = pieces[one.next]!
        pieces[one.next] = undefined
        if (some.length && !fill(shape, steps, some)) {
          giveUp(one)
          break
        }
        if (++one.next < lots.length) continue
        one.gone = true
        coming = coming.filter((other) => other !== one)
      }
    }
  }
  /** Asks for what is missing in steps that came with gaps, for when nobody waits for anything else. */
  function mend(bytes: number, which: Iterable<Inner> = gappy, by = 1e-3) {
    for (const shape of which) {
      if (!gappy.has(shape)) continue
      const { begin, here, place } = shape
      for (let s = 0; s < here.length && bytes > 0; s++) {
        if (!here[s] || mending.has(nameOf(shape, s))) continue
        let gap = false
        for (let i = begin[s]; i < begin[s + 1] && !gap; i++) gap = place[i] < 0
        if (!gap) continue
        mending.add(nameOf(shape, s))
        bytes -= shape.bytes[s]
        want({ shape, step: s, by, call: Infinity, who: 'gaps' })
      }
    }
  }
  const mending = new Set<number>()
  let heavy: [Inner, number][] = [],
    weighed = -1
  /**
   * Shapes that are drawn finer than anyone needs because of their gaps, those first that waste most.
   * Every copy is drawn that fine: a sprig with 20,000 of them wastes more than any house. Of those
   * that are needed so fine it is only certain that one is.
   */
  function wasteful(reader: Reader, least = 0) {
    if (reader.heard() !== weighed) {
      weighed = reader.heard()
      const waste: [Inner, number][] = []
      for (const shape of gappy) {
        let sum = 0
        const { bytes, copies = 1 } = shape
        shape.lean?.forEach(
          (on, s) => on && (sum += bytes[s] * (reader.uses(shape, s) ? copies - 1 : copies)),
        )
        if (sum) waste.push([shape, sum])
      }
      heavy = waste.sort((a, b) => b[1] - a[1])
    }
    const some = least ? heavy.filter(([, sum]) => sum >= least) : heavy
    return some.map(([shape]) => shape)
  }
  function fillGaps(bytes: number) {
    if (!gappy.size || probe?.gaps || (alone && !store.burdened)) return
    const wasting =
      store.reader && (store.burdened || (store.mends && !store.arriving))
        ? wasteful(store.reader, store.burdened ? 0 : dear)
        : []
    if (store.burdened || wasting.length) {
      if (mending.size >= inPassing) return
      const from = asked.length
      mend(Math.max(aLittle, Math.min(1e6, shareOfGaps * bytes)), wasting, gapsGo)
      // They don't stand in line with the others.
      let roomy = true
      for (const one of asked.splice(from))
        if (roomy) roomy = fetch(one)
        else forget(one)
    } else if (store.mends && calls - wished > settled && !store.waits() && !store.crowded()) mend(1e6)
  }

  function counted({ shape, step, who }: { shape: Inner; step: number; who: string }) {
    if (!store.counts) return
    const name = nameOf(shape, step)
    const one = (store.counts[who] ??= { sent: 0, again: 0 })
    one.sent += shape.bytes[step]
    if (once.has(name)) one.again += shape.bytes[step]
    once.add(name)
  }

  /**
   * Take a shape in. Its simplest pieces are sent at once. A mass of leaves says how `wide` it is in
   * metres (`putRight`).
   */
  async function add(
    head: Uint32Array<ArrayBuffer>,
    source: Source,
    everywhere?: Everywhere,
    wide?: number,
    rough = 1,
  ) {
    const pieces = readPieces(head)
    if (wide) pieces.steps = putRight(pieces, wide)
    // All that chooses goes by these, on the card and here. What has to be there always goes by the true ones.
    const real = pieces.steps.filter((_, i) => i % 5 === 4)
    const other = rough !== 1 || (strict !== 1 && !!pieces.lines?.some(Boolean))
    if (other) pieces.steps = asSeen(pieces, rough, Math.max(strict, 1 / rough))
    const shape = readied(pieces, source, readerOf) as Inner
    if (other) shape.real = real
    shape.everywhere = everywhere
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
    const mine = needed - before + bytes.reduce((a, b) => a + b, 0)
    whole += mine
    expected = Math.max(0, expected - mine)
    let high = rows
    while (high < limit && high * line < whole + expected) high *= 2
    lay()
    if (high > rows) resize(Math.min(limit, high))
    await ready
    const simplest = (await shape.read(-1)) as Piece[]
    for (let i = 0; i < many; i++)
      if (!put(shape, i, simplest[i])) throw Error('No room on the card for the simplest shapes')
    return shape as Shape
  }
  /** Shapes with so many bytes come later, and may find the room for them then. */
  function expect(bytes: number) {
    expected += bytes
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
      pending.delete(nameOf(mine, s))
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
    if (gone || store.deaf.has(who)) return
    // What stays wherever one goes comes by itself, and most of it is hidden from where somebody is going.
    if (who === 'goal') {
      withoutOutline()
      if (outlines.has(nameOf(shape as Inner, step)) && (by /= 4) < 1) return
    }
    if (state[step]) {
      // It may have been asked for by somebody who misses it less, such as a mirror. What stands on
      // it can't be drawn before it is there, so it comes no later than that. What a place is known
      // to need waits in the measure of its list until somebody is there.
      const one = state[step] === 1 ? pending.get(nameOf(shape as Inner, step)) : undefined
      if (!one && alone) {
        if (state[step] === 1) layInFor(shape as Inner, step, by, who)
        else if (!(shape as Inner).here[step]) askUnder(shape as Inner, step, by, who)
      }
      if (!one || (!arrived && one.who === 'first' && who !== 'outline')) return
      if (one.call < calls) [one.call, one.at] = [calls, performance.now()]
      one.guess &&= guesses.has(who)
      const turn = turnFor(who, by)
      const sooner = turn < one.turn
      if (sooner) [one.turn, one.who] = [turn, who]
      if (turn === firstly) told = true
      if (by <= 1.001 * one.by && !(alone && sooner)) return
      one.by = Math.max(one.by, by)
      by = one.by
      waitsFor(one)
      if (one.reads) void Promise.resolve(shape.read(step, by)).catch(() => {})
      askUnder(shape as Inner, step, by, who)
      return
    }
    // Nothing can go before the card tells anew what it uses. Asking until then is in vain.
    if (starved && store.reader) {
      if (store.reader.heard() === fullAt) return
      starved = false
    }
    state[step] = 1
    wished = calls
    store.reader?.turned(shape, step)
    want({ shape: shape as Inner, step, by, call: who === 'outline' ? Infinity : calls, who })
    askUnder(shape as Inner, step, by, who)
  }
  /** What has come already for somebody who has to wait is laid in for whoever has a turn. */
  function layInFor(shape: Inner, step: number, by: number, who: string) {
    const turn = turnFor(who, by)
    const one = came.find((one) => one.shape === shape && one.step === step)
    if (!one || turn >= one.turn) return
    Object.assign(one, { turn, who, by: Math.max(one.by, by) })
    if (turn === firstly) told = true
    waitsFor(one)
    askUnder(shape, step, one.by, who)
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
        want({ shape, step, by: roughness(shape, step), call: Infinity, who: 'first' })
      }
    }
  }
  /** Asked in every picture, and most of them have long come. */
  function skipWhatIsHere() {
    while (worst?.[worstFrom]?.shape.state[worst[worstFrom].step] === 2) worstFrom++
  }
  function withoutOutline() {
    if (worst) return worst
    outlines.clear()
    worst = []
    often = []
    for (const shape of shapes) {
      if (shape.gone) continue
      const { outline = Infinity } = shape.everywhere ?? {}
      const later = shape.everywhere ? laterOf(shape.everywhere, shape) : Infinity
      const stays = stayed?.(shape)
      for (let step = 0; step < shape.state.length; step++) {
        const error = realError(shape, step)
        const off = error >= outline ? 1 + error : offWithout(shape, step, metre)
        if (off) worst.push({ shape, step, off })
        else if (error >= later || stays?.(step)) often.push({ shape, step, error })
        else continue
        outlines.add(nameOf(shape, step))
      }
    }
    // Asked for in the order in which it lies in the files, all of it comes in a few long parts.
    const lies = new Map(
      often.map((one) => [one, one.shape.source.lies?.(one.shape.at[one.shape.begin[one.step]]) ?? -1]),
    )
    often.sort((a, b) => lies.get(a)! - lies.get(b)! || b.error - a.error)
    oftenFrom = worstFrom = 0
    shading = often.filter(({ shape }) => shape.everywhere?.shade)
    if (stayed) {
      let bytes = 0
      const end = often.findIndex(
        ({ shape, step }) => (bytes += shape.bytes[step]) > settledIn * line * limit,
      )
      if (end >= 0) for (const { shape, step } of often.splice(end)) outlines.delete(nameOf(shape, step))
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
      if (shape.state[step] === 2) continue
      const by = missed(shape, shape.steps[5 * step + 4])
      if (!by) continue
      ask(shape, step, by < glaring ? by : foremost + by, 'outline')
      if (by >= glaring) urges = true
    }
  }
  /**
   * Whether one of those that `counts` names, or of what stands everywhere, still lacks its outline or
   * its `shade`. They are asked for, unless `quiet`.
   */
  function shapeless(counts: (shape: Shape) => boolean, quiet: boolean) {
    let some = false
    const all = withoutOutline()
    skipWhatIsHere()
    for (let i = worstFrom; i < all.length; i++) {
      const { shape, step, off } = all[i]
      if (shape.state[step] === 2) continue
      if (shape.everywhere?.outline === undefined && !counts(shape)) continue
      if (quiet) return true
      some = true
      ask(shape, step, beforehand * (1 + off), 'outline')
    }
    for (const { shape, step } of shading) {
      if (shape.state[step] === 2 || !counts(shape)) continue
      if (quiet) return true
      some = true
      ask(shape, step, beforehand, 'outline')
    }
    return some
  }
  /** The same for all shapes there are, a few at a time while there is room. */
  function outlineAll() {
    if (alone) return
    // What their file has need not come step by step.
    if (store.crowded() || starved || coming.some(({ of }) => !of)) return
    let free = quietly
    for (const { who } of pending.values()) if (who === 'outline') free--
    let left = 0
    const all = withoutOutline()
    skipWhatIsHere()
    for (let i = worstFrom; i < all.length; i++) {
      const { shape, step, off } = all[i]
      if (shape.state[step] === 2) continue
      left++
      // Of thousands that are still to come only the next are looked at in each picture.
      if (free <= 0) break
      if (shape.state[step]) continue
      free--
      ask(shape, step, beforehand * (1 + off), 'outline')
    }
    if (left) return
    outlineTold.splice(0).forEach((done) => done())
    // Then what copies stand of all over the place, so that it is there already wherever one goes.
    while (often[oftenFrom]?.shape.state[often[oftenFrom].step] === 2) oftenFrom++
    for (let i = oftenFrom; i < often.length && free > 0; i++) {
      const { shape, step } = often[i]
      if (shape.state[step]) continue
      free--
      ask(shape, step, someday, 'outline')
    }
  }
  /** Has them all come from now on, and tells when they are there. */
  function outlinesNow() {
    store.outlined = true
    return new Promise<void>((done) => outlineTold.push(done))
  }
  const outlineTold: (() => void)[] = []
  /**
   * Tells which steps come by and by once all outlines are there, the roughest first, and stay for good. So
   * whoever goes far or high finds them there. Called again it looks at every shape anew.
   */
  function stay(which: NonNullable<typeof stayed>) {
    stayed = which
    worst = undefined
  }
  /**
   * Whoever set out is there. From now on the views tell what is missed, and what was only known to
   * be needed counts no more than they say of anything as rough. Much of it may be hidden.
   */
  function arrive() {
    if (arrived) return
    arrived = true
    for (const one of asked)
      if (one.who === 'first') {
        one.by /= first
        waitsFor(one)
      }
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
    for (const u of shape.under[step]) {
      if (shape.state[u] < 2) ask(shape, u, 1.01 * by, who)
      // It came early itself, so what it stands on is what is missed.
      else if (!shape.here[u]) askUnder(shape, u, 1.01 * by, who)
    }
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
  function forget({ shape, step, pieces }: { shape: Inner; step: number; pieces?: Piece[] | Parcel }) {
    // What waited for room is still at hand when somebody asks again.
    if (pieces) keep(shape, step, pieces)
    // One that is there but for some gaps stays as it is, also if it was on its way when it came.
    mending.delete(nameOf(shape, step))
    pending.delete(nameOf(shape, step))
    if (shape.state[step] === 2) return
    shape.state[step] = 0
    store.reader?.turned(shape, step)
  }
  /**
   * Send up to so many bytes of what was asked for, what is missed most first, and take no
   * longer than so many milliseconds. Both may be more while something is far too rough.
   */
  function load(bytes: number, long = Infinity) {
    if ([...asked, ...came].some(({ by, who }) => by > urgent && who !== 'gaps')) {
      bytes *= hurry
      long *= hurry
    }
    const until = performance.now() + long
    calls++
    fillGaps(bytes)
    if (store.reader) judge(store.reader)
    // Finer again, but only if that will fit, or it would go back and forth for ever. A
    // tenth finer takes a fifth more room at the most.
    else if (store.strain > 1 && ++strained % 10 === 0 && 1.25 * needed < 0.8 * line * limit)
      store.strain = Math.max(1, store.strain / 1.1)
    // By one look at the clock: whatever leaves the queue has to be forgotten, or nobody can ask for it again.
    const now = performance.now()
    const nobody = ({ call, at, guess, turn }: Asked) =>
      calls - call > patience &&
      // Whoever has to wait for a new place has not stopped asking.
      (guess || !alone || turn === firstly) &&
      (guess || now - at > patient)
    const old = asked.filter(nobody)
    if (old.length) {
      asked = asked.filter((one) => !nobody(one))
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
    return send(bytes, until)
  }
  /**
   * Go on with it before the next picture, for when much of this one is too rough: whoever reads
   * runs out of work long before a picture of 40 ms is over. What to ask for next is only judged
   * with a picture.
   */
  function feed(bytes: number, long: number) {
    return send(bytes, performance.now() + long)
  }
  /**
   * While a new place comes, only what it needs is read and laid in (`turnFor`). What others wait for is
   * called off where that is still possible, and goes on once the place is whole. `elsewhere` says that
   * somebody has leapt.
   */
  function only(on: boolean, elsewhere = false) {
    if (on === alone && !elsewhere) return
    alone = on
    told = false
    if (on) {
      // What was seen before a leap is missed no more, whoever asked for it.
      if (elsewhere)
        for (const one of [...pending.values(), ...came])
          if (one.who !== 'first' && one.by < foremost) one.turn = last
      for (const one of pending.values())
        if (one.turn !== firstly) {
          waitsFor(one)
          if (!one.reads || one.aside) continue
          one.aside = true
          aside++
          void Promise.resolve(one.shape.read(one.step, 0)).catch(() => {})
        }
      // What has come but isn't laid in yet waits just like them.
      for (const one of came) if (one.turn !== firstly) waitsFor(one)
      // And what came early shows only with what it stands on, which may hang.
      for (const name of early) store.reader?.waits?.(shapes[Math.floor(name / most)], name % most, 0)
      return
    }
    for (const one of [...pending.values(), ...came]) if (one.turn !== firstly) waitsFor(one)
    for (const one of asked) if (one.turn !== firstly) [one.call, one.at] = [calls, performance.now()]
  }
  /** Reads a step that was asked for, or takes it in if it is at hand. False if there is no room. */
  function fetch(one: Asked) {
    const { shape, step, by, who } = one
    const part = atHand.take(nameOf(shape, step)) ?? shape.read(step, by)
    if (!(part instanceof Promise)) {
      if (!fitsNow(shape.bytes[step]))
        return (void came.push({ shape, step, by, pieces: part, who, turn: one.turn }), true)
      pending.delete(nameOf(shape, step))
      if (!land(shape, step, part)) return false
      counted({ shape, step, who })
    } else {
      away++
      one.reads = true
      const name = nameOf(shape, step)
      part
        .then(
          (pieces) => {
            lost.delete(name)
            if (pending.get(name) === one) pending.delete(name)
            came.push({ shape, step, by: one.by, pieces, who: one.who, turn: one.turn })
          },
          (error) => {
            // It was called off for a new place, and waits its turn again.
            if (error?.name === 'AbortError' && pending.get(name) === one && !shape.gone) {
              one.reads = false
              return void asked.push(one)
            }
            // A line that drops is back soon. A file that is not there is asked for less and less.
            const times = lost.get(name) ?? 0
            if (pending.get(name) === one) pending.delete(name)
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
        .finally(() => {
          away--
          if (one.aside) aside--
          one.aside = false
        })
    }
    return true
  }
  function send(bytes: number, until: number) {
    const before = store.sent,
      begun = performance.now()
    let full = false
    // Whatever else there is to do, each picture gets something done.
    const over = (share = 1) =>
      store.sent > before &&
      (store.sent - before >= share * bytes || performance.now() - begun > share * (until - begun))
    // What nobody misses yet comes after all that somebody does.
    const sooner = (a: { turn: number }, b: { turn: number }) => (alone ? b.turn - a.turn : 0)
    asked.sort((a, b) => sooner(a, b) || +b.guess - +a.guess || a.by - b.by)
    came.sort((a, b) => sooner(a, b) || a.by - b.by)
    // What throws shade goes while the eye lacks nothing, a little at a time as it may at any moment.
    const eye = alone && (!told || [...pending.values()].some(({ turn }) => turn === firstly))
    const room = eye ? 0 : fewAtOnce + aside
    const hangs = ({ turn }: { turn: number }) => alone && (turn === last || (turn === then && !room))
    if (urges) urges = [...pending.values()].some(({ by }) => by >= foremost)
    const fetchSome = (guesses: boolean) => {
      // What the page writes itself waits for no line, but takes time that what has come needs as well.
      const share = came.length ? 1 / 2 : 1
      for (let i = asked.length - 1; i >= 0 && !full && !over(share); i--) {
        const next = asked[i]
        // They stand in the order of their turns.
        if ((next.guess && !guesses) || (alone && next.turn === last)) return
        // The shade of leaves that the page writes keeps nobody from the line, so it comes right behind them.
        if (!next.shape.source.written && hangs(next)) continue
        const waits =
          next.by < foremost &&
          (urges || away >= (alone && next.turn !== firstly ? room : atOnce + aside))
        if (waits && !next.shape.source.written) continue
        asked.splice(i, 1)
        // The file of a place may have brought it while it waited, and then its gaps can wait as well.
        if (next.who !== 'gaps' && next.shape.state[next.step] === 2) forget(next)
        else full = !fetch(next)
      }
    }
    // To ask for something takes no time, so it never waits for what is being laid in. Only what is at
    // hand already goes to the card right here.
    fetchSome(false)
    // What was asked for and the files of whole places share the time.
    if (!full) takeIn(() => over(came.length ? 1 / 2 : 1))
    const filed = store.sent
    const lays = () => fitsNow(came.at(-1)!.shape.bytes[came.at(-1)!.step])
    while (came.length && !full && !hangs(came.at(-1)!) && lays() && (store.sent === filed || !over())) {
      const next = came.pop()!
      full = !land(next.shape, next.step, next.pieces)
      if (!full) counted(next)
    }
    if (!full) takeIn(over)
    // Guesses do cost time once they come, so they get only what is left of this picture's.
    fetchSome(true)
    lay()
    // What is still wanted will be asked for again.
    if (full && !unsure()) {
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
  resize(Math.min(limit, 512))
  return store
}
export type Store = ReturnType<typeof storeOf>

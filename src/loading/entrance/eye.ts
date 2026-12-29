import { cloudDrift } from '../../light/drift.ts'
import { resized, type Part, type Size } from './size.ts'

// The numbers of the entrance that hang on the visitor's eye, for any other eye.

/** Columns first, as the card has them. */
export type Matrix = ArrayLike<number>
/** From the scene to the eye, and from there to the picture. */
export type Eye = {
  view: Matrix
  lens: Matrix
  /** What the clock of the scene says, by which leaves, flags and clouds move. */
  seconds?: number
  /** When it looks, in seconds. By that it gets used to the light. */
  time?: number
  /** How many dots the picture has. */
  size?: Size
  /** With how many dots the scene is drawn for one of the picture's, along each side: fewer while one moves. */
  across?: number
  /** What the last step keeps from picture to picture. */
  held?: Held
}
export const kinds = [
  ...(['view', 'lens', 'clip', 'world', 'fromLens', 'fromClip'] as const),
  /** Of the picture before, and half of what was drawn of the scene then. */
  ...(['past', 'pastAcross', 'half'] as const),
  /** Where a mesh stands for the eye, how its front turns, and where light comes from. */
  ...(['stands', 'turns', 'way'] as const),
  /** Where the eye is, and the six sides of what it sees. */
  ...(['at', 'sides'] as const),
  /** How wide the lens is and where its middle lies, as the chooser asks for it. */
  'across',
  /** What a dot is wide in a metre's distance, how much rougher shapes may be while one moves, and both. */
  ...(['slope', 'rough', 'roughSlope'] as const),
  /** The clock, and how far the clouds have gone by then. */
  ...(['clock', 'drift'] as const),
  /** Where the eye is on the ground, how it is turned, and what the last steps ask of its lens. */
  ...(['flat', 'turned', 'ray', 'focal'] as const),
  /** A part of the window or of what is drawn of the scene, or one over it. */
  'dots',
  /** How much coarser than the picture the scene is, for what is painted on things. */
  'grain',
  /**
   * What the last steps ask about the picture before: where a dot was in it, whether there is none, how
   * much of it to leave at least, how sharp to draw, how long ago it was, and what it had fewer dots for.
   */
  ...(['back', 'fresh', 'rest', 'crisp', 'lapse', 'scarce', 'lacked'] as const),
] as const
export type Kind = (typeof kinds)[number]
/**
 * A number to write: in a run of numbers of the picture, or in a buffer that the picture leaves
 * alone. `was` is what it was for the eye of the record, where the new one is made from it. The card may put
 * some of them in place itself (src/marquetry/again.ts), so they stand in `more` as well: where each
 * one lies in another run, or -1.
 */
export type Mark = {
  kind: Kind
  at: number
  was?: number[]
  of?: (Part | null)[]
  more?: [run: number, at: number[]]
} & ({ run: number; id?: undefined } | { id: number; run?: undefined })

export function times(a: Matrix, b: Matrix) {
  const out = new Float64Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[4 * c + r] += a[4 * k + r] * b[4 * c + k]
  return out
}
export function inverse(m: Matrix) {
  const rows = [0, 1, 2, 3].map((r) => [
    ...[0, 1, 2, 3].map((c) => m[4 * c + r]),
    ...[0, 1, 2, 3].map((c) => +(c === r)),
  ])
  for (let c = 0; c < 4; c++) {
    let best = c
    for (let r = c; r < 4; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[best][c])) best = r
    ;[rows[c], rows[best]] = [rows[best], rows[c]]
    const by = rows[c][c]
    for (let k = 0; k < 8; k++) rows[c][k] /= by
    for (let r = 0; r < 4; r++) {
      const more = rows[r][c]
      if (r !== c) for (let k = 0; k < 8; k++) rows[r][k] -= more * rows[c][k]
    }
  }
  return Float64Array.from({ length: 16 }, (_, i) => rows[i % 4][4 + (i >> 2)])
}
/** The planes of what shows, as the chooser asks for them: right, left, below, above, far, near. */
const planes = [
  [-1, 0],
  [1, 0],
  [1, 1],
  [-1, 1],
  [-1, 2],
  [1, 2],
]
function sides(clip: Matrix) {
  return planes.flatMap(([way, i]) => {
    const p = [0, 1, 2, 3].map((c) => clip[4 * c + 3] + way * clip[4 * c + i])
    const long = Math.hypot(p[0], p[1], p[2])
    return p.map((x) => x / long)
  })
}
const same = (a: Matrix, b: Matrix) => Array.prototype.every.call(a, (x, i) => x === b[i])
type Held = { rest: number; crisp: number; scarce: number; lacked: number; finer: number }
const easing = 0.08
/** The picture settles once the eye rests, as in src/renderer/steady.ts. */
export function heldFor(eye: Eye, before?: Eye): Held {
  const { across = 1, time = 0 } = eye
  const stands = !!before && same(eye.view, before.view) && same(eye.lens, before.lens)
  const last = before?.held ?? { crisp: 0, lacked: 0, finer: time }
  const few = across < 1
  const moves = few || !stands
  // Finer pictures come softly.
  const finer = across > (before?.across ?? (before ? 1 : 0)) ? time : last.finer
  const eases = time - finer >= 0 && time - finer < 4 * easing
  const soft = 1 - Math.exp(-Math.min(0.05, Math.max(0.008, time - (before?.time ?? time))) / easing)
  const rest = moves ? 0 : eases ? soft : 0.5
  const stays = eases ? 1 - rest : 0.6
  const crisp = last.crisp < 0.02 ? 0 : last.crisp
  return {
    ...{ rest, finer },
    crisp: before && moves ? 0.7 : crisp * stays,
    scarce: few ? (stands ? 0.05 : 0.25) : 0,
    lacked: few ? 1 / across - 1 : moves ? 0 : last.lacked * stays,
  }
}
/** How many dots of the scene are drawn. */
export const drawnOf = ([w, h]: Size, across = 1): Size => [
  Math.floor(w * across),
  Math.floor(h * across),
]
const acrossOf = ({ lens }: Eye) => [lens[0], lens[5], lens[8], lens[9]]
/** Half of what is drawn of the scene. */
export const halfOf = ({ size, across }: Eye) =>
  size ? drawnOf(size, across).map((n) => Math.ceil(n / 2)) : [1, 1]
/** Shapes are chosen for a picture this high at most (`height` in src/marquetry/joined.ts). */
const chosenFor = 1300
/** Half a dot of a scene with fewer is as far as anyone can see (`rougherFor` there). */
const roughOf = ({ size, across }: Eye) =>
  size ? Math.max(1, Math.min(chosenFor, size[1]) / drawnOf(size, across)[1]) : 1
const sizesOf = ({ size, across }: Eye) => size && ([size, drawnOf(size, across)] as const)
/** Says what a number is for `eye`, if `first` is the eye of the record. */
export function seenBy(eye: Eye, first: Eye, before?: Eye) {
  const world = inverse(eye.view)
  const clip = times(eye.lens, eye.view)
  const turn = times(eye.view, inverse(first.view))
  const turned = (x: number, y: number, z: number) =>
    [0, 1, 2].map((r) => turn[r] * x + turn[4 + r] * y + turn[8 + r] * z)
  const m = inverse(eye.lens)
  const now = sizesOf(eye)
  const then = sizesOf(first)
  const known = {
    view: eye.view,
    lens: eye.lens,
    clip,
    world,
    fromLens: m,
    fromClip: inverse(clip),
    past: (before ?? eye).view,
    at: world.subarray(12, 15),
    sides: sides(clip),
    across: acrossOf(eye),
    pastAcross: acrossOf(before ?? eye),
    half: halfOf(before ?? eye),
    flat: [world[12], world[14]],
    turned: [0, 4, 8].flatMap((c) => [world[c], world[c + 1], world[c + 2], 0]),
    ray: [2 * m[0], 2 * m[5], m[12] - m[0], m[13] - m[5]],
  }
  return (kind: Kind, was: number[] = [], of: (Part | null)[] = []): ArrayLike<number> => {
    if (kind === 'stands') return times(turn, was)
    if (kind === 'way') return [...turned(was[0], was[1], was[2]), ...was.slice(3)]
    if (kind === 'clock') return [eye.seconds ?? was[0]]
    if (kind === 'drift') return eye.seconds === undefined ? was : cloudDrift(eye.seconds)
    if (kind === 'slope') return [(was[0] * first.lens[5]) / eye.lens[5]]
    if (kind === 'rough') return [(was[0] * roughOf(eye)) / roughOf(first)]
    if (kind === 'roughSlope')
      return [(((was[0] * first.lens[5]) / eye.lens[5]) * roughOf(eye)) / roughOf(first)]
    if (kind === 'dots') return now && then ? was.map((x, i) => resized(x, of[i], then, now)) : was
    if (kind === 'grain') return [eye.across ?? 1, Math.log2(eye.across ?? 1)]
    if (kind === 'focal') return [(eye.lens[5] * (now ?? then!)[1][1]) / 2]
    if (kind === 'back') return times(before ? times(before.lens, before.view) : clip, known.fromClip)
    if (kind === 'fresh') return [+!before]
    if (kind === 'rest' || kind === 'crisp' || kind === 'scarce' || kind === 'lacked')
      return [eye.held?.[kind] ?? 0]
    if (kind === 'lapse') {
      const past = (eye.time ?? 0) - (before?.time ?? 0)
      return [before && past > 0 && past <= 1 ? past : -1]
    }
    // Three columns of three, each with a number more that nobody reads.
    if (kind === 'turns')
      return [0, 4, 8].flatMap((c) => [...turned(was[c], was[c + 1], was[c + 2]), was[c + 3] ?? 0])
    return known[kind]
  }
}

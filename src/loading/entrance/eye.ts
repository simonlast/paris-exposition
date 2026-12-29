import { cloudDrift } from '../../light/drift.ts'

// The numbers of the entrance that hang on the visitor's eye, for any other eye.

/** Columns first, as the card has them. */
export type Matrix = ArrayLike<number>
/** From the scene to the eye, and from there to the picture. */
export type Eye = {
  view: Matrix
  lens: Matrix
  /** What the clock of the scene says, by which leaves, flags and clouds move. */
  seconds?: number
}
export const kinds = [
  ...(['view', 'lens', 'clip', 'world', 'fromLens', 'fromClip'] as const),
  /** Of the picture before. */
  'past',
  /** Where a mesh stands for the eye, how its front turns, and where light comes from. */
  ...(['stands', 'turns', 'way'] as const),
  /** Where the eye is, and the six sides of what it sees. */
  ...(['at', 'sides'] as const),
  /** How wide the lens is and where its middle lies, as the chooser asks for it. */
  'across',
  /** What a dot is wide in a metre's distance. */
  'slope',
  /** The clock, and how far the clouds have gone by then. */
  ...(['clock', 'drift'] as const),
] as const
export type Kind = (typeof kinds)[number]
/**
 * A number to write: in a run of numbers of the picture, or in a buffer that the picture leaves
 * alone. `was` is what it was for the eye of the record, where the new one is made from it. The card may put
 * some of them in place itself (src/marquetry/again.ts), so they stand in `more` as well: where each
 * one lies in another run, or -1.
 */
export type Mark = { kind: Kind; at: number; was?: number[]; more?: [run: number, at: number[]] } & (
  { run: number; id?: undefined } | { id: number; run?: undefined }
)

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
/** Says what a number is for `eye`, if `first` is the eye of the record. */
export function seenBy(eye: Eye, first: Eye, before: Eye = eye) {
  const world = inverse(eye.view)
  const clip = times(eye.lens, eye.view)
  const turn = times(eye.view, inverse(first.view))
  const turned = (x: number, y: number, z: number) =>
    [0, 1, 2].map((r) => turn[r] * x + turn[4 + r] * y + turn[8 + r] * z)
  const known = {
    view: eye.view,
    lens: eye.lens,
    clip,
    world,
    fromLens: inverse(eye.lens),
    fromClip: inverse(clip),
    past: before.view,
    at: world.subarray(12, 15),
    sides: sides(clip),
    across: [eye.lens[0], eye.lens[5], eye.lens[8], eye.lens[9]],
  }
  return (kind: Kind, was: number[] = []): ArrayLike<number> => {
    if (kind === 'stands') return times(turn, was)
    if (kind === 'way') return [...turned(was[0], was[1], was[2]), ...was.slice(3)]
    if (kind === 'clock') return [eye.seconds ?? was[0]]
    if (kind === 'drift') return eye.seconds === undefined ? was : cloudDrift(eye.seconds)
    if (kind === 'slope') return [(was[0] * first.lens[5]) / eye.lens[5]]
    // Three columns of three, each with a number more that nobody reads.
    if (kind === 'turns')
      return [0, 4, 8].flatMap((c) => [...turned(was[c], was[c + 1], was[c + 2]), was[c + 3] ?? 0])
    return known[kind]
  }
}

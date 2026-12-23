import * as T from 'three'

// Large shapes come in two parts. The site opens with a light version, which looks
// the same from far away, and the full one follows by place, nearest first. The
// build decides which shapes, for all of them by the same measure (tools/light.mjs).
// Whoever derives a geometry from another, or counts its triangles, has to ask here.

/** What is known of a full shape while its light version stands in. */
export type Note = {
  /** The file it is in, and which of the shapes there it is. */
  file: number
  at: number
  vertices: number
  corners: number
  /** How far the light version strays from it, in metres. */
  error: number
  /** From this far away nothing is missing, however large the picture. */
  far: number
}
export type Later = Note & {
  /** What was done to the light version since, to do to the full one. */
  steps: ((full: T.BufferGeometry) => T.BufferGeometry)[]
}
const notes = new WeakMap<T.BufferGeometry, Later>()

export const comesLater = (light: T.BufferGeometry, note: Note) =>
  void notes.set(light, { ...note, steps: [] })
/** The note on a geometry that is only a light version. */
export const laterOf = (g: T.BufferGeometry) => notes.get(g)
/** The number of corners once the shape is there. */
export const cornersOf = (g: T.BufferGeometry) =>
  notes.get(g)?.corners ?? (g.index ?? g.attributes.position).count

/** `next` was made from `g`. The full shape will go the same way. */
export function followsFrom(
  g: T.BufferGeometry,
  next: T.BufferGeometry,
  step?: Later['steps'][0],
  size?: (note: Note) => Pick<Note, 'vertices' | 'corners'>,
) {
  const note = notes.get(g)
  if (note)
    notes.set(next, { ...note, ...size?.(note), steps: step ? [...note.steps, step] : note.steps })
  return next
}

/** From how far away a light version looks the same. `focal` is in pixels. */
export const reachOf = ({ error, far }: Pick<Note, 'error' | 'far'>, focal: number) =>
  // It may stray nine tenths of a pixel, as the versions of tiers.ts do.
  Math.max(far, (error * focal) / 0.9)

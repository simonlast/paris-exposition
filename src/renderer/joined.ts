// The door to Marquetry, with what this scene has settled for it.
import type * as T from 'three'
import { joining, type Find } from '../marquetry/joined.ts'
import { atOnce } from '../marquetry/turns.ts'
import { quality, fineRough, within } from './quality.ts'
import { sunOnly } from './cast.ts'

export * from '../marquetry/joined.ts'

// The height of a view in pixels when steps are chosen.
export const viewHeight = 1300

/** Joins everything in the scene, with turns for others. The visitor's own camera is on layer 3. */
export const joinInTurns = (
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  fine = false,
  more = false,
  find?: Find,
) => {
  // Trees came last, so that what stands before them hid them. The card now finds out by itself
  // which of their leaves show, if they are drawn with everything else.
  if (fine) for (const o of scene.children) if (/^Trees \d/.test(o.name)) o.renderOrder = 0
  return joining(renderer, scene, {
    fine,
    more,
    find,
    height: viewHeight,
    error: quality.error,
    least: quality.least,
    shade: quality.shade,
    shadeRough: quality.shade / fineRough,
    strict: Math.max(1, quality.error / quality.lines),
    room: quality.shapes,
    stays: { from: quality.from, within },
    each: quality.each,
    recalls: quality.recalls,
    isEye: (camera) => camera.layers.isEnabled(3),
    sunLayer: sunOnly,
  })
}
export const joinParts = (...all: Parameters<typeof joinInTurns>) => atOnce(joinInTurns(...all))

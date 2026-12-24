// The door to Marquetry, with what this scene has settled for it.
import type * as T from 'three'
import { changesAlways, joining, runsOn, type Find } from '../marquetry/joined.ts'
import { atOnce } from '../marquetry/turns.ts'
import { sunOnly } from './cast.ts'

export * from '../marquetry/joined.ts'

// The height of a view in pixels when versions are chosen.
export const viewHeight = 1300
// How trees and lamps pass from one form to the next.
changesAlways('handoff')
changesAlways('levelMix')
// The shade that is kept for every corner of the bridge front.
runsOn('lightOffset')

/** Joins everything in the scene, with turns for others. The visitor's own camera is on layer 3. */
export const joinInTurns = (
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  fine = false,
  more = false,
  find?: Find,
) =>
  joining(renderer, scene, {
    fine,
    more,
    find,
    height: viewHeight,
    isEye: (camera) => camera.layers.isEnabled(3),
    sunLayer: sunOnly,
  })
export const joinParts = (...all: Parameters<typeof joinInTurns>) => atOnce(joinInTurns(...all))

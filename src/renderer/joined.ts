// The door to Marquetry, with what this scene has settled for it.
import type * as T from 'three'
import { changesAlways, joinParts as join, runsOn, type Find } from '../marquetry/joined.ts'
import { sunOnly } from './cast.ts'

export * from '../marquetry/joined.ts'

// The height of a view in pixels when versions are chosen.
export const viewHeight = 1300
// How trees and lamps pass from one form to the next.
changesAlways('handoff')
changesAlways('levelMix')
// The shade that is kept for every corner of the bridge front.
runsOn('lightOffset')

/** Joins everything in the scene. The visitor's own camera is on layer 3. */
export const joinParts = (
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  fine = false,
  more = false,
  find?: Find,
) =>
  join(renderer, scene, {
    fine,
    more,
    find,
    height: viewHeight,
    isEye: (camera) => camera.layers.isEnabled(3),
    sunLayer: sunOnly,
  })

import * as T from 'three'
import type { Card } from '../marquetry/gl.ts'
import { beatsOn, foreseen, middleOf, told } from '../marquetry/beats.ts'
import { betweenOn } from '../marquetry/between.ts'
import { walkingEye, type View } from '../world/model.ts'

// The walk where the card needs several turns of the screen for a picture: each is drawn for where the eye
// will be while it is shown, a little larger than the window, and moved to where the eye is at every turn.

/** So much more is drawn beyond each edge, as a share of the width. Turning brings it into sight. */
const beyond = 0.02
/**
 * No picture is turned by more degrees than this to follow the eye. Whoever flicks the view about faster than
 * could be foreseen waits for the next one, as with every picture before, and never sees what was not drawn.
 */
const furthest = 4
/** A leap of so many metres is no way that one could follow. */
const leap = 60

/** The shorter way round from one direction to another. */
export const round = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180

/** The view that can be shown with a picture drawn for `kept`. */
export function within<V extends View>(v: V, kept: View): V {
  if (Math.hypot(v.x - kept.x, v.y - kept.y, v.z - kept.z) > leap) return { ...v, ...kept }
  const near = (a: number, b: number) => b + T.MathUtils.clamp(round(b, a), -furthest, furthest)
  return { ...v, yaw: near(v.yaw, kept.yaw), pitch: near(v.pitch, kept.pitch) }
}

/** Remembers the last views, one a turn, and tells where one will be. */
export function way() {
  let last: View[] = []
  return {
    was(v: View) {
      const before = last.at(-1)
      if (before && Math.hypot(v.x - before.x, v.y - before.y, v.z - before.z) > leap) last = []
      last = [...last, { ...v }].slice(-told - 1)
    },
    ahead(turns: number): View {
      const v = last.at(-1)!
      const by = (off: (was: View) => number) => foreseen(last.map(off), turns)
      return {
        ...v,
        x: v.x + by((was) => was.x - v.x),
        z: v.z + by((was) => was.z - v.z),
        // Nobody sinks into the ground they walk on.
        y: Math.max(Math.min(v.y, walkingEye), v.y + by((was) => was.y - v.y)),
        yaw: v.yaw + by((was) => round(v.yaw, was.yaw)),
        pitch: T.MathUtils.clamp(v.pitch + by((was) => was.pitch - v.pitch), -89, 89),
      }
    },
  }
}

export function movedOn(
  card: Card,
  /** Puts a camera where a view has it, with so many more dots at each edge. */
  aim: (camera: T.PerspectiveCamera, v: View, fov: number | undefined, edge: number) => void,
) {
  const between = betweenOn(card)
  if (!between || !CSS.supports('object-view-box', 'inset(1px)')) return
  const beats = beatsOn(card.way, between),
    goes = way(),
    camera = new T.PerspectiveCamera()
  let kept: View | undefined,
    // Whether the newest picture is still to be shown.
    unseen = false
  const seen = (eye: T.PerspectiveCamera) =>
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements
  return {
    /** How many dots more are drawn at each edge of a page of so many. */
    edge: (width: number) => Math.ceil(width * beyond),
    free: beats.free,
    /** Whether something is on its way to the screen. */
    owes: () => unseen || !beats.free(),
    /** To be called while a picture is drawn: keeps it with the camera and view it was drawn with. */
    keep(depth: GPUTexture, eye: T.PerspectiveCamera, v: View) {
      between.keep({ colour: card.sheet(), depth, projection: seen(eye) })
      card.submit()
      const view = { ...v }
      card.way.then(() => {
        kept = view
        unseen = true
      })
    },
    /** One turn of the screen. `draw` gets the view that is foreseen, and in how many turns that is. */
    turn(
      v: View,
      fov: number | undefined,
      edge: number,
      every: number,
      {
        draw,
        whole,
        handed,
      }: {
        draw?: (v: View, turns: number) => void
        whole: boolean
        handed: (drew: boolean) => void
      },
    ) {
      card.withholds(true)
      unseen = false
      goes.was(v)
      const turns = whole ? 0 : middleOf(every)
      const next = goes.ahead(turns)
      const shown = kept && !whole ? within(v, kept) : v
      aim(camera, shown, fov, edge)
      const projection = seen(camera)
      beats.turn(projection, { draw: draw && (() => draw(next, turns)), whole, handed })
      if (whole) unseen = false
      // Whatever lies over the scene goes by what is shown.
      aim(camera, shown, fov, 0)
      return camera
    },
    stop() {
      beats.stop()
      card.withholds(false)
      kept = undefined
      unseen = false
    },
  }
}

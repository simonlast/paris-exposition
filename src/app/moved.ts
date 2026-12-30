import * as T from 'three'
import type { Card } from '../marquetry/gl.ts'
import { beatsOn, follows, lastOf } from '../marquetry/beats.ts'
import { betweenOn } from '../marquetry/between.ts'
import { softer } from '../marquetry/joined.ts'
import { walkingEye, type View } from '../world/model.ts'

// The walk where the card needs several turns of the screen for a picture: each is drawn for where the eye
// will be while it is shown, a little larger than the window, and moved to where the eye is at every turn.

/** So much more is drawn beyond each edge, as a share of the width. Turning brings it into sight. */
const beyond = 0.02
/**
 * So far, as an angle, a picture is moved at most beyond where it was drawn for. Whoever turns about faster than
 * could be foreseen, or waits for a late picture, is held back that long, as with every picture before, and
 * never sees what was not drawn.
 */
const furthest = 0.02
/** A leap of so many metres is no way that one could follow. */
export const leap = 60
const rad = Math.PI / 180

/** The shorter way round from one direction to another. */
export const round = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180

/** A view as numbers that are all angles: a step moves what stands so near by about so much. */
const nearBy = (y: number) => Math.max(3, 2 * y)
const steps = (v: View, from: View) => {
  const near = nearBy(from.y)
  return [
    ...[v.x - from.x, v.y - from.y, v.z - from.z].map((n) => n / near),
    ...[round(from.yaw, v.yaw), v.pitch - from.pitch].map((n) => n * rad),
  ]
}
const apart = (a: View, b: View) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** The view that can be shown with a picture drawn for `kept`, and the one before that. */
export function within<V extends View>(v: V, kept: View, before = kept): V {
  if (apart(v, kept) > leap) return { ...v, ...kept }
  if (apart(before, kept) > leap) before = kept
  const to = steps(v, kept),
    back = steps(before, kept)
  // Anywhere between the two one of them has what the other lacks.
  const long = back.reduce((sum, n) => sum + n * n, 0)
  const share = long && Math.min(1, Math.max(0, to.reduce((sum, n, i) => sum + n * back[i], 0) / long))
  const from = back.map((n) => n * share)
  const off = Math.hypot(...to.map((n, i) => n - from[i]))
  const part = Math.min(1, furthest / Math.max(off, 1e-9))
  const [x, y, z, yaw, pitch] = to.map((n, i) => from[i] + (n - from[i]) * part)
  const near = nearBy(kept.y)
  return {
    ...v,
    x: kept.x + x * near,
    y: kept.y + y * near,
    z: kept.z + z * near,
    yaw: kept.yaw + yaw / rad,
    pitch: kept.pitch + pitch / rad,
  }
}

/**
 * How many dots more are drawn at each edge of a page so many wide, with `ratio` of them for a pixel of the page.
 * The browser puts the picture on whole pixels of the page, and between two all of it would lie a dot aside.
 */
export function edgeOf(width: number, ratio: number) {
  const least = Math.ceil(width * beyond)
  const off = (edge: number) => Math.abs(edge / ratio - Math.round(edge / ratio))
  return Array.from({ length: 8 }, (_, k) => least + k).reduce((best, edge) =>
    off(edge) < off(best) - 1e-3 ? edge : best,
  )
}

/**
 * Has a camera take in as much more as a page has dots beyond each edge. A dot stays as large as without. Gives
 * back how much of the height the window shows.
 */
export function widen(
  camera: T.PerspectiveCamera,
  { width, height }: { width: number; height: number },
  edge: number,
) {
  const inner = (height - 2 * edge) / height
  if (edge) {
    camera.aspect = width / height
    camera.fov = (2 / rad) * Math.atan(Math.tan((camera.fov * rad) / 2) / inner)
  }
  // How fine a shape has to be goes by the angle that the picture's height takes in, and that is larger now.
  softer.set(camera, inner)
  return inner
}

/** Follows the views, once a turn, and tells where one will be. */
export function way() {
  const goes = follows()
  let last: View | undefined,
    yaw = 0
  const leaps = (v: View) => !!last && apart(last, v) > leap
  return {
    /** Whether this is no way from the last one, but another place. */
    leaps,
    was(v: View, time: number) {
      if (leaps(v)) goes.forget()
      // It goes on past north.
      yaw = last ? yaw + round(last.yaw, v.yaw) : v.yaw
      last = { ...v }
      goes.now([v.x, v.y, v.z, yaw, v.pitch], time)
    },
    lasts: goes.lasts,
    ahead(ms: number): View {
      const [x, y, z, to, pitch] = goes.ahead(ms)
      return {
        ...last!,
        ...{ x, z },
        // Nobody sinks into the ground they walk on.
        y: Math.max(Math.min(last!.y, walkingEye), y),
        yaw: last!.yaw + to - yaw,
        pitch: T.MathUtils.clamp(pitch, -89, 89),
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
    before: View | undefined,
    // Whether the newest picture is still to be shown.
    unseen = false
  const seen = (eye: T.PerspectiveCamera) =>
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements
  return {
    free: beats.free,
    /**
     * Whether nothing drawn so far shows anything of what is seen from here. Then there is nothing to move, and
     * the first picture is better drawn at once: in parts, each would wait for the one before on a card that has
     * a whole new place to take in.
     */
    leaps: goes.leaps,
    /** Whether something is on its way to the screen. */
    owes: () => unseen || !beats.free(),
    /** To be called while a picture is drawn: keeps it with the camera and view it was drawn with. */
    keep(depth: GPUTexture, eye: T.PerspectiveCamera, v: View) {
      between.keep({ colour: card.sheet(), depth, projection: seen(eye) })
      card.submit()
      const view = { ...v }
      card.way.then(() => {
        before = kept
        kept = view
        unseen = true
      })
    },
    /** One turn of the screen. `draw` gets the view that is foreseen, and in how many milliseconds that is. */
    turn(
      v: View,
      time: number,
      fov: number | undefined,
      edge: number,
      every: number,
      {
        draw,
        whole,
        full,
        handed,
      }: {
        draw?: (v: View, ms: number) => void
        whole: boolean
        full: boolean
        handed: (drew: boolean) => void
      },
    ) {
      card.withholds(true)
      unseen = false
      goes.was(v, time)
      if (whole) kept = before = undefined
      const ms = whole ? 0 : goes.lasts(lastOf(every))
      const next = goes.ahead(ms)
      const shown = kept ? within(v, kept, before) : v
      aim(camera, shown, fov, edge)
      const projection = seen(camera)
      beats.turn(projection, { draw: draw && (() => draw(next, ms)), whole, full, handed })
      if (whole) unseen = false
      // Whatever lies over the scene goes by what is shown.
      aim(camera, shown, fov, 0)
      return camera
    },
    stop() {
      beats.stop()
      card.withholds(false)
      kept = before = undefined
      unseen = false
    },
  }
}

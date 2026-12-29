import type { View } from '../world/model.ts'
import { readyMade } from './readyMade.ts'
import { outlook } from '../loading/outlook.ts'

/**
 * What hangs in front until the scene is there: pictures all round, and once it has come the ready-made
 * entrance from the files at `home`, in which one can go further.
 */
export function firstSight(
  from: View,
  ready: () => void,
  went: (x: number, z: number) => void,
  home?: string,
) {
  const pictures = outlook(from, ready, went)
  if (!pictures) return
  if (!home) return { ...pictures, begun: () => undefined }
  let stands = false
  // Its clouds and leaves move, and the scene goes on from there.
  const moves = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const begun = moves ? performance.now() : Infinity
  const made = readyMade(
    home,
    () => {
      stands = true
      made.follows(false)
      ready()
      pictures.leave(
        () => seen,
        () => lens,
      )
    },
    went,
    begun,
  )
  made.follows(true)
  let seen = from
  let lens = 55
  return {
    near: pictures.near,
    /** When the clock of what is seen stood at nought, if it goes. */
    begun: () => (stands && moves ? begun : undefined),
    look(view: View | undefined, fov: number, go: [number, number] = [0, 0]) {
      if (view) [seen, lens] = [view, fov]
      made.look(view, fov, go)
      if (!stands) pictures.look(view, fov, go)
    },
    walks: () => (stands && made.shows() ? made.walks() : pictures.walks()),
    leave(view?: () => View, fov?: () => number) {
      made.leave(view, fov)
      if (!stands) pictures.leave(view, fov)
    },
  }
}

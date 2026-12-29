import type { View } from '../world/model.ts'
import { readyMade } from './readyMade.ts'
import { outlook } from '../loading/outlook.ts'

/**
 * What hangs in front until the scene is there: pictures all round, and once it has come the ready-made
 * entrance from the files at `home`, if there is one, in which one can go further.
 */
export function firstSight(
  from: View,
  ready: () => void,
  went: (x: number, z: number) => void,
  home: Promise<string | undefined>,
) {
  const pictures = outlook(from, ready, went)
  if (!pictures) return
  let made: ReturnType<typeof readyMade> | undefined
  let stands = false
  let left = false
  // Its clouds and leaves move, and the scene goes on from there.
  const moves = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let begun = Infinity
  let seen = from
  let lens = 55
  void home.then((files) => {
    if (!files || left) return
    if (moves) begun = performance.now()
    made = readyMade(
      files,
      () => {
        stands = true
        made!.follows(false)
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
  })
  return {
    near: pictures.near,
    /** When the clock of what is seen stood at nought, if it goes. */
    begun: () => (stands && moves ? begun : undefined),
    look(view: View | undefined, fov: number, go: [number, number] = [0, 0]) {
      if (view) [seen, lens] = [view, fov]
      made?.look(view, fov, go)
      if (!stands) pictures.look(view, fov, go)
    },
    walks: () => (stands && made!.shows() ? made!.walks() : pictures.walks()),
    leave(view?: () => View, fov?: () => number) {
      left = true
      made?.leave(view, fov)
      if (!stands) pictures.leave(view, fov)
    },
  }
}

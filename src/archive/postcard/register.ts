import type { Match } from '../matches.ts'

const rad = Math.PI / 180
/**
 * How the walk has to look so that the scene behind a photograph lies exactly under it: the photograph is
 * `height` high and its upper edge `top` below that of a window `room` high, in the middle from left to right.
 * `rise` shifts the picture up in halves of the window, like the rising front of the camera of 1925.
 */
export function register(m: Match, top: number, height: number, room: number) {
  return {
    fov: (2 * Math.atan(Math.tan((m.fov * rad) / 2) * (room / height))) / rad,
    rise: (2 * (m.shift * height + top + height / 2)) / room - 1,
    roll: m.roll ?? 0,
  }
}

/** All that the way from behind a card into the walk changes: the lens, where it looks, and the height. */
export type Pose = ReturnType<typeof register> & { yaw: number; pitch: number; y: number }
/** The pose at a share of that way. It sets off and arrives without a jerk. */
export function glide(from: Pose, to: Pose, share: number): Pose {
  const s = share * share * (3 - 2 * share)
  const at = { ...from }
  for (const key of Object.keys(at) as (keyof Pose)[]) at[key] += (to[key] - from[key]) * s
  // Exactly there, or the first step from it would be another small one.
  return share < 1 ? at : { ...to }
}

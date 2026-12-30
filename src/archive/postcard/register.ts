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

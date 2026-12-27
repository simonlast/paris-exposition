// When a view does not fit, everything gets coarser by whole notches of so much.
export const notch = 1.1
export const notches = 36
// What stands around the views has notches of its own, wide ones, as it has to do with whatever
// room is left.
export const wideNotch = 1.5
/** How many notches coarser than it should be something is, where a notch is so many times. */
export const notchBy = (by: number, size: number) =>
  Math.min(notches, Math.max(0, Math.ceil(Math.log(by) / Math.log(size) - 1e-6)))
/** The first notch at which nobody needs a step that is missed by so much. */
export const notchOf = (by: number) => notchBy(by, notch)

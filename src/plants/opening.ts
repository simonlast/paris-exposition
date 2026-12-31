import * as T from 'three'

/** How far the walk's lens opens up and down. Plants tell how large they look by it. */
export const usual = Math.tan((27.5 * Math.PI) / 180)
/**
 * What a view opens is told by its projection, and that may take in more than the window shows (src/app/moved.ts).
 * So plants divide this by it: 1 for the walk, below that for a longer lens.
 */
export const opening = { value: 1 / usual }
/** Tells the plants how much of the next view's height the window shows, and gives back how far that opens. */
export function opens(upper: T.Plane, lower: T.Plane, inner: number) {
  opening.value = inner / usual
  const field = Math.PI - upper.normal.angleTo(lower.normal)
  return T.MathUtils.clamp((inner * Math.tan(field / 2)) / usual, 0.12, 1.4)
}
/** The same for a shader, without the bounds. */
export const opensGLSL = 'uniform float opening;\n#define OPENS (opening/projectionMatrix[1][1])\n'

/**
 * How much smaller things look in this window than in that of the Mac mini, 1,612 dots high. The window
 * counts, and not how finely a picture is drawn, as that changes when one stops.
 */
export const windowScale = () =>
  typeof innerHeight === 'number' ? 1612 / (innerHeight * Math.min(devicePixelRatio, 2) || 1612) : 1

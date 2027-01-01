import * as T from 'three'

/**
 * How many dots the picture has that is being drawn, across and up. For finishes that must not get
 * thinner than a dot: a wire, a thread, a jet of water.
 */
export const pictureSize = { value: new T.Vector2(1600, 900) }
const at = new T.Vector4()
/** Whoever draws the scene into a picture says so first. */
export function tellSize(renderer: T.WebGLRenderer) {
  renderer.getCurrentViewport(at)
  pictureSize.value.set(at.z, at.w)
}

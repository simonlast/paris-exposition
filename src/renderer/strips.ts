import * as T from 'three'

/** One of `of` upright strips of a picture. */
export type Strip = { part: number; of: number }

const strip = new T.Matrix4()
/**
 * Has a camera draw only one strip of its picture, `wide` dots across, and tells which dots those are.
 */
export function stripOf(camera: T.PerspectiveCamera, wide: number, { part, of }: Strip) {
  const [from, to] = [part, part + 1].map((n) => Math.round((n * wide) / of))
  const { projectionMatrix: proj, projectionMatrixInverse: inverse } = camera
  proj.premultiply(
    strip.makeScale(wide / (to - from), 1, 1).setPosition((wide - from - to) / (to - from), 0, 0),
  )
  inverse.copy(proj).invert()
  return { from, wide: to - from }
}

const whole = new T.Matrix4()
/**
 * Draws one strip of a picture that several frames share, or all of it as the only one. The first
 * empties the picture and the last makes its smaller copies. `draw` finds the camera with the lens of the
 * strip, so what stands beside it is left out like anything out of view.
 */
export function drawStrip(
  renderer: T.WebGLRenderer,
  target: T.WebGLRenderTarget,
  camera: T.PerspectiveCamera,
  at: Strip,
  draw: () => void,
) {
  const { width, height, texture, viewport } = target,
    clears = renderer.autoClear,
    copies = texture.generateMipmaps
  whole.copy(camera.projectionMatrix)
  const { from, wide } = stripOf(camera, width, at)
  viewport.set(from, 0, wide, height)
  renderer.autoClear = !at.part
  // This makes room on the card for the smaller copies as well.
  renderer.setRenderTarget(target)
  texture.generateMipmaps = copies && at.part === at.of - 1
  try {
    draw()
  } finally {
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    texture.generateMipmaps = copies
    viewport.set(0, 0, width, height)
    camera.projectionMatrix.copy(whole)
    camera.projectionMatrixInverse.copy(whole).invert()
  }
}

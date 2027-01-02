// Runs in the page for tools/jumps.mjs. Draws a walk step by step as the site draws it, and hands over
// each picture with how far away everything in it is.
import { start as locator } from './locatePage.js'

const base64 = (bytes) => {
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}

export async function start(canvas) {
  const locate = await locator(canvas)
  const gl = canvas.getContext('webgl2')
  /** `keep(kind, step, text)` takes what comes of each step. `still` pictures come before the first step. */
  return async ({ steps, still, name }, keep) => {
    for (let k = 0; k < still; k++) {
      window.gc?.()
      locate.draw(steps[0], 0)
      // Shapes and light come over the net.
      await new Promise((done) => setTimeout(done, 300))
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    }
    const eye = locate.eye()
    const seen = []
    for (const [k, v] of steps.entries()) {
      locate.draw(v, 0)
      const { width: w, height: h } = canvas
      const data = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
      await keep(name, 'colour', k, base64(data))
      seen.push({
        position: eye.position.clone(),
        turn: eye.quaternion.clone(),
        lens: eye.projectionMatrix.clone(),
      })
    }
    // Where everything is, once all are drawn, so that this disturbs none of them.
    const to = []
    for (const [k, f] of seen.entries()) {
      eye.position.copy(f.position)
      eye.quaternion.copy(f.turn)
      eye.projectionMatrix.copy(f.lens)
      eye.projectionMatrixInverse.copy(f.lens).invert()
      eye.updateMatrixWorld()
      const points = locate.points()
      await keep(name, 'points', k, base64(new Uint8Array(points.buffer)))
      to.push(f.lens.clone().multiply(eye.matrixWorldInverse).elements.slice())
    }
    return { w: canvas.width, h: canvas.height, to, eyes: seen.map((f) => f.position.toArray()) }
  }
}

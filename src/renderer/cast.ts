import * as T from 'three'

// Three fills a shadow map only while it draws a scene for a camera, and for that
// one frame everything that casts has to stay in the scene. Each finish was then
// set up for the eye as well, its pictures sent to the card, though most stood out
// of view: 350 pictures and five seconds before the first frame. So let a camera
// that sees nothing but the sun ask for the shadows, before the eye draws.
export const sunOnly = 30
const blind = new T.OrthographicCamera(-0.01, 0.01, 0.01, -0.01, 0.01, 0.02)
blind.layers.set(sunOnly)
const speck = new T.WebGLRenderTarget(1, 1)

export function castShadows(renderer: T.WebGLRenderer, scene: T.Scene) {
  const target = renderer.getRenderTarget()
  renderer.setRenderTarget(speck)
  renderer.render(scene, blind)
  renderer.setRenderTarget(target)
}

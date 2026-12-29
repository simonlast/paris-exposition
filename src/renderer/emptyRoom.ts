// Room on the card for pictures whose dots are sent later.
import type * as T from 'three'

/**
 * Have three.js make the room for a picture that has no dots yet. Left alone it also works out all
 * smaller sizes of the emptiness, a pass over the card for each of them, and they are written over
 * once the dots are there.
 */
export function makeRoom(renderer: T.WebGLRenderer, picture: T.Texture) {
  const gl = renderer.getContext()
  const usual = gl.generateMipmap
  gl.generateMipmap = () => {}
  try {
    renderer.initTexture(picture)
  } finally {
    gl.generateMipmap = usual
  }
}

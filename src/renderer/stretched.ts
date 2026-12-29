import * as T from 'three'

/**
 * A picture that was drawn with fewer dots than the screen has, laid out over all of them. Each dot
 * holds four samples that lie apart, and these are what the larger picture is made of (`stretch` in
 * src/marquetry/gl.ts). Only the card's own way can do that.
 */
export function stretched() {
  const larger = new T.WebGLRenderTarget(1, 1, {
    // Its last channel tells how much each dot counts (steady.ts). Every dot of the screen is written
    // and read several times, so it takes four bytes for eight, see `stretch`.
    internalFormat: 'RGB10_A2',
    depthBuffer: false,
  })
  return {
    /** Whether the card can. */
    can: (renderer: T.WebGLRenderer) => !!renderer.getContext().getExtension('MARQUETRY_card'),
    lay(renderer: T.WebGLRenderer, from: T.WebGLRenderTarget, width: number, height: number) {
      larger.setSize(width, height)
      renderer.initRenderTarget(larger)
      const gl = renderer.getContext() as WebGL2RenderingContext
      const { state, properties } = renderer
      const { __webglMultisampledFramebuffer: samples } = properties.get(from) as {
        __webglMultisampledFramebuffer: WebGLFramebuffer
      }
      const { __webglFramebuffer: all } = properties.get(larger) as {
        __webglFramebuffer: WebGLFramebuffer
      }
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, samples)
      state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, all)
      gl.blitFramebuffer(
        0,
        0,
        from.width,
        from.height,
        0,
        0,
        width,
        height,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      )
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
      return larger.texture
    },
  }
}

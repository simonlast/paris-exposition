// Large pictures on their way to the card, a part a frame.
import * as T from 'three'
import { makeRoom } from './emptyRoom.ts'
import type { Plain } from './halved.ts'

/**
 * How much of a picture a frame may send, in pixels: 4 MB. A browser hands pictures over
 * through a store of 16 MB. One of 2048 x 2048 fills it, and the page waits.
 */
export const portion = 1 << 20

/** A picture on its way. */
export type Load = {
  image: ImageBitmap | Plain
  width: number
  height: number
  colour: boolean
  row: number
  plain: T.Texture
}

// The numbers of a colour picture stand for light in the way of a screen. Read them so,
// and the card stores them the same way again, to the last bit.
const vertexShader = `in vec3 position;
void main() { gl_Position = vec4(position.xy * 2., 0., 1.); }`
const fragmentShader = `precision highp float;
precision highp sampler2D;
uniform sampler2D plain;
out vec4 light;
void main() {
  vec4 c = texelFetch(plain, ivec2(gl_FragCoord.xy), 0);
  light = vec4(mix(c.rgb / 12.92, pow((c.rgb + .055) / 1.055, vec3(2.4)), step(.04045, c.rgb)), c.a);
}`

// On the Mac mini a colour picture of 2048 x 2048 takes the card 28 to 43 ms, and in four
// parts still up to 36. The same picture as plain numbers takes at most 5 for a part. So
// all travel as numbers, and the card makes colours of them, which takes it about 1 ms.
export function carrier(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const cardOf = (map: T.Texture) =>
    (properties.get(map) as { __webglTexture?: WebGLTexture }).__webglTexture!
  let sheet: T.Mesh<T.PlaneGeometry, T.RawShaderMaterial> | undefined
  const eye = new T.Camera()

  function colours(plain: T.Texture, width: number, height: number) {
    sheet ??= new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader,
        fragmentShader,
        uniforms: { plain: { value: null } },
        blending: T.NoBlending,
        depthTest: false,
        depthWrite: false,
      }),
    )
    sheet.frustumCulled = false
    const target = new T.WebGLRenderTarget(width, height, {
      colorSpace: T.SRGBColorSpace,
      minFilter: T.LinearMipmapLinearFilter,
      // By hand below. three.js would do it twice, first before anything is drawn.
      generateMipmaps: false,
      depthBuffer: false,
    })
    const [bound, face, size] = [
      renderer.getRenderTarget(),
      renderer.getActiveCubeFace(),
      renderer.getActiveMipmapLevel(),
    ]
    sheet.material.uniforms.plain.value = plain
    renderer.setRenderTarget(target)
    renderer.render(sheet, eye)
    renderer.setRenderTarget(bound, face, size)
    state.bindTexture(gl.TEXTURE_2D, cardOf(target.texture))
    gl.generateMipmap(gl.TEXTURE_2D)
    sheet.material.uniforms.plain.value = null
    return target
  }

  /** Make room for a picture. `colour` says that its numbers are colours. */
  function start(image: ImageBitmap | Plain, colour: boolean): Load {
    const plain = new T.Texture<any>(image)
    plain.flipY = false
    if (colour) {
      plain.generateMipmaps = false
      plain.minFilter = plain.magFilter = T.NearestFilter
    }
    plain.source.dataReady = false
    plain.needsUpdate = true
    makeRoom(renderer, plain)
    const { width, height } = image
    return { image, width, height, colour, row: 0, plain }
  }
  /** Send the next part. True once all of it is on the card. */
  function send(load: Load) {
    const { image, width, height, row } = load
    const rows = Math.min(height - row, Math.ceil(portion / width))
    state.bindTexture(gl.TEXTURE_2D, cardOf(load.plain))
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    const [kind, one] = [gl.RGBA, gl.UNSIGNED_BYTE]
    if ('data' in image)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, width, rows, kind, one, image.data, 4 * width * row)
    else {
      state.pixelStorei(gl.UNPACK_SKIP_ROWS, row)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, width, rows, kind, one, image)
      state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    }
    load.row += rows
    return load.row >= height
  }
  /** The whole picture with all its sizes, for as long as `use` runs. `image` may be closed. */
  function whole({ width, height, colour, plain }: Load, use: (card: WebGLTexture) => void) {
    if (colour) {
      const made = colours(plain, width, height)
      use(cardOf(made.texture))
      made.dispose()
    } else {
      state.bindTexture(gl.TEXTURE_2D, cardOf(plain))
      gl.generateMipmap(gl.TEXTURE_2D)
      use(cardOf(plain))
    }
    plain.dispose()
  }
  /** Have the shader ready before visitors look. */
  function prepare() {
    const dot = new T.DataTexture(new Uint8Array(4), 1, 1)
    dot.needsUpdate = true
    colours(dot, 1, 1).dispose()
    dot.dispose()
  }
  return { start, send, whole, prepare }
}

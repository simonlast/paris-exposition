import * as T from 'three'
import type { Answer, Ask } from './depth.worker.ts'

// Reads the depths out of a shadow map, and writes some into it that were read before.

const quad = (uniforms: Record<string, T.IUniform>, precise: string, fragment: string) => {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;${precise}out vec4 colour;${fragment}`,
      depthFunc: T.AlwaysDepth,
      depthTest: true,
      depthWrite: true,
    }),
  )
  mesh.frustumCulled = false
  const scene = new T.Scene()
  scene.add(mesh)
  return scene
}
const camera = new T.Camera()

function into(renderer: T.WebGLRenderer, target: T.WebGLRenderTarget, scene: T.Scene) {
  const before = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  renderer.setRenderTarget(before)
}

/**
 * Lets go of the colours of a shadow map, which nobody reads but three.js always makes. A
 * target needs none to be drawn into. To be called before it is drawn into.
 */
export function onlyDepth(renderer: T.WebGLRenderer, target: T.WebGLRenderTarget) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const before = renderer.getRenderTarget()
  renderer.initRenderTarget(target)
  const { properties } = renderer
  const { __webglFramebuffer: frame } = properties.get(target) as {
    __webglFramebuffer: WebGLFramebuffer
  }
  const { __webglTexture: colours } = properties.get(target.texture) as {
    __webglTexture: WebGLTexture
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0)
  gl.bindTexture(gl.TEXTURE_2D, colours)
  // Three.js frees it with the target, so one dot of it stays.
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, null)
  renderer.resetState()
  renderer.setRenderTarget(before)
}

export type Square = { x: number; y: number; size: number }

/** Writes depths of 16 bits into a square of a shadow map. */
export function depthPainter() {
  const depths = { value: null as T.DataTexture | null },
    from = { value: new T.Vector2() }
  const scene = quad(
    { depths, from },
    'precision highp usampler2D;uniform usampler2D depths;uniform vec2 from;',
    'void main(){gl_FragDepth=float(texelFetch(depths,ivec2(gl_FragCoord.xy-from),0).r)/65535.;colour=vec4(1.);}',
  )
  const [viewport, scissor] = [new T.Vector4(), new T.Vector4()]
  return (
    renderer: T.WebGLRenderer,
    target: T.WebGLRenderTarget,
    { x, y, size }: Square,
    numbers: Uint16Array<ArrayBuffer>,
  ) => {
    const picture = new T.DataTexture(numbers, size, size, T.RedIntegerFormat, T.UnsignedShortType)
    picture.internalFormat = 'R16UI'
    picture.unpackAlignment = 2
    picture.needsUpdate = true
    depths.value = picture
    from.value.set(x, y)
    viewport.copy(target.viewport)
    scissor.copy(target.scissor)
    const { scissorTest } = target
    target.viewport.set(x, y, size, size)
    target.scissor.copy(target.viewport)
    target.scissorTest = true
    into(renderer, target, scene)
    target.viewport.copy(viewport)
    target.scissor.copy(scissor)
    target.scissorTest = scissorTest
    picture.dispose()
  }
}

/** Reads a square of a shadow map as depths of 16 bits. */
export function depthReader(renderer: T.WebGLRenderer, size: number) {
  // A shadow map only answers whether something is nearer, so its depths are copied first.
  // Both have to be of one kind for that.
  const depth = new T.DepthTexture(size, size, T.UnsignedShortType)
  depth.minFilter = depth.magFilter = T.NearestFilter
  const plain = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, depthTexture: depth })
  const bytes = new T.WebGLRenderTarget(size, size, { depthBuffer: false })
  const scene = quad(
    { depths: { value: depth } },
    'uniform sampler2D depths;',
    `void main(){
      float v=floor(texelFetch(depths,ivec2(gl_FragCoord.xy),0).r*65535.+.5);
      colour=vec4(mod(v,256.),floor(v/256.),0.,255.)/255.;
    }`,
  )
  const gl = renderer.getContext() as WebGL2RenderingContext
  renderer.initRenderTarget(plain)
  const frameOf = (target: T.WebGLRenderTarget) =>
    (renderer.properties.get(target) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer
  return async (target: T.WebGLRenderTarget, { x, y }: Omit<Square, 'size'>) => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frameOf(target))
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frameOf(plain))
    gl.disable(gl.SCISSOR_TEST)
    gl.blitFramebuffer(x, y, x + size, y + size, 0, 0, size, size, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    renderer.resetState()
    into(renderer, bytes, scene)
    const read = new Uint8Array(4 * size * size)
    await renderer.readRenderTargetPixelsAsync(bytes, 0, 0, size, size, read)
    return Uint16Array.from({ length: size * size }, (_, i) => read[4 * i] | (read[4 * i + 1] << 8))
  }
}

/** Squares of depths from files, one address for each. */
export function depthFiles(urls: string[]) {
  const worker = new Worker(new URL('./depth.worker.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, (depths?: Uint16Array<ArrayBuffer>) => void>()
  worker.onmessage = ({ data: { id, depths } }: MessageEvent<Answer>) => {
    waiting.get(id)?.(depths)
    waiting.delete(id)
  }
  let asked = 0
  return (i: number) =>
    new Promise<Uint16Array<ArrayBuffer>>((done, fail) => {
      const id = asked++
      waiting.set(id, (depths) => (depths ? done(depths) : fail(Error('A square is missing'))))
      worker.postMessage({ id, url: urls[i] } satisfies Ask)
    })
}

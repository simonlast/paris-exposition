// Runs in the page for tools/locate.mjs. Draws a view and reads how far away
// each pixel is, so a point in the picture can be traced to a point in the scene.
import * as T from 'three'
import { world } from '../src/world.ts'
import { groundHeight } from '../src/model.ts'

export async function start(canvas) {
  // The walk keeps its scene private. The renderer names it on every frame.
  let seen
  T.Object3D.prototype.onBeforeRender = function (renderer, scene) {
    if (this.isScene && this.children.length > 20) seen = { renderer, scene }
  }
  let eye
  const draw = await world(canvas, (camera) => (eye = camera))
  const pack = new T.ShaderMaterial({
    uniforms: { depth: { value: null }, unproject: { value: new T.Matrix4() } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D depth; uniform mat4 unproject; varying vec2 at;
      void main() {
        float d = texture2D(depth, at).x;
        vec4 p = unproject * vec4(vec3(at, d) * 2.0 - 1.0, 1.0);
        gl_FragColor = d < 1.0 ? vec4(p.xyz / p.w, 1.0) : vec4(0.0);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new T.Scene()
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), pack)
  sheet.frustumCulled = false
  quad.add(sheet)

  // The point of the scene behind each pixel of the last frame, bottom row first.
  // `hue` receives the colours of the same pixels. With `flagged`, the camera carries
  // the mark that asks the finishes for another sheet (tools/tones/page.js).
  const points = (hue, flagged) => {
    const { renderer, scene } = seen
    const [w, h] = [canvas.width, canvas.height]
    const near = new T.WebGLRenderTarget(w, h, {
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
      type: hue ? T.FloatType : T.UnsignedByteType,
    })
    const place = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false })
    renderer.setRenderTarget(near)
    let camera = eye
    if (flagged) {
      camera = eye.clone()
      camera.isOrthographicCamera = true
    }
    renderer.render(scene, camera)
    if (hue) renderer.readRenderTargetPixels(near, 0, 0, w, h, hue)
    pack.uniforms.depth.value = near.depthTexture
    pack.uniforms.unproject.value.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse)
    renderer.setRenderTarget(place)
    renderer.render(quad, eye)
    const found = new Float32Array(w * h * 4)
    renderer.readRenderTargetPixels(place, 0, 0, w, h, found)
    renderer.setRenderTarget(null)
    near.depthTexture.dispose()
    near.dispose()
    place.dispose()
    return found
  }
  const locate = (view, long) => {
    // A crop is one tile of a larger picture: width, height, x, y, w and h in its pixels.
    const { crop } = view
    canvas.style.width = (crop?.w ?? Math.round(view.aspect > 1 ? long : long * view.aspect)) + 'px'
    canvas.style.height = (crop?.h ?? Math.round(view.aspect > 1 ? long / view.aspect : long)) + 'px'
    const tile = crop && { ...crop, nativePixels: true }
    // With flat set, only the picture comes back.
    // With walk set, the view a visitor has from there, without a photograph's lens.
    const lens = view.walk ? undefined : view
    draw(view, 0, lens, tile)
    draw(view, 0, lens, tile)
    const picture = canvas.toDataURL('image/jpeg', 0.9)
    if (view.walk || view.flat) return { picture }
    const [w, h] = [canvas.width, canvas.height]
    const found = points()
    // Three numbers a pixel, top row first.
    const flat = new Float32Array(w * h * 3)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const from = 4 * ((h - 1 - y) * w + x),
          to = 3 * (y * w + x)
        for (let k = 0; k < 3; k++) flat[to + k] = found[from + 3] ? found[from + k] : NaN
      }
    const bytes = new Uint8Array(flat.buffer)
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return { picture, points: btoa(text), w, h, ground: groundHeight(view.x, view.z) }
  }
  return Object.assign(locate, { draw, points, eye: () => eye })
}

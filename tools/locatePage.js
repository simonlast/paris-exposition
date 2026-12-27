// Runs in the page for tools/locate.mjs. Draws a view and reads how far away
// each pixel is, so a point in the picture can be traced to a point in the scene.
import * as T from 'three'
import { world } from '../src/app/world.ts'
import { renderWith } from '../src/marquetry/joined.ts'
import { groundHeight } from '../src/world/model.ts'
import { viewTarget } from '../src/renderer/viewTarget.ts'
import { asJpeg, stills } from './newWayPage.js'

// With `first`, a view, the scene is drawn as the site does, and locate() gives a promise.
export async function start(canvas, first) {
  // The walk keeps its scene private. The renderer names it on every frame.
  let seen
  // Set on scenes only: a mesh with a hook of its own is never joined, and drawn whole.
  T.Scene.prototype.onBeforeRender = function (renderer, scene) {
    if (this.children.length > 20) seen = { renderer, scene }
  }
  let eye
  const still = first && (await stills(canvas, first, (camera) => (eye = camera)))
  const draw = still ? undefined : await world(canvas, (camera) => (eye = camera))
  const read = (fragmentShader, uniforms) => {
    const quad = new T.Scene()
    const sheet = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    )
    sheet.frustumCulled = false
    quad.add(sheet)
    const take = (renderer, w, h, into) => {
      const target = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false })
      renderer.setRenderTarget(target)
      renderer.render(quad, eye)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, into)
      renderer.setRenderTarget(null)
      target.dispose()
      return into
    }
    return Object.assign(take, { quad })
  }
  const depth = { value: null },
    unproject = { value: new T.Matrix4() },
    size = { value: new T.Vector2() }
  const places = read(
    `uniform sampler2D depth; uniform mat4 unproject; uniform vec2 size;
    void main() {
      float d = texelFetch(depth, ivec2(gl_FragCoord.xy), 0).x;
      vec4 p = unproject * vec4(vec3(gl_FragCoord.xy / size, d) * 2.0 - 1.0, 1.0);
      gl_FragColor = d < 1.0 ? vec4(p.xyz / p.w, 1.0) : vec4(0.0);
    }`,
    { depth, unproject, size },
  )
  const colours = { value: null },
    aside = { value: 0 }
  const tones = read(
    `uniform sampler2D colours; uniform int aside;
    void main() { gl_FragColor = texelFetch(colours, ivec2(gl_FragCoord.xy) + ivec2(aside, 0), 0); }`,
    { colours, aside },
  )

  // The point of the scene behind each pixel of the last frame, bottom row first.
  // The target is like that of the view, as a program is translated again for any other.
  // `sheets` receives the colours of two drawings, the second one pixel further to the
  // right on its target. For those the camera carries the mark that asks the finishes
  // for their sheet (tools/tones/page.js).
  const points = (...sheets) => {
    const { renderer, scene } = seen
    const [w, h] = [canvas.width, canvas.height]
    const near = new T.WebGLRenderTarget(w + 1, h, {
      ...viewTarget,
      depthTexture: new T.DepthTexture(w + 1, h),
    })
    let camera = eye
    if (sheets.length) {
      camera = eye.clone()
      camera.isOrthographicCamera = true
    }
    depth.value = near.depthTexture
    colours.value = near.texture
    unproject.value.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse)
    size.value.set(w, h)
    const found = new Float32Array(w * h * 4)
    for (let i = 0; i < Math.max(1, sheets.length); i++) {
      near.viewport.set(i, 0, w, h)
      renderer.setRenderTarget(near)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      if (!i) places(renderer, w, h, found)
      aside.value = i
      if (sheets[i]) tones(renderer, w, h, sheets[i])
    }
    near.depthTexture.dispose()
    near.dispose()
    return found
  }
  // The same with Marquetry, whose card only answers later.
  const pointsLater = async () => {
    const { renderer, scene } = seen
    const [w, h] = [canvas.width, canvas.height]
    const near = new T.WebGLRenderTarget(w, h, { depthTexture: new T.DepthTexture(w, h) })
    const plain = new T.MeshBasicMaterial({ side: T.DoubleSide })
    renderer.setRenderTarget(near)
    renderWith(renderer, scene, eye, plain)
    depth.value = near.depthTexture
    unproject.value.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse)
    size.value.set(w, h)
    const target = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false })
    renderer.setRenderTarget(target)
    renderer.render(places.quad, eye)
    renderer.setRenderTarget(null)
    const found = new Float32Array(w * h * 4)
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h, found)
    for (const one of [near.depthTexture, near, target, plain]) one.dispose()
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
    const alone = view.walk || view.flat
    if (still)
      return still(view, lens, tile).then(async (drawn) => {
        const picture = await asJpeg(drawn, 0.9)
        return alone ? { picture } : { picture, ...told(view, await pointsLater()) }
      })
    draw(view, 0, lens, tile)
    // A walk loads things as it goes, a photograph has all it needs at once.
    if (view.walk) draw(view, 0, lens, tile)
    const picture = canvas.toDataURL('image/jpeg', 0.9)
    return alone ? { picture } : { picture, ...told(view, points()) }
  }
  const told = (view, found) => {
    const [w, h] = [canvas.width, canvas.height]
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
    return { points: btoa(text), w, h, ground: groundHeight(view.x, view.z) }
  }
  return Object.assign(locate, {
    draw,
    points,
    eye: () => eye,
    shapes: () => seen.scene.children.length,
  })
}

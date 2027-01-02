import * as T from 'three'
import { turn } from '../marquetry/turns.ts'
import { groundHeight, rad, type View } from '../world/model.ts'
import { makeRoom } from './emptyRoom.ts'
import { atOnce, roomToSend, sendBeside } from './pictures.ts'

// Mirrors beside the visitor look back at things outside the opening view.
// 20 m leaves 28 of 151 programs for later, one of which the bridge view needs.
const around = 20

// Split the scene into what the opening view needs and what can wait.
function sort(scene: T.Scene, opening: View) {
  const eye = new T.PerspectiveCamera(80, 2.4, 0.1, 5000)
  eye.position.set(opening.x, opening.y + groundHeight(opening.x, opening.z), opening.z)
  eye.rotation.set(opening.pitch * rad, -opening.yaw * rad, 0, 'YXZ')
  eye.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  const bounds = new T.Sphere()
  const near: T.Object3D[] = [],
    far: T.Object3D[] = []
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return near.push(o)
    // Its shape comes after opening.
    if (o.userData.late) return far.push(o)
    if (o instanceof T.InstancedMesh) {
      // An empty pool is a level of detail the opening view may not need.
      if (!o.count) return far.push(o)
      if (!o.frustumCulled) return near.push(o)
      const known = o.boundingSphere
      if (!known) o.computeBoundingSphere()
      bounds.copy(o.boundingSphere!)
      // The first draw may still move instances. Leave the bounds to it.
      o.boundingSphere = known
    } else {
      if (!o.frustumCulled) return near.push(o)
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      bounds.copy(o.geometry.boundingSphere!)
    }
    bounds.applyMatrix4(o.matrixWorld)
    const seen = frustum.intersectsSphere(bounds) || bounds.distanceToPoint(eye.position) < around
    ;(seen ? near : far).push(o)
  })
  return { near, far }
}

// The renderer only walks what it is given. Lights still come from the scene. Between two stretches
// of `most` milliseconds others have a turn, who may draw to another kind of target.
export async function compileInTurns(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  objects: readonly T.Object3D[],
  most = 30,
) {
  const target = renderer.getRenderTarget()
  const ready: Promise<unknown>[] = []
  const group = new T.Group()
  let next = 0
  group.traverse = (visit) => {
    const until = performance.now() + most
    do visit(objects[next++])
    while (next < objects.length && performance.now() < until)
  }
  group.traverseVisible = () => {}
  while (next < objects.length) {
    if (next) await turn()
    const bound = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    ready.push(renderer.compileAsync(group, camera, scene))
    renderer.setRenderTarget(bound)
  }
  await Promise.all(ready)
}

// Compile the surfaces of the opening view. The promise settles when they can
// be drawn, with a function that compiles the others, says so, and sends the pictures. Call that after the
// first frame: the driver works through its queue in order, and the first frame would
// wait for programs it does not draw. A visitor who turns at once may wait for
// one of them, but nobody waits for them all.
export async function prepareSurfaces(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  opening?: View,
) {
  if (!opening) {
    await renderer.compileAsync(scene, camera)
    return async (_made?: () => void) => {}
  }
  // A program also depends on the kind of target it draws to.
  const target = renderer.getRenderTarget()
  const { near, far } = sort(scene, opening)
  await compileInTurns(renderer, scene, camera, near)
  return async (made?: () => void) => {
    const bound = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const rest = compileInTurns(renderer, scene, camera, far, 8)
    renderer.setRenderTarget(bound)
    await rest
    await settle(renderer)
    made?.()
    await sendPictures(renderer, scene)
  }
}

// Something that joins the scene later. `target` is of the kind it will be drawn to.
export async function prepareLate(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  target: T.WebGLRenderTarget,
  object: T.Object3D,
) {
  const bound = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  const ready = compileInTurns(renderer, scene, camera, [object])
  renderer.setRenderTarget(bound)
  await ready
  finishReady(renderer)
}

// Linking is not the end. The first uniform lookup checks the driver's log and
// resolves locations. Finish that for every linked program before it is needed.
type Program = T.WebGLProgram & { isReady(): boolean }
export function finishReady(renderer: T.WebGLRenderer) {
  for (const program of renderer.info.programs as Program[]) if (program.isReady()) program.getUniforms()
}
// The same for the late ones, a program at a time between frames.
async function settle(renderer: T.WebGLRenderer) {
  for (const program of [...renderer.info.programs!]) {
    await new Promise((resolve) => setTimeout(resolve))
    program.getUniforms()
  }
}

// The opening view sends the pictures it shows. Send the others beside what is drawn, so
// that a visitor who turns round does not wait for a wall of them at once. One a frame took
// 7.5 s for 204 of them, and what was in view sharpened no faster meanwhile.
export function waitingPictures(renderer: T.WebGLRenderer, scene: T.Scene) {
  const known = renderer.properties as unknown as { get(o: object): Record<string, unknown> }
  const waiting = new Set<T.Texture>()
  const look = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(look)
    if (!(value instanceof T.Texture) || value.isRenderTargetTexture || !value.version) return
    if (value.image && known.get(value).__version !== value.version) waiting.add(value)
  }
  const seen = new Set<T.Material>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    for (const material of [o.material].flat() as T.Material[]) {
      if (seen.has(material)) continue
      seen.add(material)
      // Finishes of joined shapes inherit their pictures.
      for (const key in material) look(material[key as keyof T.Material])
      const uniforms = known.get(material).uniforms as Record<string, T.IUniform> | undefined
      for (const uniform of Object.values(uniforms ?? {})) look(uniform?.value)
    }
  })
  return waiting
}
/** The browser sends four or more bytes a dot, however few the card keeps. */
function sizeOf({ image, type }: T.Texture) {
  const {
    width = 1,
    height = 1,
    depth = 1,
  } = image as { width?: number; height?: number; depth?: number }
  return { row: (type === T.FloatType ? 16 : 4) * width * depth, height }
}
/** Send every picture before the first frame, as there is room. */
export async function sendAhead(renderer: T.WebGLRenderer, scene: T.Scene) {
  for (const picture of waitingPictures(renderer, scene)) {
    const { image, format, type } = picture
    const { row, height } = sizeOf(picture)
    const bitmap = typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap
    const plain = picture instanceof T.DataTexture && format === T.RGBAFormat && type === T.FloatType
    if (row * height > atOnce && !picture.mipmaps?.length && !picture.flipY && (bitmap || plain))
      await inStrips(renderer, picture, row)
    else {
      await roomToSend(row * height)
      renderer.initTexture(picture)
    }
  }
}
// One that is larger than a portion by itself.
async function inStrips(renderer: T.WebGLRenderer, picture: T.Texture, row: number) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const { source, onUpdate, format, type, colorSpace, generateMipmaps } = picture
  const { width, height } = source.data as ImageBitmap
  // three.js makes the room, and nothing is told yet: the picture may be closed then.
  source.dataReady = false
  picture.onUpdate = null
  makeRoom(renderer, picture)
  const card = (properties.get(picture) as { __webglTexture: WebGLTexture }).__webglTexture
  const utils = new T.WebGLUtils(gl, renderer.extensions)
  const [kind, unit] = [utils.convert(format, colorSpace), utils.convert(type)] as number[]
  const rows = Math.floor(atOnce / row)
  for (let y = 0; y < height; y += rows) {
    const some = Math.min(rows, height - y)
    await roomToSend(row * some)
    state.bindTexture(gl.TEXTURE_2D, card)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, picture.premultiplyAlpha)
    state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, picture.unpackAlignment)
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, y)
    const { data } = source.data as { data?: Float32Array }
    if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, some, kind, unit, data, 0)
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, some, kind, unit, source.data as ImageBitmap)
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
  }
  if (generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D)
  source.dataReady = true
  picture.onUpdate = onUpdate
  onUpdate?.(picture)
}
const sendPictures = (renderer: T.WebGLRenderer, scene: T.Scene) =>
  sendBeside(
    waitingPictures(renderer, scene),
    (picture) => {
      const { row, height } = sizeOf(picture)
      return row * height
    },
    (picture) => renderer.initTexture(picture),
  )

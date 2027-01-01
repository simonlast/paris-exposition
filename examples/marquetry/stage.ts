import * as T from 'three'
// The one place where the example meets the library.
import { joinParts, movesAlone, type Options } from '../../src/marquetry/joined.ts'
export { movesAlone }
import { cutters, type Cutter } from '../../src/marquetry/shape.ts'
import { openWebGPU } from '../../src/marquetry/webgpu.ts'
import type { Valley } from './valley.ts'

type Settings = {
  /** Draw it with three.js alone, on WebGL. This is what the other must look like. */
  plain?: boolean
  /** Put the picture on the page. Software cannot always do that. */
  show?: boolean
  cut?: Cutter
  /** How things are joined, where that is to differ. */
  join?: Options
}

/** Opens a scene on a canvas, with Marquetry or without. */
export async function stage(
  canvas: HTMLCanvasElement,
  world: Valley,
  { plain, show = true, cut, join }: Settings = {},
) {
  const { scene, camera, sun, moving } = world
  const over = plain ? undefined : await openWebGPU(canvas, { show })
  const context = over
    ? (over.gl as unknown as WebGL2RenderingContext)
    : canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })!
  const renderer = new T.WebGLRenderer({ canvas, context })
  Object.assign(renderer.shadowMap, { enabled: true, autoUpdate: false, needsUpdate: true })
  scene.updateMatrixWorld(true)
  if (!plain) for (const one of moving) movesAlone(one)
  const joined = plain ? undefined : joinParts(renderer, scene, { fine: true, more: true, ...join })
  let ready = Promise.resolve()
  if (joined) {
    while (joined.send(48e6)) await new Promise((next) => setTimeout(next))
    const own = cut ? undefined : cutters()
    ready = joined.refine(cut ?? own!.cut).finally(own?.end)
  }
  function draw() {
    if (joined?.recast()) renderer.shadowMap.needsUpdate = true
    // Nothing is known to be hidden. Without the function its draws would not be repeated.
    joined?.prepare(camera, () => false, renderer.shadowMap.needsUpdate)
    renderer.render(scene, camera)
    joined?.done()
  }
  return {
    renderer,
    joined,
    over,
    sun,
    /** Ends when every shape is in pieces. */
    ready,
    /** How many of the last draws were repeated from an earlier picture. */
    repeated: () => joined?.repeats(camera)?.repeated ?? 0,
    draw,
    size(width: number, height: number, density = 1) {
      renderer.setPixelRatio(density)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    /** Puts something in after the scene has opened. */
    async add(root: T.Object3D) {
      if (!joined) return void scene.add(root)
      scene.add(root)
      root.updateMatrixWorld(true)
      const place = joined.add(root)
      while (place.send(48e6)) await new Promise((next) => setTimeout(next))
      place.show()
    },
    /** Takes something out again. */
    remove(root: T.Object3D) {
      joined?.remove(root)
      scene.remove(root)
    },
    /** Gives the scene back as it was, for another stage. */
    end() {
      renderer.setAnimationLoop(null)
      joined?.end()
      renderer.dispose()
    },
    /** The picture, the lowest row first. */
    async read() {
      if (over) return (await over.read()).rows
      const { width, height } = canvas
      const rows = new Uint8Array(4 * width * height)
      context.readPixels(0, 0, width, height, context.RGBA, context.UNSIGNED_BYTE, rows)
      return rows
    },
  }
}

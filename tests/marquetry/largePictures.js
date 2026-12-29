// Large pictures that come after the door opened, a part a frame, beside three.js alone.
// See largePictures.mjs.
import * as T from 'three'
import { openWebGPU } from '../../src/marquetry/webgpu.ts'
import { keepPictures } from '../../src/renderer/keep.ts'
import { Pictures, openSmall } from '../../src/renderer/pictures.ts'

const names = ['colours', 'slopes']
/** `parts` sends them as visitors get them, otherwise three.js does it by itself. */
export async function look(parts) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 400 })
  const over = await openWebGPU(canvas, { show: false })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 2, 0.1, 1000)
  const grey = new OffscreenCanvas(256, 192)
  const c = grey.getContext('2d')
  c.fillStyle = '#777'
  c.fillRect(0, 0, 256, 192)
  const blob = await grey.convertToBlob({ type: 'image/webp' })
  if (parts)
    openSmall(
      URL.createObjectURL(blob),
      Object.fromEntries(names.map((name, i) => [name + '.webp', [0, blob.size, 3, 2048, 1536, 1 - i]])),
    )
  const kept = keepPictures(renderer, 1e9)
  camera.updateMatrixWorld()
  if (parts) {
    kept.look(scene)
    await kept.open(camera.position, 746)
  }
  const pictures = new Pictures()
  for (const [i, name] of names.entries()) {
    const map = await pictures.loadAsync(`/assets/${name}-ABCDEFGH.webp`, undefined, true, !parts)
    if (!i) map.colorSpace = T.SRGBColorSpace
    const plate = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map }))
    plate.position.set(i - 0.5, 0, -2)
    scene.add(plate)
  }
  scene.updateMatrixWorld()
  if (parts) kept.look(scene)
  let now = performance.now()
  const draw = async (rounds) => {
    for (let i = 0; i < rounds; i++) {
      if (parts) kept.step(camera, 1200, (now += 100))
      renderer.render(scene, camera)
      await over.idle()
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    return [...(await over.read()).rows]
  }
  // How many smaller sizes are worked out, by how large the picture is.
  const halved = {}
  const { createView } = GPUTexture.prototype
  const levels = new WeakMap()
  GPUTexture.prototype.createView = function (how) {
    const view = createView.call(this, how)
    levels.set(view, [this.width, how?.baseMipLevel ?? 0])
    return view
  }
  const { beginRenderPass } = GPUCommandEncoder.prototype
  GPUCommandEncoder.prototype.beginRenderPass = function (how) {
    const [width, level] = levels.get([...how.colorAttachments][0]?.view) ?? []
    if (level === 1) halved[width] = (halved[width] ?? 0) + 1
    return beginRenderPass.call(this, how)
  }
  const near = await draw(parts ? 150 : 2)
  camera.position.z = 5
  camera.updateMatrixWorld()
  const far = await draw(parts ? 20 : 2)
  Object.assign(GPUTexture.prototype, { createView })
  Object.assign(GPUCommandEncoder.prototype, { beginRenderPass })
  return { near, far, halved, wrong: [...over.wrong] }
}

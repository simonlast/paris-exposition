// One visit to two pictures: near, packed, from far away and back. See keptBlocks.mjs.
import * as T from 'three'
import { openWebGPU } from '../../src/marquetry/webgpu.ts'
import { keepPictures } from '../../src/renderer/keep.ts'
import { keepBlocks } from '../../src/renderer/keptBlocks.ts'
import { Pictures, openSmall } from '../../src/renderer/pictures.ts'

/** With `lasting` the visit begins far away, where the small versions do, and each picture gets its one size there. */
export async function look(lasting = false) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 400 })
  const over = await openWebGPU(canvas, { show: false })
  keepBlocks()
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  const scene = new T.Scene().add(new T.AmbientLight(0xffffff, 0.8)),
    camera = new T.PerspectiveCamera(30, 2, 0.1, 1000)
  // The small version of both is plain grey, so a picture that never grew shows.
  const grey = new OffscreenCanvas(256, 256)
  const c = grey.getContext('2d')
  c.fillStyle = '#777'
  c.fillRect(0, 0, 256, 256)
  const blob = await grey.convertToBlob({ type: 'image/webp' })
  const place = [0, blob.size, 2, 1024, 1024, 1]
  const names = ['soft', 'wild', 'slopes', 'painted']
  openSmall(
    URL.createObjectURL(blob),
    Object.fromEntries(names.map((name) => [name + '.webp', place.with(5, +(name !== 'slopes'))])),
  )
  const pictures = new Pictures()
  // The slopes of a relief under raking light, and the same dots as a painting, which must stay
  // closer to what they are.
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(4, 2, 1)
  scene.add(sun)
  for (const [i, name] of names.entries()) {
    const map = await pictures.loadAsync(`/assets/${name}-ABCDEFGH.webp`)
    if (name !== 'slopes') map.colorSpace = T.SRGBColorSpace
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.5, 1),
      new T.MeshStandardMaterial(name === 'slopes' ? { normalMap: map } : { map }),
    )
    plate.position.set(i / 2 - 0.75, 0, -2)
    scene.add(plate)
  }
  scene.updateMatrixWorld()
  // No room, so that what is far away has to shrink.
  const kept = keepPictures(renderer, 0, lasting)
  kept.look(scene)
  if (lasting) {
    camera.position.z = 200
    // Of one nobody can tell how it is read. That comes whole.
    const last = scene.children.at(-1)
    kept.leave(last.material, last)
  }
  camera.updateMatrixWorld()
  await kept.open(camera.position, 746)
  let now = performance.now()
  const settle = async (rounds) => {
    for (let i = 0; i < rounds; i++) {
      kept.step(camera, 400, (now += 100))
      renderer.render(scene, camera)
      await over.idle()
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    renderer.render(scene, camera)
    return [...(await over.read()).rows]
  }
  if (lasting) {
    await settle(2)
    const before = kept.told.bytes
    await settle(60)
    const after = kept.told.bytes
    camera.position.z = 0
    camera.updateMatrixWorld()
    const plain = await settle(1)
    return { before, after, plain, later: await settle(20), wrong: [...over.wrong] }
  }
  const plain = await settle(20)
  await over.pack.ready
  const pack = async () => {
    for (let i = 0; i < 300 && (over.pack(1e6, 0) || i < 5); i++) await over.idle()
    await over.idle()
  }
  await pack()
  const near = await settle(20)
  const { tried, pictures: packed, refused } = over.pack.told
  const bytes = () => kept.told.bytes
  const full = bytes()
  camera.position.z = 60
  camera.updateMatrixWorld()
  await settle(60)
  const small = bytes()
  camera.position.z = 0
  camera.updateMatrixWorld()
  const back = await settle(150)
  // What is kept is put down within a second.
  await new Promise((resolve) => setTimeout(resolve, 1500))
  // Whoever sends shapes waits until little is under way.
  const behind = over.gl.getExtension('MARQUETRY_card').behind()
  return {
    behind,
    plain,
    near,
    back,
    tried,
    refused,
    packed,
    full,
    small,
    wrong: [...over.wrong],
  }
}

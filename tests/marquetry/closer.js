// Two pictures far from each other, and whoever goes up to one and then to the other. See closer.mjs.
import * as T from 'three'
import { openWebGPU } from '../../src/marquetry/webgpu.ts'
import { keepPictures } from '../../src/renderer/keep.ts'
import { Pictures, openSmall } from '../../src/renderer/pictures.ts'

const wide = 400,
  high = 200
export async function look() {
  const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: high })
  const over = await openWebGPU(canvas, { show: false })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  const scene = new T.Scene().add(new T.AmbientLight(0xffffff, Math.PI)),
    camera = new T.PerspectiveCamera(30, wide / high, 0.1, 1000)
  const grey = new OffscreenCanvas(256, 256)
  const c = grey.getContext('2d')
  c.fillStyle = '#808080'
  c.fillRect(0, 0, 256, 256)
  const blob = await grey.convertToBlob({ type: 'image/webp' })
  const names = ['left', 'right']
  openSmall(
    URL.createObjectURL(blob),
    Object.fromEntries(names.map((name) => [name + '.webp', [0, blob.size, 3, 2048, 2048, 1]])),
  )
  // Room for the large size of one of them.
  const kept = keepPictures(renderer, 0, true, { most: 2048, room: 30e6 })
  const pictures = new Pictures()
  for (const [i, name] of names.entries()) {
    const map = await pictures.loadAsync(`/assets/${name}-ABCDEFGH.webp`)
    map.colorSpace = T.SRGBColorSpace
    renderer.initTexture(map)
    const plate = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map }))
    plate.position.set(40 * i, 0, 0)
    scene.add(plate)
  }
  scene.updateMatrixWorld()
  kept.look(scene)
  let now = performance.now()
  /** How large both are on the card, how much its stripes show, and the darkest and lightest on the way. */
  const go = async (x, z, rounds) => {
    camera.position.set(x, 0, z)
    camera.updateMatrixWorld()
    const means = []
    let stripes = 0
    for (let i = 0; i < rounds; i++) {
      kept.step(camera, high, (now += 100))
      renderer.render(scene, camera)
      await over.idle()
      await new Promise((resolve) => setTimeout(resolve, 15))
      const { rows } = await over.read()
      const line = Array.from({ length: 100 }, (_, k) => rows[4 * (wide * (high / 2) + 150 + k)])
      means.push(line.reduce((sum, v) => sum + v) / line.length)
      stripes = line.slice(1).reduce((sum, v, k) => sum + Math.abs(v - line[k]), 0) / line.length
    }
    const sizes = [...kept.found.values()].map(({ width, level }) => width >> level)
    return { sizes, stripes, least: Math.min(...means), most: Math.max(...means) }
  }
  camera.position.set(0, 0, 12)
  camera.updateMatrixWorld()
  await kept.open(camera.position, 373)
  const far = await go(0, 12, 60)
  return {
    far,
    left: await go(0, 0.1, 60),
    right: await go(40, 0.1, 80),
    wrong: [...over.wrong],
  }
}

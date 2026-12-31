// A turning view drawn with fewer dots than the picture has and made into that by the steps over the whole screen
// (src/renderer/steady.ts), beside the same view drawn sixteen times finer. For tests/marquetry/endSteps.mjs.
import * as T from 'three'
import { openWebGPU } from '/src/marquetry/webgpu.ts'
import { steadyPass } from '/src/renderer/steady.ts'

function leaves() {
  let seed = 7
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // A slender leaf, many of them thinner than a dot, and walls with a clean edge behind them.
  const leaf = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 0, -0.16, 0, 1, 0, 0, 0, 0.16, 0], 3),
  )
  leaf.setIndex([0, 1, 2, 0, 2, 3])
  const many = new T.InstancedMesh(leaf, new T.MeshBasicMaterial({ side: T.DoubleSide }), 6000)
  const at = new T.Object3D()
  for (let i = 0; i < many.count; i++) {
    at.position.set(24 * chance() - 12, 9 * chance() - 6, -9 - 6 * chance())
    at.rotation.set(chance(), chance(), 7 * chance())
    at.scale.setScalar(0.06 + 0.12 * chance())
    at.updateMatrix()
    many.setMatrixAt(i, at.matrix)
    const light = 0.03 + 0.7 * chance() * chance()
    many.setColorAt(i, new T.Color(0.5 * light, light, 0.25 * light))
  }
  const scene = new T.Scene().add(many)
  scene.background = new T.Color(0.9, 1.1, 1.4)
  for (let i = 0; i < 7; i++) {
    const wall = new T.Mesh(new T.PlaneGeometry(2, 9), new T.MeshBasicMaterial({ color: 0xc8b090 }))
    wall.position.set(4 * i - 12, -3, -17)
    wall.rotation.z = 0.05 * i
    scene.add(wall)
  }
  return scene
}
const half = (x) => {
  const e = (x >> 10) & 31,
    f = x & 1023
  return (x >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : f / 2 ** 24)
}
/** Tells for a turn of so many dots a picture how far off the last one is, how much that flickers, and how sharp it is. */
export async function run({ wide, high, across, speeds, turns }) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const scene = leaves()
  const target = (w, h, samples) =>
    new T.WebGLRenderTarget(w, h, { samples, type: T.HalfFloatType, colorSpace: T.NoColorSpace })
  const small = target(Math.floor(wide * across), Math.floor(high * across), 4),
    large = target(4 * wide, 4 * high, 4)
  const camera = new T.PerspectiveCamera(40, wide / high, 0.1, 100)
  const { near, far } = camera
  // No shade, and everything 12 m away.
  const calm = new T.DataTexture(new Float32Array([1, 1, 1 / 12, 1]), 1, 1, T.RGBAFormat, T.FloatType)
  calm.needsUpdate = true
  const shared = {
    drawn: { value: small.texture },
    calm: { value: calm },
    pixels: { value: new T.Vector2(1 / small.width, 1 / small.height) },
    depth: { value: new T.Vector2(1 / far - 1 / near, 1 / near) },
    gain: { value: 1 },
  }
  const colours = async (picture, w, h) => {
    const got = new Uint16Array(4 * w * h)
    await renderer.readRenderTargetPixelsAsync(picture, 0, 0, w, h, got)
    return Float32Array.from(got, half)
  }
  // As bright as it looks: pressed below 1, then the root.
  const seen = (all, w, times) => {
    const out = new Float32Array(3 * wide * high)
    for (let y = 0; y < high; y++)
      for (let x = 0; x < wide; x++)
        for (let j = 0; j < times; j++)
          for (let i = 0; i < times; i++) {
            const at = 4 * ((y * times + j) * w + x * times + i)
            const light = 0.2126 * all[at] + 0.7152 * all[at + 1] + 0.0722 * all[at + 2]
            for (let k = 0; k < 3; k++)
              out[3 * (y * wide + x) + k] +=
                Math.sqrt(Math.max(0, all[at + k] / (1 + light))) / times ** 2
          }
    return out
  }
  const off = (a, b) => 100 * Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length)
  const sharp = (a) => {
    let sum = 0
    for (let y = 1; y < high - 1; y++)
      for (let x = 1; x < wide - 1; x++) {
        const i = 3 * (y * wide + x) + 1
        sum += Math.abs(4 * a[i] - a[i - 3] - a[i + 3] - a[i - 3 * wide] - a[i + 3 * wide])
      }
    return sum
  }
  const out = []
  for (const speed of speeds) {
    const steady = steadyPass(shared)
    const made = [],
      real = []
    for (let k = 0; k < turns; k++) {
      camera.rotation.set(0.3 * k * speed * (0.7 / high), k * speed * (0.7 / high), 0, 'YXZ')
      camera.updateMatrixWorld()
      renderer.setRenderTarget(small)
      renderer.render(scene, camera)
      let picture
      const { render } = renderer
      const into = renderer.setRenderTarget
      // Where the pass draws to.
      renderer.setRenderTarget = (to) => ((picture = to), into.call(renderer, to))
      steady.render(renderer, camera, wide, high, 1e6 + 16 * k, across)
      Object.assign(renderer, { render, setRenderTarget: into })
      if (k > turns - 3) {
        made.push(seen(await colours(picture, wide, high), wide, 1))
        renderer.setRenderTarget(large)
        renderer.render(scene, camera)
        real.push(seen(await colours(large, large.width, large.height), large.width, 4))
      }
      await over.idle()
    }
    const wrong = made.map((a, n) => a.map((v, i) => v - real[n][i]))
    const paint = document.createElement('canvas')
    paint.width = 2 * wide
    paint.height = high
    const draw = paint.getContext('2d')
    ;[real[1], made[1]].forEach((a, n) => {
      const image = draw.createImageData(wide, high)
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          const to = 4 * ((high - 1 - y) * wide + x)
          for (let c = 0; c < 3; c++) image.data[to + c] = 290 * a[3 * (y * wide + x) + c]
          image.data[to + 3] = 255
        }
      draw.putImageData(image, n * wide, 0)
    })
    out.push({
      speed,
      off: off(made[1], real[1]),
      flicker: off(...wrong),
      sharp: sharp(made[1]) / sharp(real[1]),
      picture: paint.toDataURL(),
    })
  }
  return { out, wrong: [...over.wrong] }
}

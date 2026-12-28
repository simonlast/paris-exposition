// The fair's own shadows of the sun, for tests/marquetry/webgpu.mjs: a lamp post and leaves
// before a wall with ledges. Its shader calls one function that reads the map from another, and follows the
// edge of a shadow in a loop. It changes three's shaders for good, so it is drawn last.
import * as T from 'three'
import { airLight } from '/src/renderer/air.ts'
import { sunOnly } from '/src/renderer/cast.ts'
import { streetShadows } from '/src/renderer/shadow.ts'
import { post } from '/src/places/south/avenueLamps.ts'

/** With `near`, takes the crisp map from its files if it has any, and otherwise puts its tiles there. */
export async function drawSun(canvas, context, read, near) {
  const [wide, high] = [320, 200]
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  Object.assign(renderer.shadowMap, { enabled: true, type: T.PCFShadowMap, autoUpdate: false })
  const scene = new T.Scene()
  const add = (geometry, x, y, z, side = T.FrontSide) => {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 1, side }),
    )
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  add(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0, 0, 0)
  add(new T.BoxGeometry(1, 6, 16), -6, 3, 0)
  add(new T.BoxGeometry(1.5, 0.3, 16), -5.75, 3.6, 0)
  add(new T.BoxGeometry(1.2, 3.4, 0.3), -5.9, 1.7, -2)
  add(post().rotateY(Math.PI / 2), -1.5, 0, 1)
  // Leaves close to the wall. Their shadows must stay round, as nothing there runs on.
  const leaf = new T.CircleGeometry(0.08, 7)
  for (let i = 0; i < 60; i++) {
    const turned = leaf
      .clone()
      .rotateX(i * 2.4)
      .rotateY(i * 1.7)
    add(turned, -5.3 + 0.03 * (i % 20), 2 + 0.05 * i, -4 + 0.31 * ((i * 7) % 10), T.DoubleSide)
  }
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  sun.position.set(190, 185, 35)
  scene.add(sun, sun.target, new T.HemisphereLight(0xa8c4e8, 0x8a7d66, 1))
  // As in the fair, or the map is only drawn with the picture itself.
  scene.traverse((o) => o.layers.enable(sunOnly))
  const shadows = streetShadows(
    scene,
    sun,
    undefined,
    near?.files && { sun: sun.position.clone().normalize(), of: near.files },
  )
  const air = airLight()
  const clear = new T.Data3DTexture(new Uint8Array(4).fill(255), 1, 1, 1)
  clear.needsUpdate = true
  air.uniforms.smoke.value = 0
  // Without it every face would turn from the sun, and no edge be followed.
  air.uniforms.solarDirection.value.copy(sun.position).normalize()
  air.bind(scene, clear)
  const eye = new T.PerspectiveCamera(50, wide / high, 0.1, 200)
  eye.position.set(3, 1.7, -2)
  eye.lookAt(-5.5, 2.4, 0)
  eye.updateMatrixWorld()
  shadows.update({ x: 3, y: 1.7, z: -2, yaw: 270, pitch: 0 })
  shadows.draw(renderer, eye)
  for (let i = 0; near?.files && i < 100; i++) {
    await new Promise((done) => setTimeout(done, 20))
    shadows.update({ x: 3, y: 1.7, z: -2, yaw: 270, pitch: 0 })
    shadows.draw(renderer, eye)
  }
  if (near) near.read = await shadows.readNear(renderer)
  shadows.drawSite(renderer, true)
  renderer.render(scene, eye)
  const dots = Array.from(await read(wide, high))
  const tilt = () => renderer.properties.get(scene.children[0].material).uniforms?.sunSteps.value
  if (near) return dots
  // The map also holds after some steps, when it was drawn anew in parts that wrap around.
  await stepsHold(renderer, sun.shadow.map, tilt())
  for (const [x, z] of [
    [12, -2],
    [21, 19],
  ]) {
    shadows.update({ x, y: 1.7, z, yaw: 270, pitch: 0 })
    shadows.draw(renderer, eye)
    await stepsHold(renderer, sun.shadow.map, tilt())
  }
  return { 'the sun on a wall': dots }
}

/**
 * Whether the steps of a shadow map (src/renderer/shadowSteps.ts) say what its dots say, with the
 * tilt of level ground taken out.
 */
async function stepsHold(renderer, { depthTexture }, tilt) {
  const card = renderer.getContext().getExtension('MARQUETRY_card')
  // WebGL has none.
  if (!card) return
  card.submit()
  const { device } = card
  const texture = card.textureOf(renderer.properties.get(depthTexture).__webglTexture)
  const depths = async (mipLevel) => {
    const size = texture.width >> mipLevel
    const { COPY_DST, MAP_READ } = GPUBufferUsage
    const buffer = device.createBuffer({ size: 4 * size * size, usage: COPY_DST | MAP_READ })
    const encoder = device.createCommandEncoder()
    encoder.copyTextureToBuffer(
      { texture, mipLevel, aspect: 'depth-only' },
      { buffer, bytesPerRow: 4 * size },
      [size, size],
    )
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    return new Float32Array(buffer.getMappedRange())
  }
  const map = await depths(0)
  const { width } = texture
  if (!map.some((depth) => depth < 1)) throw Error('Nothing casts a shadow')
  for (const [level, rim, most] of [
    [3, 8, Math.min],
    [4, 8, Math.max],
    [5, 16, Math.min],
    [6, 16, Math.max],
  ]) {
    const step = await depths(level)
    const block = 2 ** level,
      size = width / block
    // Of the smallest blocks one in seven, which meets every row and column.
    for (let k = 0; k < size * size; k += level === 3 ? 7 : 1) {
      const [x, y] = [(k % size) * block, Math.floor(k / size) * block]
      const middle = (block - 1) / 2
      let told = most === Math.min ? 1 : 0
      for (let j = -rim; j < block + rim; j++)
        for (let i = -rim; i < block + rim; i++) {
          const depth = map[((y + j + width) % width) * width + ((x + i + width) % width)]
          const level = depth < 1 ? depth - tilt.y * (i - middle) - tilt.z * (j - middle) : 1
          told = most(told, level)
        }
      if (Math.abs(Math.min(told, 1) - step[k]) > 1e-6)
        throw Error(`Step ${level} of the sun's map tells ${step[k]} at ${x}, ${y}, not ${told}`)
    }
  }
}

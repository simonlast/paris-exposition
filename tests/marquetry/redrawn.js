// The sun's map while it is drawn over and over around somebody who stands, walks and stands
// again, for tests/marquetry/redrawn.mjs.
import * as T from 'three'
import { airLight } from '/src/renderer/air.ts'
import { sunOnly } from '/src/renderer/cast.ts'
import { streetShadows } from '/src/renderer/shadow.ts'
import { stage } from '/examples/marquetry/stage.ts'

/** How many dots of the map lost what stood there, in the worst picture and in how many pictures. */
export async function redraw(tries) {
  const scene = new T.Scene()
  const finish = new T.MeshStandardMaterial({ color: 0xccccbb })
  const add = (geometry, x, y, z) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  add(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), 0, 0, 0)
  for (let i = 0; i < 196; i++)
    add(
      new T.TorusKnotGeometry(0.9, 0.3, 200, 24, 2 + (i % 3), 5),
      6 * ((i % 14) - 6.5),
      2,
      6 * (Math.floor(i / 14) - 6.5),
    )
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  sun.position.set(120, 185, 35)
  scene.add(sun, sun.target)
  scene.traverse((o) => o.layers.enable(sunOnly))
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 200)
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const { renderer, joined, over, ready } = await stage(
    canvas,
    { scene, camera, sun, moving: [] },
    { show: false },
  )
  renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
  await ready
  const shadows = streetShadows(scene, sun, undefined, tries ? joined.shadeFits : undefined)
  const air = airLight()
  const clear = new T.Data3DTexture(new Uint8Array(4).fill(255), 1, 1, 1)
  clear.needsUpdate = true
  air.uniforms.solarDirection.value.copy(sun.position).normalize()
  air.bind(scene, clear)
  const { device, textureOf, submit } = renderer.getContext().getExtension('MARQUETRY_card')
  const depths = async () => {
    submit()
    const texture = textureOf(renderer.properties.get(sun.shadow.map.depthTexture).__webglTexture)
    const size = texture.width
    const buffer = device.createBuffer({
      size: 4 * size * size,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const encoder = device.createCommandEncoder()
    encoder.copyTextureToBuffer({ texture, aspect: 'depth-only' }, { buffer, bytesPerRow: 4 * size }, [
      size,
      size,
    ])
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const got = new Float32Array(buffer.getMappedRange()).slice()
    buffer.destroy()
    return got
  }
  const rooms = []
  const log = (name) => {
    const t = joined.sunTold()
    rooms.push([name, t.room, t.offered * 3, t.seen, t.short])
  }
  let z = 0
  const frame = async () => {
    camera.position.set(0, 1.6, z)
    camera.updateMatrixWorld()
    const again = joined.recast()
    joined.prepare(camera, () => false, false)
    shadows.update({ x: 0, y: 1.6, z, yaw: 0, pitch: 0 })
    shadows.draw(renderer, camera, again)
    renderer.render(scene, camera)
    joined.done()
    await over.idle()
    await new Promise((next) => setTimeout(next, 5))
    return again
  }
  const frames = async (many) => {
    for (let i = 0; i < many; i++) await frame()
  }
  await frames(60)
  // Two rests with a few steps between them. After the second the list fits a strip at the rim.
  for (let k = 0; k < 2; k++) {
    await frames(12)
    z += 5
    await frames(4)
    log('walked')
  }
  await frames(12)
  log('rested')
  const before = await depths()
  const casts = before.filter((d) => d < 0.9).length
  joined.sunTold().came++
  let worst = 0,
    holed = 0,
    redrawn = 0
  const told = []
  for (let i = 0; i < 50; i++) {
    if (await frame()) redrawn++
    const now = await depths()
    let lost = 0
    for (let k = 0; k < now.length; k++) if (now[k] > before[k] + 0.002) lost++
    if (lost > 1000) holed++
    worst = Math.max(worst, lost)
    told.push(lost)
    if (i < 8) log(i)
  }
  return {
    casts,
    worst,
    holed,
    redrawn,
    told,
    room: joined.sunTold().room,
    rooms,
    wrong: [...over.wrong],
  }
}

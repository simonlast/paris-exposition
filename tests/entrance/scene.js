// A small scene that has what the entrance has: joined pieces that the card chooses, pictures, a
// shadow, and light that goes by the eye. For tests/entrance/again.mjs.
import * as T from 'three'
import { openWebGPU } from '/src/marquetry/webgpu.ts'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'

const wide = 480
const high = 270
const canvas = document.body.appendChild(document.createElement('canvas'))
const over = await openWebGPU(canvas, {})
await over.prepared
const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
renderer.setSize(wide, high, false)
renderer.shadowMap.enabled = true
const scene = new T.Scene()
scene.background = new T.Color(0x9db4c8)
const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
camera.layers.enable(3)
const sun = new T.DirectionalLight(0xffffff, 3)
sun.position.set(6, 9, 5)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
sun.shadow.autoUpdate = false
sun.shadow.needsUpdate = true
scene.add(camera, sun, new T.HemisphereLight(0xffffff, 0x445533, 1))
const side = 256
const dots = new Uint8Array(4 * side * side)
for (let i = 0; i < side * side; i++) {
  const x = i % side
  const y = Math.floor(i / side)
  dots.set([90 + (((x * 7) ^ (y * 5)) % 120), 120 + ((x + y) % 90), 60 + (y % 64), 255], 4 * i)
}
const picture = new T.DataTexture(dots, side, side)
Object.assign(picture, { colorSpace: T.SRGBColorSpace, generateMipmaps: true, needsUpdate: true })
Object.assign(picture, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter })
const ball = new T.IcosahedronGeometry(0.9, 24)
const finishes = [
  new T.MeshStandardMaterial({ color: 0xb0a080, roughness: 0.25 }),
  new T.MeshStandardMaterial({ map: picture, side: T.DoubleSide }),
]
for (let i = 0; i < 24; i++) {
  const mesh = new T.Mesh(ball, finishes[i % 2])
  mesh.position.set((i % 6) * 2.2 - 5.5, 0.5 + 0.3 * (i % 3), -2.4 * Math.floor(i / 6))
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
const ground = new T.Mesh(new T.PlaneGeometry(40, 40, 60, 60).rotateX(-Math.PI / 2), finishes[1])
ground.position.y = -0.6
ground.receiveShadow = true
scene.add(ground)
scene.updateMatrixWorld(true)
scene.matrixWorldAutoUpdate = false

const joined = joinParts(renderer, scene, { fine: true })
while (joined.send(48e6));
await joined.refine((job) => cutShape(job))
const draw = () => {
  joined.prepare(camera, () => false, false)
  renderer.render(scene, camera)
  joined.done()
}
/** Stands somewhere, waits until nothing changes there, and tells the eye. */
window.at = async (x, y, z, yaw, pitch, wide = 50) => {
  camera.fov = wide
  camera.updateProjectionMatrix()
  camera.position.set(x, y, z)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  for (let still = 0, k = 0; still < 3; k++) {
    if (k > 200) throw Error('The pieces never settle')
    const from = joined.store().sent
    draw()
    await over.idle()
    still = k < 12 || joined.store().waits() || joined.store().sent > from ? 0 : still + 1
  }
  return { view: [...camera.matrixWorldInverse.elements], lens: [...camera.projectionMatrix.elements] }
}
/** What one more picture shows, from below. */
window.shown = async () => {
  draw()
  await over.idle()
  return [...(await over.read()).rows]
}
/** Goes on slowly, as what stands still is not chosen anew. */
window.again = () => {
  camera.position.x += 0.001
  camera.updateMatrixWorld()
  draw()
  if (!window.stopped) requestAnimationFrame(window.again)
}
window.ready = true

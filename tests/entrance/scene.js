// A small scene that has what the entrance has: joined pieces that the card chooses, pictures, a
// shadow, and light that goes by the eye. For tests/entrance/again.mjs.
import * as T from 'three'
import { openWebGPU } from '/src/marquetry/webgpu.ts'
import { joinParts } from '/src/marquetry/joined.ts'
import { contactPass } from '/src/renderer/contact.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { entrance } from '/src/app/flight.ts'
import { cloudDrift } from '/src/light/drift.ts'

// It stands where the fair is entered, so that whoever comes in there sees it.
const place = new T.Group()
place.position.set(entrance.x, 0, entrance.z)
place.rotation.y = (-entrance.yaw * Math.PI) / 180
place.updateMatrix()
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
sun.position.set(6, 9, -2)
sun.target.position.set(0, 0, -7)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
sun.shadow.autoUpdate = false
sun.shadow.needsUpdate = true
place.add(camera, sun, sun.target)
scene.add(place, new T.HemisphereLight(0xffffff, 0x445533, 1))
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
  mesh.position.set((i % 6) * 2.2 - 5.5, 0.5 + 0.3 * (i % 3), -7 - 2.4 * Math.floor(i / 6))
  mesh.castShadow = mesh.receiveShadow = true
  place.add(mesh)
}
const ground = new T.Mesh(new T.PlaneGeometry(40, 40, 60, 60).rotateX(-Math.PI / 2), finishes[1])
ground.position.set(0, -0.6, -7)
ground.receiveShadow = true
place.add(ground)
// A flag in the wind, with clouds drifting over it.
const wind = { summerTime: { value: 9 }, phase: { value: new T.Vector2(...cloudDrift(9)) } }
const flag = new T.Mesh(
  new T.PlaneGeometry(3, 2, 40, 20),
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: wind,
    vertexShader: `uniform float summerTime; varying vec2 at;
      void main() {
        at = uv;
        vec3 p = position + vec3(0., 0., .4 * uv.x * sin(5. * uv.x - 3. * summerTime));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform vec2 phase; varying vec2 at;
      void main() {
        gl_FragColor = vec4(.5 + .5 * sin(20. * (at.x + phase.x)), .3 + .3 * cos(30. * (at.y + 4. * phase.y)), .4, 1.);
      }`,
  }),
)
flag.position.set(-1, 3, -7)
place.add(flag)
scene.updateMatrixWorld(true)
const towards = new T.Vector3()
towards
  .setFromMatrixPosition(sun.matrixWorld)
  .sub(new T.Vector3().setFromMatrixPosition(sun.target.matrixWorld))
  .normalize()
scene.matrixWorldAutoUpdate = false

const joined = joinParts(renderer, scene, { fine: true })
while (joined.send(48e6));
await joined.refine((job) => cutShape(job))
// The last steps of the fair: contact shade, an eye that gets used to the light, and a picture that
// leans on the one before, which keeps thin things steady.
const contact = contactPass()
let time = 0
// While one moves the scene has fewer dots than the picture, as in the fair.
const few = 0.6
const draw = (across = 1) => {
  time += 100
  joined.prepare(camera, () => false, false)
  contact(renderer, scene, camera, 1, 'eases', towards, 1, time, undefined, undefined, across)
  joined.done()
}
function look(x, y, z, yaw, pitch, wide = 50, seconds = 9) {
  wind.summerTime.value = seconds
  wind.phase.value.set(...cloudDrift(seconds))
  camera.fov = wide
  camera.updateProjectionMatrix()
  camera.position.set(x, y, z)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  const { matrixWorldInverse: view, projectionMatrix: lens } = camera
  return { view: [...view.elements], lens: [...lens.elements], seconds }
}
/** Stands somewhere, waits until nothing changes there, and tells the eye. */
window.at = async (...where) => {
  const eye = look(...where)
  for (let still = 0, k = 0; still < 3; k++) {
    if (k > 200) throw Error('The pieces never settle')
    const from = joined.store().sent
    draw()
    await over.idle()
    still = k < 20 || joined.store().waits() || joined.store().sent > from ? 0 : still + 1
  }
  return eye
}
/** Turns and walks on from there, with one picture at each step, and tells the eyes. */
window.along = async (steps) => {
  const eyes = []
  for (const step of steps) {
    eyes.push({ ...look(...step), across: few })
    draw(few)
    await over.idle()
  }
  return eyes
}
window.sized = (wide, high) => {
  renderer.setSize(wide, high, false)
  camera.aspect = wide / high
}
/** What stands in the picture, from below. */
window.stands = async () => [...(await over.read()).rows]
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
  draw(few)
  if (!window.stopped) requestAnimationFrame(window.again)
}
window.ready = true

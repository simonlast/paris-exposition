// The shade of fine things: of a ledge 10 cm deep on a wall that the sun only grazes, and of a bar 5 cm wide on
// the ground 3 m below. For tests/mirrors.mjs.
import * as T from 'three'
import { airLight } from '/src/renderer/air.ts'
import { sunOnly } from '/src/renderer/cast.ts'
import { streetShadows } from '/src/renderer/shadow.ts'

/** How much of the sun gets to some spots: 1 in the open, 0 in full shade. */
export async function fineShade(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(8, 8, false)
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  Object.assign(renderer.shadowMap, { enabled: true, type: T.PCFShadowMap, autoUpdate: false })
  const scene = new T.Scene()
  const add = (geometry, x, y, z) => {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: 0x808080, roughness: 1 }))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  add(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), 0, 0, 0)
  add(new T.BoxGeometry(6, 4, 0.5), 0, 2, -0.25)
  add(new T.BoxGeometry(0.2, 4, 0.1), 0.6, 2, 0.05)
  add(new T.BoxGeometry(0.05, 0.05, 6), 8, 3, 4)
  const sun = new T.DirectionalLight(0xffffff, 15)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  sun.position.set(200, 200, 40)
  scene.add(sun, sun.target)
  scene.traverse((o) => o.layers.enable(sunOnly))
  const shadows = streetShadows(scene, sun)
  const air = airLight()
  const clear = new T.Data3DTexture(new Uint8Array(4).fill(255), 1, 1, 1)
  clear.needsUpdate = true
  air.uniforms.smoke.value = 0
  air.uniforms.solarDirection.value.copy(sun.position).normalize()
  air.bind(scene, clear)
  const camera = new T.OrthographicCamera(-0.01, 0.01, 0.01, -0.01, 0.01, 2)
  shadows.update({ x: 0, y: 1.6, z: 2, yaw: 0, pitch: 0 })
  shadows.draw(renderer, camera)
  shadows.drawSite(renderer, true)
  const ask = async (at, face) => {
    camera.position.set(...at).addScaledVector(face, 0.5)
    camera.up.set(0, face.y ? 0 : 1, face.y ? 1 : 0)
    camera.lookAt(...at)
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    return (await read(8, 8))[4 * 27]
  }
  const front = new T.Vector3(0, 0, 1),
    up = new T.Vector3(0, 1, 0)
  const wall = await ask([-2, 2, 0], front),
    ground = await ask([2, 0, 6], up)
  return {
    ledge: (await ask([0.45, 2, 0], front)) / wall,
    bar: (await ask([5, 0, 4], up)) / ground,
    beside: (await ask([5.3, 0, 4], up)) / ground,
    lit: [wall, ground],
  }
}

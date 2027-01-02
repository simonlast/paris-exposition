// The shade of fine things: of a ledge 10 cm deep on a wall that the sun only grazes, and of a bar 5 cm wide on
// the ground 3 m below. And the shade of a corner in soft light, which takes no sun away. For tests/mirrors.mjs.
import * as T from 'three'
import { airLight } from '/src/renderer/air.ts'
import { sunOnly } from '/src/renderer/cast.ts'
import { hollowGLSL, hollowPass, seenThrough } from '/src/renderer/hollows.ts'
import { streetShadows, sunUniforms } from '/src/renderer/shadow.ts'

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
  const kept = await corners(renderer, scene, sun, read)
  return {
    kept,
    ledge: (await ask([0.45, 2, 0], front)) / wall,
    bar: (await ask([5, 0, 4], up)) / ground,
    beside: (await ask([5.3, 0, 4], up)) / ground,
    lit: [wall, ground],
  }
}

/** What share of its light a spot of the picture keeps beside a corner. */
async function corners(renderer, scene, sun, read) {
  const side = 512
  renderer.setSize(side, side, false)
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 500)
  camera.position.set(0, 1.6, 4)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld()
  const view = new T.WebGLRenderTarget(side, side, { depthTexture: new T.DepthTexture(side, side) })
  renderer.setRenderTarget(view)
  renderer.render(scene, camera)
  const m = camera.projectionMatrixInverse.elements
  const uniforms = {
    zBuffer: { value: view.depthTexture },
    ray: { value: new T.Vector4(2 * m[0], 2 * m[5], m[12] - m[0], m[13] - m[5]) },
    depth: { value: new T.Vector2(2 * m[11], m[15] - m[11]) },
    pixels: { value: new T.Vector2(1 / side, 1 / side) },
    turned: { value: new T.Matrix3().setFromMatrix4(camera.matrixWorld) },
    eye: { value: camera.position },
    solarDirection: { value: sun.position.clone().normalize() },
  }
  sunUniforms.sunLight.value = 5
  const hollows = hollowPass(uniforms)
  hollows.draw(renderer, camera, side, side)
  const shown = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, hollows: { value: hollows.texture } },
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform highp sampler2D zBuffer;uniform vec2 depth;${hollowGLSL}
        void main(){gl_FragColor=vec4(hollowed(st,1./(depth.x*textureLod(zBuffer,st,0.).x+depth.y)));}`,
    }),
  )
  shown.frustumCulled = false
  let rows
  const look = async () => {
    renderer.setRenderTarget(null)
    renderer.render(shown, camera)
    rows = await read(side, side)
  }
  const at = (...spot) => {
    const { x, y } = new T.Vector3(...spot).project(camera)
    const [u, v] = [x, y].map((n) => Math.round((n / 2 + 0.5) * side - 0.5))
    return rows[4 * (side * v + u)] / 255
  }
  await look()
  const open = {
    wall: at(-1, 1.3, 0),
    ground: at(0, 0, 0.9),
    shaded: at(0.46, 1.3, 0),
    sunny: at(0.74, 1.3, 0),
    foot: at(-0.8, 0, 0.05),
    beyond: at(-0.8, 0, 0.7),
  }
  // One pane before the right half, and one behind the whole wall.
  const panes = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), 2)
  panes.setMatrixAt(0, new T.Matrix4().makeScale(1, 3, 1).setPosition(0.7, 1, 0.5))
  panes.setMatrixAt(1, new T.Matrix4().makeScale(9, 9, 1).setPosition(0, 1, -1))
  seenThrough(panes)
  hollows.draw(renderer, camera, side, side)
  await look()
  return { ...open, paned: at(0.46, 1.3, 0), before: at(-0.8, 0, 0.05) }
}

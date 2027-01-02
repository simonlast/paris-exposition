// A roof of slats on posts before a low sun, drawn with one part of the finish after the other, for tests/finish.mjs.
import * as T from 'three'
import { contactPass } from '/src/renderer/contact.ts'
import { finishing } from '/src/renderer/finish/index.ts'
import { plainFinish } from '/src/renderer/finish/look.ts'
import { seenThrough } from '/src/renderer/hollows.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

const text = (bytes) => {
  let all = ''
  for (let i = 0; i < bytes.length; i += 32768)
    all += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(all)
}
export async function draw(webgpu, looks, wide, high) {
  const canvas = document.createElement('canvas')
  const over = webgpu ? await openWebGPU(canvas, { show: false }) : undefined
  const context =
    over?.gl ?? canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  renderer.shadowMap.enabled = true
  const wrong = []
  renderer.debug.onShaderError = (gl, program, vertex, fragment) =>
    wrong.push(gl.getShaderInfoLog(vertex) + gl.getShaderInfoLog(fragment))
  const scene = new T.Scene()
  scene.background = new T.Color(0.35, 0.5, 0.75)
  const camera = new T.PerspectiveCamera(56, wide / high, 0.12, 2000)
  camera.position.set(0, 1.6, 9)
  const towards = new T.Vector3(0.25, 0.75, -1).normalize()
  const sun = new T.DirectionalLight(0xffeed7, 4.9)
  sun.position.copy(towards).multiplyScalar(40)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -16, right: 16, bottom: -16, top: 16, near: 1, far: 90 })
  scene.add(sun, new T.HemisphereLight(0xd0e4ff, 0x807060, 0.7))
  const add = (size, at, color) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(...size),
      new T.MeshStandardMaterial({ color, roughness: 1 }),
    )
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  add([80, 0.2, 80], [0, -0.1, 0], 0xb0a48c)
  add([20, 6, 0.4], [0, 3, -7], 0x4a5a3a)
  for (let i = -5; i <= 5; i++) {
    add([0.9, 0.15, 14], [i * 1.6, 4, -1], 0x5a4a38)
    if (i % 2) add([0.3, 4, 0.3], [i * 1.6, 2, -3], 0xe8e0d0)
  }
  add([1, 1, 1], [-2.4, 0.5, 5], 0xffffff)
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.25, 24, 16),
    new T.MeshBasicMaterial({ color: new T.Color(12, 9, 5) }),
  )
  lamp.position.set(2, 2, 2)
  scene.add(lamp)
  // A pane before the foot of the wall on the left: no shade of a corner lies on it.
  const pane = new T.InstancedMesh(new T.PlaneGeometry(), undefined, 1)
  pane.setMatrixAt(0, new T.Matrix4().makeScale(8, 3, 1).setPosition(-5, 1, -5))
  seenThrough(pane)
  scene.updateMatrixWorld(true)

  // The map that beams and motes ask, in the upper half of a larger picture, as maps are shared.
  const side = 1024
  const depth = new T.DepthTexture(side, 2 * side, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(side, 2 * side, { format: T.RedFormat, depthTexture: depth })
  const eye = new T.OrthographicCamera(-16, 16, 16, -16, 1, 90)
  eye.position.copy(sun.position)
  eye.lookAt(0, 0, 0)
  eye.updateMatrixWorld()
  target.viewport.set(0, side, side, side)
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.BackSide })
  renderer.setRenderTarget(target)
  renderer.render(scene, eye)
  scene.overrideMaterial = null
  const matrix = new T.Matrix4()
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(eye.projectionMatrix)
    .multiply(eye.matrixWorldInverse)

  const pass = contactPass()
  const finish = finishing({
    map: { value: depth },
    matrix: { value: matrix },
    band: [0.5, 0.5],
    direction: { value: towards },
    light: () => sun.color.clone().multiplyScalar(sun.intensity / Math.PI),
  })
  let time = 1000
  const pictures = []
  for (const own of looks) {
    if (own) finish.set({ ...plainFinish, ...own })
    pass.finishWith(own && finish.finisher)
    for (let i = 0; i < 1; i++) pass(renderer, scene, camera, 'at once', towards, 1, (time += 16))
    if (over) {
      await over.idle()
      pictures.push(text(new Uint8Array((await over.read()).rows)))
    } else {
      const rows = new Uint8Array(4 * wide * high)
      context.readPixels(0, 0, wide, high, context.RGBA, context.UNSIGNED_BYTE, rows)
      pictures.push(text(rows))
    }
  }
  return { pictures, wrong }
}

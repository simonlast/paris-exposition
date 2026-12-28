// A wall, a ball before it and one of another finish behind it, for tests/marquetry/shown.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

const wide = 320,
  high = 180

export async function look(walled) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x99aabb)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
  camera.position.set(0, 0, 9)
  scene.add(camera, new T.HemisphereLight(0xffffff, 0x445533, 3))
  const dots = new T.DataTexture(new Uint8Array([200, 40, 20, 255, 20, 60, 200, 255]), 2, 1)
  dots.colorSpace = T.SRGBColorSpace
  dots.needsUpdate = true
  const ball = new T.IcosahedronGeometry(0.9, 24)
  const add = (geometry, material, x, z) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, 0, z)
    scene.add(mesh)
  }
  add(ball, new T.MeshStandardMaterial({ color: 0x807060 }), -2, 3)
  add(ball, new T.MeshStandardMaterial({ map: dots, side: T.DoubleSide }), 1, -4)
  if (walled)
    add(new T.PlaneGeometry(60, 60, 40, 40), new T.MeshStandardMaterial({ color: 0x446644 }), 0, 0)
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const joined = joinParts(renderer, scene, { fine: true })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  for (let k = 0; k < 40; k++) {
    // At first it isn't known yet what hides what.
    if (k === 30) await window.shown?.anew()
    joined.prepare(camera, () => false, false)
    renderer.render(scene, camera)
    joined.done()
    await over.idle()
  }
  const { rows } = await over.read()
  const kept = JSON.parse(JSON.stringify(over.keep()))
  return { rows: [...rows], kept, told: await window.shown?.told() }
}

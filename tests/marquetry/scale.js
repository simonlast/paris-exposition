// One scene of made-up shapes, as large as told, walked through for tests/marquetry/scale.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

const wide = 480,
  high = 300
// A rest, steps, a run, a leap to elsewhere, and a rest there.
const rests = 30
const way = [
  ...Array(rests).fill([0, 0, 0]),
  ...Array(30).fill([0.01, 0, -0.03]),
  ...Array(30).fill([0.05, 0.02, -0.6]),
  [60, 2, 10],
  ...Array(40).fill([0, 0, 0]),
]

/** `size` is how much larger everything is, `metre` what `joinParts` is told. */
export async function draw(size, metre) {
  let picture = 0
  window.renderProbe.clock = () => 16.7 * picture
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false, worthCorners: 0 })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.125 * size, 512 * size)
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(3, 5, 4)
  scene.add(camera, sun, new T.HemisphereLight(0xffffff, 0x445533, 1))
  const materials = [
    new T.MeshStandardMaterial({ color: 0xc08040 }),
    new T.MeshStandardMaterial({ color: 0x4080c0, flatShading: true }),
  ]
  const shapes = [
    new T.TorusKnotGeometry(1, 0.35, 400, 40),
    new T.TorusKnotGeometry(1, 0.2, 500, 30, 3, 5),
    new T.SphereGeometry(1.2, 160, 120),
    new T.TorusGeometry(1, 0.4, 90, 200),
  ]
  for (let i = 0; i < 160; i++) {
    const mesh = new T.Mesh(shapes[i % 4], materials[(i >> 2) % 2])
    mesh.position.set(((i % 16) - 4) * 5, (i % 3) - 1, -6 * Math.floor(i / 16)).multiplyScalar(size)
    mesh.rotation.set(i, 2 * i, 0)
    mesh.scale.setScalar(size * (0.05 + (i % 7) / 5))
    scene.add(mesh)
  }
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const joined = joinParts(renderer, scene, { fine: true, metre })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const at = new T.Vector3(0, 0, 14)
  const pictures = [],
    told = []
  for (const step of way) {
    picture++
    at.add(new T.Vector3(...step))
    camera.position.copy(at).multiplyScalar(size)
    camera.updateMatrixWorld()
    joined.prepare(camera, () => false, false)
    renderer.render(scene, camera)
    joined.done()
    await over.idle()
    const { sent, used } = joined.store()
    told.push([joined.told().showing, sent, used])
    if (picture % 10) continue
    const { rows } = await over.read()
    pictures.push(Array.from(rows))
  }
  return { rests, told, pictures, wrong: [...over.wrong] }
}

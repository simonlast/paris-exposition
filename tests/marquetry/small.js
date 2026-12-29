// Shapes of tiny triangles in rows, a finish each, for tests/marquetry/small.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

const wide = 640,
  high = 400
const drawnOn = (draw) => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d'))
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(12, 3)
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  return t
}
const checks = (a, b) =>
  drawnOn((p) => {
    for (let i = 0; i < 64; i++) {
      p.fillStyle = (i + (i >> 3)) & 1 ? a : b
      p.fillRect(32 * (i & 7), 32 * (i >> 3), 32, 32)
    }
  })
export const finishes = {
  stone: () => ({ color: 0xc08040 }),
  flat: () => ({ color: 0x4080c0, flatShading: true }),
  checks: () => ({ map: checks('#c03020', '#e0d0b0') }),
  rough: () => ({ color: 0x909090, normalMap: checks('#a080f0', '#6080f0') }),
  gloss: () => ({ color: 0x806020, roughness: 0.25, metalness: 0.7 }),
  leaf: () => ({ color: 0x60a040, side: T.DoubleSide }),
}
/**
 * Pictures of the same scene, `moves` of them, each a little further on. With `small`, small triangles are
 * finished at their corners.
 */
export async function draw(moves, small) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false, worthCorners: small ? 0 : Infinity })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const camera = new T.PerspectiveCamera(40, wide / high, 0.1, 300)
  camera.layers.enable(3)
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(3, 5, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: -40, far: 60 })
  scene.add(camera, sun, new T.HemisphereLight(0xffffff, 0x445533, 1))
  Object.assign(renderer.shadowMap, { enabled: true, autoUpdate: false, needsUpdate: true })
  const knot = new T.TorusKnotGeometry(1, 0.35, 400, 40)
  Object.values(finishes).forEach((finish, row) => {
    const material = new T.MeshStandardMaterial(finish())
    for (let i = 0; i < 9; i++) {
      const mesh = new T.Mesh(knot, material)
      mesh.position.set(3 * (i - 4), 7.5 - 3 * row, 0)
      mesh.rotation.set(i, 2 * i, 0)
      if (i % 4 > 1) mesh.scale.x = -1
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
  })
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const joined = joinParts(renderer, scene, { fine: true })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const hidden = () => false
  const out = []
  for (let move = 0; move < moves; move++) {
    camera.position.set(0.02 * move, 0.013 * move, 26)
    camera.updateMatrixWorld()
    for (let still = 0, k = 0; still < 3 && k < 200; k++) {
      const from = joined.store().sent
      joined.prepare(camera, hidden, renderer.shadowMap.needsUpdate)
      renderer.render(scene, camera)
      joined.done()
      await over.idle()
      const recast = joined.recast()
      if (recast) renderer.shadowMap.needsUpdate = true
      still =
        k < (move ? 2 : 24) ||
        recast ||
        over.makes.owes() ||
        joined.store().waits() ||
        joined.store().sent > from
          ? 0
          : still + 1
    }
    const { rows } = await over.read()
    let text = ''
    for (let i = 0; i < rows.length; i += 4096) text += String.fromCharCode(...rows.slice(i, i + 4096))
    out.push(btoa(text))
  }
  const { showing, small: some } = joined.told()
  return { out, showing, small: some }
}

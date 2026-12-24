// Slits as narrow as a dot between walls that hide much of what stands behind them, for
// tests/marquetry/webgpu.mjs. What shows through a slit may not be left out with the rest.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { probe } from '/src/marquetry/switches.ts'

const wide = 1600,
  high = 900

export async function drawSlits(canvas, context, read, wait) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0xffffff)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
  camera.layers.enable(3)
  scene.add(camera, new T.HemisphereLight(0xffffff, 0x445533, 3))
  const add = (geometry, colour, x, y, z) => {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: colour }))
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  // Blocks with a fine surface, and between them slits of half a dot to four dots.
  const block = new T.BoxGeometry(2, 9, 0.02, 60, 270, 1)
  const at = block.attributes.position
  for (let i = 0; i < at.count; i++)
    if (at.getZ(i) > 0 && Math.abs(at.getX(i)) < 0.99)
      at.setZ(i, 0.01 + 0.004 * Math.sin(40 * at.getX(i)) * Math.cos(31 * at.getY(i)))
  block.computeVertexNormals()
  const dot = (2 * 12 * Math.tan((25 * Math.PI) / 180)) / high
  let x = -9.3
  for (let i = 0; i < 9; i++) {
    add(block, 0x807060, x, 0, 0)
    x += 2 + dot * (0.5 + i / 2)
  }
  // Behind them many small things, which are left out one by one.
  const ball = new T.IcosahedronGeometry(0.34, 12)
  ball.setIndex(Array.from({ length: ball.attributes.position.count }, (_, i) => i))
  const balls = new T.MeshStandardMaterial({ color: 0xc02010 })
  for (let i = 0; i < 44; i++)
    for (let j = 0; j < 18; j++) {
      const mesh = new T.Mesh(ball, balls)
      mesh.position.set(0.5 * i - 10.75, 0.5 * j - 4.25, -1.5)
      scene.add(mesh)
    }
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const joined = joinParts(renderer, scene, { fine: true })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const pictures = []
  for (const unhidden of [true, false]) {
    probe.unhidden = unhidden
    camera.position.set(unhidden ? 0.1 : 0, 0, 12)
    camera.updateMatrixWorld()
    for (let still = 0, k = 0; still < 3; k++) {
      if (k > 200) throw Error('The pieces never settle')
      if (k === 1) {
        camera.position.x = 0
        camera.updateMatrixWorld()
      }
      const from = joined.store().sent
      joined.prepare(camera, () => false, false)
      renderer.render(scene, camera)
      joined.done()
      await wait()
      still = k < 40 || joined.store().waits() || joined.store().sent > from ? 0 : still + 1
    }
    pictures.push(Array.from(await read(wide, high)))
    console.info(`slits: ${Math.round(joined.told().triangles)} triangles`)
  }
  probe.unhidden = false
  const [all, some] = pictures
  let off = 0
  for (let i = 0; i < all.length; i += 4)
    if ([0, 1, 2].some((k) => Math.abs(all[i + k] - some[i + k]) > 4)) off++
  return off
}

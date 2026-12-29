// A page may open before the card has made every program (`door` in src/marquetry/ahead.ts). What
// needs one of the others is left out until then, and must stand there afterwards as if it had
// never been missing. For tests/marquetry/webgpu.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'

import { together } from '/tools/together/index.mjs'
import { withStands } from '/tools/together/file.mjs'

const wide = 480,
  high = 270

function sceneOn(canvas, context) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0xffffff)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
  camera.layers.enable(3)
  camera.position.set(0, 1, 9)
  scene.add(camera, new T.HemisphereLight(0xffffff, 0x445533, 3))
  const ball = new T.IcosahedronGeometry(0.9, 24)
  // Two finishes that need programs of their own.
  const dots = new T.DataTexture(new Uint8Array([200, 40, 20, 255, 20, 60, 200, 255]), 2, 1)
  dots.colorSpace = T.SRGBColorSpace
  dots.needsUpdate = true
  const finishes = [
    new T.MeshStandardMaterial({ color: 0x807060 }),
    new T.MeshStandardMaterial({ map: dots, side: T.DoubleSide }),
  ]
  for (let i = 0; i < 8; i++) {
    const mesh = new T.Mesh(ball, finishes[i % 2])
    mesh.position.set((i % 4) * 2.2 - 3.3, i > 3 ? 1.8 : -0.4, 0)
    scene.add(mesh)
  }
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  return { renderer, scene, camera }
}

/** Draws the scene until nothing changes, and once more after `meanwhile`. */
async function page(openWebGPU, { kept, meanwhile, joins = true } = {}) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false, kept })
  await over.prepared
  const { renderer, scene, camera } = sceneOn(canvas, over.gl)
  const joined = joins && joinParts(renderer, scene, { fine: true })
  if (joined) {
    while (joined.send(48e6));
    await joined.refine((job) => cutShape(job))
  }
  const settle = async () => {
    if (!joined) {
      for (let k = 0; k < 4; k++) {
        renderer.render(scene, camera)
        await over.idle()
      }
      return (await over.read()).rows
    }
    for (let still = 0, k = 0; still < 3; k++) {
      if (k > 200) throw Error('The pieces never settle')
      const from = joined.store().sent
      joined.prepare(camera, () => false, false)
      renderer.render(scene, camera)
      joined.done()
      await over.idle()
      still = k < 20 || joined.store().waits() || joined.store().sent > from ? 0 : still + 1
    }
    return (await over.read()).rows
  }
  const early = await settle()
  if (!meanwhile) return { over, whole: early }
  await meanwhile(over)
  return { over, early, whole: await settle() }
}
const off = (a, b) => {
  let n = 0
  for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some((k) => a[i + k] !== b[i + k])) n++
  return n
}
/** The card takes its time over them: until the answer is called none is made. */
function hold() {
  let go
  const held = new Promise((done) => (go = done))
  const { prototype } = GPUDevice
  const make = prototype.createRenderPipelineAsync
  prototype.createRenderPipelineAsync = function (how) {
    return held.then(() => make.call(this, how))
  }
  return () => {
    prototype.createRenderPipelineAsync = make
    go()
  }
}

export async function drawBehind(openWebGPU) {
  const first = await page(openWebGPU)
  const kept = JSON.parse(JSON.stringify(first.over.keep()))
  const go = hold()
  kept.ahead.door = 0
  const { over, early, whole } = await page(openWebGPU, {
    kept,
    meanwhile: async (over) => {
      go()
      await over.makes.behind()
    },
  })
  const { told } = over.makes
  return { missing: off(early, first.whole), wrong: off(whole, first.whole), ...told }
}

/**
 * Where one program stands in for several (src/marquetry/stands.ts), nothing is missing before the
 * door's others are there, and each takes over without a dot changing.
 */
export async function drawInstead(openWebGPU) {
  // A joined group is one program already.
  const joins = false
  const first = await page(openWebGPU, { joins })
  const stands = together(first.over.written())
  const probe = (window.renderProbe ??= {})
  Object.assign(probe, { stands: 'always', standsBy: stands })
  const second = await page(openWebGPU, { joins })
  delete probe.stands
  delete probe.standsBy
  const [own, stood] = [first, second].map(({ over }) => JSON.parse(JSON.stringify(over.keep())))
  const kept = JSON.parse(JSON.stringify(withStands(own, stood)))
  let before
  const { over, early, whole } = await page(openWebGPU, {
    ...{ kept, joins },
    meanwhile: async (over) => {
      before = over.count.stood
      await over.makes.behind()
    },
  })
  return {
    for: stands.map((s) => Object.keys(s.for).length),
    door: [kept.ahead.door, kept.ahead.ways.length],
    early: off(early, first.whole),
    late: off(whole, first.whole),
    stood: before,
    after: over.count.stood - before,
    ...over.makes.told,
  }
}

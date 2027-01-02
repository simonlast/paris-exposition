// A page may open before the card has made every program (`door` in src/marquetry/ahead.ts). What
// needs one of the others is left out until then, and must stand there afterwards as if it had
// never been missing. For tests/marquetry/webgpu.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { readBeside } from '/src/marquetry/keptBeside.ts'
import { cutShape } from '/src/marquetry/shape.ts'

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

/** So many milliseconds at most until nothing changes any more. */
const patience = 60_000

/** A page of its own, with the shaders of a file or without, as it stands before and after `meanwhile`. */
async function page(openWebGPU, kept, meanwhile, more) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false, kept, ...more })
  await over.prepared
  const { renderer, scene, camera } = sceneOn(canvas, over.gl)
  const joined = joinParts(renderer, scene, { fine: true })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const settle = async () => {
    // By the clock, as a quick card is through with any number of pictures before the finishes are worked out.
    const until = performance.now() + patience
    for (let still = 0, k = 0; still < 3; k++) {
      if (performance.now() > until)
        throw Error(
          `The pieces never settle: finishes ${over.makes.owes()}, waiting ${joined.store().waits()}, sent ${joined.store().sent}, picture ${k}`,
        )
      const from = joined.store().sent
      joined.prepare(camera, () => false, false)
      renderer.render(scene, camera)
      joined.done()
      await over.idle()
      still =
        k < 20 || over.makes.owes() || joined.store().waits() || joined.store().sent > from
          ? 0
          : still + 1
    }
    return (await over.read()).rows
  }
  const early = await settle()
  const small = () => joined.told().small
  if (!meanwhile) return { over, whole: early, small }
  const before = small()
  await meanwhile(over)
  return { over, early, before, whole: await settle(), small }
}
/**
 * The finishes for small triangles come in a file behind the door. Until it is there nobody works them out,
 * as that would hold up a picture, and then nobody has to.
 */
export async function writeFiles(openWebGPU) {
  const files = []
  for (const small of [false, true]) {
    // As when the site is built: that for later comes from a page that begins with the first one.
    const { over } = await page(openWebGPU, small ? JSON.parse(files[0]) : undefined, undefined, {
      worthCorners: small ? 0 : Infinity,
    })
    if (small) await over.writeSmall()
    files.push(JSON.stringify(over.keep(small)))
  }
  return files
}
/** Has to be another page than the one that wrote the files, or it would know all that they say. */
export async function drawLater(openWebGPU, [door, later]) {
  const url = URL.createObjectURL(new Blob([later]))
  // How many the card has to make once somebody may move. Each of those can hold up a picture.
  let late = 0
  const { prototype } = GPUDevice,
    make = prototype.createRenderPipelineAsync
  const { over, before, small } = await page(
    openWebGPU,
    JSON.parse(door),
    async (over) => {
      await over.makes.ahead(await readBeside(url, over.shaders), (name) => over.shaders.get(name))
      await over.makes.behind()
      prototype.createRenderPipelineAsync = function (how) {
        late++
        return make.call(this, how)
      }
    },
    { worthCorners: 0 },
  )
  prototype.createRenderPipelineAsync = make
  return { before, small: small(), made: over.makes.told.extra, translated: over.translating.made, late }
}

export async function drawBehind(openWebGPU) {
  const first = await page(openWebGPU)
  const kept = JSON.parse(JSON.stringify(first.over.keep()))
  // The card takes its time over them.
  let go
  const held = new Promise((done) => (go = done))
  const { prototype } = GPUDevice
  const make = prototype.createRenderPipelineAsync
  prototype.createRenderPipelineAsync = function (how) {
    return held.then(() => make.call(this, how))
  }
  kept.ahead.door = 0
  const { over, early, whole } = await page(openWebGPU, kept, async (over) => {
    prototype.createRenderPipelineAsync = make
    go()
    await over.makes.behind()
  })
  const off = (a, b) => {
    let n = 0
    for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some((k) => a[i + k] !== b[i + k])) n++
    return n
  }
  const { told } = over.makes
  return { missing: off(early, first.whole), wrong: off(whole, first.whole), ...told }
}

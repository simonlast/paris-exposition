// Walks up to a tree while its shapes come late, for tests/marquetry/trunk.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { grove, grownTrees } from '/src/plants/foliage.ts'
import { atOnce } from '/src/marquetry/turns.ts'
import { closeCity } from '/src/kit/kit.ts'
import { forms, good } from '/src/renderer/standIns.ts'

const [wide, high] = [480, 300]
const wait = () => new Promise((next) => setTimeout(next))

async function world(trees, tree) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x9fc4e0)
  const camera = new T.PerspectiveCamera(55, wide / high, 0.1, 500)
  camera.layers.enable(closeCity)
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.position.set(5, 9, 6)
  scene.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0x888888, 2))
  const t = () => {
    const map = new T.DataTexture(new Uint8Array([90, 70, 50, 255]), 1, 1)
    map.needsUpdate = true
    return map
  }
  const plants = Object.fromEntries(
    ['trees', 'treeSlopes', 'garden', 'gardenSlopes', 'bark', 'barkSlopes', 'turf'].map((n) => [n, t()]),
  )
  const advance = atOnce(grove(scene, { atlas: t(), bark: t(), slopes: t(), plants, trees }, [tree]))
  // Only the wood is looked at.
  const wood = new T.MeshBasicMaterial({ color: 0x241a10 })
  for (const mesh of [...scene.children])
    if (/^Trees \d+ · wood$/.test(mesh.name)) mesh.material = wood
    else if (mesh.isMesh) scene.remove(mesh)
  return { scene, camera, sun, moving: [], advance }
}

/** For each frame the share of the wood that is drawn, held against the same view with all shapes there. */
export async function run(tree, { from, to, frames, late, keeps, shots = [] }) {
  const { trees } = await grownTrees()
  let frame = 0,
    waiting = []
  const now = await world(trees, tree),
    then = await world(trees, tree)
  const drawn = await stage(document.createElement('canvas'), now, {
    show: false,
    cut: async (job) => {
      const made = await cutShape(job)
      const source = (a, b) =>
        new Promise((done) =>
          waiting.push({ due: frame + late, go: () => done(made.body.subarray(a, b)) }),
        )
      return made && { ...made, source }
    },
  })
  const whole = await stage(document.createElement('canvas'), then, { plain: true })
  drawn.size(wide, high)
  whole.size(wide, high)
  // The simplest steps come through the same line.
  let cut = false
  drawn.ready.then(() => (cut = true))
  const come = () => {
    frame++
    const due = waiting.filter((one) => one.due <= frame)
    waiting = waiting.filter((one) => one.due > frame)
    for (const { go } of due) go()
  }
  while (!cut) {
    come()
    await wait()
  }
  const { joined } = drawn
  forms.off = keeps ? joined.offBy : () => 0
  forms.wish = keeps ? (set, away, share) => joined.wish(set, away, share, good) : () => {}
  const show = ({ camera, advance }, k, seconds) => {
    const away = from + (to - from) * Math.max(0, Math.min(1, k / frames))
    camera.position.set(tree.x, 1.62, tree.z + away)
    camera.lookAt(tree.x, 1.62 + away * 0.12, tree.z)
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    advance(seconds, camera.position, frustum)
    return away
  }
  const next = async () => {
    come()
    await drawn.over.idle()
    await wait()
  }
  for (let k = 0; k < 6 * late + 60; k++) {
    show(now, 0, 0)
    drawn.draw()
    await next()
  }
  const dark = (p, i) => p[4 * i + 2] < 120
  const all = []
  for (let k = 0; k <= frames + late; k++) {
    const away = show(now, k, 0)
    drawn.draw()
    const a = await drawn.read()
    // It keeps to the levels as they are due.
    const { off } = forms
    forms.off = () => 0
    show(then, k, 0)
    forms.off = off
    whole.draw()
    const b = await whole.read()
    let is = 0,
      should = 0,
      more = 0
    for (let i = 0; i < wide * high; i++) {
      const [p, q] = [dark(a, i), dark(b, i)]
      should += q
      is += p && q
      more += p && !q
    }
    const one = { k, away, share: is / should, more: more / should }
    if (shots.includes(k)) one.pictures = { a: Array.from(a), b: Array.from(b) }
    all.push(one)
    await next()
  }
  return all
}

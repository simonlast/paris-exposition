// A hedge of the court from near and far, for tests/marquetry/hedge.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'
import { cutters } from '/src/marquetry/shape.ts'
import { grow, plantBedding } from '/src/plants/bedding.ts'
import { closeCity } from '/src/kit/kit.ts'

const [wide, high] = [900, 585]

/** Half a hedge of the court: 214 plants of each of six forms, all over a box of 3.2 m. */
function plants() {
  let seed = 11
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    side = () => roll() - 0.5
  return Array.from({ length: 6 * 214 }, (_, i) => {
    const top = i % 3 === 0,
      s = i % 2 ? 1 : -1
    return {
      x: 3.2 * side(),
      y: top ? 0.66 : 0.1 + 0.55 * roll(),
      z: top ? 0.8 * side() : 0.36 * s,
      size: 0.58 + 0.25 * roll(),
      height: 0.42 + 0.3 * roll(),
      turn: 6.3 * roll(),
      tilt: new T.Vector3(0.6 * side(), 0.8, (top ? 0 : s) + 0.6 * side()).normalize(),
      shade: 0.3 + 0.4 * roll(),
    }
  })
}

/** What is really drawn from each distance, by three.js and by the card's own lists together. */
export async function run({ tufted, aways }) {
  const scene = new T.Scene()
  scene.background = new T.Color(0xbcd4ea)
  // As many dots for an angle as the walk has on the Mac mini.
  const camera = new T.PerspectiveCamera(21.4, wide / high, 0.12, 500)
  camera.layers.enable(closeCity)
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.position.set(5, 9, 6)
  scene.add(sun, sun.target, new T.HemisphereLight(0xcfe2ff, 0x776655, 1.5))
  const core = new T.Mesh(
    new T.BoxGeometry(3.1, 0.42, 0.6),
    new T.MeshStandardMaterial({ color: 0x10150b }),
  )
  core.position.y = 0.41
  scene.add(core)
  grow('darkSprig', plants(), tufted ? 'hedge' : undefined)
  const show = plantBedding(scene, { value: 0 })
  // The lists of plants themselves, not the sketches that serve the sun.
  const lots = scene.children.filter((m) => m.geometry?.userData.moves)
  const canvas = document.createElement('canvas')
  const s = await stage(canvas, { scene, camera, sun, moving: [] }, { show: false, cut: cutters().cut })
  s.size(wide, high)
  await s.ready
  const target = new T.WebGLRenderTarget(wide, high)
  const rest = (ms = 0) => new Promise((next) => setTimeout(next, ms))
  const { info } = s.renderer
  info.autoReset = false
  const look = async (away) => {
    // Askance, so that a part of it may stand nearer than the rest.
    const way = new T.Vector3(0.8, 0, 0.6)
    camera.position.copy(way).multiplyScalar(away).setY(1.62)
    camera.lookAt(0, 0.4, 0)
    camera.updateMatrixWorld()
    show(camera.position)
    s.renderer.setRenderTarget(target)
    info.reset()
    s.draw()
    const { triangles } = info.render
    s.renderer.setRenderTarget(null)
    await s.over.idle()
    await rest(5)
    return triangles
  }
  await look(aways[0])
  const tufts = () => scene.children.filter((m) => m.name.startsWith('Tufts'))
  while (tufted && !tufts().length) await rest(100)
  // They sweep in from 60 m.
  for (let k = 0; tufted && k < 80; k++) {
    show(camera.position)
    await rest(100)
  }
  const all = []
  for (const away of aways) {
    // The card tells later what it drew, and leaves come over some pictures.
    let triangles = -1
    for (let same = 0, k = 0; same < 3 && k < 24; k++) {
      const now = await look(away)
      same = now === triangles ? same + 1 : 0
      triangles = now
    }
    console.log(`${away} m, ${tufted ? 'with tufts' : 'by plants'}: ${triangles}`)
    const picture = new Uint8Array(4 * wide * high)
    await s.renderer.readRenderTargetPixelsAsync(target, 0, 0, wide, high, picture)
    all.push({
      away,
      triangles,
      lots: lots.filter((m) => m.visible).length,
      of: lots.length,
      tufts: tufts().filter((m) => m.visible).length,
      picture: btoa(picture.reduce((text, v) => text + String.fromCharCode(v), '')),
    })
  }
  return all
}
